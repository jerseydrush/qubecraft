import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_LOCATE_NET_MODE||'lan';
const relay=process.env.QC_LOCATE_NET_RELAY||'';
const three=process.env.QC_LOCATE_NET_THREE_FILE?await readFile(process.env.QC_LOCATE_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-locate-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:false});
await game.ready;
game.server.listen(Number(process.env.QC_LOCATE_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-crystal-chrome-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,
 '--disable-background-timer-throttling','--disable-renderer-backgrounding','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--no-first-run','--no-default-browser-check','--disable-dev-shm-usage','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
let ws;
try {
 const [port,path]=(await poll(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);
 await once(ws,'open');
 let seq=0;const pending=new Map();
 const cdp=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));
 });
 ws.on('message',buf=>{
  const m=JSON.parse(buf);
  if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result)}}
  else if(m.method==='Fetch.requestPaused')void cdp('Fetch.fulfillRequest',{requestId:m.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/javascript'}],body:three.toString('base64')},m.sessionId);
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 });
 async function page(){
  const {browserContextId}=await cdp('Target.createBrowserContext');
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);
  if(three)await cdp('Fetch.enable',{patterns:[{urlPattern:'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'}]},sessionId);
  const run=async expression=>{
   if(typeof expression==='function')expression='('+expression.toString()+')()';
   const m=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
   if(m.exceptionDetails)throw Error([m.exceptionDetails.exception?.description||m.exceptionDetails.text,...log].join("\n"));
   return m.result.value;
  };
  await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof THREE==="object" && !!P && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  return run;
 }







 const run=await page();
 const result=await run(async()=>{
  if(!await qcEnterWorld([true,null,14492,'survival',{type:'flat',structures:false}], 'overworld'))throw Error('world');
  show(true);hasStarted=true;cfg.captions=true;
  const x=64,y=27,z=64;P.x=x+.5;P.y=y;P.z=z+.5;P.pitch=P.yaw=0;P.hp=20;
  giveToHotbar(92);giveToHotbar(93,3);qcSetHotStack(0,92,0);activeSlot=0;
  const at=[x,y+1,z-3],base=[x,y,z-3],breakable=[x+1,y+1,z-3];
  setBlock(...base,OBSIDIAN_ID);setBlock(...breakable,3);
  if(!qcCrystalStand(...at))throw Error('test crystal needs solid stand');
  qcMarker(at,true);
  if(!qcBowBegin('crystal-test'))throw Error('could not draw bow');
  qcBowDraw.started=performance.now()-1000;qcBowRelease('crystal-test');
  for(let i=0;i<26;i++)updateShots(1/120);
  const captions=qcCaptionQueue.has('crystal-blast');
  const burstJobs=qcParticleQueue.filter(q=>q[3]==='#edb3ff'||q[3]==='#fff1ff'||q[3]==='#725594').length;
  const noCrystalDrop=!drops.some(d=>d.id===304)&&!qcStuckBolts.some(b=>b.cell.every((v,i)=>v===at[i]));
  return {gone:!qcCrystalAt(at),basePreserved:get(...base)===OBSIDIAN_ID,broken:get(...breakable)===0,damage:P.hp<20,captions,burstJobs,noCrystalDrop};
 });
 assert.deepEqual(result,{gone:true,basePreserved:true,broken:true,damage:true,captions:true,burstJobs:3,noCrystalDrop:true});
 assert.deepEqual(log,[]);
 console.log('PASS actual arrow bursts End Crystal once, with blast damage/terrain/particles/audio cue and no crystal drop');
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
