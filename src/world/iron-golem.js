'use strict';
const QC_IRON_GOLEM_EGG=15450;
const QC_GOLEM_COOLDOWN=180,QC_GOLEM_RADIUS=15;
const qcGolemCooldowns=[];
let qcGolemScan=0;
function qcGolemModel(){
 const mesh=new THREE.Group(),p=(size,at,color,target=mesh)=>qcPiece(target,size,at,color);
 const ivory=0xd4d0ba,metal=0xaaa591,bright=0xece6ce,green=0x5a7949;
 p([.96,.86,.52],[0,1.42,0],ivory);p([.76,.12,.47],[0,.926,0],metal);
 p([.89,.06,.54],[0,1.76,0],bright);p([.58,.56,.52],[0,2.06,0],ivory);
 p([.60,.10,.53],[0,2.34,0],bright);p([.21,.25,.11],[0,1.96,.30],metal);
 for(const x of [-.17,.17]){
  p([.15,.08,.026],[x,2.12,.272],0x392c25);
  p([.066,.038,.03],[x,2.113,.29],0x9f3730);
 }
 const arms=[],legs=[];
 for(const sign of [-1,1]){
  const arm=new THREE.Group(),leg=new THREE.Group();mesh.add(arm,leg);
  arm.position.set(sign*.63,1.75,0);leg.position.set(sign*.218,.89,0);
  p([.28,1.05,.37],[0,-.44,0],ivory,arm);p([.27,.25,.38],[0,-.88,.015],metal,arm);
  p([.34,.66,.36],[0,-.36,0],ivory,leg);p([.36,.21,.45],[0,-.785,.035],metal,leg);
  arms.push(arm);legs.push(leg);
 }
 for(const [x,y,w,h] of [[-.34,1.59,.17,.15],[-.25,1.46,.08,.17],[-.18,1.36,.15,.07],[-.07,1.28,.06,.15],[.35,1.68,.11,.12]])
  p([w,h,.018],[x,y,.27],green);
 mesh.userData.qcGolemArms=arms;mesh.userData.qcGolemLegs=legs;return mesh;
}
const qcGolemNear=(a,b,r=QC_GOLEM_RADIUS)=>Math.abs(a[1]-b[1])<=8&&Math.hypot(a[0]-b[0],a[2]-b[2])<=r;
function qcGolemHome(value){
 return Array.isArray(value)&&value.length===3&&value.every(Number.isFinite)&&inside(...value.map(Math.floor))?value.slice():null;
}
function qcGolemSpace(x,y,z,ignore=null){
 const r=.69;
 if(x<r||z<r||x>N-r||z>N-r||y<MIN_Y||y+2.4>=H)return false;
 for(let a=Math.floor(x-r);a<=Math.floor(x+r);a++)for(let b=Math.floor(z-r);b<=Math.floor(z+r);b++)
  for(let h=Math.floor(y+.002);h<=Math.floor(y+2.398);h++){
   const block=get(a,h,b);
   if((qcSolid(block)||isLava(block))&&!ignore?.has(idx(a,h,b)))return false;
  }
 return true;
}
function qcGolemSupport(x,y,z){const id=get(Math.floor(x),Math.floor(y-.01),Math.floor(z));return qcSolid(id)&&!isLava(id)&&!FENCE.has(id);}
function qcGolemRestore(save){
 qcGolemScan=0;qcGolemCooldowns.length=0;
 for(const row of Array.isArray(save?.qcGolemCooldowns)?save.qcGolemCooldowns.slice(0,48):[]){
  const home=qcGolemHome(row?.p);
  if(home&&Number.isFinite(row.t)&&row.t>0)qcGolemCooldowns.push({p:home,t:Math.min(QC_GOLEM_COOLDOWN,row.t)});
 }
}
function qcGolemDeath(m){
 if(!m.qcGolemHome)return;
 qcGolemCooldowns.push({p:m.qcGolemHome.slice(),t:QC_GOLEM_COOLDOWN});
 if(qcGolemCooldowns.length>48)qcGolemCooldowns.shift();
 dirty=true;
}
function qcGolemNaturalTick(dt){
 for(let i=qcGolemCooldowns.length-1;i>=0;i--)if((qcGolemCooldowns[i].t-=dt)<=0)qcGolemCooldowns.splice(i,1);
 if(qcMobDim()!=='overworld'||gamerules.doMobSpawning===false)return;
 if((qcGolemScan-=dt)>0)return;
 qcGolemScan=5;
 const villagers=mobs.filter(m=>m.kind==='villager'&&!m.dead&&m.hp>0);
 if(villagers.length<5)return;
 const live=mobs.filter(m=>m.qcType==='iron_golem'&&m.qcGolemHome);
 const centers=(typeof qcVillageSites==='undefined'?[]:qcVillageSites).map(site=>site.center);
 for(const m of villagers)if(!centers.some(home=>qcGolemNear(home,[m.x,m.y,m.z],12)))centers.push([m.x,m.y,m.z]);
 for(const home of centers){
  if(live.some(m=>qcGolemNear(home,m.qcGolemHome,19))||qcGolemCooldowns.some(row=>qcGolemNear(home,row.p,19)))continue;
  if(villagers.filter(m=>qcGolemNear(home,[m.x,m.y,m.z],12)).length<5)continue;
  if(Math.hypot(P.x-home[0],P.z-home[2])>40)continue;
  for(let i=0;i<44;i++){
   const a=i*2.39996,r=3+i%7,x=Math.floor(home[0]+Math.cos(a)*r)+.5,z=Math.floor(home[2]+Math.sin(a)*r)+.5;
   for(const dy of [0,1,-1,2,-2,3,-3]){
    const y=Math.floor(home[1])+dy;
    if(!qcGolemSupport(x,y,z)||!qcGolemSpace(x,y,z)||isWater(get(x|0,y,z|0)))continue;
    if(mobs.some(m=>m.hp>0&&!m.dead&&Math.abs(m.y-y)<1.6&&Math.hypot(m.x-x,m.z-z)<.9))continue;
    const golem=qcAddMob('iron_golem',[x,y,z],{naturalSpawn:true,qcGolemHome:home});
    if(golem){dirty=true;return}
   }
  }
 }
}
function qcGolemCheckBuild(x,y,z){
 const pumpkin=get(x,y,z);
 if(pumpkin!==QC_PUMPKIN&&qcFruitFacings.get(pumpkin)?.base!==QC_CARVED_PUMPKIN)return false;
 if(get(x,y-1,z)!==QC_IRON_BLOCK||get(x,y-2,z)!==QC_IRON_BLOCK)return false;
 for(const [dx,dz] of [[1,0],[0,1]]){
  if(get(x+dx,y-1,z+dz)!==QC_IRON_BLOCK||get(x-dx,y-1,z-dz)!==QC_IRON_BLOCK)continue;
  const cells=[[x,y,z],[x,y-1,z],[x,y-2,z],[x+dx,y-1,z+dz],[x-dx,y-1,z-dz]];
  const pos=[x+.5,y-2,z+.5],clear=new Set(cells.map(p=>idx(...p)));
  if(!qcGolemSpace(...pos,clear))continue;
  const golem=qcAddMob('iron_golem',pos,{hp:QC_TYPES.iron_golem.hp});
  if(!golem)return false;
  for(const cell of cells)setBlock(...cell,0,true);
  spawnParticles(x,y-1.2,z,'#d4d0ba',12);dirty=true;return true;
 }
 return false;
}
function qcGolemProvoke(m,seconds,player){
 m.qcGolemAnger=Math.max(m.qcGolemAnger||0,seconds);
 m.qcGolemAggressor=player??(typeof qc15Shooter==='function'?qc15Shooter():null);
}
function qcGolemPlayer(m){
 if(!(m.qcGolemAnger>0))return null;
 const id=m.qcGolemAggressor,room=typeof qc15Room==='undefined'?null:qc15Room;
 if(!id||id===room?.id)return gameMode==='survival'&&P.hp>0?{x:P.x,y:P.y,z:P.z,player:true}:null;
 if(!room?.host||!qc15Roster.some(row=>row.id===id&&row.ready))return null;
 const account=room.accounts.get(id);
 if(!account||account.hp<=0||qc15AccountMode(account,room)!=='survival')return null;
 const [x,y,z]=account.p;return {x,y,z,player:true,account,id};
}
function qcGolemLine(m,target){
 const dx=target.x-m.x,dz=target.z-m.z,dy=(target.y+.85)-(m.y+1.38),d=Math.hypot(dx,dy,dz),steps=Math.ceil(d/.27);
 for(let i=1;i<steps;i++){const t=i/steps;if(qcSolid(get(Math.floor(m.x+t*dx),Math.floor(m.y+1.38+t*dy),Math.floor(m.z+t*dz))))return false;}
 return true;
}
function qcGolemHostile(target){return target.hp>0&&!target.dead&&target.hostile&&(!QC_TYPES[target.qcType]?.neutral||target.anger>0);}
function qcGolemAttack(m,target){
 const damage=8+Math.floor(Math.random()*5),impact={x:m.x,z:m.z,power:4.4,lift:3.25};
 m.cd=1.3;m.qcGolemSwing=.42;
 if(target.player){
  if(!target.account)damagePlayer(damage,false,impact,null,m);
  else{
   qc15WithPlayer(target.account,()=>damagePlayer(damage,false,impact,null,m));
   qc15SendInventory(target.id,target.account);
  }
 }else{
  target.hp-=qcMitigateDamage(target,damage);qcMarkMobHurt(target,.35);
  const dx=target.x-m.x,dz=target.z-m.z,len=Math.max(.1,Math.hypot(dx,dz));
  target.qcKnockX=dx/len*4.7;target.qcKnockZ=dz/len*4.7;target.vy=Math.max(target.vy||0,2.6);
  if(target.hp<=0)target.dead=.45;
  qcMobAttackSound(m);
 }
 dirty=true;
}
function qcGolemUpdate(m,dt){
 m.qcGolemAnger=Math.max(0,(m.qcGolemAnger||0)-dt);
 m.qcGolemSwing=Math.max(0,(m.qcGolemSwing||0)-dt);
 const player=qcGolemPlayer(m),distance=t=>Math.hypot(t.x-m.x,t.y-m.y,t.z-m.z);
 let target=player&&distance(player)<17?player:null;
 if(!target){
  if((m.qcGolemTargetScan=(m.qcGolemTargetScan||0)-dt)<=0){
   m.qcGolemTargetScan=.22;let nearest=14;m.qcGolemTarget=null;
   for(const foe of mobs){if(!qcGolemHostile(foe))continue;const d=distance(foe);
    if(d<nearest&&Math.abs(foe.y-m.y)<3&&qcGolemLine(m,foe)){nearest=d;m.qcGolemTarget=foe;}
   }
  }
  if(m.qcGolemTarget&&qcGolemHostile(m.qcGolemTarget)&&distance(m.qcGolemTarget)<16)target=m.qcGolemTarget;
 }
 if(!target&&(m.wander-=dt)<=0){
  m.wander=2+Math.random()*4;m.qcGolemWalk=Math.random()<.66;
  const home=m.qcGolemHome??m.home;
  m.yaw=Math.hypot(m.x-home[0],m.z-home[2])>10?Math.atan2(home[0]-m.x,home[2]-m.z):m.yaw+(Math.random()-.5)*3;
 }
 let walking=!target&&m.qcGolemWalk;
 if(target){
  m.yaw=Math.atan2(target.x-m.x,target.z-m.z);
  const melee=distance(target)<(target.player?2.05:2.15)&&Math.abs(m.y-target.y)<1.8&&qcGolemLine(m,target);
  walking=!melee;
  if(melee&&m.cd<=0)qcGolemAttack(m,target);
  if(melee&&!target.player&&!target.dead&&distance(target)<1.7&&(m.qcGolemCounter=(m.qcGolemCounter||0)-dt)<=0){
   m.qcGolemCounter=1.2;const amount=QC_TYPES[target.qcType]?.hit??2;
   m.hp-=qcMitigateDamage(m,amount);qcMarkMobHurt(m,.28);if(m.hp<=0)m.dead=.45;
  }
 }
 if(walking){
  const speed=(target?2.0:1.08)*dt*qcMobElixirSpeed(m),dx=Math.sin(m.yaw)*speed,dz=Math.cos(m.yaw)*speed;
  const nx=m.x+dx,nz=m.z+dz;
  if(qcGolemSpace(nx,m.y,nz)&&(qcGolemSupport(nx,m.y,nz)||qcGolemSupport(nx,m.y-1,nz))){m.x=nx;m.z=nz}
  else if(qcGolemSupport(nx,m.y+1,nz)&&qcGolemSpace(nx,m.y+1,nz)){m.x=nx;m.z=nz;m.y+=1;m.vy=0}
  else{walking=false;m.wander=0;}
 }
 m.vy=Math.max(-12,m.vy-18*dt);
 const y=m.y+m.vy*dt;
 if(qcGolemSpace(m.x,y,m.z))m.y=y;
 else{if(m.vy<0&&qcGolemSpace(m.x,Math.floor(m.y+.01),m.z))m.y=Math.floor(m.y+.01);m.vy=0;}
 m.phase+=dt*(walking?7:2);
 const swing=walking?Math.sin(m.phase)*.31:0,attack=m.qcGolemSwing>0?Math.sin((m.qcGolemSwing/.42)*Math.PI)*1.38:0;
 const {qcGolemArms:arms,qcGolemLegs:legs}=m.mesh.userData;
 for(let i=0;i<2;i++){arms[i].rotation.x=(i?-swing:swing)-attack;legs[i].rotation.x=i?swing:-swing;}
 m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
}
