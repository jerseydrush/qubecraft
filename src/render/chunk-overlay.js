'use strict';
// Repaint the edited block and six face neighbours, plus nearby receivers when a shadow caster is removed.
const qc15MeshOverlays=new Map(),qc15OverlayNeighbours=[[0,0,0],[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]];
const qc15OverlayCellLimit=512,qc15OverlayPageLimit=48,qc15OverlayRefresh=new Map(),qc15MeshOverlayStats={edits:0,paintMs:0};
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
function qc15ForgetMeshOverlay(key){qc15MeshOverlays.delete(key);qc15OverlayRefresh.delete(key);}
function qc15OverlayPage(owner){
 const height=H-MIN_Y,column=Math.floor(owner/height);
 return (Math.floor(column/C/4)*4+Math.floor((column%C)/4))*Math.ceil(height/8)+Math.floor((owner%height)/8);
}
function qc15RemovePaint(record,meshes=record.meshes){
 for(const mesh of meshes){
  if(meshes!==record.meshes){const painted=record.meshes.indexOf(mesh);if(painted>=0)record.meshes.splice(painted,1);}
  const index=record.group.indexOf(mesh);
  if(index>=0)record.group.splice(index,1);
  scene.remove(mesh);mesh.geometry.dispose();
 }
 meshes.length=0;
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
  const record=qc15MeshOverlays.get(key),owner=qc15OverlayOwner(a,b,c);
  if(!record?.cells.has(owner))continue;
  let pending=qc15OverlayRefresh.get(key);
  if(!pending)qc15OverlayRefresh.set(key,pending=new Set());
  pending.add(qc15OverlayPage(owner));
 }
}
function qc15OverlaySuppress(record,owner){
 for(const mesh of record.baked){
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
function qc15InstallOverlayPage(key,record,pageId,cells,geometry){
 const old=record.pages.get(pageId);
 if(old)qc15RemovePaint(record,old.meshes);
 const meshes=qcMakeChunkMeshes(key%CHUNKS,key/CHUNKS|0,scene,mats,geometry);
 for(const mesh of meshes){mesh.userData.qcMeshOverlay=true;record.meshes.push(mesh);record.group.push(mesh);}
 record.pages.set(pageId,{cells,meshes});
 const pending=qc15OverlayRefresh.get(key);
 if(pending?.delete(pageId)&&!pending.size)qc15OverlayRefresh.delete(key);
}
function qc15RefreshOverlayPage(deadline){
 if(performance.now()>=deadline)return;
 for(const [key,pending] of qc15OverlayRefresh){
  const record=qc15MeshOverlays.get(key);
  if(!record||record.group!==chunks[key]){qc15OverlayRefresh.delete(key);continue;}
  const pageId=pending.values().next().value,page=record.pages.get(pageId);
  if(!page){qc15OverlayRefresh.delete(key);continue;}
  qc15InstallOverlayPage(key,record,pageId,page.cells,qc15OverlayGeometry(key,page.cells));
  return; // Small bounded refresh; leave the regular chunk queue time to make progress.
 }
}
// Clear nearby visible receivers now; the regular light queue handles taller
// shafts and wider gradients. Search at most nine columns, eight blocks deep.
function qc15EditShadowOffsets(x,y,z){
 const affected=qc15OverlayNeighbours.slice();
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
  for(let dy=0;dy>=-8;dy--){
   const a=x+dx,b=y+dy,c=z+dz;if(!inside(a,b,c))continue;
   const id=get(a,b,c);
   if(!qcAmbientSolid(id)&&!isSnowLayer(id))continue;
   if(!qcAmbientSolid(get(a,b+1,c)))affected.push([dx,dy,dz]);
   break;
  }
 }
 return affected;
}
function qc15PatchInteractiveMesh(x,y,z,clearsShadow=false,pairedY=null){
 if(qc15MeshData!==data){qc15MeshOverlayStats.reason='world';return false;}
 if(!chunks[qc15OverlayKey(x,z)]){qc15MeshOverlayStats.reason='no-mesh';return false;}
 const start=performance.now(),patches=new Map(),low=qcQualityProfile?.name==='low';
 const cellLimit=low?320:qc15OverlayCellLimit,pageLimit=low?24:qc15OverlayPageLimit;
 const affected=clearsShadow?qc15EditShadowOffsets(x,y,z):pairedY===null?qc15OverlayNeighbours:
  [...qc15OverlayNeighbours,...qc15OverlayNeighbours.map(([dx,dy,dz])=>[dx,dy+pairedY-y,dz])];
 for(const [dx,dy,dz] of affected){
  const a=x+dx,b=y+dy,c=z+dz;if(!inside(a,b,c))continue;
  const key=qc15OverlayKey(a,c),group=chunks[key];
  // An unloaded neighbour has no old geometry to hide; don't stall the visible chunk.
  if(!group)continue;
  if(!patches.has(key)&&group.some(mesh=>!mesh.userData.qcMeshOverlay&&!mesh.userData.qcChunkOwners)){
   if(clearsShadow)return qc15PatchInteractiveMesh(x,y,z,false,pairedY);
   qc15MeshOverlayStats.reason='no-spans:'+key;qc15InvalidateOverlayBlock(x,y,z);return false;
  }
  let patch=patches.get(key);
  if(!patch){
   const old=qc15MeshOverlays.get(key);
   patch=old?.group===group?old:{group,baked:group.slice(),cells:new Set(),meshes:[],hidden:new Map(),pages:new Map()};
   patches.set(key,patch);
  }
 }
 const next=[];
 for(const [key,patch] of patches){
  const changed=new Map(),newOwners=[];
  for(const [dx,dy,dz] of affected){
   const a=x+dx,b=y+dy,c=z+dz;
   if(!inside(a,b,c)||qc15OverlayKey(a,c)!==key)continue;
   const owner=qc15OverlayOwner(a,b,c),pageId=qc15OverlayPage(owner);
   let cells=changed.get(pageId);
   if(!cells)changed.set(pageId,cells=new Set(patch.pages.get(pageId)?.cells));
   cells.add(owner);
   if(!patch.cells.has(owner)&&!newOwners.includes(owner))newOwners.push(owner);
  }
  const newPages=[...changed.keys()].filter(pageId=>!patch.pages.has(pageId)).length;
  // Never roll back already-painted blocks. Under sustained edits past the cap,
  // the authoritative mesh publishes the remaining cells in the regular queue.
  if(patch.cells.size+newOwners.length>cellLimit||patch.pages.size+newPages>pageLimit){
   if(clearsShadow)return qc15PatchInteractiveMesh(x,y,z,false,pairedY);
   qc15MeshOverlayStats.reason='limit';qc15InvalidateOverlayBlock(x,y,z);return false;
  }
  next.push([key,patch,newOwners,[...changed].map(([pageId,cells])=>[pageId,cells,qc15OverlayGeometry(key,cells)])]);
 }
 for(const [key,patch,newOwners,pages] of next){
  for(const owner of newOwners){qc15OverlaySuppress(patch,owner);patch.cells.add(owner);}
  for(const [pageId,cells,geometry] of pages)qc15InstallOverlayPage(key,patch,pageId,cells,geometry);
  qc15MeshOverlays.set(key,patch);
 }
 qc15MeshOverlayStats.reason=null;qc15MeshOverlayStats.edits++;qc15MeshOverlayStats.paintMs=performance.now()-start;
 return true;
}
