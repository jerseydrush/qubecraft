'use strict';
// One reusable decal material. The overlay uses the actual voxel shape and
// its atlas alpha, so it cannot paint outside a pane, plant, stair or rail.
let qcMiningDecal=null,qcMiningDecalData=null,qcMiningDecalKey='';
const qcMiningStage={value:0};
const qcCrackBranches=[
 [[0,3],[3,5],[4,8],[7,9],[8,12],[10,15]],
 [[7,9],[9,7],[12,7],[15,4]],
 [[8,12],[6,13],[4,13],[2,15]],
 [[9,7],[9,4],[11,2],[12,0]],
 [[4,8],[2,10],[0,10]],
 [[12,7],[13,9],[15,10]],
 [[3,5],[4,3],[3,1],[4,0]],
 [[10,13],[12,12],[14,13],[15,15]],
 [[6,13],[6,15]],
 [[11,2],[14,2],[15,0]]
];
function qcMiningArt(){
 const c=document.createElement('canvas');c.width=160;c.height=16;
 const ctx=c.getContext('2d'),branches=qcCrackBranches;
 function path(points,offset,shadow){
  for(let p=1;p<points.length;p++){
   let [x,y]=points[p-1];const [tx,ty]=points[p],dx=Math.abs(tx-x),dy=-Math.abs(ty-y),sx=x<tx?1:-1,sy=y<ty?1:-1;
   let e=dx+dy;
   for(;;){
    if(y+shadow<16)ctx.fillRect(offset+x,y+shadow,1,1);
    if(x===tx&&y===ty)break;
    const d=2*e;if(d>=dy){e+=dy;x+=sx}if(d<=dx){e+=dx;y+=sy}
   }
  }
 }
 for(let stage=0;stage<10;stage++){
  const draw=s=>{
   for(const branch of branches.slice(0,stage+1))
    path(stage===0?branch.slice(0,4):branch,16*stage,s);
  };
  ctx.fillStyle='rgba(246,238,226,.46)';draw(1);
  ctx.fillStyle='rgba(12,10,10,.79)';draw(0);
 }
 const texture=new THREE.CanvasTexture(c);
 texture.minFilter=texture.magFilter=THREE.NearestFilter;texture.generateMipmaps=false;
 return texture;
}
function qcCreateMiningDecal(){
 const art=qcMiningArt();
 const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.qcMiningArt={value:art};shader.uniforms.qcMiningStage=qcMiningStage;
  shader.uniforms.qcVillageBellPose=qcVillageBellPose;shader.uniforms.qcVillageBellSwing=qcVillageBellSwing;
  shader.vertexShader='attribute float qcMineBatch; varying float vQcMineBatch; uniform vec4 qcVillageBellPose; uniform float qcVillageBellSwing;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
   '#include <begin_vertex>',
   'vQcMineBatch=qcMineBatch;',
   'vec3 delta=position-qcVillageBellPose.xyz;',
   'if(qcMineBatch>7.5 && abs(delta.x)<.51 && abs(delta.y)<.99 && abs(delta.z)<.51){',
   ' float sn=sin(qcVillageBellPose.w),cs=cos(qcVillageBellPose.w);',
   ' if(qcVillageBellSwing>.5)transformed.yx=qcVillageBellPose.yx+vec2(delta.y*cs-delta.x*sn,delta.y*sn+delta.x*cs);',
   ' else transformed.yz=qcVillageBellPose.yz+vec2(delta.y*cs-delta.z*sn,delta.y*sn+delta.z*cs);',
   '}'
  ].join('\n'));
  shader.fragmentShader='uniform sampler2D qcMiningArt; uniform float qcMiningStage; varying float vQcMineBatch;\n'+shader.fragmentShader.replace('#include <map_fragment>',[
   'vec2 cellUV=fract(vUv * vec2(512.0,3.0));',
   'vec2 crackUV=vec2((qcMiningStage+cellUV.x)/10.0,cellUV.y);',
   'vec4 crack=texture2D(qcMiningArt,crackUV);',
   'float sourceAlpha=texture2D(map,vUv).a;',
   'if(vQcMineBatch<2.5 && sourceAlpha<0.5) discard;',
   'if(vQcMineBatch>=2.5 && sourceAlpha<0.025) discard;',
   'crack.a *= vQcMineBatch<2.5?1.0:smoothstep(0.025,0.32,sourceAlpha);',
   'if(crack.a < 0.035) discard;',
   'diffuseColor *= crack;'
  ].join('\n'));
 };
 mat.customProgramCacheKey=()=>'qc-mining-decal-v2';
 const m=new THREE.Mesh(new THREE.BufferGeometry(),mat);m.visible=false;m.renderOrder=24;scene.add(m);
 return m;
}
function qcMiningGeometry(cells){
 const pos=[],uv=[],indices=[],batchIds=[];
 for(const [x,y,z] of cells){
  const cx=Math.floor(x/C),cz=Math.floor(z/C),columns=new Map([[((x%C)*C+z%C),[y]]]);
  const batches=qcBuildMeshRows(cx,cz,null,false,true,columns,false,true,y,y+1).next().value;
  // 0/2 are the same opaque/cutout terrain in different light. 3/4/5
  // include ice, glass and other translucent surfaces; 8 is the bell body.
  // Fluid in batch 1 is not the hit block. The untextured cosmetic saw and
  // book models in 6/7 have separate textured block bases covered by 0/2.
  for(const type of [0,2,3,4,5,8]){
   const batch=batches[type];if(!batch.i.length)continue;
   const off=pos.length/3;pos.push(...batch.p);uv.push(...batch.u);
   for(let i=0;i<batch.p.length;i+=3)batchIds.push(type);
   for(const index of batch.i)indices.push(off+index);
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setAttribute('qcMineBatch',new THREE.Float32BufferAttribute(batchIds,1));
 g.setIndex(indices);
 if(indices.length)g.computeBoundingSphere();
 return g;
}
function qcDrawMiningDecal(hit,enabled){
 if(!enabled||!mining||gameMode!=='survival'||!hit||!qcMineTarget||qcMineProgress<=0||
   !hit.c.every((v,i)=>v===qcMineTarget[i])||get(...hit.c)!==qcMineTarget[3]){
  if(qcMiningDecal){
   qcMiningDecal.visible=false;
   if(qcMiningDecalData!==data){qcMiningDecal.geometry.dispose();qcMiningDecal.geometry=new THREE.BufferGeometry();qcMiningDecalData=null;qcMiningDecalKey=''}
  }
  return;
 }
 const [x,y,z]=hit.c,id=qcMineTarget[3],cells=[hit.c];
 const mate=id===48||id===116?qc15BedPair(hit.c,id):qc15DoorMeshMate(x,y,z,id);
 if(Array.isArray(mate)&&get(...mate)===(id===48?116:48))cells.push(mate);
 else if(Number.isInteger(mate))cells.push([x,mate,z]);
 const key=cells.map(([x,y,z])=>{
  const k=idx(x,y,z),chunk=Math.floor(x/C)+Math.floor(z/C)*CHUNKS;
  return [k,get(x,y,z),qc15MeshRevisions.get(chunk)||0].join(':');
 }).join('!');
 const m=qcMiningDecal??=qcCreateMiningDecal();
 if(qcMiningDecalData!==data||key!==qcMiningDecalKey){
  m.geometry.dispose();m.geometry=qcMiningGeometry(cells);
  qcMiningDecalData=data;qcMiningDecalKey=key;
 }
 qcMiningStage.value=Math.min(9,Math.floor(qcMineProgress*10));
 m.visible=m.geometry.index.count>0;
 // A fast block can finish within a simulation step on a slow device. Give
 // its feedback one world render before removing it, without slowing long digs.
 qcMineDrawnKey=mineKey;
}
