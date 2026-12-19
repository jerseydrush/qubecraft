'use strict';
const QC_CAMPFIRE=13200,QC_CAMPFIRE_OUT=13201,QC_SOUL_CAMPFIRE=13202,QC_SOUL_CAMPFIRE_OUT=13203;
const QC_CAMPFIRE_COOK_SECONDS=60,QC_CAMPFIRE_MAX_JOBS=4,QC_CAMPFIRE_SAVE_LIMIT=1024;
const qcCampfireCooking=new Map(),qcCampfireLitKeys=new Set(),qcCampfireMeats=new Map([[17,105],[341,342],...qcMeatCooked]);
let qcCampfireDamageTime=0,qcCampfireSmokeTime=0;
const qcCampfireId=id=>id>=QC_CAMPFIRE&&id<=QC_SOUL_CAMPFIRE_OUT;
const qcCampfireLit=id=>id===QC_CAMPFIRE||id===QC_SOUL_CAMPFIRE;
const qcCampfireSoul=id=>id===QC_SOUL_CAMPFIRE||id===QC_SOUL_CAMPFIRE_OUT;
const qcCampfireCanonical=id=>qcCampfireSoul(id)?QC_SOUL_CAMPFIRE:QC_CAMPFIRE;
const qcLitCampfireAt=(x,y,z)=>qcCampfireLit(get(x,y,z));
const qcCampfireWood=[1511,1511,1511],qcCampfireLogEnd=1512;
const qcCampfireBeds=[1514,1513,1515,1513];
const qcCampfireShapes=qcCampfireBeds.map(tile=>[
 [1,0,1,15,3,4,qcCampfireWood],[1,0,12,15,3,15,qcCampfireWood],
 [1,3,1,4,5,15,qcCampfireWood],[12,3,1,15,5,15,qcCampfireWood],
 [4,2,4,12,4,12,[tile,tile,1513]]
]);
function qcCampfireBoxes(id){return qcCampfireShapes[id-QC_CAMPFIRE];}
function qcRegisterCampfires(){
 for(const [index,[log]] of QC_WOOD14_VARIANTS.entries())if(log!==QC_BAMBOO_BLOCK){const stripped=8910+index*3;qcCampfireLogItems.push(log,stripped,stripped+1,stripped+2);}

 const variants=[
  [QC_CAMPFIRE,'Campfire','Костёр','Багаття','Hoguera'],
  [QC_CAMPFIRE_OUT,'Campfire','Костёр','Багаття','Hoguera'],
  [QC_SOUL_CAMPFIRE,'Soul Campfire','Костёр душ','Багаття душ','Hoguera de almas'],
  [QC_SOUL_CAMPFIRE_OUT,'Soul Campfire','Костёр душ','Багаття душ','Hoguera de almas'],
 ];
 for(const [id,...names] of variants){T[id]=[qcCampfireBeds[id-QC_CAMPFIRE],1511,1512];SHAPED.add(id);QC_AXE_BLOCKS.add(id);qcNameItem(id,names);}
 const palettes=[
  [1511,'bark',['#392922','#6d4730','#825b3c','#986d47']],
  [qcCampfireLogEnd,'ends',['#452b23','#754333','#b7804e','#d5a569']],
  [1513,'ash',['#262629','#38373a','#4b494b','#686261']],
  [1514,'embers',['#492828','#80332c','#d05628','#ffb24b']],
  [1515,'soul-embers',['#293446','#2d6275','#3899bc','#a4f4ff']],
 ];
 for(const [tile,owner,colors] of palettes){
  if(!qcAtlasClaim(tile,'campfire/'+owner))continue;
  COL[tile]=colors[1];const tx=qcAtlasTileX(tile),ty=qcAtlasPixelY(tile);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const grain=(x*17+y*11+x*y*5)%31;
   const tone=tile===1512?Math.min(3,Math.floor(Math.min(x,y,15-x,15-y)/2)):tile===1511?(y%4===0?0:grain<6?3:grain<15?2:1):grain<9?0:grain<19?1:grain<27?2:3;
   cx.fillStyle=colors[tone];cx.fillRect(tx+x,ty+y,1,1);
  }
 }
 tex.needsUpdate=true;
}
const qcCampfireLogItems=[];
function qcCampfireRecipes(){
 return [
  {out:QC_CAMPFIRE,n:1,req:[[57,3],[33,1],[8,3]]},
  {out:QC_SOUL_CAMPFIRE,n:1,req:[[57,3],[198,1],[8,3]]}
 ];
}
function qcCampfireRecipeOptions(r,id){
 if(!qcCampfireLit(r.out))return null;
 if(id===8)return qcCampfireLogItems;
 if(id===33&&r.out===QC_CAMPFIRE)return [33,QC_CHARCOAL];
 if(id===198&&r.out===QC_SOUL_CAMPFIRE)return [198,QC_SOUL_SOIL];
 return null;
}
function qcCampfireRecipeLabel(r,id){
 if(!qcCampfireLit(r.out))return null;
 if(id===8)return qc13Text('Logs / wood / stems','Брёвна / древесина / стебли','Колоди / деревина / стебла','Troncos / maderas / tallos');
 const options=qcCampfireRecipeOptions(r,id);
 return options?.map(item=>tr().items[item]).join(" / ")??null;
}
function qcCampfireMeshFlame(batch,quad,id,x,y,z){
 const tile=T[qcCampfireSoul(id)?QC_SOUL_FIRE:QC_FIRE][1],a=.19,b=.81,base=.25,top=qcCampfireSoul(id)?1.02:.93;
 for(const [c,d] of [[a,b],[b,a]])quad(batch,[
  [x+a,y+base,z+c,0,0],[x+b,y+base,z+d,1,0],[x+a,y+top,z+c,0,1],[x+b,y+top,z+d,1,1]
 ],tile,1,true);
}
function qcCampfireSave(){
 return {qcCampfires:[...qcCampfireCooking].map(([k,jobs])=>[k,jobs.map(job=>[job.id,job.left])])};
}
function qcCampfireRestore(save){
 qcCampfireCooking.clear();qcCampfireDamageTime=0;qcCampfireSmokeTime=0;
 const rows=Array.isArray(save?.qcCampfires)?save.qcCampfires.slice(0,QC_CAMPFIRE_SAVE_LIMIT):[];
 for(const row of rows){
  const [k,raw]=Array.isArray(row)?row:[];if(!Number.isSafeInteger(k)||k<0||k>=data.length||!qcCampfireLit(data[k])||!Array.isArray(raw)||qcCampfireCooking.has(k))continue;
  const jobs=[];
  for(const job of raw.slice(0,QC_CAMPFIRE_MAX_JOBS)){
   const [id,left]=Array.isArray(job)?job:[];
   if(qcCampfireMeats.has(id)&&Number.isFinite(left)&&left>=0&&left<=QC_CAMPFIRE_COOK_SECONDS)jobs.push({id,left});
  }
  if(jobs.length)qcCampfireCooking.set(k,jobs);
 }
}
function qcCampfireChanged(k,x,y,z,previous,next){
 if(!qcCampfireId(previous)&&!qcCampfireId(next))return;
 if(qcCampfireLit(next))qcCampfireLitKeys.add(k);else qcCampfireLitKeys.delete(k);
 const jobs=qcCampfireCooking.get(k);
 if(!jobs||qcCampfireLit(next)&&previous===next)return;
 qcCampfireCooking.delete(k);
 if(typeof qc15Guest==='function'&&qc15Guest())return;
 for(const job of jobs)spawnDrop(x+.5,y+.5,z+.5,job.id);
}
function qcCampfireUse(item,hit){
 const shovel=qcToolType(item,'shovel');
 if(!shovel&&item!==79&&!qcCampfireMeats.has(item))return false;
 hit??=ray(false,false,true);
 if(!hit||!inside(...hit.c))return false;
 const [x,y,z]=hit.c,id=get(x,y,z);if(!qcCampfireId(id))return false;
 if(shovel&&qcCampfireLit(id)){
  setBlock(x,y,z,id+1,true);qcWearItem(item);sfx('hiss');haptic();return true;
 }
 if(item===79&&!qcCampfireLit(id)){
  setBlock(x,y,z,id-1,true);sfx('plc');haptic();return true;
 }
 if(!qcCampfireMeats.has(item))return false;
 if(!qcCampfireLit(id))return true;
 const key=idx(x,y,z),jobs=qcCampfireCooking.get(key);
 if(jobs?.length>=QC_CAMPFIRE_MAX_JOBS||!jobs&&qcCampfireCooking.size>=QC_CAMPFIRE_SAVE_LIMIT)return true;
 if(gameMode==='survival'){
  if(!(P.inv[item]>0))return true;
  qcTakeInvStack(item,qcHeldStack(item),1);renderBar();
 }
 const row={id:item,left:QC_CAMPFIRE_COOK_SECONDS};
 if(jobs)jobs.push(row);else qcCampfireCooking.set(key,[row]);
 sfx('plc');haptic();dirty=true;return true;
}
function qcCampfireAtFeet(x,y,z,radius=.16){
 const yy=Math.floor(y+.001);
 for(let bx=Math.floor(x-radius);bx<=Math.floor(x+radius);bx++)for(let bz=Math.floor(z-radius);bz<=Math.floor(z+radius);bz++)
  if(y-yy<.72&&x+radius>bx+.08&&x-radius<bx+.92&&z+radius>bz+.08&&z-radius<bz+.92){
   const id=get(bx,yy,bz);if(qcCampfireLit(id))return id;
  }
 return 0;
}
function qcCampfireTick(dt){
 if(!qcCampfireLitKeys.size||dt<=0)return;
 for(const [key,jobs] of qcCampfireCooking){
  if(!qcCampfireLit(data[key])){qcCampfireCooking.delete(key);continue;}
  const x=key%N,y=qcIndexY(key),z=(key/N|0)%N;
  for(let i=jobs.length-1;i>=0;i--){
   const job=jobs[i],second=Math.ceil(job.left);job.left=Math.max(0,job.left-dt);
   if(Math.ceil(job.left)!==second)dirty=true;
   if(job.left>1e-7)continue;
   const out=qcCampfireMeats.get(job.id);
   spawnDrop(x+.5,y+.7,z+.5,out,(Math.random()-.5)*1.4,1.5,(Math.random()-.5)*1.4,.45);
   jobs.splice(i,1);dirty=true;
  }
  if(!jobs.length)qcCampfireCooking.delete(key);
 }
 if((qcCampfireDamageTime-=dt)>0)return;
 qcCampfireDamageTime=.65;
 const damage=id=>qcCampfireSoul(id)?2:1;
 const hurt=()=>{
  if(P.hp<=0||gameMode!=='survival'||P.qcFireRes>0)return false;
  const id=qcCampfireAtFeet(P.x,P.y,P.z,.22);if(!id)return false;
  damagePlayer(damage(id),true,null,'fire');return true;
 };
 hurt();
 if(typeof qc15Room!=='undefined'&&qc15Room?.host)for(const member of qc15Roster){
  if(!member.ready||member.id===qc15Room.id)continue;
  const account=qc15Room.accounts.get(member.id);
  if(!account||account.hp<=0||qc15AccountMode(account,qc15Room)!=='survival'||!qcCampfireAtFeet(...account.p.slice(0,3),.22))continue;
  if(qc15WithPlayer(account,hurt))qc15SendInventory(member.id,account);
 }
 for(const m of mobs){
  if(m.dead||m.hp<=0||m.qcFireRes>0)continue;
  const id=qcCampfireAtFeet(m.x,m.y,m.z);if(!id)continue;
  m.hp-=qcMitigateDamage(m,damage(id));qcMarkMobHurt(m,.28);if(m.hp<=0)m.dead=.45;dirty=true;
 }
}
function qcCampfireSmoke(dt){
 if(!qcCampfireLitKeys.size||reducedMotion.matches||particles.length>96)return;
 if((qcCampfireSmokeTime-=dt)>0)return;qcCampfireSmokeTime=.46;
 const px=Math.floor(P.x),pz=Math.floor(P.z);let count=0;
 for(let a=Math.max(0,Math.floor((px-15)/C));a<=Math.min(CHUNKS-1,Math.floor((px+15)/C));a++)
  for(let b=Math.max(0,Math.floor((pz-15)/C));b<=Math.min(CHUNKS-1,Math.floor((pz+15)/C));b++)
   for(const key of qcNetherLights.get(a+b*CHUNKS)||[]){
    const id=data[key];if(!qcCampfireLit(id))continue;
    const x=key%N,y=qcIndexY(key),z=(key/N|0)%N;
    if((x+.5-P.x)**2+(y+.5-P.y)**2+(z+.5-P.z)**2>15**2)continue;
    qcParticleEffect(4,x+.46+Math.random()*.11,y+.65,z+.46+Math.random()*.11,qcCampfireSoul(id)?'#9cabb5':'#a6a1a0',1.1);
    if(++count>=4)return;
   }
}
