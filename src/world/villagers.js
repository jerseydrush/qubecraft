'use strict';
/* Resident AI. No timers outside the simulation and no terrain or save-ID changes. */
const QC_VILLAGER_LIMIT=20;
const QC_VILLAGE_ROLES=Object.freeze({farmer:0x89733b,smith:0x4d535d,librarian:0xa24543,cartographer:0x527f74});
const QC_VILLAGE_STEPS=[[1,0],[-1,0],[0,1],[0,-1]];
function qcVillagePath(start,target,walk,limit=140){
 const key=cell=>cell.join(','),cost=cell=>Math.abs(target[0]-cell[0])+Math.abs(target[1]-cell[1])+Math.abs(target[2]-cell[2]);
 const startKey=key(start),open=[[start,0,cost(start)]],came=new Map([[startKey,null]]),nodes=new Map([[startKey,start]]);
 let best=startKey,bestCost=cost(start);
 for(let count=0;open.length&&count<limit;count++){
  let pick=0;for(let i=1;i<open.length;i++)if(open[i][2]<open[pick][2])pick=i;
  const [[x,y,z],steps]=open.splice(pick,1)[0],here=[x,y,z],hereKey=key(here),distance=cost(here);
  if(distance<bestCost){best=hereKey;bestCost=distance}if(distance===0)break;
  for(const [dx,dz] of QC_VILLAGE_STEPS){
   for(const dy of [0,1,-1]){
    const next=[x+dx,y+dy,z+dz],nextKey=key(next);
    if(came.has(nextKey)||!walk(...next))continue;
    nodes.set(nextKey,next);came.set(nextKey,hereKey);
    open.push([next,steps+1,steps+1+cost(next)*1.18]);break;
   }
  }
 }
 const path=[];for(let node=best;node!==startKey&&came.has(node);node=came.get(node))path.push(nodes.get(node));
 return path.reverse();
}
function qcVillageValidId(id){return typeof id==='string'&&/^[a-z0-9-]{1,56}$/.test(id)}
function qcVillageRole(role){return typeof role==='string'&&Object.hasOwn(QC_VILLAGE_ROLES,role)}
function qcVillageDoor(id){
 return id===58||id===60||id===113?DOOR_OPEN.get(id):0;
}
function qcVillageFeet(x,y,z){
 if(!inside(x,y+1,z)||!inside(x,y-1,z))return false;
 const low=get(x,y,z),high=get(x,y+1,z),floor=get(x,y-1,z);
 return qcSolid(floor)&&!isLava(floor)&&!QC_SPIKES.has(floor)&&floor!==QC_POWDER_SNOW&&
  [low,high].every(id=>(!qcSolid(id)||qcVillageDoor(id)||OPEN_DOOR.has(id))&&!isLava(id)&&!isWater(id)&&!QC_SPIKES.has(id)&&id!==QC_POWDER_SNOW);
}
function qcVillagerModel(role){
 const mesh=new THREE.Group(),skin=0xb88562,cloth=QC_VILLAGE_ROLES[role],dark=0x3a302a;
 const p=(parent,size,position,color)=>qcPiece(parent,size,position,color);
 p(mesh,[.46,.52,.38],[0,1.51,0],skin);
 p(mesh,[.15,.175,.155],[0,1.42,.235],0xb77558);
 p(mesh,[.32,.052,.026],[0,1.61,.201],0x5d4331);
 for(const side of [-1,1]){
  p(mesh,[.095,.061,.027],[.105*side,1.53,.201],0xe9ddc6);
  p(mesh,[.045,.06,.029],[.101*side,1.53,.216],0x3f735a);
 }
 p(mesh,[.5,.67,.36],[0,1.02,0],cloth);
 p(mesh,[.47,.31,.34],[0,.59,0],cloth);
 p(mesh,[.51,.10,.375],[0,.77,0],0x594c3d);
 p(mesh,[.09,.099,.026],[0,.77,.195],0xd9a855);
 p(mesh,[.16,.365,.165],[-.19,1.09,.163],cloth).rotation.z=-.58;
 p(mesh,[.16,.365,.165],[.19,1.09,.163],cloth).rotation.z=.58;
 p(mesh,[.285,.115,.158],[0,1.018,.247],skin);
 const legs=[];
 for(const side of [-1,1]){
  const hip=new THREE.Group();hip.position.set(.115*side,.54,0);mesh.add(hip);legs.push(hip);
  p(hip,[.17,.42,.21],[0,-.22,0],dark);
  p(hip,[.19,.13,.315],[0,-.46,.045],0x30241d);
 }
 mesh.userData.qcVillagerLegs=legs;
 if(role==='farmer')p(mesh,[.63,.072,.52],[0,1.755,0],0xd6b363);
 if(role==='smith')p(mesh,[.39,.40,.055],[0,.95,.199],0x59483d);
 if(role==='librarian')p(mesh,[.33,.058,.029],[0,1.526,.232],0x4e3f37);
 if(role==='cartographer')p(mesh,[.13,.115,.05],[.14,.87,.208],0xcbb689);
 return mesh;
}
function qcAddVillager(row){
 if(!row||!qcVillageValidId(row.qcVillageId)||!qcVillageRole(row.qcProfession))return null;
 const count=mobs.reduce((n,m)=>n+Number(m.kind==='villager'),0);
 if(count>=QC_VILLAGER_LIMIT||mobs.some(m=>m.qcVillageId===row.qcVillageId))return null;
 const pos=Array.isArray(row.p)?row.p:[row.x,row.y,row.z],valid=point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)&&inside(...point.map(Math.floor));
 if(!valid(pos))return null;
 const [x,y,z]=pos,home=valid(row.home)?row.home.slice():pos.slice(),work=valid(row.work)?row.work.slice():home.slice();
 const mesh=qcVillagerModel(row.qcProfession),yaw=Number.isFinite(row.yaw)?row.yaw:0;
 mesh.position.set(x,y,z);mesh.rotation.y=yaw;scene.add(mesh);
 const m={kind:'villager',qcType:'villager',mesh,x,y,z,yaw,vx:0,vy:0,vz:0,phase:0,hp:clamp(row.hp,1,20,20),
  home,work,qcVillageId:row.qcVillageId,qcProfession:row.qcProfession,qcTradeStocks:QCVillageTrade.normalizeStocks(row.qcProfession,row.qcTradeStocks),
  hostile:false,drop:0,cooldown:0,qcWalkPhase:0,qcPath:[],qcPathIndex:0,qcVillageState:''};
 mobs.push(m);return m;
}
function qcVillageSave(){
 if(qcMobDim()!=='overworld'||generatorVersion<15)return undefined;
 return mobs.filter(m=>m.kind==='villager'&&!m.dead&&m.hp>0).slice(0,QC_VILLAGER_LIMIT).map(m=>({
  qcVillageId:m.qcVillageId,qcProfession:m.qcProfession,qcTradeStocks:m.qcTradeStocks.slice(),
  p:[m.x,m.y,m.z],home:m.home,work:m.work,hp:m.hp,yaw:m.yaw
 }));
}
function qcRestoreVillagers(save){
 if(typeof qc15Guest==='function'&&qc15Guest())return;
 if(qcMobDim()!=='overworld'||generatorVersion<15||typeof qcVillageSites==='undefined')return;
 if(Array.isArray(save?.qcVillagers)){
  for(const row of save.qcVillagers.slice(0,QC_VILLAGER_LIMIT))qcAddVillager(row);
  return;
 }
 for(const site of qcVillageSites)for(const [i,house] of site.houses.entries()){
  const home=house.home;
  qcAddVillager({qcVillageId:site.id+'-'+i,qcProfession:house.role,p:[home[0]+.5,home[1],home[2]+.5],home,work:house.work});
 }
}
function qcUpdateVillager(m,dt){
 m.cooldown-=dt;
 const x=Math.floor(m.x),z=Math.floor(m.z),y=Math.floor(m.y+.06);
 if(!inside(x,y,z)||!qcSolid(get(x,y-1,z))){
  m.vy=Math.max(-12,m.vy-18*dt);m.y+=m.vy*dt;
  if(m.y<MIN_Y+.5){m.hp=0;m.dead=.45}m.mesh.position.set(m.x,m.y,m.z);
  return;
 }
 m.vy=0;
 if(m.cooldown<=0){
  const threat=mobs.some(o=>o.hostile&&!o.dead&&o.hp>0&&(o.x-m.x)**2+(o.z-m.z)**2<64&&Math.abs(o.y-m.y)<4);
  const atHome=isNight||threat, target=atHome?m.home:m.work;
  let goal=target.map(Math.floor);
  if(!atHome&&(Math.hypot(m.x-target[0],m.z-target[2])<1.1||Math.random()<.24)){
   const px=goal[0],pz=goal[2];
   for(let i=0;i<10;i++){
    const a=px+(Math.random()*13|0)-6,b=pz+(Math.random()*13|0)-6;
    const height=[0,1,-1,2,-2].find(shift=>qcVillageFeet(a,goal[1]+shift,b));
    if(height!==undefined){goal=[a,goal[1]+height,b];break}
   }
  }
  const state=atHome?(threat?'flee':'home'):'work';
  if(state!==m.qcVillageState||m.qcPathIndex>=m.qcPath.length||!m.qcPath.length){
   m.qcPath=qcVillagePath([x,y,z],goal,qcVillageFeet);m.qcPathIndex=0;m.qcVillageState=state;
  }
  m.cooldown=.65+Math.random()*.65;
 }
 const next=m.qcPath[m.qcPathIndex];let stride=0;
 if(next){
  if(!qcVillageFeet(...next)||Math.abs(next[1]-y)>1){m.qcPath=[];m.cooldown=0;}
  else{
   const dx=next[0]+.5-m.x,dz=next[2]+.5-m.z,d=Math.hypot(dx,dz),pace=(m.qcVillageState==='flee'?2.75:1.35)*dt;
   if(d<.8){
    const [doorX,doorY,doorZ]=next,base=get(...next),opened=qcVillageDoor(base);
    if(opened&&get(doorX,doorY+1,doorZ)===base){
     setBlock(doorX,doorY,doorZ,opened);setBlock(doorX,doorY+1,doorZ,opened);
    }
   }
   if(d<=pace){m.x=next[0]+.5;m.z=next[2]+.5;m.y=next[1];m.qcPathIndex++;}
   else{
    m.x+=dx/d*pace;m.z+=dz/d*pace;
    if(Math.floor(m.x)===next[0]&&Math.floor(m.z)===next[2])m.y=next[1];
   }
   if(d>.025)m.yaw=Math.atan2(dx,dz);
   stride=1;m.qcWalkPhase+=dt*9;
  }
 }
 const legs=m.mesh.userData.qcVillagerLegs;
 for(let i=0;i<legs.length;i++)legs[i].rotation.x=stride*Math.sin(m.qcWalkPhase+i*Math.PI)*.5;
 m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
}
function qcTryVillageInteract(){
 if(qcChatOpen()||gameMode==='spectator'||typeof qcOpenVillageTrade!=='function'||qc15Remote()||
    !mobs.some(m=>m.kind==='villager'&&!m.dead))return false;
 const target=aimMob(Math.min(4.5,ray()?.dist??4.5));
 if(target?.kind!=='villager')return false;
 qcOpenVillageTrade(target);return true;
}
if(typeof globalThis!=='undefined')globalThis.QCVillageLogic=Object.freeze({path:qcVillagePath});
