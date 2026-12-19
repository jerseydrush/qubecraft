'use strict';
const QC_ARMOR_STAND=13479,QC_STAND_CAP=48;
const qcArmorStands=new Map();
let qcStandSerial=0;
const QC_STAND_BODY=[
 [.66,.10,.49,0,.05,0,0x899099],[.68,.034,.50,0,.112,0,0xa4aeb5],
 [.105,.54,.107,-.125,.395,0,0x9c704a],[.105,.54,.107,.125,.395,0,0x9c704a],
 [.37,.102,.119,0,.682,0,0xb38758],
 [.096,.54,.101,-.13,.995,0,0xaf8054],[.096,.54,.101,.13,.995,0,0xaf8054],
 [.48,.109,.108,0,1.248,0,0xc3905e],
 [.091,.52,.091,-.343,1.02,0,0xa37248,.14],[.091,.52,.091,.343,1.02,0,0xa37248,-.14],
 [.104,.42,.102,0,1.415,0,0xaa7950],[.184,.112,.128,0,1.666,0,0xcd9a65]
];
function qcStandMesh(){
 const group=new THREE.Group();
 for(const [w,h,d,x,y,z,color,roll=0] of QC_STAND_BODY){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color}));
  mesh.position.set(x,y,z);mesh.rotation.z=roll;group.add(mesh);
 }
 group.userData.kind='armor-stand';return group;
}
function qcStandPaint(c){
 const p=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 p(4,27,24,3,'#505761');p(5,26,22,2,'#a6aeb5');
 p(10,17,3,10,'#936440');p(19,17,3,10,'#936440');p(9,16,14,3,'#b28055');
 p(11,8,3,9,'#ab754d');p(18,8,3,9,'#ab754d');p(7,8,18,3,'#d29a64');
 p(6,9,3,10,'#9e6b44');p(23,9,3,10,'#9e6b44');
 p(14,3,4,6,'#946643');p(12,2,8,3,'#dbac7b');
}
function qcStandMaterial(node,light,glint,emission=qcGearNoEmission){
 node.traverse(o=>{if(!o.isMesh)return;
  const prepare=mat=>{
   const result=mat.clone();delete result.userData.qcGearGlint;
   qcInstallGearGlint(result,glint,light,emission);return result;
  };
  o.material=Array.isArray(o.material)?o.material.map(prepare):prepare(o.material);
  if(!o.userData.qcStandOwnGeometry)o.geometry=o.geometry.clone();
 });
 return node;
}
function qcStandItemMesh(id,wear,light,glint,info=null){
 const dye=info?info[2]:qcArmorDye(id,wear),banner=info?info[3]:qcShieldBanner(id,wear);
 return qcStandMaterial(qcMakeHeld(id,dye,banner),light,glint,{value:qcHeldEmissivePower(id)});
}
function qcStandGear(s,i,id,wear,info){
 const glint={value:info?Number(info[1]===true):Number(qcIsGlintItem(id,wear))};
 if(i>=4){
  const group=qcStandItemMesh(id,wear,s.light,glint,info),side=i===4?1:-1;
  group.position.set(side*.36,.785,-.11);
  group.rotation.y+=side*.22;group.rotation.z+=side*.11;
  return group;
 }
 if(i===0&&(id===QC_CARVED_PUMPKIN||qcTrophyHead(id))){
  const mesh=qcHeldVoxel(id,false,true);
  mesh.rotation.set(0,Math.PI,0);mesh.position.set(0,1.55,0);
  return qcStandMaterial(mesh,s.light,glint);
 }
 const armor=qc14WornArmor[i],g=new THREE.Group();
 const dye=info?.[2]?qcCauldronDyes.get(info[2])?.hex:null;
 const [base,trim]=dye==null?qc14ArmorPalette(id,wear):[dye,dye];
 const shade=[1,.86,1.09,.64,.78,1];
 for(const part of armor.parts){
  const isTrim=part.material===armor.trim;
  const orig=Array.isArray(part.material)?part.material:[part.material];
  const mat=orig.map((m,j)=>{
   const r=new THREE.MeshBasicMaterial({map:m.map,color:new THREE.Color(isTrim?trim:base).multiplyScalar(isTrim?.9:shade[j])});
   qcInstallGearGlint(r,glint,s.light);return r;
  });
  const mesh=new THREE.Mesh(part.geometry.clone(),Array.isArray(part.material)?mat:mat[0]);
  mesh.position.copy(part.userData.qcStandRest);g.add(mesh);
 }
 return g;
}
function qcStandCreate(p,yaw,key=++qcStandSerial){
 if(qcArmorStands.size>=QC_STAND_CAP||qcArmorStands.has(key))return null;
 const light={value:qcItemWorldLight(p[0],p[1]+1,p[2])},mesh=qcStandMesh(),gear=Array(6).fill(null);
 for(const o of mesh.children){o.userData.qcStandOwnGeometry=true;qcInstallGearGlint(o.material,qcStandNoGlint,light)}
 mesh.position.fromArray(p);mesh.rotation.y=yaw;scene.add(mesh);
 const stand={key,p:p.slice(),yaw,mesh,light,gear,slots:Array(6).fill(null),visuals:[],lightAt:0};
 qcArmorStands.set(key,stand);qcStandSerial=Math.max(qcStandSerial,key);return stand;
}
const qcStandNoGlint={value:0};
function qcStandDispose(g){
 g.traverse(o=>{o.geometry?.dispose();for(const m of [].concat(o.material||[]))m.dispose()});
 g.removeFromParent();
}
function qcStandRemove(s){
 if(!qcArmorStands.delete(s.key))return false;
 qcStandDispose(s.mesh);return true;
}
function qcStandClear(){
 for(const s of qcArmorStands.values())qcStandDispose(s.mesh);
 qcArmorStands.clear();qcStandSerial=0;
}
function qcStandSync(s,visuals=null){
 for(let i=0;i<6;i++){
  const q=s.slots[i],info=visuals?.[i],id=info?.[0]||q?.[0]||0,wear=q?.[1]||null;
  const stamp=id?JSON.stringify(info||[id,wear]):'';
  if((s.visuals[i]||'')===stamp)continue;
  if(s.gear[i])qcStandDispose(s.gear[i]);s.gear[i]=null;
  s.visuals[i]=stamp;
  if(id){const gear=qcStandGear(s,i,id,wear,info);s.gear[i]=gear;s.mesh.add(gear)}
 }
}
function qcStandRows(){return [...qcArmorStands.values()].map(s=>[s.key,s.p,s.yaw,s.slots])}
function qcStandVisualRows(){return [...qcArmorStands.values()].map(s=>[s.key,s.p,s.yaw,s.slots.map(q=>q&&[q[0],qcIsGlintItem(q[0],q[1]),qcArmorDye(q[0],q[1]),qcShieldBanner(q[0],q[1])])])}
function qcStandValidate(row){
 if(!Array.isArray(row)||row.length!==4)return false;
 const [key,p,yaw,slots]=row;
 return Number.isSafeInteger(key)&&key>0&&key<1e8&&Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&inside(...p.map(Math.floor))&&
  Number.isFinite(yaw)&&Array.isArray(slots);
}
function qcStandRestore(rows){
 qcStandClear();
 for(const row of Array.isArray(rows)?rows.slice(0,QC_STAND_CAP):[]){
  if(!qcStandValidate(row))continue;
  const [key,p,yaw,slots]=row,s=qcStandCreate(p,yaw,key);if(!s)continue;
  for(let i=0;i<6;i++){
   const q=slots[i];if(!Array.isArray(q)||!validItem(q[0])||i<4&&qcArmorSlot(q[0])!==i)continue;
   s.slots[i]=[q[0],qcGearClip(q[0],[q[1]],1)[0]||null,q[2]===true];
  }
  qcStandSync(s);
 }
}
function qcStandReplica(rows){
 if(!Array.isArray(rows))return;
 const seen=new Set();
 for(const row of rows.slice(0,QC_STAND_CAP)){
  if(!qcStandValidate(row)||seen.has(row[0]))continue;
  const [key,p,yaw,slots]=row,s=qcArmorStands.get(key)||qcStandCreate(p,yaw,key);if(!s)continue;
  seen.add(key);s.p=p;s.yaw=yaw;s.mesh.position.fromArray(p);s.mesh.rotation.y=yaw;
  const visuals=Array.from({length:6},(_,i)=>{
   const q=slots[i];return Array.isArray(q)&&validItem(q[0])&&(i>=4||qcArmorSlot(q[0])===i)?[q[0],q[1]===true,qcCauldronDyes.has(q[2])?q[2]:0,QC_BANNERS.has(q[3])?q[3]:0]:null;
  });
  qcStandSync(s,visuals);
 }
 for(const [key,s] of qcArmorStands)if(!seen.has(key))qcStandRemove(s);
}
function qcStandLighting(t){
 for(const s of qcArmorStands.values())if(t>=s.lightAt){
  s.lightAt=t+160+s.key%11*7;
  s.light.value=qcItemWorldLight(s.p[0],s.p[1]+1,s.p[2]);
 }
}
const qcStandRay=new THREE.Ray(),qcStandBounds=new THREE.Box3(),qcStandHit=new THREE.Vector3();
function qcStandAim(limit=Math.min(5,ray()?.dist??5)){
 if(!qcArmorStands.size)return null;
 const origin=qcEyeOrigin(),dir=qcEyeDirection();qcStandRay.set(origin,dir);
 let best=null;
 for(const s of qcArmorStands.values()){
  const [x,y,z]=s.p;qcStandBounds.min.set(x-.43,y,z-.43);qcStandBounds.max.set(x+.43,y+1.76,z+.43);
  if(!qcStandRay.intersectBox(qcStandBounds,qcStandHit))continue;
  const len=qcStandHit.distanceTo(origin);
  if(len<.07||len>=limit)continue;
  limit=len;
  // Use facing-space lateral offset rather than camera-left/right.
  const side=(qcStandHit.x-x)*Math.cos(s.yaw)-(qcStandHit.z-z)*Math.sin(s.yaw);
  const h=qcStandHit.y-y;
  best={s,len,side,slot:h>1.31?0:h>.75&&Math.abs(side)>.23?(side>0?4:5):h>.87?1:h>.36?2:3};
 }
 return best;
}
function qcStandInteract(put,id,done){
 const hit=qcStandAim();
 if(hit){
  const {s}=hit;
  if(!put){
   if(done)return true;
   mining=false;
   if(!qcStandRemove(s))return true;
   for(const q of s.slots)if(q&&!q[2])spawnDrop(s.p[0],s.p[1]+.55,s.p[2],q[0],0,1.05,0,.22,1,q[1]?[q[1]]:undefined);
   if(gameMode==='survival')spawnDrop(...s.p,QC_ARMOR_STAND,0,1,0,.24);
   dirty=true;sfx('brk');return true;
  }
  const slot=id?qcArmorSlot(id):-1,hand=hit.slot>=4?hit.slot:(hit.side<-.10?5:4);
  const at=id?(slot>=0&&!sneakDown()?slot:hand):hit.slot;
  const old=s.slots[at];
  if(!id&&!old)return true;
  if(id){
   if(!validItem(id)||qcCBItem(id)||id===QC_ARMOR_STAND)return true;
   const index=qcHeldStack(id);if(!qcStackList(id)[index])return true;
   const wear=gameMode==='creative'?qcGearClip(id,[qcInvWear[id]?.[qcStackOffset(id,index)]],1)[0]:qcTakeInvStack(id,index,1)[0];
   s.slots[at]=[id,wear||null,gameMode==='creative'];
  }else s.slots[at]=null;
  if(old&&!old[2]){
   const got=giveToHotbar(old[0],1,old[1]?[old[1]]:undefined,false);
   if(!got)spawnDrop(s.p[0],s.p[1]+.55,s.p[2],old[0],0,1,0,.22,1,old[1]?[old[1]]:undefined);
  }
  dirty=true;qcStandSync(s);renderBar();sfx('click');return true;
 }
 if(!put||id!==QC_ARMOR_STAND)return false;
 const h=ray(),p=h?.prev;if(!p||!inside(...p)||qcArmorStands.size>=QC_STAND_CAP)return true;
 const at=[p[0]+.5,p[1],p[2]+.5];
 if(!qcSolid(get(p[0],p[1]-1,p[2]))||!qcMobPushSpace(...at,.39,1.76)||
    Math.hypot(P.x-at[0],P.z-at[2])<.55&&Math.abs(P.y-at[1])<1.7||
    [...qcArmorStands.values()].some(s=>Math.hypot(s.p[0]-at[0],s.p[1]-at[1],s.p[2]-at[2])<.82))return true;
 if(qcStandCreate(at,Math.round((P.yaw+Math.PI)/(Math.PI/4))*Math.PI/4)){
  if(gameMode==='survival')qcTakeInvStack(id,qcHeldStack(id),1);
  dirty=true;renderBar();sfx('plc');
 }
 return true;
}
ITEM_EMOJI[QC_ARMOR_STAND]='';
qcNameItem(QC_ARMOR_STAND,['Armor Stand','Стойка для брони','Стійка для обладунків','Soporte para armaduras']);
