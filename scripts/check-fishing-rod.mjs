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
const root=await mkdtemp(join(tmpdir(),'qubecraft-fishing-chrome-'));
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
  giveToHotbar(QC_ROD);qcSetHotStack(0,QC_ROD,0);activeSlot=0;
  const place=(kind,x,z)=>{
   const mob=kind==='cow'?(spawnEggMob(EGG_ID.get(kind),x,27,z,{qcBaby:0})&&mobs.at(-1)):qcAddMob(kind,[x,27,z],{qcBaby:0});
   if(!mob)throw Error('spawn '+kind);
   mob.x=x;mob.y=27;mob.z=z;mob.walk=false;mob.timer=99;mob.mesh.position.set(x,27,z);
   return mob;
  };
  const check=(kind,x,wall)=>{
   const z=64.5,target=place(kind,x,z-4.4);
   P.x=x;P.y=27;P.z=z;P.yaw=0;P.pitch=kind==='cow'?-.38:-.25;touchCrouch=kind==='villager';
   act(true,false);
   for(let i=0;i<47&&qcBobber&&!qcBobber.hooked;i++)qcStepFishing(1/120);
   if(qcBobber?.hooked!==target)throw Error('cast missed '+kind+' '+JSON.stringify([qcBobber?.pos,target.x,target.y,target.z,qcBobber?.landed]));
   if(wall)for(let y=27;y<=30;y++)setBlock(Math.floor(x),y,62,5);
   const start=target.z;touchCrouch=kind==='villager';
   act(true,false);
   touchCrouch=false;for(let i=0;i<36;i++)qcRodDragStep(target,1/120);
   const result=!!qcBobber?.returning&&(wall?target.z<62.01&&target.z>start:target.z>start+1);
   qcClearFishing();
   return result;
  };
  const normal=check('cow',64.5,false),villager=check('villager',72.5,false),blocked=check('cow',80.5,true);
  P.x=90.5;P.y=27;P.z=64.5;P.yaw=0;P.pitch=-.5;for(let zz=59;zz<64;zz++)setBlock(90,27,zz,9);
  act(true,false);
  for(let i=0;i<80&&qcBobber&&!qcBobber.water;i++)qcStepFishing(1/120);
  const water=!!qcBobber?.water;
  if(water)qcBobber.bite=1;
  const n=P.inv[QC_RAW_FISH]||0,was=Math.random;
  Math.random=()=>.5;try{act(true,false)}finally{Math.random=was}
  return {normal,villager,blocked,caught:water&&!qcBobber&&P.inv[QC_RAW_FISH]===n+1};
 });
 assert.deepEqual(result,{normal:true,villager:true,blocked:true,caught:true});
 assert.deepEqual(log,[]);
 console.log('PASS actual cast and reel on ordinary and village mobs, solid wall stops drag, and water bite still awards fish');
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
