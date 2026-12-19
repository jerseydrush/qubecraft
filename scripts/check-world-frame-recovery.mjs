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
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_LOCATE_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const publicProbe=process.env.QC_FRAME_PUBLIC==='1';
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-bell-chrome-'));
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
  await cdp('Page.navigate',{url:publicProbe?'https://qubecraft.pages.dev/':base},sessionId);
  await poll(()=>run('typeof THREE==="object" && !!P && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  return run;
 }


 const pageRun=await page();
 const probe=await pageRun(async()=>{
  const cfg={type:'flat',biome:'Plains',difficulty:'peaceful',structures:false,allowCheats:true};
  const opened=await qcEnterWorld([true,null,19193,'creative',cfg],'overworld');
  if(opened)show(true);
  const before=renderer.info.render.frame;
  await new Promise(resolve=>setTimeout(resolve,650));
  return {opened,playing,worldLoaded,frames:renderer.info.render.frame-before,hasGuard:typeof qcGameFrame==='function'};
 });
 console.log('Initial world frame:',probe,log);
 assert(probe.opened&&probe.playing&&probe.worldLoaded&&probe.frames>0,'No real world render after entering a new empty world');
 let state;
 if(publicProbe){
  state=await pageRun(async()=>{
   show(false);
   const opened=await qcEnterWorld([true,null,41853,'survival',{type:'biome',biome:'Plains',difficulty:'peaceful',structures:true,allowCheats:true}],'overworld');
   if(!opened)return {opened};
   show(true);worldTime=130;isNight=true;
   await new Promise(resolve=>setTimeout(resolve,900));
   return {opened,active:playing && worldLoaded,residents:mobs.filter(m=>m.kind==='villager').length};
  });
  console.log('Public nighttime village:',state,log);
 }else{
  state=await pageRun(async()=>{
   const x=60,z=60,base=Math.floor(P.y)-1;
   const heights=new Int16Array(N*N);heights.fill(base);
   const trunk=[x,base+3,z],phantom=[x+3,base+4,z],placed=[x-3,base+4,z],nearby=[x+3,base+4,z+2],standing=[x+6,base+3,z+3];
   data[idx(...trunk)]=8;data[idx(...phantom)]=10;data[idx(...placed)]=10;edits[idx(...placed)]=10;
   // The birch canopy near the work area still has a live birch trunk.
   data[idx(...nearby)]=168;data[idx(...standing)]=19;
   const protectedCrown=[x-2,base+4,z+1],savedTrunk=[x-6,base+2,z+1];
   data[idx(...protectedCrown)]=10;edits[idx(...savedTrunk)]=8;
   qcLandscapedPad(x,z,base,heights,1,1,(dx,dz)=>dx===0&&dz===0,(_x,_z,natural)=>natural,3);
   const canopy=get(...trunk)===0&&get(...phantom)===0&&get(...placed)===10&&get(...nearby)===168&&get(...protectedCrown)===10;
   const mounts=qcVillageBellMounts;
   const geometry=mounts[5].frame.every(part=>part[1]>=12)&&mounts[7].frame.every(part=>part[1]>=12)&&
    [1,2,3,4].every(i=>mounts[i].frame.filter(box=>i===1?box[0]===0:i===2?box[3]===16:i===3?box[2]===0:box[5]===16).length===2);
   const stored=JSON.stringify({keep:'previous save'});
   localStorage.setItem(qc15Slot?qc15SlotKey(qc15Slot):'qc_world',stored);
   const draw=qcRenderCameraWithPowder;
   qcRenderCameraWithPowder=()=>{qcRenderCameraWithPowder=draw;throw Error('fixture frame crash')};
   await new Promise(resolve=>setTimeout(resolve,500));
   const recovery=!playing&&!worldLoaded&&!$('menu').classList.contains('hide')&&$('hud').classList.contains('hide')&&!!$('qc-world-load-error');
   const unchanged=localStorage.getItem(qc15Slot?qc15SlotKey(qc15Slot):'qc_world')===stored;
   return {canopy,geometry,recovery,unchanged};
  });
  console.log('Local safety:',state,log);
  for(const [key,val] of Object.entries(state))assert.equal(val,true,key);
  assert.deepEqual(log,[]);
 }
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
