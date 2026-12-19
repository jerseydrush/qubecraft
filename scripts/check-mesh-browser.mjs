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
 let fixture;
 if(!process.env.QC_MESH_LOCAL_ONLY){
 const streaming=await host(()=>{
  const baseline=Array.from({length:CHUNKS*CHUNKS},(_,key)=>key).filter(key=>qcChunkDistance(key)<Math.min(cfg.dist+12,27)**2).length;
  const lookX=C*3+C/2,lookZ=C*3+C/2,center=3+3*CHUNKS;
  const focus={x:lookX,z:lookZ,lookX:0,lookZ:-1,aheadX:0,aheadZ:0,target:-1,player:center};
  return {warm:qc15MeshStats.lastWarmChunks,baseline,centerReady:!!chunks[Math.floor(P.x/C)+Math.floor(P.z/C)*CHUNKS],
   forward:qc15MeshScore(center-2*CHUNKS,focus,4*C*C),behind:qc15MeshScore(center+2*CHUNKS,focus,4*C*C)};
 });
 assert(streaming.centerReady&&streaming.warm<streaming.baseline);
 assert(streaming.forward<streaming.behind);
 const aheadKey=await host("Math.floor(P.x/C)+(Math.floor(P.z/C)-2)*CHUNKS");
 const beginStream=Date.now();
 await poll(()=>host("!!chunks["+aheadKey+"]")).catch(async error=>{
  console.log('streaming diagnostics',await host('({mesh:qc15MeshStats,queued:qcWorldMeshQueue.size,jobs:[...qc15MeshJobs.values()].map(x=>x.phase),playing})'),log);throw error;
 });
 const aheadAt={loaded:true,timeMs:Date.now()-beginStream};
 console.log('PASS spawn budget, camera ranking, forward background streaming',streaming,aheadAt);
 fixture=await host(()=>{
  // Freeze simulation while retaining the actual rAF/Worker mesh pipeline.
  playing=false;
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
 const equality=await host("(()=>{const out=[];for(const key of "+JSON.stringify([fixture.left,fixture.right])+"){const signature=()=>chunks[key].map(m=>Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,v])=>[k,Array.from(v.array)])));const worker=signature();build(key%CHUNKS,key/CHUNKS|0);const sync=signature();const differences=[];for(let i=0;i<Math.max(worker.length,sync.length);i++)for(const attr of new Set([...Object.keys(worker[i]||{}),...Object.keys(sync[i]||{})])){const w=worker[i]?.[attr]||[],b=sync[i]?.[attr]||[];const j=w.findIndex((x,k)=>x!==b[k]);if(w.length!==b.length||j>=0)differences.push({mesh:i,attr,lengths:[w.length,b.length],first:j,worker:w.slice(Math.max(0,j),Math.max(0,j)+6),sync:b.slice(Math.max(0,j),Math.max(0,j)+6)});}out.push(differences);}return out})()");
 if(equality.some(ch=>ch.length))console.log('mesh difference',JSON.stringify(equality));
 assert.deepEqual(equality,[[],[]]);
 assert(await host("window.qc15TestDisposed.length>=2"));
 console.log('PASS exact worker/fallback chunk geometry and seam invalidation');
 const cpuMask=await host(()=>{
  const cx=Math.floor(P.x/C),cz=Math.floor(P.z/C);
  const fixture=qc15FaceSnapshot(cx,cz),plan=qc15MeshApi.buildFacePlan(fixture);
  let hiddenOpaque=0,at=0;
  for(let x=cx*C;x<(cx+1)*C;x++)for(let z=cz*C;z<(cz+1)*C;z++)for(let y=MIN_Y;y<H;y++,at++){
   if(!plan[at]&&fixture.flags[get(x,y,z)])hiddenOpaque++;
  }
  function measure(fast){
   const previous=qcMeshLighting,wasBuilding=qcLavaLightBuilding;
   qcMeshLighting={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};
   const start=performance.now();
   try{
    const rows=qcBuildMeshRows(cx,cz,null,false,fast);let state=rows.next();while(!state.done)state=rows.next();
    return {elapsed:performance.now()-start,geometry:state.value};
   }finally{qcMeshLighting=previous;qcLavaLightBuilding=wasBuilding}
  }
  measure(false);measure(true);
  const cpu=[],prepass=[];
  const equal=JSON.stringify(measure(false).geometry)===JSON.stringify(measure(true).geometry);
  for(let i=0;i<8;i++){
   if(i&1){prepass.push(measure(true).elapsed);cpu.push(measure(false).elapsed)}
   else{cpu.push(measure(false).elapsed);prepass.push(measure(true).elapsed)}
  }
  const median=values=>{values.sort((a,b)=>a-b);return (values[3]+values[4])*.5};
  return {hiddenOpaque,equal,baselineMs:median(cpu),prefilterMs:median(prepass)};
 });
 assert(cpuMask.equal&&cpuMask.hiddenOpaque>0);
 console.log('PASS CPU mask matches legacy emission, internal benchmark',cpuMask);
 }
 const action=await host(()=>{
  qcWorldMeshQueue.clear();dirtyChunks.clear();qc15ClearMeshJobs();
  const x=Math.floor(P.x/C)*C,z=Math.floor(P.z)+5;
  const y=Math.floor(P.y)+4,key=qc15OverlayKey(x,z),seam=qc15OverlayKey(x-1,z);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)setBlock(x+dx,y+dy,z+dz,0,true);
  setBlock(x,y-1,z,3,true);setBlock(x,y,z,4,true);
  build(key%CHUNKS,key/CHUNKS|0);build(seam%CHUNKS,seam/CHUNKS|0);
  dirtyChunks.add(key);const stale=qc15MeshPrepare(key);
  const originalMode=gameMode;
  gameMode='creative';playing=true;P.x=x+.5;P.y=y+3;P.z=z+.55;P.yaw=0;P.pitch=-1.55;
  P.inv[4]=16;hotbar[activeSlot]=4;
  function targetTriangles(){
   let count=0;
   for(const mesh of qc15MeshOverlays.get(key)?.meshes||[]){
    const index=mesh.geometry.index.array,p=mesh.geometry.attributes.position.array;
    for(let i=0;i<index.length;i+=3){
     const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
     const tx=(p[a]+p[b]+p[c])/3,ty=(p[a+1]+p[b+1]+p[c+1])/3,tz=(p[a+2]+p[b+2]+p[c+2])/3;
     if(tx>=x-.001&&tx<=x+1.001&&ty>y+.001&&ty<=y+1.001&&tz>=z-.001&&tz<=z+1.001)count++;
    }
   }
   return count;
  }
  const id=qc15OverlayOwner(x,y,z),baseMesh=chunks[key].find(mesh=>mesh.userData.qcChunkOwners&&qc15OwnerSpan(mesh.userData.qcChunkOwners,id)>=0);
  const owners=baseMesh?.userData.qcChunkOwners,indices=baseMesh?.geometry.index.array,span=owners?qc15OwnerSpan(owners,id):-1;
  const first=owners?.[span+1],last=owners?.[span+3]??indices?.length;
  const before=indices&&new Set(indices.slice(first,last)).size;
  act(false,true);
  const bakedBreak=before>1&&new Set(indices.slice(first,last)).size===1&&get(x,y,z)===0&&qc15MeshOverlays.has(key);
  const boxes=[];
  for(let i=0;i<3;i++){
   const preview=ray();
   act(true,false);boxes.push({id:get(x,y,z),triangles:targetTriangles(),overlay:qc15MeshOverlays.has(key),neighbour:qc15MeshOverlays.has(seam),reason:qc15MeshOverlayStats.reason,preview:preview?.c});
   act(false,true);boxes.push({id:get(x,y,z),triangles:targetTriangles(),overlay:qc15MeshOverlays.has(key),neighbour:qc15MeshOverlays.has(seam)});
  }
  const special=[];
  const place=(block)=>{qc15UserMeshDepth++;try{setBlock(x,y,z,block,true)}finally{qc15UserMeshDepth--;}};
  const glass=QC_GLASS.keys().next().value;
  for(const [block,batch] of [[QC_REDSTONE_TORCH,null],[glass,4],[QC_STONECUTTER,6],[QC_ENCHANT_TABLE,7]]){
   place(block);
   const visible=targetTriangles()>0&&(batch===null||qc15MeshOverlays.get(key)?.meshes.some(mesh=>mesh.userData.qcChunkBatch===batch));
   place(0);
   special.push(visible&&targetTriangles()===0&&qc15MeshOverlays.has(key));
  }
  // Ordinary blocks next to a special shape must not fall back to a full rebuild.
  setBlock(x+1,y,z,glass,true);build(key%CHUNKS,key/CHUNKS|0);
  place(4);
  const glassAdjacent=targetTriangles()>0;
  place(0);
  const noMeshKey=Array.from({length:CHUNKS*CHUNKS},(_,k)=>k).find(k=>!chunks[k]);
  const noMesh=noMeshKey!==undefined&&!qc15PatchInteractiveMesh(noMeshKey%CHUNKS*C+1,y,Math.floor(noMeshKey/CHUNKS)*C+1,0,4);
  playing=false;gameMode=originalMode;
  return {boxes,bakedBreak,before,spans:chunks[key].map(mesh=>[mesh.userData.qcChunkBatch,mesh.userData.qcChunkOwners?.length||0]),key,seam,x,y,z,special,glassAdjacent,noMesh,stale:stale.revision<qc15MeshRevisions.get(key),ms:qc15MeshOverlayStats.paintMs};
 });
 console.log('Local edit action diagnostic',action);
 assert.equal(action.boxes.length,6);
 for(const [i,box] of action.boxes.entries()){
  assert(box.overlay&&box.neighbour);
  if(i%2===0){assert.equal(box.id,4);assert(box.triangles>0);}
  else {assert.equal(box.id,0);assert.equal(box.triangles,0);}
 }
 assert(action.bakedBreak&&action.noMesh&&action.special.every(Boolean)&&action.glassAdjacent&&action.stale);
 await poll(()=>host("!dirtyChunks.has("+action.key+")&&!dirtyChunks.has("+action.seam+")"));
 assert.equal(await host("qc15MeshOverlays.size"),0);
 assert(await host("(()=>{const id=qc15OverlayOwner("+[action.x,action.y,action.z].join(",")+");return chunks["+action.key+"].every(mesh=>!mesh.userData.qcChunkOwners||qc15OwnerSpan(mesh.userData.qcChunkOwners,id)<0)})()"));
 console.log('PASS same-turn triangles, rapid real act place/break, stale Worker, glass, torch, animated blocks and no-mesh fallback');


 if(fixture){
 await host("qc15MeshWorker.close();setBlock("+[fixture.x,fixture.y,fixture.z].join(',')+",0)");
 await poll(()=>host("!dirtyChunks.has("+fixture.left+")&&!dirtyChunks.has("+fixture.right+")&&qc15MeshStats.fallbacks>0"));
 assert.equal(await host("get("+[fixture.x,fixture.y,fixture.z].join(',')+")"),0);
 console.log('PASS worker-disabled fallback and block removal');
 }
 const dense=await host(()=>{
  const cx=Math.floor(P.x/C),cz=Math.floor(P.z/C),key=cx+cz*CHUNKS;
  const x0=cx*C,z0=cz*C,y0=Math.floor(P.y)+6;
  for(let x=x0;x<x0+C;x++)for(let z=z0;z<z0+C;z++)for(let y=y0;y<y0+18;y++){
   data[idx(x,y,z)]=(x+y+z)%2?4:0;
  }
  build(cx,cz);
  const ownerPairs=Math.max(...chunks[key].map(mesh=>(mesh.userData.qcChunkOwners?.length||0)/2));
  const x=x0+3,z=z0+4,y=y0+2+((x+z+y0+2)%2===0?1:0);
  playing=true;qc15UserMeshDepth++;
  try{setBlock(x,y,z,0,true);}finally{playing=false;qc15UserMeshDepth--;}
  return {ownerPairs,visual:qc15MeshOverlays.has(key),reason:qc15MeshOverlayStats.reason};
 });
 assert(dense.ownerPairs>1536&&dense.visual,JSON.stringify(dense));
 console.log('PASS dense chunks retain enough owner spans for immediate removal',dense);
 console.log(await host("qc15MeshStats"));
 assert.deepEqual(log,[]);
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
