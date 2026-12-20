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
const qc15MeshStats={emptySectionsSkipped:0,emptyColumnsSkipped:0,endRowsSkipped:0,verticalSections:0,sectionEvictions:0,budgetMs:0,mobileBoostFrames:0,workerPlans:0,workerBatches:0,fallbacks:0,slices:0,commits:0,maxSliceMs:0,interactiveCommits:0,lastInteractiveMs:0};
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
 qc15MeshJobs.clear();
 if(qc15MeshData===data&&chunks.length){
  // A resource-pack change invalidates geometry without purging the scene.
  // Retain old sections until replacements publish, never add duplicate layers.
  for(const sections of qc15MeshSections.values())for(const entry of sections.values())entry.revision=-1;
 }else{
  qc15MeshSections.clear();qc15SectionEvictions.clear();qc15SectionFloor=-1;qc15SectionScan=0;qc15MeshStats.verticalSections=0;
 }
 qc15MeshRevisions.clear();qc15MeshLightEdits.clear();qc15ConfirmedMeshEdits.clear();qc15InteractiveKeys.clear();qc15MeshData=data;qc15MeshLightAt=0;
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
// Render sections do not own terrain: collision, edits and light see the entire column,
 // including the halo above/below a section which is not currently drawn.
const QC15_VERTICAL_SLICE=32;
const qc15MeshSections=new Map(),qc15SectionEvictions=new Set();
let qc15SectionFloor=-1,qc15SectionScan=0;
const qc15TallMeshWorld=()=>qcDimName==='overworld'&&H-MIN_Y>128;
// Fold a one-block height-limit cap into the section directly beneath it.
const qc15SectionCount=()=>Math.max(1,Math.ceil((H-MIN_Y)/QC15_VERTICAL_SLICE)-((H-MIN_Y)%QC15_VERTICAL_SLICE===1?1:0));
const qc15SectionY=s=>MIN_Y+s*QC15_VERTICAL_SLICE;
const qc15SectionTop=s=>s===qc15SectionCount()-1?H:qc15SectionY(s+1);
function qc15SectionNearY(section,y){
 const low=qc15SectionY(section),high=qc15SectionTop(section);
 return y<low?low-y:y>=high?y-high+.01:0;
}
function qc15NextVerticalSection(key){
 const resident=qc15MeshSections.get(key),rev=qc15MeshRevisions.get(key)||0;
 let winner=-1,distance=Infinity;
 for(let s=Math.max(0,qc15SectionFloor),count=qc15SectionCount();s<count;s++){
  if(resident?.get(s)?.revision===rev)continue;
  // The floor below the player usually contains more visible terrain than air overhead.
  const score=qc15SectionNearY(s,P.y-3);
  if(score<distance){winner=s;distance=score;}
 }
 return winner;
}
function qc15SectionFloorAt(y,previous=-1){
 const upper=Math.max(0,Math.floor(-MIN_Y/QC15_VERTICAL_SLICE));
 // Keep shafts inside the normal draw radius intact. The extra band of
 // lead time loads a section before it reaches that radius during descent.
 const reach=Math.max(48,cfg.dist+12);
 if(previous<0)return Math.max(0,Math.min(upper,Math.floor((y-reach-8-MIN_Y)/QC15_VERTICAL_SLICE)));
 while(previous<upper&&y>=qc15SectionY(previous+1)+reach+8)previous++;
 while(previous>0&&y<qc15SectionY(previous)+reach)previous--;
 return previous;
}
function qc15SectionRebaseOverlay(key,removed,added){
 const record=qc15MeshOverlays.get(key);
 if(!record||record.group!==chunks[key])return;
 if(removed.length){
  record.baked=record.baked.filter(mesh=>!removed.includes(mesh));
  for(const mesh of removed)record.hidden.delete(mesh.geometry.index);
 }
 if(added.length){
  record.baked.push(...added);
  for(const owner of record.cells)qc15OverlaySuppress(record,owner);
 }
}
function qc15DisposeSectionMeshes(group,meshes){
 for(const mesh of meshes){
  const i=group.indexOf(mesh);if(i>=0)group.splice(i,1);
  scene.remove(mesh);mesh.geometry.dispose();
 }
}
function qc15PublishSection(key,section,revision,geometry,packed){
 let sections=qc15MeshSections.get(key);
 if(!sections)qc15MeshSections.set(key,sections=new Map());
 const old=sections.get(section),group=chunks[key]??(chunks[key]=[]);
 const next=qcMakeChunkMeshes(key%CHUNKS,key/CHUNKS|0,scene,mats,geometry,packed);
 qc15SectionRebaseOverlay(key,old?.meshes||[],next);
 if(old)qc15DisposeSectionMeshes(group,old.meshes);
 else qc15MeshStats.verticalSections++;
 group.push(...next);
 sections.set(section,{revision,meshes:next});
}
function qc15StreamVerticalSections(deadline){
 const low=qc15SectionFloorAt(P.y,qc15SectionFloor);
 if(low!==qc15SectionFloor){
  if(low<qc15SectionFloor){
   qc15SectionScan=1;
   const cx=Math.floor(P.x/C),cz=Math.floor(P.z/C);
   for(let z=Math.max(0,cz-1);z<=Math.min(CHUNKS-1,cz+1);z++)for(let x=Math.max(0,cx-1);x<=Math.min(CHUNKS-1,cx+1);x++)
    qcWorldMeshQueue.add(x+z*CHUNKS);
  }
  if(low>qc15SectionFloor&&qc15SectionFloor>=0)
   for(const [key,sections] of qc15MeshSections)
    if([...sections.keys()].some(s=>s<low))qc15SectionEvictions.add(key);
  qc15SectionFloor=low;
 }
 // Requeue already explored columns incrementally on descent. New columns remain
 // in the ordinary distance-sorted queue; cancel eviction if we descended again.
 for(let n=0;qc15SectionScan&&n<8&&performance.now()<deadline;n++){
  const key=qc15SectionScan-1;
  if(qc15MeshSections.has(key)&&qc15NextVerticalSection(key)>=0)qcWorldMeshQueue.add(key);
  qc15SectionScan=key+1<CHUNKS*CHUNKS?key+2:0;
 }
 let n=0;
 for(const key of qc15SectionEvictions){
  if(n++>=2||performance.now()>=deadline)break;
  qc15SectionEvictions.delete(key);
  const sections=qc15MeshSections.get(key),group=chunks[key];
  if(!sections||!group)continue;
  for(const [section,{meshes}] of sections){
   if(section>=low)continue;
   qc15SectionRebaseOverlay(key,meshes,[]);
   qc15DisposeSectionMeshes(group,meshes);
   sections.delete(section);qc15MeshStats.verticalSections--;qc15MeshStats.sectionEvictions++;
  }
 }
}
function qc15WarmTallColumn(key){
 qc15SectionFloor=qc15SectionFloorAt(P.y,qc15SectionFloor);
 const section=qc15NextVerticalSection(key);
 if(section<0)return;
 const cx=key%CHUNKS,cz=key/CHUNKS|0;
 qcMeshLighting={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};
 qcLavaLightCache.clear();qcLavaLightBuilding=true;
 try{
  const iter=qcBuildMeshRows(cx,cz,null,false,true,null,true,false,qc15SectionY(section),qc15SectionTop(section));
  qc15PublishSection(key,section,qc15MeshRevisions.get(key)||0,iter.next().value,false);
 }finally{qcMeshLighting=null;qcLavaLightBuilding=false;qcLavaLightCache.clear()}
}
function qc15FaceSnapshot(cx,cz,minY=MIN_Y,maxY=H,trim=false){
 const width=C+2,plane=width*width,height=maxY-minY,voxels=new Uint16Array(plane*(height+2));
 const x0=cx*C-1,z0=cz*C-1,fromX=Math.max(0,x0),toX=Math.min(N,x0+width),offsetX=fromX-x0;
 let occupied=false,first=maxY,last=minY-1;
 for(let y=Math.max(MIN_Y,minY-1);y<Math.min(H,maxY+1);y++)for(let dz=0;dz<width;dz++){
  const z=z0+dz;if(z<0||z>=N)continue;
  const base=idx(fromX,y,z),write=plane*(y-minY+1)+dz*width+offsetX;
  for(let dx=0;dx<toX-fromX;dx++)voxels[write+dx]=data[base+dx];
  // A neighbor-only halo is needed for culling but cannot create local geometry.
  if((trim?last!==y:!occupied)&&y>=minY&&y<maxY&&z>=cz*C&&z<(cz+1)*C){
   const start=write+cx*C-fromX;
   for(let i=start;i<start+C;i++)if(voxels[i]){occupied=true;first=Math.min(first,y);last=y;break}
  }
 }
 // Ignore wholly empty layers in floating-island columns, but retain one
 // neighboring layer on each side; shape and lighting still sample world data.
 if(trim&&occupied){
  const start=(first-minY)*plane,end=(last-minY+3)*plane;
  return {voxels:voxels.subarray(start,end),flags:qc15OpaqueMeshFlags(),width:C,height:last-first+1,occupied,minY:first,maxY:last+1};
 }
 return {voxels,flags:qc15OpaqueMeshFlags(),width:C,height,occupied,minY,maxY};
}
// Refresh once per frame, after input. Nearby seams always beat directional prefetch.
const qc15StreamFocus={x:0,z:0,lookX:0,lookZ:-1,aheadX:0,aheadZ:0,mobileFast:false,target:-1,player:-1,limit:0};
function qc15SetStreamFocus(target,player,limit){
 const focus=qc15StreamFocus;
 focus.x=P.x;focus.z=P.z;focus.lookX=-Math.sin(P.yaw);focus.lookZ=-Math.cos(P.yaw);
 const speed=Math.hypot(P.vx||0,P.vz||0);
 focus.mobileFast=touch&&playing&&!document.hidden&&(speed>=5.6&&(qcSprintLens||P.fly)||P.fly&&Math.abs(P.vy||0)>=4);
 const lead=focus.mobileFast?1.8:.85;
 focus.aheadX=Math.max(-C*1.5,Math.min(C*1.5,(P.vx||0)*lead));
 focus.aheadZ=Math.max(-C*1.5,Math.min(C*1.5,(P.vz||0)*lead));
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
 return distance*.35+Math.min(distance,aheadX*aheadX+aheadZ*aheadZ)*.65-direction*C*(focus.mobileFast?1.25:.85);
}
function qc15MeshPriority(key,section,distance){
 const rank=qc15MeshScore(key,qc15StreamFocus,distance);
 if(section<0)return rank;
 const dy=qc15SectionNearY(section,P.y-3);
 // Once the player-adjacent levels are ready, don't let an empty band high
 // above the same column starve useful terrain in the surrounding columns.
 return rank+Math.max(0,-rank)*Math.min(1,Math.max(0,dy-4)/18)+dy*dy*2;
}
function qc15MeshPick(newJob){
 let picked=-1,score=Infinity;
 const focus=qc15StreamFocus;
 if(!newJob){
  for(const [key,job] of qc15MeshJobs){
   if(job.phase==='visibility'||job.phase==='packing')continue;
   const d=qcChunkDistance(key);if(d>=focus.limit)continue;
   const rank=qc15MeshPriority(key,job.section,d);
   if(rank<score){picked=key;score=rank;}
  }
  return picked;
 }
 const tall=qc15TallMeshWorld();
 for(let pass=0;pass<2;pass++)for(const key of pass===0?dirtyChunks:qcWorldMeshQueue){
  if(pass===1&&dirtyChunks.has(key)||qc15MeshJobs.has(key))continue;
  const d=qcChunkDistance(key);if(d>=focus.limit)continue;
  const section=tall?qc15NextVerticalSection(key):-1;
  if(tall&&section<0){qc15FinishChunkColumn(key);continue;}
  const rank=qc15MeshPriority(key,section,d);
  if(rank<score){picked=key;score=rank;}
 }
 return picked;
}
function qc15MeshCanPreemptNear(){
 const focus=qc15StreamFocus,x=Math.floor(focus.x/C),z=Math.floor(focus.z/C);
 const queued=key=>key>=0&&!qc15MeshJobs.has(key)&&qcWorldMeshQueue.has(key)&&qc15MeshScore(key)<-80000;
 if(queued(focus.target))return true;
 for(let cz=Math.max(0,z-1);cz<=Math.min(CHUNKS-1,z+1);cz++)for(let cx=Math.max(0,x-1);cx<=Math.min(CHUNKS-1,x+1);cx++)
  if(queued(cx+cz*CHUNKS))return true;
 return false;
}
function qc15MeshFillSlot(deadline){
 if(performance.now()>=deadline)return false;
 // At capacity only edits or target/player/seam work can evict another job.
 // Avoid scanning every unrendered column when no preemption is possible.
 if(qc15MeshJobs.size>=qc15MeshMaxJobs&&!dirtyChunks.size&&!qc15MeshCanPreemptNear())return false;
 const key=qc15MeshPick(true);if(key<0)return false;
 if(qc15MeshJobs.size>=qc15MeshMaxJobs&&(dirtyChunks.has(key)||qc15MeshScore(key)<-80000)){
  const priority=qc15MeshPriority(key,qc15TallMeshWorld()?qc15NextVerticalSection(key):-1,qcChunkDistance(key));
  let worst=null,worstScore=priority+.1;
  for(const job of qc15MeshJobs.values()){
   const score=qc15MeshPriority(job.key,job.section,qcChunkDistance(job.key));
   if(score>worstScore){worst=job;worstScore=score;}
  }
  if(worst){if(worst.request)qc15MeshWorker?.cancel(worst.request);qc15MeshJobs.delete(worst.key);}
 }
 if(qc15MeshJobs.size>=qc15MeshMaxJobs)return false;
 qc15MeshPrepare(key);return true;
}
function qc15MeshPrepare(key){
 const cx=key%CHUNKS,cz=key/CHUNKS|0,job={key,cx,cz,revision:qc15MeshRevisions.get(key)||0,phase:'rows',interactive:qc15InteractiveKeys.has(key)};
 job.section=qc15TallMeshWorld()?qc15NextVerticalSection(key):-1;
 job.minY=job.section<0?MIN_Y:qc15SectionY(job.section);
 job.maxY=job.section<0?H:qc15SectionTop(job.section);
 job.lights={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};
 qc15MeshJobs.set(key,job);
 if(qc15MeshWorker&&!job.interactive){
  const trim=job.section<0&&qcDimName==='end';
  const payload=qc15FaceSnapshot(cx,cz,job.minY,job.maxY,trim);
  if((job.section>=0||trim)&&!payload.occupied){
   job.geometry=[];job.phase='publish';
   if(trim)qc15MeshStats.emptyColumnsSkipped++;else qc15MeshStats.emptySectionsSkipped++;
   return job;
  }
  if(trim){
   qc15MeshStats.endRowsSkipped+=job.maxY-job.minY-payload.height;
   job.minY=payload.minY;job.maxY=payload.maxY;
  }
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
  job.rows??=qcBuildMeshRows(job.cx,job.cz,job.plan,true,true,null,true,false,job.minY,job.maxY);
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
  if(!qc15MeshWorker||!qc15MeshApi||job.interactive||job.section>=0&&!job.geometry.some(batch=>batch.i.length))job.phase='publish';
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
  const sliced=job.section>=0,geometry=job.packed||job.geometry;
  if(sliced)qc15PublishSection(job.key,job.section,job.revision,geometry,!!job.packed);
  else qcInstallChunkMesh(job.cx,job.cz,scene,chunks,mats,geometry,!!job.packed);
  qc15MeshJobs.delete(job.key);qc15MeshStats.commits++;
  if(sliced&&qc15NextVerticalSection(job.key)>=0)return;
  qc15FinishChunkColumn(job.key);
 }
}
function qc15FinishChunkColumn(key){
 if(qc15TallMeshWorld())qc15RestoreMeshOverlay(key);
 dirtyChunks.delete(key);qcWorldMeshQueue.delete(key);
 if(qc15InteractiveKeys.has(key)){
  qc15MeshStats.lastInteractiveMs=performance.now()-qc15InteractiveKeys.get(key);qc15MeshStats.interactiveCommits++;
  qc15InteractiveKeys.delete(key);
 }
}
let qc15LastFlush=0,qc15FastFrameRun=0;
function qc15MeshBudget(now,profile,canBoost){
 const frameMs=now-qc15LastFlush;
 qc15LastFlush=now;
 // Slow frames suppress any bonus immediately; require a sustained 60 Hz
 // cadence before spending extra main-thread time on speculative mobile work.
 qc15FastFrameRun=playing&&!document.hidden&&frameMs>0&&frameMs<18.5?Math.min(16,qc15FastFrameRun+1):0;
 const base=profile==='low'?2:profile==='high'?4:3;
 const bonus=canBoost&&qc15FastFrameRun>=8?Math.max(0,Math.min(profile==='low'?1:1.5,frameMs*.09,18.3-frameMs)):0;
 qc15MeshStats.budgetMs=base+bonus;
 if(bonus>.1)qc15MeshStats.mobileBoostFrames++;
 return {ms:base+bonus,boost:bonus>.1};
}
function qc15MeshFramePolicy(now,profile,canBoost){
 if(cfg.fastChunks&&qcFastChunkDevice()){
  // Opt-in throughput mode: preserve the exact PR budgets/caps without
  // stacking the default adaptive bonus, or changing mesh priorities.
  qc15LastFlush=now;qc15FastFrameRun=0;
  const ms=profile==='low'?10:profile==='high'?16:13;
  qc15MeshStats.budgetMs=ms;
  return {ms,maxCommits:profile==='low'?4:6,maxIterations:12};
 }
 const budget=qc15MeshBudget(now,profile,canBoost);
 return {ms:budget.ms,maxCommits:profile==='high'||budget.boost?2:1,maxIterations:budget.boost?4:3};
}
function flushChunks(){
 const profile=typeof qcQualityProfile!=='undefined'?qcQualityProfile?.name:null;
 const now=performance.now();
 if(qc15MeshData!==data)qc15ClearMeshJobs();
 const maxDistance=(cfg.dist+18)**2;
 const player=(Math.floor(P.x/C)+Math.floor(P.z/C)*CHUNKS);
 const target=mark.visible?Math.floor(mark.position.x/C)+Math.floor(mark.position.z/C)*CHUNKS:-1;
 qc15SetStreamFocus(target,player,maxDistance);
 const policy=qc15MeshFramePolicy(now,profile,qc15StreamFocus.mobileFast&&qc15MeshJobs.size>0&&qcWorldMeshQueue.size>0&&!dirtyChunks.size);
 const deadline=now+policy.ms;
 if(qc15TallMeshWorld())qc15StreamVerticalSections(Math.min(deadline,now+.8));
 qc15MeshDirtyLight(now,deadline);
 qc15PaintConfirmedMeshes(Math.min(deadline,now+1.5));
 qc15RefreshOverlayPage(Math.min(deadline,now+1.5));
 if(!dirtyChunks.size&&!qcWorldMeshQueue.size)return;
 for(const [key,job] of qc15MeshJobs)if((qc15MeshRevisions.get(key)||0)!==job.revision||qcChunkDistance(key)>=maxDistance||
   job.section>=0&&job.section<qc15SectionFloor){
  if(job.request)qc15MeshWorker?.cancel(job.request);
  qc15MeshJobs.delete(key);
 }
 // Keep one submitted Worker job ahead of emission. A ready edit is never
 // delayed by a second speculative snapshot, and spare frame time drains completed jobs.
 const firstReady=qc15MeshPick(false),stopAfter=qc15MeshStats.commits+policy.maxCommits;
 if(firstReady<0||!qc15InteractiveKeys.has(firstReady))qc15MeshFillSlot(deadline);
 for(let n=0;n<policy.maxIterations&&qc15MeshStats.commits<stopAfter&&performance.now()<deadline;n++){
  const ready=qc15MeshPick(false);
  if(ready<0){if(n===0&&qc15MeshWorker)qc15MeshFillSlot(deadline);break;}
  qc15MeshAdvance(qc15MeshJobs.get(ready),deadline);
 }
}
