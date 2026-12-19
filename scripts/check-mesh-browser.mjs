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
  await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  return run;
 }
 const host=await page();
 await host("document.querySelector('#worlds-btn').click();document.querySelector('#worlds-create').click();qc15WorldTitle.value='Mesher Test';document.querySelector('#world-type').value='flat';document.querySelector('#new-go').click()");
 await poll(()=>host("worldLoaded&&!qcWorldLoading&&playing"));
 await poll(()=>host("!!qc15MeshWorker"));
 const streaming=await host(()=>{
  const baseline=Array.from({length:CHUNKS*CHUNKS},(_,key)=>key).filter(key=>qcChunkDistance(key)<Math.min(cfg.dist+12,27)**2).length;
  const lookX=C*3+C/2,lookZ=C*3+C/2,center=3+3*CHUNKS;
  const focus={x:lookX,z:lookZ,lookX:0,lookZ:-1,aheadX:0,aheadZ:0,target:-1,player:center};
  return {warm:qc15MeshStats.lastWarmChunks,baseline,centerReady:!!chunks[Math.floor(P.x/C)+Math.floor(P.z/C)*CHUNKS],
   forward:qc15MeshScore(center-2*CHUNKS,focus,4*C*C),behind:qc15MeshScore(center+2*CHUNKS,focus,4*C*C)};
 });
 assert(streaming.centerReady&&streaming.warm<streaming.baseline);
 assert(streaming.forward<streaming.behind);
 const aheadAt=await host(async()=>{
  const x=Math.floor(P.x/C),z=Math.floor(P.z/C),target=x+(z-2)*CHUNKS;
  const start=performance.now();for(let frame=0;frame<500&&!chunks[target];frame++)await new Promise(resolve=>requestAnimationFrame(resolve));
  return {loaded:!!chunks[target],timeMs:performance.now()-start};
 });
 assert(aheadAt.loaded);
 console.log('PASS spawn budget, camera ranking, forward background streaming',streaming,aheadAt);
 const fixture=await host(()=>{
  qcWorldMeshQueue.clear();dirtyChunks.clear();qc15ClearMeshJobs();
  const x=Math.floor(P.x/C)*C,y=Math.floor(P.y)+3,z=Math.floor(P.z)+3;
  const right=Math.floor(x/C)+Math.floor(z/C)*CHUNKS,left=right-1;
  const marks=[];
  for(const mesh of [...(chunks[left]||[]),...(chunks[right]||[])])mesh.geometry.addEventListener('dispose',()=>marks.push(1));
  window.qc15TestDisposed=marks;
  const previous=[qc15MeshStats.workerPlans,qc15MeshStats.workerBatches];
  setBlock(x-1,y,z,4);setBlock(x,y,z,4);
  return {x,y,z,right,left,previous,immediate:get(x,y,z)===4,neighbors:[...dirtyChunks]};
 });
 assert(fixture.immediate);
 assert.deepEqual(fixture.neighbors.sort((a,b)=>a-b),[fixture.left,fixture.right]);
 await poll(()=>host("!dirtyChunks.has("+fixture.left+")&&!dirtyChunks.has("+fixture.right+")&&qc15MeshStats.workerBatches>="+(fixture.previous[1]+2))).catch(async error=>{console.log('Diagnostic',fixture,await host('({stats:qc15MeshStats,dirty:[...dirtyChunks],working:[...qc15MeshJobs].map(([k,j])=>[k,j.phase,j.revision]),worker:!!qc15MeshWorker})'),log);throw error});
 const equality=await host("(()=>{const out=[];for(const key of "+JSON.stringify([fixture.left,fixture.right])+"){const signature=()=>chunks[key].map(m=>Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,v])=>[k,Array.from(v.array)])));const worker=signature();build(key%CHUNKS,key/CHUNKS|0);const sync=signature();out.push(JSON.stringify(worker)===JSON.stringify(sync));}return out})()");
 assert.deepEqual(equality,[true,true]);
 assert(await host("window.qc15TestDisposed.length>=2"));
 console.log('PASS exact worker/fallback chunk geometry and seam invalidation');
 await host("qc15MeshWorker.close();setBlock("+[fixture.x,fixture.y,fixture.z].join(',')+",0)");
 await poll(()=>host("!dirtyChunks.has("+fixture.left+")&&!dirtyChunks.has("+fixture.right+")&&qc15MeshStats.fallbacks>0"));
 assert.equal(await host("get("+[fixture.x,fixture.y,fixture.z].join(',')+")"),0);
 console.log('PASS worker-disabled fallback and block removal');
 console.log(await host("qc15MeshStats"));
 assert.deepEqual(log,[]);
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
