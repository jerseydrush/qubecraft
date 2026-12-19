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
const root=await mkdtemp(join(tmpdir(),'qubecraft-music-chrome-'));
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
  show(true);hasStarted=true;qcAudioGesture=true;qcStartSound();
  const note=[64,27,64],box=[65,27,64];P.x=64.5;P.y=27;P.z=65;
  setBlock(...note,220);setBlock(...box,221);
  const disc=+Object.keys(QC_SONGS)[0],key=idx(...box);
  const art=qcMakeItemIcon(220).toDataURL()!==qcMakeItemIcon(221).toDataURL();
  qcClearWorldParticles();
  qcUseMusicBlock(note,220,0);updateParticles(.01);
  const a=particles.find(p=>p.qcMusicNote),top=a?.m.position.y;
  qcUseMusicBlock(note,220,0);updateParticles(.15);
  const noteFx=!!a&&a.m.isSprite&&a.m.position.y>top&&particles.filter(p=>p.qcMusicNote).some(p=>!p.m.material.color.equals(a.m.material.color));
  giveToHotbar(disc,1);
  const before=P.inv[disc];
  qcUseMusicBlock(box,221,disc);
  const save=qcSaveAudioBlocks(),creative=P.inv[disc]===before&&qcRecords.get(key)?.returnable===false;
  qcLoadAudioBlocks(save);
  qcClearWorldParticles();
  qcTickRecord(true);updateParticles(.01);
  const recordFx=particles.some(p=>p.qcMusicNote&&p.m.position.x>=65.5);
  qcClearWorldParticles();
  qcRecordNoteAt=0;show(false);qcTickRecord(false);updateParticles(.01);
  const paused=!particles.some(p=>p.qcMusicNote);
  show(true);
  gameMode='survival';const floorDrops=drops.length;
  qcEjectRecord(key,box);
  const notDuplicated=P.inv[disc]===before&&drops.length===floorDrops;
  qcUseMusicBlock(box,221,disc);
  const consumed=(P.inv[disc]||0)===before-1&&qcRecords.get(key)?.returnable===true;
  qcEjectRecord(key,box);
  const returned=drops.length===floorDrops+1&&drops.at(-1).id===disc;
  qcClearWorldParticles();
  return {art,noteFx,creative,recordFx,paused,notDuplicated,consumed,returned,cleared:particles.length===0};
 });
 assert.deepEqual(result,{art:true,noteFx:true,creative:true,recordFx:true,paused:true,notDuplicated:true,consumed:true,returned:true,cleared:true});
 assert.deepEqual(log,[]);
 console.log('PASS music icons, colorful rising notes, jukebox and pause effects, creative save/no duplication, survival consume and eject');
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
