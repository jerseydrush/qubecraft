'use strict';
// Repaint only the edited cube and six face neighbours. Chunk jobs still own permanent meshes.
const qc15MeshOverlays=new Map(),qc15OverlayNeighbours=[[0,0,0],[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]];
const qc15OverlayCellLimit=32, qc15MeshOverlayStats={edits:0,paintMs:0};
function qc15OverlayKey(x,z){return (Math.floor(x/C)+Math.floor(z/C)*CHUNKS)}
function qc15OverlayOwner(x,y,z){return ((x%C)*C+z%C)*(H-MIN_Y)+y-MIN_Y}
function qc15OwnerSpan(owners,owner){
 let lo=0,hi=owners.length/2;
 while(lo<hi){
  const mid=(lo+hi)>>>1;
  if(owners[mid*2]<owner)lo=mid+1;else hi=mid;
 }
 return owners[lo*2]===owner?lo*2:-1;
}
function qc15IndexUpload(attribute,start,end){
 const range=attribute.updateRange;
 if(range){
  if(range.count<0){range.offset=start;range.count=end-start;}
  else{
   const finish=Math.max(end,range.offset+range.count);
   range.offset=Math.min(start,range.offset);range.count=finish-range.offset;
  }
 }
 attribute.needsUpdate=true;
}
function qc15ForgetMeshOverlay(key){qc15MeshOverlays.delete(key);}
function qc15RemovePaint(record){
 if(!record.meshes.length)return;
 for(const mesh of record.meshes){
  const index=record.group.indexOf(mesh);
  if(index>=0)record.group.splice(index,1);
  scene.remove(mesh);mesh.geometry.dispose();
 }
 record.meshes.length=0;
}
function qc15RestoreMeshOverlay(key){
 const record=qc15MeshOverlays.get(key);if(!record)return;
 qc15ForgetMeshOverlay(key);
 if(record.group!==chunks[key])return;
 qc15RemovePaint(record);
 for(const [attribute,spans] of record.hidden)for(const [start,values] of spans){
  attribute.array.set(values,start);qc15IndexUpload(attribute,start,start+values.length);
 }
}
function qc15ResetMeshOverlays(){for(const key of qc15MeshOverlays.keys())qc15RestoreMeshOverlay(key)}
function qc15InvalidateOverlayBlock(x,y,z){
 if(!qc15MeshOverlays.size)return;
 for(const [dx,dy,dz] of qc15OverlayNeighbours){
  const a=x+dx,b=y+dy,c=z+dz;if(!inside(a,b,c))continue;
  const key=qc15OverlayKey(a,c);
  if(qc15MeshOverlays.get(key)?.cells.has(qc15OverlayOwner(a,b,c)))qc15RestoreMeshOverlay(key);
 }
}
function qc15OverlaySuppress(record,owner){
 for(const mesh of record.group){
  const owners=mesh.userData.qcChunkOwners;
  if(!owners||mesh.userData.qcMeshOverlay)continue;
  const at=qc15OwnerSpan(owners,owner);if(at<0)continue;
  const attr=mesh.geometry.index;
  const start=owners[at+1],end=owners[at+3]??attr.count;
  let spans=record.hidden.get(attr);
  if(!spans){spans=new Map();record.hidden.set(attr,spans);}
  if(spans.has(start))continue;
  spans.set(start,attr.array.slice(start,end));attr.array.fill(attr.array[start],start,end);
  qc15IndexUpload(attr,start,end);
 }
}
function qc15OverlayGeometry(key,cells){
 const columns=new Map(),height=H-MIN_Y;
 for(const owner of cells){
  const column=Math.floor(owner/height),y=owner%height+MIN_Y;
  if(!columns.has(column))columns.set(column,[y]);else columns.get(column).push(y);
 }
 const previous=qcMeshLighting,wasBuilding=qcLavaLightBuilding;
 qcMeshLighting={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};
 qcLavaLightBuilding=true;qcLavaLightCache.clear();
 try{
  const rows=qcBuildMeshRows(key%CHUNKS,key/CHUNKS|0,null,false,true,columns,false);
  return rows.next().value;
 }finally{qcMeshLighting=previous;qcLavaLightBuilding=wasBuilding;qcLavaLightCache.clear();}
}
function qc15PatchInteractiveMesh(x,y,z,oldBlock,newBlock){
 if(qc15MeshData!==data){qc15MeshOverlayStats.reason='world';return false;}
 const start=performance.now(),opaque=qc15OpaqueMeshFlags();
 const ordinary=id=>!id||opaque[id]&&id!==61&&!loose(id)&&!qcAnyTorch(id)&&!qcJoinedChestId(id)&&!qcIsFire(id)&&!QC_LANTERNS.has(id);
 if(!ordinary(oldBlock)||!ordinary(newBlock)){qc15MeshOverlayStats.reason='edited:'+oldBlock+'>'+newBlock;qc15InvalidateOverlayBlock(x,y,z);return false;}
 const patches=new Map();
 for(const [dx,dy,dz] of qc15OverlayNeighbours){
  const a=x+dx,b=y+dy,c=z+dz;if(!inside(a,b,c))continue;
  if(!ordinary(get(a,b,c))){qc15MeshOverlayStats.reason='neighbor:'+get(a,b,c);qc15InvalidateOverlayBlock(x,y,z);return false;}
  const key=qc15OverlayKey(a,c),group=chunks[key];
  if(!group||!patches.has(key)&&group.some(mesh=>{const batch=mesh.userData.qcChunkBatch;return !mesh.userData.qcMeshOverlay&&(batch===0||batch===2)&&!mesh.userData.qcChunkOwners;})){
   qc15MeshOverlayStats.reason=group?'no-spans:'+key:'no-mesh:'+key;qc15InvalidateOverlayBlock(x,y,z);return false;
  }
  let patch=patches.get(key);
  if(!patch){
   const old=qc15MeshOverlays.get(key);
   patch=old?.group===group?old:{group,cells:new Set(),meshes:[],hidden:new Map()};
   patches.set(key,patch);
  }
 }
 const next=[];
 for(const [key,patch] of patches){
  const cells=new Set(patch.cells);
  for(const [dx,dy,dz] of qc15OverlayNeighbours){
   const a=x+dx,b=y+dy,c=z+dz;
   if(inside(a,b,c)&&qc15OverlayKey(a,c)===key)cells.add(qc15OverlayOwner(a,b,c));
  }
  if(cells.size>qc15OverlayCellLimit){qc15MeshOverlayStats.reason='limit';qc15InvalidateOverlayBlock(x,y,z);return false;}
  next.push([key,patch,cells,qc15OverlayGeometry(key,cells)]);
 }
 for(const [key,patch,cells,geo] of next){
  qc15RemovePaint(patch);
  for(const owner of cells)qc15OverlaySuppress(patch,owner);
  patch.meshes=qcMakeChunkMeshes(key%CHUNKS,key/CHUNKS|0,scene,mats,geo);
  for(const mesh of patch.meshes){mesh.userData.qcMeshOverlay=true;patch.group.push(mesh);}
  patch.cells=cells;qc15MeshOverlays.set(key,patch);
 }
 qc15MeshOverlayStats.reason=null;qc15MeshOverlayStats.edits++;qc15MeshOverlayStats.paintMs=performance.now()-start;
 return true;
}
