'use strict';
const qcEyeOrigin=(out=new THREE.Vector3())=>out.set(P.x,P.y+eyeOffset,P.z);
const qcEyeDirection=(out=new THREE.Vector3())=>{
 const h=Math.cos(P.pitch);return out.set(-Math.sin(P.yaw)*h,Math.sin(P.pitch),-Math.cos(P.yaw)*h);
};
const qcWorldAvatar=new THREE.Group(),qcAvatarPose=new THREE.Group(),qcAvatarParts=[];
qcWorldAvatar.add(qcAvatarPose);
qcWorldAvatar.visible=false;scene.add(qcWorldAvatar);
function qcAvatarPart(width,height,depth,x,y,joint,uv,overlay,legacy=null,parent=qcAvatarPose,slice=null){
 const pivot=new THREE.Group();
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),Array.from({length:6},()=>new THREE.MeshBasicMaterial({color:0xffffff,alphaTest:.25})));
 pivot.position.set(x,y,0);mesh.position.y=joint;parent.add(pivot);pivot.add(mesh);
 qcAvatarParts.push({pivot,mesh,uv,overlay,legacy,slice});return pivot;
}
const qcSkinUnit=STAND_HEIGHT/32,qcHipHeight=12*qcSkinUnit,qcKneeLength=6*qcSkinUnit;
const qcAvatarTorso=new THREE.Group();qcAvatarPose.add(qcAvatarTorso);
qcAvatarTorso.position.y=qcHipHeight;
const qcAvatarHead=qcAvatarPart(8*qcSkinUnit,8*qcSkinUnit,8*qcSkinUnit,0,qcHipHeight,4*qcSkinUnit,[0,0,8,8,8],[32,0],null,qcAvatarTorso);
const qcPumpkinHelmet=(()=>{
 const [top,side,bottom]=T[QC_CARVED_PUMPKIN],front=qcFruitFacings.get(QC_CARVED_PUMPKIN).face;
 const mats=[side,side,top,bottom,side,front].map(tile=>{
  const c=qcSkinNew(16,16);c.getContext('2d').drawImage(atlas,tile*16,0,16,16,0,0,16,16);
  const map=new THREE.CanvasTexture(c);map.magFilter=map.minFilter=THREE.NearestFilter;map.generateMipmaps=false;
  return new THREE.MeshBasicMaterial({map});
 });
 const d=9*qcSkinUnit,o=new THREE.Mesh(new THREE.BoxGeometry(d,d,d),mats);
 qcAvatarHead.add(o);o.position.y=4*qcSkinUnit;o.visible=false;return o;
})();
const qcAvatarChest=qcAvatarPart(8*qcSkinUnit,12*qcSkinUnit,4*qcSkinUnit,0,qcHipHeight,-6*qcSkinUnit,[16,16,8,12,4],[16,32],null,qcAvatarTorso);
const qcAvatarRightArm=qcAvatarPart(4*qcSkinUnit,12*qcSkinUnit,4*qcSkinUnit,6*qcSkinUnit,qcHipHeight,-6*qcSkinUnit,[40,16,4,12,4],[40,32],null,qcAvatarTorso);
const qcAvatarLeftArm=qcAvatarPart(4*qcSkinUnit,12*qcSkinUnit,4*qcSkinUnit,-6*qcSkinUnit,qcHipHeight,-6*qcSkinUnit,[32,48,4,12,4],[48,48],[40,16,4,12,4],qcAvatarTorso);
function qcMakeAvatarLeg(side,uv,overlay,legacy){
 const width=4*qcSkinUnit, length=qcKneeLength;
 const hip=qcAvatarPart(width,length,width,side*2*qcSkinUnit,qcHipHeight,-length/2,uv,overlay,legacy,qcAvatarPose,[0,6]);
 const knee=qcAvatarPart(width,length,width,0,-length,-length/2,uv,overlay,legacy,hip,[6,6]);
 // A wrap at the joint is only visible while the leg is bent.
 const joint=new THREE.Mesh(new THREE.BoxGeometry(width*.90,length*.32,width*.89),qcAvatarParts.at(-2).mesh.material[5]);
 knee.add(joint);return{hip,knee,joint};
}
const qcAvatarRightLeg=qcMakeAvatarLeg(1,[0,16,4,12,4],[0,32],null);
const qcAvatarLeftLeg=qcMakeAvatarLeg(-1,[16,48,4,12,4],[0,48],[0,16,4,12,4]);
// The four armor meshes follow the skin's pivots instead of drawing over the skin.
const qc14WornArmor=Array.from({length:4},(_,slot)=>{
 const c=qcSkinNew(16,16),g=c.getContext('2d');
 for(let x=0;x<16;x++)for(let y=0;y<16;y++){
  const n=(x*11+y*19+x*y)%23,edge=Math.min(x,15-x,y,15-y);
  const v=edge===0?151:edge===1?(x===1||y===1?248:174):(x===3&&y===3||x===12&&y===12)?255:n<3?193:n>18?236:220;
  g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(x,y,1,1);
 }
 const map=new THREE.CanvasTexture(c);map.magFilter=map.minFilter=THREE.NearestFilter;map.generateMipmaps=false;
 const plates=[1,.86,1.09,.64,.78,1].map(()=>new THREE.MeshBasicMaterial({map})),trim=new THREE.MeshBasicMaterial();
 return{parts:[],plates,trim,last:''};
});
function qc14ArmorPanel(slot,pivot,wx,hy,dz,x,y,z,trim=false){
 const unit=qcSkinUnit, a=qc14WornArmor[slot],mesh=new THREE.Mesh(new THREE.BoxGeometry(wx*unit,hy*unit,dz*unit),trim?a.trim:a.plates);
 mesh.position.set(x*unit,y*unit,z*unit);
 mesh.userData.qcStandRest=mesh.position.clone();
 for(let anchor=pivot;anchor&&anchor!==qcAvatarPose;anchor=anchor.parent)mesh.userData.qcStandRest.add(anchor.position);
 mesh.visible=false;pivot.add(mesh);a.parts.push(mesh);
 return mesh;
}
// Helmet: leaves the eyes and lower face open. Forward is -Z.
qc14ArmorPanel(0,qcAvatarHead,9.25,2.05,9.2,0,7.55,0);
qc14ArmorPanel(0,qcAvatarHead,9.15,4.7,1.05,0,4.4,4.12);
for(const side of [-1,1]){
 qc14ArmorPanel(0,qcAvatarHead,1.12,5.3,8.4,side*4.18,4.2,0);
 qc14ArmorPanel(0,qcAvatarHead,1.18,2.2,1.52,side*4.16,1.0,-3.55,true);
}
qc14ArmorPanel(0,qcAvatarHead,7.2,.73,.68,0,6.7,-4.47,true);
// Chest: plate, seams and shoulder pads that swing with the arms.
qc14ArmorPanel(1,qcAvatarChest,8.9,8.7,5.12,0,-4.6,0);
qc14ArmorPanel(1,qcAvatarChest,8.95,.62,5.19,0,-4.9,0,true);
qc14ArmorPanel(1,qcAvatarChest,3.8,2.6,.58,0,-2.7,-2.55,true);
qc14ArmorPanel(1,qcAvatarChest,3.8,2.4,.55,0,-3.0,2.54,true);
for(const arm of [qcAvatarLeftArm,qcAvatarRightArm]){
 qc14ArmorPanel(1,arm,4.73,4.55,4.75,0,-2.0,0);
 qc14ArmorPanel(1,arm,4.79,.56,4.8,0,-4.0,0,true);
}
// Leggings and boots ride the hip/knee articulations separately.
qc14ArmorPanel(2,qcAvatarChest,8.91,1.3,4.81,0,-11.15,0,true);
for(const leg of [qcAvatarLeftLeg,qcAvatarRightLeg]){
 qc14ArmorPanel(2,leg.hip,4.49,5.94,4.60,0,-2.98,0);
 qc14ArmorPanel(2,leg.knee,4.52,1.82,4.60,0,-.87,0);
 qc14ArmorPanel(2,leg.knee,3.3,1.3,.52,0,-.75,-2.26,true);
 qc14ArmorPanel(3,leg.knee,4.78,3.63,4.73,0,-4.33,0);
 qc14ArmorPanel(3,leg.knee,4.88,1.86,5.30,0,-5.17,-.38);
 qc14ArmorPanel(3,leg.knee,4.93,.58,5.34,0,-5.76,-.38,true);
}
const qc14ArmorSurface=new THREE.Color(),qc14ArmorAccent=new THREE.Color();
function qc14ArmorPalette(id,wear=qcArmorWear[id]){
 if(id===QC_TURTLE_HELMET)return ['#6f9a45','#355c33'];
 if(typeof qcArmorDye==='function'){
  const dye=qcCauldronDyes.get(qcArmorDye(id,wear))?.hex;
  if(dye!==null&&dye!==undefined)return[dye,dye];
 }
 const row=qcNewArmor.find(([ids])=>ids.includes(id));
 if(row)return [row[6][2],row[6][1]];
 if([65,66,67,68].includes(id))return['#d5dce7','#879bb0'];
 if(QC_GOLD_ARMOR.includes(id))return['#ffc449','#b97d21'];
 return ['#a67a56','#745240'];
}
let qcAvatarTrophy=null,qcAvatarTrophyId=0;
function qcWearAvatarTrophy(id,light){
 if(id!==qcAvatarTrophyId){
  if(qcAvatarTrophy){qcAvatarHead.remove(qcAvatarTrophy);qcAvatarTrophy.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});qcAvatarTrophy=null;}
  qcAvatarTrophyId=id;
  if(id){
   qcAvatarTrophy=qcHeldVoxel(id,false,true);
   qcAvatarTrophy.rotation.set(0,Math.PI,0);
   qcAvatarTrophy.position.y=4*qcSkinUnit;
   qcAvatarTrophy.traverse(o=>{if(o.isMesh)o.material=o.material.clone()});
   qcAvatarHead.add(qcAvatarTrophy);
  }
 }
 if(qcAvatarTrophy)qcAvatarTrophy.traverse(o=>{if(o.isMesh)o.material.color.setScalar(light)});
}
function qc14RenderWornArmor(avatarLight){
 const slots=[0,0,0,0];for(const id of Object.keys(P.armor||{})){
  const gear=QC_GEAR_ARMOR.get(+id);
  if(gear&&P.armor[id]&&gear.slot>=0&&gear.slot<4)slots[gear.slot]=+id;
 }
 qcPumpkinHelmet.visible=slots[0]===QC_CARVED_PUMPKIN;
 const light=Math.round(avatarLight*64)/64;
 const trophy=typeof qcTrophyHead==='function'&&qcTrophyHead(slots[0]);
 qcWearAvatarTrophy(trophy?slots[0]:0,light);
 for(let slot=0;slot<slots.length;slot++){
  const id=slots[slot],a=qc14WornArmor[slot],show=id!==0&&id!==QC_CARVED_PUMPKIN&&!(trophy&&slot===0);
  for(const part of a.parts)part.visible=show;
  if(!show)continue;
  if(!a.glint){
   a.glint={value:0};
   for(const mat of [...a.plates,a.trim])qcInstallGearGlint(mat,a.glint,qcGearUnitLight);
  }
  a.glint.value=+qcIsGlintItem(id,qcArmorWear[id]);
  const [base,trim]=qc14ArmorPalette(id),key=id+':'+base+':'+trim+':'+light;
  if(a.last===key)continue;a.last=key;
  qc14ArmorSurface.set(base);qc14ArmorAccent.set(trim).multiplyScalar(light*.90);
  a.plates.forEach((m,i)=>m.color.copy(qc14ArmorSurface).multiplyScalar(light*[1,.86,1.09,.64,.78,1][i]));
  a.trim.color.copy(qc14ArmorAccent);
 }
}

function qcAvatarUV([x,y,w,h,d]){
 const front=[x+d,y+d,w,h],back=[x+d+w+d,y+d,w,h];
 return [[x,y+d,d,h],[x+d+w,y+d,d,h],[x+d,y,w,d],[x+d+w,y,w,d],back,front];
}
function qcSkinPartTexture(img,rect,mirror){
 const canvas=qcSkinNew(rect[2],rect[3]);
 qcSkinLayer(canvas.getContext('2d'),img,rect,null,0,0,canvas.width,canvas.height,mirror);
 const tex=new THREE.CanvasTexture(canvas);
 tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;
 return tex;
}
function qcApplySkinPart(img,mesh,uv,overlay,legacy=null,slice=null,hand=false,slim=false){
 const old=img.height===32&&legacy,coords=old||uv,faceShape=[...coords];
 if(slim)faceShape[2]=3;
 const base=qcAvatarUV(faceShape),top=(img.height===64||uv[1]===0)&&overlay?qcAvatarUV([...overlay,...faceShape.slice(2)]):null;
 mesh.scale.x=slim?.75:1;
 let shell=mesh.userData.qcSkinOuter;
 if(top&&!shell){
  shell=new THREE.Mesh(mesh.geometry.clone(),Array.from({length:6},()=>new THREE.MeshBasicMaterial({transparent:true,alphaTest:1/255,depthWrite:false})));
  mesh.add(shell);mesh.userData.qcSkinOuter=shell;
 }
 if(shell){
  shell.visible=!!top;
  const edge=uv[1]===0?1:.50;
  shell.scale.set(1+edge/faceShape[2],slice?1:1+edge/faceShape[3],1+edge/faceShape[4]);
 }
 for(let i=0;i<6;i++){
  const face=old?(i===0?1:i===1?0:i):hand&&i>=4?9-i:i;
  const r=base[face].slice(),o=top?.[face]?.slice();
  if(slice&&i!==2&&i!==3){
   r[1]+=slice[0];r[3]=slice[1];if(o){o[1]+=slice[0];o[3]=slice[1]}
  }
  const mat=mesh.material[i],shade=hand?1:i===2?1:i===3?.64:i===4?.86:i===5?.96:.79;
  mat.map?.dispose();mat.map=qcSkinPartTexture(img,r,!!old);
  mat.alphaTest=hand?.4:.25;mat.color.setScalar(shade);mat.needsUpdate=true;
  if(shell){
   const layer=shell.material[i];
   layer.map?.dispose();layer.map=o?qcSkinPartTexture(img,o,false):null;
   // The two animated leg halves are one continuous outer layer, not two caps.
   layer.visible=!!o&&!(slice&&(i===2&&slice[0]>0||i===3&&slice[0]===0));
   layer.color.setScalar(shade);layer.needsUpdate=true;
  }
 }
}
function qcApplyWorldAvatarSkin(img,parts=qcAvatarParts){
 const slim=qcSkinSlim(img);
 for(const {mesh,uv,overlay,legacy,slice,pivot} of parts){
  const arm=uv[4]===4&&((uv[0]===40&&uv[1]===16)||(uv[0]===32&&uv[1]===48));
  if(arm&&pivot){
   pivot.userData.qcSkinArmX??=pivot.position.x;
   pivot.position.x=pivot.userData.qcSkinArmX*(slim?11/12:1);
  }
  qcApplySkinPart(img,mesh,uv,overlay,legacy,slice,false,arm&&slim);
 }
}
const qcOrbitEnd=new THREE.Vector3(),qcOrbitRay=new THREE.Ray(),qcOrbitBox=new THREE.Box3(),qcOrbitHit=new THREE.Vector3(),qcOrbitOut=new THREE.Vector3();
function qcClipOrbit(origin,offset){
 const end=qcOrbitEnd.copy(origin).add(offset),distance=offset.length(),pad=.17;
 if(distance<.01)return qcOrbitOut.copy(origin);
 const ray=qcOrbitRay,bb=qcOrbitBox,hit=qcOrbitHit;ray.origin.copy(origin);ray.direction.copy(offset).divideScalar(distance);let allowed=distance;
 const low=(key)=>Math.floor(Math.min(origin[key],end[key])-pad);
 const high=(key)=>Math.floor(Math.max(origin[key],end[key])+pad);
 for(let x=low('x');x<=high('x');x++)for(let y=low('y');y<=high('y');y++)for(let z=low('z');z<=high('z');z++){
  const id=get(x,y,z);if(soft(id))continue;
  const parts=SHAPED.has(id)?boxes(x,y,z,id):[[0,0,0,16,16,16]];
  for(const b of parts){
   bb.min.set(x+b[0]/16-pad,y+b[1]/16-pad,z+b[2]/16-pad);
   bb.max.set(x+b[3]/16+pad,y+b[4]/16+pad,z+b[5]/16+pad);
   // Disregard a mere padded overlap touching the player's own eye; never ignore real solid geometry.
   if(bb.containsPoint(origin)){
    const inside=origin.x>x+b[0]/16&&origin.x<x+b[3]/16&&origin.y>y+b[1]/16&&origin.y<y+b[4]/16&&origin.z>z+b[2]/16&&origin.z<z+b[5]/16;
    if(inside){allowed=0;continue}
    const d=ray.direction,through=(origin.x<bb.min.x+pad&&d.x>0||origin.x>bb.max.x-pad&&d.x<0||origin.y<bb.min.y+pad&&d.y>0||origin.y>bb.max.y-pad&&d.y<0||origin.z<bb.min.z+pad&&d.z>0||origin.z>bb.max.z-pad&&d.z<0);
    if(through)allowed=0;continue;
   }
   if(ray.intersectBox(bb,hit))allowed=Math.min(allowed,Math.max(0,origin.distanceTo(hit)-.055));
  }
 }
 return ray.at(allowed,qcOrbitOut);
}
const qcAvatarFlames=new THREE.Group();scene.add(qcAvatarFlames);qcAvatarFlames.visible=false;
const qcAvatarFlameGeo=new THREE.PlaneGeometry(.88,1.22);
const qcAvatarFlameMaterial=new THREE.MeshBasicMaterial({map:tex,alphaTest:.52,side:THREE.DoubleSide});
for(let j=0;j<4;j++){
 const flame=new THREE.Mesh(qcAvatarFlameGeo,qcAvatarFlameMaterial),angle=j*Math.PI/2;
 flame.position.set(Math.cos(angle)*.27,.62,Math.sin(angle)*.27);flame.rotation.y=angle;qcAvatarFlames.add(flame);
}
let qcAvatarFireTile=-1;
const qcLavaFogColor=new THREE.Color('#c64c09'),qcLavaSkyColor=new THREE.Color('#af3505');
function qcCameraWater(){
 const p=camera.position,x=Math.floor(p.x),y=Math.floor(p.y),z=Math.floor(p.z),id=qcAquaticFluid(get(x,y,z));
 return qcFlowableWater(id)&&p.y<y+waterHeight(x,y,z)/16?{id,x,y,z}:null;
}
function qcWaterViewSide(submerged=qcCameraWater()){
 // Do not blend the outgoing face over the incoming surface in aerial views.
 const side=submerged?THREE.DoubleSide:THREE.FrontSide;
 if(mats[1].side!==side){mats[1].side=side;mats[1].needsUpdate=true}
}
function qcHeatVisual(inMenu){
 const active=!inMenu&&qcPlayerBurning(),fp=qcViewMode===0||!qcWorldAvatar.visible;
 const flames=$('qc-fire-veil'),murk=$('qc-lava-veil');
 flames.hidden=!(active&&fp);flames.classList.toggle('qc-soul-veil',active&&P.qcSoulBurn);
 qcAvatarFlames.visible=active&&!fp;
 if(qcAvatarFlames.visible){
  qcAvatarFlames.position.set(P.x,P.y,P.z);qcAvatarFlames.scale.y=playerHeight()/STAND_HEIGHT;
  const tile=T[P.qcSoulBurn?QC_SOUL_FIRE:QC_FIRE][1];
  if(tile!==qcAvatarFireTile){
   qcAvatarFireTile=tile;const uv=qcAvatarFlameGeo.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,qcAtlasTileU(tile,i%2?.99:.01),qcAtlasTileV(tile,i<2?1:0));uv.needsUpdate=true;
  }
 }
 murk.hidden=inMenu||!qcInLava(camera.position.x,camera.position.y,camera.position.z);
 return !murk.hidden;
}
function qcRenderWithLavaFog(render){
 const sky=scene.background, fog=scene.fog, near=fog.near, far=fog.far, originalColor=fog.color;
 const hidden=[sun,moon,weather,...clouds].filter(m=>m.visible);
 for(const node of hidden)node.visible=false;
 scene.background=qcLavaSkyColor;fog.color=qcLavaFogColor;fog.near=.10;fog.far=2.1;
 try{render()}finally{scene.background=sky;fog.color=originalColor;fog.near=near;fog.far=far;for(const node of hidden)node.visible=true}
}
const qcSubmergedColor=new THREE.Color(),qcPearlBiomeFog=new THREE.Color(),qcSeaBlue=new THREE.Color('#205c73'),qcSeaWarm=new THREE.Color('#4d9269'),qcSeaSwamp=new THREE.Color('#455e48'),qcSeaPearl=new THREE.Color('#7467a9'),qcPearlMint=new THREE.Color('#529ea6'),qcPearlRose=new THREE.Color('#a46796');
function qcRenderWithWaterFog(render,water){
 const {id,x,z}=water,warm=id===9?(typeof qcWarmWaterWeight==='function'?qcWarmWaterWeight(x,z):qcWarmOceanWeight(x,z)):0;
 const swamp=qcDimName==='overworld'&&getBiome(x,z)==='Swamp',fog=scene.fog,sky=scene.background,old=fog.color,near=fog.near,far=fog.far;
 const dusk=qcDimName==='overworld'&&isNight?.68:1;
 qcSubmergedColor.copy(id===210?qcSeaPearl:swamp?qcSeaSwamp:qcSeaBlue).lerp(qcSeaWarm,swamp?0:warm).multiplyScalar(dusk);
 const hidden=[sun,moon,weather,...clouds].filter(m=>m.visible);
 for(const node of hidden)node.visible=false;
 if(id===210){
  const phase=(reducedMotion.matches?0:performance.now()*.00035)+x*.041+z*.064+Math.sin(camera.rotation.y)*1.2;
  qcSubmergedColor.lerp(qcPearlMint,.25+.20*Math.sin(phase)).lerp(qcPearlRose,.22+.18*Math.cos(phase*.81));
  if(qcDimName==='overworld'){
   const [r,g,b]=qcPearlBiomeTone(x,z);qcPearlBiomeFog.setRGB(r*.43,g*.43,b*.43).multiplyScalar(dusk);
   qcSubmergedColor.lerp(qcPearlBiomeFog,.12);
  }
 }
 scene.background=qcSubmergedColor;fog.color=qcSubmergedColor;fog.near=id===210?2.7:1.1;fog.far=(swamp?13:id===210?34:mix(20,32,warm))*dusk;
 try{render()}finally{scene.background=sky;fog.color=old;fog.near=near;fog.far=far;for(const node of hidden)node.visible=true}
}

// Render a camera-space close-up instead of disabling the world camera's layers.
// In the transition, cover only rays whose opaque powder face is hidden by the near plane.
const QC_POWDER_NEAR_CAP=27;
let qcPowderView=null;
const qcCloseViewBlock=id=>id===QC_POWDER_SNOW||gameMode!=='spectator'&&qcBurialBlock(id);
const qcCloseViewAt=eye=>get(Math.floor(eye.x),Math.floor(eye.y),Math.floor(eye.z));
function qcGetPowderView(){
 if(qcPowderView)return qcPowderView;
 const scene2=new THREE.Scene(),camera2=new THREE.Camera(),cells=Array.from({length:QC_POWDER_NEAR_CAP},()=>new THREE.Vector4());
 const mat=new THREE.ShaderMaterial({
  uniforms:{uAtlas:{value:tex},uTile:{value:T[QC_POWDER_SNOW][1]},uTiles:{value:TILES},uSnowTile:{value:T[QC_POWDER_SNOW][1]},uEye:{value:new THREE.Vector3()},
   uProjectionInverse:{value:camera.projectionMatrixInverse},uCameraMatrix:{value:camera.matrixWorld},uCells:{value:cells},uCount:{value:0},uInside:{value:false}},
  vertexShader:`
   varying vec2 pixel;
   void main(){pixel=uv;gl_Position=vec4(position.xy,0.0,1.0);}
  `,
  fragmentShader:`
   uniform sampler2D uAtlas;
   uniform float uTile,uTiles,uSnowTile;
   uniform vec3 uEye;
   uniform vec4 uCells[27];
   uniform mat4 uProjectionInverse,uCameraMatrix;
   uniform int uCount;
   uniform bool uInside;
   varying vec2 pixel;
   void main(){
    float tile=uTile;
    if(!uInside){
     vec4 nearPoint=uProjectionInverse*vec4(pixel*2.0-1.0,-1.0,1.0);
     vec3 dir=mat3(uCameraMatrix)*(nearPoint.xyz/nearPoint.w);
     vec3 invDir=(step(vec3(0.0),dir)*2.0-1.0)/max(abs(dir),vec3(.000001));
     float closest=1.013;
     for(int i=0;i<27;i++){
      if(i>=uCount)break;
      vec3 a=(uCells[i].xyz-uEye)*invDir,b=(uCells[i].xyz+vec3(1.0)-uEye)*invDir;
      vec3 en=min(a,b),ex=max(a,b);
      float entry=max(max(en.x,en.y),en.z),exit=min(min(ex.x,ex.y),ex.z);
      if(exit>=max(entry,0.0)&&entry<=1.012&&entry<closest){closest=entry;tile=uCells[i].w;}
     }
     if(closest>1.012)discard;
    }
    vec2 detail=fract(pixel*vec2(3.0,2.0)+vec2(.07,.14));
    vec4 grain=texture2D(uAtlas,vec2((tile+.025+.95*detail.x)/uTiles,.5002+.4996*detail.y));
    vec3 surface=tile==uSnowTile?mix(vec3(.89,.934,.961),grain.rgb,grain.a):grain.rgb*.52;
    gl_FragColor=vec4(surface,1.0);
    #include <encodings_fragment>
   }
  `,
  depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false
 });
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);quad.frustumCulled=false;scene2.add(quad);
 qcPowderView={scene:scene2,camera:camera2,mat,cells,clip:new THREE.Vector3(),lo:new THREE.Vector3(),hi:new THREE.Vector3()};return qcPowderView;
}
function qcRenderCameraWithPowder(enabled=true){
 if(!enabled){renderer.render(scene,camera);return}
 const eye=camera.position,id=qcCloseViewAt(eye),insideBlock=qcCloseViewBlock(id);
 // The same close-up covers powder and opaque blocks hidden by the near plane.
 const reach=Math.max(.1,camera.near*Math.hypot(1,1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]))+.008;
 let found=insideBlock;
 if(!found)for(let y=Math.floor(eye.y-reach);y<=Math.floor(eye.y+reach)&&!found;y++)
  for(let z=Math.floor(eye.z-reach);z<=Math.floor(eye.z+reach)&&!found;z++)
   for(let x=Math.floor(eye.x-reach);x<=Math.floor(eye.x+reach)&&!found;x++)found=qcCloseViewBlock(get(x,y,z));
 if(!found){renderer.render(scene,camera);return}
 const p=qcGetPowderView(),u=p.mat.uniforms;
 let count=0;
 if(!insideBlock){
  renderer.render(scene,camera);
  p.lo.copy(eye);p.hi.copy(eye);
  for(const x of [-1,1])for(const y of [-1,1]){
   p.clip.set(x,y,-1).unproject(camera);p.lo.min(p.clip);p.hi.max(p.clip);
  }
  for(let y=Math.floor(p.lo.y-.003);y<=Math.floor(p.hi.y+.003);y++)
   for(let z=Math.floor(p.lo.z-.003);z<=Math.floor(p.hi.z+.003);z++)
    for(let x=Math.floor(p.lo.x-.003);x<=Math.floor(p.hi.x+.003);x++)
     if(count<QC_POWDER_NEAR_CAP){const nearId=get(x,y,z);if(qcCloseViewBlock(nearId))p.cells[count++].set(x,y,z,T[nearId][1])}
  if(!count)return;
 }
 u.uCount.value=count;u.uInside.value=insideBlock;u.uEye.value.copy(eye);
 if(insideBlock)u.uTile.value=T[id][1];
 const clear=renderer.autoClear;renderer.autoClear=false;
 try{renderer.render(p.scene,p.camera)}finally{renderer.autoClear=clear}
}
let qcAvatarLight=1;
function qcUpdateAvatarLighting(dt){
 const y=P.y+(qcRidingBoat?.53:Math.max(.20,playerHeight()*.58));
 const target=qcItemWorldLight(P.x,y,P.z);
 qcAvatarLight=mix(qcAvatarLight,target,reducedMotion.matches?1:1-Math.exp(-16*Math.max(0,dt)));
 for(const {mesh} of qcAvatarParts){
  const shell=mesh.userData.qcSkinOuter;
  mesh.material.forEach((mat,i)=>{
   const light=qcAvatarLight*(i===2?1:i===3?.64:i===4?.86:i===5?.96:.79);
   mat.color.setScalar(light);if(shell?.visible)shell.material[i].color.setScalar(light);
  });
 }
 for(const mat of qcPumpkinHelmet.material)mat.color.setScalar(qcAvatarLight);
 return qcAvatarLight;
}
const qcSleepVeil=document.createElement('div');
qcSleepVeil.setAttribute('aria-hidden','true');
qcSleepVeil.style.cssText='position:fixed;inset:0;z-index:2;background:#070d19;opacity:0;pointer-events:none';
document.body.append(qcSleepVeil);
let qcSleepVeilAlpha=0;
const qcViewEye=new THREE.Vector3(),qcViewDirection=new THREE.Vector3(),qcViewShoulder=new THREE.Vector3(),qcViewOffset=new THREE.Vector3(),qcViewFocus=new THREE.Vector3();
function qcRenderPlayerView(inMenu,t,dt){
 const eye=qcEyeOrigin(qcViewEye),dir=qcEyeDirection(qcViewDirection),mode=inMenu?0:qcViewMode;
 const bed=!inMenu&&playing&&P.hp>0?qc15Sleeping:null;
 const progress=bed?Math.min(1,bed.waking?Math.max(0,bed.t/.65):bed.elapsed/.65):0;
 const lean=progress*progress*(3-2*progress);
 const veil=bed?(bed.waking?Math.min(.9,progress):Math.min(.9,bed.elapsed/1.3)):0;
 if(veil!==qcSleepVeilAlpha){qcSleepVeilAlpha=veil;qcSleepVeil.style.opacity=veil;}
 if(bed&&!reducedMotion.matches){eye.x=mix(eye.x,bed.x+Math.sin(bed.yaw)*.58,lean);eye.y=mix(eye.y,bed.y+.38,lean);eye.z=mix(eye.z,bed.z+Math.cos(bed.yaw)*.58,lean);}
 if(!mode){
  const pan=inMenu&&!reducedMotion.matches?Math.sin(t*.00032)*.36:0;
  camera.position.copy(eye);
  const tilt=bed&&!reducedMotion.matches?lean:0;
  camera.rotation.set(inMenu?Math.max(-.70,Math.min(.4,P.pitch)):mix(P.pitch,1.16,tilt),P.yaw+pan,inMenu?0:mix(hurtFlash*Math.sin(hurtFlash*20)*.15,-.22,tilt));
 }else{
  const shoulder=qcViewShoulder.set(Math.cos(P.yaw),0,-Math.sin(P.yaw));
  const offset=qcViewOffset.copy(dir).multiplyScalar(mode===1?-3.55:3.35).addScaledVector(shoulder,mode===1?.63:0);
  offset.y+=mode===1?.34:.18;
  camera.position.copy(qcClipOrbit(eye,offset));
  const focus=qcViewFocus.copy(eye).addScaledVector(dir,mode===1?3.6:0);
  if(mode===2)focus.y-=.36;
  if(camera.position.distanceToSquared(focus)<.01)focus.addScaledVector(dir,-.30);
  camera.lookAt(focus);
 }
 camera.updateMatrixWorld();
 qcWorldAvatar.visible=mode!==0&&gameMode!=='spectator'&&camera.position.distanceToSquared(eye)>.57;

 if(!qcWorldAvatar.visible)return;
 qcProfileDrawName();
 const light=qcUpdateAvatarLighting(dt);
 qc14RenderWornArmor(light);
 const seat=qcMountForPlayer()||qcRidingBoat||qcTransportCarts.get(qcTransportRiding);
 qcWorldAvatar.position.set(P.x,P.y,P.z);qcWorldAvatar.rotation.y=qcMountable(seat)?qcMountRiderYaw(seat):seat?.yaw??P.yaw;
 const prone=playerHeight()===CRAWL_HEIGHT;
 const speed=Math.hypot(P.vx,P.vz,qcSwimming?P.vy:0);
 const motion=reducedMotion.matches?0:Math.min(1,speed/(qcSwimming?5.6:prone?.9:4.5));
 if(bed){qcWorldAvatar.position.set(mix(P.x,bed.x,lean),mix(P.y,bed.y,lean),mix(P.z,bed.z,lean));qcWorldAvatar.rotation.y=bed.yaw;qcPosePlayer(true,0,0);qcAvatarPose.position.set(0,.14*lean,-.85*lean);qcAvatarPose.rotation.x=Math.PI/2*lean;qcAvatarHead.rotation.set(-Math.PI/2*lean,0,0);}
 else if(seat)qcPoseBoatRider(seat);
 else qcPosePlayer(prone,motion,dt);
 qcRenderAvatarMainHand(light,t);
 qcRenderOffHand(t,true);
 qcRenderHeldSurveyMaps(true);
 if(qcOffModel)qcHeldLight.value=light;
 if(qcViewMode!==0)handSwing=Math.max(0,handSwing-dt);
}
function qcPoseBoatRider(boat){
 const astride=qcMountable(boat),watercraft=Array.isArray(boat.seats),rowing=watercraft&&boat.seats[0]==='local',hipY=.01,hipZ=astride?-.06:watercraft?.10:.18,thigh=astride?.52:1.65;
 qcAvatarSneak=0;
 qcAvatarPose.rotation.x=0;qcAvatarPose.position.set(0,0,0);
 qcAvatarTorso.position.set(0,hipY,hipZ);
 qcAvatarTorso.rotation.x=-.10;
 qcAvatarHead.position.set(0,qcHipHeight,0);
 const look=P.yaw-(astride?qcMountRiderYaw(boat):boat.yaw);
 qcAvatarHead.rotation.set(.10+Math.max(-.62,Math.min(.62,P.pitch))*.72,
  Math.max(-1.07,Math.min(1.07,Math.atan2(Math.sin(look),Math.cos(look)))),0);
 for(const [i,side] of [-1,1].entries()){
  const leg=side===1?qcAvatarRightLeg:qcAvatarLeftLeg,arm=side===1?qcAvatarRightArm:qcAvatarLeftArm;
  leg.hip.position.set(side*2.15*qcSkinUnit,hipY,hipZ);
  leg.hip.rotation.set(thigh,side*.065,side*(astride?.43:.055));
  leg.knee.rotation.x=astride?.51:1.16-thigh;leg.joint.visible=true;
  arm.rotation.set(astride?.69:rowing||!watercraft?.61-(boat.paddles?.[i]?.rotation.x??.15)*.57:.27,side*.12,side*(astride?.12:rowing||!watercraft?.24:.12));
 }
}
function qcPosePlayer(prone,motion,dt){
 const sneaking=!prone&&playerHeight()===CROUCH_HEIGHT;
 const amount=reducedMotion.matches?1:1-Math.exp(-18*Math.max(0,dt));
 qcAvatarSneak=mix(qcAvatarSneak,sneaking?1:0,amount);
 if(Math.abs(qcAvatarSneak-(sneaking?1:0))<.001)qcAvatarSneak=sneaking?1:0;
 const crouch=prone?0:qcAvatarSneak;
 qcAvatarPose.rotation.x=prone?-Math.PI/2:0;
 qcAvatarPose.position.set(0,qcSwimming?.38:prone?.15:0,prone?.89:0);
 const pitch=Math.max(-.62,Math.min(.62,P.pitch));
 if(prone){
  qcAvatarTorso.rotation.x=0;qcAvatarTorso.position.set(0,qcHipHeight,0);
  qcAvatarStride+=dt*motion*(qcSwimming?6.5:5);
  const stroke=Math.sin(qcAvatarStride)*motion;
  qcAvatarHead.position.set(0,qcHipHeight+.18,-.08);
  qcAvatarHead.rotation.set(Math.PI/2+pitch*.32,0,0);
  for(const side of [-1,1]){
   const arm=side===1?qcAvatarRightArm:qcAvatarLeftArm;
   const leg=side===1?qcAvatarRightLeg:qcAvatarLeftLeg;
   const kick=qcSwimming?side*motion*Math.cos(qcAvatarStride):0;
   arm.rotation.set(Math.PI+.04+.24*kick,0,-side*(.22+.2*side*stroke));
   leg.hip.position.set(side*2*qcSkinUnit,qcHipHeight,0);
   leg.hip.rotation.set(-.04+.28*kick,0,side*(.13-.12*side*stroke));
   leg.knee.rotation.x=0;leg.joint.visible=false;
  }
  return;
 }
 qcAvatarStride+=dt*motion*mix(9,7,crouch);
 const walk=Math.sin(qcAvatarStride)*motion*mix(.64,.44,crouch);
 const flex=crouch*1.03, lean=crouch*.53;
 const hipY=2*qcKneeLength*Math.cos(flex)+2*qcSkinUnit*Math.sin(flex), hipZ=crouch*.12;
 qcAvatarTorso.position.set(0,hipY,hipZ);
 qcAvatarTorso.rotation.x=-lean;
 qcAvatarHead.position.set(0,qcHipHeight,0);
 qcAvatarHead.rotation.set(lean+pitch*.72,0,0);
 for(const side of [-1,1]){
  const leg=side===1?qcAvatarRightLeg:qcAvatarLeftLeg;
  const arm=side===1?qcAvatarRightArm:qcAvatarLeftArm;
  const strike=side===1?Math.sin((handSwing/.24)*Math.PI)*.32:0;
  leg.hip.position.set(side*2*qcSkinUnit,hipY,hipZ);
  leg.hip.rotation.set(flex+side*walk,0,0);
  leg.knee.rotation.x=-2*flex;
  leg.joint.visible=crouch>.09;
  arm.rotation.set(-side*walk-strike+lean+.24*crouch,0,-side*.085*crouch);
 }
}
function qcProjectCrosshair(hit,inMenu){
 const cross=$('cross');
 cross.style.visibility='';cross.style.left='50%';cross.style.top='50%';
 if(inMenu||qcViewMode===0)return;
 if(qcViewMode===2){cross.style.visibility='hidden';return}
 const target=qcEyeOrigin().addScaledVector(qcEyeDirection(),hit?hit.dist:6).project(camera);
 if(target.z< -1||target.z>1||Math.abs(target.x)>.98||Math.abs(target.y)>.98){cross.style.visibility='hidden';return}
 cross.style.left=((target.x+1)*50)+'%';cross.style.top=((1-target.y)*50)+'%';
}
addEventListener('keydown',e=>{
 if(e.code!=='F5'||!worldLoaded||panoramaMenu)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(!playing||qcChatOpen()||e.target.matches?.('input,textarea,select')||e.repeat)return;
 qcCycleView();
},true);

function qcViewButtonLanguage(){
 const b=$('qc-view-mode');b.classList.remove('hide');
 const labels=qc13Text(['Change view','First person','Third person (rear)','Third person (front)'],
 ['Сменить вид','От первого лица','От третьего лица (сзади)','От третьего лица (спереди)'],
 ['Змінити вигляд','Від першої особи','Від третьої особи (ззаду)','Від третьої особи (спереду)'],
 ['Cambiar vista','Primera persona','Tercera persona (detrás)','Tercera persona (delante)']);
 b.title=labels[0]+' · '+labels[1+(b.dataset.mode|0)];b.setAttribute('aria-label',b.title);
}
function qcCycleView(){if(!playing||qcChatOpen())return;qcViewMode=(qcViewMode+1)%3;$('qc-view-mode').dataset.mode=qcViewMode;qcViewButtonLanguage();sfx('click')}
$('qc-view-mode').onclick=qcCycleView;

qcApplySkin(qcDefaultSkin());
const qcStoredSkin=load(QC_SKIN_KEY);
qc15SkinPresets.ready=true;
if(typeof qcStoredSkin==='string'&&qcStoredSkin.startsWith('builtin:')&&Object.hasOwn(qc15SkinLabels,qcStoredSkin.slice(8))){
 qc15SkinId=qcStoredSkin.slice(8);qcApplySkin(qc15BuiltInSkin(qc15SkinId));
}else if(typeof qcStoredSkin==='string'&&qcStoredSkin.startsWith('data:image/png;base64,')&&qcStoredSkin.length<2*QC_SKIN_MAX){
 const epoch=qcSkinEpoch;
 try{
  const bytes=Uint8Array.from(atob(qcStoredSkin.slice(22)),s=>s.charCodeAt(0));
  const h=new DataView(bytes.buffer);
  if(h.getUint32(16)===64&&[32,64].includes(h.getUint32(20)))qcDecodeSkin(new Blob([bytes],{type:'image/png'})).then(img=>{if(epoch===qcSkinEpoch){qc15SkinId='custom';qcApplySkin(img);qcSkinLanguage()}}).catch(()=>{});
 }catch{}
}
qcSkinLanguage();

armGroup.rotation.set(-.63,.1,-.34);
heldPivot.position.set(.00,.19,-.055);

const handCard=new THREE.PlaneGeometry(.31,.31),handMaterials=new Map(),qcHeldModels=new Map();
const qcHeldAtlas=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.32});
 // Use the same atlas, cutoffs and opacity as the corresponding world meshes.
 // Own materials: hand light/glint uniforms must never affect chunk materials.
 const qcItemBlendAtlases=new Map([1,3,4,5].map(kind=>[kind,mats[kind].clone()]));
 const qcItemAtlasMaterials=new Set([qcHeldAtlas,...qcItemBlendAtlases.values()]);
 function qcItemVoxelAtlas(id){
  const kind=QC_GLASS.has(id)?4:id===56?3:id===9||id===210?1:QC_PORTAL_BLOCKS.has(id)?5:0;
  return qcItemBlendAtlases.get(kind)||qcHeldAtlas;
 }
let handItem=null,handId=-1,handSwing=0,eyeOffset=1.6;
const qcHeldLight={value:1},qcHeldGlint={value:0},qcHeldEmission={value:0};
function qcItemWorldLight(x,y,z){
 const value=qcDimName==='end'?getLight(Math.floor(x),Math.floor(y),Math.floor(z),.80,.34):qcEntityLight(x,y,z);
 return Math.max(.075,Math.min(1,value));
}
function qcUpdateHeldLighting(dt){
 const target=qcItemWorldLight(P.x,P.y+eyeOffset-.25,P.z);
 qcHeldLight.value+= (target-qcHeldLight.value)*(reducedMotion.matches?1:1-Math.exp(-18*Math.max(0,dt)));
}
function materialForHand(key,draw){
 if(!handMaterials.has(key)){
  const im=document.createElement('canvas');im.width=im.height=32;draw(im.getContext('2d'));
  const t=new THREE.CanvasTexture(im);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;
  handMaterials.set(key,new THREE.MeshBasicMaterial({map:t,alphaTest:.35,side:THREE.DoubleSide}));
 }
 return handMaterials.get(key);
}
function qcHeldParts(id){
 if(id===QC_WITHER_ROSE)return qcWitherRoseParts.map(([a,b,c,d,e,f,ink])=>[a,b,c,d,e,f,null,QC_WITHER_ROSE_COLORS[ink]]);
 const hopper=qcHopperVisual(id);if(hopper)return hopper;
 if(typeof qcTrophyHead==='function'&&qcTrophyHead(id))return qcTrophyModels.get(id);
 const control=qcRSControlParts(id);
 if(control)return control.map(([x,y,z,X,Y,Z,tile])=>[x,y,z,X,Y,Z,[tile,tile,tile]]);
 if(id===QC15_LECTERN)return [[1,0,1,15,2,15,T[id]],[6,2,6,10,12,10,T[id]],[1,12,2,15,14,14,T[id]]];
 if(QC_PANEL_FORMS.has(id))return [[...QC_PANEL_FORMS.get(id).shape,T[id]]];
 if(QC_SIGN_FORMS.has(id))return QC_SIGN_FORMS.get(id).boxes.map(b=>[...b,T[id]]);
 if(qcForgeParts.has(id))return qcForgeParts.get(id).map(([a,b,c,d,e,f,tile])=>[a,b,c,d,e,f,tile==null?T[id]:[tile,tile,tile]]);
 if(id===48||QC_BEDS.has(id)){
  return [...qcBedVisualParts(id,false),...qcBedVisualParts(id,true).map(([x,y,z,X,Y,Z,art])=>[x,y,z+16,X,Y,Z+16,art])];
 }
 if(qcJoinedChestId(id)||id===489){
  const provided=typeof qcChestHeldParts==='function'?qcChestHeldParts(id):null;
  if(provided?.length)return provided.map(([x,y,z,X,Y,Z,tile])=>[x,y,z,X,Y,Z,tile===undefined?T[id]:[tile,tile,tile]]);
  if(id===489)return boxes(-8,-8,-8,id).map(b=>[...b,T[id]]);
  const [top,side,bottom]=T[id];
  return [[1,0,1,15,10,15,[top,side,bottom]], [1,10,1,15,14,15,[top,side,bottom]], [7,7,15,9,12,16,[250,250,250]]];
 }
 if(qcIsTorch(id)){
  const lit=id===478?0x68e699:id===QC_SOUL_TORCH?0x5acdfa:0xffc153;
  const shaft=id===478?0xba704c:id===QC_SOUL_TORCH?0x74574b:0x91643d;
  return [[7,0,7,9,8,9,null,shaft],[7,8,7,9,10,9,null,lit]];
 }
 if(QC_LANTERNS.has(id)){
  const hang=id===223||id===225,dy=hang?4:0;
  return [...boxes(-8,-8,-8,id).map(b=>[...b,T[id]]),[5,dy+1,3.92,11,dy+8,4.03,null,id>=224?0x5ddcff:0xffd16a],
   [11.97,dy+1,5,12.08,dy+8,11,null,id>=224?0x52bce5:0xefab43]];
 }
 if(id===QC_IRON_BARS)return qcIronBarMesh([[0,0,7,7,16,9],[7,0,7,9,16,9],[9,0,7,16,16,9]]).map(box=>[...box,T[id]]);
 if(QC_PANE_IDS.has(id))return [[7,0,0,9,16,16,T[id]]];
 if(id===9||id===210)return [[0,0,0,16,14,16,id===9?[8,8,8]:T[id]]];
 if(isLava(id))return [[0,0,0,16,14,16,T[id]]];
 if(FENCE.has(id))return [[6,0,6,10,16,10,T[id]],[0,6,7,16,9,9,T[id]],[0,12,7,16,15,9,T[id]]];
  if(qcWalls.has(id))return [[5,0,5,11,16,11,T[id]],[0,0,5,5,12,11,T[id]],[11,0,5,16,12,11,T[id]]];
 return (SHAPED.has(id)?boxes(-8,-8,-8,id):[[0,0,0,16,16,16]]).map(([x,y,z,X,Y,Z,tile])=>
  [x,y,z,X,Y,Z,Number.isInteger(tile)?[tile,tile,tile]:Array.isArray(tile)?tile:T[id]]);

}
function qcHeldVoxel(id,drop=false,worn=false){
 const parts=drop&&QC_CARPETS.has(id)?[[0,0,0,16,1,16,T[id]]]:qcHeldParts(id),g=new THREE.Group(),pos=[],uv=[],rgb=[],indices=[],packUV=[];
 const glass=QC_GLASS.get(id),tint=qcCopperTint(id),fruit=qcFruitFacings.get(id);
 const lo=[0,1,2].map(i=>Math.min(...parts.map(b=>b[i]))),hi=[0,1,2].map(i=>Math.max(...parts.map(b=>b[i+3])));
 const scale=worn?9.3*qcSkinUnit/8:(id===48||QC_BEDS.has(id)?.34:qcIsTorch(id)?.32:.27)/Math.max(...hi.map((v,i)=>v-lo[i]));
 const middle=worn?[8,4,8]:hi.map((v,i)=>(v+lo[i])*.5);
 for(const b of parts){
  if(b[7]!==undefined||!b[6]){
   const color=b[7]??0xffffff,mesh=new THREE.Mesh(new THREE.BoxGeometry(...[0,1,2].map(i=>(b[i+3]-b[i])*scale)),new THREE.MeshBasicMaterial({color}));
   mesh.position.set(...[0,1,2].map(i=>((b[i]+b[i+3])*.5-middle[i])*scale));g.add(mesh);continue;
  }
  for(const [norm,shade,points] of FACES){
   // The combined tile uses the same border and semi-transparent interior as the world glass.
   const fruitFront=fruit&&!norm[1]&&qcStairDirs[fruit.dir];
   const mechanismTile=qcRSFacePreview(id)?qcRSFace(id,norm):null;
   const vanillaTile=mechanismTile??(glass?glass.icon:fruitFront&&fruitFront[0]===norm[0]&&fruitFront[1]===norm[2]?fruit.face:typeof qcTrophyHead==='function'&&qcTrophyHead(id)?qcTrophyFace(b,norm):b[6][norm[1]>0?0:norm[1]<0?2:1]);
   const tile=qcPackOverrideFace(id,norm)??vanillaTile;
   const base=pos.length/3,mult=.76+.24*shade;
   packUV.push([base,norm,vanillaTile,points]);
   for(const p of points.split(' ')){
    const [x,y,z,u,v]=[...p].map(Number),xyz=[b[x?3:0],b[y?4:1],b[z?5:2]];
    pos.push(...xyz.map((q,i)=>(q-middle[i])*scale));
    uv.push(qcAtlasTileU(tile,.012+u*.976),qcAtlasTileV(tile,.012+v*.976));
    rgb.push(...(tint?tint.map(c=>c*mult):[mult,mult,mult]));
   }
   indices.push(base,base+1,base+2,base+2,base+1,base+3);
  }
 }
 if(pos.length){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.userData.qcPackUV={id,rows:packUV};
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.setIndex(indices);geo.computeBoundingSphere();g.add(new THREE.Mesh(geo,qcItemVoxelAtlas(id)));
 }
 g.rotation.set(.28,-.49,.13);
 if(qcIsTorch(id))g.rotation.set(.25,-.25,-.32);
 if(id===48||QC_BEDS.has(id))g.rotation.set(.22,-.60,.11);
 g.userData.kind='voxel';g.userData.partCount=parts.length;return g;
}
function qcHeldRod(){
 const g=new THREE.Group(),box=(x,y,z,w,h,l,c)=>{
  const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),new THREE.MeshBasicMaterial({color:c}));o.position.set(x,y,z);g.add(o);return o;
 };
 box(0,-.126,0,.047,.108,.044,0x573a26);
 box(0,.027,0,.028,.208,.027,0x98613d);
 box(0,.175,0,.019,.122,.019,0xc38755);
 box(.039,-.087,0,.066,.050,.034,0x6f737f);
 box(.061,-.085,.018,.032,.031,.016,0xaaaab1);
 const line=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(.013,.23,0),new THREE.Vector3(.055,.123,0),new THREE.Vector3(.071,-.055,0)]);
 g.add(new THREE.Line(line,new THREE.LineBasicMaterial({color:0xd8e1e3,transparent:true,opacity:.83})));
 g.rotation.set(.31,-.49,-.40);g.userData.kind='rod';return g;
}
function qcHeldTool(id,kind){
 const sword=kind==='sword',grip=new THREE.Group();
 const card=new THREE.Mesh(handCard,materialForHand('item'+id,ctx=>ctx.drawImage(qcMakeItemIcon(id),0,0)));
 const gripX=sword?6.9:5.8,gripY=sword?24.7:26.6;
 card.position.set((16-gripX)*.31/32,(gripY-16)*.31/32,0);
 grip.add(card);
 grip.position.set(.058,-.032,-.025);
 grip.scale.setScalar(sword?1.67:1.55);
 // The sprite runs from its grip at bottom-left towards the blade/head.
 // Rotate around the grip, not the center of the icon.
 grip.rotation.set(-.25,-.23,sword?.98:.90);
 grip.userData.kind='tool';return grip;
}
function qcHeldFullDoor(id){
 const paint=materialForHand('door'+id,ctx=>{
  const source=qcMakeItemIcon(id);ctx.imageSmoothingEnabled=false;
  if(qcPackIcons.has(id))ctx.drawImage(source,0,0);
  else ctx.drawImage(source,8,2,16,28,0,0,32,32);
 });
 const tile=T[id][1],edge=new THREE.MeshBasicMaterial({color:qcCopperTint(id)?new THREE.Color().fromArray(qcCopperTint(id)):new THREE.Color(COL[tile]||'#a3764e')});
 const model=new THREE.Mesh(new THREE.BoxGeometry(.196,.392,.034),[edge,edge,edge,edge,paint,paint]);
 model.rotation.set(.20,-.37,.10);model.position.y=.025;model.userData.kind='door';
 return model;
}
const QC_SHIELD_MESH_PIXEL=.31*1.25/32;
const QC_SHIELD_OUTLINE=[[5,4],[27,4],[27,22],[24,22],[24,26],[21,26],[21,29],[11,29],[11,26],[8,26],[8,22],[5,22]];
const QC_SHIELD_RIM_INNER=[[7,6],[25,6],[25,21],[22,21],[22,25],[19,25],[19,27],[13,27],[13,25],[10,25],[10,21],[7,21]];
function qcShieldTrace(path,points){
 for(const [[x,y],i] of points.map((p,i)=>[p,i]))path[i?'lineTo':'moveTo']((x-16)*QC_SHIELD_MESH_PIXEL,(16-y)*QC_SHIELD_MESH_PIXEL);
 path.closePath();return path;
}
function qcShieldExtrusion(shape,depth,z,uvCaps=false){
 const geo=new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:false,curveSegments:1});
 geo.translate(0,0,z);
 const pos=geo.attributes.position,normal=geo.attributes.normal,uv=geo.attributes.uv;
 const palette=[.8,.92,.86,1],rgb=[];
 for(let i=0;i<pos.count;i++){
  const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
  const s=Math.abs(nz)>.5?1:palette[Math.abs(nx)>.5?(nx>0?0:1):(ny<0?2:3)];
  rgb.push(s,s,s);
  if(uvCaps&&Math.abs(nz)>.5)uv.setXY(i,(.5+pos.getX(i)/(32*QC_SHIELD_MESH_PIXEL))*(nz>0?1:-1)+(nz<0?1:0),.5+pos.getY(i)/(32*QC_SHIELD_MESH_PIXEL));
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
 if(uvCaps){
  geo.clearGroups();
  let previous=-1,start=0;
  for(let i=0;i<pos.count;i+=3){
   const n=normal.getZ(i),material=n>.5?0:n<-.5?2:1;
   if(material!==previous){if(previous!==-1)geo.addGroup(start,i-start,previous);previous=material;start=i}
  }
  geo.addGroup(start,pos.count-start,previous);
 }
 return geo;
}
function qcShieldModel(banner=0){
 const board=qcShieldTrace(new THREE.Shape(),QC_SHIELD_OUTLINE),rim=qcShieldTrace(new THREE.Shape(),QC_SHIELD_OUTLINE);
 rim.holes.push(qcShieldTrace(new THREE.Path(),[...QC_SHIELD_RIM_INNER].reverse()));
 const g=new THREE.Group(),face=materialForHand('shield-front:'+banner,c=>{
  c.drawImage(qcMakeItemIcon(QC_SHIELD),0,0);if(banner)qcShieldBannerPaint(c,banner);
 }).clone();
 const back=materialForHand('shield-back',c=>{
  c.fillStyle='#674631';c.fillRect(0,0,32,32);
  for(const [i,color] of ['#936745','#82593c','#a47750','#8b6041','#9c6e47'].entries()){
   const x=5+i*4.6;c.fillStyle=color;c.fillRect(x,4,4.6,25);
   c.fillStyle='#593d30';c.fillRect(x,4,1,25);
   c.fillStyle='#c08e59';c.fillRect(x+1,7,1,16);
  }
  for(const y of [9,20]){
   c.fillStyle='#535559';c.fillRect(7,y,18,3);c.fillStyle='#7d8183';c.fillRect(7,y,18,1);
   for(const x of [8,22]){c.fillStyle='#c8c6b9';c.fillRect(x,y+1,1,1)}
  }
 }).clone();
 const metal=color=>new THREE.MeshBasicMaterial({color,vertexColors:true});
 const add=(name,geo,mat,x=0,y=0,z=0)=>{
  const mesh=new THREE.Mesh(geo,mat);mesh.name=name;mesh.userData.qcStandOwnGeometry=true;
  mesh.position.set(x,y,z);g.add(mesh);return mesh;
 };
 add('shield-board',qcShieldExtrusion(board,.038,-.038,true),[face,metal(0x70767d),back]);
 add('shield-rim',qcShieldExtrusion(rim,.012,-.004),metal(0xa9b2b6));
 for(const y of [-.043,.05])add('shield-grip-bracket',new THREE.BoxGeometry(.044,.024,.036),new THREE.MeshBasicMaterial({color:0x9c9190}),0,y,-.047);
 add('shield-grip',new THREE.BoxGeometry(.026,.107,.028),new THREE.MeshBasicMaterial({color:0x4f362d}),0,.0035,-.067);
 g.rotation.set(.045,-.23,.026);g.userData.kind='shield';return g;
}
function qcMakeHeld(id,dye=0,shieldBanner=0){
 if(id===QC_ARMOR_STAND){const m=qcStandMesh();m.scale.setScalar(.18);m.rotation.set(.16,-.34,.09);m.position.y=-.13;return m}
 if(id===QC_SHIELD)return qcShieldModel(shieldBanner);
 if(id===QC_COMPASS||id===QC_CLOCK){
  const group=new THREE.Group(),mat=materialForHand('item'+id+':0',c=>c.drawImage(qcMakeItemIcon(id),0,0)).clone();
  const face=new THREE.Mesh(handCard,mat);group.add(face);group.scale.setScalar(.76);group.userData.kind=id===QC_CLOCK?'clock':'compass';
  const needle=qcBuildNavigationDial(id);needle.position.z=.004;group.add(needle);group.userData.needle=needle;
  return group;
 }
 if(DOOR.has(id)||QC_PANEL_FORMS.get(id)?.door)return qcHeldFullDoor(id);
 if(id===QC_TRIDENT){const tr=qcTridentModel();tr.scale.setScalar(.42);tr.userData.trident=true;return tr}
 const tool=QC_TOOL_BY_ID.get(id);if(tool)return qcHeldTool(id,tool.kind);
 if(id===92)return qcHeldBow();
 if(id===QC_ROD)return qcHeldRod();
 if(QC_CART_TYPES.has(id)){
  const cart=qcTransportCartMesh(id);cart.scale.setScalar(.24);cart.rotation.set(.43,-.58,.15);
  cart.position.y=-.035;cart.userData.kind='minecart';return cart;
 }
 if(QC_BOAT_TYPES.has(id)){
  const model=qcBoatModel(id),{mesh}=model;mesh.scale.setScalar(.23);mesh.rotation.set(.49,-.51,.18);
  mesh.userData.kind='boat';mesh.userData.qcBoatPreview={boards:model.boards,x:0,y:0,z:0};return mesh;
 }
 if(id===QC_WITHER_ROSE&&qcWitherRosePackTile()===null){const rose=qcHeldVoxel(id);rose.rotation.set(.10,-.43,-.17);rose.scale.setScalar(1.20);return rose;}
 if(id===48||QC_BEDS.has(id)||T[id]&&!PLANT.has(id)&&!ITEM_EMOJI[id])return qcHeldVoxel(id);
 const mat=materialForHand('item'+id,ctx=>ctx.drawImage(qcMakeItemIcon(id),0,0));
 const paint=dye?mat.clone():mat;if(dye)paint.color.set(qcCauldronDyes.get(dye).hex);
 const card=new THREE.Mesh(handCard,paint);card.rotation.z=-.25;card.userData.kind='icon';return card;
}
// Scale only player-held tools, never the catalogue, drops or armor stands.
function qcScalePlayerHandModel(model){
 const kind=model?.userData.kind;
 if(kind==='clock'||kind==='compass')model.scale.multiplyScalar(1.30);
 else if(kind==='shield')model.scale.multiplyScalar(1.18);
 return model;
}
function qcPlaceRaisedShield(root,off){
 const aspect=handCam.aspect,side=Math.min(.36,.12+aspect*.12);
 // On a narrow screen, raise the shield below the line of sight. A wide
 // viewport has enough horizontal clearance to lift it beside the aim.
 const lift=Math.max(0,Math.min(1,(aspect-1.05)/.40));
 root.position.set(off?-side:side,(off?-.212:-.385)+lift*.10,-.72);
 root.rotation.set(-.20,off?.12:-.12,0);
}
const qcAvatarMainPivot=new THREE.Group(),qcAvatarMainLight={value:1},qcAvatarMainGlint={value:0};
let qcAvatarMainModel=null,qcAvatarMainKey='';
qcAvatarRightArm.add(qcAvatarMainPivot);
qcAvatarMainPivot.position.set(0,-11.25*qcSkinUnit,-.13);
qcAvatarMainPivot.rotation.set(-.12,-.22,-.12);
function qcRenderAvatarMainHand(light,t=performance.now()){
 const id=qcHandItem(false),wear=qcInvWear[id]?.[qcStackOffset(id,qcHeldStack(id))];
 qcAvatarMainLight.value=light;qcAvatarMainGlint.value=+qcIsGlintItem(id,wear);
 const guard=id===QC_SHIELD&&qcShieldBlocking()&&!qcShieldUse.off;
 if(guard&&!qcSwimming&&!qcRidingBoat&&!qc15Sleeping)qcAvatarRightArm.rotation.set(1.28,-.28,.14);
 qcAvatarMainPivot.position.set(guard?-.075:0,-11.25*qcSkinUnit,guard?-.17:-.13);
 qcAvatarMainPivot.rotation.set(guard?-1.10:-.12,guard?.23:-.22,guard?0:-.12);
 const shown=id!==QC16_MAP||!wear?.qcMap;
 const key=shown?[id,qcArmorDye(id,wear),qcShieldBanner(id,wear)].join(':'):'';
 if(key===qcAvatarMainKey){qcRotateHeldDial(qcAvatarMainModel,t);return;}
 if(qcAvatarMainModel)qcStandDispose(qcAvatarMainModel);
 qcAvatarMainKey=key;qcAvatarMainModel=shown&&validItem(id)?qcStandItemMesh(id,wear,qcAvatarMainLight,qcAvatarMainGlint):null;
 if(qcAvatarMainModel){qcAvatarMainPivot.add(qcScalePlayerHandModel(qcAvatarMainModel));qcRotateHeldDial(qcAvatarMainModel,t)}
}
function qcHeldEmissivePower(id){
 if(qcCoralGlow(id))return .22;
 if(qcIsLightTool(id))return .88*Math.max(0,id-QC_LIGHT_BASE)/15;
 if(id===QC_REDSTONE_BLOCK)return .28;
 if(id===QC_REDSTONE_TORCH)return .64;
 if(id===QC_MAGMA_BLOCK||id===QC_ENCHANT_TABLE)return .90;
 return qcIsTorch(id)||QC_LANTERNS.has(id)||qcNetherLight(id)||isLava(id)||id===QC_JACK_O_LANTERN?1:0;
}
function syncHeld(){
 let id=hotbar[activeSlot]||0;if(gameMode==='survival'&&!(P.inv[id]>0))id=0;
 const wear=qcInvWear[id]?.[qcStackOffset(id,qcHeldStack(id))];
 qcHeldGlint.value=+qcIsGlintItem(id,wear);
 qcHeldEmission.value=qcHeldEmissivePower(id);
 const dye=qcArmorDye(id,wear),banner=typeof qcShieldBanner==='function'?qcShieldBanner(id,wear):0,key=id===QC16_MAP&&wear?.qcMap?'filled-map':banner?id+':banner:'+banner:dye?id+':'+dye:id;
 if(key===handId)return;handId=key;
 if(handItem)heldPivot.remove(handItem);handItem=null;
 if(!validItem(id)||id===QC16_MAP&&wear?.qcMap)return;
 if(!qcHeldModels.has(key))qcHeldModels.set(key,qcScalePlayerHandModel(qcMakeHeld(id,dye,banner)));
 handItem=qcHeldModels.get(key);
 handItem.traverse(o=>{if(o.material)for(const mat of [].concat(o.material))qcInstallGearGlint(mat,qcHeldGlint,qcHeldLight,qcHeldEmission)});
 heldPivot.add(handItem);
}
const qcOffPivot=new THREE.Group(),qcOffModels=new Map(),qcOffGlint={value:0},qcOffEmission={value:0};
let qcOffModel=null,qcOffModelKey=null;
handScene.add(qcOffPivot);
function qcRenderOffHand(t,avatar=false){
 const parent=avatar?qcAvatarLeftArm:handScene;
 if(qcOffPivot.parent!==parent)parent.add(qcOffPivot);
 const [id,i]=qcOffHand||[0,0],wear=qcInvWear[id]?.[qcStackOffset(id,i)];
 const dye=qcArmorDye(id,wear),banner=typeof qcShieldBanner==='function'?qcShieldBanner(id,wear):0,key=id===QC16_MAP&&wear?.qcMap?'filled-map':banner?id+':banner:'+banner:dye?id+':'+dye:id;
 qcOffGlint.value=+qcIsGlintItem(id,wear);qcOffEmission.value=qcHeldEmissivePower(id);
 if(qcOffModelKey!==key){
  if(qcOffModel)qcOffPivot.remove(qcOffModel);qcOffModelKey=key;qcOffModel=null;
  if(validItem(id)&&!(id===QC16_MAP&&wear?.qcMap)){
   if(!qcOffModels.has(key)){
    const model=qcScalePlayerHandModel(qcMakeHeld(id,dye,banner));
    model.traverse(o=>{if(o.material){
     const clone=m=>{const n=m.clone();delete n.userData.qcGearGlint;qcInstallGearGlint(n,qcOffGlint,qcHeldLight,qcOffEmission);return n};
     o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);
    }});
    qcOffModels.set(key,model);
   }
   qcOffModel=qcOffModels.get(key);qcOffPivot.add(qcOffModel);
  }
 }
 const guard=qcShieldBlocking()&&qcShieldUse.off;
 if(avatar){
  // Follow the left arm's existing walk, swim and rider joints. Guard still
  // draws the shield in front instead of swinging it with a walking arm.
  if(guard&&!qcSwimming&&!qcRidingBoat&&!qc15Sleeping)qcAvatarLeftArm.rotation.set(1.28,.28,-.14);
  qcOffPivot.position.set(guard?.075:0,-11.25*qcSkinUnit,guard?-.17:-.13);
  qcOffPivot.rotation.set(guard?-1.10:-.12,guard?-.23:.22,guard?0:.12);
  qcOffPivot.scale.setScalar(1);
 }else{
  const walking=!guard&&!reducedMotion.matches&&P.ground?Math.min(1,Math.hypot(P.vx,P.vz)/4):0;
  const step=Math.sin(t*.011)*walking;
  if(guard)qcPlaceRaisedShield(qcOffPivot,true);
  else{
   qcOffPivot.position.set(-Math.min(.53,handCam.aspect*.34)-step*.019,-.36+Math.abs(step)*.018,-.72+step*.016);
   qcOffPivot.rotation.set(step*.072,0,.20-step*.051);
  }
  qcOffPivot.scale.setScalar(1);
 }
 qcRotateHeldDial(qcOffModel,t);
}
const qcHeldSurveyMaps=[null,null];
function qcDisposeHeldSurveyMap(slot){
 const record=qcHeldSurveyMaps[slot];if(!record)return;
 record.mesh.removeFromParent();record.mesh.material.map.dispose();record.mesh.material.dispose();
 qcHeldSurveyMaps[slot]=null;
}
function qcRenderHeldSurveyMaps(avatar=false){
 const id=hotbar[activeSlot]||0;
 if(id===QC16_MAP||qcOffHand?.[0]===QC16_MAP)qcSyncHotStacks();
 const offId=qcOffHand?.[0]||0;
 const left=offId===QC16_MAP?qc16SurveyStack(qcOffHand[1]):null;
 const right=id===QC16_MAP?qc16SurveyStack(qcHotStackRefs[activeSlot]?.[1]??0):null;
 for(let slot=0;slot<2;slot++){
  const wear=slot?right:left,cells=wear?.qcMap?.cells;
  if(qcHeldSurveyMaps[slot]?.cells!==cells){
   qcDisposeHeldSurveyMap(slot);
   const texture=cells?qc16MapTexture(wear):null;
   if(texture){
    const mesh=new THREE.Mesh(handCard,new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,toneMapped:false}));
    qcHeldSurveyMaps[slot]={mesh,cells};
   }
  }
  const record=qcHeldSurveyMaps[slot];if(!record)continue;
  const mesh=record.mesh,side=slot?1:-1,parent=avatar?(slot?qcAvatarRightArm:qcAvatarLeftArm):handScene;
  if(mesh.parent!==parent)parent.add(mesh);
  mesh.material.depthTest=avatar;mesh.material.depthWrite=avatar;mesh.renderOrder=avatar?0:10;
  if(avatar){
   mesh.position.set(0,-11.25*qcSkinUnit,-.16);mesh.rotation.set(-.72,side*.26,side*.13);mesh.scale.setScalar(1);
  }else{
   const dual=!!left?.qcMap&&!!right?.qcMap,halfWidth=.75*Math.tan(THREE.MathUtils.degToRad(handCam.fov*.5))*handCam.aspect;
   const scale=dual?Math.min(1.38,halfWidth*2.7):Math.min(1.65,halfWidth*3.8);
   mesh.position.set(dual?side*halfWidth*.5:side*Math.min(.24,halfWidth*.37),-.15,-.75);
   mesh.rotation.set(-.11,side*-.07,side*-.04);mesh.scale.setScalar(scale);
  }
 }
}
function qcClearWorldItemModels(){
 qcDisposeHeldSurveyMap(0);qcDisposeHeldSurveyMap(1);
 // Held models own geometry, except the shared item card, and may reuse atlas materials.
 handItem?.removeFromParent();qcOffModel?.removeFromParent();
 handItem=qcOffModel=null;handId=-1;qcOffModelKey=null;
 const handTemplates=new Set(handMaterials.values());
 const exclude={geometries:new Set([handCard]),materials:new Set([...handTemplates,...qcItemAtlasMaterials])};
 for(const cache of [qcHeldModels,qcOffModels,qcDropModels]){
  for(const mesh of cache.values())disposeMesh(mesh,false,exclude);
  cache.clear();
 }
 for(const material of handTemplates){material.map?.dispose();material.dispose()}
 handMaterials.clear();
 // Newly restored frames and other world visuals may still retain a shared icon.
 const liveMaps=new Set();
 scene.traverse(node=>{if(node.material)for(const m of Array.isArray(node.material)?node.material:[node.material])if(m.map)liveMaps.add(m.map)});
 for(const [id,map] of qcDropTextures)if(!liveMaps.has(map)){map.dispose();qcDropTextures.delete(id)}
}
function qcRotateHeldDial(model,t){
 const {kind,needle}=model?.userData||{};
 if(needle)needle.rotation.z=-(kind==='clock'?qcClockAngle(t):qcCompassAngle(t));
}
function renderHand(t,dt){
 qcUpdateNavigationItems(t);
 if(qcViewMode!==0||!playing||gameMode==='spectator')return;
 qcRenderHeldSurveyMaps();syncHeld();qcRenderOffHand(t);if(handItem||qcOffModel)qcUpdateHeldLighting(dt);
 qcRotateHeldDial(handItem,t);
 const thrust=qcTridentDrawUpdate(),draw=qcBowDraw?qcBowUpdate():0;
 for(const [off,model] of [[false,handItem],[true,qcOffModel]]){
  if(model?.userData.trident){
   const k=!!qcTridentDraw?.off===off?thrust:0;
   model.position.set(.025+k*.09,.035-k*.05,-.023+k*.08);model.rotation.set(-1.05+k*.86,.12,-.18-k*.25);
  }
  const bow=model?.userData.bow;
  if(bow){
   const n=!!qcBowDraw?.off===off?draw:0,pos=bow.line.attributes.position;
   pos.setX(1,-.078-n*.076);pos.needsUpdate=true;bow.arrow.visible=n>0;bow.arrow.position.x=.009-n*.076;
  }
 }
 const activeMotion=!reducedMotion.matches;const stride=activeMotion&&P.ground?Math.min(1,Math.hypot(P.vx,P.vz)/4):0;
 handSwing=Math.max(0,handSwing-dt);
 const swing=activeMotion?Math.sin((1-handSwing/.24)*Math.PI):0;
 const width=handCam.aspect;
 handRoot.position.set(Math.min(.53,width*.34)+Math.sin(t*.011)*stride*.022-swing*.10,-.34+Math.abs(Math.sin(t*.011))*stride*.028-swing*.055,-.70);
 handRoot.rotation.set(-swing*.63,0,-swing*.28);
 const eating=qcHeldFood?.hand;
 if(eating&&activeMotion){
  const elapsed=Math.max(0,t-qcHeldFood.start),lift=Math.min(1,elapsed/155),bite=.026*Math.sin(elapsed*.033)*lift;
  const hand=eating.off?qcOffPivot:handRoot;
  hand.position.x*=1-.58*lift;hand.position.y+=.22*lift+bite;hand.position.z+=.05*lift;
  hand.rotation.x+=.25*lift;hand.rotation.z+=(eating.off?-.13:.13)*lift;
 }
 if(qcShieldBlocking()&&!qcShieldUse.off)qcPlaceRaisedShield(handRoot,false);
 renderer.autoClear=false;renderer.clearDepth();renderer.render(handScene,handCam);renderer.autoClear=true;
}

/* Main loop */
// Telegram can deliver its rotation event while innerWidth/innerHeight still
// describe portrait. The same CSS viewport that positions the controls is
// authoritative; never let setSize write a stale pixel width onto the surface.
let qcGameViewW=0,qcGameViewH=0,qcGameViewDpr=0,qcGameViewNext=0,qcGameViewFollowUntil=0,qcGameViewRequest=0;
const qcGameGL=renderer.getContext();
const qcGameLimit=qcGameGL.getParameter(qcGameGL.MAX_VIEWPORT_DIMS);
function qcSyncGameViewport(now=performance.now()){
 if(document.hidden||qcGameGL.isContextLost())return false;
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(w<4||h<4)return false;
 const dpr=Math.min(window.devicePixelRatio||1,qcQualityDpr,qcGameLimit[0]/w,qcGameLimit[1]/h);
 const changed=w!==qcGameViewW||h!==qcGameViewH;
 const expectedW=Math.floor(w*dpr),expectedH=Math.floor(h*dpr);
 const stale=canvas.width!==expectedW||canvas.height!==expectedH||
   qcGameGL.drawingBufferWidth!==expectedW||qcGameGL.drawingBufferHeight!==expectedH;
 if(!changed&&dpr===qcGameViewDpr&&!stale)return false;
 const hadSize=qcGameViewW>0;
 qcGameViewW=w;qcGameViewH=h;qcGameViewDpr=dpr;
 renderer.setDrawingBufferSize(w,h,dpr);
 camera.aspect=handCam.aspect=w/h;
 camera.updateProjectionMatrix();handCam.updateProjectionMatrix();
 if(changed&&hadSize)window.dispatchEvent(new CustomEvent('qc-game-viewport-changed',{detail:{width:w,height:h}}));
 if(stale)qcGameViewFollowUntil=Math.max(qcGameViewFollowUntil,now+240);
 return true;
}
function qcTickGameViewport(now){
 if(now<qcGameViewNext)return;
 qcSyncGameViewport(now);
 qcGameViewNext=now+(now<qcGameViewFollowUntil?34:125);
}
function qcQueueGameViewport(){
 qcGameViewFollowUntil=performance.now()+550;
 qcGameViewNext=0;
 if(!qcGameViewRequest)qcGameViewRequest=requestAnimationFrame(t=>{qcGameViewRequest=0;qcTickGameViewport(t)});
}
qcSyncGameViewport();
if(typeof ResizeObserver==='function')new ResizeObserver(qcQueueGameViewport).observe(canvas);
for(const event of ['resize','orientationchange','pageshow','focus'])window.addEventListener(event,qcQueueGameViewport,{passive:true});
window.visualViewport?.addEventListener('resize',qcQueueGameViewport,{passive:true});
screen.orientation?.addEventListener?.('change',qcQueueGameViewport,{passive:true});
canvas.addEventListener('webglcontextrestored',qcQueueGameViewport);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)qcQueueGameViewport()});
for(const event of ['viewportChanged','fullscreenChanged','safeAreaChanged','contentSafeAreaChanged','activated'])safe(()=>tg?.onEvent(event,qcQueueGameViewport));
setInterval(()=>{if(playing&&!(typeof qc15Room!=='undefined'&&qc15Room))save()},3000);
addEventListener('beforeunload',save);safe(()=>tg.onEvent('deactivated',save));
addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){qc14SuspendMouse();save();pause()}
 else qc14ResumeMouse();
});

function qcClearPackModelUV(){
 const seen=new Set(),visit=node=>{
  const geo=node.geometry,bindings=geo?.userData.qcPackUV,uv=geo?.attributes?.uv;
  if(!bindings||!uv||seen.has(geo))return;seen.add(geo);
  for(const [base,norm,vanilla,points] of bindings.rows){
   const tile=qcPackOverrideFace(bindings.id,norm)??vanilla,corners=points.split(" ");
   for(let i=0;i<corners.length;i++)uv.setXY(base+i,qcAtlasTileU(tile,.012+Number(corners[i][3])*.976),qcAtlasTileV(tile,.012+Number(corners[i][4])*.976));
  }
  uv.needsUpdate=true;
 };
 for(const cache of [qcHeldModels,qcOffModels,qcDropModels])for(const model of cache.values())model.traverse(visit);
 for(const row of drops)row.m.traverse(visit);
 const pumpkin=qcFruitFacings.get(QC_CARVED_PUMPKIN),front=qcStairDirs[pumpkin.dir],base=T[QC_CARVED_PUMPKIN];
 const norms=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 for(const [i,mat] of qcPumpkinHelmet.material.entries()){
  const n=norms[i],ordinary=n[1]?base[n[1]>0?0:2]:front[0]===n[0]&&front[1]===n[2]?pumpkin.face:base[1];
  const tile=qcPackOverrideFace(QC_CARVED_PUMPKIN,n)??ordinary,c=mat.map.image,ctx=c.getContext("2d");
  ctx.clearRect(0,0,16,16);ctx.drawImage(atlas,qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16,0,0,16,16);mat.map.needsUpdate=true;
 }
}
