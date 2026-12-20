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
let qcRidingMount=null,qcMountNetTick=-Infinity,qcMountNetJump=false,qcMountNetActive=false,qcMountJumpPreview=0;
const QC_HORSE_CHARGE_UP=.68,QC_HORSE_CHARGE_PEAK=.23,QC_HORSE_CHARGE_FALL=.95;
const qcHorseCharge=held=>held<=QC_HORSE_CHARGE_UP?clamp(held/QC_HORSE_CHARGE_UP,0,1,0):1-.64*clamp((held-QC_HORSE_CHARGE_UP-QC_HORSE_CHARGE_PEAK)/QC_HORSE_CHARGE_FALL,0,1,0);
// Animal bodies face +Z, while the player rig and camera face -Z.
const qcMountAngleDelta=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const qcMountTurn=(from,to,max)=>from+clamp(qcMountAngleDelta(from,to),-max,max,0);
const qcMountRiderYaw=m=>(m.kind==='horse'?m.mesh.rotation.y:m.yaw)+Math.PI;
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
 m.qcMountRider=null;m.qcMountInput=null;m.qcMountJumpHeld=false;m.qcMountJumpCharge=0;
 if(qcRidingMount===m)qcRidingMount=null;
 if(account?.qcRidingMount===m)account.qcRidingMount=null;
}
function qcMountBlocked(m,x,y,z){
 return collides(x,y,z,m.kind==='horse'?1.93:.92)||
  !!m.qcMountRider&&collides(x,y+qcMountSeatHeight(m),z,STAND_HEIGHT);
}
function qcMountMoveAxis(m,key,d){
 if(Math.abs(d)<.0001)return false;
 const x=m.x+(key==='x'?d:0),z=m.z+(key==='z'?d:0),y=m.y;
 if(qcFenceStopsMob(x,y,z)&&!OPEN_GATE.has(get(Math.floor(x),Math.floor(y),Math.floor(z))))return false;
 if(!qcMountBlocked(m,x,y+.04,z)){m[key]+=d;return true}
 // A single block or slab is a step, not a wall; still require headroom for both bodies.
 if(m.kind!=='horse'||m.vy>0||!collides(m.x,y-.10,m.z,1.93))return false;
 for(const rise of [.125,.25,.375,.5,.625,.75,.875,1,1.125]){
  if(qcMountBlocked(m,m.x,y+rise,m.z))break;
  if(qcMountBlocked(m,x,y+rise+.025,z)||!collides(x,y+rise-.11,z,1.93))continue;
  m.y=y+rise+.025;m[key]+=d;m.vy=0;return true;
 }
 return false;
}
function qcMountDismount(m,account=null){
 const seat=qcMountSeatHeight(m);
 for(const a of [Math.PI/2,-Math.PI/2,Math.PI,0])for(const dy of [0,1,-1]){
  const x=m.x+Math.sin(m.yaw+a)*1.2,y=Math.floor(m.y+.02)+dy,z=m.z+Math.cos(m.yaw+a)*1.2;
  if(!qcGateLandingSafe([x,y,z]))continue;
  qcClearMount(m,account);qcSetTravelPoint([x,y,z]);return true;
 }
 // If cramped at saddle level, standing on the ground in the horse's cell can still be safe.
 if(qcGateLandingSafe([m.x,m.y,m.z])){
  qcClearMount(m,account);qcSetTravelPoint([m.x,m.y,m.z]);return true;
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
 if(m.kind==='horse'&&sneakDown()&&m.tame&&m.qcHorseArmor){
  if(m.qcMountRider)return true;
  const armor=m.qcHorseArmor;qcMountApplyGear(m,{qcSaddle:m.qcSaddle,qcHorseArmor:0});
  if(!giveToHotbar(armor,1))spawnDrop(m.x,m.y+.45,m.z,armor,0,1.1,0,.16,1);
  dirty=true;renderBar();sfx('click');return true;
 }
 if(m.kind==='horse'&&id===15){
  if(m.qcMountRider)return true;
  if(m.tame)return qcFeedBreeding(m,id);
  if(gameMode==='survival'&&!(P.inv[id]>0))return true;
  qcMobConsume(id);m.tame=true;m.hp=Math.min(QC_TYPES.horse.hp,m.hp+4);spawnParticles(m.x-.5,m.y+1,m.z-.5,'#f55d65',12);return true;
 }
 if(id===QC_SADDLE||m.kind==='horse'&&QC_HORSE_ARMOR.has(id)){
  if(m.qcMountRider||m.kind==='horse'&&!m.tame)return true;
  if(id===QC_SADDLE?!m.qcSaddle:m.qcHorseArmor!==id){
   if(gameMode==='survival'&&!(P.inv[id]>0))return true;
   if(id!==QC_SADDLE&&m.qcHorseArmor&&gameMode==='survival')spawnDrop(m.x,m.y+.5,m.z,m.qcHorseArmor,0,.8,0,.18,1);
   qcMountApplyGear(m,{qcSaddle:m.qcSaddle||id===QC_SADDLE,qcHorseArmor:id===QC_SADDLE?m.qcHorseArmor:id});qcMobConsume(id);sfx('click');
  }
  return true;
 }
 if(!m.qcSaddle||m.qcMountRider||qcBoatForRider(m)||qcTransportMobSeat(m)||m.kind==='horse'&&!m.tame||sneakDown()||id===QC_CARROT)return false;
 const y=m.y+qcMountSeatHeight(m);if(collides(m.x,y,m.z,STAND_HEIGHT))return true;
 if(typeof qcLeadRelease==='function')qcLeadRelease(m);
 m.qcMountRider=account?account.netId:'local';m.qcMountInput=null;m.qcMountJumpHeld=false;m.qcMountJumpCharge=0;
 if(account)account.qcRidingMount=m;else{qcRidingMount=m;P.fly=false}
 qcSetTravelPoint([m.x,y,m.z]);sfx('click');return true;
}
function qcMountLocalStep(dt,f,s,worldFrozen=false){
 const m=qcMountForPlayer();if(!m){qcMountNetJump=qcMountNetActive=false;qcMountJumpPreview=0;return false}
 const guest=typeof qc15Guest==='function'&&qc15Guest(),now=performance.now(),jump=m.kind==='horse'&&(qcHeld('jump')||jumping);
 if(gameMode==='spectator'&&!guest){qcMountDismount(m);qcClearMount(m);return false}
 if(worldFrozen){
  if(sneakDown()){if(guest){if(now-qcMountNetTick>=120){qcMountNetTick=now;qc15Action('use',{mountExit:true});}}else if(qcMountDismount(m))return true;}
 }else if(!qcLiveInput()||document.hidden)qcMountCancelLocalCharge();
 else if(guest){
  qcMountJumpPreview=jump&&collides(m.x,m.y-.09,m.z,1.93)?Math.min(2,qcMountJumpPreview+dt):0;
  if(now-qcMountNetTick>90||jump!==qcMountNetJump&&now-qcMountNetTick>=38){
   qcMountNetTick=now;qcMountNetJump=jump;qcMountNetActive=true;
   qc15Action('use',{mountMotion:[clamp(f,-1,1,0),clamp(s,-1,1,0),jump],mountExit:sneakDown()});
  }
 }else{
  if(sneakDown()&&qcMountDismount(m))return true;
  m.qcMountInput={f,s,jump,steer:[qcHandItem(false),qcHandItem(true)].includes(QC_CARROT_STICK),yaw:P.yaw};
 }
 P.x=m.x;P.y=m.y+qcMountSeatHeight(m);P.z=m.z;P.vx=P.vy=P.vz=0;P.ground=false;P.fallPeak=null;
 return true;
}
function qcMountCancelLocalCharge(){
 const m=qcMountForPlayer();
 if(m&&qcMountNetActive&&typeof qc15Guest==='function'&&qc15Guest())qc15Action('use',{mountCancel:true});
 qcMountJumpPreview=0;qcMountNetJump=qcMountNetActive=false;
 if(m){m.qcMountJumpCharge=0;m.qcMountJumpHeld=false;m.qcMountInput=null}
}
function qcMountJumpHUD(enabled){
 if(!enabled&&(!playing||qcChatOpen()||document.hidden))qcMountCancelLocalCharge();
 const hud=$('qc-horse-jump');if(!hud)return;
 const m=enabled&&qcMountForPlayer(),guest=typeof qc15Guest==='function'&&qc15Guest();
 const held=m?.kind==='horse'&&(guest?qcMountJumpPreview:m.qcMountJumpCharge)||0;
 hud.hidden=!(held>0);
 if(!hud.hidden){
  const power=qcHorseCharge(held),peak=power>=.999;
  hud.firstElementChild.value=power;
  hud.classList.toggle('charged',peak);
  const label=qc13Text('Horse jump','Прыжок лошади','Стрибок коня','Salto del caballo');
  if(hud.firstElementChild.getAttribute('aria-label')!==label)hud.firstElementChild.setAttribute('aria-label',label);
 }
}
function qcMountGuestControl(account,intent){
 const m=qcMountForPlayer(account);
 if(!m)return;
 if(intent.mountCancel===true){m.qcMountJumpCharge=0;m.qcMountJumpHeld=false;m.qcMountInput=null;return}
 if(intent.mountExit===true&&qcMountDismount(m,account))return;
 if(qcTickFrozen)return;
 const v=intent.mountMotion;if(!Array.isArray(v)||v.length!==3||!v.slice(0,2).every(Number.isFinite))return;
 m.qcMountInput={f:clamp(v[0],-1,1,0),s:clamp(v[1],-1,1,0),jump:v[2]===true,yaw:P.yaw,
  steer:[qcHandItem(false),qcHandItem(true)].includes(QC_CARROT_STICK),expiry:performance.now()+300};
}
function qcHorseWanderStep(m,dt){
 const oldX=m.x,oldZ=m.z,wasMoving=Array.isArray(m.target);
 m.wander=(m.wander||0)-dt;
 if(wasMoving&&Math.hypot(m.target[0]-m.x,m.target[1]-m.z)<.18){
  m.target=null;m.wander=.7+Math.random()*1.3;m.qcHorseStuck=0;
 }
 if(m.wander<=0){
  m.target=null;m.wander=.7+Math.random()*.8;m.qcHorseStuck=0;
  // Goals are near the current spot. A carried or teleported horse must not
  // keep trying to return through a wall to its old home coordinates.
  const start=Math.random()*Math.PI*2;
  for(let i=0;i<8;i++){
   const a=start+i*Math.PI/4,dx=Math.sin(a),dz=Math.cos(a),x=m.x+dx*.72,z=m.z+dz*.72,y=m.y;
   if(x<1||x>N-1||z<1||z>N-1||qcFenceStopsMob(x,y,z)||qcMobWaterEdge(x,y,z,1)||isLava(get(Math.floor(x),Math.floor(y+.15),Math.floor(z))))continue;
   const clear=!qcMountBlocked(m,x,y+.04,z)&&collides(x,y-.34,z,1.93);
   const step=!qcMountBlocked(m,m.x,y+1,m.z)&&!qcMountBlocked(m,x,y+1.04,z)&&collides(x,y+.78,z,1.93);
   if(!clear&&!step)continue;
   const reach=2.4+Math.random()*2.2;
   m.target=[Math.max(1,Math.min(N-1,m.x+dx*reach)),Math.max(1,Math.min(N-1,m.z+dz*reach))];
   m.wander=3+Math.random()*3;break;
  }
 }
 if(m.target){
  qcMoveMob(m,...m.target,1.35,dt);
  const moved=Math.hypot(m.x-oldX,m.z-oldZ);
  m.qcMountStride=(m.qcMountStride||0)+moved*6;
  m.qcHorseStuck=moved<dt*.24&&Math.abs(m.vy||0)<.25?(m.qcHorseStuck||0)+dt:0;
  if(m.qcHorseStuck>=.42){m.target=null;m.wander=.12;m.qcHorseStuck=0;}
 }
}
function qcHorseStepKnock(m,dt){
 const vx=m.qcKnockX||0,vz=m.qcKnockZ||0;
 if(Math.hypot(vx,vz)<.025){m.qcKnockX=m.qcKnockZ=0;return false}
 const decay=Math.exp(-5.4*dt),fraction=(1-decay)/5.4,dx=vx*fraction,dz=vz*fraction;
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.075));
 let openX=true,openZ=true;
 const room=(x,z)=>x>1&&z>1&&x<N-1&&z<N-1&&!qcFenceStopsMob(x,m.y,z)&&!qcMountBlocked(m,x,m.y+.035,z);
 for(let i=0;i<steps;i++){
  if(openX&&room(m.x+dx/steps,m.z))m.x+=dx/steps;else openX=false;
  if(openZ&&room(m.x,m.z+dz/steps))m.z+=dz/steps;else openZ=false;
 }
 m.qcKnockX=openX?vx*decay:0;m.qcKnockZ=openZ?vz*decay:0;
 return true;
}
function qcMountStepMob(m,dt){
 if(!qcMountable(m))return false;
 const horse=m.kind==='horse',knocked=horse&&qcHorseStepKnock(m,dt);
 if(m.qcMountRider&&m.qcMountRider!=='local'){
  const account=typeof qc15Room!=='undefined'?qc15Room?.accounts?.get(m.qcMountRider):null;
  if(!account||account.hp<=0||account.qcRidingMount!==m||qc15AccountMode(account)==='spectator')qcClearMount(m,account);
 }
 if(!m.qcMountRider){
  if(!horse){
   if([qcHandItem(false),qcHandItem(true)].includes(QC_CARROT_STICK)&&P.hp>0&&Math.hypot(P.x-m.x,P.z-m.z)<9&&Math.abs(P.y-m.y)<2){
    m.yaw=Math.atan2(P.x-m.x,P.z-m.z);m.walk=Math.hypot(P.x-m.x,P.z-m.z)>1.25;m.timer=.4;
   }
   return false;
  }
  if(!knocked)qcHorseWanderStep(m,dt);
 }else{
  if(m.qcMountRider==='local'&&(!qcLiveInput()||document.hidden))qcMountCancelLocalCharge();
  const q=m.qcMountInput,active=q&&(!q.expiry||q.expiry>performance.now()),control=active&&(horse||q.steer);
  if(m.qcMountRider==='local'&&P.hp<=0){qcClearMount(m);return true}
  if(control){
   const f=clamp(q.f,-1,1,0),s=clamp(q.s,-1,1,0),n=Math.max(1,Math.hypot(f,s));
   const speed=horse?6.9:(m.qcMountBoost>0?6.2:4.1),d=dt*speed/n;
   let dx=(Math.cos(q.yaw)*s-Math.sin(q.yaw)*f)*d,dz=(-Math.sin(q.yaw)*s-Math.cos(q.yaw)*f)*d;
   if(horse&&Math.hypot(f,s)>.001){
    const goal=Math.atan2(dx,dz);
    const error=Math.abs(qcMountAngleDelta(m.yaw,goal));
    // Turn the body along the shortest arc; stay on the spot for large reversals.
    m.yaw=qcMountTurn(m.yaw,goal,dt*7.6);
    const distance=Math.hypot(dx,dz)*Math.max(0,Math.cos(error));
    dx=Math.sin(m.yaw)*distance;dz=Math.cos(m.yaw)*distance;
   }
   if(Math.hypot(dx,dz)>.001){
    const x=m.x,z=m.z;qcMountMoveAxis(m,'x',dx);qcMountMoveAxis(m,'z',dz);
    const moved=Math.hypot(m.x-x,m.z-z);
    if(moved>.001){if(!horse)m.yaw=Math.atan2(m.x-x,m.z-z);m.qcMountStride=(m.qcMountStride||0)+moved*6}
   }
   if(horse){
    const ground=m.vy<=0&&collides(m.x,m.y-.09,m.z,1.93);
    if(q.jump)m.qcMountJumpCharge=ground?Math.min(2,(m.qcMountJumpCharge||0)+dt):0;
    else if(m.qcMountJumpHeld){
     if(ground&&m.qcMountJumpCharge>0)m.vy=5.7+5.9*qcHorseCharge(m.qcMountJumpCharge);
     m.qcMountJumpCharge=0;
    }
    m.qcMountJumpHeld=q.jump;
   }
  }else{m.qcMountJumpHeld=false;m.qcMountJumpCharge=0}
 }
 m.qcMountBoost=Math.max(0,(m.qcMountBoost||0)-dt);
 m.vy=Math.max(-12,m.vy-19*dt);const ny=m.y+m.vy*dt;
 if(!qcMountBlocked(m,m.x,ny,m.z))m.y=ny;
 else if(m.vy<0){
  // Find the lowest clear point within this frame's fall, including the rider.
  let low=ny,high=m.y;
  for(let i=0;i<6;i++){const at=(low+high)*.5;if(qcMountBlocked(m,m.x,at,m.z))low=at;else high=at}
  m.y=high;m.vy=0;
 }
 else m.vy=0;
 if(m.y<MIN_Y+1){qcClearMount(m);m.hp=0;m.dead=.45}
 m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
 if(horse)for(const part of m.mesh.children)if(part.userData.qcHorseLeg)part.rotation.x=part.userData.qcHorseLeg*Math.sin(m.qcMountStride||0)*.33;
 if(m.qcMountRider==='local'){P.x=m.x;P.y=m.y+qcMountSeatHeight(m);P.z=m.z;P.fallPeak=null}
 return true;
}
