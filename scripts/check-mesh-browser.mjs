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
  run.mouse=(type,x,y,buttons)=>cdp('Input.dispatchMouseEvent',{type,x,y,clickCount:1,button:'right',buttons},sessionId);
  return run;
 }
 const host=await page();
 await host("document.querySelector('#worlds-btn').click();document.querySelector('#worlds-create').click();qc15WorldTitle.value='Mesher Test';document.querySelector('#world-type').value='flat';document.querySelector('#new-go').click()");
 await poll(()=>host("worldLoaded&&!qcWorldLoading&&playing"));
 // These older overlay/worker comparisons intentionally rebuild entire columns.
 // Keep a legacy save here; section streaming has its own Chrome check.
 if(await host("qc15TallMeshWorld()"))assert(await host("qcEnterWorld([false,{...worldPayload(),generatorVersion:21,edits:{},p:null,sp:null,qcCompassSpawn:null}],'overworld')"),log.join('\n'));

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
 const burst=await host(()=>{
  const key=qc15OverlayKey(P.x,P.z),x=(key%CHUNKS)*C,z=Math.floor(key/CHUNKS)*C,y=Math.floor(P.y)+8;
  const positions=[];
  for(let dz=1;dz<=7;dz+=2)for(let dx=1;dx<=13;dx+=2)positions.push([x+dx,y,z+dz]);
  for(const p of positions)setBlock(...p,0,true);
  build(key%CHUNKS,Math.floor(key/CHUNKS));
  const hadJob=qc15MeshPrepare(key);
  const show=(p,paintOnly=true)=>{
   for(const mesh of paintOnly?qc15MeshOverlays.get(key)?.meshes||[]:chunks[key]){
    const a=mesh.geometry.attributes.position.array,idx=mesh.geometry.index.array;
    for(let j=0;j<idx.length;j+=3){
     if(idx[j]===idx[j+1]||idx[j]===idx[j+2]||idx[j+1]===idx[j+2])continue;
     const c=p.map((_v,k)=>(a[idx[j]*3+k]+a[idx[j+1]*3+k]+a[idx[j+2]*3+k])/3);
     if(c.every((value,k)=>value>=p[k]-.001&&value<=p[k]+1.001))return true;
    }
   }
   return false;
  };
  const timings=[];
  const oldMode=gameMode;gameMode='creative';playing=true;
  try{
   for(let i=0;i<positions.length;i++){
    const t=performance.now();
    qc15UserMeshDepth++;
    try{setBlock(...positions[i],4,true)}finally{qc15UserMeshDepth--;}
    timings.push(performance.now()-t);
    if(!show(positions[0])||!show(positions[i]))return {stage:'place',i,reason:qc15MeshOverlayStats.reason};
   }
   const record=qc15MeshOverlays.get(key);
   const firstMesh=record.pages.get(qc15OverlayPage(qc15OverlayOwner(...positions[0]))).meshes[0];
   const last=positions.at(-1),light=[last[0],last[1]+1,last[2]];
   setBlock(...light,QC_MAGMA_BLOCK,true);qc15QueueMeshLight(light[0],light[2],3);
   const pending=qc15OverlayRefresh.get(key)?.size||0;
   const intact=positions.every(p=>get(...p)===4&&show(p));
   qc15RefreshOverlayPage(performance.now()+10);
   const retained=record.meshes.includes(firstMesh)&&positions.every(p=>show(p));
   const allPainted=record.cells.size,meshes=record.meshes.length;
   globalThis.qcTestBurstDisposed=0;
   for(const mesh of record.meshes)mesh.geometry.addEventListener('dispose',()=>qcTestBurstDisposed++);
   return {key,positions,intact,retained,pending,allPainted,meshes,timings,revised:qc15MeshRevisions.get(key)>hadJob.revision};
  }finally{gameMode=oldMode;playing=false;}
 });
 assert(burst.intact&&burst.retained&&burst.pending>0&&burst.revised&&burst.allPainted>96,JSON.stringify(burst));
 await poll(()=>host('!qc15MeshOverlays.has('+burst.key+')&&!dirtyChunks.has('+burst.key+')'));
 const bakedBurst=await host(`(${JSON.stringify(burst.positions)}).every(p=>get(...p)===4&&chunks[${burst.key}].some(mesh=>mesh.userData.qcChunkOwners&&qc15OwnerSpan(mesh.userData.qcChunkOwners,qc15OverlayOwner(...p))>=0))`);
 assert(bakedBurst);
 assert.equal(await host('qcTestBurstDisposed'),burst.meshes);
 console.log('PASS 28 rapid placements retained through adjacent simulation/lighting edit and successive chunk revisions', {owners:burst.allPainted,worstCallMs:Math.max(...burst.timings)});



 if(fixture){
 await host("qc15MeshWorker.close();setBlock("+[fixture.x,fixture.y,fixture.z].join(',')+",0)");
 await poll(()=>host("!dirtyChunks.has("+fixture.left+")&&!dirtyChunks.has("+fixture.right+")&&qc15MeshStats.fallbacks>0"));
 assert.equal(await host("get("+[fixture.x,fixture.y,fixture.z].join(',')+")"),0);
 console.log('PASS worker-disabled fallback and block removal');
 }
 const lectern=await host(()=>{
  const x=Math.floor(P.x)+2,y=Math.floor(P.y)+6,z=Math.floor(P.z)+2,pos=[x,y,z],key=qc15OverlayKey(x,z);
  const column=Math.floor(qc15OverlayOwner(x,y,z)/(H-MIN_Y));
  setBlock(...pos,QC15_LECTERN,true);
  build(key%CHUNKS,key/CHUNKS|0);
  const oldMode=gameMode,oldCrouch=touchCrouch;
  gameMode='creative';playing=true;touchCrouch=false;
  function visibleBook(){
   const buffer=qcBuildMeshRows(key%CHUNKS,key/CHUNKS|0,null,false,true,new Map([[column,[y]]]),false).next().value[0].u;
   return buffer.some((u,i)=>i%2===0&&Math.floor(u*TILES)===qc15LecternPages[0]%TILES&&buffer[i+1]<1/3);
  }
  try{
   const before=visibleBook();
   giveToHotbar(QC_WRITABLE_BOOK,1,undefined,false);qc15UseLectern(pos,QC_WRITABLE_BOOK);
   const inserted=visibleBook()&&qc15MeshOverlays.has(key)&&qc15Lecterns.get(idx(...pos))?.id===QC_WRITABLE_BOOK;
   const save=JSON.parse(JSON.stringify(worldPayload()));
   touchCrouch=true;qc15UseLectern(pos,0);
   const removed=!visibleBook()&&!qc15Lecterns.has(idx(...pos));
   const [r,g,b,a]=cx.getImageData(qcAtlasTileX(qc15LecternPages[0])+5,qcAtlasPixelY(qc15LecternPages[0])+6,1,1).data;
   return {before,inserted,removed,paper:a===255&&r>g&&g>b,stored:save.qc15Lecterns.some(([k,row])=>k===idx(...pos)&&row.id===QC_WRITABLE_BOOK)};
  }finally{playing=false;gameMode=oldMode;touchCrouch=oldCrouch;}
 });
 assert(!lectern.before&&lectern.inserted&&lectern.removed&&lectern.paper&&lectern.stored,JSON.stringify(lectern));
 console.log('PASS blank lectern, immediate textured open book, persisted state, and immediate removal');

 const gravity=await host(()=>{
  const x=(Math.floor(P.x/C)*C)+5,z=(Math.floor(P.z/C)*C)+5,y=Math.floor(P.y)+3;
  const key=qc15OverlayKey(x,z),source=[y+3,y+4,y+5];
  const originalMode=gameMode;
  gameMode='creative';playing=true;
  try{
   for(let k=-1;k<=6;k++)setBlock(x,y+k,z,0,true);
   setBlock(x,y-1,z,4,true);setBlock(x,y+2,z,4,true);
   for(const h of source)setBlock(x,h,z,5,true);
   build(key%CHUNKS,key/CHUNKS|0);
   const owners=source.map(h=>qc15OverlayOwner(x,h,z));
   const baked=owners.map(owner=>{
    const mesh=chunks[key].find(cell=>cell.userData.qcChunkOwners&&qc15OwnerSpan(cell.userData.qcChunkOwners,owner)>=0);
    if(!mesh)return null;
    const spans=mesh.userData.qcChunkOwners,index=qc15OwnerSpan(spans,owner);
    const array=mesh.geometry.index.array;
    return {array,start:spans[index+1],end:spans[index+3]??array.length};
   });
   fallQueue.length=0;setBlock(x,y+2,z,0,true);
   let moving=0,ghost=false,flash=false;
   for(let i=0;i<100;i++){
    stepFall(.02);updateFalling(.02);
    const live=falling.filter(f=>f.x===x&&f.z===z&&f.id===5);
    moving=Math.max(moving,live.length);
    for(let j=0;j<source.length;j++){
     const span=baked[j],h=source[j];
     if(span&&get(x,h,z)===0&&new Set(span.array.slice(span.start,span.end)).size>1)ghost=true;
    }
    for(let j=0;j<3;j++){
     const height=y+j;
     if(get(x,height,z)===5&&!qc15MeshOverlays.get(key)?.cells.has(qc15OverlayOwner(x,height,z)))flash=true;
    }
   }
   return {moving,ghost,flash,settled:[0,1,2].map(j=>get(x,y+j,z)),remaining:falling.filter(f=>f.x===x&&f.z===z).length,sourceBaked:baked.filter(Boolean).length};
  }finally{playing=false;gameMode=originalMode;}
 });
 assert(gravity.moving>=2&&!gravity.ghost&&!gravity.flash&&gravity.sourceBaked===3&&gravity.remaining===0,JSON.stringify(gravity));
 assert.deepEqual(gravity.settled,[5,5,5]);
 console.log('PASS collapsing three-block sand column has no stale source geometry or missing landing frame',gravity);


 const lava=await host(()=>{
  const x=Math.floor(P.x)+2,y=Math.floor(P.y)+5,z=Math.floor(P.z)+2,pos=[x,y,z],oldMode=gameMode;
  const oldPlayer={x:P.x,y:P.y,z:P.z,yaw:P.yaw,pitch:P.pitch},oldHeld=hotbar[activeSlot];
  for(let h=y+1;h<=y+6;h++)setBlock(x,h,z,0,true);
  setBlock(x,y-1,z,3,true);
  Object.assign(P,{x:x+.5,y:y+1,z:z+.5,yaw:0,pitch:-1.55});
  playing=true;gameMode='survival';
  try{
   setBlock(...pos,LAVA_SOURCE,true);
   const aimed=ray();const targeted=aimed?.c.join(',')===pos.join(',');
   const before=drops.length;
   act(false,true);
   mining=true;mineT=100;updateMining(.2);mining=false;
   const protectedSource=get(...pos)===LAVA_SOURCE&&!drops.slice(before).some(d=>isLava(d.id));
   giveToHotbar(QC_BUCKET,1,undefined,false);hotbar[activeSlot]=QC_BUCKET;qcSyncHotStacks();
   const collected=qcUseBucket(true,QC_BUCKET)&&get(...pos)===0&&P.inv[QC_LAVA_BUCKET]>=1;
   setBlock(...pos,LAVA_FLOW,true);
   const flowIgnored=ray()?.c.join(',')!==pos.join(',')&&!qcBucketRay();
   setBlock(...pos,0,true);return {targeted,protectedSource,collected,flowIgnored};
  }finally{mining=false;playing=false;gameMode=oldMode;Object.assign(P,oldPlayer);hotbar[activeSlot]=oldHeld;qcSyncHotStacks();}
 });
 assert(Object.values(lava).every(Boolean),JSON.stringify(lava));
 console.log('PASS survival cannot mine or drop lava; an empty bucket still collects a source, not flowing lava');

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


 const snowShadow=await host(()=>{
  const x=45,y=23,z=45,key=qc15OverlayKey(x,z),layer=83+0;
  cfg.smoothLighting=true;gameMode='creative';playing=true;
  for(let a=-1;a<=2;a++)for(let b=-1;b<=1;b++){
   setBlock(x+a,y-1,z+b,3,true);
   setBlock(x+a,y,z+b,layer,true);
   for(let h=1;h<=5;h++)setBlock(x+a,y+h,z+b,0,true);
  }
  setBlock(x+1,y+4,z,3,true);
  build(key%CHUNKS,key/CHUNKS|0);
  const owner=qc15OverlayOwner(x,y,z),top=y+snowDepth(layer)/8;
  const samples=meshes=>{
   const selected=new Set();
   for(const mesh of meshes){
    const pos=mesh.geometry.attributes.position.array,colors=mesh.geometry.attributes.color.array;
    const size=mesh.geometry.attributes.color.itemSize;
    const shift=mesh.position;
    const index=mesh.geometry.index.array;
    for(let i=0;i<index.length;i+=3){
     const a=index[i],b=index[i+1],c=index[i+2];if(a===b||b===c||a===c)continue;
     const indices=[a,b,c];
     if(!indices.every(k=>Math.abs(pos[k*3+1]+shift.y-top)<.002))continue;
     const center=dim=>indices.reduce((sum,k)=>sum+pos[k*3+dim],0)/3+(dim===0?shift.x:shift.z);
     if(center(0)<=x||center(0)>=x+1||center(2)<=z||center(2)>=z+1)continue;
     for(const k of indices)selected.add(Math.round(colors[k*size]*1000)/1000);
    }
   }
   return [...selected].sort((a,b)=>a-b);
  };
  const before=samples(chunks[key]);
  qc15UserMeshDepth++;
  try{setBlock(x+1,y+4,z,0,true)}finally{qc15UserMeshDepth--;playing=false;}
  const record=qc15MeshOverlays.get(key),patched=record?.cells.has(owner);
  const after=samples(record?.meshes||[]);
  return {before,after,patched,dirty:dirtyChunks.has(key)};
 });
 assert(snowShadow.patched&&snowShadow.dirty&&snowShadow.before.length>1&&snowShadow.after[0]>snowShadow.before[0],JSON.stringify(snowShadow));
 console.log('PASS smooth snow has corner gradients and losing nearby roof updates the exposed receiver before chunk rebuild',snowShadow);
 const held=await host(()=>{
  const x=56,z=56,y=23,key=qc15OverlayKey(x,z);
  cfg.captureMouse=false;gameMode='creative';playing=true;P.x=x+.5;P.y=y+4;P.z=z+.5;P.pitch=-1.55;P.yaw=0;P.fly=true;
  P.vx=P.vy=P.vz=0;
  for(let dy=-1;dy<=5;dy++)setBlock(x,y+dy,z,dy===-1?3:0,true);
  build(key%CHUNKS,key/CHUNKS|0);
  giveToHotbar(4,1,undefined,false);
  globalThis.qcRmbFixture=[];
  const place=qcPlaceBlock;
  qcPlaceBlock=(id,hit,target)=>{
   const point=hit.prev,before=point?get(...point):0,result=place(id,hit,target),record=qc15MeshOverlays.get(key);
   if(qcHeldBlock&&point&&get(...point)!==before){
    const owner=qc15OverlayOwner(...point),page=record?.pages.get(qc15OverlayPage(owner));
    const triangles=page?.meshes.some(mesh=>{
     const vertices=mesh.geometry.attributes.position.array,positions=mesh.geometry.index.array;
     for(let i=0;i<positions.length;i+=3){
      if(new Set([positions[i],positions[i+1],positions[i+2]]).size!==3)continue;
      if(point.every((n,k)=>{
       const c=(vertices[positions[i]*3+k]+vertices[positions[i+1]*3+k]+vertices[positions[i+2]*3+k])/3;
       return c>=n-.001&&c<=n+1.001;
      }))return true;
     }
     return false;
    });
    qcRmbFixture.push({point,id:get(...point),interactive:qc15UserMeshDepth>0,triangles:!!triangles});
   }
   return result;
  };
  globalThis.qcRestoreRmbFixture=()=>{qcPlaceBlock=place};
  const rect=canvas.getBoundingClientRect();return {x:rect.left+rect.width/2,y:rect.top+rect.height/2,hit:ray()?.prev,id:hotbar[activeSlot]};
 });
 assert.deepEqual(held.hit,[56,23,56]);assert.equal(held.id,4);
 let heldWrites;
 try{
  await host.mouse('mousePressed',held.x,held.y,2);
  await poll(()=>host('qcRmbFixture.length>=2'));
  assert.equal(await host('qcHeldBlock'),4);
  heldWrites=await host('qcRmbFixture.slice()');
  assert(heldWrites.every(row=>row.interactive&&row.triangles&&row.id===4),JSON.stringify(heldWrites));
 }finally{
  await host.mouse('mouseReleased',held.x,held.y,0);
  await host('qcRestoreRmbFixture()');
 }
 assert.equal(await host('qcHeldBlock'),0);
 console.log('PASS trusted held RMB paints repeated block placements before release',heldWrites);
 const kelp=await host(()=>{
  const x=Math.floor(P.x)+2,y=Math.floor(P.y)+5,z=Math.floor(P.z)+2;
  const oldMode=gameMode,oldPlayer={x:P.x,y:P.y,z:P.z,yaw:P.yaw,pitch:P.pitch},oldHeld=hotbar[activeSlot];
  const aimDown=(a,b)=>Object.assign(P,{x:a+.5,y:b,z:z+.5,yaw:0,pitch:-1.55});
  const dropsOf=(start,id)=>drops.slice(start).filter(d=>d.id===id).reduce((n,d)=>n+d.count,0);
  gameMode='survival';playing=true;
  try{
   for(const a of [x,x+1,x+2]){
    setBlock(a,y-1,z,4,true);
    for(let h=y;h<=y+5;h++)setBlock(a,h,z,0,true);
    setBlock(a,y,z,QC_KELP,true);
   }
   setBlock(x,y+1,z,QC_KELP,true);setBlock(x,y+2,z,9,true);
   giveToHotbar(5,2,undefined,false);qcSetHotStack(activeSlot,5);
   aimDown(x,y+4);const startFall=drops.length,first={h:ray(true),held:qcHandItem(false),inv:P.inv[5],activeSlot};
   const placedAbove=!!act(true,false)&&get(x,y+2,z)===5;first.after=[get(x,y+2,z),get(x,y+3,z)];
   for(let i=0;i<92;i++){stepFall(.02);updateFalling(.02);}
   const landed=get(x,y,z)===5&&get(x,y+1,z)===9;
   const crushedBoth=dropsOf(startFall,QC_KELP)===2&&dropsOf(startFall,5)===0;
   aimDown(x+1,y+2);const startDirect=drops.length,second={h:ray(true),held:qcHandItem(false),inv:P.inv[5]};
   const direct=!!act(true,false)&&get(x+1,y,z)===5&&dropsOf(startDirect,QC_KELP)===1;second.after=[get(x+1,y,z),dropsOf(startDirect,QC_KELP)];
   hotbar[activeSlot]=0;qcSyncHotStacks();aimDown(x+2,y+1);
   const startMine=drops.length,targeted=ray()?.c.join(',')===[x+2,y,z].join(',');
   mining=true;qcClearMiningProgress();updateMining(.06);qcDrawMiningDecal(ray(),true);updateMining(.01);mining=false;
   const hand=get(x+2,y,z)===9&&dropsOf(startMine,QC_KELP)===1;
   return {placedAbove,landed,crushedBoth,direct,targeted,hand,diag:{first,second,landed:[get(x,y,z),get(x,y+1,z),get(x,y+2,z)],drops:drops.slice(startFall).map(q=>[q.id,q.count])}};
  }finally{mining=false;playing=false;gameMode=oldMode;Object.assign(P,oldPlayer);hotbar[activeSlot]=oldHeld;qcSyncHotStacks();}
 });
 assert(Object.entries(kelp).every(([k,v])=>k==="diag"||v===true),JSON.stringify(kelp));
 console.log('PASS sand crushes kelp in a water column and on direct placement; survival bare-hand harvest yields kelp');
 console.log(await host("qc15MeshStats"));
 assert.deepEqual(log,[]);
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
