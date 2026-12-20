'use strict';
/* Resident AI. No timers outside the simulation and no terrain or save-ID changes. */
// 9010 and 9011 are saved smooth-stone stair orientations. Never remap them.
const QC_VILLAGER_LIMIT=20,QC_VILLAGER_EGG=15361,QC_ZOMBIE_VILLAGER_EGG=15362,QC_VILLAGER_CURE_MS=12000;
const QC_VILLAGE_ROLES=Object.freeze({farmer:0x89733b,smith:0x4d535d,librarian:0xa24543,cartographer:0x527f74,mason:0x86635a,brewer:0x71568b,unemployed:0x907051,nitwit:0x448541});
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
const qcVillageOpenedDoors=new Map();
let qcVillageDoorWorld=null,qcVillageDoorWriting=false,qcVillageDoorElapsed=0;
function qcVillageDoorPair([x,y,z]){
 const low=get(x,y,z),high=get(x,y+1,z),lo=QC_PANEL_FORMS.get(low),hi=QC_PANEL_FORMS.get(high);
 if(lo?.door&&!lo.upper&&lo.metal===-1&&hi?.door&&hi.upper&&hi.base===lo.base&&hi.dir===lo.dir&&hi.open===lo.open)
  return {open:lo.open,closed:[lo.base+lo.dir,lo.base+lo.dir+4],opened:[lo.base+lo.dir+8,lo.base+lo.dir+12]};
 if(!DOOR.has(low)||!DOOR.has(high)||qcLegacyDoorBottom(x,y,z,low)!==y||qcLegacyDoorMateY(x,y,z,low)!==y+1)return null;
 const closed=DOOR_CLOSED.has(low)?low:canonical(low);
 if(DOOR_OPEN.get(closed)!==low&&low!==closed)return null;
 const opened=DOOR_OPEN.get(closed);
 if(!opened||![closed,opened].includes(high))return null;
 return {open:low===opened&&high===opened,owned:low===closed&&high===closed,closed:[closed,closed],opened:[opened,opened]};
}
function qcVillageDoorEdited(x,y,z){
 if(qcVillageDoorWriting||qcVillageDoorWorld!==data||!qcVillageOpenedDoors.size)return;
 qcVillageOpenedDoors.delete(idx(x,y,z));
 if(inside(x,y-1,z))qcVillageOpenedDoors.delete(idx(x,y-1,z));
}
function qcVillageDoorWrite([x,y,z],pair){
 qcVillageDoorWriting=true;
 try{setBlock(x,y,z,pair[0],true);setBlock(x,y+1,z,pair[1],true);}
 finally{qcVillageDoorWriting=false}
 if(Math.hypot(P.x-x-.5,P.y-y,P.z-z-.5)<9)sfx('plc',{x:x+.5,y:y+.5,z:z+.5});
}
function qcVillageDoorOpen(p){
 const found=qcVillageDoorPair(p);
 if(!found||found.open)return true;
 const [x,y,z]=p,key=idx(...p);
 if(qcVillageOpenedDoors.size>=128&&!qcVillageOpenedDoors.has(key))return false;
 qcVillageDoorWrite(p,found.opened);
 if(get(...p)!==found.opened[0]||get(x,y+1,z)!==found.opened[1])return false;
 // Leave any already mixed legacy pair alone after repairing it. A clean
 // player-opened pair is never registered in the first place.
 if(found.owned!==false)qcVillageOpenedDoors.set(key,{p,opened:found.opened,closed:found.closed,clear:0});
 return true;
}
function qcVillageDoorOccupied([x,y,z]){
 const touches=(a,b,c,w=.38,h=1.8)=>a+w>x&&a-w<x+1&&c+w>z&&c-w<z+1&&b+h>y&&b<y+2;
 if(P.hp>0&&touches(P.x,P.y,P.z,.43))return true;
 if(typeof qc15Room!=='undefined'&&qc15Room?.host)
  for(const a of qc15Room.accounts.values())if(a.hp>0&&a.p&&touches(a.p[0],a.p[1],a.p[2],.43))return true;
 return mobs.some(m=>!m.dead&&m.hp>0&&touches(m.x,m.y,m.z,Math.max(.39,QC_TYPES[m.qcType]?.r??0),QC_TYPES[m.qcType]?.h??1.8));
}
function qcVillageDoorTick(dt){
 if(qcVillageDoorWorld!==data){qcVillageDoorWorld=data;qcVillageOpenedDoors.clear();qcVillageDoorElapsed=0;return}
 if(!qcVillageOpenedDoors.size)return;
 qcVillageDoorElapsed+=dt;if(qcVillageDoorElapsed<.12)return;
 const passed=qcVillageDoorElapsed;qcVillageDoorElapsed=0;
 for(const [key,row] of qcVillageOpenedDoors){
  const [x,y,z]=row.p;
  if(get(x,y,z)!==row.opened[0]||get(x,y+1,z)!==row.opened[1]){qcVillageOpenedDoors.delete(key);continue}
  if(qcVillageDoorOccupied(row.p)){row.clear=0;continue}
  row.clear+=passed;
  if(row.clear>=.65){qcVillageOpenedDoors.delete(key);qcVillageDoorWrite(row.p,row.closed)}
 }
}
function qcVillageFeet(x,y,z){
 if(!inside(x,y+1,z)||!inside(x,y-1,z))return false;
 const low=get(x,y,z),high=get(x,y+1,z),floor=get(x,y-1,z);
 if(!qcSolid(floor)||isLava(floor)||QC_SPIKES.has(floor)||floor===QC_POWDER_SNOW)return false;
 if(DOOR.has(low)||QC_PANEL_FORMS.get(low)?.door)return !!qcVillageDoorPair([x,y,z]);
 return [low,high].every(id=>!qcSolid(id)&&!isLava(id)&&!isWater(id)&&!QC_SPIKES.has(id)&&id!==QC_POWDER_SNOW);
}
function qcVillagerModel(role,zombified=false){
 const mesh=new THREE.Group(),skin=zombified?0x739653:0xb88562,cloth=zombified?0x564038:QC_VILLAGE_ROLES[role],dark=0x3a302a;
 const p=(parent,size,position,color)=>qcPiece(parent,size,position,color);
 p(mesh,[.46,.52,.38],[0,1.51,0],skin);
 p(mesh,[.15,.175,.155],[0,1.42,.235],zombified?0x62764b:0xb77558);
 p(mesh,[.32,.052,.026],[0,1.61,.201],0x5d4331);
 for(const side of [-1,1]){
  p(mesh,[.095,.061,.027],[.105*side,1.53,.201],0xe9ddc6);
  p(mesh,[.045,.06,.029],[.101*side,1.53,.216],zombified?0xae4938:0x3f735a);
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
 if(role==='farmer'){
  p(mesh,[.67,.066,.58],[0,1.752,0],0xdcb564);
  p(mesh,[.47,.13,.41],[0,1.819,0],0xc79747);
  p(mesh,[.48,.039,.42],[0,1.783,0],0x8f622d);
 }
 if(role==='smith')p(mesh,[.39,.40,.055],[0,.95,.199],0x59483d);
 if(role==='librarian')p(mesh,[.33,.058,.029],[0,1.526,.232],0x4e3f37);
 if(role==='brewer'){
  p(mesh,[.35,.30,.053],[0,.94,.198],0x49384f);
  p(mesh,[.09,.15,.074],[.125,.83,.232],0x92cee2);
 }
 if(role==='mason')p(mesh,[.38,.39,.054],[0,.94,.20],0x726663);
 if(role==='cartographer')p(mesh,[.13,.115,.05],[.14,.87,.208],0xcbb689);
 return mesh;
}
function qcVillageSpawnRole(random=Math.random){return random()<.08?'nitwit':'unemployed'}
function qcVillageEgg(id,x,y,z,saved){
 const zombie=id===QC_ZOMBIE_VILLAGER_EGG,role=zombie?'unemployed':qcVillageSpawnRole();
 if(!saved&&(qcSolid(get(Math.floor(x),Math.floor(y),Math.floor(z)))||
    qcSolid(get(Math.floor(x),Math.floor(y+1),Math.floor(z)))))return false;
 const key=saved?.qcVillageId||'resident-'+(globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+'-'+Date.now());
 return !!(zombie?qcAddZombieVillager:qcAddVillager)({...saved,qcVillageId:key,qcProfession:saved?.qcProfession||role,p:[x,y,z]});
}
function qcAddZombieVillager(row){return !qc15Peaceful()&&qcAddVillager(row,true)||null}
function qcAddVillager(row,zombified=false){
 if(!row||!qcVillageValidId(row.qcVillageId)||!qcVillageRole(row.qcProfession))return null;
 const count=mobs.reduce((n,m)=>n+Number(m.kind==='villager'||m.kind==='zombie-villager'),0);
 if(count>=QC_VILLAGER_LIMIT||mobs.some(m=>m.qcVillageId===row.qcVillageId))return null;
 const pos=Array.isArray(row.p)?row.p:[row.x,row.y,row.z],valid=point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)&&inside(...point.map(Math.floor));
 if(!valid(pos))return null;
 const [x,y,z]=pos,home=valid(row.home)?row.home.slice():pos.slice(),work=valid(row.work)?row.work.slice():home.slice();
 const kind=zombified?'zombie-villager':'villager';
 const mesh=qcVillagerModel(row.qcProfession,zombified),yaw=Number.isFinite(row.yaw)?row.yaw:0;
 mesh.position.set(x,y,z);mesh.rotation.y=yaw;scene.add(mesh);
 const m={kind,qcType:kind,mesh,x,y,z,yaw,vx:0,vy:0,vz:0,phase:0,hp:clamp(row.hp,1,20,20),
  home,work,qcVillageId:row.qcVillageId,qcProfession:row.qcProfession,qcTradeStocks:QCVillageTrade.normalizeStocks(row.qcProfession,row.qcTradeStocks),
  hostile:zombified,drop:zombified?16:0,cooldown:0,qcWalkPhase:0,qcPath:[],qcPathIndex:0,qcVillageState:'',
  qcVillageJob:Array.isArray(row.qcVillageJob)&&row.qcVillageJob.length===3&&row.qcVillageJob.every(Number.isInteger)?row.qcVillageJob.slice():null,
  qcCured:row.qcCured===true,qcCureAt:zombified&&Number.isFinite(row.qcCureAt)?clamp(row.qcCureAt,0,Date.now()+QC_VILLAGER_CURE_MS,0):0,
  qcVillageFedUntil:zombified?0:clamp(row.qcVillageFedUntil,0,Date.now()+60000,0),qcVillageBreedUntil:zombified?0:clamp(row.qcVillageBreedUntil,0,Date.now()+60000,0),
  qcVillageCropStock:qcVillageReadCropStock(!zombified&&row.qcVillageCropStock),
  qcVillageReplant:!zombified&&row.qcProfession==='farmer'?qcVillageReplantState(row.qcVillageReplant):null,
  qcVillageSurplus:zombified?0:Math.min(16,Math.max(0,Number(row.qcVillageSurplus)||0))|0,
  qcVillagerJobWait:.7+Math.random()*.4,cd:0,pet:0,anger:0,wander:0};
 qcRestoreBreedState(m,row);
 if(zombified)qcLoadElixirState(m,row.elixirs,QC_MOB_ELIXIRS);
 mobs.push(m);return m;
}
function qcVillageSave(){
 const residents=mobs.filter(m=>(m.kind==='villager'||m.kind==='zombie-villager')&&!m.dead&&m.hp>0).slice(0,QC_VILLAGER_LIMIT);
 if(!residents.length&&(qcMobDim()!=='overworld'||generatorVersion<15))return undefined;
 return residents.map(m=>({
  kind:m.kind,qcVillageId:m.qcVillageId,qcProfession:m.qcProfession,qcTradeStocks:m.qcTradeStocks.slice(),qcVillageJob:m.qcVillageJob,
  p:m.qcVillageSleeping&&m.qcVillageBerth?[m.qcVillageBerth.approach[0]+.5,m.qcVillageBerth.approach[1],m.qcVillageBerth.approach[2]+.5]:[m.x,m.y,m.z],home:m.home,work:m.work,hp:m.hp,yaw:m.qcVillageSleeping?m.qcVillageAwakeYaw:m.yaw,qcCured:m.qcCured||undefined,qcCureAt:m.qcCureAt||undefined,
  qcBabyUntil:m.qcBabyUntil||undefined,qcVillageFedUntil:m.qcVillageFedUntil||undefined,qcVillageBreedUntil:m.qcVillageBreedUntil||undefined,qcVillageSurplus:m.qcVillageSurplus||undefined,
  qcVillageCropStock:Object.keys(m.qcVillageCropStock).length?m.qcVillageCropStock:undefined,qcVillageReplant:m.qcVillageReplant||undefined,
  elixirs:m.kind==='zombie-villager'?qcElixirState(m,QC_MOB_ELIXIRS):undefined
 }));
}
function qcRestoreVillagers(save){
 if(typeof qc15Guest==='function'&&qc15Guest())return;
 if(Array.isArray(save?.qcVillagers)){
  for(const row of save.qcVillagers.slice(0,QC_VILLAGER_LIMIT))if(row)(row.kind==='zombie-villager'?qcAddZombieVillager:qcAddVillager)(row);
  return;
 }
 if(qcMobDim()!=='overworld'||generatorVersion<15)return;
 if(generatorVersion>=16&&typeof qcIglooVillagers!=='undefined')for(const igloo of qcIglooVillagers)
  (igloo.kind==='villager'?qcAddVillager:qcAddZombieVillager)({qcVillageId:igloo.id,qcProfession:'unemployed',p:igloo.p});
 for(const site of qcVillageSites)for(const [i,house] of site.houses.entries()){
  const home=house.home;
  const farm=house.role==='farmer'?site.farm:null;
  qcAddVillager({qcVillageId:site.id+'-'+i,qcProfession:house.role,p:[home[0]+.5,home[1],home[2]+.5],home,work:farm?.approach||house.work,qcVillageJob:farm?.composter||house.job});
  if(house.mason){
   const {home,work,job}=house.mason;
   qcAddVillager({qcVillageId:site.id+'-mason',qcProfession:'mason',p:[home[0]+.5,home[1],home[2]+.5],home,work,qcVillageJob:job});
  }
 }
}
function qcVillageWorkRole(id){
 if(id===QC_COMPOSTER||qcCompostBlock(id))return 'farmer';
 if(id===QC15_BLAST_FURNACE||id===453)return 'smith';
 if(id===QC15_LECTERN)return 'librarian';
 if(id===29)return 'cartographer';
 if(id===QC_STONECUTTER)return 'mason';
 if(id===QC_BREWER)return 'brewer';
 return '';
}
function qcSetVillageModel(m){
 const old=m.mesh,mesh=qcVillagerModel(m.qcProfession,m.kind==='zombie-villager');
 if(m.qcNameSprite){old.remove(m.qcNameSprite);mesh.add(m.qcNameSprite)}
 disposeMesh(old);mesh.position.set(m.x,m.y,m.z);mesh.rotation.y=m.yaw;scene.add(mesh);m.mesh=mesh;
 m.qcVisualAgeScale=1;qcSizeBreedingMob(m);
}
function qcVillageFindWork(m,x,y,z){
 if(m.qcProfession!=='unemployed')return false;
 const candidates=[];
 for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++)for(let dy=-2;dy<=2;dy++){
  const a=x+dx,b=y+dy,c=z+dz,role=qcVillageWorkRole(get(a,b,c));
  if(role&&inside(a,b,c))candidates.push({p:[a,b,c],role,dist:dx*dx+dy*dy+dz*dz});
 }
 candidates.sort((a,b)=>a.dist-b.dist);
 for(const {p,role} of candidates.slice(0,10)){
  if(mobs.some(other=>other!==m&&!other.dead&&other.qcVillageJob?.every((part,index)=>part===p[index])))continue;
  for(const [dx,dz] of QC_VILLAGE_STEPS){
   const place=[p[0]+dx,p[1],p[2]+dz];
   if(!qcVillageFeet(...place))continue;
   const path=qcVillagePath([x,y,z],place,qcVillageFeet,100);
   if(!(path.at(-1)||[x,y,z]).every((part,index)=>part===place[index]))continue;
   m.qcProfession=role;m.qcVillageJob=p;m.work=place;m.qcPath=path;m.qcPathIndex=0;
   m.qcTradeStocks=QCVillageTrade.normalizeStocks(role,null);m.qcVillageState='work';
   qcSetVillageModel(m);dirty=true;return true;
  }
 }
 return false;
}
function qcTryCureZombieVillager(m,item){
 if(m?.kind!=='zombie-villager'||m.dead||m.hp<=0||m.qcCureAt>0||item!==QC_GOLD_APPLE||gameMode==='spectator')return false;
 if(!qcEffectTime(m,'weakness'))return false;
 if(gameMode!=='creative'){
  const stack=qcHeldStack(item);
  if(!(P.inv[item]>0)||!(qcStackList(item)[stack]>0))return false;
  qcTakeInvStack(item,stack,1);
 }
 m.qcCureAt=Date.now()+QC_VILLAGER_CURE_MS;m.vx=m.vy=m.vz=0;
 dirty=true;if(!qc15Remote()){renderBar();sfx('click')}return true;
}
function qcStepZombieVillageCure(m,dt){
 if(!m.qcCureAt)return false;
 if(Date.now()<m.qcCureAt){
  m.mesh.rotation.y=m.yaw+Math.sin(Date.now()*.075)*.07;
  if(Math.random()<dt*1.5)spawnParticles(m.x-.5,m.y+.6,m.z-.5,'#d790e9',2);
  return true;
 }
 m.kind=m.qcType='villager';m.hostile=false;m.drop=0;m.hp=20;m.qcCured=true;m.qcCureAt=0;m.qcWeakness=0;
 if(m.qcEffectsMeta)delete m.qcEffectsMeta.weakness;
 m.qcVillageJob=null;m.qcVillageState='';m.home=[m.x,m.y,m.z];m.work=m.home.slice();
 m.qcTradeStocks=QCVillageTrade.normalizeStocks(m.qcProfession,m.qcTradeStocks);
 qcSetVillageModel(m);dirty=true;sfx('click');return true;
}
const qcVillageSameCell=(a,b)=>!!a&&!!b&&a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2];
function qcVillageBed(foot){
 const [x,y,z]=foot;
 if(!inside(x,y+1,z)||get(x,y,z)!==48)return null;
 const head=qc15BedPair(foot,48);
 if(!inside(head[0],head[1]+1,head[2])||get(...head)!==116||!qcVillageSameCell(qc15BedPair(head,116),foot))return null;
 for(const [a,b,c] of [foot,head]){
  const above=get(a,b+1,c),support=get(a,b-1,c);
  if(qcSolid(above)||isWater(above)||isLava(above)||!qcSolid(support)||isLava(support))return null;
 }
 return {foot,head,key:idx(x,y,z)};
}
function qcVillageBedTaken(bed,resident){
 return mobs.some(m=>m!==resident&&m.kind==='villager'&&!m.dead&&m.hp>0&&m.qcVillageBerth?.key===bed.key)||qcVillagePlayerBedTaken(bed);
}
function qcVillagePlayerBedTaken(bed){
 if(qcVillageSameCell(qc15Sleeping?.foot,bed.foot))return true;
 if(typeof qc15Room!=='undefined'&&qc15Room?.host)
  for(const a of qc15Room.accounts.values())if(qcVillageSameCell(a.bed?.p,bed.foot))return true;
 return false;
}
const qcVillageDoorAt=id=>DOOR.has(id)||QC_PANEL_FORMS.get(id)?.door===true;
function qcVillageBedNeighbors(bed){
 const result=[];
 for(const [x,y,z] of [bed.foot,bed.head])for(const [dx,dz] of QC_VILLAGE_STEPS){
  const cell=[x+dx,y,z+dz],id=get(...cell);
  if(id!==48&&id!==116&&!qcVillageDoorAt(id)&&qcVillageFeet(...cell)&&!result.some(p=>qcVillageSameCell(p,cell)))result.push(cell);
 }
 return result;
}
function qcVillageFindBed(m,start){
 const home=m.home.map(Math.floor),seen=new Set(),candidates=[];
 for(const center of [home,start])for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++)for(let dy=-2;dy<=2;dy++){
  if(Math.abs(dx)+Math.abs(dz)>8)continue;
  const [x,y,z]=center,foot=[x+dx,y+dy,z+dz];
  if(get(...foot)!==48)continue;
  const bed=qcVillageBed(foot);
  if(!bed||seen.has(bed.key)||qcVillageBedTaken(bed,m))continue;
  seen.add(bed.key);
  const distance=([a,b,c])=>Math.abs(a-foot[0])+Math.abs(b-foot[1])*3+Math.abs(c-foot[2]);
  candidates.push({bed,score:distance(home)*1.4+distance(start)});
 }
 candidates.sort((a,b)=>a.score-b.score||a.bed.key-b.bed.key);
 for(const {bed} of candidates.slice(0,6)){
  for(const approach of qcVillageBedNeighbors(bed)){
   const path=qcVillagePath(start,approach,qcVillageFeet,120);
   if(!qcVillageSameCell(path.at(-1)||start,approach))continue;
   m.qcPath=path;m.qcPathIndex=0;
   return {...bed,approach};
  }
 }
 return null;
}
function qcVillageRenderPose(m,sleeping){
 m.mesh.position.set(m.x,m.y,m.z);
 m.mesh.rotation.set(sleeping?-Math.PI/2:0,m.yaw,0,'YXZ');
 if(sleeping)for(const leg of m.mesh.userData.qcVillagerLegs||[])leg.rotation.x=0;
}
function qcVillageWake(m){
 const berth=m.qcVillageBerth;
 if(m.qcVillageSleeping){
  const approach=berth?.approach,home=m.home.map(Math.floor);
  const safeCell=p=>p&&qcVillageFeet(...p)&&!qcVillageDoorAt(get(...p));
  const beside=safeCell(approach)?approach:(berth?qcVillageBedNeighbors(berth)[0]:null)||(safeCell(home)?home:null);
  if(beside){m.x=beside[0]+.5;m.y=beside[1];m.z=beside[2]+.5}
  m.yaw=m.qcVillageAwakeYaw||0;m.qcVillageSleeping=false;
  qcVillageRenderPose(m,false);
 }
 m.qcVillageBerth=null;m.qcPath=[];m.qcPathIndex=0;m.cooldown=0;
}
function qcVillageReleaseBedForPlayer(foot){
 if(typeof mobs==='undefined')return;
 for(const m of mobs)if(m.kind==='villager'&&qcVillageSameCell(m.qcVillageBerth?.foot,foot))qcVillageWake(m);
}
function qcVillageLieDown(m,bed){
 const [x,y,z]=bed.foot,[hx,,hz]=bed.head,dx=hx-x,dz=hz-z;
 m.qcVillageAwakeYaw=m.yaw;m.yaw=Math.atan2(-dx,-dz);
 m.x=x+.5-.35*dx;m.y=y+.63;m.z=z+.5-.35*dz;m.vx=m.vy=m.vz=0;m.qcVillageSleeping=true;
 qcVillageRenderPose(m,true);
}
const qcVillageThreat=m=>mobs.some(o=>o.hostile&&!o.dead&&o.hp>0&&(o.x-m.x)**2+(o.z-m.z)**2<64&&Math.abs(o.y-m.y)<4);
function qcVillageSleepStep(m,dt){
 m.qcVillageBedWait=(m.qcVillageBedWait||0)-dt;
 let berth=m.qcVillageBerth;
 m.qcVillageBedCheck=(m.qcVillageBedCheck||0)-dt;
 if(berth&&(!isNight||m.qcVillageBedCheck<=0&&(qcVillageThreat(m)||!qcVillageBed(berth.foot)||qcVillageBedTaken(berth,m)))){
  qcVillageWake(m);m.qcVillageBedWait=1;berth=null;
 }
 if(m.qcVillageBedCheck<=0)m.qcVillageBedCheck=.2;
 if(m.qcVillageSleeping)return true;
 if(!isNight||qcDimName!=='overworld'||m.qcVillageBedWait>0&&!berth)return false;
 const start=[Math.floor(m.x),Math.ceil(m.y),Math.floor(m.z)];
 if(!berth){
  m.qcVillageBedWait=1.6+Math.random();
  if(qcVillageThreat(m)||!qcVillageFeet(...start))return false;
  berth=m.qcVillageBerth=qcVillageFindBed(m,start);
 }
 if(!berth)return false;
 m.qcVillageState='home';
 const target=berth.approach;
 if(qcVillageSameCell(start,target)&&Math.hypot(m.x-target[0]-.5,m.z-target[2]-.5)<.22){
  qcVillageLieDown(m,berth);return true;
 }
 if(m.qcPathIndex>=m.qcPath.length||!qcVillageFeet(...m.qcPath[m.qcPathIndex])){
  qcVillageWake(m);m.qcVillageBedWait=1;return false;
 }
 return false;
}
const QC_VILLAGE_FED_MS=60000,QC_VILLAGE_BREED_MS=60000;
const qcVillageFood=id=>id===16||id===QC_CARROT||id===QC_POTATO||id===QC_BEET;
const qcVillageCanBreed=(m,now)=>m?.kind==='villager'&&!m.dead&&m.hp>0&&!m.qcVillageSleeping&&!(m.qcBaby>0)&&!(m.qcVillageBreedUntil>now);
const qcVillageFed=(m,now)=>qcVillageCanBreed(m,now)&&m.qcVillageFedUntil>now;
const qcVillageFootCell=m=>(m.qcVillageSleeping?m.qcVillageBerth?.approach:null)||[Math.floor(m.x),Math.floor(m.y+.06),Math.floor(m.z)];
function qcVillageBreedReach(start){
 const queue=[start],seen=new Set([start.join(',')]);
 for(let i=0;i<queue.length&&queue.length<360;i++){
  const [x,y,z]=queue[i];
  for(const [dx,dz] of QC_VILLAGE_STEPS)for(const dy of [0,1,-1]){
   const next=[x+dx,y+dy,z+dz],key=next.join(',');
   if(Math.abs(next[0]-start[0])+Math.abs(next[2]-start[2])>10||Math.abs(next[1]-start[1])>3)break;
   if(seen.has(key)||!qcVillageFeet(...next))continue;
   seen.add(key);queue.push(next);break;
  }
 }
 return seen;
}
function qcVillageSpareBed(m,mate,residents){
 const start=qcVillageFootCell(m),other=qcVillageFootCell(mate),reachable=qcVillageBreedReach(start);
 if(!reachable.has(other.join(',')))return null;
 // Daytime beds are unclaimed; count all reachable residents, not just those sleeping.
 const population=residents.reduce((n,o)=>n+Number(reachable.has(qcVillageFootCell(o).join(','))),0);
 let count=0;const spare=[];
 for(let dx=-7;dx<=7;dx++)for(let dz=-7;dz<=7;dz++)for(let dy=-3;dy<=3;dy++){
  if(Math.abs(dx)+Math.abs(dz)>10)continue;
  const foot=[start[0]+dx,start[1]+dy,start[2]+dz],bed=qcVillageBed(foot);
  if(!bed||qcVillagePlayerBedTaken(bed))continue;
  const approach=qcVillageBedNeighbors(bed).find(p=>reachable.has(p.join(',')));
  if(!approach)continue;
  count++;
  if(!qcVillageBedTaken(bed,null))spare.push({bed,approach,dist:Math.abs(dx)+Math.abs(dz)+Math.abs(dy)*2});
 }
 if(count<=population)return null;
 spare.sort((a,b)=>a.dist-b.dist||a.bed.key-b.bed.key);
 return spare[0]||null;
}
function qcVillageHearts(m){spawnParticles(m.x-.5,m.y+.5,m.z-.5,'#ff5577',7)}
function qcVillageTryBirth(m,now=Date.now()){
 if(qcDimName!=='overworld'||!qcVillageFed(m,now))return false;
 const residents=mobs.filter(o=>o.kind==='villager'&&!o.dead&&o.hp>0);
 if(residents.length>=QC_VILLAGER_LIMIT)return false;
 const mate=residents.find(o=>o!==m&&qcVillageFed(o,now)&&Math.hypot(o.x-m.x,o.y-m.y,o.z-m.z)<6);
 if(!mate)return false;
 const nursery=qcVillageSpareBed(m,mate,residents);
 if(!nursery)return false;
 const [x,y,z]=nursery.approach,uuid=globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+'-'+now;
 const baby=qcAddVillager({qcVillageId:'resident-'+uuid,qcProfession:'unemployed',p:[x+.5,y,z+.5],qcBabyUntil:now+QC_BABY_SECONDS*1000});
 if(!baby)return false;
 for(const parent of [m,mate]){parent.qcVillageFedUntil=0;parent.qcVillageBreedUntil=now+QC_VILLAGE_BREED_MS;qcVillageHearts(parent)}
 qcVillageHearts(baby);dirty=true;return true;
}
function qcVillageFeed(m,item){
 if(!qcVillageFood(item)||gameMode==='spectator'||qcDimName!=='overworld')return false;
 const now=Date.now();
 if(!qcVillageCanBreed(m,now)||m.qcVillageFedUntil>now)return false;
 if(gameMode!=='creative'){
  const stack=qcHeldStack(item);
  if(!(P.inv[item]>0)||!(qcStackList(item)[stack]>0))return false;
  qcTakeInvStack(item,stack,1);
 }
 m.qcVillageFedUntil=now+QC_VILLAGE_FED_MS;dirty=true;qcVillageHearts(m);
 qcVillageTryBirth(m,now);
 if(!qc15Remote()){renderBar();sfx('eat');haptic()}
 return true;
}
function qcVillageWakeFromUse(m){
 if(m?.kind!=='villager'||m.dead||m.hp<=0||!m.qcVillageSleeping)return false;
 qcVillageWake(m);m.qcVillageBedWait=15;return true;
}
// Use the actual top face under the villager, rather than treating slabs and stairs as full blocks.
function qcVillageSupportTop(x,y,z,px,pz,maxTop=Infinity){
 if(!inside(x,y,z))return -Infinity;
 const block=get(x,y,z);
 if(!qcSolid(block))return -Infinity;
 const localX=(px-x)*16,localZ=(pz-z)*16;
 let top=-Infinity;
 for(const box of boxes(x,y,z,block)){
  const surface=y+box[4]/16;
  if(surface<=maxTop&&localX>=box[0]&&localX<=box[3]&&localZ>=box[2]&&localZ<=box[5])top=Math.max(top,surface);
 }
 return top;
}
function qcUpdateVillager(m,dt){
 if((m.qcVillageFedUntil||0)>Date.now()&&(m.qcVillageBreedCheck=(m.qcVillageBreedCheck||0)-dt)<=0){m.qcVillageBreedCheck=1.8;qcVillageTryBirth(m)}
 if(qcVillageSleepStep(m,dt))return;
 m.cooldown-=dt;
 const x=Math.floor(m.x),z=Math.floor(m.z);
 m.vy=Math.max(-12,m.vy-18*dt);
 const fallingY=m.y+m.vy*dt,landingSlack=.065;
 let floor=-Infinity;
 // Sweep downward so a slow frame can't leave the feet stuck above (or under) the floor.
 for(let level=Math.min(H-1,Math.floor(m.y+landingSlack));level>=Math.max(MIN_Y,Math.floor(fallingY-1e-6));level--){
  floor=qcVillageSupportTop(x,level,z,m.x,m.z,m.y+landingSlack);
  if(floor>=fallingY-1e-6)break;
 }
 if(floor<fallingY-1e-6){
  m.y=fallingY;
  if(m.y<MIN_Y+.5){m.hp=0;m.dead=.45}
  m.mesh.position.set(m.x,m.y,m.z);return;
 }
 m.y=floor;m.vy=0;
 // Routes use a cell above the support even when its collision box is only half a block high.
 const y=Math.ceil(m.y);
 if(m.qcProfession==='unemployed'&&!(m.qcBaby>0)&&!isNight&&(m.qcVillagerJobWait-=dt)<=0){
  m.qcVillagerJobWait=2+Math.random();qcVillageFindWork(m,x,y,z);
 }
 const summoned=(m.qcVillageBellUntil||0)>performance.now();
 const threat=m.cooldown<=0?qcVillageThreat(m):m.qcVillageState==='flee';
 const farmGoal=!(summoned||isNight||threat||m.qcVillageBerth)?qcVillageFarmGoal(m,[x,y,z],dt):null;
 if(m.cooldown<=0&&!m.qcVillageBerth){
  const atHome=isNight||threat||summoned, target=atHome?m.home:farmGoal||m.work;
  let goal=target.map(Math.floor);
  if(!atHome&&!farmGoal&&(Math.hypot(m.x-target[0],m.z-target[2])<1.1||Math.random()<.24)){
   const px=goal[0],pz=goal[2];
   for(let i=0;i<10;i++){
    const a=px+(Math.random()*13|0)-6,b=pz+(Math.random()*13|0)-6;
    const height=[0,1,-1,2,-2].find(shift=>qcVillageFeet(a,goal[1]+shift,b));
    if(height!==undefined){goal=[a,goal[1]+height,b];break}
   }
  }
  const state=atHome?(threat?'flee':'home'):farmGoal?'farm':'work';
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
   if(d<.83&&(DOOR.has(get(...next))||QC_PANEL_FORMS.get(get(...next))?.door)&&!qcVillageDoorOpen(next)){
    m.qcPath=[];m.cooldown=0;return;
   }
   if(d<=pace){m.x=next[0]+.5;m.z=next[2]+.5;m.qcPathIndex++;}
   else{m.x+=dx/d*pace;m.z+=dz/d*pace;}
   if(Math.floor(m.x)===next[0]&&Math.floor(m.z)===next[2]){
    const surface=qcVillageSupportTop(next[0],next[1]-1,next[2],m.x,m.z);
    if(Number.isFinite(surface))m.y=surface;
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
    !mobs.some(m=>(m.kind==='villager'||m.kind==='zombie-villager')&&!m.dead))return false;
 const target=aimMob(Math.min(4.5,ray()?.dist??4.5));
 if(target?.kind==='zombie-villager'){
  const off=qcHandItem(false)!==QC_GOLD_APPLE&&qcHandItem(true)===QC_GOLD_APPLE;
  const item=qcHandItem(off);
  if(item!==QC_GOLD_APPLE)return false;
  if(qc15Guest()){qc15Action('villager-cure',{id:target.qcVillageId});return true}
  if(target.qcCureAt>0){addChat(qc13Text('Already curing.','Житель уже лечится.','Селянин вже лікується.','Ya se está curando.'));return true;}
  if(!qcWithOffHand(off,()=>qcTryCureZombieVillager(target,item)))
   addChat(qc13Text('Weaken the zombie villager first.','Сначала ослабь зомби-жителя.','Спочатку ослаб зомбі-селянина.','Debilita primero al aldeano zombi.'));
  return true;
 }
 if(target?.kind!=='villager'||sneakDown())return false;
 if(target.qcVillageSleeping){
  if(qc15Guest())qc15Action('use',{villager:target.qcVillageId,villageVerb:'wake'});else qcVillageWakeFromUse(target);return true;
 }
 const off=!qcVillageFood(qcHandItem(false)),food=qcHandItem(off);
 if(qcVillageFood(food)){
  qcVillagerVocal(target,'greet');
  if(qc15Guest())qc15Action('use',{villager:target.qcVillageId,villageVerb:'feed'});else qcWithOffHand(off,()=>qcVillageFeed(target,food));return true;
 }
 if(target.qcBaby>0){qcVillagerVocal(target,'greet');return true}
 const tradeOpened=qcOpenVillageTrade(target);
 qcVillagerVocal(target,'greet',tradeOpened);
 if(!tradeOpened)addChat(qc13Text('This villager has no trades.','Этот житель пока не торгует.','Цей селянин поки не торгує.','Este aldeano no comercia.'));
 return true;
}
if(typeof globalThis!=='undefined')globalThis.QCVillageLogic=Object.freeze({path:qcVillagePath,spawnRole:qcVillageSpawnRole});
