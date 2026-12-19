'use strict';
// Persistent riding equipment is independent of transient seat occupancy.
const QC_SADDLE=13440,QC_CARROT_STICK=13441,QC_HORSE_EGG=13442;
const QC_HORSE_ARMOR=new Map([
 [13449,[0x9a734a,.08,'Wooden','Деревянная','Дерев’яна','madera']],
 [13450,[0x85848a,.12,'Stone','Каменная','Кам’яна','piedra']],
 [13443,[0x9e5937,.14,'Leather','Кожаная','Шкіряна','cuero']],
 [13447,[0xc77949,.20,'Copper','Медная','Мідна','cobre']],
 [13444,[0xd2d6da,.24,'Iron','Железная','Залізна','hierro']],
 [13445,[0xf2c149,.32,'Golden','Золотая','Золота','oro']],
 [13446,[0x56d6cf,.42,'Diamond','Алмазная','Діамантова','diamante']],
 [13451,[0xae87d7,.45,'Pearlescent','Перламутровая','Перламутрова','nácar']],
 [13448,[0x6c5b6f,.50,'Netherite','Незеритовая','Незеритова','netherita']],
]);
let qcRidingMount=null,qcMountNetTick=-Infinity;
const qcMountable=m=>m?.kind==='horse'||m?.kind==='pig';
const qcMountGearState=m=>qcMountable(m)?{qcSaddle:m.qcSaddle===true,qcHorseArmor:m.qcHorseArmor||0}:null;
function qcMountRegister(){
 for(const id of [QC_SADDLE,QC_CARROT_STICK,...QC_HORSE_ARMOR.keys()])ITEM_EMOJI[id]='*';
 qcNameItem(QC_SADDLE,['Saddle','Седло','Сідло','Montura']);
 qcNameItem(QC_CARROT_STICK,['Carrot on a Stick','Удочка с морковью','Вудка з морквою','Caña con zanahoria']);
 for(const [id,[color,protection,en,ru,uk,es]] of QC_HORSE_ARMOR)
  qcNameItem(id,[en+' Horse Armor',ru+' конская броня',uk+' кінська броня','Armadura de caballo de '+es]);
 RECIPES.push({out:QC_CARROT_STICK,n:1,req:[[QC_ROD,1],[QC_CARROT,1]]});
}
function qcPaintMountItem(c,id){
 const armor=QC_HORSE_ARMOR.get(id);if(!armor&&id!==QC_SADDLE&&id!==QC_CARROT_STICK)return false;
 const rod=id===QC_CARROT_STICK;
 const rows=rod?['........','.....20.','....203.','....032.','...0.1..','..0.....','.0......','0.......']:
 armor?['....00..','...0320.','..03320.','.032220.','0322210.','021110..','.01010..','..0.....']:
 ['..000...','.011100.','01222110','01233210','.011210.','..020...','..030...','..00....'];
 const palette=rod?['#7b4d30','#be6429','#629f3c','#ef8e31']:
 armor?['#38404c','#616273','#'+armor[0].toString(16).padStart(6,'0'),'#efdfca']:
 ['#583323','#8c4f2e','#b57043','#e0aa57'];
 for(let y=0;y<rows.length;y++)for(let x=0;x<8;x++){const n=rows[y][x];if(n!=='.'){c.fillStyle=palette[n];c.fillRect(4+x*3,4+y*3,3,3)}}
 return true;
}
function qcHorseModel(coat){
 const g=new THREE.Group(),base=[0x8c4c29,0xb57843,0x57433d,0xb9a498,0xded0b8][coat%5],mane=coat===3?0x61534f:coat===4?0x9f896f:0x423029;
 const a=(s,p,c=base)=>qcPiece(g,s,p,c);
 a([.73,.62,1.25],[0,1.05,-.09]);a([.58,.51,.46],[0,1.16,.44]);
 const neck=a([.43,.71,.42],[0,1.5,.51]);neck.rotation.x=.36;
 a([.40,.42,.48],[0,1.77,.71]);a([.37,.258,.32],[0,1.64,.97],coat===4?0xbba191:0x9a6952);
 a([.12,.67,.17],[0,1.55,.35],mane).rotation.x=.36;
 a([.16,.52,.17],[0,.92,-.76],mane).rotation.x=.34;
 for(const k of [-1,1]){
  a([.09,.23,.13],[k*.13,2,.62]);a([.018,.064,.075],[k*.207,1.82,.79],0x21191b);
  for(const z of [-.49,.41]){
   const joint=new THREE.Group();joint.position.set(k*.235,.85,z);joint.userData.qcHorseLeg=(k<0?1:-1)*(z<0?-1:1);g.add(joint);
   qcPiece(joint,[.193,.64,.205],[0,-.31,0],base);qcPiece(joint,[.221,.21,.236],[0,-.745,.018],mane);
  }
 }
 return g;
}
function qcMountApplyGear(m,row){
 if(!qcMountable(m))return;
 const saddle=row?.qcSaddle===true,armor=m.kind==='horse'&&QC_HORSE_ARMOR.has(row?.qcHorseArmor)?row.qcHorseArmor:0;
 if(m.qcMountGear&&m.qcSaddle===saddle&&m.qcHorseArmor===armor)return;
 m.qcSaddle=saddle;m.qcHorseArmor=armor;
 if(m.qcMountGear)disposeMesh(m.qcMountGear);
 const g=m.qcMountGear=new THREE.Group();m.mesh.add(g);
 const a=(s,p,c)=>qcPiece(g,s,p,c);
 const horse=m.kind==='horse';
 if(saddle){
  const y=horse?1.36:.86;
  a([horse?.77:.59,.09,.45],[0,y,-.05],0x81472d);
  a([horse?.69:.52,.069,.23],[0,y+.057,-.078],0xa96039);
  for(const k of [-1,1]){
   a([.037,.29,.10],[k*(horse?.377:.29),y-.14,-.05],0x663b2d);
   a([.049,.05,.13],[k*(horse?.390:.30),y-.28,-.05],0xccaa6b);
  }
 }
 if(armor){
  const color=QC_HORSE_ARMOR.get(armor)[0],trim=new THREE.Color(color).multiplyScalar(.70).getHex();
  a([.49,.28,.37],[0,1.89,.73],color);
  a([.58,.41,.14],[0,1.13,.668],color);
  for(const k of [-1,1]){
   a([.055,.43,.77],[k*.368,1.08,-.24],color);
   a([.066,.086,.79],[k*.372,.915,-.24],trim);
   a([.09,.30,.32],[k*.25,1.39,.46],trim);
  }
 }
}
function qcSpawnNativeHorses(){
 if(qcMobDim()!=='overworld'||worldConfig.type==='flat')return;
 let made=0;
 for(let i=0;i<100&&made<4;i++){
  const x=4+Math.floor(qcDimNumber(i,379,9)*(N-8)),z=4+Math.floor(qcDimNumber(i,380,9)*(N-8));
  if(getBiome(x,z)!=='Plains')continue;
  const p=qcMobSpot(x,z,2,undefined,12);
  if(!p||getBiome(p[0]|0,p[2]|0)!=='Plains'||get(p[0]|0,Math.floor(p[1]-.1),p[2]|0)!==1||mobs.some(m=>m.kind==='horse'&&Math.hypot(m.x-p[0],m.z-p[2])<10))continue;
  if(qcAddMob('horse',p,{coat:i%5,naturalSpawn:true}))made++;
 }
}
const qcMountSeatHeight=m=>m.kind==='horse'?1.34:.87;
function qcMountForPlayer(account=null){
 if(account){const m=account.qcRidingMount;return m?.qcMountRider===account.netId&&mobs.includes(m)&&!m.dead?m:null}
 if(typeof qc15Guest==='function'&&qc15Guest())return mobs.find(m=>m.qcMountRider&&m.qcMountRider===qc15Room?.id&&!m.dead)||null;
 return qcRidingMount?.qcMountRider==='local'&&mobs.includes(qcRidingMount)&&!qcRidingMount.dead?qcRidingMount:null;
}
function qcClearMount(m,account=null){
 if(!m)return;
 m.qcMountRider=null;m.qcMountInput=null;m.qcMountJumpHeld=false;
 if(qcRidingMount===m)qcRidingMount=null;
 if(account?.qcRidingMount===m)account.qcRidingMount=null;
}
function qcMountDismount(m,account=null){
 const seat=qcMountSeatHeight(m);
 for(const a of [Math.PI/2,-Math.PI/2,Math.PI,0])for(const dy of [0,1,-1]){
  const x=m.x+Math.sin(m.yaw+a)*1.2,y=Math.floor(m.y+.02)+dy,z=m.z+Math.cos(m.yaw+a)*1.2;
  if(!qcGateLandingSafe([x,y,z]))continue;
  qcClearMount(m,account);qcSetTravelPoint([x,y,z]);return true;
 }
 if(!collides(m.x,m.y+seat,m.z,STAND_HEIGHT)){
  qcClearMount(m,account);qcSetTravelPoint([m.x,m.y+seat,m.z]);return true;
 }
 return false;
}
function qcMountInteract(id){
 const account=typeof qc15Remote==='function'&&qc15Remote()?qc15Acting:null,ride=qcMountForPlayer(account);
 if(ride){if(sneakDown()||id!==QC_CARROT_STICK)qcMountDismount(ride,account);else if(ride.kind==='pig')ride.qcMountBoost=1.6;return true}
 const m=aimMob(Math.min(3.5,ray()?.dist??3.5));if(!qcMountable(m)||m.qcBaby>0||m.dead||m.hp<=0)return false;
 if(m.kind==='horse'&&id===15){
  if(m.qcMountRider)return true;
  if(m.tame)return qcFeedBreeding(m,id);
  if(gameMode==='survival'&&!(P.inv[id]>0))return true;
  qcMobConsume(id);m.tame=true;m.hp=Math.min(QC_TYPES.horse.hp,m.hp+4);spawnParticles(m.x-.5,m.y+1,m.z-.5,'#f55d65',12);return true;
 }
 if(id===QC_SADDLE||m.kind==='horse'&&QC_HORSE_ARMOR.has(id)){
  if(m.kind==='horse'&&!m.tame)return true;
  if(id===QC_SADDLE?!m.qcSaddle:m.qcHorseArmor!==id){
   if(gameMode==='survival'&&!(P.inv[id]>0))return true;
   if(id!==QC_SADDLE&&m.qcHorseArmor&&gameMode==='survival')spawnDrop(m.x,m.y+.5,m.z,m.qcHorseArmor,0,.8,0,.18,1);
   qcMountApplyGear(m,{qcSaddle:m.qcSaddle||id===QC_SADDLE,qcHorseArmor:id===QC_SADDLE?m.qcHorseArmor:id});qcMobConsume(id);sfx('click');
  }
  return true;
 }
 if(!m.qcSaddle||m.qcMountRider||qcTransportMobSeat(m)||m.kind==='horse'&&!m.tame||sneakDown()||id===QC_CARROT)return false;
 const y=m.y+qcMountSeatHeight(m);if(collides(m.x,y,m.z,STAND_HEIGHT))return true;
 if(typeof qcLeadRelease==='function')qcLeadRelease(m);
 m.qcMountRider=account?account.netId:'local';m.qcMountInput=null;m.qcMountJumpHeld=false;
 if(account)account.qcRidingMount=m;else{qcRidingMount=m;P.fly=false}
 qcSetTravelPoint([m.x,y,m.z]);sfx('click');return true;
}
function qcMountLocalStep(dt,f,s){
 const m=qcMountForPlayer();if(!m)return false;
 const guest=typeof qc15Guest==='function'&&qc15Guest(),now=performance.now(),jump=qcHeld('jump')||jumping;
 if(guest){
  if(now-qcMountNetTick>90){qcMountNetTick=now;qc15Action('use',{mountMotion:[clamp(f,-1,1,0),clamp(s,-1,1,0),jump],mountExit:sneakDown()})}
 }else{
  if(sneakDown()){qcMountDismount(m);return true}
  m.qcMountInput={f,s,jump,steer:[qcHandItem(false),qcHandItem(true)].includes(QC_CARROT_STICK),yaw:P.yaw};
 }
 P.x=m.x;P.y=m.y+qcMountSeatHeight(m);P.z=m.z;P.vx=P.vy=P.vz=0;P.ground=false;P.fallPeak=null;
 return true;
}
function qcMountGuestControl(account,intent){
 const m=qcMountForPlayer(account);
 if(!m)return;
 if(intent.mountExit===true){qcMountDismount(m,account);return}
 const v=intent.mountMotion;if(!Array.isArray(v)||v.length!==3||!v.slice(0,2).every(Number.isFinite))return;
 m.qcMountInput={f:clamp(v[0],-1,1,0),s:clamp(v[1],-1,1,0),jump:v[2]===true,yaw:P.yaw,
  steer:[qcHandItem(false),qcHandItem(true)].includes(QC_CARROT_STICK),expiry:performance.now()+300};
}
function qcMountStepMob(m,dt){
 if(!qcMountable(m))return false;
 const horse=m.kind==='horse';
 if(m.qcMountRider&&m.qcMountRider!=='local'){
  const account=typeof qc15Room!=='undefined'?qc15Room?.accounts?.get(m.qcMountRider):null;
  if(!account||account.hp<=0||account.qcRidingMount!==m)qcClearMount(m,account);
 }
 if(!m.qcMountRider){
  if(!horse){
   if([qcHandItem(false),qcHandItem(true)].includes(QC_CARROT_STICK)&&P.hp>0&&Math.hypot(P.x-m.x,P.z-m.z)<9&&Math.abs(P.y-m.y)<2){
    m.yaw=Math.atan2(P.x-m.x,P.z-m.z);m.walk=Math.hypot(P.x-m.x,P.z-m.z)>1.25;m.timer=.4;
   }
   return false;
  }
  // Horses remain where left rather than teleporting like companion pets.
  const before=[m.x,m.z];m.wander=(m.wander||0)-dt;
  if(m.wander<=0){m.wander=3+Math.random()*6;m.target=Math.random()<.65?[m.home[0]+(Math.random()-.5)*8,m.home[2]+(Math.random()-.5)*8]:null}
  if(m.target)qcMoveMob(m,...m.target,1.35,dt);
  m.qcMountStride=(m.qcMountStride||0)+Math.hypot(m.x-before[0],m.z-before[1])*6;
 }else{
  const q=m.qcMountInput,active=q&&(!q.expiry||q.expiry>performance.now()),control=active&&(horse||q.steer);
  if(m.qcMountRider==='local'&&P.hp<=0){qcClearMount(m);return true}
  if(control){
   const f=clamp(q.f,-1,1,0),s=clamp(q.s,-1,1,0),n=Math.max(1,Math.hypot(f,s));
   const speed=horse?6.9:(m.qcMountBoost>0?6.2:4.1),d=dt*speed/n;
   const dx=(Math.cos(q.yaw)*s-Math.sin(q.yaw)*f)*d,dz=(-Math.sin(q.yaw)*s-Math.cos(q.yaw)*f)*d;
   const can=(x,z)=>!collides(x,m.y+.04,z,horse?1.93:.92)&&!collides(x,m.y+qcMountSeatHeight(m),z,STAND_HEIGHT)&&!qcFenceStopsMob(x,m.y,z);
   if(Math.hypot(dx,dz)>.001){
    if(can(m.x+dx,m.z))m.x+=dx;
    if(can(m.x,m.z+dz))m.z+=dz;
    m.yaw=Math.atan2(dx,dz);m.qcMountStride=(m.qcMountStride||0)+Math.hypot(dx,dz)*6;
   }
   const ground=collides(m.x,m.y-.09,m.z,horse?1.93:.92);
   if(horse&&ground&&q.jump&&!m.qcMountJumpHeld)m.vy=6.7;
   m.qcMountJumpHeld=q.jump;
  }else m.qcMountJumpHeld=false;
 }
 m.qcMountBoost=Math.max(0,(m.qcMountBoost||0)-dt);
 m.vy=Math.max(-12,m.vy-19*dt);const ny=m.y+m.vy*dt,hh=horse?1.93:.92;
 if(!collides(m.x,ny,m.z,hh)&&(!m.qcMountRider||!collides(m.x,ny+qcMountSeatHeight(m),m.z,STAND_HEIGHT)))m.y=ny;
 else if(m.vy<0){for(let step=0;step<4;step++){if(collides(m.x,m.y-.025,m.z,hh))break;m.y-=.025}m.vy=0}
 else m.vy=0;
 if(m.y<MIN_Y+1){qcClearMount(m);m.hp=0;m.dead=.45}
 m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
 if(horse)for(const part of m.mesh.children)if(part.userData.qcHorseLeg)part.rotation.x=part.userData.qcHorseLeg*Math.sin(m.qcMountStride||0)*.33;
 if(m.qcMountRider==='local'){P.x=m.x;P.y=m.y+qcMountSeatHeight(m);P.z=m.z;P.fallPeak=null}
 return true;
}
