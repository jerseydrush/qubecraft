'use strict';
const qcVillageBellFrame=[[1,0,5,4,14,11],[12,0,5,15,14,11],[2,13,5,14,16,11]];
const qcVillageBellBody=[[6,5.5,6,10,13.5,10],[5,3,5,11,6,11],[4,2.25,4,12,3.5,12],[7.25,1.1,7.25,8.75,3,8.75]];
const qcVillageBellBracket=[[2,8,0,5,15,2],[11,8,0,14,15,2],[2,12,2,5,15,10],[11,12,2,14,15,10],[4,12.5,6,12,15,10]];
const qcVillageBellHanger=[[4,14,5,12,16,11],[6.5,12.5,6.5,9.5,14,9.5]];
const qcVillageBellSupportOffsets=[[0,-1,0],[-1,0,0],[1,0,0],[0,0,-1],[0,0,1],[0,1,0],[0,-1,0],[0,1,0]];
const qcVillageBellRotations=[0,3,1,0,2,0,1,1];
function qcVillageBellTurn(parts,turn){
 return parts.map(part=>{
  let [x,y,z,X,Y,Z]=part;
  for(let i=0;i<turn;i++)[x,z,X,Z]=[16-Z,x,16-z,X];
  return [x,y,z,X,Y,Z];
 });
}
const qcVillageBellMounts=qcVillageBellSupportOffsets.map((_,mount)=>{
 const turn=qcVillageBellRotations[mount];
 const frame=qcVillageBellTurn(mount===0||mount===6?qcVillageBellFrame:mount===5||mount===7?qcVillageBellHanger:qcVillageBellBracket,turn);
 const body=qcVillageBellTurn(qcVillageBellBody,turn);
 return {frame,body,shape:[...frame,...body],swing:turn%2};
});
const qcWallLanternBoxes=qcVillageBellRotations.slice(0,5).map(turn=>qcVillageBellTurn([
 [4,2,4,12,11,12],[6,11,6,10,13,10],[7,12,0,9,14,9],[6,8,0,10,14,2]
],turn));
function qcVillageBellModel(x,y,z){return qcVillageBellMounts[qcTorchMount(x,y,z)]||qcVillageBellMounts[0]}
function qcVillageBellSupportBlock(id){return !!id&&!soft(id)&&!SHAPED.has(id)&&!isLeaf(id)}
function qcVillageBellPlacement(pos,hit){
 const [dx,dy,dz]=pos.map((coord,i)=>coord-hit.c[i]);
 if(Math.abs(dx)+Math.abs(dy)+Math.abs(dz)!==1||!qcVillageBellSupportBlock(get(...hit.c)))return -1;
 const perpendicular=Math.abs(Math.sin(P.yaw))>Math.abs(Math.cos(P.yaw));
 return dy>0?(perpendicular?6:0):dy<0?(perpendicular?7:5):dx>0?1:dx<0?2:dz>0?3:4;
}
function qcVillageBellSupportChanged(x,y,z,was,id){
 if(!qcVillageBellSupportBlock(was)||qcVillageBellSupportBlock(id)||qc15Guest())return;
 for(let face=0;face<6;face++){
  const [dx,dy,dz]=qcVillageBellSupportOffsets[face];
  const a=x-dx,b=y-dy,c=z-dz;
  if(get(a,b,c)!==QC_VILLAGE_BELL)continue;
  const offset=qcVillageBellSupportOffsets[qcTorchMount(a,b,c)];
  if(!offset||offset[0]!==dx||offset[1]!==dy||offset[2]!==dz)continue;
  setBlock(a,b,c,0,true);
  if(gameMode==='survival')spawnDrop(a+.5,b+.3,c+.5,QC_VILLAGE_BELL);
 }
}
T[QC_VILLAGE_BELL]=T[4].slice();
SHAPED.add(QC_VILLAGE_BELL);QC_PICK_BLOCKS.add(QC_VILLAGE_BELL);
qcNameItem(QC_VILLAGE_BELL,['Village Bell','\u0414\u0435\u0440\u0435\u0432\u0435\u043d\u0441\u043a\u0438\u0439 \u043a\u043e\u043b\u043e\u043a\u043e\u043b','\u0421\u0456\u043b\u044c\u0441\u044c\u043a\u0438\u0439 \u0434\u0437\u0432\u0456\u043d','Campana de aldea']);
const qcVillageBellPose={value:new THREE.Vector4(-100,0,0,0)};
const qcVillageBellSwing={value:0};
const qcVillageBellMat=new THREE.MeshBasicMaterial({map:tex,vertexColors:true});
qcVillageBellMat.onBeforeCompile=shader=>{
 shader.uniforms.qcVillageBellPose=qcVillageBellPose;
 shader.uniforms.qcVillageBellSwing=qcVillageBellSwing;
 shader.vertexShader='uniform vec4 qcVillageBellPose; uniform float qcVillageBellSwing;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
  '#include <begin_vertex>',
  'vec3 delta = position - qcVillageBellPose.xyz;',
  'if (abs(delta.x) < 0.51 && abs(delta.y) < 0.99 && abs(delta.z) < 0.51) {',
  ' float sn = sin(qcVillageBellPose.w), cs = cos(qcVillageBellPose.w);',
  ' if (qcVillageBellSwing > 0.5) transformed.yx = qcVillageBellPose.yx + vec2(delta.y * cs - delta.x * sn, delta.y * sn + delta.x * cs);',
  ' else transformed.yz = qcVillageBellPose.yz + vec2(delta.y * cs - delta.z * sn, delta.y * sn + delta.z * cs);',
  '}'
 ].join('\n'));
};
function qcPaintVillageBellIcon(c){
 const rows=['..............','.555555555555.','.54..7777..45.','.54..7878..45.','.54..7888..45.','.54..7888..45.','.54.778887.45.','.54.788887.45.','.54.788887.45.','.547777777745.','.546666666645.','.54...66...45.','.44........44.','..............'];
 const px=['','','','','#674225','#b8844d','#a95e20','#d69832','#ffe680'];
 rows.forEach((row,y)=>{for(let x=0;x<row.length;x++){const fill=px[+row[x]];if(fill){c.fillStyle=fill;c.fillRect(2+x*2,2+y*2,2,2)}}});
}
let qcVillageBellAnimation=null;
function qcVillageBellTick(t){
 qcVillageBellMat.color.copy(mats[0].color);
 if(!qcVillageBellAnimation)return;
 const q=qcVillageBellAnimation,elapsed=Math.max(0,(t-q.at)*.001);
 if(q.world!==data||elapsed>1.4){qcVillageBellPose.value.w=0;qcVillageBellAnimation=null;return}
 qcVillageBellPose.value.w=reducedMotion.matches?0:Math.sin(elapsed*24)*Math.max(0,1-elapsed/1.4)**2*.64;
}
function qcVillageEmitBell(batch,quad,x,y,z){
 const light=getLight(x,y,z);
 for(const [i,part] of qcVillageBellModel(x,y,z).body.entries())for(const [,shade,vertices] of qcMeshFaces){
  const pts=vertices.map(([a,b,c,u,v])=>[x+part[a?3:0]/16,y+part[b?4:1]/16,z+part[c?5:2]/16,u,v]);
  quad(batch,pts,T[454][1],light*shade*(i===3?.55:i===2?.85:1),false);
 }
}
function qcVillageBellVisual(pos,now=performance.now()){
 if(!Array.isArray(pos)||pos.length!==3||!pos.every(Number.isInteger)||!inside(...pos)||get(...pos)!==QC_VILLAGE_BELL)return false;
 const [x,y,z]=pos;qcVillageBellAnimation={at:now,world:data};
 qcVillageBellPose.value.set(x+.5,y+.845,z+.5,0);
 qcVillageBellSwing.value=qcVillageBellModel(x,y,z).swing;
 const volume=Math.max(0,1-Math.hypot(P.x-x-.5,P.y-y,P.z-z-.5)/32)*cfg.vol;
 if(qcWorldAudioLive()&&volume>0){
  qcCaption('village-bell',{x:x+.5,y:y+.75,z:z+.5});
  if(!qcPackFx('village-bell',volume))
   for(const strike of [0,.23])for(const [pitch,length,gain] of [[495,.91,.077],[776,.64,.049],[1130,.43,.032],[1922,.19,.015]])
    qcChime(pitch,length,gain*volume*(strike?.55:1),strike);
 }
 return true;
}
function qcVillageRingBell(pos){
 if(qc15Guest()||gameMode==='spectator'||!inside(...pos)||get(...pos)!==QC_VILLAGE_BELL)return false;
 const [x,y,z]=pos,now=performance.now();
 if(qcVillageBellAnimation?.world===data&&now-qcVillageBellAnimation.at<550)return true;
 qcVillageBellVisual(pos,now);
 for(const m of mobs){
  if(m.kind!=='villager'||m.dead||m.hp<=0||Math.abs(m.y-y)>8||Math.hypot(m.x-x-.5,m.z-z-.5)>28)continue;
  m.qcVillageBellUntil=now+13000;m.qcPath=[];m.qcPathIndex=0;m.cooldown=0;
 }
 if(qc15Room?.host)for(const peer of qc15Roster)if(peer.id!==qc15Room.id)qc15Send({type:'notice',to:peer.id,data:{villageBell:pos}});
 haptic();return true;
}
const qcVillageFarmSeeds=[QC_WHEAT_SEEDS,QC_CARROT,QC_POTATO,QC_BEET_SEEDS];
const QC_VILLAGE_CROP_STOCK=16,QC_VILLAGE_SEED_RESERVE=2;
const qcVillageCropItems=new Set([...qcCropByPlant.values()].flatMap(([seed,produce,,fruit])=>[seed,produce,fruit]).filter(id=>id&&qcCompostPlant(id)));
function qcVillageReadCropStock(raw){
 const stock=Object.create(null);let remaining=QC_VILLAGE_CROP_STOCK;
 for(const id of qcVillageCropItems){
  const count=raw&&Object.hasOwn(raw,id)&&Number.isInteger(raw[id])?Math.min(remaining,Math.max(0,raw[id])):0;
  if(count){stock[id]=count;remaining-=count}
  if(!remaining)break;
 }
 return stock;
}
function qcVillagePickCrops(m,dt){
 m.qcVillagePickupWait=(m.qcVillagePickupWait??0)-dt;
 if(m.qcVillagePickupWait>0||!drops.length)return false;
 m.qcVillagePickupWait=.48;
 const stock=m.qcVillageCropStock,room=QC_VILLAGE_CROP_STOCK-Object.values(stock).reduce((sum,n)=>sum+n,0);
 if(!room)return false;
 const len=drops.length,start=(m.qcVillageDropCursor||0)%len,checks=Math.min(64,len);
 m.qcVillageDropCursor=(start+checks)%len;
 for(let j=0;j<checks;j++){
  const i=(start+j)%len,d=drops[i];
  if(!qcVillageCropItems.has(d.id)||d.delay>0||Math.abs(d.y-m.y-.4)>.95||(d.x-m.x)**2+(d.z-m.z)**2>1.35**2)continue;
  const take=Math.min(room,d.count||1);stock[d.id]=(stock[d.id]||0)+take;
  d.count=(d.count||1)-take;
  if(d.count<=0){disposeMesh(d.m,true);drops.splice(i,1)}
  else{d.wear=d.wear?.slice(take);d.delay=.15}
  dirty=true;return true;
 }
 return false;
}
function qcVillageCompostCrop(stock){
 for(const id of qcVillageCropItems)if((stock[id]||0)>(qcCropByPlant.has(id)?QC_VILLAGE_SEED_RESERVE:0))return id;
 return 0;
}
function qcVillageUseCrop(stock,id){if(--stock[id]<=0)delete stock[id]}
function qcVillageBuildFarm(x,y,z,path,stone=460){
 const composter=[x-10,y,z-3],approach=[x-9,y,z-3],plots=[];
 for(let dz=-2;dz<=2;dz++)for(let dx=-12;dx<=-8;dx++){
  const px=x+dx,pz=z+dz,key=idx(px,y-1,pz);
  if(dx===-10){data[key]=9;continue}
  if(dx===-12||dx===-8){data[key]=qcVillageRoadTile(px,y-1,pz,path);continue}
  data[key]=52;
  const plot=[px,y,pz],family=qcCropByPlant.get(qcVillageFarmSeeds[(dz+2+(dx===-9?2:0))%qcVillageFarmSeeds.length]);
  data[idx(...plot)]=family[2]+2+((dz+x+z)&1);
  plots.push({pos:plot,seed:family[0],approach:[px+(dx===-11?-1:1),y,pz]});
 }
 data[idx(...composter)]=QC_COMPOSTER;data[idx(approach[0],y-1,approach[2])]=qcVillageRoadTile(approach[0],y-1,approach[2],path);
 // A center torch warms the middle of the water channel. The stronger lamps
 // at the ends cover the two shoulders without replacing water or crops.
 const ends=[[x-11,y,z-3],[x-9,y,z+3]],middle=[x-12,y,z];
 const channel=Array.from({length:5},(_,i)=>[x-10,y-1,z+i-2]);
 const playerEditedLights=[middle,...ends].some(([tx,ty,tz])=>
  Object.hasOwn(edits,idx(tx,ty,tz))||Object.hasOwn(edits,idx(tx,ty-1,tz)));
 const builtOverChannel=channel.some(p=>{const k=idx(...p);return Object.hasOwn(edits,k)&&edits[k]!==9&&edits[k]!==56;});
 // Older snowy farms can gain the same lighting, but a player's changed
 // fixtures or a rebuilt channel always take precedence.
 const updated=generatorVersion>=QC_UPPER_CAVE_GENERATOR||
  (!playerEditedLights&&!builtOverChannel&&channel.some(([px,,pz])=>getBiome(px,pz)==='Winter'));
 const torches=updated?[middle]:ends,lanterns=updated?ends:[];
 const support=updated&&!qcFireSupport(path)?stone:path;
 for(const [positions,id] of [[torches,35],[lanterns,222]])for(const [tx,ty,tz] of positions){
  data[idx(tx,ty-1,tz)]=qcVillageRoadTile(tx,ty-1,tz,support);
  data[idx(tx,ty,tz)]=id;
 }
 return {composter,approach,plots,torches,lanterns};
}
function qcVillageBuildWell(x,y,z,style){
 const desert=style[0]===QC_SANDSTONE,rim=desert?QC_SMOOTH_SANDSTONE:6,wall=style[3];
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
  const px=x+dx,pz=z+dz;
  if(dx||dz){data[idx(px,y,pz)]=rim;data[idx(px,y-1,pz)]=wall;data[idx(px,y-2,pz)]=wall}
  else{data[idx(px,y-1,pz)]=9;data[idx(px,y-2,pz)]=9;data[idx(px,y-3,pz)]=wall}
 }
 for(const dx of [-1,1])for(let dy=1;dy<=2;dy++)data[idx(x+dx,y+dy,z)]=desert?QC_SMOOTH_SANDSTONE:style[0];
 for(let dx=-1;dx<=1;dx++){
  const key=idx(x+dx,y+3,z);data[key]=desert?QC_SMOOTH_SANDSTONE:style[0];
  if(qcAxisBlocks.has(data[key]))qcNativeVillageAxes.set(key,1);
 }
 const bell=[x+2,y,z];data[idx(...bell)]=QC_VILLAGE_BELL;return bell;
}
function qcVillageFarmFor(m){
 const named=qcVillageSites.find(site=>site.farm&&m.qcVillageId.startsWith(site.id+'-'));
 if(named)return named.farm;
 if(!m.qcVillageJob||!qcCompostBlock(get(...m.qcVillageJob)))return null;
 return qcVillageSites.find(site=>site.farm&&qcVillageSameCell(site.farm.composter,m.qcVillageJob))?.farm||
  {composter:m.qcVillageJob,approach:m.work.map(Math.floor),plots:[]};
}
const QC_VILLAGE_REPLANT_DELAY=1.15;
function qcVillageReplantState(raw){
 const cell=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isInteger)&&inside(...p);
 const {pos,approach,id,wait}=raw||{};
 if(!cell(pos)||!cell(approach)||pos[1]!==approach[1]||Math.abs(pos[0]-approach[0])+Math.abs(pos[2]-approach[2])!==1||
    qcCropInfo(id)?.stage!==0||!Number.isFinite(wait))return null;
 return {pos:pos.slice(),approach:approach.slice(),id,wait:Math.max(0,Math.min(QC_VILLAGE_REPLANT_DELAY,wait))};
}
function qcVillagePlantCrop(x,y,z,id){
 if(get(x,y,z)||get(x,y-1,z)!==52)return false;
 setBlock(x,y,z,id,true);
 const plot=qcFarmPlots.get(idx(x,y-1,z));if(plot)plot.grow=12+Math.random()*6;
 if(playing)qc15QueueConfirmedMesh(x,y,z);
 return true;
}
function qcVillageFarmGoal(m,start,dt){
 if(qc15Guest()||gamerules.mobGriefing===false||m.qcProfession!=='farmer'||m.qcBaby>0)return null;
 const farm=qcVillageFarmFor(m);if(!farm)return null;
 qcVillagePickCrops(m,dt);
 const stock=m.qcVillageCropStock,replant=m.qcVillageReplant;
 if(replant){
  const [x,y,z]=replant.pos;
  if(get(x,y-1,z)!==52||get(x,y,z)||!qcVillageFeet(...replant.approach))m.qcVillageReplant=null;
  else{
   replant.wait=Math.max(0,replant.wait-dt);
   if(replant.wait>0||!qcVillageSameCell(start,replant.approach))return replant.approach;
   qcVillagePlantCrop(x,y,z,replant.id);m.qcVillageReplant=null;m.qcVillageFarmWait=.65;
   return replant.approach;
  }
 }
 m.qcVillageFarmWait=(m.qcVillageFarmWait??0)-dt;
 if(m.qcVillageFarmWait>0)return m.qcVillageFarmTask?.approach||null;
 m.qcVillageFarmWait=1.05;
 const level=get(...farm.composter)-QC_COMPOSTER,
  pickedCompost=qcVillageCompostCrop(stock);
 let task=null;
 if(level>=0&&level<=QC_COMPOST_LEVELS&&qcVillageFeet(...farm.approach)&&(level===QC_COMPOST_LEVELS||m.qcVillageSurplus>0||pickedCompost))
  task={pos:farm.composter,approach:farm.approach,compost:true};
 {
  const plantingOnly=Boolean(task);
  let nearest=Infinity;
  for(const plot of farm.plots){
   const [x,y,z]=plot.pos,block=get(x,y,z),crop=qcCropInfo(block);
   if(get(x,y-1,z)!==52||!qcVillageFeet(...plot.approach))continue;
   const planting=!block&&(stock[plot.seed]>0?plot.seed:qcVillageFarmSeeds.find(id=>stock[id]>0));
   if(!planting&&(plantingOnly||!crop||crop.stage!==3||!crop.family[1]))continue;
   const dist=Math.abs(start[0]-x)+Math.abs(start[2]-z)+Math.abs(start[1]-y)*2;
   if(dist<nearest){nearest=dist;task=planting?{...plot,planting}:plot}
  }
 }
 if(m.qcVillageFarmTask?.pos!==task?.pos){m.qcPath=[];m.qcPathIndex=0;m.cooldown=0}
 m.qcVillageFarmTask=task;
 if(!task)return null;
 if(!qcVillageSameCell(start,task.approach)||!qcVillageFeet(...task.approach))return task.approach;
 const [x,y,z]=task.pos;
 if(task.compost){
  if(level===QC_COMPOST_LEVELS){setBlock(x,y,z,QC_COMPOSTER,true);spawnDrop(x+.5,y+.7,z+.5,82,0,1.05,0,.15,1)}
  else if(level>=0&&(m.qcVillageSurplus>0||pickedCompost)&&level<QC_COMPOST_LEVELS){
   if(m.qcVillageSurplus>0)m.qcVillageSurplus--;else qcVillageUseCrop(stock,pickedCompost);
   setBlock(x,y,z,QC_COMPOSTER+level+1,true);
  }
  spawnParticles(x+.5,y+.7,z+.5,'#879548',3);
 }else if(task.planting){
  const seed=task.planting,family=qcCropByPlant.get(seed);
  if(family&&stock[seed]>0&&qcVillagePlantCrop(x,y,z,family[2]))qcVillageUseCrop(stock,seed);
 }else{
  const crop=qcCropInfo(get(x,y,z));
  if(crop?.stage===3&&get(x,y-1,z)===52&&crop.family[1]){
   const [seed,produce,startId]=crop.family;
   setBlock(x,y,z,0,true);
   if(playing)qc15QueueConfirmedMesh(x,y,z);
   m.qcVillageReplant={pos:task.pos.slice(),approach:task.approach.slice(),id:startId,wait:QC_VILLAGE_REPLANT_DELAY};
   spawnDrop(x+.5,y+.2,z+.5,produce,0,1.05,0,.15,1);
   if(seed!==produce){
    if(qcCompostBlock(get(...farm.composter))&&m.qcVillageSurplus<16)m.qcVillageSurplus++;
    else spawnDrop(x+.55,y+.2,z+.45,seed,0,1,0,.15,1);
   }
   spawnParticles(x+.5,y+.25,z+.5,'#93ab4b',3);
  }
 }
 m.qcVillageFarmTask=null;m.qcPath=[];m.qcPathIndex=0;m.cooldown=0;dirty=true;
 return task.approach;
}
