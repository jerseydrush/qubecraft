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
 const stand={key,p:p.slice(),yaw,mesh,light,gear,slots:Array(6).fill(null),visuals:[],lightAt:0,vy:0};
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
function qcStandBreak(s,dropStand){
 if(!qcStandRemove(s))return false;
 for(const q of s.slots)if(q&&!q[2])spawnDrop(s.p[0],s.p[1]+.55,s.p[2],q[0],0,1.05,0,.22,1,q[1]?[q[1]]:undefined);
 if(dropStand)spawnDrop(...s.p,QC_ARMOR_STAND,0,1,0,.24);
 dirty=true;return true;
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
const QC_STAND_RADIUS_X=.48,QC_STAND_RADIUS_Z=.29,QC_STAND_HEIGHT=1.76;
const qcStandBounds=new THREE.Box3(new THREE.Vector3(-QC_STAND_RADIUS_X,0,-QC_STAND_RADIUS_Z),new THREE.Vector3(QC_STAND_RADIUS_X,QC_STAND_HEIGHT,QC_STAND_RADIUS_Z));
const qcStandHandBoxes=[-.36,.36].map(x=>new THREE.Box3(new THREE.Vector3(x-.12,.60,-.29),new THREE.Vector3(x+.12,1.26,.29)));
const qcStandRay=new THREE.Ray(),qcStandHit=new THREE.Vector3(),qcStandHandHit=new THREE.Vector3();
function qcStandHitBounds(s,out){
 const [x,y,z]=s.p,c=Math.abs(Math.cos(s.yaw)),d=Math.abs(Math.sin(s.yaw)),rx=QC_STAND_RADIUS_X*c+QC_STAND_RADIUS_Z*d,rz=QC_STAND_RADIUS_Z*c+QC_STAND_RADIUS_X*d;
 out.min.set(x-rx,y,z-rz);out.max.set(x+rx,y+QC_STAND_HEIGHT,z+rz);return out;
}
function qcStandSweepFloor(x,z,from,to){
 let floor=-Infinity;const a=Math.floor(x),b=Math.floor(z),eps=.009;
 for(let layer=Math.floor(to)-2;layer<=Math.floor(from+eps);layer++){
  const id=get(a,layer,b),snow=isSnowLayer(id);
  if(snow){const top=layer+snowDepth(id)/8;if(top<=from+eps&&top>=to-eps)floor=Math.max(floor,top);continue}
  if(!qcSolid(id)||qcRSNonBlocking(id))continue;
  for(const part of boxes(a,layer,b,id)){
   const top=layer+part[4]/16;
   if(top<=from+eps&&top>=to-eps&&x+.17>a+part[0]/16&&x-.17<a+part[3]/16&&z+.17>b+part[2]/16&&z-.17<b+part[5]/16)
    floor=Math.max(floor,top);
  }
 }
 return floor;
}
function qcStandPhysics(dt){
 if(!Number.isFinite(dt)||dt<=0||!qcArmorStands.size)return;
 for(const s of qcArmorStands.values()){
  const [x,y,z]=s.p,cell=Math.floor(y+.008);
  // A bottom slab pushed through the stand's foot stays in place as a decorative base.
  if(Math.abs(y-cell)<.01&&SLAB_VARIANTS.get(get(Math.floor(x),cell,Math.floor(z)))?.top===false){s.vy=0;continue}
  s.vy=Math.max(-15,(s.vy||0)-22*dt);
  const min=Math.max(MIN_Y+.005,y+s.vy*dt),floor=qcStandSweepFloor(x,z,y,min);
  const next=Number.isFinite(floor)?floor:min;
  if(Number.isFinite(floor)||next<=MIN_Y+.005)s.vy=0;
  if(Math.abs(next-y)>.0001){s.p=[x,next,z];s.mesh.position.y=next;dirty=true}
 }
}
function qcStandAim(limit=Math.min(5,ray()?.dist??5)){
 if(!qcArmorStands.size)return null;
 const origin=qcEyeOrigin(),dir=qcEyeDirection();
 let best=null;
 for(const s of qcArmorStands.values()){
  const [x,y,z]=s.p,dx=origin.x-x,dz=origin.z-z,c=Math.cos(s.yaw),d=Math.sin(s.yaw);
  qcStandRay.origin.set(dx*c-dz*d,origin.y-y,dx*d+dz*c);
  qcStandRay.direction.set(dir.x*c-dir.z*d,dir.y,dir.x*d+dir.z*c);
  if(!qcStandRay.intersectBox(qcStandBounds,qcStandHit))continue;
  const len=qcStandHit.distanceTo(qcStandRay.origin);
  if(len<.07||len>=limit)continue;
  limit=len;
  const side=qcStandHit.x,h=qcStandHit.y;
  const hands=qcStandHandBoxes.findIndex(box=>{
   if(!qcStandRay.intersectBox(box,qcStandHandHit))return false;
   return qcStandHandHit.distanceTo(qcStandRay.origin)<len+.20;
  });
  best={s,len,side,slot:hands>=0?5-hands:h>1.31?0:h>.87?1:h>.36?2:3};
 }
 return best;
}

function qcStandCreativeSwap(s,slot,id,index,old){
 const returned=old[0],count=qcStackList(id)[index]||0;
 if(!count||!validItem(returned))return false;
 // Keep a surviving stack intact and prefer the exact returned item in its own slot.
 const stack=qcStackList(returned),single=count===1,room=qcInventoryUsed()<QC_INVENTORY_CAP;
 const merge=room||single?-1:stack.findIndex((n,i)=>n-(returned===id&&i===index?1:0)<qcStackLimit(returned));
 if(!single&&!room&&merge<0){
  showItemToast(qc13Text('No room to keep the rest of the stack.','Нет места, чтобы сохранить остаток стопки.',
   'Немає місця, щоб зберегти решту стосу.','No hay espacio para guardar el resto de la pila.'));
  return false;
 }
 const wear=qcTakeInvStack(id,index,1)[0];
 const counts=qcStackList(returned),returnIndex=merge<0?counts.length:merge;
 const total=P.inv[returned]||0,offset=merge<0?total:qcStackOffset(returned,merge);
 const value=qcGearClip(returned,old[1]!=null?[old[1]]:[],1)[0],plain=qcBookIs(returned)||returned===QC16_MAP?null:qcGearMax(returned);
 if(qcInvWear[returned]?.length||value!=null){
  const rows=qcInvWear[returned]||[];while(rows.length<offset)rows.push(plain);
  rows.splice(offset,0,value??plain);
  while(rows.length&&rows.at(-1)===plain)rows.pop();
  if(rows.length)qcInvWear[returned]=rows;else delete qcInvWear[returned];
 }
 const row=qcStackState.get(returned)||{n:0,counts:[]};
 if(merge<0)row.counts.push(1);else row.counts[merge]++;
 row.n=P.inv[returned]=total+1;qcStackState.set(returned,row);
 // The hotbar bindings are references, not extra items. If a full bag needed
 // to reuse a bound partial stack, move the surviving binding to its old slot.
 const from=qcBindingSlot(returned,returnIndex),previous=qcHotStackRefs[activeSlot]||null;
 if(from!==activeSlot){
  if(qcSameStack(qcOffHand,[returned,returnIndex]))qcOffHand=previous;
  if(from>=0){hotbar[from]=previous?.[0]||0;qcHotStackRefs[from]=previous}
 }
 hotbar[activeSlot]=returned;qcHotStackRefs[activeSlot]=[returned,returnIndex];
 s.slots[slot]=[id,wear??null,false];return true;
}

function qcStandInteract(put,id,done){
 const hit=qcStandAim();
 if(hit){
  const {s}=hit;
  if(!put){
   if(done)return true;
   mining=false;
   if(qcStandBreak(s,gameMode==='survival'))sfx('brk');
   return true;
  }
  const slot=id?qcArmorSlot(id):-1,hand=hit.slot>=4?hit.slot:(hit.side<-.10?5:4);
  const at=id?(hit.slot>=4?hit.slot:slot>=0&&!sneakDown()?slot:hand):hit.slot;
  const old=s.slots[at];
  if(!id&&!old)return true;
  if(id){
   if(!validItem(id))return true;
   const index=qcHeldStack(id);if(!qcStackList(id)[index])return true;
   if(gameMode==='creative'&&old){
    if(qcStandCreativeSwap(s,at,id,index,old)){dirty=true;qcStandSync(s);renderBar();sfx('click')}
    return true;
   }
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
 const h=ray(),target=h&&get(...h.c),snow=isSnowLayer(target),slab=SLAB_VARIANTS.get(target);
 const p=snow||slab?h?.c:h?.prev;
 if(!p||!inside(...p)||qcArmorStands.size>=QC_STAND_CAP)return true;
 const at=[p[0]+.5,p[1]+(snow?snowDepth(target)/8:slab?slab.top?1:.5:0),p[2]+.5];
 if(!Number.isFinite(qcStandSweepFloor(at[0],at[2],at[1],at[1]-.012))||!qcMobPushSpace(...at,.39,QC_STAND_HEIGHT)||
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
