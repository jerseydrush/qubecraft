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
const root=await mkdtemp(join(tmpdir(),'qubecraft-flame-chrome-'));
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
  if(!await qcEnterWorld([true,null,14592,'creative',{type:'flat',structures:false}], 'overworld'))throw Error('world');
  show(true);hasStarted=true;
  const x=64,y=27,z=64;P.pitch=0;P.yaw=0;
  giveToHotbar(92);qcSetHotStack(0,92,0);activeSlot=0;
  const shoot=(dx,flame)=>{
   P.x=x+.5+dx;P.y=y;P.z=z+.5;P.pitch=P.yaw=0;
   qcInvWear[92]=[flame?{r:350,e:{flame:1}}:384];
   const n=shots.length;
   if(!qcBowBegin('fire-test'))throw Error('could not draw actual bow');
   qcBowDraw.started=performance.now()-1000;qcBowRelease('fire-test');
   if(shots.length!==n+1||shots.at(-1).fire!==flame)throw Error('arrow did not reflect equipped bow');
   for(let i=0;i<44;i++)updateShots(1/120);
  };
  const ordinary=[x,y+1,z-5],flaming=[x+8,y+1,z-5];
  setBlock(...ordinary,78);setBlock(...flaming,78);
  shoot(0,false);
  const normalSafe=fuses.length===0&&get(...ordinary)===78&&qcStuckBolts.some(b=>b.cell.every((v,i)=>v===ordinary[i]));
  shoot(8,true);shoot(8,true);
  const singleFuse=fuses.filter(f=>f.x===flaming[0]&&f.y===flaming[1]&&f.z===flaming[2]).length===1;
  const staysUntilFuse=get(...flaming)===78&&!qcStuckBolts.some(b=>b.cell.every((v,i)=>v===flaming[i]));
  updateFuses(2.7);
  const detonated=get(...flaming)===0&&!drops.some(d=>d.id===78);
  if(!spawnEggMob(EGG_ID.get('cow'),x+16.5,y,z-4.5,{qcBaby:0}))throw Error('test cow did not spawn');
  const cow=mobs.at(-1);cow.hp=100;
  shoot(16,true);
  const mobBurning=cow.hp<100&&cow.qcEnchantBurn>0&&cow.qcBurn>0;
  return {normalSafe,singleFuse,staysUntilFuse,detonated,mobBurning};
 });
 assert.deepEqual(result,{normalSafe:true,singleFuse:true,staysUntilFuse:true,detonated:true,mobBurning:true});
 assert.deepEqual(log,[]);
 console.log('PASS actual plain and Flame bows, one TNT fuse, explosion without duplicate arrow or TNT drops, and mob burn');
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
