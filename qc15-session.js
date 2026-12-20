/* The host game is the simulation authority. The relay never applies guest inventory/voxel state. */
'use strict';
const qc15ValidAccountMode=mode=>['survival','creative','adventure','spectator'].includes(mode);
const qc15AccountMode=(account,room=qc15Room)=>qc15ValidAccountMode(account?.mode)?account.mode:(room?.guestMode||'survival');
const QC16_NETWORK_ELIXIRS=[...QC_SELF_ELIXIRS,'qcPoison','qcGoldenTime','qcRegen'];
function qc15Personal(){
 return {p:[P.x,P.y,P.z,P.yaw,P.pitch],inv:P.inv,ar:P.armor||{},hp:P.hp,hg:P.hg,qcSat:qcFoodSat(P.qcSat,P.hg),sp:P.spawn,qcSiftSpawn:P.qcSiftSpawn,
  mode:qcCurrentMode(),hotbar,activeSlot,invWear:qcInvWear,armorWear:qcArmorWear,invStacks:qcStackSave(),hotStacks:qcHotStackRefs,
  qcOffHand,qcXp:qcMobXp,qcElixirs:qcElixirState(P,QC16_NETWORK_ELIXIRS)};
}
function qc15NewAccount(){
 const spawn=findDrySpawn();
 return {p:[...spawn,0,-.2],hp:20,hg:20,qcSat:0,sp:null,inv:{},ar:{},hotbar:Array(9).fill(0),activeSlot:0,invWear:{},armorWear:{},lastMove:0,lastAction:0};
}
function qc15EquipAccount(a,pose){
 P.inv=structuredClone(a.inv||{});P.armor=structuredClone(a.ar||{});P.spawn=a.sp||null;P.qcSiftSpawn=qc15ValidSiftSpawn(a.qcSiftSpawn)?a.qcSiftSpawn.slice():null;P.hp=a.hp??20;P.hg=a.hg??20;P.qcSat=qcFoodSat(a.qcSat,P.hg);
 if(pose)[P.x,P.y,P.z,P.yaw,P.pitch]=a.p;
 qcInvWear=Object.assign(Object.create(null),structuredClone(a.invWear||{}));
 qcArmorWear=Object.assign(Object.create(null),structuredClone(a.armorWear||{}));
 hotbar=(a.hotbar||Array(9).fill(0)).slice(0,9);activeSlot=Math.max(0,Math.min(8,a.activeSlot|0));
 qcLoadStacks(a);
 if(pose||Number.isFinite(a.qcXp))qcMobXp=Math.floor(clamp(a.qcXp,0,1e8,0));
 if(pose)qcLoadElixirState(P,a.qcElixirs,QC16_NETWORK_ELIXIRS);
}
let qc15HostPoseForPvP=null;
function qc15WithPlayer(a,operation){
 const mine={...P},refs=qcHotStackRefs,stacks=qcStackState,bar=hotbar,slot=activeSlot,
 invW=qcInvWear,arW=qcArmorWear,off=qcOffHand,eye=eyeOffset,height=bodyHeight,offUse=qcOffUse,
 swing=handSwing,shoot=qcBowDraw,held=qcHeldBlock,shield=qcShieldUse,sleep=qc15Sleeping,
 savedMode=gameMode,savedAdventure=qcAdventure,savedXp=qcMobXp,savedTrident=qcTridentDraw,savedDash=qcTridentDash,savedFishing=qcBobber,savedLine=qcBobLine.visible;
 qc15HostPoseForPvP={p:[P.x,P.y,P.z],hp:P.hp,bed:!!qc15Sleeping,mode:savedMode};qc15Acting=a;
 try{
  const memberMode=qc15AccountMode(a);qcAdventure=memberMode==='adventure';gameMode=qcAdventure?'survival':memberMode;qc15EquipAccount(a,true);bodyHeight=STAND_HEIGHT;eyeOffset=STAND_HEIGHT-.2;
  P.vx=P.vy=P.vz=0;qcBowDraw=null;qcTridentDraw=null;qcTridentDash=null;qcOffUse=false;qcShieldUse=null;qc15Sleeping=null;qcBobber=a.fishing||null;qcShieldUse=a.shield||null;
  return operation();
 } finally {
  Object.assign(a,structuredClone(qc15Personal()));a.fishing=qcBobber;Object.assign(P,mine);
  qcInvWear=invW;qcArmorWear=arW;hotbar=bar;activeSlot=slot;qcStackState=stacks;qcHotStackRefs=refs;qcOffHand=off;
  gameMode=savedMode;qcAdventure=savedAdventure;qcMobXp=savedXp;qcXPUI();qcTridentDraw=savedTrident;qcTridentDash=savedDash;qcBobber=savedFishing;qcBobLine.visible=savedLine;eyeOffset=eye;bodyHeight=height;qcOffUse=offUse;handSwing=swing;qcBowDraw=shoot;qcHeldBlock=held;qcShieldUse=shield;qc15Sleeping=sleep;
  qc15Acting=null;qc15HostPoseForPvP=null;
 }
}
function qc15SendInventory(id,a,syncEffects=false){
 const {p,inv,ar,hp,hg,qcSat,sp,qcSiftSpawn,hotbar,activeSlot,invWear,armorWear,invStacks,hotStacks,qcOffHand,qcXp,qcElixirs}=a;
 qc15Send({type:'inventory',to:id,data:{p,inv,ar,hp,hg,qcSat,sp,qcSiftSpawn,mode:qc15AccountMode(a),hotbar,activeSlot,invWear,armorWear,invStacks,hotStacks,qcOffHand,qcXp,qcElixirs,qcEffectsSync:syncEffects||undefined,deathCause:a.hp<=0?a.deathCause??null:null}});
}
function qc15Patch(x,y,z){
 const r=qc15Room;
 if(r?.host&&!qc15Applying&&worldLoaded&&!qcWorldLoading)r.patch.set(idx(x,y,z),[x,y,z]);
}
function qc15PatchRows(r){
 return [...r.patch].map(([k,[x,y,z]])=>[x,y,z,get(x,y,z),qcBlockAxes.get(k)||0,qc15BedDirs.get(k)??null,
  qcBedColors.get(k)??null,qc15DoubleSlabs.get(k)??null,wl.get(k)??null,
  ...(get(x,y,z)===QC_CAULDRON?[qcCauldronState.get(k)??null]:[])]);
}
function qc15ApplyPatch(rows){
 if(!Array.isArray(rows))return;
 qc15Applying=true;
 try{
  for(const [x,y,z,id,axis,bed,color,slab,water,cauldron] of rows){
   if(!inside(x,y,z))continue;const k=idx(x,y,z),previous=get(x,y,z);
   const changed=previous!==id,previousAxis=qcBlockAxes.get(k)||0;
   const geometry=changed||previousAxis!==axis||(qc15BedDirs.get(k)??null)!==bed||
    (qcBedColors.get(k)??null)!==color||(qc15DoubleSlabs.get(k)??null)!==slab||(wl.get(k)??null)!==water;
   if(changed){
    // Guests see nearby foliage break only when the authoritative block change arrives.
    if(worldLoaded&&!qcWorldLoading&&(id===0||qcFlowableWater(id))&&(PLANT.has(previous)||qcAquaticPlant(previous)||QC_CORAL.get(previous)?.form))qcPlantBreakParticles([x,y,z],previous);
    setBlock(x,y,z,id,true,axis);
   }
   if(axis)qcBlockAxes.set(k,axis);else qcBlockAxes.delete(k);
   if(bed!==null)qc15BedDirs.set(k,bed);else qc15BedDirs.delete(k);
   if(color!==null)qcBedColors.set(k,color);else qcBedColors.delete(k);
   if(slab!==null)qc15DoubleSlabs.set(k,slab);else qc15DoubleSlabs.delete(k);
   if(water!==null)wl.set(k,water);else wl.delete(k);
   let fluidChanged=false;
   if(id===QC_CAULDRON&&cauldron!==undefined){
    const state=cauldron&&Number.isInteger(cauldron.n)&&cauldron.n>=1&&cauldron.n<=3&&qcCauldronBottles.has(cauldron.id)?
     {n:cauldron.n,id:cauldron.id,d:cauldron.id===QC_WATER_FLASK&&qcCauldronDyes.has(cauldron.d)?cauldron.d:0}:null;
    const old=qcCauldronState.get(k);
    fluidChanged=(old?.n||0)!==(state?.n||0)||old?.id!==state?.id||(old?.d||0)!==(state?.d||0);
    if(fluidChanged)qcCauldronSet([x,y,z],state,true);
   }
   if(!geometry&&!fluidChanged)continue;
   if(!changed&&id===QC_DRAGON_TROPHY)qcDragonJawBegin(x,y,z,previousAxis,axis);
   if(!changed)qc15MarkMeshCell(x,z);
   const clearsShadow=changed&&cfg.smoothLighting&&(qcOccludesSky(previous)&&!qcOccludesSky(id)||isLeaf(previous)&&!isLeaf(id));
   qc15QueueConfirmedMesh(x,y,z,clearsShadow);
  }
 }finally{qc15Applying=false}
}
function qc15NoLocalDrop(){return qc15Guest()&&(!qc15ApplyingSnapshot||qc15Applying)}
function qc15DropFrame(){
 return drops.slice(0,1000).map(d=>[d.qc15NetId??=(++qc15DropSerial),d.id,d.x,d.y,d.z,d.count||1,d.wear,d.age]);
}
function qc15ApplyDrops(rows){
 if(!Array.isArray(rows))return;
 const live=new Map(rows.map(row=>[row[0],row]));
 for(let i=drops.length-1;i>=0;i--){
  const d=drops[i],row=live.get(d.qc15NetId);
  if(!row){disposeMesh(d.m,true);drops.splice(i,1);continue}
  live.delete(row[0]);const [,,x,y,z,n,wear,age]=row;
  d.x=x;d.y=y;d.z=z;d.count=n;d.age=age;d.wear=wear;d.m.position.set(x,y,z);
 }
 qc15ApplyingSnapshot=true;
 try{
  for(const [key,id,x,y,z,n,wear,age] of live.values()){
   const i=drops.length;spawnDrop(x,y-.3,z,id,0,0,0,0,n,wear,age);
   if(drops.length>i){drops[i].qc15NetId=key;drops[i].m.position.set(x,y,z)}
  }
 }finally{qc15ApplyingSnapshot=false}
}
const qc15VillageId=value=>typeof qcVillageValidId==='function'&&qcVillageValidId(value);
function qc15ActorFrame(r){
 return mobs.filter(m=>!m.dead&&m.hp>0).slice(0,120).map(m=>{
  if(!qc15MobIds.has(m))qc15MobIds.set(m,++r.counter);
  if(m.kind==='villager'||m.kind==='zombie-villager'){
   const undead=m.kind==='zombie-villager';
   return [qc15MobIds.get(m),undead?-1:0,m.x,m.y,m.z,m.yaw||0,null,m.qcBaby||0,false,null,
    {id:m.qcVillageId,role:m.qcProfession,stock:m.qcTradeStocks||[],cured:m.qcCured===true,
     ...(undead&&Number.isFinite(m.qcCureAt)?{cureAt:m.qcCureAt}:{}),...(!undead&&m.qcVillageSleeping?{sleeping:true}:{})}];
  }
  const row=[qc15MobIds.get(m),pickedEgg(m),m.x,m.y,m.z,m.yaw||0,m.coat??null,m.qcBaby||0,m.qcHasTrident===true,m.qcUndeadLoadout||null];
  if(qcMountable(m))row.push({...qcMountGearState(m),tame:m.tame===true,rider:m.qcMountRider==='local'?r.id:m.qcMountRider||null,hp:m.hp});
  else if(QC_TYPES[m.qcType]?.boss)row.push({hp:m.hp,name:qcCleanTag(m.qcName)});
  return row;
 }).filter(row=>EGGS.has(row[1])||(row[1]===0||row[1]===-1)&&qc15VillageId(row[10]?.id));
}
function qc15ApplyActors(rows){
 if(!Array.isArray(rows))return;
 const live=new Set();let villageChanged=false;
 for(const row of rows.slice(0,120)){
  if(!Array.isArray(row))continue;
  const [key,egg,x,y,z,yaw,coat,baby,armed,qcUndeadLoadout,village]=row;
  if(!Number.isSafeInteger(key)||![x,y,z,yaw].every(Number.isFinite)||live.has(key))continue;
  let m=qc15ActorModels.get(key);
  if(egg===0||egg===-1){
   const undead=egg===-1,add=undead?(typeof qcAddZombieVillager==='function'?qcAddZombieVillager:null):qcAddVillager;
   if(!add||!qc15VillageId(village?.id)||typeof qcVillageRole!=='function'||!qcVillageRole(village.role)||
    !Array.isArray(village.stock)||village.stock.length>16||typeof QCVillageTrade==='undefined')continue;
   const stock=QCVillageTrade.normalizeStocks(village.role,village.stock),cured=village.cured===true,
    cureAt=undead&&Number.isFinite(village.cureAt)?Math.max(0,village.cureAt):0;
   live.add(key);
   if(m&&(m.qc15Egg!==egg||m.qcVillageId!==village.id||m.qcProfession!==village.role)){
    qc15RemoveActor(m);qc15ActorModels.delete(key);m=null;
   }
   if(!m){
    // Conversions may replace the actor object (new network key), while the resident ID remains stable.
    for(const [otherKey,other] of qc15ActorModels)if(otherKey!==key&&other.qcVillageId===village.id){
     qc15RemoveActor(other);qc15ActorModels.delete(otherKey);
    }
    m=add({x,y,z,yaw,qcVillageId:village.id,qcProfession:village.role,qcTradeStocks:stock,qcCured:cured,qcCureAt:cureAt,qcBaby:Math.max(0,Math.min(QC_BABY_SECONDS,Number(baby)||0))});
    if(m){m.qc15Egg=egg;qc15ActorModels.set(key,m);villageChanged=true}
   }
   if(m){
    if(!Array.isArray(m.qcTradeStocks)||m.qcTradeStocks.length!==stock.length||stock.some((value,i)=>m.qcTradeStocks[i]!==value)){
     m.qcTradeStocks=stock;villageChanged=true;
    }
    if(m.qcCured!==cured){m.qcCured=cured;villageChanged=true}
    if(undead)m.qcCureAt=cureAt;
    Object.assign(m,{x,y,z,yaw,qcVillageSleeping:!undead&&village.sleeping===true,qcBaby:Math.max(0,Math.min(QC_BABY_SECONDS,Number(baby)||0))});
    qcSizeBreedingMob(m);qcVillageRenderPose(m,m.qcVillageSleeping);
   }
   continue;
  }
  live.add(key);
  if(m&&m.qc15Egg!==egg){qc15RemoveActor(m);qc15ActorModels.delete(key);m=null}
  if(!m&&EGGS.has(egg)){
   const before=mobs.length;
   const saved={coat,qcBaby:baby,qcHasTrident:armed,qcUndeadLoadout,qcSaddle:village?.qcSaddle,qcHorseArmor:village?.qcHorseArmor,tame:village?.tame};
   const type=EGGS.get(egg)[0];
   // Boss actors are snapshots, not spawn-egg placement; flying bosses can be outside voxel height.
   const added=type==='horse'||QC_TYPES[type]?.boss?qcAddMob(type,[x,y,z],{...saved,egg,hp:village?.hp, yaw}):spawnEggMob(egg,x,y,z,saved);
   if(added&&mobs.length>before){
    m=mobs.at(-1);m.qc15Egg=egg;qc15ActorModels.set(key,m);
   }
  }
  if(m){
   Object.assign(m,{x,y,z,yaw});m.mesh.position.set(x,y,z);
   // Keep mounted horses turning between snapshots instead of jumping to each server angle.
   if(m.kind!=='horse'||!m.qcMountRider||!village?.rider)m.mesh.rotation.y=yaw;
   if(qcMountable(m)){
    qcMountApplyGear(m,village);m.tame=village?.tame===true;m.qcMountRider=typeof village?.rider==='string'?village.rider:null;
   }
   const boss=QC_TYPES[m.qcType];
   if(boss?.boss&&village&&typeof village==='object'){
    if(Number.isFinite(village.hp))m.hp=Math.max(0,Math.min(boss.hp,village.hp));
    const name=qcCleanTag(village.name);if(name&&m.qcName!==name)qcSetMobName(m,name);
   }
  }
 }
 for(const [id,m] of qc15ActorModels)if(!live.has(id)){if(m.kind==='villager')villageChanged=true;qc15RemoveActor(m);qc15ActorModels.delete(id)}
 if(villageChanged&&typeof qcVillageTradeRefresh==='function')qcVillageTradeRefresh();
}
function qc15RemoveActor(m){
 const i=mobs.indexOf(m);if(i>=0)mobs.splice(i,1);if(m.mesh)disposeMesh(m.mesh);
}
function qc15RemoveAvatar(id){
 const a=qc15Avatars.get(id);if(!a)return;
 scene.remove(a.root);a.root.traverse(o=>{
  if(o.geometry&&!o.isSprite)o.geometry.dispose();
  for(const material of Array.isArray(o.material)?o.material:[o.material]){material?.map?.dispose();material?.dispose();}
 });qc15Avatars.delete(id);
}
function qc15ClearRemote(){
 for(const id of qc15Avatars.keys())qc15RemoveAvatar(id);
 for(const m of qc15ActorModels.values())qc15RemoveActor(m);
 qc15ActorModels.clear();qc15ApplyObjects(null);
}
function qc15Sprite(text){
 const c=document.createElement('canvas');c.width=256;c.height=40;
 const ctx=c.getContext('2d');ctx.font='bold 21px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const w=Math.min(250,ctx.measureText(text).width+18);ctx.fillStyle='#131b26db';ctx.fillRect((256-w)/2,3,w,34);
 ctx.fillStyle='white';ctx.fillText(text,128,20,242);
 const map=new THREE.CanvasTexture(c),sprite=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false}));
 sprite.position.y=2.15;sprite.scale.set(2.32,.37,1);return sprite;
}
function qc15Avatar(id,p){
 const member=qc15Roster.find(row=>row.id===id);if(!member)return;
 let a=qc15Avatars.get(id);
 if(a&&a.skin!==member.skin){qc15RemoveAvatar(id);a=null}
 if(a)return a;
 const root=new THREE.Group(),pose=new THREE.Group();root.add(pose);root.add(qc15Sprite(member.nick));scene.add(root);
 const skin=typeof qc15BuiltInSkin==='function'?qc15BuiltInSkin(member.skin):null;
 const units=.056;
 const parts=[];
 function add(w,h,d,x,y,z,uv,overlay,legacy=null){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w*units,h*units,d*units),
   Array.from({length:6},()=>new THREE.MeshBasicMaterial({color:skin?0xffffff:0x60a6be})));
  const joint=new THREE.Group();joint.position.set(x,y,z);joint.add(mesh);pose.add(joint);
  parts.push({pivot:joint,mesh,uv,overlay,legacy});return [joint,mesh];
 }
 const [head]=add(8,8,8,0,1.57,0,[0,0,8,8,8],[32,0]);
 add(8,12,4,0,1.015,0,[16,16,8,12,4],[16,32]);
 const limbs=[add(4,12,4,.335,1.35,0,[40,16,4,12,4],[40,32]),add(4,12,4,-.335,1.35,0,[32,48,4,12,4],[48,48],[40,16,4,12,4]),
              add(4,12,4,.112,.68,0,[0,16,4,12,4],[0,32]),add(4,12,4,-.112,.68,0,[16,48,4,12,4],[0,48],[0,16,4,12,4])];
 if(skin)qcApplyWorldAvatarSkin(skin,parts);
 for(const [,mesh] of limbs)mesh.position.y=-.336;
 a={root,pose,head,limbs,skin:member.skin,target:p.slice(),view:p.slice(),walking:0,bed:false};
 qc15Avatars.set(id,a);return a;
}
function qc15MoveAvatar(id,p,bed){
 if(!Array.isArray(p)||p.length!==5||!p.every(Number.isFinite))return;
 const a=qc15Avatar(id,p);if(a){a.target=p.slice();a.bed=bed===true}
}
function qc15DrawAvatars(dt){
 if(qc15Guest())for(const m of qc15ActorModels.values())if(m.kind==='horse'&&m.qcMountRider&&!m.dead)
  m.mesh.rotation.y=qcMountTurn(m.mesh.rotation.y,m.yaw,dt*9.5);
 for(const [id,a] of qc15Avatars){
  const [x,y,z,yaw,pitch]=a.target;
  const d=Math.hypot(a.root.position.x-x,a.root.position.z-z);
  const smoothing=d>8?1:1-Math.exp(-Math.max(dt,0)*17);
  a.root.position.lerp(new THREE.Vector3(x,y,z),smoothing);a.root.rotation.y=yaw;
  const mount=mobs.find(m=>m.qcMountRider===id&&!m.dead),boatSeat=qcBoatForNetId(id),boat=!mount&&boatSeat?.[0],riding=mount||boat;
  if(riding)a.root.rotation.y=mount?qcMountRiderYaw(mount):boat.yaw;
  if(boat)a.root.position.fromArray(qcBoatSeatPoint(boat,boatSeat[1]));
  a.pose.rotation.x=a.bed?Math.PI/2:0;a.pose.position.set(0,a.bed?.2:boat?-.58:0,a.bed?-.85:boat?.10:0);
  a.root.children[1].position.y=a.bed?.75:boat?1.55:2.15;a.head.rotation.x=a.bed?0:pitch;
  a.walking+=dt*9;
  for(const [i,[joint]] of a.limbs.entries())joint.rotation.x=a.bed?0:riding?
   (i>=2?mount?-.65:-1.45:boat?(boatSeat[1]===0?-.52+(boat.paddles[i]?.rotation.x??.15)*.57:-.24):-.44):
   Math.sin(a.walking)*(i===0||i===3?1:-1)*Math.min(.6,d*2.5);
  const light=qcEntityLight(x,y,z);a.pose.traverse(o=>{if(!o.isMesh)return;if(Array.isArray(o.material))for(const material of o.material)material.color.setScalar(light);else o.material.color.setScalar(light);});
 }
}
function qc15Snapshot(r,id){
 let a=r.accounts.get(id);
 if(!a){a=qc15NewAccount();r.accounts.set(id,a)}a.netId=id;
 const world=worldPayload();
 // World geometry and objects are shared, never send the host's inventory or saves from other dimensions.
 const {p,inv,ar,hp,hg,qcSat,sp,hotbar,activeSlot,invWear,armorWear,invStacks,hotStacks,qcOffHand,qcXp,qcElixirs}=a;
 const snapshot={...world,p,inv,ar,hp,hg,qcSat,sp,qcSiftSpawn:a.qcSiftSpawn||null,hotbar,activeSlot,invWear,armorWear,invStacks,hotStacks,qcOffHand,qcXp,qcElixirs,mode:qc15AccountMode(a,r),qc15Permission:qc15GuestPermission(r,id),hardcore:false,hardcoreDead:false,
  qcDeathCause:hp<=0?a.deathCause??null:null,qcPoison:[0,0],qcBurn:[0,0,false],dimensions:{},qc15Players:undefined,
  qcEnderChest:undefined,enderChest:undefined};
 qc15Send({type:'snapshot',to:id,data:snapshot},r);
}
function qc15GuestTrampleCandidate(r,a,q,mode){
 // Use only host-accepted poses; server teleports, seats and corrections
 // invalidate earlier fall traces. Creative guests need a grounded takeoff
 // before any qualifying descent.
 const continuous=a.qcTramplePose===a.p;
 const peak=continuous?a.qcTramplePeak:null;
 const fromGround=continuous&&(a.qcTrampleGrounded||a.qcTrampleFromGround);
 a.qcTramplePose=q;a.qcTramplePeak=null;a.qcTrampleGrounded=a.qcTrampleFromGround=false;
 if(!r.ready||r.lastData!==data||a.hp<=0||a.bed||!['survival','adventure','creative'].includes(mode))return null;
 const [x,y,z]=q,liquid=get(Math.floor(x),Math.floor(y+.08),Math.floor(z));
 if(isWater(liquid)||isLava(liquid)||qcPlayerClimbable(x,y,z,CROUCH_HEIGHT)||qcPlayerInCobweb(x,y,z,CROUCH_HEIGHT))return null;
 if(qcBoatDeckBetween(x,z,y+.025,y-.11))return null;
 const support=collides(x,y-.035,z,CROUCH_HEIGHT);
 if(!support){a.qcTramplePeak=Math.max(y,peak??y);a.qcTrampleFromGround=fromGround;return null}
 a.qcTrampleGrounded=true;
 return peak!==null&&peak-y>=QC_FARM_TRAMPLE_FALL&&a.p[1]>=y-.015&&(mode!=='creative'||fromGround)?
  qcTrampleFarmland(x,y,z,mode!=='creative'):null;
}
function qc15TrackMeleeJump(r,a,id,q,mode,seat,corrected,now){
 const [x,y,z]=q,factor=Math.max(1,qcTickRate/QC_TICK_DEFAULT),prev=a.qcMeleeMotion;
 a.qcMeleeMotion=null;
 // Creative clients may fly; their positions alone cannot distinguish descent from flight.
 if(!r.ready||r.lastData!==data||a.hp<=0||a.bed||seat||corrected||
    (mode!=='survival'&&mode!=='adventure')||qcMeleeCritMedium(x,y,z))return;
 const grounded=collides(x,y-.09,z,CROUCH_HEIGHT)||!!qcBoatDeckBetween(x,z,y+.025,y-.10);
 const m={x,y,z,at:now,grounded,start:null,peak:null,fallAt:null};
 a.qcMeleeMotion=m;
 if(grounded||!prev||now-prev.at>350||Math.hypot(x-prev.x,z-prev.z)>4)return;
 const dy=y-prev.y,seconds=Math.max(.016,(now-prev.at)/1000);
 if(Math.abs(dy)>(dy>0?16:18)*seconds*factor+.25)return;
 if(prev.grounded&&dy>.06&&dy<1.65){
  for(const cart of qcTransportCarts.values())if(cart.rider===id)return;
  m.start=now;m.peak=y;return;
 }
 if(prev.start===null||now-prev.start>1800||dy>.12&&prev.fallAt!==null)return;
 m.start=prev.start;m.peak=Math.max(prev.peak,y);
 m.fallAt=dy<-.025&&m.peak-y>.045?now:prev.fallAt;
}
function qc15GuestMeleeCritical(a){
 const r=qc15Room,m=a.qcMeleeMotion;
 if(!r?.ready||r.lastData!==data||!m||m.grounded||m.fallAt===null||performance.now()-m.fallAt>220||
    m.x!==P.x||m.y!==P.y||m.z!==P.z||a.bed||qcBoatForRider(a)||qcMountForPlayer(a)||
    gameMode!=='survival'||qcMeleeCritMedium(P.x,P.y,P.z)||collides(P.x,P.y-.09,P.z,CROUCH_HEIGHT)||qcBoatDeckBetween(P.x,P.z,P.y+.025,P.y-.10))return false;
 for(const cart of qcTransportCarts.values())if(cart.rider===a.netId)return false;
 return true;
}
function qc15PoseRequest(r,id,p){
 const a=r.accounts.get(id);if(!a||!Array.isArray(p)||p.length!==5||!p.every(Number.isFinite))return;
 const now=performance.now(),dt=Math.min(.55,Math.max(.05,(now-(a.lastMove||now-100))/1000));a.lastMove=now;
 const mode=qc15AccountMode(a,r),[x,y,z,yaw,pitch]=p,maxSpeed=(mode==='spectator'?38:mode==='creative'?22:12)*Math.max(1,qcTickRate/QC_TICK_DEFAULT);
 let q=[Math.max(.31,Math.min(N-.31,x)),Math.max(MIN_Y+.05,Math.min(H+64,y)),Math.max(.31,Math.min(N-.31,z)),yaw%6.28318531,Math.max(-1.55,Math.min(1.55,pitch))];
 const d=Math.hypot(q[0]-a.p[0],q[1]-a.p[1],q[2]-a.p[2]);
 const boat=qcBoatForRider(a),mount=qcMountForPlayer(a),seat=mount?{x:mount.x,y:mount.y+qcMountSeatHeight(mount),z:mount.z}:boat&&qcBoatPose(boat,a);
 let corrected=false;
 if(seat)q=[seat.x,seat.y,seat.z,...q.slice(3)];
 else if(a.bed)q=[...a.p.slice(0,3),...q.slice(3)];
 else if(d>maxSpeed*dt+.55||mode!=='spectator'&&collides(...q.slice(0,3),CROUCH_HEIGHT)){
  corrected=true;q=[...a.p.slice(0,3),...q.slice(3)];qc15Send({type:'move',to:id,data:q});
 }
 const top=seat||corrected||qcTickFrozen?null:qc15GuestTrampleCandidate(r,a,q,mode);
 if(seat||corrected||qcTickFrozen)a.qcTramplePose=null;
 if(top!==null&&q[1]<top){q[1]=top;qc15Send({type:'move',to:id,data:q},r);}
 if(!qcTickFrozen&&r.host&&r.ready&&r.dim===qcDimension()&&r.lastData===data){
  qcTransportGuestPush(a,q,mode);
  qcMobGuestBodyPush(a,q,mode);
 }
 if(qcTickFrozen)a.qcMeleeMotion=null;else qc15TrackMeleeJump(r,a,id,q,mode,seat,corrected,now);
 a.p=q;qc15MoveAvatar(id,a.bed?.pose||q,!!a.bed);
 qc15Send({type:'accepted-pose',id,p:a.bed?.pose||q,held:a.hotbar?.[a.activeSlot]||0},r);
}
function qc15Action(action,data={}){
 if(!qc15Guest())return false;
 const r=qc15Room;
 if(r.ready){
  if(action==='villager-cure')qc15Send({type:'action',seq:++r.seq,action:'select',data:{slot:activeSlot}},r);
  const intent=action==='village-trade'?{id:data.id,trade:data.trade}:action==='villager-cure'?{id:data.id}:{slot:activeSlot,sneak:sneakDown(),...data};
  qc15Send({type:'action',seq:++r.seq,action,data:intent},r);
 }
 return true;
}
function qc15GuardUse(source,holdThrow,holdFood){
 if(!qc15Guest())return false;
 if(qcStandAim()){
  if(qc15Room?.ready)qc15Send({type:'pose',p:[P.x,P.y,P.z,P.yaw,P.pitch],held:hotbar[activeSlot]},qc15Room);
  qc15Action('use');return true;
 }
 if(qcMountForPlayer()||qc15Room.ready&&qcMountable(aimMob(Math.min(3.5,ray()?.dist??3.5)))&&!qcFrameTarget()){
  qc15Send({type:'pose',p:[P.x,P.y,P.z,P.yaw,P.pitch],held:hotbar[activeSlot]},qc15Room);
  qc15Action('use');return true;
 }
 if(qcRidingBoat){qc15Action('use',{boatExit:true});return true}
 if(qc15Room.ready&&(qcHandItem(false)===QC_LEAD||qcHandItem(true)===QC_LEAD)){
  qc15Send({type:'pose',p:[P.x,P.y,P.z,P.yaw,P.pitch],held:hotbar[activeSlot]},qc15Room);
  qc15Action('use');return true;
 }
 if(qc15Room.ready&&qcAimBoat()&&!qcFrameTarget()){
  qc15Send({type:'pose',p:[P.x,P.y,P.z,P.yaw,P.pitch],held:hotbar[activeSlot]},qc15Room);
  qc15Action('use',{boatMount:true});return true;
 }
 const h=ray(),target=h&&get(...h.c);
 if(qc16Stations.has(target)&&!sneakDown()&&!qcFrameTarget()){qc16StationScreen(target);return true}
 if(qcHandItem(false)===QC16_MAP&&!qcFrameTarget()&&qc16StationInteract(target,QC16_MAP))return true;
 if(!sneakDown()&&!qcFrameTarget()&&(qcTransportAim()?.id===QC_CHEST_CART||qcChestAccess(target))){qc15Action('chest-open');return true}
 if(target===29&&!sneakDown()){openInv(true,true,h.c);return true}
 if(typeof qcLoomInteract==='function'&&qcLoomInteract(h))return true;
 if(h&&qc15IsFurnace(target)&&!sneakDown()){openInv(true,'furnace',h.c);return true}
 if(h&&target===QC15_LECTERN&&!sneakDown()){
  const book=qc15Lecterns.get(idx(...h.c));if(book){qcOpenBook(book.id,{...book,redstonePos:h.c});return true}
 }
 const off=qcHandItem(false)!==QC_SHIELD&&qcHandItem(true)===QC_SHIELD;
 if(!h&&(qcHandItem(false)===QC_SHIELD||off))qcShieldUse={source,off,slot:activeSlot,index:qcHandIndex(off,QC_SHIELD)};
 // Send the current fishing aim before the use packet; the periodic pose
 // can still point at the previous angle on a quick touch or click.
 if(qc15Room.ready&&(qcHandItem(false)===QC_ROD||qcHandItem(true)===QC_ROD))
  qc15Send({type:'pose',p:[P.x,P.y,P.z,P.yaw,P.pitch],held:hotbar[activeSlot]},qc15Room);
 const throwable=qcThrowHand(false)||qcThrowHand(true),food=qcFoodHand(false)||qcFoodHand(true);
 if((throwable||food)&&qc15Room.ready){
  qc15Send({type:'pose',p:[P.x,P.y,P.z,P.yaw,P.pitch],held:hotbar[activeSlot]},qc15Room);
  const token=food&&holdFood?.();qc15Action('use',{throwStart:!!throwable,...(token?{foodStart:token}:{})});
  if(throwable)holdThrow?.(throwable);
 }else qc15Action('use');
 return true;
}
function qc15CraftRecipe(i,fuel){
 const r=RECIPES[i];if(!r)return;
 const hit=ray(),target=hit&&get(...hit.c);
 if(r.loom){if(typeof QC_LOOM!=='undefined'&&target===QC_LOOM)return qcLoomRecipe(r);return;}
 if(r.furnace){
  if(!hit||!qc15IsFurnace(target)||!qc15KitchenRecipe(r,hit.c))return;
  const old=qc15FuelChoice;qc15FuelChoice=Number.isInteger(fuel)&&qc15FuelValues.has(fuel)?fuel:0;
  try{return qc15QueueSmelt(r,hit.c)}finally{qc15FuelChoice=old}
 }
 if(gameMode==='creative'){giveToHotbar(r.out,r.n);return}
 if(r.req.reduce((n,[,count])=>n+count,0)>4&&target!==29)return;
 const anyPlanks=new Set([...qc16Stations,QC_BARREL,QC_SHIELD,QC_BOOKSHELF,29,57,...QC_WOOD_ARMOR,220,221,QC_CHARCOAL,...Object.values(QC_TOOL_IDS).map(ids=>ids[0])]);
 const have={...P.inv},spent=[];
 for(const [id,n] of r.req){
  const options=qcNameTagNuggets(r,id)??qcCampfireRecipeOptions(r,id)??(((r.out===QC_COMPOSTER||r.out===QC15_LECTERN||r.out===QC_BARREL)&&id===175)?QC_COMPOST_SLABS:r.out===QC15_SMOKER&&id===8?qc15Logs:r.out===QC_STRING&&id===38?QC_BED_WOOL:id===4&&anyPlanks.has(r.out)?qcPlanks:[id]);
  let count=n;for(const j of options){const amount=Math.min(count,have[j]||0);if(amount){spent.push([j,amount]);have[j]-=amount;count-=amount}}
  if(count)return;
 }
 for(const [id,n] of spent){let left=n;while(left>0){const part=Math.min(left,qcStackList(id)[0]||0);if(!part)break;qcTakeInvStack(id,0,part);left-=part}}
 if(r.returns)giveToHotbar(...r.returns);giveToHotbar(r.out,r.n);
}
function qc15TrySleep(id,x,y,z){
 const r=qc15Room,a=r?.accounts.get(id),foot=[x,y,z];
 if(!r?.host||!r.ready||r.dim!==qcDimName||id!==r.id&&!a||(a?.hp??P.hp)<=0||a&&(a.bed||qc15AccountMode(a,r)==='spectator')||!qc15BedComplete(foot))return false;
 const pos=a?.p||[P.x,P.y,P.z],head=qc15BedPair(foot,48);
 if(!pos||Math.min(Math.hypot(pos[0]-x-.5,pos[1]-y-.5,pos[2]-z-.5),Math.hypot(pos[0]-head[0]-.5,pos[1]-y-.5,pos[2]-head[2]-.5))>6.3)return false;
 if(qc15BedExplodes())return qc15ExplodeBed(foot);
 const asleep=qc15CanSleep();
 if(a){
  a.sp=[x+.5,y+1,z+.5];
  a.qcSiftSpawn=qcDimName==='sift'?a.sp.slice():null;
  a.commandSpawn=null;dirty=true;
  qc15Send({type:'notice',to:id,data:{bedSpawn:a.sp,bedDay:!asleep}},r);
 }
 if(!asleep)return false;
 const sameBed=b=>b?.every((v,i)=>v===foot[i]);
 if([...r.accounts.values()].some(other=>other!==a&&sameBed(other.bed?.p))||a&&sameBed(qc15Sleeping?.foot))return false;
 if(typeof qcVillageReleaseBedForPlayer==='function')qcVillageReleaseBedForPlayer(foot);
 if(a){
  if(a.bed)return false;
  const q=[(head[0]+x+1)*.5,y+.58,(head[2]+z+1)*.5,Math.atan2(head[0]-x,head[2]-z),0];
  a.bed={p:foot,pose:q,voteAt:performance.now()+QC15_SLEEP_SECONDS*1000,voted:false};
  qc15MoveAvatar(id,q,true);qc15Send({type:'notice',to:id,data:{bed:q,bedFoot:foot}},r);
 }
 return true;
}
window.qc15NetworkSleep=({x,y,z})=>{
 if(!qc15Room)return false;
 if(qc15Guest())return qc15Action('sleep',{x,y,z});
 if(qc15Acting)return qc15TrySleep(qc15Acting.netId,x,y,z);
 return qc15TrySleep(qc15Room.id,x,y,z);
};
window.qc15NetworkWake=()=>{
 if(qc15Guest())qc15Action('wake');
 else if(qc15Room?.host)qc15Send({type:'sleep',id:qc15Room.id,value:false});
};
function qc15VoteReadySleep(r){
 const local=qc15Sleeping;
 if(local?.network&&!local.waking&&!local.voted&&local.elapsed>=QC15_SLEEP_SECONDS)
  local.voted=qc15Send({type:'sleep',id:r.id,value:true},r);
 for(const [id,a] of r.accounts){
  const bed=a.bed;if(!bed)continue;
  if(!qc15CanSleep()||!qc15BedComplete(bed.p)||qcDimName==='sift'&&performance.now()>=bed.voteAt){
   a.bed=null;
   if(bed.voted)qc15Send({type:'sleep',id,value:false},r);
   qc15Send({type:'notice',to:id,data:{bedWake:true}},r);
   continue;
  }
  if(qcDimName==='overworld'&&!bed.voted&&performance.now()>=bed.voteAt)bed.voted=qc15Send({type:'sleep',id,value:true},r);
 }
}
function qc15RemoteVillageTrade(r,id,account,intent){
 const respond=(result)=>qc15Send({type:'notice',to:id,data:{villageTrade:result}},r);
 if(!qc15VillageId(intent.id)||!Number.isSafeInteger(intent.trade)||intent.trade<0||intent.trade>=16||
  typeof qcVillageTradeExecute!=='function')return respond({ok:false,reason:'invalid'});
 if(account.hp<=0||account.bed||r.dim!==qcDimension()||r.lastData!==data||qc15AccountMode(account,r)==='spectator')return respond({ok:false,reason:'blocked'});
 const now=performance.now();
 if(now-(account.lastVillageTrade??-Infinity)<150)return respond({ok:false,reason:'busy'});
 account.lastVillageTrade=now;
 const villager=mobs.find(m=>m.kind==='villager'&&m.qcVillageId===intent.id&&!m.dead&&m.hp>0);
 if(!villager||villager.qcVillageSleeping||villager.qcBaby>0)return respond({ok:false,reason:'closed'});
 const [x,y,z]=account.p||[];
 if(![x,y,z].every(Number.isFinite)||Math.hypot(x-villager.x,y-villager.y,z-villager.z)>QC_VILLAGE_TRADE_RANGE)
  return respond({ok:false,reason:'range'});
 if(qcBoltBlockHit(new THREE.Vector3(x,y+STAND_HEIGHT-.2,z),new THREE.Vector3(villager.x,villager.y+1.35,villager.z)))
  return respond({ok:false,reason:'blocked'});
 const result=qc15WithPlayer(account,()=>qcVillageTradeExecute(villager,intent.trade));
 qc15SendInventory(id,account);
 if(result?.ok){dirty=true;qc15Send({type:'actors',data:qc15ActorFrame(r)},r)}
 respond(result?.ok?{ok:true}:{ok:false,reason:result?.reason||'invalid'});
}
function qc15RemoteVillagerCure(r,id,account,intent){
 if(!qc15VillageId(intent.id)||typeof qcTryCureZombieVillager!=='function'||account.hp<=0||account.bed||
  r.dim!==qcDimension()||r.lastData!==data||qc15AccountMode(account,r)==='spectator')return;
 const now=Date.now();if(now-(account.lastVillagerCure||0)<150)return;
 account.lastVillagerCure=now;
 const target=mobs.find(m=>m.kind==='zombie-villager'&&m.qcVillageId===intent.id&&!m.dead&&m.hp>0);
 const [x,y,z]=account.p||[];
 if(!target||![x,y,z].every(Number.isFinite)||Math.hypot(x-target.x,y-target.y,z-target.z)>4.5)return;
 if(qcBoltBlockHit(new THREE.Vector3(x,y+STAND_HEIGHT-.2,z),new THREE.Vector3(target.x,target.y+1.35,target.z)))return;
 const used=qc15WithPlayer(account,()=>{
  const off=qcHandItem(false)!==QC_GOLD_APPLE;
  if(qcHandItem(off)!==QC_GOLD_APPLE||gameMode!=='creative'&&!(P.inv[QC_GOLD_APPLE]>0))return false;
  if(!(target.qcCureAt>0)&&!qcEffectTime(target,'weakness'))return 'weakness';
  return qcWithOffHand(off,()=>qcTryCureZombieVillager(target,QC_GOLD_APPLE));
 });
 if(used===true){dirty=true;qc15SendInventory(id,account);qc15Send({type:'actors',data:qc15ActorFrame(r)},r)}
 else if(used==='weakness')qc15Send({type:'notice',to:id,data:{villagerCure:'weakness'}},r);
}
function qc15RemoteVillagerUse(r,id,account,intent){
 if(!qc15VillageId(intent.villager)||!['wake','feed'].includes(intent.villageVerb)||account.hp<=0||account.bed||
  r.dim!==qcDimension()||r.lastData!==data||qc15AccountMode(account,r)==='spectator')return false;
 const now=Date.now();
 if(now-(account.lastVillagerUse||0)<150)return false;
 account.lastVillagerUse=now;
 const target=mobs.find(m=>m.kind==='villager'&&m.qcVillageId===intent.villager&&!m.dead&&m.hp>0);
 const [x,y,z]=account.p||[];
 if(!target||![x,y,z].every(Number.isFinite)||Math.hypot(x-target.x,y-target.y,z-target.z)>4.5)return false;
 const scale=qcMobAgeScale(target),reach=target.qcVillageSleeping?.85*scale:0;
 const aim=new THREE.Vector3(target.x-Math.sin(target.yaw)*reach,target.y+(reach?.14:1.2)*scale,target.z-Math.cos(target.yaw)*reach);
 if(qcBoltBlockHit(new THREE.Vector3(x,y+STAND_HEIGHT-.2,z),aim))return false;
 const used=intent.villageVerb==='wake'?qcVillageWakeFromUse(target):qc15WithPlayer(account,()=>{
  const off=!qcVillageFood(qcHandItem(false)),item=qcHandItem(off);
  return qcVillageFood(item)&&qcWithOffHand(off,()=>qcVillageFeed(target,item));
 });
 if(used){
  if(intent.villageVerb==='feed')qc15SendInventory(id,account);
  qc15Send({type:'actors',data:qc15ActorFrame(r)},r);
 }
 return !!used;
}
function qc15GuestPermission(r,id){
 return {operator:r.operators?.has(id)===true,allowCheats:worldConfig.allowCheats!==false};
}
function qc15CanOperate(){
 const r=qc15Room;if(!r?.ready)return false;
 return r.host?worldConfig.allowCheats!==false:r.permission?.operator===true&&r.permission.allowCheats===true;
}
function qc15ResetOperatorMode(r,id,account){
 if(!account?.operatorMode)return;
 const old=qc15AccountMode(account,r);account.mode=r.guestMode||'survival';delete account.operatorMode;
 account.draw=null;account.shield=null;account.mine=null;
 if(old==='spectator'||collides(...account.p.slice(0,3),STAND_HEIGHT)){
  const safe=qcSpectatorExitPoint(...account.p.slice(0,3))||findDrySpawn();
  account.p=[...safe,...account.p.slice(3,5)];
 }
 qc15SendInventory(id,account);qc15Send({type:'move',to:id,data:account.p},r);
}
function qc15NotifyPermissions(){
 const r=qc15Room;if(!r?.host)return;
 if(worldConfig.allowCheats===false)for(const [id,account] of r.accounts)qc15ResetOperatorMode(r,id,account);
 for(const peer of qc15Roster)if(peer.id!==r.id)
  qc15Send({type:'notice',to:peer.id,data:{operatorPermission:qc15GuestPermission(r,peer.id)}},r);
}
function qc15SetOperator(nick,allow){
 const r=qc15Room;
 if(!r?.host||!r.ready)return 'host';
 if(allow&&worldConfig.allowCheats===false)return 'disabled';
 const matches=qc15Roster.filter(p=>p.ready&&p.nick.toLowerCase()===String(nick).toLowerCase());
 if(matches.length!==1)return 'offline';
 const [peer]=matches;
 if(peer.id===r.id)return 'host';
 const operators=r.operators??=new Set();
 if(allow)operators.add(peer.id);else {operators.delete(peer.id);qc15ResetOperatorMode(r,peer.id,r.accounts.get(peer.id))}
 qc15Send({type:'notice',to:peer.id,data:{operatorPermission:qc15GuestPermission(r,peer.id)}},r);
 return 'ok';
}
function qc15ApplyGuestPermission(r,permission){
 r.permission={operator:permission?.operator===true,allowCheats:permission?.allowCheats===true};
 if(r.ready&&worldLoaded)worldConfig.allowCheats=r.permission.allowCheats;
 window.dispatchEvent(new CustomEvent('qc15-permission-change',{detail:{...r.permission}}));
}
function qc15OperatorCommand(line){
 const r=qc15Room;if(!r||r.host)return false;
 const entry=typeof line==='string'?QCCommandSyntax.parse(line):line;
 if(!entry||entry.head.includes(':')||['op','unop'].includes(entry.head)||QCCommandSyntax.isPublic(entry)&&entry.head!=='say')return false;
 if(!r.ready)return true;
 if(!qc15CanOperate()){
  addChat(r.permission?.allowCheats===false?qc15Text('Cheats are disabled by the host.','Хост выключил читы.'):
   qc15Text('Only the host or an operator can run that command.','Эта команда доступна хосту и операторам.'));
  return true;
 }
 qc15Action('operator-command',{line:entry.raw});
 return true;
}
function qc15RemoteOperatorCommand(r,id,account,intent){
 const reply=(result)=>qc15Send({type:'notice',to:id,data:{operatorResult:result}},r);
 if(!r.host||!r.ready||qcWorldLoading||r.lastData!==data||r.dim!==qcDimension())return;
 if(worldConfig.allowCheats===false)return reply({reason:'disabled'});
 if(r.operators?.has(id)!==true)return reply({reason:'denied'});
 const entry=QCCommandSyntax.parse(intent.line);
 if(!entry||!QCCommandSyntax.accepts(entry,true)||entry.head.includes(':')||['op','unop','cheats'].includes(entry.head)||
  QCCommandSyntax.isPublic(entry)&&entry.head!=='say'||typeof qc15ExecuteOperatorCommand!=='function')return reply({reason:'denied'});
 const now=performance.now();if(now-(account.lastOperatorCommand??-Infinity)<200)return reply({reason:'busy'});
 account.lastOperatorCommand=now;
 const oldMode=qc15AccountMode(account,r);let result;
 try{result=qc15ExecuteOperatorCommand(entry,account)}catch(error){console.warn('Qubecraft operator command failed',error);return reply({reason:'failed'})}
 const mode=qc15AccountMode(account,r);
 if(entry.head==='gamemode'&&mode!==oldMode){
  account.operatorMode=mode!==r.guestMode;
  account.draw=null;account.shield=null;account.mine=null;
  if(mode==='spectator'&&account.fishing){disposeMesh(account.fishing.mesh);account.fishing=null}
 }
 qc15SendInventory(id,account);
 qc15Send({type:'move',to:id,data:account.p},r);
 const lines=(Array.isArray(result)?result:result?.lines);
 if(Array.isArray(lines)&&lines.length)reply({lines:lines.filter(s=>typeof s==='string').slice(0,8).map(s=>s.slice(0,512))});
}
function qc15FinishGuestFood(r,id,a,token,slot){
 const f=a.qcEating;
 if(!f||f.token!==token)return;
 a.qcEating=null;
 const elapsed=performance.now()-f.started;
 if(a.hp<=0||a.bed||f.world!==r.lastData||a.activeSlot!==f.hand.slot||slot!==f.hand.slot||
    elapsed<qcFoodDuration(f.hand.id)||elapsed>7000)return;
 const p=a.p.slice(0,3);
 const eaten=qc15WithPlayer(a,()=>{
  if(!qcSameThrowHand(f.hand,qcFoodHand(f.hand.off)))return false;
  return qcWithOffHand(f.hand.off,()=>qcConsumeFood(f.hand.id,false));
 });
 if(!eaten)return;
 if(p.some((v,i)=>v!==a.p[i]))qc15Send({type:'move',to:id,data:a.p},r);
 qc15SendInventory(id,a,true);
}
function qc15RemoteAction(r,{id,action,data}){
 const a=r.accounts.get(id);if(!a||!data||typeof data!=='object'||Array.isArray(data)||!qc15Roster.some(p=>p.id===id&&p.ready))return;
 a.netId=id;
 if(action==='operator-command'){qc15RemoteOperatorCommand(r,id,a,data);return}
 if(qc15AccountMode(a,r)==='spectator'){
  if(action==='use'&&data.spectatorStorage===true&&a.hp>0&&!a.bed){
   const now=performance.now();if(now-(a.lastAction||0)<100)return;a.lastAction=now;
   const snapshot=qc15WithPlayer(a,()=>qcStoragePeekSnapshot(qcStoragePeekTarget(ray()),a.ender??[]));
   if(snapshot)qc15Send({type:'notice',to:id,data:{chestPeek:snapshot,dimension:qcDimName}},r);
   return;
  }
  if(action==='use'&&data.redstoneSpectator===true&&a.hp>0&&!a.bed){const now=performance.now();if(now-(a.lastAction||0)>=100){a.lastAction=now;qc15WithPlayer(a,()=>qcRSSpectatorUse(ray()));}}
  return;
 }
 if(action==='village-trade'){qc15RemoteVillageTrade(r,id,a,data);return}
 if(action==='villager-cure'){qc15RemoteVillagerCure(r,id,a,data);return}
 if(action==='use'&&Object.hasOwn(data,'foodCancel')){if(a.qcEating?.token===data.foodCancel)a.qcEating=null;return;}
 if(action==='use'&&Object.hasOwn(data,'foodFinish')){qc15FinishGuestFood(r,id,a,data.foodFinish,data.slot);return;}
 if(action==='use'&&data.mountCancel===true){qcMountGuestControl(a,data);return}
 if(!Number.isInteger(data.slot)||data.slot<0||data.slot>8)return;
 if(a.qcEating&&(a.qcEating.hand.slot!==data.slot||['select','offhand','release','hit','drop','sleep','jump'].includes(action)||action.startsWith('chest-')))a.qcEating=null;
 a.activeSlot=data.slot;
 if(action==='use'&&Object.hasOwn(data,'villageVerb')){qc15RemoteVillagerUse(r,id,a,data);return}
 if(action==='wake'){a.bed=null;qc15Send({type:'sleep',id,value:false});return}
 if(action==='sleep'&&data.sneak!==true&&[data.x,data.y,data.z].every(Number.isInteger)){qc15TrySleep(id,data.x,data.y,data.z);return}
 if(action==='jump'&&a.hp<=0){
  const bed=qcDimName==='sift'?qcResolveBedSpawn(a.qcSiftSpawn):qcDimName==='overworld'&&!a.qcSiftSpawn?qcResolveBedSpawn(a.sp):null;
  if(qcDimName==='sift'&&!bed){a.qcSiftSpawn=null;a.sp=null;}
  const point=bed||(qcDimName==='overworld'&&[a.commandSpawn,qcCustomWorldSpawn].find(p=>qcCommandSafeStored(p)&&qcRespawnSafe(p)))||findDrySpawn();
  a.p=[...point,0,-.2];a.hp=a.hg=20;a.qcSat=0;a.deathCause=null;qc15Send({type:'move',to:id,data:a.p});qc15SendInventory(id,a);return
 }
 if(a.hp<=0||a.bed)return;
 const now=performance.now();
 if(action==='hit'||action==='use'){
  if(now-(a.lastAction||0)<35)return;a.lastAction=now;
 }
 let bedFoot=null;
 qc15WithPlayer(a,()=>{
  const h=ray(),target=h&&get(...h.c);
  if(action.startsWith('chest-'))qc15ChestAction(a,id,action,data);
  else if(action==='offhand'){
   if(data.bind===true){const item=Number(data.id)||0,index=Number(data.index)||0;if(!item||qcStackList(item)[index])qcSetOffHand(item,index)}
   else qcApplyOffHandSwap(data.slot);
  }else if(action==='select'){
   if(Number.isInteger(data.id)&&validItem(data.id)&&Number.isInteger(data.index)&&data.index>=0){
    if(!qcStackList(data.id)[data.index]&&gameMode==='creative'&&data.index===0)qcCreativeAcquire(data.id,1,true);
    if(data.pick===true){
     if(Number.isInteger(data.slot)&&data.slot>=0&&data.slot<hotbar.length&&qcSetHotStack(data.slot,data.id,data.index))activeSlot=data.slot;
    }else qcSetHotStack(data.slot,data.id,data.index);
   }
  }else if(action==='drop')dropHeldItem(data.all===true);
  else if(action==='hit'){
   if(target===220&&data.sneak===true){a.mine=null;if(data.done!==true)withGuestSneak(true,()=>act(false,false));}
   else if(gameMode==='creative')act(false,data.done===true);
   else if(data.done===true){
    const mine=a.mine,held=hotbar[activeSlot];
    if(h&&mine?.key===h.c.join('/')&&mine.id===target&&mine.held===held&&now-mine.at>=digTime(target,held)*1000-130){a.mine=null;act(false,true)}
   }else{a.mine=h?{key:h.c.join('/'),id:target,held:hotbar[activeSlot],at:now}:null;act(false,false)}
  }else if(action==='use'){
   if(data.throwRepeat===true){
    const hold=a.throwHold,hand=qcThrowHand(data.throwOff===true);
    if(qcSameThrowHand(hand,hold)&&data.throwId===hand.id&&data.throwIndex===hand.index&&
       performance.now()-hold.last<1700&&!a.draw&&!qcMountForPlayer(a)&&!qcBoatForRider(a)){
     hold.last=performance.now();qcWithOffHand(hand.off,()=>qcTryHeldThrow(hand.id));
     const next=qcThrowHand(hand.off);
     a.throwHold=next&&next.id===hand.id&&next.slot===hand.slot?{...next,last:hold.last}:null;
    }
    return;
   }
   a.throwHold=null;a.qcEating=null;
   if(data.mountExit===true||Object.hasOwn(data,'mountMotion')){qcMountGuestControl(a,data);return}
   if(qcMountForPlayer(a)){withGuestSneak(data.sneak,()=>qcMountInteract(qcHandItem(false)));return}
   if(data.boatExit===true||Object.hasOwn(data,'boatInput')){qcBoatGuestControl(a,data);return}
   if(qcBoatForRider(a)){qcUseBoat(true,qcHandItem(false));return}
   if(!qcFrameTarget()&&qcAimBoat()){
    const held=qcHandItem(false);
    if(qcLeadUse(held)||held===0&&qcHandItem(true)===QC_LEAD&&qcWithOffHand(true,()=>qcLeadUse(QC_LEAD)))return;
    qcUseBoat(true,held);return;
   }
   if(data.boatMount===true)return;
   if(qcStandAim()){withGuestSneak(data.sneak,()=>{const off=!qcHandItem(false)&&!!qcHandItem(true);qcWithOffHand(off,()=>act(true,false));});return}
   if((target===48||target===116)&&data.sneak!==true){bedFoot=target===48?h.c:qc15BedPair(h.c,target);return}
   if(target===220&&!qcFrameTarget()){act(true,false);return}
   // Menus that move shared stacks must never run against the host's UI state.
   if(qcChestAccess(target)||[QC_BREWER,QC_STONECUTTER,QC_ENCHANT_TABLE].includes(target))return;
   if(Object.hasOwn(data,'lecternPage')){
    const page=data.lecternPage,book=target===QC15_LECTERN&&qc15Lecterns.get(idx(...h.c));
    if(book&&Array.isArray(data.lecternPos)&&data.lecternPos.length===3&&qcRSSame(data.lecternPos,h.c)&&Number.isSafeInteger(page)&&page>=0&&page<(book.wear?.book?.pages?.length||1))qcRSLecternChanged(h.c,page);
    return;
   }
   if(target===QC15_LECTERN&&qc15Lecterns.has(idx(...h.c))&&!data.sneak)return;
   const primary=qcHandItem(false),secondary=qcHandItem(true);
   if([92,QC_TRIDENT].includes(primary)&&!qcFrameTarget()){a.draw={id:primary,off:false,at:now};return}
   if(!primary&&[92,QC_TRIDENT].includes(secondary)&&!qcFrameTarget()){a.draw={id:secondary,off:true,at:now};return}
   withGuestSneak(data.sneak,()=>{
    const main=qcProbeThrowable(()=>act(true,false)),result=main.result;
    const off=!result&&secondary&&!qcFrameTarget()?qcProbeThrowable(()=>qcWithOffHand(true,()=>act(true,false,true))):null;
    const usedOff=off?.result,thrown=main.hand||off?.hand,food=main.food||off?.food;
    if(food&&Number.isSafeInteger(data.foodStart)&&data.foodStart>0){
     a.draw=null;a.shield=null;
     a.qcEating={hand:food,token:data.foodStart,started:performance.now(),world:r.lastData};
     qc15Send({type:'notice',to:id,data:{foodStart:[data.foodStart,food]}},r);
    }
    if(data.throwStart===true&&thrown)a.throwHold={...thrown,last:performance.now()};
    if(!result&&!usedOff){
     if(secondary===92||secondary===QC_TRIDENT)a.draw={id:secondary,off:true,at:now};
     const off=primary!==QC_SHIELD&&secondary===QC_SHIELD;
     if(primary===QC_SHIELD||off)a.shield={source:'remote',off,slot:activeSlot,index:qcHandIndex(off,QC_SHIELD)};
    }
   });
  }else if(action==='release'){
   const draw=a.draw;a.draw=null;a.shield=null;
   if(draw?.id===92&&qcHandItem(draw.off)===92&&qcBowBegin('remote',draw.off)){
    qcBowDraw.started=draw.at;qcBowRelease('remote');
   }else if(draw?.id===QC_TRIDENT&&qcHandItem(draw.off)===QC_TRIDENT&&qcTridentBegin('remote',draw.off)){
    qcTridentDraw.start=draw.at;
    const before=qcTridentShots.length;qcTridentRelease('remote');
    if(qcTridentShots.length>before)qcTridentShots.at(-1).qc15Owner=id;
    if(qcTridentDash){
     const v=qcTridentDash.v.clone().multiplyScalar(qcTridentDash.time),steps=Math.max(1,Math.ceil(v.length()/.18));
     for(let i=0;i<steps;i++){move('x',v.x/steps,true);move('y',v.y/steps,true);move('z',v.z/steps,true)}
     qc15Send({type:'move',to:id,data:[P.x,P.y,P.z,P.yaw,P.pitch]});
    }
   }
  }else if(action==='craft'&&qc16Stations.has(target)&&target===data.station)qc16StationCommit(target,data);
  else if(action==='craft'&&Number.isInteger(data.recipe))qc15CraftRecipe(data.recipe,data.fuel);
  else if(action==='equip'&&Number.isInteger(data.id))qcEquipArmor(data.id);
 });
 if(bedFoot)qc15TrySleep(id,...bedFoot);
 qc15SendInventory(id,a);
}
function withGuestSneak(on,fn){
 const old=touchCrouch,code=cfg.hotkeys.crouch,down=keys[code];touchCrouch=on===true;keys[code]=on===true;
 try{return fn()}finally{touchCrouch=old;keys[code]=down}
}
function qc15PresenceReset(r){
 for(const timer of r.presence?.pending.values()||[])clearTimeout(timer);
 r.presence=null;
}
function qc15PresenceLine(nickname,joining){
 const name=typeof nickname==='string'?nickname.slice(0,24).replace(/[^\p{L}\p{N}_-]/gu,''):'';
 if(!name)return;
 const sentence=joining?qc13Text(name+' joined the game',name+' вошёл в игру',name+' приєднався до гри',name+' se uni\u00f3 a la partida'):
  qc13Text(name+' left the game',name+' вышел из игры',name+' вийшов з гри',name+' sali\u00f3 de la partida');
 addChat(sentence,'presence');
}
function qc15TrackPresence(r,rows){
 if(!r?.id)return;
 const current=new Map(rows.filter(row=>row&&typeof row.id==='string').map(row=>[row.id,row]));
 const state=r.presence||={members:new Map(),pending:new Map(),primed:false};
 if(!state.primed){
  state.members.clear();
  for(const row of current.values())if(row.id!==r.id&&row.ready===true)state.members.set(row.id,row.nick);
  if(current.get(r.id)?.ready===true)state.primed=true;
  return;
 }
 for(const [id,row] of current){
  if(id===r.id)continue;
  if(state.pending.has(id)){clearTimeout(state.pending.get(id));state.pending.delete(id)}
  if(row.ready!==true)continue;
  if(!state.members.has(id))qc15PresenceLine(row.nick,true);
  state.members.set(id,row.nick);
 }
 for(const [id,nick] of state.members){
  if(current.has(id)||state.pending.has(id))continue;
  const socket=r.ws;
  state.pending.set(id,setTimeout(()=>{
   if(qc15Room!==r||r.ws!==socket||r.presence!==state||!state.pending.has(id))return;
   state.pending.delete(id);state.members.delete(id);qc15PresenceLine(nick,false);
  },1800));
 }
}
function qc15RosterSet(rows){
 qc15TrackPresence(qc15Room,rows);
 qc15Roster=rows;qc15RenderTab();
 for(const id of qc15Avatars.keys())if(!rows.some(p=>p.id===id))qc15RemoveAvatar(id);
}
function qc15SaveRoom(r,payload){
 if(!r?.host||!r.persistent||!r.canSave||!r.ready||qcWorldLoading||!worldLoaded)return false;
 const data=payload||{...worldPayload(),qc15Players:qc15ArchivePlayers(r)};
 return qc15Send({type:'room-save',data},r);
}
function qc15FinishHostWelcome(r){
 if(r!==qc15Room)return;
 r.ready=true;qc15SetBanner();r.dim=qcDimension();r.lastData=data;
 if(r.persistent){r.canSave=true;qc15Send({type:'room-ready'},r);qc15SaveRoom(r);}
 if(r.openAfterWelcome){
  r.openAfterWelcome=false;qc15Net.classList.add('hide');show(!document.hidden);hasStarted=true;
  addChat(qc15Text('Room code: ','Код комнаты: ')+r.code);
 }
}
async function qc15RestoreHostRoom(r,raw){
 if(!r?.host||!r.persistent||!r.awaitingDisk)return;
 if(r.restoringDisk){r.pendingDisk={raw,ws:r.ws};return;}
 const generation=r.ws;
 r.awaitingDisk=false;r.restoringDisk=true;
 try{
  const world=validateWorld(raw);
  if(!await qcEnterWorld([false,world],world.dimension))throw new Error('Saved server world did not load');
  if(r!==qc15Room||generation!==r.ws||r.ws.readyState!==WebSocket.OPEN)return;
  r.accounts=new Map(Object.entries(world.qc15Players||{}));
  r.guestMode=gameMode==='creative'?'creative':'survival';
  r.restoringDisk=false;qc15FinishHostWelcome(r);save();
 }catch(err){
  console.error('Qubecraft could not restore server world',err);
  if(r===qc15Room&&generation===r.ws)await qc15Close(false,qc15Text('The saved server world could not be opened. Nothing was overwritten.','Не удалось загрузить сохранение сервера. Оно не перезаписано.'));
 }finally{
  if(r===qc15Room){
   r.restoringDisk=false;
   if(r.pendingDisk){const pending=r.pendingDisk;r.pendingDisk=null;if(pending.ws===r.ws)void qc15RestoreHostRoom(r,pending.raw);}
  }
 }
}
async function qc15Receive(r,m){
 if(m.type==='probe'&&Number.isSafeInteger(m.at)){qc15Send({type:'probe-reply',at:m.at},r);return;}
 const d=m.data;
 if(m.type==='error'){
  if(r.resumeFresh&&(m.code==='resume'||m.code==='room')){
   safe(()=>sessionStorage.removeItem(qc15SessionKey(r)));r.token=null;r.resumeFresh=false;if(r.host)r.code='';qc15Dial(r);return;
  }
  const detail=m.code==='generator'?qc15Text('This world requires the latest Qubecraft client.','Для этого мира нужна обновлённая версия Qubecraft.'):m.code==='addons'?qc13Text('Incompatible addons. ','Несовместимые моды. ')+(m.message||''):
   m.code==='version'?qc15Text('Version mismatch. Client: 1.5. Server: ','Версии не совпадают. Клиент: 1.5. Сервер: ')+(m.version||'?'):
   m.code==='auth'?qc15Text('Enter the correct server key.','Укажи правильный ключ сервера.'):
   m.code==='nick'?qc15Text('That nickname is already used.','Этот ник уже занят.'):
   m.code==='room'?qc15Text('Room not found.','Комната не найдена.'):m.message||qc15NetError();
  await qc15Close(false,detail);return;
 }
 if(m.type==='welcome'){
  let required;try{required=QCAddonSchema.wire(m.requiredAddons)}catch{await qc15Close(false,'Invalid server addon list');return;}
  if(r.host&&qcAddonWorldWire().join()!==required.join()||required.some(k=>!qcAddonInstalled.has(k))){
   await qc15Close(true,qc13Text('The server does not support this world’s required addon list.','Сервер не поддерживает список обязательных модов этого мира.'));return;
  }
  const reconnected=!!r.token&&!r.resumeFresh;
  qc15PresenceReset(r);
  if(r.host&&(r.operatorRoomId!==m.id||r.operatorRoomCode!==m.code)){r.operators=new Set();r.operatorRoomId=m.id;r.operatorRoomCode=m.code}
  if(!r.host)r.permission=null;
  const liveState=reconnected&&r.canSave&&!r.restoringDisk&&m.serverRestarted===false;
  Object.assign(r,{token:m.token,id:m.id,code:m.code,seq:m.seq,attempt:0,until:0,ready:false,resumeFresh:false,persistent:m.persistent===true,canSave:false,awaitingDisk:r.host&&m.persistent===true&&m.restoring===true&&!liveState,openAfterWelcome:!reconnected});
  qc15ResumeStore(r);qc15RememberServer(r);
  qc15Status.textContent=m.code;qc15Code.value=m.code;qc15UpdateQuickHint();qc15Copy.hidden=qc15Leave.hidden=false;qc15TabButton.classList.toggle('hide',!touch);
  if(r.host){
   if(r.awaitingDisk){
    qc15Status.textContent=qc15Text('Restoring server world…','Восстановление мира с сервера…');
    qc15SetBanner(qc15Status.textContent);
   }else qc15FinishHostWelcome(r);
  }
  return;
 }
 if(m.type==='room-state'){await qc15RestoreHostRoom(r,d);return}
 if(m.type==='closed'){await qc15Close(false,qc15Text('Room closed','Комната закрыта'));return}
 if(m.type==='roster'){qc15RosterSet(Array.isArray(m.players)?m.players:[]);return}
 if(m.type==='chat'){addChat(m.style==='me'?'* '+m.nick+' '+m.body:m.style==='say'?'[World] '+m.body:'<'+m.nick+'> '+m.body);return}
 if(m.type==='morning'){
  for(const a of r.accounts.values())a.bed=null;
  qc15FinishSleep();return;
 }
 if(m.type==='host-paused'){r.ready=false;qc15SetBanner(qc15Text('Host disconnected. Waiting to reconnect…','Хост отключился. Ждём переподключения…'));return}
 if(r.host){
  if(m.type==='join'){if(r.ready&&!qcWorldLoading)qc15Snapshot(r,m.id);else r.snapshotIds.add(m.id);return}
  if(m.type==='left'){const a=r.accounts.get(m.id);if(a){qcClearMount(qcMountForPlayer(a),a);a.bed=null;a.draw=null;a.mine=null;a.shield=null;a.chest=null;a.qcEating=null;if(a.fishing){disposeMesh(a.fishing.mesh);a.fishing=null}}qc15RemoveAvatar(m.id);return}
  if(m.type==='pose-request'){qc15PoseRequest(r,m.id,m.p);return}
  if(m.type==='action'){qc15RemoteAction(r,m);return}
 }else{
  if(m.type==='notice'&&d?.operatorPermission){qc15ApplyGuestPermission(r,d.operatorPermission);return}
  if(m.type==='snapshot'){
   if(qc15ApplyingSnapshot){r.pendingSnapshot=d;return}
   r.ready=false;qc15ApplyingSnapshot=true;r.patchQueue=[];
   r.permission=d?.qc15Permission??null;
   try{
    qc15ClearRemote();if(!await qcEnterWorld([false,d],d.dimension))throw new Error('Network world could not be loaded');
    if(qc15Room!==r)return;
    for(const m of mobs.slice())qc15RemoveActor(m);
    for(const row of r.patchQueue)qc15ApplyPatch(row);
    qc15Net.classList.add('hide');r.ready=true;if(r.permission)qc15ApplyGuestPermission(r,r.permission);qc15Send({type:'ready'},r);qc15SetBanner();hasStarted=true;
    for(const id of ['worlds','world-create'])$(id).classList.add('hide');
    // Defer entering the game, rather than opening the main menu in a hidden tab.
    qcWorldShowWhenVisible();return;
   }finally{
    qc15ApplyingSnapshot=false;
    if(r.pendingSnapshot&&qc15Room===r){const pending=r.pendingSnapshot;r.pendingSnapshot=null;void qc15Receive(r,{type:'snapshot',data:pending})}
   }
  }
  if(m.type==='patch'){
   if(qc15ApplyingSnapshot){r.patchQueue.push(d);return}if(r.ready)qc15ApplyPatch(d);return;
  }
  if(!r.ready)return;
  if(m.type==='inventory'){const before=JSON.stringify(qc15Personal()),wasAlive=P.hp>0;qc15EquipAccount(d,false);if(d?.qcEffectsSync===true)qcLoadElixirState(P,d.qcElixirs,QC16_NETWORK_ELIXIRS);if(qc15ValidAccountMode(d?.mode)&&d.mode!==qcCurrentMode()){qcAdventure=d.mode==='adventure';gameMode=qcAdventure?'survival':d.mode;P.fly=d.mode==='spectator';resetControls();}if(wasAlive&&P.hp<=0){qcDeathCause=qcCleanDeath(d?.deathCause);qc15Sleeping=null;show(true)}else if(!wasAlive&&P.hp>0){qcDeathCause=null;$('dead').classList.add('hide');show(true)}if(JSON.stringify(qc15Personal())!==before){renderBar();updateStatsUI();qcXPUI();if(qcInventoryOpen())openInv(!$('craft-grid').classList.contains('hide'));if(qcChestOpen)qcRenderChest();if(typeof qcVillageTradeRefresh==='function')qcVillageTradeRefresh()}return}
  if(m.type==='move'&&Array.isArray(d)&&d.length===5){[P.x,P.y,P.z,P.yaw,P.pitch]=d;P.vx=P.vy=P.vz=0;return}
  if(m.type==='notice'){
   if(d?.operatorResult){
    const result=d.operatorResult;
    if(Array.isArray(result.lines)){for(const line of result.lines.slice(0,8))if(typeof line==='string')addChat(line.slice(0,512));}
    else if(result.reason==='disabled')addChat(qc15Text('Cheats are disabled by the host.','Хост выключил читы.'));
    else if(result.reason==='denied')addChat(qc15Text('Only the host or an operator can run that command.','Эта команда доступна хосту и операторам.'));
    else if(result.reason==='busy')addChat(qc15Text('Wait before sending another command.','Подождите перед следующей командой.'));
    else addChat(qc15Text('This command could not be completed.','Не удалось выполнить команду.'));
    return;
   }
   if(Array.isArray(d?.qc16CrystalEvent)){
    const [kind,x,y,z,dim]=d.qc16CrystalEvent,p=[x,y,z];
    if(dim!==qcDimName||!p.every(Number.isSafeInteger)||!inside(...p))return;
    const c=qcCrystalAt(p);
    if(kind==='place'){if(!c&&qcCrystals.length<128)qcMarker(p,true)}
    else if(kind==='remove'||kind==='burst'){
     if(c)qcBreakCrystal(c,false,false);
     if(kind==='burst')qcCrystalBurstFx(x+.5,y+.65,z+.5);
    }
    return;
   }
   if(Array.isArray(d?.qc16MeleeCrit)&&d.qc16MeleeCrit.length===4){
    const [x,y,z,dim]=d.qc16MeleeCrit;
    if(dim===qcDimName&&[x,y,z].every(Number.isFinite)&&x>=0&&x<N&&z>=0&&z<N&&y>=MIN_Y&&y<H+66)qcMeleeCritFx(x,y,z);
    return;
   }
   if(Array.isArray(d?.qc16TntBlast)){
    const [x,y,z,dim]=d.qc16TntBlast;if(dim===qcDimName&&[x,y,z].every(Number.isFinite))qcTntBlastSound(x,y,z);
    return;
   }
   if(Array.isArray(d?.xpBottle)&&d.xpBottle.length===4){
    const [x,y,z,dim]=d.xpBottle;
    if(dim===qcDimName&&[x,y,z].every(Number.isFinite)&&inside(Math.floor(x),Math.floor(y),Math.floor(z)))qcXpBottleFx(x,y,z);
    return;
   }
   if(Array.isArray(d?.panelSound)&&d.panelSound.length===6){
    const [x,y,z,iron,open,dim]=d.panelSound,pos=[x,y,z];
    if(dim===qcDimName&&pos.every(Number.isSafeInteger)&&inside(...pos)&&typeof iron==='boolean'&&typeof open==='boolean')
     qcRSPanelPlay(pos,iron,open);
    return;
   }
   if(Array.isArray(d?.qc16MusicBlock)&&d.qc16MusicBlock.length===6){
    const [kind,x,y,z,value,dim]=d.qc16MusicBlock,pos=[x,y,z];
    if(dim!==qcDimName||!pos.every(Number.isSafeInteger)||!inside(...pos))return;
    if(kind==='note'&&get(...pos)===220&&Number.isInteger(value)&&value>=0&&value<=24){
     if((P.x-x-.5)**2+(P.y-y)**2+(P.z-z-.5)**2<=20**2&&qcWorldAudioLive())qcNoteTone(value,pos);
    }else if(kind==='record'&&get(...pos)===221&&Number.isInteger(value)&&Object.hasOwn(QC_SONGS,value)){
     qcRecords.set(idx(...pos),{id:value,returnable:false});qcAudio.currentRecord=null;qcRecordNoteKey=null;
    }else if(kind==='stop'){const key=idx(...pos);qcRecords.delete(key);qcRecordStopped(key);}
    return;
   }
   if(Array.isArray(d?.villageBell)){qcVillageBellVisual(d.villageBell);return;}
   if(d?.villageTrade&&typeof qcVillageTradeFeedback==='function')qcVillageTradeFeedback(d.villageTrade);
   if(Array.isArray(d?.qc16Cloud)&&d.qc16Cloud.length===4){
    const [x,y,z,id]=d.qc16Cloud;
    if([x,y,z].every(Number.isFinite)&&inside(Math.floor(x),Math.floor(y),Math.floor(z)))qc16StartCloud(new THREE.Vector3(x,y,z),id,true);
   }
   if(QC16_LINGERING.has(d?.qc16Potion)||QC16_TIPPED.has(d?.qc16Potion)){
    if(qcPotionInfo(d.qc16Potion)?.key!=='healing')qcApplyPotion(d.qc16Potion);
   }
   if(d?.villagerCure==='weakness')addChat(qc13Text('Weaken the zombie villager first.','Сначала ослабьте зомби-жителя.','Спочатку ослабте зомбі-селянина.','Debilita primero al aldeano zombi.'));
   if(d?.chestPeek&&d.dimension===qcDimName&&playing)qcOpenStoragePeek(d.chestPeek);
   if(d&&Object.hasOwn(d,'chest'))qc15ViewChest(d.chest);
   if(Array.isArray(d?.foodStart)&&d.foodStart.length===2)qcFoodAccept(...d.foodStart);
   if(qc15ValidSiftSpawn(d?.bedSpawn)){P.spawn=d.bedSpawn;P.qcSiftSpawn=qcDimName==='sift'?d.bedSpawn.slice():null;}
   if(d?.bedDay===true)qc15BedDayMessage();
   if(d?.bedWake===true)qc15CancelSleep();
   if(d?.bed){
    const [x,y,z,yaw]=d.bed;
    qc15Sleeping={foot:Array.isArray(d.bedFoot)?d.bedFoot:null,x,y,z,yaw,elapsed:0,t:0,network:true,waking:false};
   }
   return;
  }
  if(m.type==='drops'){qc15ApplyDrops(d);return}
  if(m.type==='actors'){qc15ApplyActors(d);return}
  if(m.type==='objects'){qc15ApplyObjects(d);return}
  if(m.type==='clock'&&Array.isArray(d)){
   [worldTime,isNight,isRaining,isThunder,weatherTimer]=d;
   if(d.length>=7&&typeof d[6]==='boolean')qcTickRestore(d[5],d[6]);
   return;
  }
 }
 if(m.type==='pose'&&m.id!==r.id&&r.ready)qc15MoveAvatar(m.id,m.p,m.bed);
}
function qc15NetTick(dt,simDt=qcTickDuration(dt)){
 const r=qc15Room;if(!r||!worldLoaded||qcWorldLoading)return;
 qc15DrawAvatars(dt);
 const now=Date.now();
 qc15Autosave(now);
 if(!r.ready)return;
 if(now>=r.poseAt){
  r.poseAt=now+85;
  const s=qc15Sleeping;
  qc15Send({type:'pose',p:r.host&&s?[s.x,s.y,s.z,s.yaw,0]:[P.x,P.y,P.z,P.yaw,P.pitch],held:hotbar[activeSlot],bed:!!s},r);
 }
 if(!r.host)return;
 if(!qcTickFrozen){qc15VoteReadySleep(r);qc15FlushPvP(r)}
 r.tickPending=qcTickFrozen?0:Math.min(.85,(r.tickPending||0)+simDt);
 if(r.lastData!==data){
  r.tickPending=0;r.lastData=data;r.dim=qcDimension();r.patch.clear();
  qc15ClearRemote();
  for(const a of r.accounts.values()){a.p=[...findDrySpawn(),0,-.2];a.qcMeleeMotion=null;a.bed=null;a.chest=null;a.chestVersion=null;a.qcEating=null}
  for(const row of qc15Roster)if(row.id!==r.id)r.snapshotIds.add(row.id);
 }
 if(r.snapshotIds.size){
  for(const id of r.snapshotIds)if(qc15Roster.some(p=>p.id===id))qc15Snapshot(r,id);
  r.snapshotIds.clear();
 }
 if(now<r.dataAt)return;r.dataAt=now+170;const simulated=r.tickPending;r.tickPending=0;
 if(!qc15Roster.some(m=>m.id!==r.id)){r.patch.clear();return;}
 for(const member of qc15Roster){
  if(member.id===r.id||!member.ready)continue;
  const a=r.accounts.get(member.id);if(!a||a.hp<=0||a.bed)continue;
  if(qc15AccountMode(a,r)==='spectator')continue;
    a.netId=member.id;qc15ChestState(a,member.id);
  if(!simulated)continue;
  qcTickSubsteps(simulated,step=>{qc15TickGuest(member.id,a,step);return a.hp>0},18);
  if(a.hp<=0)continue;qc15GuestBolts(r,a);
  if(drops.some(d=>d.delay<=0&&Math.hypot(a.p[0]-d.x,a.p[1]+.6-d.y,a.p[2]-d.z)<QC_DROP_PICKUP_RADIUS)){
   qc15WithPlayer(a,()=>{for(let i=drops.length-1;i>=0;i--)qcCollectDrop(i)});
   qc15SendInventory(member.id,a);
  }
 }
 if(r.patch.size){qc15Send({type:'patch',data:qc15PatchRows(r)},r);r.patch.clear()}
 qc15Send({type:'drops',data:qc15DropFrame()},r);qc15Send({type:'actors',data:qc15ActorFrame(r)},r);qc15Send({type:'objects',data:qc15ObjectFrame(r)},r);
 if(now>=(r.clockAt||0)){r.clockAt=now+700;qc15Send({type:'clock',data:[worldTime,isNight,isRaining,isThunder,weatherTimer,qcTickRate,qcTickFrozen]},r)}
}
window.addEventListener('qc-offhand-request',e=>{if(qc15Action('offhand'))e.preventDefault()});
window.addEventListener('qc15-skin-change',e=>{if(qc15Room)qc15Send({type:'skin',skin:e.detail})});
function qc15NetworkCommand(raw){
 const r=qc15Room,cmd=String(raw).trim();if(!r||!cmd)return false;
 if(!cmd.startsWith('/')){qc15Send({type:'chat',body:cmd});return true}
 if(!r.host&& !QCCommandSyntax.isPublic(QCCommandSyntax.parse(cmd)||{head:'',tokens:[]})&&!/^\/[a-z][a-z0-9_-]*:/i.test(cmd)){addChat(qc15Text('Only the host can run this command.','Эта команда доступна только хосту.'));return true}
 return false;
}
function qc15NetworkSuggestions(raw){
 if(!qc15Room?.host||!/^\/(?:tp|teleport)\s/i.test(raw))return [];
 const tokens=raw.split(/\s+/),last=(tokens.at(-1)||'').toLowerCase();
 if(tokens.length>3||tokens[1]?.toLowerCase()==='mob')return [];
 return qc15Roster.filter(p=>p.nick.toLowerCase().startsWith(last)).map(p=>[...tokens.slice(0,-1),p.nick].join(' '));
}

function qc15KillNetworkPlayers(target,issuer){
 const r=qc15Room;if(!r?.host||!r.ready)return null;
 const account=issuer?r.accounts.get(issuer):null;
 if(issuer&&!account)return 0;
 const selected=qcPlayerTargetRows(target,account);
 if(!selected?.length)return target.startsWith('@')||qcLooksLikePlayerTarget(target)?0:null;
 const ids=selected.map(p=>p.id);
 let killed=0;
 // Process guests first so the host can still submit their death packets before its own screen changes.
 for(const id of ids){
  if(id===r.id)continue;
  const account=r.accounts.get(id);
  if(!account||account.hp<=0)continue;
  const ownDeath=qcDeathCause;
  try{
   qc15WithPlayer(account,()=>{
    if(qcKillCurrentPlayer())account.deathCause=qcDeathCause;
   });
  }finally{qcDeathCause=ownDeath;}
  if(account.hp>0)continue;
  if(account.bed){account.bed=null;qc15Send({type:'sleep',id,value:false},r)}
  account.draw=null;account.shield=null;account.mine=null;account.chest=null;
  if(account.fishing){disposeMesh(account.fishing.mesh);account.fishing=null}
  qc15SendInventory(id,account);killed++;
 }
 if(ids.includes(r.id))killed+=qcKillCurrentPlayer();
 return killed;
}
function qc15KillNetworkFishing(){
 const r=qc15Room;if(!r?.host)return 0;
 let count=0;
 for(const account of r.accounts.values())if(account.fishing){disposeMesh(account.fishing.mesh);account.fishing=null;count++}
 return count;
}
function qc15ArchivePlayers(r){
 return Object.fromEntries([...r.accounts].map(([id,a])=>{
  const {p,inv,ar,hp,hg,qcSat,sp,mode,hotbar,activeSlot,invWear,armorWear,invStacks,hotStacks,qcOffHand,qcXp,qcElixirs}=a;
  return [id,{p,inv,ar,hp,hg,qcSat,sp,qcSiftSpawn:a.qcSiftSpawn||null,mode:a.operatorMode?r.guestMode:mode,hotbar,activeSlot,invWear,armorWear,invStacks,hotStacks,qcOffHand,qcXp,qcElixirs,deathCause:a.deathCause,commandSpawn:a.commandSpawn,ender:a.ender}];
 }));
}
function qc15TridentOwner(q){
 const a=q.qc15Owner&&qc15Room?.accounts.get(q.qc15Owner);
 return a&&new THREE.Vector3(a.p[0],a.p[1]+1.55,a.p[2]);
}
function qc15TridentCredit(q){
 const id=q.qc15Owner,a=id&&qc15Room?.accounts.get(id);
 if(!a)return false;
 qc15WithPlayer(a,()=>giveToHotbar(QC_TRIDENT,1,q.wear));
 qc15SendInventory(id,a);return true;
}
function qc15TickGuest(id,a,dt){
 if(a.hp<=0)return;
 if(a.qcElixirs){
  const spectator=qc15AccountMode(a)==='spectator';
  for(const key of QC16_NETWORK_ELIXIRS)if(key!=='qcWitherTime'&&a.qcElixirs[key]>0&&(!spectator||key==='qcSwift'||key==='qcNightVision')){
   const left=a.qcElixirs[key]-dt;if(left>0)a.qcElixirs[key]=left;else delete a.qcElixirs[key];
  }
 }
 if(a.bed)return;
 const [x,y,z]=a.p,mx=Math.floor(x),my=Math.floor(y),mz=Math.floor(z);
 const support=collides(x,y-.115,z,CROUCH_HEIGHT)||!!qcBoatDeckBetween(x,z,y+.025,y-.115),liquid=qcAquaticFluid(get(mx,my,mz))||isLava(get(mx,my,mz));
 if(liquid||support){
  if(a.fallTop-y>3.5&&!liquid&&qc15AccountMode(a)!=='creative')a.hit=[Math.floor(a.fallTop-y-3),true,null,'fall',null];
  a.fallTop=y;
 }else a.fallTop=Math.max(y,a.fallTop??y);
 a.hazard=(a.hazard||0)+dt;
 if(a.hazard>=.7){
  a.hazard=0;
  if(isLava(get(mx,my,mz)))a.hit=[4,true,null,'lava',null];
  else if(qcBurialBlock(get(mx,Math.floor(y+1.46),mz)))a.hit=[1,true,null,'suffocation',null];
  else if(qc15Difficulty().spawn&&qc15AccountMode(a)!=='creative'){
   const near=mobs.find(m=>m.hostile&&!m.dead&&m.hp>0&&Math.hypot(x-m.x,y-m.y,z-m.z)<1.5&&Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z)>2.2);
   if(near){
    if(near.qcType!=='wither_skeleton')a.hit=[2,false,near,null,near];
    else if(qcSplashClear(new THREE.Vector3(near.x,near.y+1.4,near.z),new THREE.Vector3(x,y+.85,z)))a.hit=[QC_TYPES.wither_skeleton.hit,false,near,'wither',near];
   }
  }
 }
 a.food=(a.food||0)+dt;
 if(a.food>10){a.food=0;if(qc15AccountMode(a)!=='creative'){
  const hunger=qc15Difficulty().hunger;
  if(hunger>0)qcSpendFood(a,hunger);
  if(a.hg<=0&&hunger>0&&!a.hit)a.hit=[1,true,null,'starvation',null];
  qc15SendInventory(id,a);
 }}
 const aWither=a.qcElixirs?.qcWitherTime||0,rose=get(mx,Math.floor(y+.13),mz)===QC_WITHER_ROSE;
 let syncWither=false;
 if(a.fishing||a.hit||qc15AccountMode(a)!=='creative'&&(aWither>0||rose))qc15WithPlayer(a,()=>{
  const hp=P.hp;
  if(a.hit){const hit=a.hit;a.hit=null;const blocked=damagePlayer(...hit);
   if(hit[4]?.qcType==='wither_skeleton'&&!blocked&&P.hp>0){qcApplyEffect(P,'wither',1,7);syncWither=true;}
  }
  if(gameMode==='survival'&&(aWither>0||rose)){
   qcStepWither(P,dt);syncWither=syncWither||(P.qcWitherTime||0)>aWither||(P.qcWitherTime||0)===0&&aWither>0||P.hp!==hp;
  }
  if(qcBobber)qcStepFishing(dt);
 });
 if(a.hp<=0)a.shield=null;
 if(a.hit===null||syncWither){if(a.hit===null)delete a.hit;qc15SendInventory(id,a,syncWither)}
}
const qc15NetBolts=new Map(),qc15ObjectKeys=new WeakMap();
let qc15ObjectSerial=0;
function qc15ObjectFrame(r){
 const bolts=[];
 for(const [list,getMesh,getType] of [[shots,q=>q.m,q=>q.kind==='arrow'?93:q.kind==='snowball'?84:q.kind==='iceShard'?85:q.kind==='egg'?QC_TABLE_EGG:0],
  [qcPearls,q=>q.mesh,()=>300],[qcSplashShots,q=>q.mesh,q=>q.id],
  [qcTridentShots,q=>q.m,()=>QC_TRIDENT],[qcStuckBolts,q=>q.mesh,q=>q.id],
  [qcMobShots,q=>q.mesh,q=>q.qcUndead?(q.qcTrident?QC_TRIDENT:93):q.iceShard?85:q.fireball?QC_FIREBALL:0]]){
  for(const q of list.slice(0,128)){
   const mesh=getMesh(q),type=getType(q);if(!mesh||!type)continue;
   if(!qc15ObjectKeys.has(q))qc15ObjectKeys.set(q,++qc15ObjectSerial);
   bolts.push([qc15ObjectKeys.get(q),type,mesh.position.toArray(),mesh.quaternion.toArray(),q.enchanted===true]);
  }
 }
 const spikes=[];
 for(const q of falling){
  if(!qcIsPointedDripstone(q.id)&&!qcIceCrystal(q.id))continue;
  if(!qc15ObjectKeys.has(q))qc15ObjectKeys.set(q,++qc15ObjectSerial);
  spikes.push([qc15ObjectKeys.get(q),q.id,q.m.position.toArray()]);if(spikes.length>=128)break;
 }
 return {bolts,spikes,leads:qcLeadFrame(),boats:qcBoatNetFrame(r),carts:qcTransportFrame(),stands:qcStandVisualRows(),frames:[...qcFrames.values()].map(({k,face,item,wear,glow,copied,turn})=>[k,face,item,wear,!!glow,!!copied,turn||0]),
  lecterns:[...qc15Lecterns],furnaces:[...qc15Furnaces].map(([k,f])=>[k,{fuel:f.fuel,job:f.job?{...f.job,spent:[]}:null}])};
}
function qc15ApplyObjects(d){
 qcLeadReceive(d?.leads);
 if(d&&Object.hasOwn(d,'boats'))qcBoatApplyFrame(d.boats,qc15Room?.id);
 if(d&&Object.hasOwn(d,"carts"))qcTransportGuestFrame(d.carts);
 if(d&&Object.hasOwn(d,"stands"))qcStandReplica(d.stands);
 const seen=new Set();
 for(const [id,type,p,quat,enchanted] of d?.bolts||[]){
  if(!Number.isSafeInteger(id)||!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||!Array.isArray(quat)||quat.length!==4||!quat.every(Number.isFinite))continue;seen.add(id);
  let o=qc15NetBolts.get(id);
  if(!o){
   if(type===QC_XP_BOTTLE||QC_SPLASH_POTIONS.has(type)||QC16_LINGERING.has(type)){
    o=new THREE.Sprite(new THREE.SpriteMaterial({map:qcItemDropTexture(type),transparent:true,depthWrite:false,rotation:.4}));o.scale.set(.37,.37,1);
   }else{
    o=type===QC_TRIDENT?qcTridentModel():type===93?qcArrowModel():new THREE.Mesh(type===QC_TABLE_EGG?qcEggShotGeometry:type===QC_FIREBALL?qcShotGeo:pGeo,new THREE.MeshBasicMaterial({color:type===84?0xffffff:type===300?0x35b49d:type===QC_TABLE_EGG?0xffe8c5:type===QC_FIREBALL?0xff8b29:0x9bd4ff}));
    if(type===QC_TABLE_EGG)o.scale.set(.85,1.05,.85);if(type===QC_FIREBALL)o.scale.setScalar(1.55);
   }
   if(enchanted===true)qcUndeadAddGlint(o,{e:{active:1}});qc15NetBolts.set(id,o);scene.add(o);
  }
  o.position.fromArray(p);o.quaternion.fromArray(quat);
 }
 for(const row of Array.isArray(d?.spikes)?d.spikes.slice(0,128):[]){
  if(!Array.isArray(row)||row.length!==3)continue;
  const [id,type,p]=row;
  if(!Number.isSafeInteger(id)||(!qcIsPointedDripstone(type)&&!qcIceCrystal(type))||!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||seen.has(id))continue;
  seen.add(id);let o=qc15NetBolts.get(id);
  if(!o){o=qcFallingSpikeModel(type);qc15NetBolts.set(id,o);scene.add(o)}
  o.position.fromArray(p);
 }
 for(const [id,o] of qc15NetBolts)if(!seen.has(id)){disposeMesh(o,o.isSprite||o.geometry===pGeo||o.geometry===qcEggShotGeometry||o.geometry===qcShotGeo);qc15NetBolts.delete(id)}
 if(d?.frames){const key=JSON.stringify(d.frames);if(qc15Room.frameState!==key){qc15Room.frameState=key;qcFrameRestore({qcFrames:d.frames})}}
 if(d?.lecterns){const key=JSON.stringify(d.lecterns);if(qc15Room.lecternState!==key){qc15Room.lecternState=key;qc15Lecterns.clear();for(const [k,f] of d.lecterns)qc15Lecterns.set(k,f);buildAll()}}
 if(d?.furnaces){qc15Furnaces.clear();for(const [k,f] of d.furnaces)qc15Furnaces.set(k,f)}
}
function qc15GuestBolts(r,account){
 const [x,y,z]=account.p;
 const wanted=qcStuckBolts.some(q=>q.collect&&q.age>.20&&q.mesh.position.distanceToSquared(new THREE.Vector3(x,y+.7,z))<1.35**2);
 if(!wanted)return;
 qc15WithPlayer(account,()=>{
  for(let i=qcStuckBolts.length-1;i>=0;i--){
   const q=qcStuckBolts[i],at=q.mesh.position;
   if(!q.collect||q.age<=.20||Math.hypot(x-at.x,y+.7-at.y,z-at.z)>=1.35||qcBoltBlockHit(new THREE.Vector3(x,y+.7,z),at))continue;
   if(gameMode==='creative'||q.qcCreativeBolt||giveToHotbar(q.id,1,q.wear,false)){disposeMesh(q.mesh);qcStuckBolts.splice(i,1);dirty=true}
  }
 });
 qc15SendInventory(account.netId,account);
}

function qc15Autosave(now=Date.now()){
 const r=qc15Room;if(!r?.host||qcWorldLoading||now<r.saveAt)return;
 r.saveAt=now+45000;if(r.persistent)qc15SaveRoom(r);if(!save())qc15SetBanner(tr().saveFail);
}
setInterval(qc15Autosave,1000);

function qc15CheckChest(a,xyz=a.chest){
 if(xyz?.cartKey){
  const cart=qcTransportCarts.get(xyz.cartKey);
  if(cart?.id!==QC_CHEST_CART||a.hp<=0||Math.hypot(cart.pos[0]-a.p[0],cart.pos[1]-a.p[1],cart.pos[2]-a.p[2])>6.5)return null;
  return {id:QC_CHEST_CART,keys:[],cartKey:cart.key};
 }
 if(!Array.isArray(xyz)||xyz.length!==3||!xyz.every(Number.isInteger)||!inside(...xyz)||Math.hypot(...xyz.map((k,i)=>k+.5-a.p[i]))>6.5)return null;
 const id=get(...xyz);if(!qcChestAccess(id))return null;
 const k=idx(...xyz),keys=id===QC_ENDER_CHEST||qcChestSingle(id)?[k]:qcChestPair(k);
 return qcChestNeedsLid(id)&&keys.some(k=>!qcChestLidFree(k))?null:{id,keys};
}
function qc15ChestState(a,id){
 if(!a.chest)return;
 const open=qc15CheckChest(a);
 if(!open){a.chest=null;qc15Send({type:'notice',to:id,data:{chest:null}});return}
 const slots=open.id===QC_CHEST_CART?[qcTransportCarts.get(open.cartKey).slots]:open.id===QC_ENDER_CHEST?[a.ender||qcBlankChest()]:open.keys.map(qcChestAt);
 const state={pos:a.chest,id:open.id,keys:open.keys,slots},json=JSON.stringify(state);
 if(json!==a.chestVersion&&qc15Send({type:'notice',to:id,data:{chest:state}}))a.chestVersion=json;
}
function qc15ChestAction(a,id,action,d){
 if(action==='chest-close'){a.chest=null;a.chestVersion=null;return}
 if(action==='chest-open'){
  if(qcFrameTarget())return;
  const cart=qcTransportAim(),h=ray(),target=cart?.id===QC_CHEST_CART?{cartKey:cart.key}:h?.c;
  if(!target||!qc15CheckChest(a,target))return;
  a.chest=Array.isArray(target)?target.slice():target;a.chestVersion=null;qc15ChestState(a,id);return;
 }
 const open=qc15CheckChest(a);if(!open)return;
 const old=qcChestOpen,ender=qcEnderSlots;
 qcChestOpen=open;qcEnderSlots=a.ender||qcBlankChest();
 try{
  if(action==='chest-deposit'&&Number.isInteger(d.id)&&Number.isInteger(d.index)&&d.index>=0)qcDepositChest(d.id,d.full===true,d.index);
  else if(action==='chest-take'&&Number.isInteger(d.index)&&Number.isInteger(d.id)){
   const [rows,i]=qcChestSlotRefs()[d.index]||[];
   if(rows?.[i]?.[0]===d.id)qcTakeChest(d.index,d.full===true);
  }
 }finally{a.ender=qcEnderSlots;qcChestOpen=old;qcEnderSlots=ender}
 if(qcChestOpen)queueMicrotask(qcRenderChest);
 qc15ChestState(a,id);
}
function qc15ViewChest(d){
 if(gameMode==='spectator')return;
 if(d===null){if(qcChestOpen)qcCloseChest();return}
 if(!d||!Array.isArray(d.keys)||!Array.isArray(d.slots))return;
 if(d.id===QC_CHEST_CART){
  const cart=qcTransportCarts.get(d.pos?.cartKey);if(cart?.id!==QC_CHEST_CART)return;
  cart.slots=qcChestArray(d.slots[0]);
  if(qcChestOpen?.cartKey!==cart.key)qcOpenCartChest(cart,true);else qcRenderChest();return;
 }
 if(!qcChestOpen&&!qcOpenChest(d.pos))return;
 if(d.id===QC_ENDER_CHEST)qcEnderSlots=d.slots[0];
 else for(const [i,key] of d.keys.entries()){
  if(qcHopperId(d.id)){
   const slots=qcTransportHopperSlots(key);if(slots)slots.splice(0,5,...qcChestArray(d.slots[i],5));
  }else qcWorldChests.set(key,d.slots[i]);
 }
 qcRenderChest();
}

const qc15PvPQueue=[];
const qc15PvPLast=new Map();
function qc15MeleePlayer(id){
 const room=qc15Room;
 if(!room?.host||!room.ready||!gamerules.pvp||P.hp<=0||gameMode==='spectator')return false;
 const attacker=qc15Acting?.netId||room.id,origin=qcEyeOrigin(),forward=qcEyeDirection();
 const wall=ray(),mob=aimMob(Math.min(3.75,wall?.dist??3.75));
 let target=null,best=Math.min(3.75,wall?.dist??3.75,mob?Math.hypot(mob.x-P.x,mob.z-P.z):Infinity);
 function consider(pid,pos,hp,bed){
  if(pid===attacker||hp<=0||bed)return;
  const dx=pos[0]-origin.x,dy=pos[1]+.97-origin.y,dz=pos[2]-origin.z;
  const depth=dx*forward.x+dy*forward.y+dz*forward.z;if(depth<=0||depth>=best)return;
  const sideX=dx-forward.x*depth,sideY=dy-forward.y*depth,sideZ=dz-forward.z*depth;
  if(sideX*sideX+sideZ*sideZ>.43**2||Math.abs(sideY)>.95)return;
  best=depth;target=pid;
 }
 if(attacker!==room.id&&qc15HostPoseForPvP&&qc15HostPoseForPvP.mode!=='spectator')consider(room.id,qc15HostPoseForPvP.p,qc15HostPoseForPvP.hp,qc15HostPoseForPvP.bed);
 for(const member of qc15Roster){
  if(!member.ready||member.id===room.id)continue;
  const a=room.accounts.get(member.id);if(a&&qc15AccountMode(a,room)!=='spectator')consider(member.id,a.p,a.hp,a.bed);
 }
 if(!target)return false;
 const now=performance.now(),last=qc15PvPLast.get(attacker);
 if(last!==undefined&&now-last<440)return true;
 qc15PvPLast.set(attacker,now);
 const row=qcInvWear[id]?.[qcStackOffset(id,qcHeldStack(id))];
 const {damage,critical}=qcMeleeHit(id,row);
 if(!damage)return true;
 qc15PvPQueue.push({room,target,damage,critical,axe:qcToolType(id,'axe'),x:P.x,z:P.z});if(qc15PvPQueue.length>16)qc15PvPQueue.shift();
 if(QC_TOOL_BY_ID.has(id)||id===QC_TRIDENT)qcWearItem(id,1);
 handSwing=.24;sfx('hit');return true;
}
function qc16NetworkCrystalEvent(p,kind){
 const r=qc15Room;if(!r?.host||!r.ready||!worldLoaded||qcWorldLoading||qc15Applying)return;
 for(const row of qc15Roster)if(row.ready&&row.id!==r.id)qc15Send({type:'notice',to:row.id,data:{qc16CrystalEvent:[kind,...p,qcDimName]}},r);
}
function qc16NetworkMusicBlock(kind,p,value){
 const r=qc15Room;if(!r?.host||!r.ready||!worldLoaded||qcWorldLoading||qc15Applying)return;
 for(const row of qc15Roster)if(row.ready&&row.id!==r.id)qc15Send({type:'notice',to:row.id,data:{qc16MusicBlock:[kind,...p,value,qcDimName]}},r);
}
function qcNetworkMeleeCritFx(x,y,z){
 const r=qc15Room;if(!r?.host||!r.ready||!worldLoaded||qcWorldLoading||qc15Applying)return;
 for(const row of qc15Roster)if(row.ready&&row.id!==r.id)qc15Send({type:'notice',to:row.id,data:{qc16MeleeCrit:[x,y,z,qcDimName]}},r);
}
function qc15BedBlastGuests(x,y,z,spec){
 const r=qc15Room;if(!r?.host||!r.ready||r.dim!==qcDimName||qc15Acting)return;
 for(const row of qc15Roster){
  if(!row.ready||row.id===r.id)continue;
  const a=r.accounts.get(row.id);if(!a?.p||a.hp<=0)continue;
  const k=1-Math.hypot(a.p[0]-x,a.p[1]+.9-y,a.p[2]-z)/spec.entities;if(k<=0)continue;
  qc15WithPlayer(a,()=>damagePlayer(Math.ceil(k*spec.player),false,null,'bed'));
  qc15SendInventory(row.id,a);
 }
}
function qc16NetworkTntBlast(x,y,z){
 const r=qc15Room;if(!r?.host||!r.ready)return;
 for(const row of qc15Roster)if(row.ready&&row.id!==r.id)qc15Send({type:'notice',to:row.id,data:{qc16TntBlast:[x,y,z,qcDimName]}},r);
}
function qc16NetworkCloud(p,potion){
 const r=qc15Room;if(!r?.host||!r.ready)return;
 for(const row of qc15Roster)if(row.ready&&row.id!==r.id)qc15Send({type:'notice',to:row.id,data:{qc16Cloud:[p.x,p.y,p.z,potion]}},r);
}
function qc15WitherProjectileHit(p,shot){
 const r=qc15Room;if(!r?.host||!r.ready)return false;
 for(const row of qc15Roster){
  if(!row.ready||row.id===r.id)continue;
  const a=r.accounts.get(row.id);
  if(!a||a.hp<=0||a.bed||!['survival','adventure'].includes(qc15AccountMode(a,r)))continue;
  const [x,y,z]=a.p;
  if(Math.hypot(x-p.x,y+.8-p.y,z-p.z)>=.67)continue;
  qc15WithPlayer(a,()=>{
   const blocked=damagePlayer(shot.dmg,true,{x:p.x,z:p.z,v:shot.v,power:2.8},'wither',shot.owner);
   if(!blocked&&P.hp>0)qcApplyEffect(P,'wither',1,8);
  });
  qc15SendInventory(row.id,a,true);return true;
 }
 return false;
}
function qc16ApplyGuestPotion(r,id,a,potion){
 if(a.hp<=0)return;
 qc15WithPlayer(a,()=>qcApplyPotion(potion));
 qc15SendInventory(id,a,qcPotionInfo(potion)?.key==='wither');
 qc15Send({type:'notice',to:id,data:{qc16Potion:potion}},r);
}
function qc16NetworkCloudTick(cloud,p,radius){
 const r=qc15Room;if(!r?.host||!r.ready)return;
 for(const row of qc15Roster){
  if(!row.ready||row.id===r.id||!qc16PotionAllowedForPlayer(cloud,row.id))continue;
  const a=r.accounts.get(row.id);
  if(!a||a.hp<=0||qc15AccountMode(a,r)==='spectator'||(cloud.remote.get(row.id)??Infinity)-cloud.ttl<3)continue;
  const [x,y,z]=a.p,dy=y+.55-p.y;
  if(Math.abs(dy)>1.5||Math.hypot(x-p.x,z-p.z)>radius||!qcSplashClear(p,(qcSplashAim??=new THREE.Vector3()).set(x,y+.55,z)))continue;
  cloud.remote.set(row.id,cloud.ttl);qc16ApplyGuestPotion(r,row.id,a,cloud.id);
 }
}
function qc15FlushPvP(room){
 if(!qc15PvPQueue.length)return;
 for(const {room:owner,target,damage,x,z,v,potion,critical,axe} of qc15PvPQueue.splice(0)){
  if(owner!==room||!gamerules.pvp)continue;
  const impact={x,z,v,power:2.1,axe:axe===true};
  const hurt=()=>{
   const health=P.hp+(P.qcAbsorb||0);
   const blocked=damagePlayer(damage,false,impact,'attack')===true;
   if(critical&&P.hp+(P.qcAbsorb||0)<health)qcMeleeCritFx(P.x,P.y+1,P.z,true);
   return blocked;
  };
  if(target===room.id){const blocked=hurt();if(potion&&!blocked&&P.hp>0)qcApplyPotion(potion);continue}
  const a=room.accounts.get(target);
  if(a?.hp>0&&!a.bed&&qc15AccountMode(a,room)!=='spectator'){
   const blocked=qc15WithPlayer(a,hurt);
   if(potion&&!blocked&&a.hp>0)qc16ApplyGuestPotion(room,target,a,potion);else qc15SendInventory(target,a);
  }
 }
}

function qc15ProjectilePlayerHit(projectile,from,to,damage){
 const room=qc15Room,source=projectile.qc15Shooter;
 if(!room?.host||!room.ready||!gamerules.pvp||!source||!(damage>0))return false;
 const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,len=dx*dx+dy*dy+dz*dz;
 if(len<=1e-10)return false;
 let best=2,chosen=null;
 function body(pid,x,y,z,hp,bed){
  if(pid===source||hp<=0||bed)return;
  const offsetX=x-from.x,offsetZ=z-from.z;
  const center=Math.max(y+.15,Math.min(y+1.6,from.y));
  const at=Math.max(0,Math.min(1,(offsetX*dx+(center-from.y)*dy+offsetZ*dz)/len));
  const ty=from.y+dy*at,sx=offsetX-dx*at,sz=offsetZ-dz*at;
  if(at<best&&sx*sx+sz*sz<.43**2&&ty>=y-.08&&ty<=y+1.75){best=at;chosen=pid}
 }
 if(gameMode!=='spectator')body(room.id,P.x,P.y,P.z,P.hp,qc15Sleeping);
 for(const row of qc15Roster){if(row.id===room.id||!row.ready)continue;const a=room.accounts.get(row.id);if(a&&qc15AccountMode(a,room)!=='spectator')body(row.id,a.p[0],a.p[1],a.p[2],a.hp,a.bed);}
 if(!chosen)return false;
 qc15PvPQueue.push({room,target:chosen,damage,x:from.x,z:from.z,v:{x:dx,z:dz},potion:QC16_TIPPED.has(projectile.arrowId)?projectile.arrowId:null});if(qc15PvPQueue.length>16)qc15PvPQueue.shift();
 return true;
}
function qc15Shooter(){return qc15Room?.host?(qc15Acting?.netId||qc15Room.id):null}
