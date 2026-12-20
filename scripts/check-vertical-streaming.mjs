import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:true});
game.server.listen(0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-15-'));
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
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 });
 async function page(){
  const {browserContextId}=await cdp('Target.createBrowserContext');
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);
  const run=async expression=>{
   if(typeof expression==='function')expression='('+expression.toString()+')()';
   const m=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
   if(m.exceptionDetails)throw Error([m.exceptionDetails.exception?.description||m.exceptionDetails.text,...log].join("\n"));
   return m.result.value;
  };
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5},sessionId);
 await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  run.mouse=(type,x,y,buttons)=>cdp('Input.dispatchMouseEvent',{type,x,y,clickCount:1,button:'right',buttons},sessionId);
  return run;
 }
 const host=await page();
 const entered=await host("qcEnterWorld([true,null,18631,'creative',{type:'flat',structures:false,biome:'Plains',allowCheats:true}],'overworld')");
 assert(entered,log.join('\n'));
 await host("show(true)");
 await poll(()=>host("worldLoaded&&!qcWorldLoading&&playing&&!!qc15MeshApi")).catch(async e=>{console.log(await host("({worldLoaded,qcWorldLoading,playing,api:!!qc15MeshApi,hidden:document.hidden,panoramaMenu})"),log);throw e});
 const data=await host(()=>{
  const previous={playing,fast:qc15FastFrameRun,last:qc15LastFlush};
  let budget;
  try {
   playing=true;qc15LastFlush=0;qc15FastFrameRun=0;
   for(let i=1;i<=12;i++)budget=qc15MeshBudget(i*16.67,'low',true);
   const good=budget;
   const slow=qc15MeshBudget(255,'low',true),idle=qc15MeshBudget(270,'low',false);
   Object.assign(P,{vx:0,vz:-7,yaw:0,fly:true});
   qc15SetStreamFocus(-1,-1,4096);
   const focus={...qc15StreamFocus},key=qc15OverlayKey(P.x,P.z);
   const before=qc15MeshScore(key-2*CHUNKS,focus,1024),behind=qc15MeshScore(key+2*CHUNKS,focus,1024);
   Object.assign(P,{vx:0,vz:0,vy:0,fly:false});
   qc15SetStreamFocus(-1,-1,4096);
   return {good,slow,idle,touch,fast:focus.mobileFast,stationary:qc15StreamFocus.mobileFast,ahead:focus.aheadZ,before,behind,limits:[MIN_Y,H]};
  }finally{playing=previous.playing;qc15LastFlush=previous.last;qc15FastFrameRun=previous.fast;}
 });
 assert.deepEqual(data.limits,[-64,129]);
 assert(data.touch&&data.fast&&!data.stationary&&data.ahead<-10&&data.before<data.behind,JSON.stringify(data));
 assert(data.good.boost&&data.good.ms>2&&data.good.ms<=3);
 assert.deepEqual(data.slow,{ms:2,boost:false});
 assert.deepEqual(data.idle,{ms:2,boost:false});
 console.log('PASS touch look-ahead, normal standing budget, capped boost, and slow-frame cutoff',data);
 const f=await host(()=>{
  playing=false;cfg.dist=44;P.y=112;
  const x=(Math.floor(P.x/C)*C)+5,z=(Math.floor(P.z/C)*C)+5,y=-56,key=qc15OverlayKey(x,z);
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)setBlock(x+dx,y+dy,z+dz,0,true);
  setBlock(x,y,z,4,true);
  setBlock(x,-33,z,3,true);setBlock(x,-32,z,3,true);
  setBlock(x,128,z,4,true);
  const a=qc15FaceSnapshot(key%CHUNKS,key/CHUNKS|0,-64,-32),b=qc15FaceSnapshot(key%CHUNKS,key/CHUNKS|0,-32,0);
  const col=(x%16)*16+(z%16),below=qc15MeshApi.buildFacePlan(a)[col*32+31],above=qc15MeshApi.buildFacePlan(b)[col*32];
  globalThis.qcSectionFixture={x,y,z,key,disposed:0};
  return {key,below,above,upper:qc15SectionTop(qc15SectionCount()-1),withinNearRadius:qc15SectionFloorAt(20,1)===0};
 });
 assert(!(f.below&8)&&!(f.above&4)&&f.upper===129&&f.withinNearRadius,JSON.stringify(f));
 const read=()=>host(()=>{
  const {x,y,z,key,disposed}=qcSectionFixture,bands=qc15MeshSections.get(key);
  const has=(s,owner)=>bands?.get(s)?.meshes.some(m=>qc15OwnerSpan(m.userData.qcChunkOwners,owner)>=0)||false;
  return {value:get(x,y,z),cap:get(x,128,z),floor:qc15SectionFloor,deep:has(0,qc15OverlayOwner(x,y,z)),
   top:has(5,qc15OverlayOwner(x,128,z)),disposed,bands:[...(bands?.keys()||[])],stats:{...qc15MeshStats}};
 });
 await poll(async()=>{const a=await read();return a.top&&a.floor===2&&!a.bands.includes(0)}).catch(async e=>{console.log(await read(),log);throw e});
 const surface=await read();
 assert.equal(surface.value,4);
 await host("P.y=-54");
 await poll(async()=>{const a=await read();return a.deep&&a.floor===0}).catch(async e=>{console.log(await read(),log);throw e});
 const down=await host(()=>{
  const f=qcSectionFixture,group=qc15MeshSections.get(f.key).get(0).meshes;
  for(const m of group)m.geometry.addEventListener('dispose',()=>f.disposed++);
  return group.length;
 });
 assert(down>0);
 await host("P.y=112");
 await poll(async()=>{const r=await read();return !r.bands.includes(0)&&r.disposed===down}).catch(async e=>{console.log(await read(),log);throw e});
 const up=await read();assert.equal(up.value,4);assert.equal(up.cap,4);assert(up.top);
 await host("P.y=-54");
 await poll(async()=>{const a=await read();return a.deep&&a.floor===0});
 const reloaded=await read();assert.equal(reloaded.value,4);
 console.log('PASS sliced meshes, worker Y halo, top placement, deep eviction/disposal and untouched edit reload',f,up.disposed);
 const old=await host("qcEnterWorld([false,{v:'1.6.1',generatorVersion:21,seed:18631,worldConfig:{type:'flat',structures:false},qcFlatTerrain:true,edits:{}}],'overworld')");
 assert(old,log.join('\n'));
 const cleared=await host("({height:[MIN_Y,H],enabled:qc15TallMeshWorld(),sections:qc15MeshSections.size,floor:qc15SectionFloor})");
 assert.deepEqual(cleared,{height:[-32,64],enabled:false,sections:0,floor:-1});
 console.log('PASS switching to a legacy world clears tall section state',cleared);
 assert.deepEqual(log,[]);
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
