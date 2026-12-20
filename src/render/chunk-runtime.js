'use strict';
// Chunk scheduler: gameplay mutations enqueue only; mesh work is amortized in rAF.
// A revision covers every dirtiness path, including world/relay edits and lighting.
const qc15MeshRevisions=new Map(),qc15MeshJobs=new Map(),qc15MeshLightEdits=new Set(),qc15ConfirmedMeshEdits=new Map();
class QC15DirtyChunkSet extends Set {
 add(key){
  qc15MeshRevisions.set(key,(qc15MeshRevisions.get(key)||0)+1);
  return super.add(key);
 }
}
const dirtyChunks=new QC15DirtyChunkSet(),qc15InteractiveKeys=new Map();
let qc15UserMeshDepth=0;
function qc15MarkInteractiveMesh(x,z){
 const now=performance.now(),minX=Math.max(0,Math.floor((x-1)/C)),maxX=Math.min(CHUNKS-1,Math.floor((x+1)/C)),minZ=Math.max(0,Math.floor((z-1)/C)),maxZ=Math.min(CHUNKS-1,Math.floor((z+1)/C));
 for(let cz=minZ;cz<=maxZ;cz++)for(let cx=minX;cx<=maxX;cx++)qc15InteractiveKeys.set(cx+cz*CHUNKS,now);
}
let qc15MeshData=null,qc15MeshApi=null,qc15MeshWorker=null,qc15MeshFlags=null,qc15MeshLightAt=0;
const qc15MeshMaxJobs=(navigator.deviceMemory>0&&navigator.deviceMemory<=4||navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=4)?2:3;
const qc15MeshStats={workerPlans:0,workerBatches:0,fallbacks:0,slices:0,commits:0,maxSliceMs:0,interactiveCommits:0,lastInteractiveMs:0};
const qc15MeshUrl=path=>new URL('src/render/'+path,document.baseURI);
if(location.protocol!=='file:')import(qc15MeshUrl('mesher.mjs').href).then(api=>{
 qc15MeshApi=api;
 qc15MeshWorker=api.createMeshWorker(qc15MeshUrl('mesh-worker.mjs'),()=>{qc15MeshWorker=null});
}).catch(()=>{});
function qc15MarkMeshCell(x,z,radius=1,skip=-1){
 const minX=Math.max(0,Math.floor((x-radius)/C)),maxX=Math.min(CHUNKS-1,Math.floor((x+radius)/C));
 const minZ=Math.max(0,Math.floor((z-radius)/C)),maxZ=Math.min(CHUNKS-1,Math.floor((z+radius)/C));
 for(let cz=minZ;cz<=maxZ;cz++)for(let cx=minX;cx<=maxX;cx++){
  if(skip>=0&&cx>=Math.floor((x-skip)/C)&&cx<=Math.floor((x+skip)/C)&&
     cz>=Math.floor((z-skip)/C)&&cz<=Math.floor((z+skip)/C))continue;
  dirtyChunks.add(cx+cz*CHUNKS);
 }
}
function qc15QueueMeshLight(x,z,radius){
 if(radius<=1)return;
 const minX=Math.max(0,Math.floor((x-radius)/C)),maxX=Math.min(CHUNKS-1,Math.floor((x+radius)/C));
 const minZ=Math.max(0,Math.floor((z-radius)/C)),maxZ=Math.min(CHUNKS-1,Math.floor((z+radius)/C));
 const nearLeft=Math.floor((x-1)/C),nearRight=Math.floor((x+1)/C);
 const nearBack=Math.floor((z-1)/C),nearFront=Math.floor((z+1)/C);
 for(let cz=minZ;cz<=maxZ;cz++)for(let cx=minX;cx<=maxX;cx++){
  if(cx>=nearLeft&&cx<=nearRight&&cz>=nearBack&&cz<=nearFront)continue;
  qc15MeshLightEdits.add(cx+cz*CHUNKS);
 }
}
function qc15QueueConfirmedMesh(x,y,z,clearsShadow,viewer=null){
 if(qc15MeshData!==data||!chunks[qc15OverlayKey(x,z)]||
    Math.abs(x-(viewer?.[0]??P.x))>10||Math.abs(y-(viewer?.[1]??P.y))>10||Math.abs(z-(viewer?.[2]??P.z))>10)return;
 const owner=idx(x,y,z),edit=qc15ConfirmedMeshEdits.get(owner);
 if(edit){edit.clearsShadow||=clearsShadow;return;}
 if(qc15ConfirmedMeshEdits.size>=64)qc15ConfirmedMeshEdits.delete(qc15ConfirmedMeshEdits.keys().next().value);
 qc15ConfirmedMeshEdits.set(owner,{x,y,z,clearsShadow});
}
function qc15DoorMeshMate(x,y,z,id=get(x,y,z)){
 const form=QC_PANEL_FORMS.get(id);
 if(!form?.door)return DOOR.has(id)?qcLegacyDoorMateY(x,y,z,id):null;
 const mateY=y+(form.upper?-1:1),mate=QC_PANEL_FORMS.get(get(x,mateY,z));
 return mate?.door&&mate.base===form.base&&mate.dir===form.dir&&mate.upper!==form.upper?mateY:null;
}
function qc15PaintConfirmedMeshes(deadline){
 for(const [owner,edit] of qc15ConfirmedMeshEdits){
  if(performance.now()>=deadline)return;
  qc15ConfirmedMeshEdits.delete(owner);
  const {x,y,z,clearsShadow}=edit,key=qc15OverlayKey(x,z);
  if(!dirtyChunks.has(key)||Math.abs(x-P.x)>10||Math.abs(y-P.y)>10||Math.abs(z-P.z)>10)continue;
  qc15MarkInteractiveMesh(x,z);
  const mateY=qc15DoorMeshMate(x,y,z),mateOwner=mateY===null?null:idx(x,mateY,z);
  if(mateOwner!==null)qc15ConfirmedMeshEdits.delete(mateOwner);
  qc15PatchInteractiveMesh(x,y,z,clearsShadow,mateY);
  return; // One bounded overlay per frame, including both halves of a door.
 }
}
function qc15MeshDirtyLight(now,deadline){
 if(now<qc15MeshLightAt||!qc15MeshLightEdits.size)return;
 let processed=0;
 for(const key of qc15MeshLightEdits){
  qc15MeshLightEdits.delete(key);
  // A queued but not yet started build will already see the latest block/light state.
  if(!dirtyChunks.has(key)||qc15MeshJobs.has(key))dirtyChunks.add(key);
  if(++processed>=16||performance.now()>=deadline)break;
 }
 qc15MeshLightAt=now+45;
}
function qc15ClearMeshJobs(){
 qc15ResetMeshOverlays();
 for(const job of qc15MeshJobs.values())if(job.request)qc15MeshWorker?.cancel(job.request);
 qc15MeshJobs.clear();qc15MeshRevisions.clear();qc15MeshLightEdits.clear();qc15ConfirmedMeshEdits.clear();qc15InteractiveKeys.clear();qc15MeshData=data;qc15MeshLightAt=0;
}
function qc15OpaqueMeshFlags(){
 if(qc15MeshFlags)return qc15MeshFlags;
 const flags=new Uint8Array(65536);
 // Only ordinary cubes participate in the worker's conservative culling. Special
 // shapes/materials/transparent neighbours must reach the legacy emitter.
 for(const raw of Object.keys(T)){
  const id=Number(raw);
  if(id<=0||id>65535||id===56||id===208||id===452||id===QC_BARRIER||
     SHAPED.has(id)||PLANT.has(id)||QC_GLASS.has(id)||isLava(id)||isWater(id)||isLeaf(id)||
     QC_PORTAL_BLOCKS.has(id)||id===QC_LILY_PAD||id===QC_CAULDRON||QC_CORAL.has(id)||
     qcIsPickle(id)||qcSunflower(id)||qcSiftPlantArt.has(id)||qcAquaticFluid(id)!==id)continue;
  flags[id]=1;
 }
 return qc15MeshFlags=flags;
}
function qc15FaceSnapshot(cx,cz){
 const width=C+2,plane=width*width,height=H-MIN_Y,voxels=new Uint16Array(plane*(height+2));
 const x0=cx*C-1,z0=cz*C-1,fromX=Math.max(0,x0),toX=Math.min(N,x0+width),offsetX=fromX-x0;
 for(let y=MIN_Y;y<H;y++)for(let dz=0;dz<width;dz++){
  const z=z0+dz;if(z<0||z>=N)continue;
  const base=idx(fromX,y,z),write=plane*(y-MIN_Y+1)+dz*width+offsetX;
  for(let dx=0;dx<toX-fromX;dx++)voxels[write+dx]=data[base+dx];
 }
 return {voxels,flags:qc15OpaqueMeshFlags(),width:C,height};
}
// Refresh once per frame, after input. Nearby seams always beat directional prefetch.
const qc15StreamFocus={x:0,z:0,lookX:0,lookZ:-1,aheadX:0,aheadZ:0,target:-1,player:-1,limit:0};
function qc15SetStreamFocus(target,player,limit){
 const focus=qc15StreamFocus;
 focus.x=P.x;focus.z=P.z;focus.lookX=-Math.sin(P.yaw);focus.lookZ=-Math.cos(P.yaw);
 focus.aheadX=Math.max(-C,Math.min(C,(P.vx||0)*.85));focus.aheadZ=Math.max(-C,Math.min(C,(P.vz||0)*.85));
 focus.target=target;focus.player=player;focus.limit=limit;
}
function qc15MeshScore(key,focus=qc15StreamFocus,distance=qcChunkDistance(key)){
 const {target,player}=focus,urgent=dirtyChunks.has(key);
 if(qc15InteractiveKeys.has(key))return (key===target?-1550000:-1300000)+distance;
 if(urgent)return (key===target?-750000:key===player?-650000:-300000)+distance;
 if(key===target||key===player)return (key===target?-110000:-100000)+distance;
 const originX=(key%CHUNKS)*C,originZ=(key/CHUNKS|0)*C;
 const edgeX=Math.max(0,originX-focus.x,focus.x-originX-C),edgeZ=Math.max(0,originZ-focus.z,focus.z-originZ-C);
 if(edgeX*edgeX+edgeZ*edgeZ<25)return -85000+distance;
 const centerX=originX+C/2-focus.x,centerZ=originZ+C/2-focus.z;
 const aheadX=centerX-focus.aheadX,aheadZ=centerZ-focus.aheadZ;
 const direction=centerX*focus.lookX+centerZ*focus.lookZ;
 return distance*.35+Math.min(distance,aheadX*aheadX+aheadZ*aheadZ)*.65-direction*C*.85;
}
function qc15MeshPick(newJob){
 let picked=-1,score=Infinity;
 const focus=qc15StreamFocus;
 for(let pass=0;pass<2;pass++)for(const key of pass===0?dirtyChunks:qcWorldMeshQueue){
  if(pass===1&&dirtyChunks.has(key))continue;
  const job=qc15MeshJobs.get(key);
  if(newJob?job:!job||job.phase==='visibility'||job.phase==='packing')continue;
  const d=qcChunkDistance(key);if(d>=focus.limit)continue;
  const rank=qc15MeshScore(key,focus,d);
  if(rank<score){picked=key;score=rank;}
 }
 return picked;
}
function qc15MeshFillSlot(deadline){
 if(performance.now()>=deadline)return false;
 const key=qc15MeshPick(true);if(key<0)return false;
 if(qc15MeshJobs.size>=qc15MeshMaxJobs&&(dirtyChunks.has(key)||qc15MeshScore(key)<-80000)){
  let worst=null,worstScore=qc15MeshScore(key)+.1;
  for(const job of qc15MeshJobs.values()){
   const score=qc15MeshScore(job.key);
   if(score>worstScore){worst=job;worstScore=score;}
  }
  if(worst){if(worst.request)qc15MeshWorker?.cancel(worst.request);qc15MeshJobs.delete(worst.key);}
 }
 if(qc15MeshJobs.size>=qc15MeshMaxJobs)return false;
 qc15MeshPrepare(key);return true;
}
function qc15MeshPrepare(key){
 const cx=key%CHUNKS,cz=key/CHUNKS|0,job={key,cx,cz,revision:qc15MeshRevisions.get(key)||0,phase:'rows',interactive:qc15InteractiveKeys.has(key)};
 job.lights={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};
 qc15MeshJobs.set(key,job);
 if(qc15MeshWorker&&!job.interactive){
  const payload=qc15FaceSnapshot(cx,cz);
  job.phase='visibility';
  job.request=qc15MeshWorker.submit('faces',payload,[payload.voxels.buffer],plan=>{
   if(qc15MeshJobs.get(key)!==job)return;
   if(plan)qc15MeshStats.workerPlans++;else qc15MeshStats.fallbacks++;
   job.plan=plan;job.phase='rows';job.request=0;
  });
  if(!job.request)job.phase='rows';
 }else if(!job.interactive)qc15MeshStats.fallbacks++;
 return job;
}
function qc15MeshTypedBatches(geo){
 return geo.map((batch,type)=>{
  if(!batch.i.length)return null;
  const IndexType=batch.p.length/3>65535?Uint32Array:Uint16Array;
  const packed={type,p:new Float32Array(batch.p),u:new Float32Array(batch.u),c:new Float32Array(batch.c),i:new IndexType(batch.i)};
  if(type===0)packed.source=new Float32Array(batch.source);
  if(type===6)packed.saw=new Float32Array(batch.saw);
  if(type===7)packed.book=new Float32Array(batch.book);
  if(batch.owners)packed.owners=new Uint32Array(batch.owners);
  return packed;
 });
}
function qc15MeshAdvance(job,deadline){
 if(job.phase==='rows'){
  job.rows??=qcBuildMeshRows(job.cx,job.cz,job.plan);
  const begin=performance.now();
  qcMeshLighting=job.lights;qcLavaLightCache.clear();qcLavaLightBuilding=true;
  try{
   do{
    const next=job.rows.next();
    if(next.done){job.geometry=next.value;job.phase='typed';break;}
   }while(performance.now()<deadline);
  }finally{
   qcMeshLighting=null;qcLavaLightCache.clear();qcLavaLightBuilding=false;
   qc15MeshStats.slices++;qc15MeshStats.maxSliceMs=Math.max(qc15MeshStats.maxSliceMs,performance.now()-begin);
  }
 }
 if(job.phase==='typed'&&performance.now()<deadline){
  if(!qc15MeshWorker||!qc15MeshApi||job.interactive)job.phase='publish';
  else{
  const batches=qc15MeshTypedBatches(job.geometry);
  job.phase='packing';
  job.request=qc15MeshWorker.submit('pack',{batches,centerX:(job.cx+.5)*C,centerZ:(job.cz+.5)*C},qc15MeshApi.batchTransfers(batches),packed=>{
   if(qc15MeshJobs.get(job.key)!==job)return;
   if(packed)qc15MeshStats.workerBatches++;
   job.packed=packed;job.phase='publish';job.request=0;
  });
  if(!job.request)job.phase='publish';
  }
 }
 if(job.phase==='publish'&&performance.now()<deadline){
  qcInstallChunkMesh(job.cx,job.cz,scene,chunks,mats,job.packed||job.geometry,!!job.packed);
  qc15MeshJobs.delete(job.key);dirtyChunks.delete(job.key);qcWorldMeshQueue.delete(job.key);qc15MeshStats.commits++;
  if(qc15InteractiveKeys.has(job.key)){
   qc15MeshStats.lastInteractiveMs=performance.now()-qc15InteractiveKeys.get(job.key);qc15MeshStats.interactiveCommits++;
   qc15InteractiveKeys.delete(job.key);
  }
 }
}
function flushChunks(){
 const profile=typeof qcQualityProfile!=='undefined'?qcQualityProfile?.name:null;
 const now=performance.now(),deadline=now+(profile==='low'?10:profile==='high'?16:13);
 if(qc15MeshData!==data)qc15ClearMeshJobs();
 qc15MeshDirtyLight(now,deadline);
 qc15PaintConfirmedMeshes(Math.min(deadline,now+1.5));
 qc15RefreshOverlayPage(Math.min(deadline,now+1.5));
 if(!dirtyChunks.size&&!qcWorldMeshQueue.size)return;
 const maxDistance=(cfg.dist+18)**2;
 for(const [key,job] of qc15MeshJobs)if((qc15MeshRevisions.get(key)||0)!==job.revision||qcChunkDistance(key)>=maxDistance){
  if(job.request)qc15MeshWorker?.cancel(job.request);
  qc15MeshJobs.delete(key);
 }
 const player=(Math.floor(P.x/C)+Math.floor(P.z/C)*CHUNKS);
 const target=mark.visible?Math.floor(mark.position.x/C)+Math.floor(mark.position.z/C)*CHUNKS:-1;
 qc15SetStreamFocus(target,player,maxDistance);
 // Keep one submitted Worker job ahead of emission. A ready edit is never
 // delayed by a second speculative snapshot, and spare frame time drains completed jobs.
 const firstReady=qc15MeshPick(false),stopAfter=qc15MeshStats.commits+(profile==='low'?4:6);
 if(firstReady<0||!qc15InteractiveKeys.has(firstReady))qc15MeshFillSlot(deadline);
 for(let n=0;n<12&&qc15MeshStats.commits<stopAfter&&performance.now()<deadline;n++){
  const ready=qc15MeshPick(false);
  if(ready<0){if(n===0&&qc15MeshWorker)qc15MeshFillSlot(deadline);break;}
  qc15MeshAdvance(qc15MeshJobs.get(ready),deadline);
 }
}
