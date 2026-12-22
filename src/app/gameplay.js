'use strict';
/* Survival stats, hunger & respawn */
let qcHardcore=false,qcHardcoreDead=false;
const qc13Text=(en,ru,uk,es)=>qcPackLocalizedText?.[cfg.lang]?.get(en)||({en,ru,uk:uk??QC_EXTRA_TRANSLATIONS[en]?.[0],es:es??QC_EXTRA_TRANSLATIONS[en]?.[1]})[cfg.lang]||en;
const QC_DEATH_TEXT={
 unknown:['Unknown cause','Неизвестная причина','Невідома причина','Causa desconocida'],
 attack:['Mob attack','Атака моба','Атака істоти','Ataque de criatura'],
 fall:['Fall from a height','Падение с высоты','Падіння з висоти','Caída desde una altura'],
 void:['Fall into the void','Падение в пустоту','Падіння в порожнечу','Caída al vacío'],
 drowning:['Drowning','Утопление','Утоплення','Ahogamiento'],
 suffocation:['Suffocation in a block','Удушье в блоке','Задуха в блоці','Asfixia dentro de un bloque'],
 starve:['Starvation','Голод','Голод','Hambre'],
 cactus:['Cactus spines','Колючки кактуса','Колючки кактуса','Espinas de cactus'],
 freeze:['Freezing','Замерзание','Замерзання','Congelación'],
 lava:['Lava','Лава','Лава','Lava'],
 fire:['Fire','Огонь','Вогонь','Fuego'],
 soulFire:['Soul fire','Огонь душ','Вогонь душ','Fuego de almas'],
 burn:['Burning','Горение','Горіння','Quemaduras'],
 magma:['Magma block','Блок магмы','Блок магми','Bloque de magma'],
 poison:['Poisoning','Отравление','Отруєння','Envenenamiento'],
 wither:['Withering','Иссушение','Висушення','Marchitamiento'],
 icicle:['Falling icicle','Падение сосульки','Падіння бурульки','Caída de un carámbano'],
 spike:['Falling cave spike','Падение пещерного шипа','Падіння печерного шипа','Caída de una estalactita'],
 breath:["Dragon's breath",'Дыхание дракона','Подих дракона','Aliento de dragón'],
 creeper:['Creeper explosion','Взрыв крипера','Вибух кріпера','Explosión de creeper'],
 charged:['Charged creeper explosion','Взрыв заряженного крипера','Вибух зарядженого кріпера','Explosión de creeper cargado'],
 bed:['Bed explosion','Взрыв кровати','Вибух ліжка','Explosión de cama'],
 tnt:['TNT explosion','Взрыв динамита','Вибух динаміту','Explosión de dinamita'],
 crystal:['End crystal explosion','Взрыв кристалла Края','Вибух кристала Енду','Explosión de cristal del End'],
 ice:['Thrown ice shard','Попадание ледышки','Влучання крижинки','Impacto de hielo'],
 trident:['Trident hit','Попадание трезубца','Влучання тризуба','Impacto de tridente'],
 arrow:['Arrow hit','Попадание стрелы','Влучання стріли','Impacto de flecha'],
 projectile:['Projectile hit','Попадание снаряда','Влучання снаряда','Impacto de proyectil'],
 fireball:['Fireball hit','Попадание огненного шара','Влучання вогняної кулі','Impacto de bola de fuego'],
 sonic:['Sonic attack','Звуковая атака','Звукова атака','Ataque sónico'],
 command:['Killed by command','Убит командой','Убито командою','Eliminado por comando'],
 ram:['Ram attack','Удар рогами','Удар рогами','Embestida']
};
let qcDeathCause=null;
function qcCleanDeath(v){
 if(!v||!Object.hasOwn(QC_DEATH_TEXT,v.key))return null;
 return {key:v.key,egg:EGGS.has(v.egg)?v.egg:0,name:qcCleanTag(v.name)};
}
function qcMakeDeath(cause,m){
 const egg=m?.kind?pickedEgg(m)||EGG_ID.get(m.qcType||m.kind):0;
 return qcCleanDeath({key:cause||(m?.kind?'attack':'unknown'),egg,name:m?.qcName});
}
function qcDeathDescription(){
 const d=qcDeathCause,base=qc13Text(...QC_DEATH_TEXT[d?.key||'unknown']);
 if(!d)return base;
 const egg=(d.egg?tr().items[d.egg]:null)?.replace(/ Spawn Egg$/i,'').replace(/^(?:Яйцо[^:]*: |Яйце[^:]*: |Huevo[^:]*: )/i,'');
 const who=d.name||(!['creeper','charged'].includes(d.key)&&egg)||'';
 return base+(who?' · '+who:'');
}
function qcRefreshDeathLabels(){
 $('qc-death-cause').textContent=qc13Text('Cause of death: ','Причина смерти: ','Причина смерті: ','Causa de muerte: ')+qcDeathDescription();
 $('respawn').classList.toggle('hide',qcHardcoreDead);
 $('qc-hardcore-loss').classList.toggle('hide',!qcHardcoreDead);
 $('qc-hardcore-main').classList.toggle('hide',!qcHardcoreDead);
 $('qc-hardcore-loss').textContent=qc13Text('Hardcore world: you cannot respawn.','Хардкор: возродиться в этом мире нельзя.','Хардкор: відродитися в цьому світі не можна.','Modo extremo: no puedes reaparecer en este mundo.');
 $('qc-hardcore-main').textContent=qc13Text('Main menu','Главное меню','Головне меню','Menú principal');
}

let hurtFlash=0;const ARMOR=Object.fromEntries([...QC_GEAR_ARMOR].map(([id,g])=>[id,g.points])),armorPts=()=>Object.keys(P.armor||{}).reduce((n,i)=>n+(ARMOR[i]||0),0);
function qcPoisonHud(){
 const b=$('qc-poison-bar'),remaining=Math.ceil(P.qcPoison||0);
 b.hidden=!remaining||gameMode!=='survival'||P.hp<=0;
 if(!b.hidden){
  const title=qc13Text('Poison','Отравление','Отруєння','Veneno')+' '+remaining+qc13Text('s',' с',' с',' s');
  if(b.textContent!==title)b.textContent=title;
 }
}
function qcApplyPoison(duration){
 if(gameMode!=='survival'||P.hp<=0||duration<=(P.qcPoison||0))return;
 if(!(P.qcPoison>0)){P.qcPoisonBeat=0;dirty=true}
 P.qcPoison=duration;qcPoisonHud();
}
function qcStepPoison(dt){
 if(gameMode==='spectator'||!(P.qcPoison>0))return;
 const active=Math.min(dt,P.qcPoison);
 P.qcPoison=Math.max(0,P.qcPoison-dt);
 if(gameMode==='survival'&&P.hp>0){
  P.qcPoisonBeat=(P.qcPoisonBeat||0)+active;
  if(P.qcPoisonBeat>=qcPoisonEvery(P)){
   P.qcPoisonBeat-=qcPoisonEvery(P);
   if(P.hp>1)damagePlayer(Math.min(1,P.hp-1),true,null,'poison');
  }
 }
 if(P.qcPoison<=0){P.qcPoisonBeat=0;dirty=true}
 qcPoisonHud();
}
function updateStatsUI(){
 if(typeof qc15Remote==='function'&&qc15Remote())return;
 qcPoisonHud();qcFrozenHud();
 $('air-bar').textContent=P.air<10?`🫧 ${Math.ceil(P.air)}/10`:'';
 $('ar-bar').textContent=armorPts()?`🛡️ ${armorPts()}/20`:'';
 $('stats').classList.toggle('hide',gameMode!=='survival');
 qcXPUI();
 $('hp-bar').textContent=`${qcHardcore?'💔':'❤️'} ${Math.ceil(P.hp)}/20`;
 if(P.qcAbsorb>0)$('hp-bar').textContent+=' +' + Math.ceil(P.qcAbsorb);
 $('hg-bar').textContent=`🍗 ${Math.ceil(P.hg)}/20`;
}
function damagePlayer(amt,raw,impact,cause=null,attacker=null){
 if(typeof qc15Guest==='function'&&qc15Guest())return;
 const forced=cause==='command';
 if(!forced&&gameMode!=='survival'||P.hp<=0)return;
 const source=attacker||impact;
 if(source===impact&&(source?.kind||source?.qcType)&&!cause){
  amt=qcWeakAttack(amt,source);if(!amt)return;
 }
 if(source?.kind||source?.qcType||cause==='breath'){
  const mult=qc15Difficulty().damage;if(!mult)return;amt*=mult;
 }
 if(cause==='sonic')qcMobAttackSound(source,'sonic');
 else if(!cause||cause==='ram')qcMobAttackSound(source);
 if(!forced&&qcShieldTryBlock(amt,impact,cause,attacker))return true;
 const thornArmor=!forced&&qcThornsAttack(source,cause)?qcThornsArmor():0,absorbedBefore=P.qcAbsorb||0;
 const resistance=impact?qcNetheriteResistance():0;
 const remoteCommand=(forced||cause==='bed'||cause==='wither')&&qc15Remote();
 if(!remoteCommand)hurtFlash=.28;dirty=true;
 const protection=Object.keys(P.armor).reduce((n,id)=>n+(qcEnchantments(qcArmorWear[id]).protection||0),0);
 if(!raw){const points=armorPts();qcArmorDamage(amt);amt*=1-points*.035;}
 amt-=Math.min(amt*.8,protection);
 amt=qcMitigateDamage(P,amt);P.hp=forced?0:Math.max(0,P.hp-amt);if(!remoteCommand){sfx('hurt');haptic();updateStatsUI()}
 if(thornArmor&&(amt>0||(P.qcAbsorb||0)<absorbedBefore))qcThornsRetaliate(source,thornArmor);
 if(impact&&P.hp>0)qcPlayerImpact(impact,resistance);
 if(P.hp<=0){
  qcClearPlayerImpact();
  if(remoteCommand&&(cause==='bed'||cause==='wither'))qc15Acting.deathCause=qcMakeDeath(cause,attacker||impact);
  else qcDeathCause=qcMakeDeath(cause,attacker||impact);
  if(!remoteCommand||cause!=='bed'&&cause!=='wither')addChat(qcProfileName()+' · '+qc13Text('Death: ','Смерть: ','Смерть: ','Muerte: ')+qcDeathDescription());
  if(qcHardcore&&!(typeof qc15Remote==='function'&&qc15Remote())){qcHardcoreDead=true;qcRefreshDeathLabels()}
  if(!gamerules.keepInventory){for(const [id,count] of Object.entries(P.inv))if(count>0)spawnDrop(P.x,P.y+.4,P.z,+id,(Math.random()-.5)*2,2+Math.random()*2,(Math.random()-.5)*2,1,count,qcGearTake(+id,count));for(const id of Object.keys(P.armor))spawnDrop(P.x,P.y+.4,P.z,+id,0,2,0,1,1,[qcArmorWear[id]]);P.inv={};P.armor={};qcStackState.clear();qcHotStackRefs=[];qcOffHand=null;qcInvWear=Object.create(null);qcArmorWear=Object.create(null);hotbar.fill(0);if(!remoteCommand){renderBar();updateStatsUI()}}
  if(!remoteCommand){show(true);qc14ReleaseMouse();save()}}
}
function qcInLava(x,y,z){
 const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);
 return isLava(get(a,b,c))&&y<b+lavaHeight(a,b,c)/16;
}
function qcQuenchPlayer(){if(P.qcFireTime>0)dirty=true;P.qcFireTime=P.qcFireBeat=P.lavaBurn=P.qcGroundBurn=0;P.qcSoulBurn=false}
function qcPlayerBurning(){return gameMode==='survival'&&P.hp>0&&P.qcFireTime>0&&!(P.qcFireRes>0)}
function qcStepPlayerFire(dt){
 if(gameMode!=='survival'||P.hp<=0||P.qcFireRes>0){qcQuenchPlayer();return}
 const x=Math.floor(P.x),z=Math.floor(P.z),positions=[P.y+.07,P.y+Math.min(.85,playerHeight()*.65)];
 if(positions.some(h=>{const y=Math.floor(h);return isWater(get(x,y,z))&&h<y+waterHeight(x,y,z)/16})){qcQuenchPlayer();return}
 const lava=positions.some(y=>qcInLava(P.x,y,P.z));
 const block=positions.map(y=>get(x,Math.floor(y),z)).find(qcIsFire);
 if(lava||block){
  const duration=lava?8:5;
  if(P.qcFireTime!==duration)dirty=true;
  P.qcFireTime=duration;P.qcSoulBurn=!lava&&block===QC_SOUL_FIRE;P.qcFireBeat=0;
  if(lava){
   P.qcGroundBurn=0;P.lavaBurn=(P.lavaBurn||0)+dt;
   if(P.lavaBurn>=.7){P.lavaBurn=0;damagePlayer(4,true,null,'lava')}
  }else{
   P.lavaBurn=0;P.qcGroundBurn=(P.qcGroundBurn||0)+dt;
   if(P.qcGroundBurn>=.65){P.qcGroundBurn=0;damagePlayer(P.qcSoulBurn?2:1,true,null,P.qcSoulBurn?'soulFire':'fire')}
  }
 }else{
  P.lavaBurn=P.qcGroundBurn=0;
  const active=Math.min(dt,P.qcFireTime||0);
  if(active<=0)return;
  P.qcFireTime=Math.max(0,P.qcFireTime-dt);P.qcFireBeat=(P.qcFireBeat||0)+active;dirty=true;
  if(P.qcFireBeat>=1){P.qcFireBeat%=1;damagePlayer(1,true,null,P.qcSoulBurn?'soulFire':'burn')}
  if(P.qcFireTime<=0)qcQuenchPlayer();
 }
}
let hgTimer=0;
function updateSurvival(dt){
 qcStepOrchard(dt);qcStepPoison(dt);
 if(P.hp>0&&gameMode==='spectator')for(const k of ['qcSwift','qcNightVision'])P[k]=Math.max(0,(P[k]||0)-dt);
 if(P.hp>0&&gameMode!=='spectator'&&P.qcJumpBoost>0)P.qcJumpBoost=Math.max(0,P.qcJumpBoost-dt);
 if(P.hp>0&&gameMode!=='spectator')for(const k of ['qcFireRes','qcSwift','qcStrength','qcNightVision','qcResistance','qcWeakness'])P[k]=Math.max(0,(P[k]||0)-dt);
 if(gameMode!=='survival'||P.hp<=0){qcQuenchPlayer();if(gameMode==='creative'&&P.hp>0)qcStepPlayerFreeze(dt);return}
 qcStepPlayerFire(dt);qcPowderPlayerContact(dt);qcStepPlayerFreeze(dt);qcStepWither(P,dt);
 if(P.hp<=0)return;
 const fx=Math.floor(P.x),fz=Math.floor(P.z),fy=Math.floor(P.y-.045);
 const onMagma=(P.ground||Math.abs(P.y-Math.round(P.y))<.07)&&get(fx,fy,fz)===QC_MAGMA_BLOCK;
 if(onMagma&&!P.fly&&!sneakDown()&&playerHeight()===STAND_HEIGHT&&!(P.qcFireRes>0)){
  P.qcMagmaBurn=(P.qcMagmaBurn||0)+dt;
  if(P.qcMagmaBurn>=.65){P.qcMagmaBurn=0;damagePlayer(1,true,null,'magma')}
 }else P.qcMagmaBurn=0;
 if(P.hp<=0)return;
 const hunger=qc15Difficulty().hunger;
 if(!hunger){if(P.hg!==20){P.hg=20;dirty=true;updateStatsUI()}P.qcRot=0}
 if(P.qcRot>0){P.qcRot=Math.max(0,P.qcRot-dt);hgTimer+=dt*2*hunger}
 hgTimer+=dt*(hunger||1);
 if(hgTimer>=6){
  hgTimer=0;if(hunger&&P.hg>0){qcSpendFood(P,.5);dirty=true}
  if(P.hg>=16&&P.hp<20)P.hp=Math.min(20,P.hp+1);
  if(P.hg<=0)damagePlayer(1,false,null,'starve');updateStatsUI();
 }
}

// Shared palette and shape for the planted rose, held item and dropped model.
// Concrete painters use legacy tile 490; keep the rose on a dedicated built-in tile.
const QC_WITHER_ROSE_TILE=1187;
const QC_WITHER_ROSE_COLORS=['#241929','#3c233d','#5b3454','#814b71','#b878a2','#304838','#527154','#83a477'];
const QC_WITHER_ROSE_PIXELS=[
 '................','......011.......','...002322100....','..01233123320...','..023134321210..','..013223432110..','...0122332110...','....00112100....',
 '......565.......','.......66...5...','..556..66.5675..','...5675656765...','.....565655.....','......665.......','......65........','......55........'
];
const qcWitherRoseSwatches=QC_WITHER_ROSE_COLORS.map((_,i)=>{
 const y=QC_WITHER_ROSE_PIXELS.findIndex(row=>row.includes(String(i))),x=QC_WITHER_ROSE_PIXELS[y].indexOf(String(i));
 return [(x+.5)/16,(15.5-y)/16];
});
const qcWitherRoseParts=[
 [7.1,0,7.2,8.45,5.2,8.6,5],[7.55,5.2,7.25,8.8,9.1,8.6,6],
 [4.9,3.4,7.45,7.55,4.65,8.68,5],[3.25,4.35,6.8,6.4,5.45,9.1,6],[2.35,5.0,6.5,4.4,5.7,8.0,7],
 [8.55,5.35,7.1,10.8,6.52,8.5,5],[9.85,6.08,6.45,13.15,7.02,8.65,6],[12.2,6.65,6.15,13.8,7.36,7.53,7],
 [7.42,5.82,8.58,8.55,6.78,10.5,6],[6.95,6.48,9.95,8.38,7.32,11.85,5],
 [6.1,8.7,6.0,10.3,10.15,10.35,5],[6.0,9.8,6.1,10.45,11.45,10.15,0],
 [4.75,10.4,6.05,7.0,13.0,9.5,1],[5.55,11.1,4.8,9.7,13.3,6.9,2],
 [9.7,10.8,6.15,11.85,13.4,10.1,1],[6.05,10.9,9.3,10.75,13.35,11.6,2],
 [6.85,11.55,6.9,10.12,13.7,9.42,2],[6.45,13.02,6.87,8.01,14.18,9.25,3],
 [7.41,13.2,6.31,9.82,14.35,7.42,3],[8.6,13.15,7.45,10.2,14.48,8.69,3],
 [7.9,13.45,8.59,9.58,14.48,9.77,2],[7.98,14.19,7.36,9.1,15.02,8.68,4]
];
const qcWitherRoseFaces=qcWitherRoseParts.flatMap(box=>qcMeshFaces.map(([n,light,coords])=>{
 const [u,v]=qcWitherRoseSwatches[box[6]];
 return [coords.map(([a,b,c])=>[box[a?3:0]/16,box[b?4:1]/16,box[c?5:2]/16,u,v]),light];
}));
function qcWitherRosePackTile(){return qcPackOverrideFace(QC_WITHER_ROSE,[0,0,1])??(qcPackTiles.has(QC_WITHER_ROSE_TILE)?QC_WITHER_ROSE_TILE:null)}
if(qcAtlasClaim(QC_WITHER_ROSE_TILE,'wither-rose',true)){
 T[QC_WITHER_ROSE]=Array(3).fill(QC_WITHER_ROSE_TILE);PLANT.add(QC_WITHER_ROSE);COL[QC_WITHER_ROSE_TILE]='#814b71';
 qcNameItem(QC_WITHER_ROSE,['Wither Rose','Роза Иссушителя','Троянда Висушувача','Rosa del Wither']);
 const tx=qcAtlasTileX(QC_WITHER_ROSE_TILE),ty=qcAtlasPixelY(QC_WITHER_ROSE_TILE);
 cx.clearRect(tx,ty,16,16);
 QC_WITHER_ROSE_PIXELS.forEach((row,y)=>{for(let x=0;x<16;x++)if(row[x]!=='.'){
  cx.fillStyle=QC_WITHER_ROSE_COLORS[Number(row[x])];cx.fillRect(tx+x,ty+y,1,1);
 }});
 tex.needsUpdate=true;
}

/* Individual chest slots; linked chest halves each retain their own 27 slots. */
const QC_CHEST=450,QC_ENDER_CHEST=451,QC_CHEST_SIZE=27,QC_CHEST_STACK=64;
const QC_BARREL=13280,QC_BARREL_LID=1517,QC_BARREL_SIDE=1518,QC_BARREL_BASE=1519;
const QC_TRAPPED_CHEST=13283,QC_TRAPPED_CHEST_CAP=1506,QC_TRAPPED_CHEST_SIDE=1507,QC_TRAPPED_CHEST_LATCH=1508;
T[QC_TRAPPED_CHEST]=[QC_TRAPPED_CHEST_CAP,QC_TRAPPED_CHEST_SIDE,QC_TRAPPED_CHEST_CAP];
SHAPED.add(QC_TRAPPED_CHEST);QC_AXE_BLOCKS.add(QC_TRAPPED_CHEST);
qcNameItem(QC_TRAPPED_CHEST,['Trapped Chest','Сундук-ловушка','Скриня-пастка','Cofre trampa']);
for(const [tile,kind] of [[QC_TRAPPED_CHEST_CAP,'cap'],[QC_TRAPPED_CHEST_SIDE,'side'],[QC_TRAPPED_CHEST_LATCH,'latch']]){
 if(!qcAtlasClaim(tile,'trapped-chest-'+kind))continue;
 const X=qcAtlasTileX(tile),Y=qcAtlasPixelY(tile),fill=(x,y,w,h,c)=>{cx.fillStyle=c;cx.fillRect(X+x,Y+y,w,h)};
 COL[tile]='#9e6a55';fill(0,0,16,16,'#653c35');
 fill(1,1,14,14,kind==='cap'?'#b27b59':'#a87453');
 for(let y=3;y<15;y+=4){
  fill(1,y,14,1,'#77513c');fill(2,y+1,12,1,'#c08d69');
  fill(3+(y%5),y+2,5,1,'#a16e53');
 }
 fill(0,1,2,14,'#473844');fill(14,1,2,14,'#4b3e45');
 fill(1,2,1,12,'#8a6670');fill(14,2,1,12,'#8a6670');
 if(kind==='side'){fill(2,6,12,3,'#693a3f');fill(2,7,12,1,'#a54143');}
 if(kind==='latch'){
  fill(0,0,16,16,'#382d38');fill(1,1,14,14,'#69333a');fill(2,2,12,11,'#b95151');
  fill(4,3,8,2,'#ee9384');fill(6,6,4,7,'#502c34');fill(7,7,2,4,'#2f2731');
 }
}
tex.needsUpdate=true;
const qcBarrelNames=['Barrel','Бочка','Бочка','Barril'];
T[QC_BARREL]=[QC_BARREL_LID,QC_BARREL_SIDE,QC_BARREL_BASE];
QC_AXE_BLOCKS.add(QC_BARREL);qcNameItem(QC_BARREL,qcBarrelNames);
for(const [tile,kind] of [[QC_BARREL_LID,'lid'],[QC_BARREL_SIDE,'side'],[QC_BARREL_BASE,'base']]){
 if(!qcAtlasClaim(tile,'storage/barrel-'+kind))throw Error('Duplicate barrel atlas tile '+tile);
 COL[tile]=kind==='side'?'#825935':'#9a6b40';
 const wood=['#74502f','#895c36','#9a6b40','#ac7b48','#bd8b52'];
 const metal=['#343d40','#465157','#5b6669','#768184'];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const noise=(x*19+y*29+x*y*7)%31,d=Math.hypot(x-7.5,y-7.5);
  let col=wood[noise<4?0:noise>26?4:1+((Math.floor(x/3)+Math.floor(y/7))%3)];
  if(kind==='side'){
   if(x%4===0)col=noise<9?'#4f3626':'#67472d';
   if(y===2||y===3||y===11||y===12)col=metal[y===2||y===11?2:y===3||y===12?1:0];
   if((y===2||y===11)&&(x===2||x===7||x===12))col=metal[3];
  }else{
   if(d>7.3)col='#292d2d';
   else if(d>6)col=metal[noise%4];
   else if(y===5||y===9||y===12)col='#63452e';
   if(kind==='lid'&&y>=6&&y<=10&&x>=4&&x<=11){
    if(y===6||y===10||x===4||x===11)col=metal[2];
    else col='#463526';
    if(y===6&&(x===4||x===11))col=metal[3];
   }
  }
  cx.fillStyle=col;cx.fillRect(qcAtlasTileX(tile)+x,qcAtlasPixelY(tile)+y,1,1);
 }
}
tex.needsUpdate=true;
const qcBarrelNormals=[[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,-1,0]];
function qcBarrelFace(x,y,z,normal){
 const out=qcBarrelNormals[qcTorchMount(x,y,z)]||qcBarrelNormals[0];
 if(normal.every((v,i)=>v===out[i]))return QC_BARREL_LID;
 if(normal.every((v,i)=>v===-out[i]))return QC_BARREL_BASE;
 return QC_BARREL_SIDE;
}
const qcWorldChests=new Map(),qcGeneratedLoot=new Map();
let qcEnderSlots=[],qcChestOpen=null;
const qcChestLang=(en,ru,uk,es)=>({en,ru,uk,es})[cfg.lang]||en;
const qcBlankChest=()=>Array.from({length:QC_CHEST_SIZE},()=>null);
const qcChestPos=k=>[k%N,qcIndexY(k),Math.floor(k/N)%N];
const qcOrdinaryChest=pos=>{const id=get(...pos);return id===QC_CHEST||id===479||id===QC_BARREL||id===QC_TRAPPED_CHEST||qcRSContainer(id)};
// Old saves used both 86 and 97 for bones.
const qcSavedItem=id=>id===97?86:id;
function qcChestSlot(value){
 if(Array.isArray(value)&&value[0]===97)value=[86,value[1]];
 if(!Array.isArray(value)||value.length<2||!validItem(value[0])||!Number.isFinite(value[1])||value[1]<1)return null;
 const n=Math.min(QC_CHEST_STACK,Math.floor(value[1]));
 const wear=qcGearClip(value[0],value[2],n);return wear.length?[value[0],n,wear]:[value[0],n];
}
function qcChestArray(source,minSlots=QC_CHEST_SIZE){
 const src=Array.isArray(source)?source.slice(0,QC_CHEST_SIZE*QC_CHEST_STACK):[];
 const result=Array.from({length:Math.max(src.length,minSlots)},()=>null),extra=[];
 src.forEach((value,i)=>{
  const stack=qcChestSlot(value);if(!stack)return;
  const [id,count,wear]=stack,cap=qcStackLimit(id);
  for(let j=0;j<count;j+=cap){
   const n=Math.min(cap,count-j),part=qcGearClip(id,wear?.slice(j,j+n),n);
   const row=part.length?[id,n,part]:[id,n];
   if(j===0)result[i]=row;else extra.push(row);
  }
 });
 // Old chests may temporarily show extra slots rather than deleting legacy contents.
 let at=0;for(const row of extra){while(at<result.length&&result[at])at++;result[at++]=row}
 return result;
}
function qcGeneratedChest(kind,x,y,z,counts=null){
 if(!inside(x,y,z)||!['bastion','fortress','stronghold','treasure','oceanRuins','igloo','villageSmith'].includes(kind))return false;
 const k=idx(x,y,z);
 if(Object.hasOwn(edits,k))return false;
 data[k]=QC_CHEST;qcGeneratedLoot.set(k,{kind,counts});return true;
}
function qcChestInit(){
 qcWorldChests.clear();qcGeneratedLoot.clear();qcEnderSlots=qcBlankChest();qcChestOpen=null;
 const panel=$('qc-chest-panel');if(panel&&!panel.classList.contains('hide'))panel.classList.add('hide');
}
function qcLoadChestData(s){
 if(Array.isArray(s?.storageChests))for(const [key,slots] of s.storageChests.slice(0,8000).filter(Array.isArray)){
  if(Number.isInteger(key)&&key>=0&&key<data.length&&qcOrdinaryChest(qcChestPos(key)))qcWorldChests.set(key,qcChestArray(slots,qcRSContainer(data[key])?9:QC_CHEST_SIZE));
 }
 qcEnderSlots=qcChestArray(s?.enderChest);
}
function qcSaveChests(){
 return {storageChests:[...qcWorldChests].filter(([k,slots])=>qcOrdinaryChest(qcChestPos(k))&&(qcGeneratedLoot.has(k)||slots.some(Boolean))),
  enderChest:qcEnderSlots};
}
const QC_HEART_OF_THE_SEA=7996;
ITEM_EMOJI[QC_HEART_OF_THE_SEA]='◆';
qcNameItem(QC_HEART_OF_THE_SEA,['Heart of the Sea','Сердце моря','Серце моря','Corazón del mar']);
function qcPaintHeartOfSea(c){
 const art=['..0110.0110..','.01332123310.','0134443444310','0134544454310','0123454543210','.01234543210.','..012343210..','...0123210...','....01210....','.....010.....','......0......'];
 const pal=['#193756','#23677e','#268fa9','#39c2cf','#7eede2','#dafff2'];
 art.forEach((row,y)=>[...row].forEach((p,x)=>{if(p!=='.'){c.fillStyle=pal[+p];c.fillRect(3+x*2,5+y*2,2,2)}}));
}
function qcOceanLoot(key,slots,rnd){
 const place=(item,n)=>{const free=slots.flatMap((v,i)=>v?[]:[i]);if(free.length&&validItem(item))slots[free[Math.floor(rnd()*free.length)]]=[item,n]};
 place(33,2+Math.floor(rnd()*6));
 place(rnd()<.5?86:QC_ROTTEN_FLESH,2+Math.floor(rnd()*5));
 if(rnd()<.27)place(QC_ROD,1);
 if(rnd()<.31){
  const pool=[...QC_ENCHANT_BOOKS].filter(([,book])=>book.key!=='mending');
  const breath=pool.filter(([,book])=>book.key==='respiration'),loot=breath.length&&rnd()<.30?breath:pool;
  if(loot.length)place(loot[Math.floor(rnd()*loot.length)][0],1);
 }
 if(rnd()<.09)place(QC_GOLD_APPLE,1);
 if(typeof QC_TURTLE_SCUTE!=='undefined'&&rnd()<.24)place(QC_TURTLE_SCUTE,1+Math.floor(rnd()*2));
 if(rnd()<.32)place(81,1+Math.floor(rnd()*3));
 if(rnd()<.15)place(QC_TRIDENT,1);
 if(rnd()<.12)place(QC_HEART_OF_THE_SEA,1);
 return qcChestArray(slots);
}
function qcLootSlots(key,info){
 const slots=qcBlankChest();
 let state=(seed^Math.imul(key+1,16807)^({'bastion':0x97a2,'fortress':0x2a7d,'stronghold':0x813d,'treasure':0x46ad,'igloo':0x226f,'villageSmith':0x504b}[info.kind]||0))>>>0;
 const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 if(info.kind==='oceanRuins')return qcOceanLoot(key,slots,rnd);
 if(info.kind==='villageSmith'){
  const put=(id,n)=>{
   const free=slots.flatMap((slot,i)=>slot?[]:[i]);
   slots[free[Math.floor(rnd()*free.length)]]=[id,n];
  };
  put(481,1);put(31,2+Math.floor(rnd()*4));put(16,1+Math.floor(rnd()*3));
  if(rnd()<.09)put(89,1+Math.floor(rnd()*2));
  const armor=[65,66,67,68],pieces=rnd()<.45?2:1;
  for(let i=0;i<pieces;i++)put(armor.splice(Math.floor(rnd()*armor.length),1)[0],1);
  return qcChestArray(slots);
 }
 const iglooRoll=[33,16,31,32,66,QC_WHEAT][Math.floor((info.kind==='igloo'?rnd():0)*6)];
 const entries=info.counts&&typeof info.counts==='object'&&!Array.isArray(info.counts)?Object.entries(info.counts).map(([id,n])=>[Number(id),Number(n),0,1]):({
  bastion:[[32,3,8,1],[197,2,5,.85],[89,1,2,.39],[31,2,6,.65],[300,1,3,.64],[481,1,1,.39],[344,1,3,.65]],
  fortress:[[301,1,3,1],[31,2,5,.75],[32,1,4,.62],[89,1,2,.27],[481,1,1,.38],[16,2,4,.57]],
  stronghold:[[303,1,1,.34],[300,1,3,.75],[89,1,2,.28],[31,2,5,.72],[481,1,1,.62],[16,2,6,1]],
  igloo:[[QC_GOLD_APPLE,1,1,1],[iglooRoll,1,3,1],[33,2,5,.52],[16,1,3,.46],[31,1,3,.55],[32,1,2,.23]],
  treasure:[[481,1,1,1],[89,1,2,.46],[31,2,6,.81],[32,1,4,.69],[16,2,5,.79],[349,1,2,.43]]
 })[info.kind];
 for(const [id,lo,hi,odds] of entries||[]){
  if(!validItem(id)||!Number.isFinite(lo)||rnd()>odds)continue;
  const n=Math.min(QC_CHEST_STACK,Math.floor(lo+rnd()*Math.max(1,hi-lo+1)));if(n<1)continue;
  let i=Math.floor(rnd()*QC_CHEST_SIZE);
  for(let nTry=0;slots[i]&&nTry<QC_CHEST_SIZE;nTry++)i=(i+1)%QC_CHEST_SIZE;
  if(!slots[i])slots[i]=[id,n];
 }
 if(['treasure','stronghold','fortress','bastion'].includes(info.kind)&&rnd()<(info.kind==='treasure'?.56:.35)){
  const specialty=info.kind==='treasure'?rnd():1,pool=specialty<.20?QC_LURE_BOOKS:specialty<.40?QC_FORTUNE_BOOKS:QC_DUNGEON_BOOKS;
  const id=pool[Math.floor(rnd()*pool.length)],free=slots.flatMap((slot,i)=>slot?[]:[i]);
  if(free.length)slots[free[Math.floor(rnd()*free.length)]]=[id,1];
 }
 const records={treasure:[320,322,321,320],stronghold:[320,322,321,320],
  fortress:[321,320,322,321],bastion:[321,320,322,321]}[info.kind];
 if(records){
  const [x,y,z]=qcChestPos(key),nether=info.kind==='fortress'||info.kind==='bastion';
  if(qcCaveRandom(x,y+2581,z)<(nether?.22:.16)){
   const free=slots.flatMap((slot,i)=>slot?[]:[i]);
   if(free.length)slots[free[Math.floor(qcCaveRandom(x,y+2582,z)*free.length)]]=[records[Math.floor(qcCaveRandom(x,y+2583,z)*records.length)],1];
  }
 }
 // Separate coordinate rolls leave every existing loot-roll sequence intact.
 const relics={treasure:[.32,.28,.13],stronghold:[.36,.34,.20],fortress:[.26,.35,.25],
  bastion:[.20,.22,.32],igloo:[.14,.17,.09],dungeon:[.28,.38,.19],spawner:[.28,.38,.19]}[info.kind];
 if(relics){
  const [x,y,z]=qcChestPos(key);
  const roll=salt=>qcCaveRandom(x,y+salt,z);
  const put=(id,n,salt)=>{
   const free=slots.flatMap((slot,i)=>slot?[]:[i]);
   if(free.length&&validItem(id))slots[free[Math.floor(roll(salt)*free.length)]]=[id,n];
  };
  if(roll(2910)<relics[0])put(QC_XP_BOTTLE,1+Math.floor(roll(2911)*3),2912);
  if((info.kind==="treasure"||info.kind==="dungeon"||info.kind==="spawner")&&roll(2920)<.28)put(QC_LEAD,1+Math.floor(roll(2921)*2),2922);
  if(typeof QC_SADDLE!=='undefined'&&roll(2913)<relics[1])put(QC_SADDLE,1,2914);
  if(typeof QC_HORSE_ARMOR!=='undefined'&&roll(2915)<relics[2]){
   const useful=[...QC_HORSE_ARMOR.keys()].filter(validItem).sort((a,b)=>QC_HORSE_ARMOR.get(a)[1]-QC_HORSE_ARMOR.get(b)[1]);
   if(useful.length)put(useful[Math.floor(roll(2916)**1.7*useful.length)],1,2917);
  }
 }
 const thornChance={treasure:.20,dungeon:.20,spawner:.20,stronghold:.14,fortress:.10,bastion:.10}[info.kind]||0;
 if(thornChance){
  const [x,y,z]=qcChestPos(key);
  if(qcCaveRandom(x,y+2923,z)<thornChance){
   const open=slots.flatMap((item,i)=>item?[]:[i]),tier=qcCaveRandom(x,y+2924,z);
   if(open.length)slots[open[Math.floor(qcCaveRandom(x,y+2925,z)*open.length)]]=[QC_THORNS_BOOKS[tier<.53?0:tier<.86?1:2],1];
  }
 }
 qc16TemplateLoot(info,slots,key);
 return qcChestArray(slots);
}
function qcChestAt(k){
 if(qcHopperId(data[k]))return qcTransportHopperSlots(k)??Array(5).fill(null);
 if(!qcWorldChests.has(k)){
  const loot=qcGeneratedLoot.get(k);
  qcWorldChests.set(k,loot?qcLootSlots(k,loot):qcRSContainer(data[k])?Array(9).fill(null):qcBlankChest());
 }
 return qcWorldChests.get(k);
}
function qcChestNeighbors(k){
 const [x,y,z]=qcChestPos(k),kind=get(x,y,z);
 return [[x-1,y,z],[x+1,y,z],[x,y,z-1],[x,y,z+1]].filter(p=>get(...p)===kind).map(p=>idx(...p)).sort((a,b)=>a-b);
}
function qcChestPair(k){
 // Reciprocally nearest neighbour: two chests cannot be in two pairs at once.
 const n=qcChestNeighbors(k)[0];
 return n!==undefined&&qcChestNeighbors(n)[0]===k?[k,n].sort((a,b)=>a-b):[k];
}
function qcJoinedChestId(id){return id===450||id===451||id===479||id===QC_TRAPPED_CHEST}
function qcChestJoin(x,y,z,id){
 if(id===451||id===QC_TRAPPED_CHEST)return null;
 const k=idx(x,y,z),o=qcChestPair(k).find(key=>key!==k);
 if(o===undefined)return null;
 const [xx,,zz]=qcChestPos(o);
 return [xx-x,zz-z];
}
// All coordinates are sixteenths of a block; index 6 optionally selects an atlas tile for the hardware.
function qcChestParts(id,join){
 const latch=id===QC_TRAPPED_CHEST?QC_TRAPPED_CHEST_LATCH:id===451?110:29;
 if(!join)return [[1,0,1,15,9,15],[1,9.35,1,15,14,15],[6.25,7,.3,9.75,12,1.3,latch]];
 const [dx,dz]=join;
 const x0=dx<0?0:1,x1=dx>0?16:15,z0=dz<0?0:1,z1=dz>0?16:15;
 const lock=dx?[dx<0?0:14.25,7,.3,dx<0?1.75:16,12,1.3,latch]:
  [.3,7,dz<0?0:14.25,1.3,12,dz<0?1.75:16,latch];
 return [[x0,0,z0,x1,9,z1],[x0,9.35,z0,x1,14,z1],lock];
}
function qcChestModelParts(id,x,y,z){return qcChestParts(id,qcChestJoin(x,y,z,id))}
function qcChestHeldParts(id){
 if(id===489)return [[6,0,6,10,12,10],[4,12,4,12,16,12]];
 return qcJoinedChestId(id)?qcChestParts(id,null):null;
}
function qcChestBroken(x,y,z,was){
 if(was!==QC_CHEST&&was!==479&&was!==QC_BARREL&&was!==QC_TRAPPED_CHEST&&!qcRSContainer(was))return;
 const k=idx(x,y,z),slots=qcChestAt(k);
 qcWorldChests.delete(k);qcGeneratedLoot.delete(k);
 for(const row of slots)if(row)spawnDrop(x+.5,y+.5,z+.5,row[0],(Math.random()-.5)*1.6,2.0,(Math.random()-.5)*1.6,.45,row[1],row[2]);
 if(qcChestOpen?.keys.includes(k))qcCloseChest();
}
function qcChestPrepareNew(x,y,z){
 const k=idx(x,y,z);qcGeneratedLoot.delete(k);qcWorldChests.set(k,qcBlankChest());
}
function qcChestLidFree(k){
 const [x,y,z]=qcChestPos(k),id=get(x,y+1,z);
 return soft(id)||id===7||SHAPED.has(id);
}
const qcChestNeedsLid=id=>id===QC_TRAPPED_CHEST||!qcChestSingle(id);
const qcChestSingle=id=>id===QC_BARREL||id===QC_TRAPPED_CHEST||qcRSContainer(id)||qcHopperId(id);
const qcChestAccess=id=>id===QC_CHEST||id===QC_ENDER_CHEST||id===479||qcChestSingle(id);
const qcStoragePeekId=id=>qcChestAccess(id)||qc15IsFurnace(id)||id===QC_BREWER||id===QC15_LECTERN||id===QC_CHEST_CART||id===QC_HOPPER_CART;
function qcStoragePeekTarget(hit){
 const cart=qcTransportAim(Math.min(5,hit?.dist??5));
 if(cart)return [QC_CHEST_CART,QC_HOPPER_CART].includes(cart.id)?{id:cart.id,cart}:null;
 const id=hit&&get(...hit.c);return qcStoragePeekId(id)?{id,pos:hit.c}:null;
}
function qcStoragePeekSnapshot(target,ender=qcEnderSlots){
 if(!target)return null;
 const {id,pos,cart}=target;
 if(cart)return{id,slots:[qcChestArray(cart.slots,id===QC_HOPPER_CART?5:27)],pending:false};
 const k=idx(...pos);let slots,pending=false;
 if(id===QC_ENDER_CHEST)slots=[qcChestArray(ender)];
 else if(qcChestAccess(id)){
  const keys=qcChestSingle(id)?[k]:qcChestPair(k);
  slots=keys.map(key=>{
   if(qcHopperId(id))return qcChestArray(qcTransportHoppers.get(key)?.slots,5);
   if(qcGeneratedLoot.has(key)&&!qcWorldChests.has(key))pending=true;
   return qcChestArray(qcWorldChests.get(key),qcRSContainer(id)?9:27);
  });
 }else if(id===QC_BREWER){
  const state=qcProgress.brewers?.[qcBrewKey(pos)];
  slots=[[state?.bottle?[state.bottle,1]:null,state?.ingredient?[state.ingredient,1]:null]];
 }else if(id===QC15_LECTERN){
  const book=qc15Lecterns.get(k);slots=[[book?[book.id,1,book.wear?[book.wear]:undefined]:null]];
 }else{
  const job=qc15Furnaces.get(k)?.job;
  slots=[[...(job?.spent||[]).map(([item,n])=>[item,n]),...(job?.spent?.length?[]:[job?.input?[job.input,1]:null])]];
 }
 return{id,slots,pending};
}
function qcOpenStoragePeek(snapshot){
 if(gameMode!=='spectator'||P.hp<=0||!snapshot||!qcStoragePeekId(snapshot.id)||!Array.isArray(snapshot.slots)||!snapshot.slots.length)return false;
 if(!$('chat-box').classList.contains('hide'))toggleChat(false,false);
 const resume=qcChestOpen?.resume??playing;playing=false;resetControls();qc14ReleaseMouse();
 const slots=snapshot.slots.slice(0,2).map(rows=>qcChestArray(rows,Math.max(1,Math.min(27,rows?.length||0))));
 qcChestOpen={id:snapshot.id,keys:[],peek:true,slots,resume,pending:snapshot.pending===true};
 $('qc-chest-panel').classList.remove('hide');qcRenderChest();$('qc-chest-close').focus({preventScroll:true});return true;
}
function qcOpenChest(pos){
 if(gameMode==='spectator'||typeof qc15Remote==='function'&&qc15Remote())return false;
 const id=get(...pos);if(!qcChestAccess(id))return false;
 const k=idx(...pos),keys=id!==QC_ENDER_CHEST&&!qcChestSingle(id)?qcChestPair(k):[k];
 if(qcChestNeedsLid(id)&&keys.some(x=>!qcChestLidFree(x))){showItemToast(qcChestLang('The lid is blocked','Крышка заблокирована','Кришка заблокована','La tapa está bloqueada'));return true}
 if(!$('chat-box').classList.contains('hide'))toggleChat(false,false);
 const resume=playing;playing=false;resetControls();qc14ReleaseMouse();
 qcChestOpen={id,keys,resume};
 if(id!==QC_ENDER_CHEST)for(const a of keys)qcChestAt(a);
 $('qc-chest-panel').classList.remove('hide');
 qcRenderChest();
 $('qc-chest-close').focus({preventScroll:true});
 save();
 return true;
}
function qcOpenCartChest(cart,mirror=false){
 if(gameMode==='spectator'||cart?.id!==QC_CHEST_CART||!mirror&&qc15Remote())return false;
 if(!$("chat-box").classList.contains("hide"))toggleChat(false,false);
 const resume=qcChestOpen?.resume??playing;playing=false;resetControls();qc14ReleaseMouse();
 qcChestOpen={id:QC_CHEST_CART,keys:[],cartKey:cart.key,resume};
 $("qc-chest-panel").classList.remove("hide");qcRenderChest();$("qc-chest-close").focus({preventScroll:true});
 if(!mirror)save();return true;
}
function qcChestSlotRefs(){
 if(!qcChestOpen)return [];
 if(qcChestOpen.peek)return qcChestOpen.slots.flatMap(slots=>slots.map((_,i)=>[slots,i]));
 if(qcChestOpen.id===QC_CHEST_CART){const slots=qcTransportCarts.get(qcChestOpen.cartKey)?.slots;return slots?slots.map((_,i)=>[slots,i]):[];}
 const source=qcChestOpen.id===QC_ENDER_CHEST?[qcEnderSlots]:qcChestOpen.keys.map(qcChestAt);
 return source.flatMap(slots=>slots.map((_,i)=>[slots,i]));
}
function qcDepositChest(id,full,index=qcHeldStack(id)){
 if(gameMode==='spectator'||qcChestOpen?.peek)return false;
 if(typeof qc15Action==='function'&&qc15Action('chest-deposit',{id,index,full}))return true;
 if(!qcChestOpen||!validItem(id)||!(P.inv[id]>0))return false;
 const slots=qcChestSlotRefs();
 const cap=qcStackLimit(id),toMove=Math.min(qcStackList(id)[index]||0,full?cap:1);
 let q=toMove,moves=[];
 for(const [rows,i] of slots)if(q&&rows[i]?.[0]===id){
  const n=Math.min(q,cap-rows[i][1]);if(n){moves.push([rows,i,rows[i][1],n]);rows[i][1]+=n;q-=n;}
 }
 for(const [rows,i] of slots)if(q&&!rows[i]){
  const n=Math.min(cap,q);rows[i]=[id,n];moves.push([rows,i,0,n]);q-=n;
 }
 const moved=toMove-q;
 if(!moved)return false;
 const wear=qcTakeInvStack(id,index,moved),max=qcGearMax(id);
 if(max||qcBookIs(id)){
  let offset=0;
  for(const [rows,i,count,n] of moves){
   const a=rows[i][2]||[],part=wear.slice(offset,offset+n);
   if(part.length){while(a.length<count)a.push(max);rows[i][2]=a.concat(part)}
   offset+=n;
  }
 }
 qcFinishChestMove();
 return true;
}
function qcTakeChest(slot,full){
 if(gameMode==='spectator'||qcChestOpen?.peek)return false;
 const ref=qcChestSlotRefs()[slot];if(!ref)return false;
 const [rows,i]=ref,stack=rows[i];if(!stack)return false;
 if(typeof qc15Action==='function'&&qc15Action('chest-take',{id:stack[0],index:slot,full}))return true;
 const id=stack[0],n=Math.min(qcInventoryRoom(id),full?stack[1]:1);
 if(qcCreativeOnly(id)&&gameMode!=='creative')return false;
 if(!n)return false;
 const wear=stack[2]?.splice(0,n);
 stack[1]-=n;if(!stack[1])rows[i]=null;
 giveToHotbar(id,n,wear);
 qcFinishChestMove();
 return true;
}
function qcFinishChestMove(){
 for(const k of qcChestOpen?.keys??[]){const p=qcChestPos(k);qcRSNotify(...p,get(...p),get(...p));}
 dirty=true;renderBar();if(!(typeof qc15Remote==='function'&&qc15Remote()))qcRenderChest();save();sfx('click');
}
function qcCloseChest(){
 if(!qcChestOpen)return;
 const {resume,peek}=qcChestOpen;
 if(!peek&&typeof qc15Action==='function')qc15Action('chest-close');
 qcChestOpen=null;$('qc-chest-panel').classList.add('hide');
 if(resume){playing=true;lock()}if(!peek)save();
}
function qcChestButton(container,id,n,action,wear){
 const b=document.createElement('button');b.type='button';b.className='qc-chest-slot';
 if(id){
  b.title=(tr().items[id]||String(id))+' ×'+n;
  drawIcon(b,id,false,wear);if(qcGearMax(id))qcDurabilityIndicator(b,id,wear);b.setAttribute('aria-label',b.title);
  if(n>1){const count=document.createElement('span');count.className='cnt';count.textContent=n;b.append(count)}
  if(action){bindTapHold(b,action);
   const tap=b.onclick;b.onclick=e=>{if(e.shiftKey){e.preventDefault();action(true)}else tap(e)};
  }else b.setAttribute('aria-disabled','true');
 }else {b.disabled=true;b.setAttribute('aria-label',qcChestLang('Empty','Пусто','Порожньо','Vacío'))}
 container.append(b);
}
function qcRenderChest(){
 if(!qcChestOpen)return;
 const peek=qcChestOpen.peek,combined=(peek?qcChestOpen.slots:qcChestOpen.keys).length>1,p=$('qc-chest-panel'),chest=$('qc-slot-chest'),player=$('qc-slot-player');
 player.parentElement.hidden=!!peek;
 $('qc-chest-title').textContent=(qcChestSingle(qcChestOpen.id)||qcChestOpen.id===QC_CHEST_CART)?tr().items[canonical(qcChestOpen.id)]:qcChestOpen.id===QC_ENDER_CHEST?qcChestLang('Ender Chest','Сундук Края','Скриня Енду','Cofre de Ender'):qcChestOpen.id===479?(combined?qcChestLang('Large Copper Chest','Большой медный сундук','Велика мідна скриня','Cofre grande de cobre'):qcChestLang('Copper Chest','Медный сундук','Мідна скриня','Cofre de cobre')):combined?qcChestLang('Large Chest','Большой сундук','Велика скриня','Cofre grande'):qcChestLang('Chest','Сундук','Скриня','Cofre');
 if(peek){
  if(!qcChestAccess(qcChestOpen.id))$('qc-chest-title').textContent=tr().items[canonical(qcChestOpen.id)]||tr().items[qcChestOpen.id];
  qcCloseLabel($('qc-chest-close'));chest.innerHTML='';player.innerHTML='';
  $('qc-chest-tip').textContent=qcChestOpen.pending?qcChestLang('Loot has not been generated yet.','Лут ещё не сгенерирован.','Лут ще не згенеровано.','El botín aún no se ha generado.'):qcChestLang('Spectator: view only','Наблюдатель: только просмотр','Спостерігач: лише перегляд','Espectador: solo lectura');
  for(const [slots,n] of qcChestSlotRefs())qcChestButton(chest,slots[n]?.[0],slots[n]?.[1],null,slots[n]?.[2]?.[0]);
  p.setAttribute('aria-label',$('qc-chest-title').textContent);return;
 }
 $('qc-chest-inventory-title').textContent=qcChestLang('Your inventory','Твой инвентарь','Твій інвентар','Tu inventario');
 qcCloseLabel($('qc-chest-close'));
 $('qc-chest-tip').textContent=qcChestLang('Tap to move one item. Shift-click or hold to move a stack.','Нажми, чтобы переместить один предмет. Shift + клик или удержание — чтобы перенести стак.','Натисни, щоб перемістити один предмет. Shift + клік або утримання переносить стак.','Toca para mover un objeto. Mayús + clic o mantén pulsado para mover una pila.');
 chest.innerHTML='';player.innerHTML='';
 qcChestSlotRefs().forEach(([slots,n],i)=>qcChestButton(chest,slots[n]?.[0],slots[n]?.[1],full=>qcTakeChest(i,full),slots[n]?.[2]?.[0]));
 const items=qcStackInventoryRows();
 qcRenderStackPage(player,items.length,'chest',(from,to)=>{
  for(let i=from;i<to;i++){const [id,index,count]=items[i];qcChestButton(player,id,count,full=>qcDepositChest(id,full,index),qcInvWear[id]?.[qcStackOffset(id,index)]);}
 });
 if(!items.length){const label=document.createElement('p');label.className='qc-chest-empty';label.textContent=qcChestLang('Nothing to store yet','Пока нечего складывать','Поки нічого складати','No tienes objetos para guardar');player.append(label)}
 p.setAttribute('aria-label',$('qc-chest-title').textContent);
}
$('qc-chest-close').onclick=qcCloseChest;

/* Enchanted books and per-item metadata (numeric wear from older saves is still accepted). */
const QC_ENCHANT_RULES={
 silk:[1,['pick','shovel','axe','hoe'],['Silk Touch','Шёлковое касание','Шовковий дотик','Toque de seda']],
 sharp:[5,['sword','axe','trident'],['Sharpness','Острота','Гострота','Filo']],
 protection:[4,['armor'],['Protection','Защита','Захист','Protección']],
 unbreaking:[3,['gear'],['Unbreaking','Прочность','Міцність','Irrompibilidad']],
 mending:[1,['gear'],['Mending','Починка','Лагодження','Reparación']],
 efficiency:[4,['axe','shovel','pick','hoe'],['Efficiency','Эффективность','Ефективність','Eficiencia']],
 infinity:[1,['bow'],['Infinity','Бесконечность','Нескінченність','Infinidad']],
 power:[5,['bow'],['Power','Сила','Сила','Poder']],
 flame:[1,['sword','bow'],['Fire Aspect','Заговор огня','Вогняний аспект','Aspecto ígneo']],
 lure:[3,['rod'],['Lure','Приманка','Приманка','Atracción']],
 fortune:[3,['pick','shovel','axe','hoe'],['Fortune','Удача','Удача','Fortuna']],
 soulSpeed:[2,['boots'],['Soul Speed','Скорость душ','Швидкість душ','Velocidad de alma']],
 frostWalker:[1,['boots'],['Frost Walker','Ледоход','Крижана хода','Paso helado']],
 respiration:[3,['helmet'],['Respiration','Подводное дыхание','Підводне дихання','Respiración']],
 loyalty:[3,['trident'],['Loyalty','Верность','Вірність','Lealtad']],
 riptide:[3,['trident'],['Riptide','Тягун','Відбійна течія','Propulsión acuática']],
 channeling:[1,['trident'],['Channeling','Громовержец','Громовержець','Conductividad']],
 knockback:[3,['sword'],['Knockback','Отдача','Відкидання','Empuje']],
 thorns:[3,['armor'],['Thorns','\u0428\u0438\u043f\u044b','\u0428\u0438\u043f\u0438','Espinas']],
 looting:[3,['sword'],['Looting','Добыча','Здобич','Botín']]
};
const QC_ENCHANT_LANGS=['en','ru','uk','es'],QC_ENCHANT_BOOKS=new Map();
const qcEnchantLabel=(key,n)=>QC_ENCHANT_RULES[key][2][Math.max(0,QC_ENCHANT_LANGS.indexOf(cfg.lang))]+(QC_ENCHANT_RULES[key][0]>1||n>1?' '+(['','I','II','III','IV','V'][n]||n):'');
const QC_COMMAND_ENCHANT_MAX=255;
let qcBookId=1600;
for(const [key,[max,,names]] of Object.entries(QC_ENCHANT_RULES))for(let n=1;n<=max;n++){
 const id=qcBookId++;QC_ENCHANT_BOOKS.set(id,{key,n});ITEM_EMOJI[id]='📕';
 for(let i=0;i<QC_ENCHANT_LANGS.length;i++)I18N[QC_ENCHANT_LANGS[i]].items[id]=names[i]+(max>1?' '+['','I','II','III','IV','V'][n]:'');
}
const QC_MENDING_BOOK=[...QC_ENCHANT_BOOKS].find(([,book])=>book.key==='mending')[0];
const QC_LURE_BOOKS=[...QC_ENCHANT_BOOKS].filter(([,book])=>book.key==='lure').map(([id])=>id);
const QC_FORTUNE_BOOKS=[...QC_ENCHANT_BOOKS].filter(([,book])=>book.key==='fortune').map(([id])=>id);
const QC_DUNGEON_BOOKS=[...QC_ENCHANT_BOOKS].filter(([,book])=>!['mending','lure','fortune','thorns'].includes(book.key)).map(([id])=>id);
const QC_THORNS_BOOKS=[...QC_ENCHANT_BOOKS].filter(([,book])=>book.key==='thorns').map(([id])=>id);
const qcEnchantRulesFor=(id,key)=>{
 const armor=QC_GEAR_ARMOR.get(+id),kind=armor?'armor':+id===92?'bow':+id===QC_TRIDENT?'trident':+id===QC_ROD?'rod':qcToolStats(+id)?.kind;
 return !!qcGearMax(id)&&QC_ENCHANT_RULES[key]?.[1].some(type=>type==='gear'||type===kind||type==='boots'&&armor?.slot===3||type==='helmet'&&armor?.slot===0);
};
function qcWornArmorId(slot){return Object.keys(P.armor||{}).map(Number).find(id=>QC_GEAR_ARMOR.get(id)?.slot===slot)||0}
function qcWornEnchant(slot,key){return qcEnchantments(qcArmorWear[qcWornArmorId(slot)])[key]||0}
function qcUnderwaterBreath(){
 const id=qcWornArmorId(0),helmet=typeof QC_TURTLE_HELMET!=='undefined'&&id===QC_TURTLE_HELMET;
 return 1+(helmet?.68:0)+.66*Math.min(3,Math.max(0,qcEnchantments(qcArmorWear[id]).respiration||0));
}
const qcWearValue=(id,row)=>typeof row==='number'?row:row?.r??qcGearMax(id);
const qcEnchantments=row=>row&&typeof row==='object'?row.e||{}:{};
const qcEnchantLevel=(id,key,index=qcHeldStack(id))=>qcEnchantments(qcInvWear[id]?.[qcStackOffset(id,index)])[key]||0;
const qcWearSet=(row,n)=>row?.banner?{r:n,e:qcEnchantments(row),banner:row.banner}:row?.d?{r:n,e:qcEnchantments(row),d:row.d}:Object.keys(qcEnchantments(row)).length?{r:n,e:qcEnchantments(row)}:n;
function qcWearLoss(row,amount){
 const level=qcEnchantments(row).unbreaking||0;
 if(!level)return amount;
 let lost=0;for(let i=0;i<amount;i++)if(Math.random()<1/(level+1))lost++;
 return lost;
}
function qcAwardXP(count){
 if(gameMode!=='survival'||!Number.isFinite(count)||count<=0)return;
 let amount=Math.floor(count),repaired=false;
 qcSyncHotStacks();
 const equipment=[];
 for(const ref of [qcHotStackRefs[activeSlot],qcOffHand])if(ref&&P.inv[ref[0]]>0){
  const [id,index]=ref;equipment.push([id,qcInvWear[id],qcStackOffset(id,index)]);
 }
 for(const id of Object.keys(P.armor||{}))equipment.push([+id,qcArmorWear,id]);
 for(const [id,box,k] of equipment){
  const row=box?.[k],missing=qcGearMax(id)-qcWearValue(id,row);
  if(!amount||!qcEnchantments(row).mending||missing<=0)continue;
  const restore=Math.min(missing,amount*2);
  box[k]=qcWearSet(row,qcWearValue(id,row)+restore);amount-=Math.ceil(restore/2);repaired=true;
 }
 qcMobXp+=amount;dirty=true;qcXPUI();if(repaired)renderBar();
}
function qcCanEnchant(id,bookId,index=qcHeldStack(id)){
 const b=QC_ENCHANT_BOOKS.get(+bookId);
 return !!(b&&qcStackList(id)[index]>0&&P.inv[bookId]>0&&qcEnchantRulesFor(id,b.key)&&!qcTridentConflict(b.key,qcEnchantments(qcInvWear[id]?.[index]))&&qcEnchantLevel(id,b.key,index)<b.n);
}
function qcEnchantAtAnvil(id,bookId,index=qcHeldStack(id)){
 if(!qcCanEnchant(id,bookId,index))return false;
 const {key,n}=QC_ENCHANT_BOOKS.get(+bookId),cost=3+n*3;
 if(gameMode==='survival'&&qcMobXp<cost)return false;
 const stack=qcInvWear[id]||=([]);while(stack.length<index)stack.push(qcGearMax(id));const row=stack[index];
 stack[index]=qcDyedWear(id,row,qcWearValue(id,row),{...qcEnchantments(row),[key]:n});
 if(gameMode==='survival'){qcMobXp-=cost;qcMobConsume(bookId)}
 else{renderBar();dirty=true}
 qcXPUI();sfx('plc');save();return true;
}
function qcRepairMaterials(id){
 const planks=[4,20,22,101,251,252,253,QC_BAMBOO_PLANKS,QC_END_PLANKS],tool=QC_TOOL_BY_ID.get(id);
 const m=[planks,[3,23],[31],[32],[89],[QC_NETHERITE_INGOT],[QC_PEARLESCENT],[QC_COPPER_INGOT]];
 if(tool)return m[tool.tier]||[];
 for(const [family,materials] of [
  [QC_WOOD_ARMOR,planks],[QC_STONE_ARMOR,[3,23]],[QC_COPPER_ARMOR,[QC_COPPER_INGOT]],[[65,66,67,68],[31]],
  [[484,485,486,487],[32]],[QC_DIAMOND_ARMOR,[89]],[QC_PEARL_ARMOR,[QC_PEARLESCENT]],
  [QC_NETHERITE_ARMOR,[QC_NETHERITE_INGOT]],[QC_LEATHER_ARMOR,[QC_LEATHER]],[[QC_TURTLE_HELMET],[QC_TURTLE_SCUTE]]
 ])if(family.includes(id))return materials;
 if(id===37||id===79)return [31];
 if(id===92||id===QC_ROD)return [96];
 return [];
}
function qcAnvilRepairPlan(id,index,mode,other){
 if(gameMode==='spectator'||!Number.isInteger(index)||index<0||!(qcStackList(id)[index]>0))return null;
 const max=qcGearMax(id),row=qcInvWear[id]?.[qcStackOffset(id,index)],now=qcWearValue(id,row);
 if(!max||now>=max)return null;
 if(mode==='materials'){
  if(!qcRepairMaterials(id).includes(other))return null;
  const divisor=QC_GEAR_ARMOR.has(id)?6:4,need=Math.ceil((max-now)*divisor/max),n=Math.min(need,P.inv[other]||0);
  if(!n)return null;
  return {id,index,mode,other,n,now,max,after:Math.min(max,now+Math.max(1,Math.floor(max*n/divisor))),wear:row};
 }
 if(mode==='combine'){
  if(!Number.isInteger(other)||other===index||!(qcStackList(id)[other]>0))return null;
  const donor=qcInvWear[id]?.[qcStackOffset(id,other)],e={...qcEnchantments(row)};
  for(const [key,n] of Object.entries(qcEnchantments(donor))){
   if(!qcEnchantRulesFor(id,key)||qcTridentConflict(key,e)||(key==='silk'&&e.fortune)||(key==='fortune'&&e.silk))continue;
   e[key]=Math.max(e[key]||0,n);
  }
  const after=Math.min(max,now+qcWearValue(id,donor));
  return {id,index,mode,other,n:1,now,max,after,wear:row,e};
 }
 return null;
}
function qcAnvilRepair(id,index,mode,other){
 const p=qcAnvilRepairPlan(id,index,mode,other);if(!p)return false;
 if(mode==='combine'){qcTakeInvStack(id,other,1);if(other<index)index--}
 else{
  let left=p.n;
  while(left>0){const n=Math.min(left,qcStackList(other)[0]||0);if(!n)return false;qcTakeInvStack(other,0,n);left-=n}
 }
 const slot=qcStackOffset(id,index),box=qcInvWear[id]||=[];
 while(box.length<slot)box.push(p.max);
 box[slot]=qcDyedWear(id,p.wear,p.after,p.e||qcEnchantments(p.wear));
 dirty=true;renderBar();sfx('plc');save();return true;
}
function qcAddAnvilRepair(form){
 const L=qc13Text(
  ['Repair equipment','Equipment','Use materials','Combine identical gear','Material or second item','Repair','No damaged gear in inventory.','No compatible material or second item.','Repaired'],
  ['Ремонт снаряжения','Предмет','Материалами','Объединить одинаковые предметы','Материал или второй предмет','Починить','В инвентаре нет изношенного снаряжения.','Нет подходящего материала или второго предмета.','Починено'],
  ['Ремонт спорядження','Предмет','Матеріалами','Об’єднати однакові предмети','Матеріал або другий предмет','Полагодити','В інвентарі немає зношеного спорядження.','Немає відповідного матеріалу або другого предмета.','Полагоджено'],
  ['Reparar equipo','Equipo','Usar materiales','Combinar equipo idéntico','Material o segundo objeto','Reparar','No hay equipo dañado en el inventario.','Falta el material u otro objeto idéntico.','Reparado']);
 const pane=document.createElement('fieldset');pane.style.cssText='display:grid;gap:6px;min-width:0;padding:8px;margin:0;border:1px solid #758ba8';
 const title=document.createElement('legend');title.textContent=L[0];
 const item=document.createElement('select'),mode=document.createElement('select'),other=document.createElement('select'),button=document.createElement('button');
 item.id='qc-anvil-repair-item';mode.id='qc-anvil-repair-mode';other.id='qc-anvil-repair-other';button.id='qc-anvil-repair-go';
 for(const [el,label] of [[item,L[1]],[mode,L[0]],[other,L[4]]]){el.setAttribute('aria-label',label);el.style.cssText='width:100%;min-width:0;font-size:16px;padding:7px;touch-action:auto'}
 mode.append(new Option(L[2],'materials'),new Option(L[3],'combine'));
 const note=document.createElement('small');note.setAttribute('aria-live','polite');button.type='button';button.textContent=L[5];
 const name=id=>tr().items[id]||String(id),itemName=(id,index)=>{
  const max=qcGearMax(id),r=qcWearValue(id,qcInvWear[id]?.[qcStackOffset(id,index)]);
  return name(id)+' #'+(index+1)+' · '+r+'/'+max;
 };
 const selection=()=>{const [id,index]=item.value.split(':').map(Number);return [id,index,mode.value,other.value===''?NaN:+other.value]};
 const preview=()=>{
  const p=qcAnvilRepairPlan(...selection());button.disabled=!p;
  note.textContent=p?p.now+'/'+p.max+' → '+p.after+'/'+p.max+(p.mode==='materials'?' · '+p.n+' × '+name(p.other):''):item.length?L[7]:L[6];
 };
 const refreshOther=()=>{
  const [id,index]=selection(),current=other.value;other.replaceChildren();
  if(item.length){
   if(mode.value==='materials'){for(const mat of qcRepairMaterials(id))if(P.inv[mat]>0)other.append(new Option(name(mat)+' ×'+P.inv[mat],mat))}
   else{for(const [i] of qcStackList(id).entries())if(i!==index)other.append(new Option(itemName(id,i),i))}
  }
  if([...other.options].some(o=>o.value===current))other.value=current;
  other.disabled=!other.length;mode.disabled=!item.length;preview();
 };
 const refresh=()=>{
  const current=item.value;item.replaceChildren();
  for(const [id,index] of qcStackInventoryRows())if(qcGearMax(id)&&qcWearValue(id,qcInvWear[id]?.[qcStackOffset(id,index)])<qcGearMax(id))item.append(new Option(itemName(id,index),id+':'+index));
  if([...item.options].some(o=>o.value===current))item.value=current;
  item.disabled=!item.length;refreshOther();
 };
 item.onchange=mode.onchange=refreshOther;other.onchange=preview;
 button.onclick=()=>{const p=qcAnvilRepairPlan(...selection());if(p&&qcAnvilRepair(...selection())){refresh();note.textContent=L[8]+': '+name(p.id)+' · '+p.after+'/'+p.max;form.dispatchEvent(new Event('qc-anvil-repair'))}};
 form.addEventListener('qc-anvil-enchant',refresh);
 pane.append(title,item,mode,other,note,button);form.append(pane);refresh();
}
function qcAddAnvilEnchanting(form,msg){
 const lang=(...labels)=>labels[Math.max(0,QC_ENCHANT_LANGS.indexOf(cfg.lang))],name=id=>tr().items[id]||String(id);
 const pane=document.createElement('fieldset');pane.style.cssText='display:grid;gap:6px;min-width:0;margin:0;padding:8px;border:1px solid #758ba8';
 const title=document.createElement('legend');title.textContent=lang('Enchant equipment','Зачаровать снаряжение','Зачарувати спорядження','Encantar equipo');
 const item=document.createElement('select'),book=document.createElement('select'),button=document.createElement('button');
 item.setAttribute('aria-label',lang('Equipment','Снаряжение','Спорядження','Equipo'));
 book.setAttribute('aria-label',lang('Enchanted book','Книга зачарований','Книга зачарувань','Libro encantado'));
 button.type='button';button.textContent=lang('Apply book','Применить книгу','Застосувати книгу','Aplicar libro');
 for(const select of [item,book])select.style.cssText='width:100%;min-width:0;padding:6px;touch-action:auto';
 const note=document.createElement('small');note.setAttribute('aria-live','polite');
 const available=()=>qcStackInventoryRows().filter(([id])=>qcGearMax(id)).slice(0,1000);
 const fillItems=()=>{const current=item.value;item.replaceChildren();for(const [id,index] of available())item.append(new Option(name(id)+(qcStackList(id).length>1?' #'+(index+1):''),id+':'+index));if([...item.options].some(o=>o.value===current))item.value=current};
 fillItems();
 const chosen=()=>item.value.split(':').map(Number);
 const updateCost=()=>{
  const b=QC_ENCHANT_BOOKS.get(+book.value),cost=b?3+b.n*3:0;button.disabled=!b||gameMode==='survival'&&qcMobXp<cost;
  note.textContent=b?(gameMode==='survival'?cost+' XP / '+qcMobXp+' XP':lang('Free in Creative','Бесплатно в творческом','Безкоштовно у творчому','Gratis en creativo')):lang('No compatible books in your inventory','В инвентаре нет подходящих книг','В інвентарі немає підхожих книг','No tienes libros compatibles');
 };
 const fill=()=>{
  const old=book.value;book.replaceChildren();
  for(const id of QC_ENCHANT_BOOKS.keys())if(qcCanEnchant(chosen()[0],id,chosen()[1]))book.append(new Option(name(id),id));
  if([...book.options].some(option=>option.value===old))book.value=old;
  book.disabled=!book.options.length;updateCost();
 };
 item.onchange=fill;book.onchange=updateCost;
 form.addEventListener('qc-anvil-repair',()=>{fillItems();fill()});
 button.onclick=()=>{const result=name(+book.value);if(qcEnchantAtAnvil(chosen()[0],+book.value,chosen()[1])){msg.textContent='✓ '+result;form.dispatchEvent(new Event('qc-anvil-enchant'))}fill()};
 pane.append(title,item,book,button,note);form.append(pane);fill();
}
let qcTableDialog=null;
const QC_TABLE_RING=(()=>{
 const out=[];for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)if(Math.max(Math.abs(x),Math.abs(z))===2)out.push([x,z]);
 return out;
})();
function qcNearbyBookshelves(x,y,z){
 let n=0;
 for(const [a,c] of QC_TABLE_RING){
  const u=x+Math.sign(a),v=z+Math.sign(c);
  for(let dy=0;dy<=1;dy++)
   if(!get(u,y+dy,v)&&get(x+a,y+dy,z+c)===QC_BOOKSHELF&&++n>=15)return 15;
 }
 return n;
}
function qcTableOffers(x,y,z,id,index){
 const count=qcNearbyBookshelves(x,y,z),slot=qcStackOffset(id,index);
 const current=qcEnchantments(qcInvWear[id]?.[slot]);
 const levelSeed=Object.entries(current).reduce((n,[k,l])=>n+(Object.keys(QC_ENCHANT_RULES).indexOf(k)+1)*l*41,0);
 const available=Object.entries(QC_ENCHANT_RULES).filter(([k,[max]])=>!['lure','fortune'].includes(k)&&qcEnchantRulesFor(id,k)&&!qcTridentConflict(k,current)&&(current[k]||0)<max);
 if(!qcStackList(id)[index]||!available.length)return [];
 // Derived from the world, table, stack and existing enchantments. Closing the screen cannot reroll.
 const shown=new Set(),tiers=1+Math.min(2,Math.floor(count/5));
 return [0,1,2].slice(0,tiers).flatMap(tier=>{
  const hash=qcCaveRandom(x+id*23+index,y+3303+tier*719+levelSeed,z+count*41);
  let pool=available.map(([k,[max]])=>({k,n:Math.min(max,1+Math.floor((max-1)*count*(tier+1)/45))}))
    .filter(({k,n})=>(current[k]||0)<n&&(k!=='mending'||count===15&&tier===2&&hash<.08)&&!shown.has(k+':'+n));
  if(!pool.length)return [];
  const rare=pool.find(({k})=>k==='mending');
  const chosen=rare||pool[Math.floor(qcCaveRandom(x+count*5,y+3457+tier*859,z+id*71+index+levelSeed)*pool.length)];
  shown.add(chosen.k+':'+chosen.n);
  return [{...chosen,tier,lapis:tier+1,xp:[6,8+Math.floor(count/2),10+count][tier]}];
 });
}
function qcApplyTableEnchant(x,y,z,id,index,tier){
 if(get(x,y,z)!==QC_ENCHANT_TABLE||gameMode==='spectator')return null;
 if(Math.hypot(P.x-x-.5,P.y+1-y,P.z-z-.5)>6)return null;
 const offer=qcTableOffers(x,y,z,id,index).find(o=>o.tier===tier);
 if(!offer||!qcEnchantRulesFor(id,offer.k))return null;
 if(gameMode==='survival'&&(qcMobXp<offer.xp||!(P.inv[QC_LAPIS]>=offer.lapis)))return null;
 const slot=qcStackOffset(id,index),stack=qcInvWear[id]||=[];
 while(stack.length<slot)stack.push(qcGearMax(id));
 const old=stack[slot];
 stack[slot]=qcDyedWear(id,old,qcWearValue(id,old),{...qcEnchantments(old),[offer.k]:offer.n});
 if(gameMode==='survival'){
  qcMobXp-=offer.xp;
  let n=offer.lapis;while(n){const step=Math.min(n,qcStackList(QC_LAPIS)[0]||0);if(!step)break;qcTakeInvStack(QC_LAPIS,0,step);n-=step}
 }
 dirty=true;renderBar();qcXPUI();sfx('plc');save();return offer;
}
function qcOpenEnchantingTable(x,y,z){
 if(typeof qc15Remote==='function'&&qc15Remote())return false;
 if(qcTableDialog||get(x,y,z)!==QC_ENCHANT_TABLE)return;
 const L={
  en:['Enchanting Table','Equipment','Shelves','Lapis','Close','No compatible equipment','No stronger enchantment here'],
  ru:['Стол зачарований','Снаряжение','Книжные полки','Лазурит','Закрыть','Нет подходящего снаряжения','Здесь нет более сильных чар'],
  uk:['Стіл зачарувань','Спорядження','Книжкові полиці','Лазурит','Закрити','Немає відповідного спорядження','Тут немає сильніших чарів'],
  es:['Mesa de encantamientos','Equipo','Librerías','Lapislázuli','Cerrar','No hay equipo compatible','No hay encantamientos superiores aquí']
 }[cfg.lang];
 const cover=document.createElement('div');cover.id='qc-enchanting-table';cover.setAttribute('role','dialog');cover.setAttribute('aria-modal','true');cover.setAttribute('aria-label',L[0]);
 cover.style.cssText='position:fixed;inset:0;z-index:9999;background:#071324ce;display:grid;place-items:center;padding:12px;touch-action:auto';
 const pane=document.createElement('div');pane.style.cssText='display:grid;gap:10px;box-sizing:border-box;width:min(420px,100%);max-height:calc(100dvh - 24px);overflow:auto;touch-action:pan-y;background:#26243e;border:1px solid #8678ac;border-radius:14px;padding:18px;color:#fff';
 const title=document.createElement('strong');title.textContent=L[0];title.style.fontSize='1.1em';
 const balance=document.createElement('small');balance.style.color='#bfcee9';
 const select=document.createElement('select');select.setAttribute('aria-label',L[1]);select.style.cssText='width:100%;min-width:0;padding:8px;touch-action:auto';
 const buttons=document.createElement('div');buttons.style.cssText='display:grid;gap:6px';
 const status=document.createElement('small');status.setAttribute('role','status');status.style.color='#d8ccf6';
 const done=document.createElement('button');done.type='button';done.textContent=L[4];
 const rows=qcStackInventoryRows().filter(([id])=>qcGearMax(id)).slice(0,1000);
 for(const [id,i] of rows){
  const row=qcInvWear[id]?.[qcStackOffset(id,i)],pct=Math.round(100*qcWearValue(id,row)/qcGearMax(id));
  const labels=Object.entries(qcEnchantments(row)).map(([k,n])=>qcEnchantLabel(k,n));
  select.append(new Option((tr().items[id]||id)+(qcStackList(id).length>1?' #'+(i+1):'')+' · '+pct+'%'+(labels.length?' · '+labels.join(', '):''),id+':'+i));
 }
 const preferred=hotbar[activeSlot]+':'+qcHeldStack(hotbar[activeSlot]);
 if([...select.options].some(option=>option.value===preferred))select.value=preferred;
 const refresh=()=>{
  balance.textContent=L[2]+': '+qcNearbyBookshelves(x,y,z)+'/15 · '+L[3]+': '+(P.inv[QC_LAPIS]||0)+' · '+qcMobXp+' XP';
  buttons.replaceChildren();
  if(!rows.length){buttons.textContent=L[5];select.disabled=true;return}
  const [id,i]=select.value.split(':').map(Number),offers=qcTableOffers(x,y,z,id,i);
  if(!offers.length){buttons.textContent=L[6];return}
  for(const o of offers){
   const label=qcEnchantLabel(o.k,o.n),b=document.createElement('button');b.type='button';
   b.dataset.tier=o.tier;b.textContent=['I','II','III'][o.tier]+' · '+label+(gameMode==='survival'?' · '+o.lapis+' '+L[3]+' / '+o.xp+' XP':'');
   b.disabled=gameMode==='survival'&&(qcMobXp<o.xp||!(P.inv[QC_LAPIS]>=o.lapis));
   b.onclick=()=>{const result=qcApplyTableEnchant(x,y,z,id,i,o.tier);if(result)status.textContent='✓ '+label;refresh();done.focus()};
   buttons.append(b);
  }
 };
 const close=()=>{cover.remove();qcTableDialog=null;resetControls();playing=true;lock()};
 done.onclick=close;select.onchange=()=>{status.textContent='';refresh()};
 cover.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}});
 pane.append(title,balance,select,buttons,status,done);cover.append(pane);document.body.append(cover);qcTableDialog=cover;
 resetControls();playing=false;qc14ReleaseMouse();refresh();(rows.length?select:done).focus();
}
function qcEnchantBurn(m,seconds=4){m.qcEnchantBurn=Math.max(m.qcEnchantBurn||0,seconds);m.qcBurn=Math.max(m.qcBurn||0,seconds)}

/* Durability follows individual items even when the legacy inventory groups equal IDs.
   Omitted array tails represent full-condition units; the first unit is used/equipped/dropped first. */
const QC_GEAR_MAX_EXTRA={37:238,79:64,92:384,340:64,[QC_TRIDENT]:250,[QC_SHIELD]:336};
const qcGearMax=id=>QC_GEAR_ARMOR.get(+id)?.max||QC_GEAR_MAX_EXTRA[id]||([59,131,250,32,1561,2031,1800,190][QC_TOOL_BY_ID.get(+id)?.tier]||0);
let qcInvWear=Object.create(null),qcArmorWear=Object.create(null);
function qcStoredEnchantments(row){
 const e={};for(const [key,n] of Object.entries(qcEnchantments(row)))if(Object.hasOwn(QC_ENCHANT_RULES,key)&&Number.isSafeInteger(n)&&n>0&&n<=QC_COMMAND_ENCHANT_MAX)e[key]=n;
 return e;
}
function qcGearClip(id,raw,n){
 if(+id===QC16_MAP)return qc16MapWear(raw,n);
 if(qcBookIs(id)){
  const out=Array.isArray(raw)?raw.slice(0,n).map(row=>{const book=qcBookMeta(row,id),e=qcStoredEnchantments(row);return Object.keys(e).length?{...book,e}:book}):[];
  while(out.length&&out[out.length-1]===null)out.pop();
  return out;
 }
 const max=qcGearMax(id);if(!Array.isArray(raw)||n<=0)return [];
 const a=Array.from({length:Math.min(n,raw.length)},(_,i)=>{
  const row=raw[i],value=qcWearValue(id,row),rem=max&&Number.isFinite(value)?Math.max(1,Math.min(max,Math.floor(value))):max;
  return qcDyedWear(id,row,rem,qcStoredEnchantments(row));
 });
 while(a.length&&a[a.length-1]===max)a.pop();
 return a;
}
function qcWearForSave(s,inv){
 const out={};for(const [id,count] of Object.entries(inv)){
  const a=qcGearClip(id,s?.[id],count);if(a.length)out[id]=a;
 }
 return out;
}
function qcGearTake(id,n,offset=0){
 if(qcBookIs(id)||id===QC16_MAP){
  const a=qcInvWear[id]||[],part=qcGearClip(id,a.splice(offset,n),n);
  while(a.length&&a[a.length-1]===null)a.pop();
  if(!a.length)delete qcInvWear[id];return part;
 }
 const a=qcInvWear[id]||[],part=qcGearClip(id,a.splice(offset,n),n);
 if(!a.length)delete qcInvWear[id];
 return part;
}
function qcGearPut(id,n,raw){
 if(qcBookIs(id)||id===QC16_MAP){
  const rows=qcGearClip(id,raw,n);if(!rows.length)return;
  const a=qcInvWear[id]||=[];while(a.length<(P.inv[id]||0))a.push(null);
  a.push(...rows);return;
 }
 const max=qcGearMax(id),a=qcInvWear[id]||[],wear=qcGearClip(id,raw,n),cap=qcStackLimit(id);
 if(!a.length&&!wear.length)return;
 const segment=(from,count)=>Array.from({length:count},(_,i)=>wear[from+i]??max);
 let put=0,offset=0;
 if(cap>1)for(const count of qcStackList(id)){
  offset+=count;const size=Math.min(cap-count,n-put);if(!size)continue;
  while(a.length<offset)a.push(max);a.splice(offset,0,...segment(put,size));put+=size;offset+=size;
 }
 if(put<n){const end=(P.inv[id]||0)+put;while(a.length<end)a.push(max);a.push(...segment(put,n-put))}
 while(a.length&&a.at(-1)===max)a.pop();
 if(a.length)qcInvWear[id]=a;
}
function qcWearItem(id,amount=1){
 if(gameMode!=='survival'||!qcGearMax(id)||!(P.inv[id]>0))return;
 const index=qcHeldStack(id),row=qcInvWear[id]?.[index],loss=qcWearLoss(row,amount);if(!loss)return;
 const remaining=qcWearValue(id,row)-loss;
 if(remaining>0){const wear=qcInvWear[id]||=[];while(wear.length<index)wear.push(qcGearMax(id));wear[index]=qcWearSet(row,remaining)}
 else{
  qcTakeInvStack(id,index,1);
  sfx('brk');
 }
 dirty=true;renderBar();
}
function qcArmorEquip(id,autoAssign=true,index=qcHeldStack(id)){
 const gear=QC_GEAR_ARMOR.get(id);if(!gear||!qcStackList(id)[index])return false;
 const [wear]=qcTakeInvStack(id,index,1);
 for(const entry of Object.keys(P.armor))if(QC_GEAR_ARMOR.get(+entry)?.slot===gear.slot&&!qcArmorUnequip(+entry,autoAssign)){
  qcGearPut(id,1,[wear]);P.inv[id]=(P.inv[id]||0)+1;renderBar();return false;
 }
 P.armor[id]=1;if(wear&&!gear.cosmetic)qcArmorWear[id]=wear;else delete qcArmorWear[id];
 dirty=true;renderBar();updateStatsUI();return true;
}
function qcArmorUnequip(id,autoAssign=true){
 if(!P.armor[id])return false;
 if(!qcInventoryRoom(id)){qcInventoryFull();return false}
 qcGearPut(id,1,[qcArmorWear[id]]);P.inv[id]=(P.inv[id]||0)+1;
 delete qcArmorWear[id];delete P.armor[id];
 if(gameMode==='creative'&&autoAssign){
  qcRememberInventoryItem(id);
  if(!hotbar.includes(id)&&!hotbar[activeSlot])hotbar[activeSlot]=id;
 }
 dirty=true;renderBar();updateStatsUI();return true;
}
function qcArmorWearPiece(id,amount){
 if(!P.armor[id]||!qcGearMax(id))return;
 const row=qcArmorWear[id],loss=qcWearLoss(row,amount);
 if(!loss)return;
 const remaining=qcWearValue(id,row)-loss;
 if(remaining>0)qcArmorWear[id]=qcWearSet(row,remaining);
 else{delete qcArmorWear[id];delete P.armor[id];sfx('brk')}
}
function qcArmorDamage(amt){
 if(!(amt>0))return;
 const amount=Math.max(1,Math.floor(amt/4));
 for(const id of Object.keys(P.armor))qcArmorWearPiece(id,amount);
}
// An actual live mob must be responsible. Environment, command damage,
// players, and damage whose source cannot be attributed never reflect.
const QC_THORNS_HITS=new Set([null,'attack','arrow','trident','projectile','ice','sonic','ram','fireball']);
function qcThornsAttack(m,cause){
 return !!(m?.hostile&&m.hp>0&&!m.dead&&QC_THORNS_HITS.has(cause)&&mobs.includes(m));
}
function qcThornsArmor(){
 for(const id of Object.keys(P.armor)){
  if(!P.armor[id]||!QC_GEAR_ARMOR.has(+id)||!qcGearMax(id))continue;
  const level=Math.min(3,Math.max(0,qcEnchantments(qcArmorWear[id]).thorns||0));
  if(level>0&&Math.random()<.15*level)return +id;
 }
 return 0;
}
function qcThornsRetaliate(m,id){
 // One capped retaliation per hit, even if several equipped pieces could proc.
 const damage=qcMitigateDamage(m,1+Math.floor(Math.random()*4));
 if(damage>0){
  m.hp=Math.max(0,m.hp-damage);qcMarkMobHurt(m,.28);
  if(m.hp<=0)m.dead=.45;
 }
 qcArmorWearPiece(id,2);
 dirty=true;
}
const qcEffectUiCache=new WeakMap();
let qcEffectUiNext=0;
function qcEffectUiRoman(level){const n=Math.max(1,Math.floor(level||1));return ['','I','II','III','IV','V'][n]||String(n)}
function qcEffectClock(time){
 if(!(time>0))return qc13Text('Instant','Сразу','Миттєво','Instantánea');
 const n=Math.ceil(time);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
}
function qcEffectPotionInfo(id){return typeof qcPotionDisplay==='function'?qcPotionDisplay(id):null}
function qcEffectPotionLine(p){
 const time=p.time<=0?qcBrewLang('Instant','Мгновенно','Миттєво','Instantáneo'):
  (p.splash?qcBrewLang('Up to ','До ','До ','Hasta '):'')+qcEffectClock(p.time);
 return p.label+' '+qcEffectUiRoman(p.level)+' · '+time;
}
function qcEffectUiRender(now,visible){
 if(now&&now<qcEffectUiNext)return;if(now)qcEffectUiNext=now+150;
 let effects=visible&&P.hp>0&&typeof qcActiveEffects==='function'?qcActiveEffects(P):[];
 if(gameMode==='spectator')effects=effects.filter(e=>qcSpectatorEffects.has(e.key));
 const chips=effects.filter(e=>e&&e.time>0).map(e=>({...e,text:e.label+' '+qcEffectUiRoman(e.level),clock:qcEffectClock(e.time)}));
 for(const id of ['qc-effect-hud','qc-inv-effects']){
  const root=$(id);if(!root)continue;
  const signature=JSON.stringify(chips.map(({text,clock,color})=>[text,clock,color]));
  if(qcEffectUiCache.get(root)===signature)continue;qcEffectUiCache.set(root,signature);
  root.setAttribute('aria-label',qc13Text('Active effects','Активные эффекты','Активні ефекти','Efectos activos'));root.hidden=!chips.length;
  root.replaceChildren(...chips.map(e=>{
   const chip=document.createElement('span');chip.className='qc-effect-chip';chip.setAttribute('role','listitem');
   const dot=document.createElement('i');dot.setAttribute('aria-hidden','true');dot.style.setProperty('--qc-effect-color',e.color||'#bfd5e3');
   const time=document.createElement('b');time.textContent=e.clock;
   chip.append(dot,document.createTextNode(e.text),time);return chip;
  }));
 }
}
function qcGearTooltipLines(id,wear){
 const rows=[],armor=QC_GEAR_ARMOR.get(id),tool=QC_TOOL_BY_ID.get(id),ench=qcEnchantments(wear);
 const fmt=n=>Number(n).toLocaleString(cfg.lang,{maximumFractionDigits:2});
 if(armor){
  const points=fmt(armor.points),percent=fmt(armor.points*3.5);
  rows.push([qc13Text('Armor: ','Защита: ','Захист: ','Armadura: ')+points+' ('+percent+'%)']);
  if(QC_NETHERITE_ARMOR.includes(id))rows.push([qc13Text('Knockback resistance: ','Сопротивление отбрасыванию: ','Опір відкиданню: ','Resistencia al empuje: ')+fmt(QC_NETHERITE_RESISTANCE_PER_PIECE*100)+'%']);
 }
 if(tool){
  const damage=typeof qcMeleeDamage==='function'?qcMeleeDamage(id,wear):qcToolDamage(id)+(ench.sharp||0);
  rows.push([qc13Text('Melee damage: ','Урон в ближнем бою: ','Шкода в ближньому бою: ','Daño cuerpo a cuerpo: ')+fmt(damage)]);
 }
 if(id===92){
  const damage=typeof qcBowDamage==='function'?qcBowDamage(wear,1):5+(ench.power||0);
  rows.push([qc13Text('Fully drawn shot: ','Урон при полном натяжении: ','Шкода при повному натягуванні: ','Daño de disparo a plena carga: ')+fmt(damage)]);
 }
 for(const [key,n] of Object.entries(ench))if(QC_ENCHANT_RULES[key])rows.push([qcEnchantLabel(key,n),true]);
 const max=qcGearMax(id);
 if(max)rows.push([qc13Text('Durability: ','Прочность: ','Міцність: ','Durabilidad: ')+qcWearValue(id,wear)+' / '+max]);
 return rows;
}
let qcGearTipNode=null,qcGearTipOwner=null;
function qcHideGearTooltip(owner){
 if(owner&&owner!==qcGearTipOwner)return;
 if(qcGearTipNode)qcGearTipNode.hidden=true;
 qcGearTipOwner=null;
}
function qcBindGearTooltip(el,id,wear){
 const potion=qcEffectPotionInfo(id);
 if(!potion&&id!==92&&!QC_GEAR_ARMOR.has(id)&&!QC_TOOL_BY_ID.has(id)&&!Object.keys(qcEnchantments(wear)).length)return;
 const name=tr().items[id]||String(id),rows=qcGearTooltipLines(id,wear);
 if(potion)rows.unshift([qcEffectPotionLine(potion),true]);
 el.removeAttribute('title');
 el.setAttribute('aria-label',[name,...rows.map(row=>row[0])].join('. '));
 const show=()=>{
  if(!el.isConnected||$('inv').classList.contains('hide'))return;
  if(!qcGearTipNode){
   qcGearTipNode=document.createElement('div');qcGearTipNode.id='qc-gear-tip';qcGearTipNode.setAttribute('role','tooltip');document.body.append(qcGearTipNode);
  }
  const title=document.createElement('strong');title.textContent=name;
  const content=rows.map(([text,ench])=>{const d=document.createElement('div');d.textContent=text;if(ench)d.className='qc-gear-enchant';return d});
  qcGearTipNode.replaceChildren(title,...content);qcGearTipOwner=el;qcGearTipNode.hidden=false;
  const r=el.getBoundingClientRect(),{width,height}=qcGearTipNode.getBoundingClientRect();
  qcGearTipNode.style.left=Math.max(8,Math.min(innerWidth-width-8,r.left+r.width*.5-width*.5))+'px';
  qcGearTipNode.style.top=Math.max(8,r.top>=height+12?r.top-height-6:Math.min(innerHeight-height-8,r.bottom+6))+'px';
 };
 el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')show()});
 el.addEventListener('pointerleave',()=>qcHideGearTooltip(el));
 el.addEventListener('pointerdown',()=>qcHideGearTooltip(el));
 el.addEventListener('focus',()=>{if(el.matches(':focus-visible'))show()});
 el.addEventListener('blur',()=>qcHideGearTooltip(el));
}
addEventListener('resize',()=>qcHideGearTooltip());
addEventListener('scroll',()=>qcHideGearTooltip(),true);
function qcDurabilityIndicator(el,id,rem){
 const max=qcGearMax(id);if(!max)return;
 const en=qcEnchantments(rem),labels=Object.entries(en).map(([k,n])=>qcEnchantLabel(k,n));
 if(labels.length){el.classList.add('qc-enchanted');el.title=(el.title?el.title+' · ':'')+labels.join(', ')}
 rem=qcWearValue(id,rem);
 el.title=(el.title?el.title+' • ':'')+rem+'/'+max;
 if(rem>=max)return;
 const meter=document.createElement('span');meter.className='qc-durability';
 const fill=document.createElement('i');fill.style.width=(100*rem/max)+'%';fill.style.background='hsl('+Math.round(115*rem/max)+' 86% 55%)';
 meter.append(fill);el.append(meter);
 meter.setAttribute('aria-label',rem+'/'+max);
}

/* Copper ages in the world, not in storage. Waxed stages use their own persistent block IDs. */
const QC_COPPER_ORE=469,QC_COPPER_TORCH=478,QC_COPPER_CHEST=479,QC_LIGHTNING_ROD=489,QC_COPPER_INGOT=518,QC_HONEYCOMB=570;
const QC_COPPER_NUGGET=13284;
const QC_NAME_TAG_NUGGETS=[323,QC14_GOLD_NUGGET,QC_COPPER_NUGGET];
ITEM_EMOJI[QC_COPPER_NUGGET]='';
qcNameItem(QC_COPPER_NUGGET,['Copper Nugget','Медный самородок','Мідний самородок','Pepita de cobre']);
const qcNameTagNuggets=(recipe,ingredient)=>recipe.out===481&&ingredient===323?QC_NAME_TAG_NUGGETS:null;
const QC_COPPER_COLOR=[
 ['#e08852',[1.17,.68,.39]],['#b58c62',[1.02,.79,.59]],['#82a37a',[.66,.94,.73]],['#61a18f',[.49,.91,.80]]
];
const qcCopperAging=new Map(),qcCopperRods=new Set(),qcCopperFlashes=new Map();
let qcCopperAgeTimer=0,qcCopperAgeClock=0;
function qcCopperStageDelay(k,id){
 // 3-5 full day/night cycles per phase; spread nearby placements.
 const hash=Math.imul(k^seed,0x45d9f3b)^Math.imul(id,0x27d4eb2d);
 return QC_DAY_TIME*(3+(hash>>>0)/4294967296*2);
}
function qcCopperSave(){
 return qcCopperAging.size?{qcCopperAge:[qcCopperAgeClock,[...qcCopperAging].map(([k,{id,due}])=>[k,id,due])]}:{};
}
function qcAnyTorch(id){return qcIsTorch(id)||id===QC_REDSTONE_TORCH||id===QC_RS_TORCH_OFF}
const qcTorchDirections=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
function qcTorchMount(x,y,z){
 return data===qcBlockAxisData&&inside(x,y,z)?qcBlockAxes.get(idx(x,y,z))||0:0;
}
function qcTorchBase(x,y,z,dir){
 const [dx,dz]=qcTorchDirections[dir]||qcTorchDirections[0];
 return [x-dx,y-(dir?0:1),z-dz];
}
function qcTorchWallBoxes(id,dir){
 const [dx,dz]=qcTorchDirections[dir], src=T[id][1], red=id===QC_REDSTONE_TORCH;
 return [[1.2,3,6,1.15],[2.65,5.5,9,1.10],[4.1,8.4,12,1.10],[5.7,11.4,14,1.45]].map(([offset,lo,hi,w],i)=>{
  const x=dx===0?8:dx>0?offset:16-offset,z=dz===0?8:dz>0?offset:16-offset;
  return [x-w,lo,z-w,x+w,hi,z+w,red?(i===3?QF_TIP:QF_SHAFT):src];
 });
}
function qcTorchSupported(x,y,z,dir){return qcFireSupport(get(...qcTorchBase(x,y,z,dir)))}
function qcTorchVisual(id){
 if(qcCoralGlow(id))return '';
 if(id===QC_REDSTONE_TORCH)return 'red';
 if(id===QC_COPPER_TORCH)return 'green';
 if(id===QC_SOUL_TORCH||id===224||id===225||id===QC_SOUL_FIRE||id===QC_SOUL_CAMPFIRE||qcIceCrystal(id)||qcEndRod(id))return 'blue';
 if(id===QC_ENCHANT_TABLE)return 'purple';
 if(qcIsTorch(id)||QC_LANTERNS.has(id)||qcNetherLight(id)||id===LAVA_SOURCE||qcIsLightTool(id)&&id>QC_LIGHT_BASE||qcDeepRedOre(id))return 'gold';
 return '';
}
const qcLampColors={red:'#ff705c',green:'#6affae',blue:'#82dfff',purple:'#d69cff',gold:'#ffd078'};
let qcLampFxTime=0,qcLampFxCursor=0;
function qcStepLampParticles(dt){
 if(particles.length>=92||reducedMotion.matches)return;
 qcLampFxTime+=dt;if(qcLampFxTime<.26)return;qcLampFxTime=0;
 const px=Math.floor(P.x),pz=Math.floor(P.z),near=[];
 const collect=(k,id,light=false)=>{
  if(qcCoralGlow(id))return;
  const x=k%N,y=qcIndexY(k),z=(k/N|0)%N;
  const dx=x+.5-P.x,dy=y+.5-P.y,dz=z+.5-P.z;
  if(dx*dx+dy*dy+dz*dz>81)return;
  const above=get(x,y+1,z);if(!light&&!qcAnyTorch(id)&&(isWater(above)||!soft(above)))return;
  near.push({x,y,z,id,light});
 };
 for(const k of torchSet)collect(k,data[k]);
 for(const k of qcLanterns)collect(k,data[k]);
 for(let a=Math.max(0,Math.floor((px-9)/C));a<=Math.min(CHUNKS-1,Math.floor((px+9)/C));a++)
  for(let b=Math.max(0,Math.floor((pz-9)/C));b<=Math.min(CHUNKS-1,Math.floor((pz+9)/C));b++){
   const chunk=a+b*CHUNKS;
   for(const k of qcNetherLights.get(chunk)||[])collect(k,data[k]);
   // Light blocks stay invisible; faint indicators appear only to a player holding a light block.
   if(gameMode==='creative'&&qcIsLightTool(hotbar[activeSlot]))for(const [k,v] of qcLightChunks.get(chunk)||[])if(v.level>0)collect(k,QC_LIGHT_BASE+v.level,true);
  }
 for(let i=0;i<Math.min(near.length,3);i++){
  const {x,y,z,id,light}=near[qcLampFxCursor++%near.length],dir=qcAnyTorch(id)?qcTorchMount(x,y,z):0,[dx,dz]=qcTorchDirections[dir];
  qcParticleEffect(1,x+(dx===0?.5:dx>0?.36:.64),y+(light?.5:qcAnyTorch(id)?dir?.85:.65:QC_LANTERNS.has(id)?.72:1.03),z+(dz===0?.5:dz>0?.36:.64),qcLampColors[qcTorchVisual(id)]||qcLampColors.gold,id===QC_REDSTONE_TORCH?.23:.33);
 }
}

function qcIsTorch(id){return id===35||id===QC_COPPER_TORCH||id===QC_SOUL_TORCH}
function qcCopperTint(id,x,y,z){
 const panel=QC_PANEL_FORMS.get(id);if(panel?.metal>=0)return QC_COPPER_COLOR[panel.metal%4][1];
 if(id>=470&&id<=477)return QC_COPPER_COLOR[(id-470)%4][1];

 if(id===479)return [1.18,.86,.61];
 if(id===489)return qcCopperFlashes.has(idx(x,y,z))?[1.80,1.37,.88]:[1.22,.69,.40];
 return undefined;
}
function qcCopperTouch(k,id){
 if(qcPanelIsAgeable(id)){if(qcCopperAging.get(k)?.id!==id)qcCopperAging.set(k,{id,due:qcCopperAgeClock+qcCopperStageDelay(k,id)});}
 else qcCopperAging.delete(k);
 if(id===489)qcCopperRods.add(k);else{qcCopperRods.delete(k);qcCopperFlashes.delete(k)}
}
function qcCopperStart(saved){
 qcCopperAgeTimer=0;qcCopperAging.clear();qcCopperRods.clear();qcCopperFlashes.clear();
 const clock=saved?.qcCopperAge?.[0];
 qcCopperAgeClock=Number.isFinite(clock)&&clock>=0&&clock<=1e10?clock:0;
 for(let k=0;k<data.length;k++){const id=data[k];if(id===489||qcPanelIsAgeable(id))qcCopperTouch(k,id)}
 const ages=saved?.qcCopperAge?.[1];
 if(Array.isArray(ages))for(const row of ages.slice(0,data.length)){
  if(!Array.isArray(row))continue;
  const [k,id,due]=row,entry=qcCopperAging.get(k);
  if(entry&&entry.id===id&&Number.isFinite(due)&&due>=0&&due<=qcCopperAgeClock+5*QC_DAY_TIME)entry.due=due;
 }
}
function qcStepCopper(dt){
 if(qcCopperFlashes.size){
  for(const [k,remaining] of qcCopperFlashes){
   if(remaining<=dt){
    qcCopperFlashes.delete(k);const [x,,z]=qcChestPos(k);if(data[k]===489)markFurnaceArea(x,z);
   }else qcCopperFlashes.set(k,remaining-dt);
  }
 }
 if(!playing||!worldLoaded||!qcCopperAging.size||!gamerules.randomTickSpeed)return;
 qcCopperAgeTimer+=dt*QC_DAY_RATE*gamerules.randomTickSpeed;
 if(qcCopperAgeTimer<1.75)return;
 qcCopperAgeClock+=qcCopperAgeTimer;qcCopperAgeTimer=0;dirty=true;
 let budget=14;
 for(const [k,row] of qcCopperAging){
  const v=data[k];
  if(!qcPanelIsAgeable(v)){qcCopperAging.delete(k);continue}
  if(v!==row.id){qcCopperTouch(k,v);continue}
  if(row.due>qcCopperAgeClock)continue;
  const [x,y,z]=qcChestPos(k);
  if(Math.abs(P.x-x)>52||Math.abs(P.z-z)>52||Math.abs(P.y-y)>34)continue;
  qcPanelNewAge([x,y,z],v,1);
  if(--budget===0)break;
 }
}
function qcCopperInteract(held,pos){
 const id=get(...pos);
 if(QC_PANEL_FORMS.has(id))return qcPanelMetalInteract(held,pos,id);
 if(id<470||id>477)return false;
 let to=0;
 if(held===QC_HONEYCOMB&&id<474){
  to=id+4;
  if(gameMode==='survival'){if(!(P.inv[held]>0))return false;qcTakeInvStack(held,qcHeldStack(held),1)}
 }else if(qcToolType(held,'axe')&&id>470){
  to=id>=474?id-4:id-1;
  if(gameMode==='survival')qcWearItem(held);
 }
 if(!to)return false;
 setBlock(...pos,to);renderBar();sfx('craft');
 spawnParticles(pos[0]+.5,pos[1]+.65,pos[2]+.5,held===QC_HONEYCOMB?'#ffd67b':'#81c1a4',5);
 return true;
}
function qcCopperLightning(x,z){
 let best=null,range=23;
 for(const k of qcCopperRods){
  const [a,b,c]=qcChestPos(k),d=Math.hypot(x-a-.5,z-c-.5);
  if(d>range||data[k]!==489||!hasSky(a,b,c))continue;
  range=d;best={k,p:[a,b,c]};
 }
 if(!best)return null;
 const [a,b,c]=best.p;
 qcCopperFlashes.set(best.k,.65);markFurnaceArea(a,c);
 spawnParticles(a+.5,b+.93,c+.5,'#fff0a8',14);
 for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)for(let dz=-2;dz<=2;dz++){
  if(dx*dx+dy*dy+dz*dz>6)continue;
  const id=get(a+dx,b+dy,c+dz);
  const p=QC_PANEL_FORMS.get(id);
  if(id>470&&id<=473||p?.metal>0&&p.metal<4&&!p.upper)qcPanelNewAge([a+dx,b+dy,c+dz],id,-2);
 }
 return [a+.5,b+.92,c+.5];
}
function qcPaintCopper(c,id){
 const tint=(id>=470&&id<=477)?QC_COPPER_COLOR[(id-470)%4][0]:id===479?'#df9a76':null;
 if(tint){
  const tile=T[id]?.[1];if(tile===undefined)return false;
  c.save();c.imageSmoothingEnabled=false;c.drawImage(atlas,tile*16,0,16,16,0,0,32,32);
  c.globalCompositeOperation='multiply';c.globalAlpha=.76;c.fillStyle=tint;c.fillRect(0,0,32,32);c.restore();return true;
 }
 c.save();c.scale(2,2);
 const fill=(x,y,w,h,s)=>{c.fillStyle=s;c.fillRect(x,y,w,h)};
 if(id===QC_COPPER_INGOT){
  fill(2,9,10,4,'#593225');fill(4,6,10,5,'#713f2d');fill(3,9,9,3,'#ad5d39');
  fill(5,7,8,4,'#e5955d');fill(6,7,7,1,'#f6bc80');fill(6,10,5,1,'#bb7048');
 }else if(id===478||id===QC_SOUL_TORCH){
  const g=id===478;
  fill(7,4,3,11,g?'#90472f':'#543d36');fill(8,5,1,8,g?'#ba704c':'#74574b');
  fill(6,2,5,4,g?'#258956':'#2385c0');
  fill(7,2,3,3,g?'#68e699':'#5acdfa');fill(8,2,1,3,g?'#b7ffd3':'#c6f5ff');
 }else if(id===489){
  fill(7,4,3,11,'#a76140');fill(8,4,1,11,'#f0a66d');fill(4,1,9,4,'#75432e');fill(5,2,7,2,'#d58b53');fill(6,1,3,1,'#f3b27a');
 }else {c.restore();return false}
 c.restore();return true;
}

/* World save, export & import */
const DEFAULT_RULES={keepInventory:false,randomTickSpeed:1,doFireTick:true,doDaylightCycle:true,doWeatherCycle:true,mobGriefing:true,tntGriefing:true,pvp:false,commandBlockOutput:true};
// Saved worlds lacking this rule retain their older non-PvP behavior.
const QC_NEW_WORLD_RULES={...DEFAULT_RULES,pvp:true};
const QC15_DIFFICULTIES=Object.freeze({
 peaceful:{en:'Peaceful',ru:'Мирная',uk:'Мирна',es:'Pacífica',spawn:0,hunger:0,damage:0},
 easy:{en:'Easy',ru:'Лёгкая',uk:'Легка',es:'Fácil',spawn:.70,hunger:.67,damage:.75},
 normal:{en:'Normal',ru:'Нормальная',uk:'Нормальна',es:'Normal',spawn:1,hunger:1,damage:1},
 hard:{en:'Hard',ru:'Сложная',uk:'Складна',es:'Difícil',spawn:1.34,hunger:1.32,damage:1.4},
 hardcore:{en:'Hardcore',ru:'Хардкор',uk:'Хардкор',es:'Extremo',spawn:1.34,hunger:1.32,damage:1.4}
});
const qc15DifficultyKey=value=>typeof value==='string'&&Object.hasOwn(QC15_DIFFICULTIES,value)?value:'normal';
const qc15Difficulty=()=>QC15_DIFFICULTIES[qc15DifficultyKey(qcHardcore?'hardcore':worldConfig.difficulty)];
const qc15Peaceful=()=>qc15Difficulty().spawn===0;
const DEFAULT_WORLD={type:'normal',biome:'Plains',structures:true,difficulty:'normal'};
function qc15SetDifficulty(key){
 if(qcHardcore||!['peaceful','easy','normal','hard'].includes(key))return false;
 worldConfig={...worldConfig,difficulty:key};nightSpawnT=caveHostileT=hgTimer=0;
 if(qc15Peaceful()){P.hg=20;P.qcRot=0;qc15CullHostiles();updateStatsUI()}
 else if(qcMobDim()==='end'&&!qcBossFlag.dragon&&!mobs.some(m=>m.qcType==='dragon'&&!m.dead))qcAddMob('dragon',[N/2+.5,Math.min(H-5,33),N/2+.5]);
 dirty=true;save();return true;
}
function qc15DifficultyCommand(args){
 const key=args[0],help='Usage: /difficulty [peaceful|easy|normal|hard]';
 if(key&&(!qc15SetDifficulty(({p:'peaceful',e:'easy',n:'normal',h:'hard',0:'peaceful',1:'easy',2:'normal',3:'hard'})[key]||key))){addChat(qcHardcore?qc13Text('Difficulty is locked in Hardcore.','В хардкоре сложность нельзя менять.','У хардкорі складність заблокована.','La dificultad está bloqueada en modo extremo.'):help);return}
 addChat(qc13Text('Difficulty: ','Сложность: ','Складність: ','Dificultad: ')+(qc15Difficulty()[cfg.lang]||qc15Difficulty().en));
}
const clamp=(v,a,b,d)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
function validateWorld(s){
 if(!QCSchema.worldEnvelope(s))throw new Error('Invalid world');
 const addonPlan=qcAddonPlan(s.worldConfig);
 const version=qcGeneratorForSave(s),dim=QC_DIMENSIONS.includes(s.dimension)?s.dimension:'overworld';
 const maxN=version>=4?128:96,maxH=qcDimensionHeight(dim,version);
 // A v1 depth payload opts into the append-only band. Old payloads retain the
 // original validator limits so previously invalid out-of-range keys stay invalid.
 const minY=s.qcDepthVersion===1||qcTallOverworld(version,dim)?qcDimensionMinY(dim,version):0;
 const maxCells=maxN*maxN*(maxH-minY);
 const e={};for(const [k,v] of Object.entries(s.edits)){
  const i=Number(k);if(!Number.isInteger(i)||i<0||i>=maxCells||v===LAVA_FLOW||!(v===0||v===34||Number.isInteger(v)&&(v<QCAddonSchema.START?Object.hasOwn(T,v):addonPlan.byId.get(v)?.kind==='block')))continue;e[i]=v===34?9:v;
 }
 const inv={};for(const [k,v] of Object.entries(s.inv||{})){
  const id=qcSavedItem(+k);
  if((id>=QCAddonSchema.START?addonPlan.byId.has(id):validItem(id))&&Number.isFinite(v)&&v>0)inv[id]=Math.min(100000,(inv[id]||0)+Math.floor(v));
 }
 const rules={...DEFAULT_RULES};for(const key of Object.keys(rules))if(key==='randomTickSpeed')rules[key]=clamp(s.gamerules?.[key],0,5,1);else if(typeof s.gamerules?.[key]==='boolean')rules[key]=s.gamerules[key];
 const wc={...DEFAULT_WORLD,structures:s.worldConfig?.structures!==false,difficulty:qc15DifficultyKey(s.hardcore===true?'hardcore':s.worldConfig?.difficulty==='hardcore'?'normal':s.worldConfig?.difficulty)};if(['flat','normal','biome'].includes(s.worldConfig?.type))wc.type=s.worldConfig.type;if([...BIOMES,'Mountains','Taiga','Warm Ocean'].includes(s.worldConfig?.biome))wc.biome=s.worldConfig.biome;
 if(addonPlan.packages.length)wc.addons=QCAddonSchema.requirements(addonPlan.packages.map(({id,version,hash})=>({id,version,hash})));
 wc.allowCheats=!s.hardcore&&s.worldConfig?.allowCheats!==false;
 if(typeof qcWorldProfileIds==='function')wc.resourcePacks=qcWorldProfileIds(s.worldConfig?.resourcePacks);
 const pos=p=>Array.isArray(p)&&p.length>=3&&p.slice(0,3).every(Number.isFinite)&&p[0]>=.3&&p[0]<=maxN-.3&&p[2]>=.3&&p[2]<=maxN-.3&&p[1]>=minY&&p[1]<=maxH+80;
 const armor={},armorWear={},armorSlots=new Set();
 for(const k of Object.keys(s.ar||{})){
  const gear=QC_GEAR_ARMOR.get(+k);if(!gear||armorSlots.has(gear.slot))continue;
  armorSlots.add(gear.slot);armor[k]=1;
  const [rem]=qcGearClip(k,[s.armorWear?.[k]],1);if(rem)armorWear[k]=rem;
 }
 const invWear=qcWearForSave(s.invWear,inv);
 return {...s,edits:e,inv,ar:armor,invWear,armorWear,worldConfig:wc,gamerules:rules,hardcore:s.hardcore===true,hardcoreDead:s.hardcore===true&&(s.hardcoreDead===true||s.hp===0),mode:s.hardcore===true?'survival':(['creative','survival','adventure','spectator'].includes(s.mode)?s.mode:'survival'),p:pos(s.p)?[...s.p.slice(0,3),clamp(s.p[3],-1e9,1e9,0),clamp(s.p[4],-1.55,1.55,0)]:null,sp:pos(s.sp)?s.sp.slice(0,3):null,hp:clamp(s.hp,0,20,20),hg:clamp(s.hg,0,20,20),wt:clamp(s.wt,0,179.999,0),wtr:clamp(s.wtr,0,Number.MAX_SAFE_INTEGER/QC_WEATHER_TICKS_PER_SECOND,45),wl:Array.isArray(s.wl)?s.wl.filter(v=>Array.isArray(v)&&Number.isInteger(v[0])&&v[0]>=0&&v[0]<maxCells&&Number.isInteger(v[1])&&v[1]>=0&&v[1]<=6):[]};
}
function worldPayload(){const invStacks=qcStackSave();return{invStacks,qcCommandBlocks:qcCBSave(),qcOffHand:qcOffHand?.slice()||null,qcCompassSpawn,hotStacks:qcHotStackRefs.map(r=>r?.slice()||null),qcHives:Object.fromEntries(qcHives),qcSiftCoralsEnabled,...qcOrchardSave(),...qcCampfireSave(),qcCreativeLights:[...qcLightRows].map(([k,q])=>[k,q.level]),...qcDimensionSave(),...qcSaveChests(),...qcCopperSave(),qcBoats:qcBoatPayload(),qcLeads:qcLeadSave(),qcTransport:qcTransportState(),qcArmorStands:qcStandRows(),bedColors:Object.fromEntries(qcBedColors),qc15BedDirs:[...qc15BedDirs],qc15DoubleSlabs:[...qc15DoubleSlabs],qc15Lecterns:[...qc15Lecterns],qc15Furnaces:[...qc15Furnaces],coveredWater:[...qcWaterUnderBlocks],qcLilyDirs:[...qc14LilyDirs],qcBlockAxes:[...qcBlockAxes],cauldrons:qcSaveCauldrons(),qcDeepSurfaceClassic,qcOceanRuinsEnabled,qcOceanRuinClusters,qcWarmOceansEnabled,qcSparseCaveLavaEnabled,qcDirtPocketsEnabled,qcFancyOakEnabled,qcMountainOresEnabled,qcDeepPowderEnabled,qcFrostWalkIce:[...qcFrostWalkIce],qcSigns:[...qcSignEntries].map(([k,[a,b]])=>[k,a,b]),qcFrames:[...qcFrames.values()].map(({k,face,item,wear,glow,copied,turn})=>[k,face,item,wear,!!glow,!!copied,turn||0]),...qcSpawnerSave(),v:'1.6.2',generatorVersion,mode:qcCurrentMode(),qcWorldSpawn:qcCustomWorldSpawn,qcPlayerSpawn:qcCommandPlayerSpawn,qcWorldAge:qcCommandAge,qcWorldDay:qcCommandDay,qcTickRate,qcTickFrozen,hardcore:qcHardcore,hardcoreDead:qcHardcoreDead,qcDeathCause:P.hp<=0?qcDeathCause:null,seed,edits,worldConfig,gamerules,p:[P.x,P.y,P.z,P.yaw,P.pitch],posture:playerHeight(),hp:P.hp,hg:P.hg,qcSat:qcFoodSat(P.qcSat,P.hg),qcElixirs:qcElixirState(P,QC_SELF_ELIXIRS),qcPoison:[P.qcPoison||0,P.qcPoisonBeat||0],qcBurn:[P.qcFireTime||0,P.qcFireBeat||0,!!P.qcSoulBurn],inv:P.inv,invWear:qcInvWear,armorWear:qcArmorWear,hotbar,activeSlot,wt:worldTime,nt:isNight,rn:isRaining,th:isThunder,wtr:weatherTimer,wl:[...wl],sp:P.spawn,ar:P.armor,audioBlocks:qcSaveAudioBlocks(),eggMobs:mobs.filter(m=>(m.placedEgg||qcLeads.has(m)||qcTransportMobSeat(m)||m.qcCharged||m.qcPortalSaved||m.qcUndeadLoadout?.weapon||m.qcUndeadLoadout?.armor.length||m.qcBaby>0&&m.qcNaturalHostile)&&!m.qcType&&!m.qcName&&!qcFarmResident(m.kind)&&!m.dead&&m.hp>0).sort((a,b)=>Number(!!b.qcCharged)-Number(!!a.qcCharged)).map(m=>({id:pickedEgg(m),qcCharged:m.qcCharged===true,portal:m.qcPortalSaved===true,qcNaturalHostile:m.qcNaturalHostile,qcBaby:m.qcBaby,qcBabyUntil:m.qcBabyUntil,coat:m.fish?m.coat:undefined,x:m.x,y:m.y,z:m.z,hp:m.hp,yaw:m.yaw,elixirs:qcElixirState(m,QC_MOB_ELIXIRS),wool:m.kind==='sheep'?m.drop:undefined,sheared:m.sheared,shearTime:m.shearTime,qcHasTrident:m.qcHasTrident,qcUndeadLoadout:m.qcUndeadLoadout||undefined,qcIceCarrier:m.qcIceCarrier===true})),drops:drops.map(d=>({id:d.id,count:d.count,x:d.x,y:d.y,z:d.z,age:d.age,wear:d.wear})).concat(qcTridentSaveDrops(),qcStuckSave()),falling:falling.map(f=>({x:f.x,y:f.y,z:f.z,id:f.id,...(f.recoverSpike?{recoverSpike:true}:{})})),leafQueue,qcFarmMobs:qcSaveFarmMobs(),...qcMobSave()}}
// Keep the exact former autosave before replacing it with the new layout.
let qcDepthSaveWarning=false;
function qcBackupPreDepthSave(){
 const raw=safe(()=>localStorage.getItem(typeof qc15Slot!=='undefined'&&qc15Slot?qc15SlotKey(qc15Slot):'qc_world'));
 if(!raw)return true;
 const prior=safe(()=>JSON.parse(raw));
 if(!prior||prior.qcDepthVersion===1||!Number.isInteger(prior.seed))return true;
 const key='qc_world_pre_depth_'+prior.seed;
 return safe(()=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,raw);return true})===true;
}
function save(){
 // Redstone clocks use ordinary autosave rather than synchronous writes per execution.
 if(qcCBExec){dirty=true;return true;}
 if(typeof qc15Acting!=='undefined'&&qc15Acting)return true;
 if(typeof qc15Guest==='function'&&(qc15Guest()||qc15Remote()))return true;
 if(qcWorldLoading)return false;
 if(!worldLoaded)return true;
 if(!qcBackupPreDepthSave()){
  if(!qcDepthSaveWarning){
   qcDepthSaveWarning=true;
   qcSay('The old autosave is protected. Export this world to keep your changes.','Старое автосохранение защищено. Экспортируй мир, чтобы сохранить изменения.','Старе автозбереження захищене. Експортуй світ, щоб зберегти зміни.','El guardado anterior está protegido. Exporta el mundo para guardar tus cambios.');
  }
  return false;
 }
 return typeof qc15StoreSlot==='function'?qc15StoreSlot():store('qc_world',worldPayload());
}

// The same seed yields the same deposits. Build before applying saved edits.
let qcOceanRuinsEnabled=false,qcOceanRuinClusters=false;
function qcOceanRuins(){
 if(!qcOceanRuinsEnabled||qcDimension()!=='overworld'||!qcStructuresEnabled()||worldConfig.type==='flat')return;
 const sea=qcOceanTopY(),shift=sea-17,seabed=new Set([2,3,5,23,64,466,QC_MAGMA_BLOCK]);
 const floor=(x,z)=>{
  for(let y=sea-2;y>=5+shift;y--)if(seabed.has(get(x,y,z))&&qcAquaticFluid(get(x,y+1,z))===9&&qcAquaticFluid(get(x,y+2,z))===9)return y;
  return -100;
 };
 const candidates=[],done=[],buildings=[];
 for(let x=7;x<N-7;x+=4)for(let z=7;z<N-7;z+=4){
  const a=x+Math.floor(qcCaveRandom(x,2891,z)*3),b=z+Math.floor(qcCaveRandom(x,2892,z)*3);
  const biome=getBiome(a,b);
  if(!qcIsOceanBiome(biome)||get(a,sea,b)!==9||!qcCaveFeatureClear(a,b,1))continue;
  const y=floor(a,b);if(y<6+shift||y>14+shift)continue;
  candidates.push([a,y,b,qcCaveRandom(a,2893,b),biome==='Warm Ocean']);
 }
 candidates.sort((a,b)=>a[3]-b[3]);
 if(qcWarmOceansEnabled){
  const warm=candidates.filter(p=>p[4]),cool=candidates.filter(p=>!p[4]);
  candidates.length=0;
  // Alternate equally valid styles so the first large ocean does not monopolize the map.
  const first=(warm[0]?.[3]??Infinity)<(cool[0]?.[3]??Infinity)?warm:cool,second=first===warm?cool:warm;
  for(let i=0;i<Math.max(first.length,second.length);i++){if(first[i])candidates.push(first[i]);if(second[i])candidates.push(second[i])}
 }
 const footprint=(x,y,z)=>{
  let fits=true;
  const levels=new Map();
  for(let a=-2;a<=2&&fits;a++)for(let b=-2;b<=2;b++){
   const cy=floor(x+a,z+b);
   if(Math.abs(cy-y)>3||get(x+a,sea,z+b)!==9){fits=false;break}
   if(Math.abs(a)<=2&&Math.abs(b)<=2){
    for(let q=y-2;q<=cy;q++)if(!seabed.has(get(x+a,q,z+b))){fits=false;break}
    if(!fits)break;
   }
   levels.set(a+','+b,cy);
  }
  return fits?levels:null;
 };
 const build=(x,y,z,warm,levels,minor)=>{
  const dir=Math.floor(qcCaveRandom(x,2894,z)*4),[dx,dz]=[[1,0],[0,1],[-1,0],[0,-1]][dir];
  const masonry=warm?[QC_SANDSTONE,QC_SMOOTH_SANDSTONE,QC_SANDSTONE]:[460,461,462];
  const put=(a,c,b,id)=>qcBuild(x+a*dx-b*dz,c,z+a*dz+b*dx,id);
  const chest=(a,b,sediment)=>{
   const px=x+a*dx-b*dz,pz=z+a*dz+b*dx;
   qcGeneratedChest('oceanRuins',px,y-1,pz);
   put(a,y,b,sediment);
  };
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   const u=a*dx-b*dz,v=a*dz+b*dx,cy=levels.get(u+','+v),rank=qcCaveRandom(x+u,2895,z+v);
   put(a,y-2,b,masonry[+(rank<.45)]);
   put(a,y-1,b,rank<.28?64:5);
   put(a,y,b,rank<.13?QC_MAGMA_BLOCK:rank<.44?masonry[0]:rank<.65?masonry[1]:rank<.8?64:5);
   for(let top=y+1;top<=cy;top++)put(a,top,b,9);
   const side=Math.max(Math.abs(a),Math.abs(b))===2;
   if(side&&!(a===2&&b===0)&&rank<.66){
    put(a,y+1,b,masonry[rank<.28?1:2]);
    if(Math.abs(a)===2&&Math.abs(b)===2&&rank<.30)put(a,y+2,b,masonry[1]);
   }
  }
  put(-2,y,0,QC_MAGMA_BLOCK);put(2,y,1,QC_MAGMA_BLOCK);put(2,y+1,1,9);put(-2,y+1,0,9);
  chest(-1,-1,5);
  if(!minor)chest(1,1,64);
  else{
   // Surviving sides of a small outbuilding make it distinct from the main ruin.
   for(const [a,b] of [[-2,-2],[-2,-1],[-2,1],[-2,2]])put(a,y+1,b,masonry[0]);
   put(-2,y+2,-2,masonry[1]);put(-2,y+2,2,masonry[1]);
  }
 };
 const offsets=[[6,0],[-6,0],[0,6],[0,-6],[6,6],[-6,6],[6,-6],[-6,-6],[8,2],[-8,-2],[2,-8],[-2,8]];
 for(const [x,y,z,,warm] of candidates){
  if(done.length>=Math.max(3,Math.round(N/48)))break;
  if(done.some(([a,b])=>Math.hypot(a-x,b-z)<(qcOceanRuinClusters?24:22)))continue;
  const main=footprint(x,y,z);if(!main)continue;
  const extras=[];
  if(qcOceanRuinClusters){
   if(buildings.some(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-z))<6))continue;
   const shift=Math.floor(qcCaveRandom(x,2896,z)*offsets.length),wanted=qcCaveRandom(x,2897,z)<.58?2:1;
   for(let i=0;i<offsets.length&&extras.length<wanted;i++){
    const [dx,dz]=offsets[(i+shift)%offsets.length],a=x+dx,b=z+dz;
    if(a<3||b<3||a>N-4||b>N-4||get(a,sea,b)!==9||!qcCaveFeatureClear(a,b,1))continue;
    const bio=getBiome(a,b);
    if(!qcIsOceanBiome(bio)||(bio==='Warm Ocean')!==warm)continue;
    if([...buildings,...extras.map(([u,,v])=>[u,v])].some(([u,v])=>Math.max(Math.abs(a-u),Math.abs(b-v))<6))continue;
    const h=floor(a,b);if(h<6+shift||h>14+shift||Math.abs(h-y)>4)continue;
    const levels=footprint(a,h,b);if(levels)extras.push([a,h,b,levels]);
   }
   if(!extras.length)continue;
  }
  build(x,y,z,warm,main,false);
  qcRememberStructure('ocean_ruins',[x,y,z]);
  for(const [a,h,b,levels] of extras){build(a,h,b,warm,levels,true);buildings.push([a,b])}
  buildings.push([x,z]);done.push([x,z]);
 }
}
function qcMagmaDeposits(){
 const dim=qcDimension();
 if(qcFlatTerrain||worldConfig.type==='flat'||(dim!=='nether'&&dim!=='overworld'))return;
 const underWater=new Set([1,2,3,5,64,106,466]);
 if(dim==='overworld'){
  for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++){
   if(qcCaveRandom(x,1738,z)>.028)continue;
   for(let y=qcOceanTopY()-2;y>=qcOceanTopY()-14;y--){
    if(get(x,y+1,z)!==9||get(x,y+2,z)!==9||!underWater.has(get(x,y,z)))continue;
    data[idx(x,y,z)]=QC_MAGMA_BLOCK;break;
   }
  }
  return;
 }
 for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++)
  for(let y=3;y<H-6;y++){
   const here=get(x,y,z);
   if((here!==199&&here!==200)||qcCaveRandom(x,1823+y,z)>.12)continue;
   const adjacent=isLava(get(x,y+1,z))||horizontal.some(([a,b])=>isLava(get(x+a,y,z+b))||isLava(get(x+a,y+1,z+b)));
   if(adjacent)data[idx(x,y,z)]=QC_MAGMA_BLOCK;
  }
}
function qcLapisDeposits(){
 if(qcDimension()!=='overworld'||worldConfig.type==='flat')return;
 const offsets=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]];
 for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
  const mountain=getBiome(x,z)==='Mountains';
  for(let y=3;y<(mountain?H-3:Math.min(H-3,36));y++){
   if(get(x,y,z)!==3)continue;
   const n=qcCaveRandom(x,y+2273,z);
   if(n>.013)continue;
   const exposed=offsets.some(([a,b,c])=>!get(x+a,y+b,z+c));
   if(n>(mountain?.006:.0035)+(exposed?.005:0))continue;
   data[idx(x,y,z)]=QC_LAPIS_ORE;
   for(let i=0;i<offsets.length;i++){
    const [a,b,c]=offsets[i];
    if(get(x+a,y+b,z+c)===3&&qcCaveRandom(x+i*5,y+2399+i,z-i*3)<.22)data[idx(x+a,y+b,z+c)]=QC_LAPIS_ORE;
   }
  }
 }
}
function qcRedstoneDeposits(){
 if(qcDimension()!=='overworld'||worldConfig.type==='flat')return;
 for(let y=2;y<=19;y++)for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
  const depth=(20-y)/18,n=qcCaveRandom(x,y+1043,z);
  if(n>.0006+.0208*depth*depth||get(x,y,z)!==3)continue;
  data[idx(x,y,z)]=QC_REDSTONE_ORE;
  for(const [i,[a,b,c]] of [[1,0,0],[0,0,1],[-1,0,0],[0,-1,0]].entries()){
   const h=y+b;if(h<2||get(x+a,h,z+c)!==3)continue;
   if(qcCaveRandom(x+3*i,y+1159,z-5*i)<.29+.31*depth)data[idx(x+a,h,z+c)]=QC_REDSTONE_ORE;
  }
 }
}
// Terrain and material IDs are appended. The migrated positive layer is never re-indexed.
const QC_DEEPSLATE=7900,QC_COBBLED_DEEPSLATE=7901,QC_DEEP_LIT_REDSTONE=340;
const qcDeepOres=[
 [7902,24,33,330,['Deepslate Coal Ore','Глубинная угольная руда','Глибинна вугільна руда','Mena de carbón de pizarra profunda'],['#24222b','#34323a','#4f4c56'],.0017,0],
 [7903,25,25,331,['Deepslate Iron Ore','Глубинная железная руда','Глибинна залізна руда','Mena de hierro de pizarra profunda'],['#715747','#b88264','#e0b393'],.0041,31],
 [7904,469,469,332,['Deepslate Copper Ore','Глубинная медная руда','Глибинна мідна руда','Mena de cobre de pizarra profunda'],['#6d4f48','#c17853','#85a882'],.0038,518],
 [7905,26,26,333,['Deepslate Gold Ore','Глубинная золотая руда','Глибинна золота руда','Mena de oro de pizarra profunda'],['#90652d','#dca741','#ffe378'],.0044,32],
 [7906,1653,1654,334,['Deepslate Redstone Ore','Глубинная редстоуновая руда','Глибинна редстоунова руда','Mena de redstone de pizarra profunda'],['#6c2339','#c84450','#ef6969'],.0085,0],
 [7907,5801,5802,335,['Deepslate Lapis Lazuli Ore','Глубинная лазуритовая руда','Глибинна лазуритова руда','Mena de lapislázuli de pizarra profunda'],['#2f3e87','#526dd0','#8099ef'],.0047,0],
 [7908,88,89,336,['Deepslate Diamond Ore','Глубинная алмазная руда','Глибинна алмазна руда','Mena de diamante de pizarra profunda'],['#2c7380','#54bec4','#a6f7e8'],0,0],
 [7909,587,586,337,['Deepslate Emerald Ore','Глубинная изумрудная руда','Глибинна смарагдова руда','Mena de esmeralda de pizarra profunda'],['#245845','#419444','#9ce788'],.00065,0]
];
const qcDeepOreById=new Map(qcDeepOres.map(r=>[r[0],r]));
const qcDeepRedOre=id=>id===QC_REDSTONE_ORE||id===7906;
let qcDeepSurfaceClassic=true;
for(const [id,tiles,name] of [
 [QC_DEEPSLATE,[338,338,338],['Deepslate','Глубинный сланец','Глибинний сланець','Pizarra profunda']],
 [QC_COBBLED_DEEPSLATE,[339,339,339],['Cobbled Deepslate','Дроблёный глубинный сланец','Колотий глибинний сланець','Adoquín de pizarra profunda']]
]){
 T[id]=tiles;qcNameItem(id,name);
}
{
 const art=(tile,cb)=>{
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   cx.fillStyle=cb(x,y);cx.fillRect(tile*16+x,y,1,1);
  }
 };
 const slate=['#303039','#3e3c46','#484650','#53505b','#615c67'];
 art(338,(x,y)=>{
  const seam=(y+((x*3)>>>3))%6===0;
  const n=(x*31+y*19+(x*y)*7)%23;
  return slate[seam?(n<5?0:1):n<4?1:n>18?4:n>11?3:2];
 });
 art(339,(x,y)=>{
  const seam=y%5===0||(x+((y/5)|0)*3)%7===0;
  const n=(x*13+y*29+x*y)%17;
  return slate[seam?0:n<4?1:n>12?4:2];
 });
 for(const [id,, ,tile,name,palette] of qcDeepOres){
  T[id]=[tile,tile,tile];qcNameItem(id,name);
  cx.drawImage(atlas,338*16,0,16,16,tile*16,0,16,16);
  const type=id-7902;
  for(const [i,[x,y]] of [[4,3],[11,4],[6,9],[12,12],[3,13]].entries()){
   const ox=x+((type+i*3)%3)-1,oy=y+((2*type+i)%3)-1;
   for(const [a,b,c] of [[-1,0,0],[0,-1,1],[0,0,2],[1,0,1],[0,1,0],[1,1,0]]){
    if((i+type)%4===0&&a>0)continue;
    cx.fillStyle=palette[c];cx.fillRect(tile*16+ox+a,oy+b,1,1);
   }
  }
  COL[tile]=palette[1];
 }
 const red=cx.getImageData(334*16,0,16,16);
 for(let i=0;i<red.data.length;i+=4)if(red.data[i]>red.data[i+1]*1.45){
  red.data[i]=Math.min(255,red.data[i]*1.38+23);
  red.data[i+1]=Math.min(147,red.data[i+1]+13);
 }
 cx.putImageData(red,QC_DEEP_LIT_REDSTONE*16,0);
 COL[338]='#484650';COL[339]='#3e3c46';tex.needsUpdate=true;
}

const QC_MOUNTAIN_ORES=new Set([24,25,26,88,469,QC_EMERALD_ORE,QC_LAPIS_ORE,QC_REDSTONE_ORE]);
function qcOuterMountainFace(x,y,z,heights){
 const h=heights[x+N*z];
 if(y>=h-2)return true;
 for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(y>=heights[x+a+N*(z+b)]-1&&!get(x+a,y,z+b))return true;
 return false;
}
function* qcMountainOrePass(){
 const heights=qcAzaleaSurfaceHeights;
 if(!qcMountainOresEnabled||qcDimension()!=='overworld'||worldConfig.type==='flat'||!heights)return;
 for(let x=2;x<N-2;x++){
  if(x%6===0)yield;
  for(let z=2;z<N-2;z++){
   const mountain=getBiome(x,z)==='Mountains'||qcMountainWeight(x,z)>.67,h=heights[x+N*z];
   for(let y=2;y<=h;y++){
    const k=idx(x,y,z),id=data[k];
    if(QC_MOUNTAIN_ORES.has(id)){
     if(mountain&&qcOuterMountainFace(x,y,z,heights)&&qcCaveRandom(x,y+8411,z)<.83){data[k]=3;continue}
     if(id===24&&y<25&&qcCaveRandom(x,y+8412,z)>(.59+.41*Math.min(1,y/25)))data[k]=3;
     continue;
    }
    if(id!==3)continue;
    const sheltered=y<h-4&&(!mountain||!qcOuterMountainFace(x,y,z,heights)),rr=qcCaveRandom(x,y+8413,z);
    if(sheltered&&rr<(mountain?.0016:y<=15?.00014:0)){data[k]=QC_EMERALD_ORE;continue}
    if(!sheltered)continue;
    if(y>=23&&rr<.0017*Math.min(1,(y-22)/16)){data[k]=24;continue}
    if(!mountain||y>h-6||qcCaveRandom(x>>1,(y>>1)+8414,z>>1)>.014||rr>.73)continue;
    const t=qcCaveRandom(x>>1,(y>>1)+8415,z>>1);
    data[k]=t<.29?(y>=18?24:25):t<.64?25:t<.84?469:t<.93?QC_LAPIS_ORE:y<16?QC_REDSTONE_ORE:26;
   }
  }
 }
}
function qcDirtPockets(){
 if(!qcDirtPocketsEnabled||qcDimName!=='overworld'||worldConfig.type==='flat')return;
 const base=id=>id===3||id===23||id===QC_DEEPSLATE,tryDirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 for(let gx=7;gx<N-7;gx+=11)for(let gz=7;gz<N-7;gz+=11){
  if(qcCaveRandom(gx,8100,gz)>.19)continue;
  const x=gx+Math.floor(qcCaveRandom(gx,8101,gz)*6)-3,z=gz+Math.floor(qcCaveRandom(gx,8102,gz)*6)-3;
  const low=Math.max(MIN_Y+5,-28),span=13-low;
  const from=low+Math.floor(qcCaveRandom(x,8103,z)*span);let center=null;
  for(let i=0;i<9;i++){
   const y=from+(i%2?1:-1)*Math.ceil(i/2);
   if(y<low||y>13||!base(get(x,y,z))||hasSky(x,y+3,z)||!qcCaveFeatureClear(x,z,2))continue;
   if(!center||tryDirs.some(([a,b,c])=>!get(x+a,y+b,z+c)))center=[x,y,z];
   if(tryDirs.some(([a,b,c])=>!get(x+a,y+b,z+c)))break;
  }
  if(!center)continue;
  const y=center[1];
  for(let dx=-2;dx<=2;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-2;dz<=2;dz++){
   if((dx*dx+dz*dz)*.3+dy*dy*.58>1+qcCaveRandom(x+dx,y+8105+dy,z+dz)*.28||!base(get(x+dx,y+dy,z+dz)))continue;
   const k=idx(x+dx,y+dy,z+dz);data[k]=2;
  }
 }
}
function* qcGenerateDeepslate(){
 if(qcDimName!=='overworld'||MIN_Y>=0)return;
 const n=N,low=MIN_Y,sk=seed%347,write=(x,y,z,v)=>{data[idx(x,y,z)]=v;};
 const sin=Math.sin,cos=Math.cos;
 const flat=worldConfig.type==='flat',tall=qcTallOverworld(),connected=!!qcConnectedCaveMask;
 // Two branching tunnel systems, with undulating ceilings and junctions.
 for(let x=0;x<n;x++)for(let z=0;z<n;z++){
  if(z===0&&x%6==0)yield;
  const floorVariation=qcCaveRandom(x,7900,z);
  if(get(x,0,z)===11)write(x,0,z,QC_DEEPSLATE);
  const a=(x+sk*.73)*.217,b=(z-sk*.54)*.193,c=(x-z+sk)*.087,d=(x+z-sk)*.112;
  const upper=-6+sin(a*.38)*cos(b*.48)*3.2,lower=low+11+sin(c)*cos(d*.75)*3;
  for(let y=low;y<0;y++){
   const depth=y-low,k=idx(x,y,z);
   if(depth===0||(tall?depth<5&&qcCaveRandom(x,y+7899,z)<(5-depth)*.19:depth===1&&floorVariation<.56||depth===2&&floorVariation<.18)){data[k]=11;continue}
   if((flat&&!qcStructuresEnabled())||x<1||z<1||x>=n-1||z>=n-1){data[k]=QC_DEEPSLATE;continue}
   if(connected){data[k]=qcPlannedCave(k)?0:QC_DEEPSLATE;continue;}
   const passages=sin(a+y*.22)+cos(b-y*.134)+sin(c+y*.101)*.53;
   const chambers=sin(a*.85-y*.177)*cos(b*.68+y*.14)+sin(d+y*.156)*.44;
   const junction=sin(a*.6+y*.259)+sin(b*.6-y*.155)+cos(d+y*.131)*.6;
   const hollow=depth>4&&(
     Math.abs(y-upper)<(tall?2.65:3.25)&&passages>(tall?1.07:.78)||
     Math.abs(y-lower)<(tall?3.4:4.0)&&chambers>(tall?.48:.34)||
     junction>(tall?1.84:1.62)&&y<-3&&y>low+7&&Math.abs(y-(lower+upper)/2)<(tall?17:8.6)
   );
   data[k]=hollow?0:QC_DEEPSLATE;
  }
 }
 qcConnectedCaveMask=null;
 if((!flat||qcStructuresEnabled())&&!connected){
  // Below the existing caves, dry stair-step chimneys through the former bedrock.
  // Never carve any nonnegative player edit or gate room wall.
  for(let gx=5;gx<n-5;gx+=8)for(let gz=5;gz<n-5;gz+=8){
   const x=gx+Math.floor(qcCaveRandom(gx,7912,gz)*4)-2,z=gz+Math.floor(qcCaveRandom(gx,7913,gz)*4)-2;
   if(get(x,1,z)!==0||get(x,2,z)!==0||get(x,0,z)!==QC_DEEPSLATE||qcCaveRandom(x,7914,z)>.70)continue;
   const bend=qcCaveRandom(x,7915,z)<.5?-1:1;
   for(let i=0;i<9;i++){
    const a=x+bend*Math.floor(i/3),y=-i;
    if(y<=low+4)break;
    if(y===0)write(a,y,z,0);
    else for(let b=0;b<2;b++)write(a,y,z+b,0);
   }
  }
  // Broad lava pools in deep cave bowls. Keep solid floors so lava remains a lake.
  for(let gx=10;gx<n-9;gx+=16)for(let gz=10;gz<n-9;gz+=16){
   const roll=qcCaveRandom(gx,7920,gz);
   if(roll>(qcSparseCaveLavaEnabled?.48:.59))continue;
   const x=gx+Math.floor(qcCaveRandom(gx,7921,gz)*5)-2,z=gz+Math.floor(qcCaveRandom(gx,7922,gz)*5)-2;
   const lavaY=low+6+Math.floor(qcCaveRandom(x,7923,z)*5),rx=5+Math.floor(qcCaveRandom(x,7924,z)*5),rz=4+Math.floor(qcCaveRandom(x,7925,z)*5);
   if(qcSparseCaveLavaEnabled&&roll>.18&&[[0,0],[-(rx>>1),0],[rx>>1,0],[0,-(rz>>1)],[0,rz>>1]].some(([a,b])=>qcCaveAt(x+a,lavaY+1,z+b)==='Ice'))continue;
   for(let a=-rx;a<=rx;a++)for(let b=-rz;b<=rz;b++){
    const r=(a/rx)**2+(b/rz)**2;
    if(r>1||x+a<1||x+a>=n-1||z+b<1||z+b>=n-1)continue;
    const tex=qcCaveRandom(x+a,7926,z+b),h=Math.ceil(2.0+(1-r)*3.9+tex);
    // Rebuild the bowl and its lip, leaving headroom around the whole lake.
    if(r<.64+tex*.08){
     write(x+a,lavaY-1,z+b,QC_DEEPSLATE);
     write(x+a,lavaY,z+b,LAVA_SOURCE);
    }else write(x+a,lavaY,z+b,QC_DEEPSLATE);
    for(let i=1;i<=h;i++)write(x+a,lavaY+i,z+b,0);
   }
   // An inclined dry exit connects the bowl with the lower tunnel network.
   for(let i=0;i<6;i++){
    const a=x+Math.floor(rx*.55)+i,b=z+Math.floor(rz*.40);
    if(a>=n-1||b>=n-1)break;
    const y=lavaY+1+Math.floor(i/2);
    for(let t=0;t<3;t++)write(a,y+t,b,0);
   }
  }
 }
 if(connected){
  // Deep lava pockets occupy floors of the connected system instead of carving isolated bowls.
  for(let x=2;x<N-2;x++){
   if(x%12===0)yield;
   for(let z=2;z<N-2;z++)for(let y=low+5;y<=-50;y++){
    if(get(x,y,z)||get(x,y+1,z)||get(x,y-1,z)!==QC_DEEPSLATE)continue;
    const pool=Math.sin((x+seed%53)*.21)*Math.cos((z-seed%41)*.18)+.36*Math.sin((x-z+y)*.29);
    if(pool>.75&&y<low+12)write(x,y,z,LAVA_SOURCE);
   }
  }
 }
 // Ore passes affect only slate: caves and lava remain unchanged. Coherent vein
 // rolls use tiny 2x2x2 cells, but a second roll leaves some gaps between ore faces.
 for(let x=1;x<n-1;x++)for(let z=1;z<n-1;z++){
  const mountain=getBiome(x,z)==='Mountains';
  if(tall&&z===1&&x%8===1)yield;
  for(let y=low+(tall?1:3);y<0;y++){
   if(get(x,y,z)!==QC_DEEPSLATE)continue;
   const d=(-y-1)/(Math.abs(low)-1),r=qcCaveRandom(x>>1,(y>>1)+7950,z>>1);
   let cumulative=0;
   for(const [id,,,,,,rate] of qcDeepOres){
    let p=rate;
    if(id===7908)p=tall?(y<=-50?.0095+.0085*d:.0013+.0075*d*d):y>-7?.0011:(qcDeepSurfaceClassic?.028+.021*d:.0047+.010*d);
    else if(id===7909)p=qcMountainOresEnabled?(mountain?.0013:.00015)*(1-.45*d):mountain?p:0;
    else if(id===7902)p*=qcMountainOresEnabled?1.35-.99*d:1.15-.63*d;
    else if(id===7904)p*=1.15-.63*d;
    if(qcMountainOresEnabled&&mountain&&[7903,7904,7905,7906,7907].includes(id))p*=1.18;
    if(r>(cumulative+=p))continue;
    if(qcCaveRandom(x,y+7967,z)<.72)write(x,y,z,id);
    break;
   }
  }
 }
 // Let the familiar cave biomes continue into the slate without moving the old ones.
 if(!flat||qcStructuresEnabled()){
  for(let x=1;x<n-1;x++)for(let z=1;z<n-1;z++){
   if(tall&&z===1&&x%8===1)yield;
   const province=qcCaveProvince(x,z);
   for(let y=low+4;y<-1;y++){
    const id=get(x,y,z),denseDripstone=generatorVersion>=QC_DRIPSTONE_GENERATOR;
    if(id!==0&&(!denseDripstone||id!==QC_DEEPSLATE))continue;
    const t=qcCaveTypeAt(x,y,z,province);
    if(!t)continue;
    const r=qcCaveRandom(x,y+7990,z);
    if(denseDripstone&&t===2){
     const rich=qcDripstoneCluster(x,y,z);
     if(id===0){
      const below=get(x,y-1,z),above=get(x,y+1,z);
      if((below===QC_DEEPSLATE||below===QC_DRIPSTONE_BLOCK)&&r<(rich?.61:.29))qcNaturalSpike(x,y,z,213);
      else if((above===QC_DEEPSLATE||above===QC_DRIPSTONE_BLOCK)&&qcCaveRandom(x,y+8361,z)<(rich?.59:.28))qcNaturalSpike(x,y,z,218);
     }else if(r<(rich?.85:.47)&&(!get(x-1,y,z)||!get(x+1,y,z)||!get(x,y,z-1)||!get(x,y,z+1)||!get(x,y-1,z)||!get(x,y+1,z)))write(x,y,z,QC_DRIPSTONE_BLOCK);
     continue;
    }
    if(id!==0)continue;
    if(get(x,y-1,z)===QC_DEEPSLATE&&r<.58){
     write(x,y-1,z,[0,211,QC_DEEPSLATE,214,215,217][t]);
     if(r<.09&&t<=4){if(t===1)write(x,y,z,212);else qcNaturalSpike(x,y,z,[0,0,213,1592,216][t])}
    }
    if(get(x,y+1,z)===QC_DEEPSLATE&&r>.90){
     if(t>=2&&t<=4)qcNaturalSpike(x,y,z,[0,0,218,219,1591][t]);
    }
   }
  }
 }
 if(qcSparseCaveLavaEnabled&&(!flat||qcStructuresEnabled())){
  // Paint veins only on exposed slate, after ores and the cave shell are in place.
  for(let x=1;x<n-1;x++)for(let z=1;z<n-1;z++){
   if(qcCaveProvince(x,z)!==3)continue;
   if(z===1&&x%12===1)yield;
   for(let y=low+4;y<-1;y++){
    if(get(x,y,z)!==QC_DEEPSLATE||qcCaveTypeAt(x,y,z,3)!==3)continue;
    const seam=sin((x+sk)*.32+y*.30)+cos((z-sk)*.36-y*.22)+.7*sin((z+x-y)*.28);
    const patch=qcCaveRandom(x>>2,(y>>1)+7978,z>>2);
    if(seam+.80*(patch-.5)<.45)continue;
    if(get(x-1,y,z)===0||get(x+1,y,z)===0||get(x,y-1,z)===0||get(x,y+1,z)===0||get(x,y,z-1)===0||get(x,y,z+1)===0)write(x,y,z,226);
   }
  }
 }
 if(!qcDeepSurfaceClassic)for(let y=1;y<13;y++)for(let x=0;x<n;x++)for(let z=0;z<n;z++)
  if(get(x,y,z)===88&&qcCaveRandom(x,y+7987,z)<.91)write(x,y,z,3);
}

function qcSlateBoundaryNoise(x,y,z,scale,height,salt){
 const ax=Math.floor(x/scale),az=Math.floor(z/scale),ay=Math.floor(y/height);
 const fx=smooth(0,1,x/scale-ax),fy=smooth(0,1,y/height-ay),fz=smooth(0,1,z/scale-az);
 const row=(iy,iz)=>mix(qcCaveRandom(ax,iy+salt,iz),qcCaveRandom(ax+1,iy+salt,iz),fx);
 return mix(mix(row(ay,az),row(ay,az+1),fz),mix(row(ay+1,az),row(ay+1,az+1),fz),fy);
}
function* qcBlendDeepslateBoundary(){
 if(qcDimName!=='overworld'||MIN_Y>=0||generatorVersion<18||worldConfig.type==='flat')return;
 // Large, gently rolling bands intermingle with smaller coherent pockets at Y=0.
 // Run after existing ore, cave and structure placement; only the two base rocks can change.
 for(let x=1;x<N-1;x++){
  if(x%8===0)yield;
  for(let z=1;z<N-1;z++){
   const base=-.5+7.2*(qcSlateBoundaryNoise(x,0,z,15,5,8064)-.5);
   for(let y=-7;y<=6;y++){
    const key=idx(x,y,z),id=data[key];if(id!==3&&id!==QC_DEEPSLATE)continue;
    const offset=Math.abs(y-base)<=3.2?6.4*(qcSlateBoundaryNoise(x,y,z,5,3,8096)-.5):0;
    data[key]=(qcTallOverworld()&&y<=0)||y<base+offset?QC_DEEPSLATE:3;
   }
  }
 }
}

// Surface trees indicate a real lush cave underneath, rather than a cave climate alone.
const QC_AZALEA_GREEN=7980,QC_AZALEA_LEAVES=7981,QC_FLOWERING_AZALEA_LEAVES=7982,QC_ROOTED_DIRT=7983,QC_COARSE_DIRT=7984;
const QC_ROOTED_DIRT_TILE=1516,QC_LEGACY_ROOTED_DIRT_TILE=501;
const QC_DIRT_PATH=7985,QC_DIRT_PATH_TILE=1520,qcDirtPathSoils=new Set([1,2,106,229,235,QC_ROOTED_DIRT,QC_COARSE_DIRT]);
T[QC_DIRT_PATH]=[QC_DIRT_PATH_TILE,QC_DIRT_TILE,QC_DIRT_TILE];
SHAPED.add(QC_DIRT_PATH);QC_SHOVEL_BLOCKS.add(QC_DIRT_PATH);
qcNameItem(QC_DIRT_PATH,['Dirt Path','Тропинка','Стежка','Sendero de tierra']);
if(!qcAtlasClaim(QC_DIRT_PATH_TILE,'soil/dirt-path'))throw Error('Duplicate dirt path tile');
COL[QC_DIRT_PATH_TILE]='#aa8951';
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const grain=(x*13+y*23+x*y*7)%31,wear=Math.sin(x*.84+y*.25)+Math.cos(y*.92-x*.47);
 cx.fillStyle=grain<4?'#82683d':grain>27?'#c9a96c':wear>.68?'#b3945b':wear<-.76?'#977744':'#aa8951';
 cx.fillRect(qcAtlasTileX(QC_DIRT_PATH_TILE)+x,qcAtlasPixelY(QC_DIRT_PATH_TILE)+y,1,1);
}
tex.needsUpdate=true;
const qcAzaleaPlants=new Set([QC_AZALEA_GREEN,QC_AZALEA]);
const qcAzaleaGround=new Set([1,2,106,211,229,235,QC_ROOTED_DIRT,QC_COARSE_DIRT]);
for(const [id,tile,names] of [
 [QC_AZALEA_GREEN,498,['Azalea','Азалия','Азалія','Azalea']],
 [QC_AZALEA_LEAVES,357,['Azalea Leaves','Листва азалии','Листя азалії','Hojas de azalea']],
 [QC_FLOWERING_AZALEA_LEAVES,358,['Flowering Azalea Leaves','Цветущая листва азалии','Квітуче листя азалії','Hojas de azalea florecida']],
 [QC_ROOTED_DIRT,QC_ROOTED_DIRT_TILE,['Rooted Dirt','Корнистая земля','Корениста земля','Tierra enraizada']],
 [QC_COARSE_DIRT,502,['Coarse Dirt','Каменистая земля','Кам’яниста земля','Tierra estéril']]
]){
 T[id]=Array(3).fill(tile);qcNameItem(id,names);
}
PLANT.add(QC_AZALEA_GREEN);
LEAF_SET.add(QC_AZALEA_LEAVES);LEAF_SET.add(QC_FLOWERING_AZALEA_LEAVES);
QC_SHOVEL_BLOCKS.add(QC_ROOTED_DIRT);QC_SHOVEL_BLOCKS.add(QC_COARSE_DIRT);
qcPaintPlantTile(498,(x,y)=>{
 const left=(x-5)**2+(y-8)**2,right=(x-10)**2+(y-7)**2;
 if(left<16||right<21)return ['#52782e','#92aa4c','#657d35'][(x*7+y*5+x*y)%3];
 if(y>=9&&Math.abs(x-7-(y<12?1:0))<=1)return x===7?'#a5865e':'#684632';
});
// Dense, rounded azalea leaves with pierced shade pockets. Flowers share
// the same foliage rather than replacing it with a wall of pink pixels.
const qcAzaleaFronds=[
 [1,2,3,2,-1],[7,2,4,2,1],[12,1,3,2,-1],[14,6,4,3,1],
 [4,6,4,3,1],[9,7,3,2,-1],[0,10,4,3,1],[6,11,4,3,-1],
 [12,12,3,3,1],[2,15,3,2,-1],[10,15,4,2,1]
];
const qcAzaleaBlossoms=[[3,4,0],[11,9,1],[5,13,2]];
for(const [flower,tile] of [357,358].entries()){
 cx.clearRect(tile*16,0,16,16);
 COL[tile]=flower?'#78825a':'#54794b';
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const n=(x*13+y*23+x*y*11)%37;
  let closest=Infinity,di=0,du=0,dv=0;
  for(const [j,[ax,ay,w,h,slant]] of qcAzaleaFronds.entries()){
   const v=(y-ay+24)%16-8,u=(x-ax+24)%16-8 + v*slant*.34;
   const f=(u/w)**2+(v/h)**2;
   if(f<closest){closest=f;di=j;du=u;dv=v}
  }
  let color;
  if(closest<=1.12){
   const midrib=Math.abs(dv-du*.30)<.44&&Math.abs(du)>1.2;
   color=closest>.81?'#304d38':midrib||n<5?'#8caa61':
    dv<-1?'#668f50':n>28||di%3===0?'#547e49':'#416441';
  }else if(closest<1.8&&n%5!==0)color=n<7?'#33523e':'#243b32';
  if(closest>.63&&n<6)color=null;
  if(flower)for(const [a,b,i] of qcAzaleaBlossoms){
   const u=x-a,v=y-b;
   if(u===0&&v===0){color='#f0d9ac';break}
   if(Math.abs(u)+Math.abs(v)===1){color=v<0||u<0?'#cf9feb':'#a972cf';break}
   if((i%2?u===1:u===-1)&&v===-1||Math.abs(u)===1&&v===1){color='#7953a5';break}
  }
  if(color){cx.fillStyle=color;cx.fillRect(tile*16+x,y,1,1)}
 }
}
// Flat, exposed roots with three overlapping branches. Keep the existing
// rooted-dirt tile for pack overrides and all inventory/world renderers.
const qcRootedDirtPaths=[
 {w:1.0,points:[[-1,10],[2,9],[5,10],[8,7],[11,8],[14,6],[16,6]],tips:[
  [[2,9],[3,6],[1,4]],[[5,10],[6,13],[8,16]],[[11,8],[12,11],[15,13]]
 ]},
 {w:.86,points:[[4,-1],[5,2],[7,4],[7,6],[9,8],[10,11],[9,14],[11,16]],tips:[
  [[5,2],[2,2],[0,3]],[[7,4],[10,3],[11,0]],[[10,11],[13,10],[15,10]]
 ]},
 {w:.59,points:[[-1,15],[3,13],[4,13],[6,12],[7,12],[9,11]],tips:[
  [[3,13],[1,12]],[[9,11],[9,9]]
 ]}
];
const qcRootedDirtSegments=qcRootedDirtPaths.flatMap(({w,points,tips},layer)=>[points,...tips].flatMap((path,branch)=>path.slice(1).map(([bx,by],i)=>{
 const [ax,ay]=path[i],dx=bx-ax,dy=by-ay;
 return {ax,ay,dx,dy,l:dx*dx+dy*dy,w:branch?Math.max(.35,w*.64-i*.12):w,layer};
})));
qcAtlasClaim(QC_ROOTED_DIRT_TILE,'soil/rooted-dirt');
COL[498]='#657d35';COL[QC_ROOTED_DIRT_TILE]='#805436';COL[502]='#795b48';
const qcRootedDirtAtlasX=qcAtlasTileX(QC_ROOTED_DIRT_TILE),qcRootedDirtAtlasY=qcAtlasPixelY(QC_ROOTED_DIRT_TILE);
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const grain=(x*13+y*7+x*y*5)%19;
 const rootDistance=(segment,px,py)=>{
  const {ax,ay,dx,dy,l,w}=segment,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l));
  return Math.hypot(px-ax-dx*t,py-ay-dy*t)-w;
 };
 const lump=Math.sin(x*.93+y*.25)+Math.cos(y*1.12-x*.38);
 let soil=grain<3?'#573923':grain>16?'#a27750':lump>.65?'#8c6040':lump<-.5?'#72492f':'#805337';
 if(qcRootedDirtSegments.some(seg=>rootDistance(seg,x-.46,y-.60)<.32))soil='#513326';
 for(const seg of qcRootedDirtSegments){
  if(rootDistance(seg,x,y)>=0)continue;
  const shine=rootDistance(seg,x+.29,y+.34)<-.22;
  soil=seg.layer===0?(shine?'#cca171':'#9e704c'):seg.layer===1?(shine?'#e2b581':grain<4?'#9b6d47':'#b98858'):(shine?'#cfaa79':'#ad815b');
 }
 cx.fillStyle=soil;cx.fillRect(qcRootedDirtAtlasX+x,qcRootedDirtAtlasY+y,1,1);
 const stone=((x-3)**2+(y-5)**2<5)||((x-11)**2+(y-11)**2<7)||(x===8&&y>1&&y<4);
 cx.fillStyle=stone?['#96918a','#777871','#858786'][grain%3]:['#684730','#896047','#77563f','#97694f'][grain%4];
 cx.fillRect(502*16+x,y,1,1);
}
tex.needsUpdate=true;
const QC_HUGE_MUSHROOM_STEM=8460,QC_BROWN_MUSHROOM_CAP=8461,QC_RED_MUSHROOM_CAP=8462;
const qcHugeMushroomTypes=new Map([[158,QC_BROWN_MUSHROOM_CAP],[255,QC_RED_MUSHROOM_CAP]]);
const qcHugeMushroomMaterial=new Map([[QC_HUGE_MUSHROOM_STEM,0],[QC_BROWN_MUSHROOM_CAP,158],[QC_RED_MUSHROOM_CAP,255]]);
const qcHugeMushroomSoils=new Set([1,2,106,211,229,235,QC_ROOTED_DIRT,QC_COARSE_DIRT]);
for(const [id,t,names] of [
 [QC_HUGE_MUSHROOM_STEM,[353,352,353],['Mushroom Stem','Грибная ножка','Грибна ніжка','Tallo de champiñón']],
 [QC_BROWN_MUSHROOM_CAP,[354,354,356],['Brown Mushroom Cap','Шляпка коричневого гриба','Шапинка коричневого гриба','Sombrero de champiñón marrón']],
 [QC_RED_MUSHROOM_CAP,[355,355,356],['Red Mushroom Cap','Шляпка красного гриба','Шапинка червоного гриба','Sombrero de champiñón rojo']]
]){
 T[id]=t;QC_AXE_BLOCKS.add(id);qcNameItem(id,names);
}
const qcHugeSpots=[[3,3,2],[11,2,2],[7,7,1],[2,12,1],[12,11,3],[8,15,1]];
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const n=(x*17+y*13+x*y*7)%29;
 const stem=['#ae947c','#c4ad91','#ddc8aa','#eadbc1'];
 const brown=['#704b38','#a4714d','#b07e54','#c89563'];
 const red=['#982f34','#b83e38','#d25345','#f0d3a3'];
 const pale=['#8e7060','#a78770','#c0a086','#e3c6a1'];
 const spot=qcHugeSpots.some(([a,b,r])=>(x-a)**2+(y-b)**2<r*r+1);
 const ring=Math.floor(Math.hypot(x-7.5,y-7.5)*1.1)%4;
 for(const [tile,color] of [
  [352,stem[x%5===1?0:n<4?3:x%4===0?1:2]],
  [353,stem[ring===0?0:n<5?3:2]],
  [354,brown[x===0||y===15?0:n<5?3:n>17?1:2]],
  [355,red[spot?3:x===0||y===15?0:n<8?1:2]],
  [356,pale[Math.abs((Math.atan2(y-7.5,x-7.5)*11)%1)<.24?0:n<5?3:2]]
 ]){cx.fillStyle=color;cx.fillRect(tile*16+x,y,1,1)}
}
Object.assign(COL,{352:'#d2b99b',353:'#d4bda2',354:'#a87651',355:'#c2453d',356:'#bd9c84'});
tex.needsUpdate=true;
const qcGrowthTouchesPlayer=(x,y,z)=>P.x+.3>x&&P.x-.3<x+1&&P.z+.3>z&&P.z-.3<z+1&&P.y+playerHeight()>y&&P.y<y+1;
const qcGrowthDirections=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
function qcPlanRoomyGrowth(core,canopy,natural=false,complete=false){
 // The first cell holds the sapling/mushroom. The player intentionally
 // planted it here, so clear trunk air can be reused after harvesting a tree.
 if(core.some(([x,y,z],i)=>!inside(x,y,z)||(i>0&&get(x,y,z)!==0)||!natural&&qcGrowthTouchesPlayer(x,y,z)))return null;
 const body=new Set(core.map(([x,y,z])=>idx(x,y,z))),free=new Map();
 let wanted=0;
 for(const [x,y,z,id] of canopy){
  const k=inside(x,y,z)?idx(x,y,z):-1;
  if(body.has(k))continue;
  wanted++;
  // Air is available even after a previous harvest; real blocks stay.
  if(k>=0&&get(x,y,z)===0&&(natural||!qcGrowthTouchesPlayer(x,y,z)))free.set(k,[x,y,z,id]);
  else if(complete)return null;
 }
 if(complete)return [...core,...free.values()];
 const plan=core.slice();
 for(let i=0;i<plan.length;i++){
  const [x,y,z]=plan[i];
  for(const [a,b,c] of qcGrowthDirections){
   if(!inside(x+a,y+b,z+c))continue;
   const k=idx(x+a,y+b,z+c),part=free.get(k);
   if(part){plan.push(part);free.delete(k)}
  }
 }
 return plan.length-core.length>=Math.max(3,Math.ceil(wanted*.34))?plan:null;
}
function qcGrowFancyOak(x,y,z,snow,native=false){
 const height=8+Math.floor(3*qcCaveRandom(x,y+8313,z)),turn=Math.floor(4*qcCaveRandom(x,y+8314,z));
 const leaf=leavesForWood(8,snow),core=[],canopy=new Map(),steps=[[1,0,1],[-1,0,2],[0,1,3],[0,-1,4]],crown=[];
 if(y+height+2>=H||x<5||z<5||x>=N-5||z>=N-5)return false;
 for(let h=0;h<height;h++)core.push([x,y+h,z,8,0]);
 for(let d=0;d<3;d++){
  const [a,b,axis]=steps[(d+turn)%4],h=height-4+d,jump=d===1?3:2;
  for(let i=1;i<=jump;i++)core.push([x+a*i,y+h,z+b*i,8,axis]);
  core.push([x+a*jump,y+h+1,z+b*jump,8,0]);
  crown.push([x+a*jump,y+h+1,z+b*jump,2]);
 }
 crown.push([x,y+height-1,z,3]);
 for(const [a,b,c,r] of crown){
  for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)for(let dy=-2;dy<=2;dy++){
   const edge=(dx*dx+dz*dz)/((r+.45)**2)+dy*dy/5.8;
   if(edge>.99||edge>.69&&qcCaveRandom(a+dx,b+dy+8315,c+dz)<.29)continue;
   const px=a+dx,py=b+dy,pz=c+dz;canopy.set(px+','+py+','+pz,[px,py,pz,leaf,0]);
  }
 }
 const plan=qcPlanRoomyGrowth(core,[...canopy.values()],native,!native||generatorVersion>=21);if(!plan)return false;
 if(native&&generatorVersion>=21)return qcWriteNativeTree(plan);
 for(const [a,b,c,id,axis] of plan){
  if(native){qcBuild(a,b,c,id);if(axis)qcNativeOakAxes.set(idx(a,b,c),axis)}
  else setBlock(a,b,c,id,true,axis);
 }
 return true;
}
function qcGrowHugeMushroom(x,y,z){
 const type=get(x,y,z),cap=qcHugeMushroomTypes.get(type);
 if(!cap||!qcHugeMushroomSoils.has(get(x,y-1,z)))return false;
 const h=4+Math.floor(qcCaveRandom(x,8612+y,z)*2),core=[],canopy=[];
 for(let d=0;d<h;d++)core.push([x,y+d,z,QC_HUGE_MUSHROOM_STEM]);
 core.push([x,y+h,z,cap]);
 if(type===158){
  for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)
   if(Math.abs(a)+Math.abs(b)<6)canopy.push([x+a,y+h,z+b,cap]);
 }else{
  for(let d=h-2;d<=h+1;d++)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   const radius=Math.max(Math.abs(a),Math.abs(b)),distance=Math.abs(a)+Math.abs(b);
   if(d===h+1?distance<=1:d===h?radius<=1||distance===2:d===h-1?radius===2&&distance<4:distance===2&&radius===2)
    canopy.push([x+a,y+d,z+b,cap]);
  }
  // Back the overhanging lower skirt with a connected inner rim.
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(a||b)canopy.push([x+a,y+h-1,z+b,cap]);
 }
 const plan=qcPlanRoomyGrowth(core,canopy);
 if(!plan)return false;
 for(const [a,b,c,id] of plan)setBlock(a,b,c,id,true);
 return true;
}

let qcAzaleaSurfaceHeights=null;
function qcAzaleaTree(x,y,z,natural=false){
 const start=get(x,y,z),ground=get(x,y-1,z);
 if(!qcAzaleaGround.has(ground)||(natural?start!==0:!qcAzaleaPlants.has(start)))return false;
 const h=4+Math.floor(qcCaveRandom(x,8111+y,z)*2),flowering=natural||start===QC_AZALEA,parts=[];
 for(let d=0;d<h;d++)parts.push([x,y+d,z,8]);
 for(let d=h-2;d<=h;d++)for(let a=-2;a<=2;a++)for(let c=-2;c<=2;c++){
  if(d<h&&a===0&&c===0||Math.abs(a)+Math.abs(c)>(d===h?1:3))continue;
  const variation=qcCaveRandom(x+a,8114+y+d,z+c);
  parts.push([x+a,y+d,z+c,flowering&&variation<.32?QC_FLOWERING_AZALEA_LEAVES:QC_AZALEA_LEAVES]);
 }
 const plan=natural?parts:qcPlanRoomyGrowth(parts.slice(0,h),parts.slice(h),false,true);
 if(!plan||natural&&parts.some(([a,b,c],i)=>!inside(a,b,c)||(i>0&&get(a,b,c)!==0)))return false;
 const put=(a,b,c,id)=>{if(natural)qcBuild(a,b,c,id);else setBlock(a,b,c,id,true)};
 if(natural&&generatorVersion>=21){if(!qcWriteNativeTree(plan))return false;}
 else for(const [a,b,c,id] of plan)put(a,b,c,id);
 if(ground!==211&&!Object.hasOwn(edits,idx(x,y-1,z)))put(x,y-1,z,QC_ROOTED_DIRT);
 for(let d=2;d<=4&&[2,QC_COARSE_DIRT].includes(get(x,y-d,z));d++)
  if(!Object.hasOwn(edits,idx(x,y-d,z)))put(x,y-d,z,QC_ROOTED_DIRT);
 return true;
}
function qcAzaleaSurface(){
 if(qcDimension()!=='overworld'||generatorVersion<12||worldConfig.type==='flat'||!qcAzaleaSurfaceHeights)return;
 const heights=qcAzaleaSurfaceHeights,sites=[];
 for(let x=4;x<N-4;x++)for(let z=4;z<N-4;z++){
  const y=heights[x+N*z],ground=get(x,y,z);
  if(![1,106,229,235].includes(ground)||get(x,y+1,z))continue;
  if((ground===229||ground===235)&&qcCaveRandom(x,8124,z)<.035)qcBuild(x,y,z,QC_COARSE_DIRT);
  if(qcCaveRandom(x,8128,z)>.22||!qcCaveFeatureClear(x,z,1))continue;
  const province=qcCaveProvince(x,z);
  for(let k=y-5;k>=MIN_Y+4;k--){
   if(!qcSolid(get(x,k,z))&&get(x,k-1,z)===211&&qcCaveTypeAt(x,k,z,province)===1){
    sites.push([x,y,z]);break;
   }
  }
 }
 const trunks=new Set([8,19,21,100]);
 const accepted=[];
 for(const [x,y,z] of sites){
  if(accepted.some(([a,b])=>(x-a)**2+(z-b)**2<13**2))continue;
  let near=false;
  for(let a=-4;a<=4&&!near;a++)for(let c=-4;c<=4&&!near;c++){
   if(a*a+c*c>18)continue;
   const top=heights[x+a+N*(z+c)];
   for(let d=1;d<=3;d++)if(trunks.has(get(x+a,top+d,z+c))){near=true;break}
  }
  if(!near&&qcAzaleaTree(x,y+1,z,true))accepted.push([x,z]);
 }
}

function qcLilySource(x,y,z){return qcAquaticFluid(get(x,y-1,z))===9&&!wl.get(idx(x,y-1,z))}
const qc14LilyDirs=new Map();
const qc14LilyTurn=yaw=>(Math.round(yaw/(Math.PI/2))%4+4)%4;
function qc14LilyUV(u,v,dir){
 return dir===1?[v,1-u]:dir===2?[1-u,1-v]:dir===3?[1-v,u]:[u,v];
}
function qc14RestoreLilyDirs(s){
 qc14LilyDirs.clear();
 for(const row of Array.isArray(s?.qcLilyDirs)?s.qcLilyDirs.slice(0,data.length):[]){
  if(!Array.isArray(row))continue;
  const [k,d]=row;
  if(Number.isInteger(k)&&k>=0&&k<data.length&&data[k]===QC_LILY_PAD&&Number.isInteger(d)&&d>=0&&d<=3)qc14LilyDirs.set(k,d);
 }
}
function qcSeedLilyPads(){
 if(qcDimension()!=='overworld'||worldConfig.type==='flat')return;
 const y=18;
 for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++){
  const k=idx(x,y,z);
  if(data[k]||Object.hasOwn(edits,k)||Object.hasOwn(edits,idx(x,y-1,z))||!qcLilySource(x,y,z)||getBiome(x,z)!=='Swamp')continue;
  const shore=horizontal.some(([a,b])=>!isWater(get(x+a,y-1,z+b)));
  if(qcCaveRandom(x,184,z)<(shore?.22:.075)&&hasSky(x,y,z))data[k]=QC_LILY_PAD;
 }
}
function findDrySpawn(){
 if(qcDimName==='overworld'&&qcCustomWorldSpawn&&qcCommandSafeStored(qcCustomWorldSpawn)&&!collides(...qcCustomWorldSpawn,STAND_HEIGHT))return qcCustomWorldSpawn.slice();
 if(qcDimension()!=='overworld')return qcDimensionSpawn(qcDimension());
 for(let r=0;r<N/2-2;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
  if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
  const x=N/2+dx,z=N/2+dz;
  for(let y=H-3;y>1;y--){
   const id=get(x,y,z);
   if(isWater(id))break;
   if(soft(id))continue;
   if([1,2,3,5,55,56,64,106,229,235].includes(id)&&soft(get(x,y+1,z))&&soft(get(x,y+2,z)))return[x+.5,y+1,z+.5];
   break;
  }
 }
 return[N/2+.5,Math.min(H-2,19),N/2+.5];
}

let qcWorldLoading=false,qcWorldLoadStage=-1,qcWorldMeshQueue=new Set(),qcWorldPendingPlay=false;
const QC_WORLD_LOAD_LABELS={
 en:['Loading world','Overworld','Nether','The End','Sift','Reading save','Generating terrain','Preparing blocks and liquids','Drawing the first chunks','Entering world'],
 ru:['Загрузка мира','Обычный мир','Незер','Край','Сифт','Читаем сохранение','Создаём ландшафт','Подготавливаем блоки и жидкости','Рисуем первые чанки','Входим в мир'],
 uk:['Завантаження світу','Звичайний світ','Незер','Край','Сіфт','Читаємо збереження','Створюємо ландшафт','Готуємо блоки й рідини','Малюємо перші чанки','Входимо у світ'],
 es:['Cargando mundo','Mundo normal','Nether','El End','Sift','Leyendo la partida','Generando terreno','Preparando bloques y líquidos','Dibujando los primeros chunks','Entrando al mundo']
};
function qcWorldLoadLabel(dim){
 const el=$('qc-world-loading'),t=QC_WORLD_LOAD_LABELS[cfg.lang]||QC_WORLD_LOAD_LABELS.en;
 el.dataset.dimension=dim||'';
 $('qc-world-load-title').textContent=t[1+QC_DIMENSIONS.indexOf(dim)];
}
function qcWorldLoadProgress(stage,value){
 if(qcWorldLoadStage!==stage){
  qcWorldLoadStage=stage;
  $('qc-world-load-stage').textContent=(QC_WORLD_LOAD_LABELS[cfg.lang]||QC_WORLD_LOAD_LABELS.en)[5+stage];
 }
 $('qc-world-load-bar').value=value;
}
function qcWorldYield(){
 return new Promise(resolve=>{
  let raf=0;
  const timeout=setTimeout(()=>{cancelAnimationFrame(raf);resolve()},90);
  if(!document.hidden)raf=requestAnimationFrame(()=>{clearTimeout(timeout);setTimeout(resolve,0)});
 });
}
async function qcWithWorldLoading(dim,work){
 if(qcWorldLoading)return false;
 const screen=$('qc-world-loading'),wasPlaying=playing;
 qcWorldLoading=true;qcWorldPendingPlay=false;playing=false;qcStopWorldAudio();resetControls();qc14ReleaseMouse();qcWorldLoadStage=-1;
 if(qcChatOpen())toggleChat(false,false);
 screen.hidden=false;qcWorldLoadLabel(dim);qcWorldLoadProgress(0,1);
 try{
  // Let the host paint before any parsing/generation or a large mesh allocation.
  await qcWorldYield();
  return await work();
 }finally{
  qcWorldLoading=false;
  screen.hidden=true;
  if(wasPlaying&&!worldLoaded){show(false);panoramaMenu=true;qcWorldError();}
  else if(wasPlaying&&document.hidden)qcWorldPendingPlay=true;
  else if(wasPlaying){playing=true;qcUpdateMouseButton();qc14ShowCaptureHint()}
 }
}
function qcChunkDistance(k){
 const x=k%CHUNKS*C+C/2-P.x,z=(k/CHUNKS|0)*C+C/2-P.z;return x*x+z*z;
}
function* qcWarmWorldMeshes(){
 qcClearWorldChunkMeshes();dirtyChunks.clear();qc15ClearMeshJobs();grassTint.clear();waterTint.clear();qcPearlBiomeTints.clear();
 const keys=Array.from({length:CHUNKS*CHUNKS},(_,k)=>k).sort((a,b)=>qcChunkDistance(a)-qcChunkDistance(b));
 qcWorldMeshQueue=new Set(keys);
 // Keep the blocking warm-up to the spawn and seams within one short step.
 // Other chunks stream while the player can already move; world data and collisions are complete.
 const built=[],reach=5,spawn=(Math.floor(P.z/C)*CHUNKS+Math.floor(P.x/C));
 for(const key of keys){
  const x=key%CHUNKS*C,z=(key/CHUNKS|0)*C;
  const dx=Math.max(0,x-P.x,P.x-x-C),dz=Math.max(0,z-P.z,P.z-z-C);
  if(key===spawn||dx*dx+dz*dz<=reach*reach)built.push(key);
 }
 qc15MeshStats.lastWarmChunks=built.length;
 for(const [i,k] of built.entries()){
  if(qc15TallMeshWorld())qc15WarmTallColumn(k);
  else{build(k%CHUNKS,k/CHUNKS|0);qcWorldMeshQueue.delete(k)}
  yield [3,63+33*(i+1)/built.length];
 }
}
async function start(...args){
 let deadline=performance.now()+7;
 for(const step of qcStartWorldSteps(...args)){
  const changed=!!step&&step[0]!==qcWorldLoadStage;
  if(step)qcWorldLoadProgress(...step);
  if(changed||performance.now()>=deadline){
   await qcWorldYield();deadline=performance.now()+7;
  }
 }
}
function* qcStartWorldSteps(fresh,custom,customSeed,customMode,newConfig,newRules){
 if(typeof qcCloseVillageTrade==='function')qcCloseVillageTrade(false);
 qcClearPlayerImpact();
 qc14OreGlow.clear();qc14ClearLightning();qcClearBubbleColumns();
 qcSpawnerClear();
 let s=custom||(!fresh&&(typeof qc15LoadSlot==='function'?qc15LoadSlot():load('qc_world')));
 if(s){try{s=validateWorld(s)}catch(e){if(custom||s.worldConfig?.addons!==undefined)throw e;s=null;addChat(tr().impFail)}}
 const activeAddons=qcAddonActivate(qcAddonPlan(s?.worldConfig||newConfig));
 if(typeof qc15Slot!=='undefined'&&!qc15Guest()&&!qc15Room){qc15RoomArchive=s?.qc15Players||null;qc15LoadedSlot=qc15Slot;}
 qcRestoreDimension(s);qcWorldLoadLabel(qcDimName);yield [1,8];
 qcHardcore=s?.hardcore===true||!s&&customMode==='survival'&&newConfig?.difficulty==='hardcore';qcHardcoreDead=qcHardcore&&s?.hardcoreDead===true;
 $('dead').classList.add('hide');qcRefreshDeathLabels();
 const selectedMode=qcHardcore?'survival':customMode||s?.mode||'survival';qcAdventure=selectedMode==='adventure';gameMode=qcAdventure?'survival':selectedMode;worldConfig={...DEFAULT_WORLD,...(s?.worldConfig||newConfig)};gamerules={...(s?DEFAULT_RULES:QC_NEW_WORLD_RULES),...(s?.gamerules||newRules)};if(qcHardcore)gamerules.keepInventory=false;
 if(activeAddons.length)worldConfig.addons=activeAddons;else delete worldConfig.addons;
 generatorVersion=qcGeneratorForSave(s);qcWorldSize(generatorVersion);
 qcTickRestore(s?.qcTickRate,s?.qcTickFrozen);
 qcCommandJobs.length=0;qcCustomWorldSpawn=qcCommandSafeStored(s?.qcWorldSpawn);qcCommandPlayerSpawn=qcCommandSafeStored(s?.qcPlayerSpawn);qcCommandAge=Number.isFinite(s?.qcWorldAge)&&s.qcWorldAge>=0?s.qcWorldAge:0;qcCommandDay=Number.isSafeInteger(s?.qcWorldDay)&&s.qcWorldDay>=0?s.qcWorldDay:0;
 qcFlatTerrain=worldConfig.type==='flat'&&(!s||s.qcFlatTerrain===true);
 qcDeepSurfaceClassic=!!s&&s.qcDeepSurfaceClassic!==false;
 qcOceanRuinsEnabled=!s||s.qcOceanRuinsEnabled===true;
 qcOceanRuinClusters=!s||s.qcOceanRuinClusters===true;
 qcWarmOceansEnabled=!s||s.qcWarmOceansEnabled===true;
 qcSparseCaveLavaEnabled=!s||s.qcSparseCaveLavaEnabled===true;
 qcDirtPocketsEnabled=!s||s.qcDirtPocketsEnabled===true;
 qcFancyOakEnabled=!s||s.qcFancyOakEnabled===true;
 qcMountainOresEnabled=!s||s.qcMountainOresEnabled===true;
 qcDeepPowderEnabled=!s||s.qcDeepPowderEnabled===true;
 qcSiftCoralsEnabled=qcDimName==="sift"&&(!s||s.qcSiftCoralsEnabled===true);
 seed=customSeed??s?.seed??(1+Math.random()*1e6|0);edits=s?.edits||{};qcChestInit();
 qcNaturalSpikeRoots.length=0;yield* qcGenerateWorldSteps();yield [1,24];
 qcGenerateOverworldGates();qcPrepareSiftSave(s);yield;
 qcRedstoneDeposits();qcMagmaDeposits();qcLapisDeposits();qcBalanceDiamondOre();yield [1,34];
 yield* qcGenerateDeepslate();yield* qcSupplementalSulfurPools();qcAzaleaSurface();qcCompleteNativeSpikes();qcOceanRuins();qcCoralReef();qcGenerateSiftCoral();qcGeneratePickles();qcDirtPockets();yield* qcMountainOrePass();qcGenerateVillages(!s);qcGenerateIgloos();yield* qcBlendDeepslateBoundary();const shaftCarts=qcGenerateMineshafts();qcRemoveClippedNativeTrees();qcPruneStructureVegetation();yield* qcCarveUpperCaves();yield [2,44];
 for(const k in edits)data[k]=edits[k];
 qcFrostWalkIce.clear();qcFrostWalkClock=qcFrostWalkMeltClock=0;
 for(const row of (Array.isArray(s?.qcFrostWalkIce)?s.qcFrostWalkIce:[]).slice(0,QC_FROST_WALK_CAP)){
  if(!Array.isArray(row)||!Number.isInteger(row[0])||row[0]<0||row[0]>=data.length||data[row[0]]!==56||!Number.isFinite(row[1]))continue;
  qcFrostWalkIce.set(row[0],Math.max(0,Math.min(8,row[1])));
 }
 qcRestoreGroundFire();yield;repairBamboo();yield;initializeVines();yield;qcSeedCane();yield;
 qcRestoreBedColors(s);qc15RestoreBlocks(s);qcSignRestore(s);qcCBRestore(s);qcOrchardRestore(s);qcFrameRestore(s);qcStandRestore(s?.qcArmorStands);qcLoadChestData(s);qcCopperStart(s);qcClearBrewingVisuals();yield;
 rebuildTorches();qcCampfireRestore(s);furnaceGlow.clear();qcLoadAudioBlocks(s?.audioBlocks);yield;
 wl=new Map(s?.wl||[]);qcRestoreCoveredWater(s);qcSeedKelp();qcCoralReset();qcSeedLilyPads();qc14RestoreLilyDirs(s);qcRestoreBlockAxes(s);qcSpecialRestore(s);qcRestoreCauldrons(s);P.spawn=s?.sp||null;P.armor=s?.ar||{};qcInvWear=Object.assign(Object.create(null),s?.invWear);qcArmorWear=Object.assign(Object.create(null),s?.armorWear);P.air=10;fallQueue.length=0;cactusT=0;qcBurialChoke=0;qcSulfurFxTime=0;P.qcPoison=clamp(s?.qcPoison?.[0],0,QC_EFFECT_LIMIT,0);P.qcPoisonBeat=clamp(s?.qcPoison?.[1],0,1.6,0);P.qcFireTime=clamp(s?.qcBurn?.[0],0,8,0);P.qcFireBeat=clamp(s?.qcBurn?.[1],0,1,0);P.qcSoulBurn=s?.qcBurn?.[2]===true;
 worldTime=qcNormalizeWorldTime(s?.wt);isNight=qcWorldIsNight(worldTime);isRaining=!!s?.rn;isThunder=isRaining&&!!s?.th;weatherTimer=s?.wtr??45;
 yield;qcCompassSpawn=Array.isArray(s?.qcCompassSpawn)&&s.qcCompassSpawn.length===3&&s.qcCompassSpawn.every(Number.isFinite)?s.qcCompassSpawn.slice():qcDimName==='overworld'?findDrySpawn():null;
 const [sx,sy,sz]=P.spawn||qcCompassSpawn||findDrySpawn();
 Object.assign(P,{x:sx,y:sy,z:sz,vx:0,vy:0,vz:0,ground:false,yaw:0,pitch:-.2,fly:gameMode==='spectator',hp:qcHardcoreDead?0:(s?.hp??20),hg:s?.hg??20,qcSat:qcFoodSat(s?.qcSat,s?.hg??20),inv:s?.inv||{}});
 qcDeathCause=P.hp<=0?qcCleanDeath(s?.qcDeathCause):null;
 if(s?.p)[P.x,P.y,P.z,P.yaw,P.pitch]=s.p;
  qcRestoreBoats(s);
 qcTransportRestore(s);
 if(!s)qcPlaceNewMineshaftCarts(shaftCarts);
 bodyHeight=[STAND_HEIGHT,CROUCH_HEIGHT,CRAWL_HEIGHT].includes(s?.posture)?s.posture:STAND_HEIGHT;P.fallPeak=null;P.lavaBurn=0;P.qcGroundBurn=0;P.qcMagmaBurn=0;P.qcRot=0;resetControls();qcLoadElixirState(P,s?.qcElixirs,QC_SELF_ELIXIRS);
 hotbar=Array(9).fill(0);if(Array.isArray(s?.hotbar))s.hotbar.slice(0,9).map(qcSavedItem).forEach((id,i)=>{if(validItem(id))hotbar[i]=canonical(id)});
 else Object.keys(P.inv).slice(0,9).forEach((id,i)=>hotbar[i]=+id);
 if(gameMode==='creative')for(const id of hotbar)if(validItem(id)&&!(P.inv[id]>0))P.inv[id]=1;
 activeSlot=clamp(s?.activeSlot,0,qcVisibleSlots()-1,0)|0;qcLoadStacks(s);
 dirty=true;worldLoaded=true;qcAddonEvent('world:load');qcEchoCooldown=0;qcMineVibration=0;qcClearFishing();waterQueue.length=0;waterTimer=0;waterDirty=true;qcFluidContacts.delete(P);qcFluidTimer=0;qcGrassDue.clear();qcGrassTime=qcGrassTick=0;fuses.forEach(f=>disposeMesh(f.m));fuses.length=0;
 drops.forEach(d=>disposeMesh(d.m,true));drops.length=0;falling.forEach(f=>disposeMesh(f.m));falling.length=0;
 shots.forEach(q=>disposeMesh(q.m,q.kind!=='arrow'));shots.length=0;qcTridentClear();for(const q of qcStuckBolts)disposeMesh(q.mesh);qcStuckBolts.length=0;qcClearPlayerArrows();qcClearWorldParticles();qcClearWorldItemModels();leafQueue.length=0;nightSpawnT=caveHostileT=0;hgTimer=0;hurtFlash=0;snowTick=qcFreezeSurfaceTick=0;
 for(const d of Array.isArray(s?.drops)?s.drops.slice(0,1000):[])if(validItem(qcSavedItem(d.id))&&[d.x,d.y,d.z].every(Number.isFinite)&&d.x>=0&&d.x<N&&d.z>=0&&d.z<N&&d.y>=MIN_Y&&d.y<H+80&&!(d.age>=QC_DROP_LIFE)&&!qcStuckRestore(d))spawnDrop(d.x,d.y-.3,d.z,qcSavedItem(d.id),0,0,0,0,clamp(Math.floor(d.count),1,100000,1),d.wear,clamp(d.age,0,QC_DROP_LIFE,0));
 for(const f of Array.isArray(s?.falling)?s.falling:[])if((f?.id===QC_DRAGON_EGG||QC_SPIKES.has(f?.id))&&[f.x,f.y,f.z].every(Number.isFinite)&&Number.isInteger(f.x)&&Number.isInteger(f.z)&&inside(f.x,Math.max(MIN_Y+1,Math.floor(f.y)),f.z))(QC_SPIKES.has(f.id)?qcDropIcicle:qcEggFall)(f.x,f.y,f.z,f.id,f.recoverSpike===true);else if(f&&loose(f.id)&&[f.x,f.y,f.z].every(Number.isFinite)&&Number.isInteger(f.x)&&Number.isInteger(f.z)&&inside(f.x,Math.max(MIN_Y+1,Math.floor(f.y)),f.z))qcLooseStartFall(f.x,f.y,f.z,f.id);
 for(const q of Array.isArray(s?.leafQueue)?s.leafQueue.slice(0,2000):[])if(inside(q.x,q.y,q.z))leafQueue.push({...q,t:clamp(q.t,0,5,1)});
 if(P.hp>0&&collides(P.x,P.y,P.z)){
  const lower=[CROUCH_HEIGHT,CRAWL_HEIGHT].find(h=>!collides(P.x,P.y,P.z,h));
  if(lower)bodyHeight=lower;else{[P.x,P.y,P.z]=findDrySpawn();bodyHeight=STAND_HEIGHT}
 }
 qcSpikeGrowthSeeds.clear();qcSpikeGrowthClock=qcSpikeGrowthCursor=0;
 qcChorusTips.clear();qcChorusCheck.clear();qcChorusClock=0;qcChorusCursor=0;
 qcPortalCells.clear();qcFarmPlots.clear();qcFarmTick=0;lavaSources.clear();lavaLevels.clear();lavaTimer=0;qcLavaAge=0;
 qcLavaLightBins.clear();qcLavaWarmCells.clear();qcLavaLightWorld=data;
 const moves=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,-1,0]];
 for(let y=MIN_Y;y<H;y++){
  if(y%3===0)yield [2,45+12*(y-MIN_Y)/(H-MIN_Y)];
  const row=idx(0,y,0);
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){
   const k=row+x+N*z,id=data[k];if(!id)continue;
   if(id===QC_CHORUS_FLOWER)qcChorusTips.add(k);
   if(QC_SPIKES.has(id))qcTrackSpikeSeed(x,y,z,id);
   if(id===LAVA_SOURCE)lavaSources.add(k);
   if(isLava(id)||id===QC_CAULDRON&&qcCauldronState.get(k)?.id===QC_LAVA_FLASK)qcChangeLavaLight(x,y,z,1);
   if(id===QC_CAULDRON)qcDripCauldrons.add(k);
   if(qcFarmSoil(id))qcTrackFarm(x,y,z,id);
   if(qcCrop(id)&&!qcFarmGrowthSite(x,y,z,id))data[k]=edits[k]=0;
   if(QC_PORTAL_BLOCKS.has(id))qcPortalCells.add(k);
   if(id===QC_LILY_PAD&&!qcLilySource(x,y,z))data[k]=0;
   if(id===1||id===2)qcQueueGrass(x,y,z);
   if(id===QC_DRAGON_EGG&&!qcEggSupport(x,y,z)||loose(id)&&(qcConcreteByPowder.has(id)||Object.hasOwn(edits,k))&&
      (qcLoosePasses(get(x,y-1,z))||qcLooseFragile(x,y-1,z,get(x,y-1,z))||qcConcreteByPowder.has(id)&&qcConcreteWet(x,y,z)))fallQueue.push([x,y,z]);
   const fluid=qcAquaticFluid(id);
   if(qcFlowableWater(fluid)){
    // Interior lake cells cannot flow. Examine live adjacent cells only at the water's edges.
    for(const [dx,dy,dz] of moves)if(qcWaterMayFill(x+dx,y+dy,z+dz)){waterQueue.push([x,y,z]);break}
   }
   if(id===78&&QC_LAVA_NEIGHBORS.some(([dx,dy,dz])=>isLava(get(x+dx,y+dy,z+dz))))ignite(x,y,z,2.5);
  }
 }
 yield [2,58];refreshLava();yield;qcPrimeNetherLava();iceHeatTick=0;
 if(qcDimension()==='overworld')spawnMobs();else{mobs.forEach(m=>disposeMesh(m.mesh));mobs.length=0}
 if(typeof qcSpawnDimensionMobs==='function')qcSpawnDimensionMobs(s);
 qcRestoreVillagers(s);
 if(qcDimName==='end'&&(qcProgress.endDefeated||s?.qcBossFlags?.dragon===true))qcAwardDragonEgg();
 if(Array.isArray(s?.eggMobs))for(const m of s.eggMobs.slice(0,80))if(m&&[m.x,m.y,m.z].every(Number.isFinite))spawnEggMob(m.id,m.x,m.y,m.z,m);
 qcSpawnerRestore(s);
 qcLeadRestore(s);
 updateStatsUI();renderBar();weatherVisualReady=false;
}

/* Physics with Ice sliding, Creative flight & Spectator noclip */
const STAND_HEIGHT=1.8,CROUCH_HEIGHT=1.5,CRAWL_HEIGHT=.86;
let bodyHeight=STAND_HEIGHT,touchCrouch=false,touchSprint=false,crawlHeld=false,lastSneakTap=-Infinity;
const shiftKey=code=>qcIsKey('crouch',code);
let qcSwimming=false,qcRestoredPose=0,qcResumeSwim=false,qcSwimMoved=false;
let qcForwardSprint=false,qcForwardTap=-Infinity,qcSprintLens=false;
let qcJoyForwardTap=-Infinity,qcJoyForwardPressed=false,qcJoyForwardSwim=false;
function qcPressJoyForward(now){
 const radius=Math.hypot(joy.x,joy.y),forward=-joy.y;
 if(qcJoyForwardPressed&&(radius<.25||forward<.22)){
  qcJoyForwardPressed=qcJoyForwardSwim=false;
  if(radius>=.25)qcJoyForwardTap=-Infinity;
 }
 if(!qcJoyForwardPressed&&forward>=.42&&forward>=Math.abs(joy.x)*.9){
  qcJoyForwardPressed=true;
  qcJoyForwardSwim=now-qcJoyForwardTap<=350;
  qcJoyForwardTap=qcJoyForwardSwim?-Infinity:now;
 }else if(!qcJoyForwardPressed&&radius>=.42&&(forward<=0||Math.abs(joy.x)>Math.max(0,forward)*1.8)){
  qcJoyForwardTap=-Infinity;
 }
}
function qcResetJoyForward(){
 qcJoyForwardPressed=qcJoyForwardSwim=false;qcJoyForwardTap=-Infinity;
}
function qcPressForward(now){
 qcForwardSprint=now-qcForwardTap<=300;
 qcForwardTap=qcForwardSprint?-Infinity:now;
}
const sneakDown=()=>qcHeld('crouch')||touchCrouch||!!qcRestoredPose;
function pressSneak(now){if(sneakDown())return;crawlHeld=now-lastSneakTap<=340;lastSneakTap=crawlHeld?-Infinity:now}
function releaseSneak(){
 if(qcHeld('crouch')||touchCrouch)return;
 if(playing&&!qcShotBusy)qcRestoredPose=0;
 crawlHeld=false;
}
function playerHeight(){return bodyHeight}
function qcPlayerInCobweb(x,y,z,height){
 for(let a=Math.floor(x-.299);a<=Math.floor(x+.299);a++)
 for(let b=Math.floor(y+.001);b<=Math.floor(y+height-.001);b++)
 for(let c=Math.floor(z-.299);c<=Math.floor(z+.299);c++)if(get(a,b,c)===QC_COBWEB)return true;
 return false;
}
function updatePosture(){
 const desired=P.fly?STAND_HEIGHT:qcSwimming?CRAWL_HEIGHT:
  qcRestoredPose||(sneakDown()?(crawlHeld?CRAWL_HEIGHT:CROUCH_HEIGHT):STAND_HEIGHT);
 if(desired<bodyHeight||!collides(P.x,P.y,P.z,desired))bodyHeight=desired;
 else if(bodyHeight<CROUCH_HEIGHT&&desired>CROUCH_HEIGHT&&!collides(P.x,P.y,P.z,CROUCH_HEIGHT))bodyHeight=CROUCH_HEIGHT;
}
function collides(px,py,pz,height=playerHeight(),ignoreFeetLayer=null){
 if(gameMode==='spectator')return false;
 for(let x=Math.floor(px-.3);x<=Math.floor(px+.3);x++)
 for(let y=Math.floor(py)-1;y<=Math.floor(py+height);y++)
 for(let z=Math.floor(pz-.3);z<=Math.floor(pz+.3);z++){
  if(x<0||z<0||x>=N||z>=N||py<MIN_Y||py>H+80)return true;
  if(y===ignoreFeetLayer)continue;
  const id=get(x,y,z);
  if(id===QC_POWDER_SNOW){
   if(qcPowderBoots()&&P.y>=y+.965&&py<y+1&&py>=y+.52)return true;
   continue;
  }
   // Controls and thin wall decorations keep their selection outlines, not body collision.
   if((soft(id)&&id!==QC_CHORUS_FLOWER)||OPEN_GATE.has(id)||qcRSNonBlocking(id)||
      qcLadders.has(id)||QC_SIGN_FORMS.has(id)||QC_BANNERS.has(id))continue;
   const fence=FENCE.has(id)||GATE.has(id),top=fence?(QC_CARPETS.has(get(x,y+1,z))?17:24):0;
   for(const b of boxes(x,y,z,id))
    if(px+.3>x+b[0]/16&&px-.3<x+b[3]/16&&py+height>y+(fence?0:b[1]/16)&&py<y+(fence?top:b[4])/16&&pz+.3>z+b[2]/16&&pz-.3<z+b[5]/16)return true;
 }
 return false;
}
let qcFootEscapeLayer=null,qcIceJumpCarry=false;
function qcTryFootEscape(){
 if(P.fly||gameMode==='spectator'||qcFootEscapeLayer!==null)return false;
 const floor=Math.floor(P.y),top=floor+1,height=playerHeight();
 if(!collides(P.x,P.y,P.z,height)||
    collides(P.x,P.y,P.z,height,floor)||collides(P.x,top,P.z,height))return false;
 // Only the low voxel layer currently touching the feet may be exited.
 qcFootEscapeLayer=floor;P.vy=8.8;P.ground=false;
 sfx('jump');return true;
}
function qcPlayerFootSupport(x,y,z){
 // Test only a short slice below the feet, never an overhead slab or wall.
 return collides(x,y-.083,z,.08)||!P.fly&&gameMode!=='spectator'&&!!qcBoatDeckBetween(x,z,y,y-.083);
}
function move(axis,d,impact=false){
 // Physics usually substeps already; bound unusually large displacements so
 // a coordinate cannot cross a thin collision shape between two clear endpoints.
 if(!Number.isFinite(d))return false;
 const steps=Math.max(1,Math.ceil(Math.abs(d)/.20)),part=d/steps;
 for(let i=0;i<steps;i++)if(!qcMovePlayerStep(axis,part,impact))return false;
 return true;
}
function qcGroundedOnDirtPath(){
 const y=Math.floor(P.y);
 if(Math.abs(P.y-(y+15/16))>1e-6)return false;
 for(let x=Math.floor(P.x-.3);x<=Math.floor(P.x+.3);x++)
  for(let z=Math.floor(P.z-.3);z<=Math.floor(P.z+.3);z++)
   if(P.x+.3>x&&P.x-.3<x+1&&P.z+.3>z&&P.z-.3<z+1&&get(x,y,z)===QC_DIRT_PATH)return true;
 return false;
}
function qcMovePlayerStep(axis,d,impact){
 const q={x:P.x,y:P.y,z:P.z};q[axis]+=d;
 if(axis==='y'&&gameMode==='spectator')q.y=Math.max(MIN_Y+.05,Math.min(H+79,q.y));
 const sneakingEdge=axis!=='y'&&bodyHeight<STAND_HEIGHT&&!qcSwimming&&!P.fly&&P.vy<=0&&
  qcPlayerFootSupport(P.x,P.y,P.z)&&!qcPlayerFootSupport(q.x,q.y,q.z);
 if(sneakingEdge){
  // A hit may still slide a crouching player to the edge, but not past the
  // last collision-free point with support. Ordinary standing knockback is unchanged.
  if(impact){
   const start=P[axis];let low=0,high=1;
   for(let i=0;i<7;i++){
    const t=(low+high)*.5;q[axis]=start+d*t;
    if(qcPlayerFootSupport(q.x,q.y,q.z)&&!collides(q.x,q.y,q.z))low=t;else high=t;
   }
   P[axis]=start+d*low;
  }else P[axis==='x'?'vx':'vz']=0;
  return false;
 }
 if(axis==='y'&&d<0&&!P.fly&&gameMode!=='spectator'&&!qcRidingBoat&&!qcMountForPlayer()&&!qcTransportRiding){
  const deck=qcBoatDeckBetween(P.x,P.z,P.y,q.y);
  if(deck&&!collides(P.x,deck.y,P.z,playerHeight())){
   P.y=deck.y;P.vy=0;P.ground=true;
   qcRememberBoatDeck(deck.boat);
   return false;
  }
 }
 const escaping=axis==='y'&&d>0&&qcFootEscapeLayer!==null&&Math.floor(P.y)===qcFootEscapeLayer;
 if(!collides(q.x,q.y,q.z,playerHeight(),escaping?qcFootEscapeLayer:null)){
  P[axis]=q[axis];
  if(escaping&&q.y>=qcFootEscapeLayer+1)qcFootEscapeLayer=null;
  return true;
 }
 if(escaping)qcFootEscapeLayer=null;
 // A dirt-path edge is only 1/16 high. Do not invoke the half-block auto-step.
 if(axis!=='y'&&P.ground&&!P.fly&&P.vy<=0&&qcGroundedOnDirtPath()){
  const top=Math.floor(P.y)+1;
  if(!collides(P.x,top,P.z)&&!collides(q.x,top,q.z)){P[axis]=q[axis];P.y=top;return true;}
 }
 if(impact)return false;
 if(axis==='y'){
  if(d<0){const f=Math.floor(q.y),t=[f+.0625,f+.5,f+.5625,f+15/16,f+1].find(v=>v>=q.y&&!collides(P.x,v,P.z));if(t!==undefined&&t<=P.y)P.y=t;P.ground=true}
  P.vy=0;
 }else if(P.ground&&bodyHeight>CRAWL_HEIGHT&&!collides(P.x,P.y+.57,P.z)&&!collides(q.x,P.y+.57,q.z)){P[axis]=q[axis];P.y+=.57;return true}
 else if(axis==='x')P.vx=0;else if(axis==='z')P.vz=0;
 return false;
}
const keys={},joy={x:0,y:0};let jumping=false,stepT=0;
const qcFlightPress={key:-Infinity,touch:-Infinity};
function qcPressFlight(source,now){
 if(!qcLiveInput()||gameMode!=='creative'||qcRidingBoat||qcMountForPlayer()){qcFlightPress[source]=-Infinity;return false}
 const elapsed=now-qcFlightPress[source];
 if(elapsed>=0&&elapsed<=340){
  qcFlightPress[source]=-Infinity;P.fly=!P.fly;P.vy=0;P.fallPeak=null;return true;
 }
 qcFlightPress[source]=now;return false;
}
function onIce(){
 if(P.fly||gameMode==='spectator')return false;
 const fy=Math.floor(P.y-.08);
 for(const [dx,dz] of [[0,0],[-.28,-.28],[.28,-.28],[-.28,.28],[.28,.28]])
  if(qcSlipperyIce(get(Math.floor(P.x+dx),fy,Math.floor(P.z+dz))))return true;
 return false;
}
function qcPlayerOnBlock(id,match=v=>v===id){
 const y=Math.floor(P.y-.08);
 return [[0,0],[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]]
  .some(([x,z])=>match(get(Math.floor(P.x+x),y,Math.floor(P.z+z))));
}
const QC_FROST_WALK_CAP=4000,qcFrostWalkIce=new Map();
let qcFrostWalkClock=0,qcFrostWalkMeltClock=0;
function qcSoulWalk(){
 if(P.fly||!P.ground||gameMode==='spectator'||!qcPlayerOnBlock(198))return 1;
 return [.62,1.16,1.33][qcWornEnchant(3,'soulSpeed')]??.62;
}
function qcFrostWalk(dt){
 if(P.fly||!P.ground||gameMode==='spectator'||!qcWornEnchant(3,'frostWalker'))return;
 if((qcFrostWalkClock+=dt)<.10)return;qcFrostWalkClock=0;
 const cx=Math.floor(P.x),cz=Math.floor(P.z),edge=Math.round(P.y),y=edge-1;
 if(Math.abs(P.y-edge)>.16||!inside(cx,y,cz)||isWater(get(cx,edge,cz))||!qcSolid(get(cx,y,cz)))return;
 if(qcFrostWalkIce.size>=QC_FROST_WALK_CAP)return;
 for(let x=cx-2;x<=cx+2;x++)for(let z=cz-2;z<=cz+2;z++){
  if((x+.5-P.x)**2+(z+.5-P.z)**2>5.65||!inside(x,y+1,z)||get(x,y,z)!==9||get(x,y+1,z)!==0)continue;
  const k=idx(x,y,z);if(wl.get(k))continue;
  setBlock(x,y,z,56,true);
  if(get(x,y,z)===56){qcWaterUnderBlocks.delete(k);qcFrostWalkIce.set(k,0)}
 }
}
function qcThawWalkIce(x,y,z){
 const k=idx(x,y,z);
 if(!qcFrostWalkIce.has(k)||get(x,y,z)!==56)return false;
 setBlock(x,y,z,9);wl.set(k,0);
 if(Math.hypot(P.x-x-.5,P.y-y,P.z-z-.5)<12){spawnParticles(x,y,z,'#bceaff',5);breakSound(56)}
 return true;
}
function qcStepFrostWalk(dt){
 if(!gamerules.randomTickSpeed)return;
 if(!qcFrostWalkIce.size||qcDimName==='overworld'&&isNight)return;
 qcFrostWalkMeltClock+=dt;if(qcFrostWalkMeltClock<.45)return;
 const elapsed=qcFrostWalkMeltClock;qcFrostWalkMeltClock=0;
 for(const [k,t] of qcFrostWalkIce){
  const x=k%N,y=qcIndexY(k),z=Math.floor(k/N)%N;
  if(get(x,y,z)!==56){qcFrostWalkIce.delete(k);continue}
  const sunny=qcDimName==='overworld'&&!isRaining&&hasSky(x,y+1,z);
  // Weak creative lights illuminate without thawing temporary ice.
  if(!sunny&&qcComputeLight(x,y+1,z,1,0,true,false,12)<.65)continue;
  const next=t+elapsed;
  if(next>=8){qcThawWalkIce(x,y,z);continue}
  qcFrostWalkIce.set(k,next);
  if(t<4&&next>=4&&particles.length<100&&Math.hypot(P.x-x-.5,P.y-y,P.z-z-.5)<9){
   spawnParticles(x,y,z,'#94bed5',3);if(Math.hypot(P.x-x-.5,P.y-y,P.z-z-.5)<2.7)sfx('click');
  }
 }
}
function qcHoneyWall(){
 for(const y of [P.y+.14,P.y+Math.min(1.16,playerHeight()-.07)]){
  const h=Math.floor(y),x=P.x,z=P.z;
  const cx=Math.floor(x),cz=Math.floor(z);
  if(x-cx<=.36&&qcHoneyMaterial(get(cx-1,h,cz))||cx+1-x<=.36&&qcHoneyMaterial(get(cx+1,h,cz))||
     z-cz<=.36&&qcHoneyMaterial(get(cx,h,cz-1))||cz+1-z<=.36&&qcHoneyMaterial(get(cx,h,cz+1)))return true;
 }
 return false;
}
/* Boats are dimension-local entities; movement and steering share keyboard / touch controls. */
 const qcBoats=[];let qcRidingBoat=null,qcBoatSerial=0,qcBoatInputAt=0;
 const qcBoatSeats=new WeakMap();
 // Boats sample a support height instead of assuming a water block.
 // Ignore hazardous and narrow/fragile blocks as foundations.
 function qcBoatFloor(id){
  return isSnowLayer(id)||!soft(id)&&id!==61&&id!==QC_LILY_PAD&&!OPEN_GATE.has(id)&&
   (!SHAPED.has(id)||SLAB_VARIANTS.has(id)||qcStairs.has(id));
 }
 function qcBoatSurface(x,z,y,up=.57,down=1.10){
  if(x<.02||x>N-.02||z<.02||z>N-.02)return null;
  const bx=Math.floor(x),bz=Math.floor(z),px=(x-bx)*16,pz=(z-bz)*16;
  for(let h=Math.min(H-1,Math.floor(y+up));h>=Math.max(MIN_Y,Math.floor(y-down)-1);h--){
   const id=get(bx,h,bz);
   if(isLava(id))return null;
   if(isWater(id)){
    if(isWater(get(bx,h+1,bz)))continue;
    const level=h+waterHeight(bx,h,bz)/16;
    if(level-y<=up+1e-5&&level-y>=-down)return {y:level,wet:true};
    continue;
   }
   if(!qcBoatFloor(id))continue;
   let top=-Infinity;
   for(const [xa,,za,xb,yb,zb] of boxes(bx,h,bz,id))
    if(px>=xa&&px<=xb&&pz>=za&&pz<=zb)top=Math.max(top,h+yb/16);
   if(top-y>up+1e-5||top-y< -down)continue;
   if(isWater(get(bx,Math.floor(top+.03),bz))||isLava(get(bx,Math.floor(top+.03),bz)))return null;
   return {y:top+.026,wet:false};
  }
  return null;
 }
 // Dimensions describe the placed hull; pocket item geometry keeps its original size.
 const QC_BOAT_HALF_W=.66,QC_BOAT_HALF_L=1.45,QC_BOAT_H=.32,QC_BOAT_PICK_MIN_Y=-.025,QC_BOAT_SEAT=.685,QC_BOAT_SEAT_Y=.28;
 let qcStandingBoat=null;
 function qcBoatDeckInside(b,x,z){
  const bound=Math.hypot(QC_BOAT_HALF_W,QC_BOAT_HALF_L)+.28;
  if(Math.abs(x-b.x)>bound||Math.abs(z-b.z)>bound)return false;
  return qcBoatRectsIntersect(qcBoatRect(b.x,b.z,b.yaw),qcBoatRect(x,z,0,.27,.27));
 }
 function qcBoatDeckBetween(x,z,from,to){
  if(to>from)return null;
  let result=null;
  for(const boat of qcBoats){
   const y=boat.y+QC_BOAT_H+.0005;
   // A previous position under the deck cannot snap up onto it.
   if(y>from+.012||y<to-.00005||result&&y<=result.y||!qcBoatDeckInside(boat,x,z))continue;
   result={boat,y};
  }
  return result;
 }
 function qcRememberBoatDeck(boat){
  if(typeof qc15Remote==='function'&&qc15Remote())return;
  qcStandingBoat={boat,x:boat.x,y:boat.y,z:boat.z,yaw:boat.yaw};
 }
 function qcCarryBoatDeck(){
  const old=qcStandingBoat;
  qcStandingBoat=null;
  if(!old||P.fly||!P.ground||P.vy>0||gameMode==='spectator'||P.hp<=0||!qcBoats.includes(old.boat)||
     Math.abs(P.y-old.y-QC_BOAT_H-.0005)>.04||!qcBoatDeckInside(old,P.x,P.z))return;
  const boat=old.boat,angle=boat.yaw-old.yaw,c=Math.cos(angle),s=Math.sin(angle),x=P.x-old.x,z=P.z-old.z;
  const dx=boat.x+x*c+z*s-P.x,dy=boat.y+QC_BOAT_H+.0005-P.y,dz=boat.z-x*s+z*c-P.z;
  if(Math.hypot(dx,dy,dz)>.86)return;
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/.08));
  // A moving boat cannot push an unmounted passenger into a wall or ceiling.
  for(let i=1;i<=n;i++)if(collides(P.x+dx*i/n,P.y+dy*i/n,P.z+dz*i/n))return;
  P.x+=dx;P.y+=dy;P.z+=dz;
 }
 const QC_BOAT_PROBES=[[0,0],[QC_BOAT_HALF_W-.045,0],[-QC_BOAT_HALF_W+.045,0],[0,QC_BOAT_HALF_L-.045],[0,-QC_BOAT_HALF_L+.045],
  ...[-1,1].flatMap(x=>[-1,1].map(z=>[x*(QC_BOAT_HALF_W-.06),z*(QC_BOAT_HALF_L-.065)]))];
 function qcBoatProbePoints(x,z,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return QC_BOAT_PROBES.map(([a,b])=>[x+a*c+b*s,z-a*s+b*c]);
 }
 const qcBoatMobRecenter=m=>m.kind==='horse'?.28:.12;
 function qcBoatSeatPoint(b,seat,recenter=0){
  const offset=(seat===0?QC_BOAT_SEAT:-QC_BOAT_SEAT)+recenter;
  return [b.x-Math.sin(b.yaw)*offset,b.y+QC_BOAT_SEAT_Y,b.z-Math.cos(b.yaw)*offset];
 }
 function qcBoatRect(x,z,yaw,w=QC_BOAT_HALF_W,l=QC_BOAT_HALF_L){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return {x,z,w,l,c,s,dx:Math.abs(c)*w+Math.abs(s)*l,dz:Math.abs(s)*w+Math.abs(c)*l};
 }
 function qcBoatRectDepth(a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  if(Math.abs(dx)>=a.dx+b.dx-.0001||Math.abs(dz)>=a.dz+b.dz-.0001)return 0;
  const d=Math.abs(a.c*b.c+a.s*b.s),q=Math.abs(a.c*b.s-a.s*b.c);
  return Math.max(0,Math.min(a.w+b.w*d+b.l*q-Math.abs(dx*a.c-dz*a.s),a.l+b.w*q+b.l*d-Math.abs(dx*a.s+dz*a.c),
   b.w+a.w*d+a.l*q-Math.abs(dx*b.c-dz*b.s),b.l+a.w*q+a.l*d-Math.abs(dx*b.s+dz*b.c)));
 }
 const qcBoatRectsIntersect=(a,b)=>qcBoatRectDepth(a,b)>.0001;
 function qcBoatOverlap(x,y,z,yaw,except=null){
  let rect,previous;
  return qcBoats.some(b=>{
   if(b===except||Math.abs(b.y-y)>=QC_BOAT_H+.08)return false;
   const gap=Math.hypot(b.x-x,b.z-z);
   if(gap>=2*Math.hypot(QC_BOAT_HALF_W,QC_BOAT_HALF_L)+.01)return false;
   const other=qcBoatRect(b.x,b.z,b.yaw);
   if(!qcBoatRectsIntersect(rect??=qcBoatRect(x,z,yaw),other))return false;
   // An old saved pair with now-overlapping hulls may be rowed apart.
   return !(except&&gap>Math.hypot(b.x-except.x,b.z-except.z)+.001&&
    Math.abs(b.y-except.y)<QC_BOAT_H+.08&&qcBoatRectsIntersect(previous??=qcBoatRect(except.x,except.z,except.yaw),other));
  });
 }
 function qcBoatClear(x,y,z,yaw,allowedLava=false,occupants=null,from=null){
  const hull=qcBoatRect(x,z,yaw),old=from&&qcBoatRect(from.x,from.z,from.yaw);
  const edges=r=>[.02-r.x+r.dx,r.x+r.dx-N+.02,.02-r.z+r.dz,r.z+r.dz-N+.02];
  let improving=false,contact=false;
  const current=edges(hull),ov=old&&edges(old);
  for(const [i,depth] of current.entries())if(depth>1e-5){
   if(!ov||depth>ov[i]+1e-5)return false;
   contact=true;improving||=depth<ov[i]-1e-5;
  }
  if(ov&&ov.some((depth,i)=>depth>1e-5&&current[i]<=1e-5))improving=true;
  for(let a=Math.max(0,Math.floor(x-hull.dx));a<=Math.min(N-1,Math.floor(x+hull.dx));a++)
  for(let b=Math.max(0,Math.floor(z-hull.dz));b<=Math.min(N-1,Math.floor(z+hull.dz));b++)
  for(let h=Math.floor(y-.018);h<=Math.floor(y+QC_BOAT_H);h++){
   const id=get(a,h,b);
   if(!allowedLava&&isLava(id)&&y-.018<h+lavaHeight(a,h,b)/16&&qcBoatRectsIntersect(hull,qcBoatRect(a+.5,b+.5,0,.5,.5)))return false;
   if(id!==61&&(soft(id)||OPEN_GATE.has(id)||id===QC_LILY_PAD))continue;
   for(const [x0,y0,z0,x1,y1,z1] of id===61?[[0,0,0,16,16,16]]:boxes(a,h,b,id)){
    if(y+QC_BOAT_H<=h+y0/16||y-.018>=h+y1/16-.001)continue;
    const block=qcBoatRect(a+(x0+x1)/32,b+(z0+z1)/32,0,(x1-x0)/32,(z1-z0)/32);
    const depth=qcBoatRectDepth(hull,block);
    if(depth<=.0001)continue;
    const prior=old&&from.y+QC_BOAT_H>h+y0/16&&from.y-.018<h+y1/16-.001&&qcBoatRectDepth(old,block);
    if(!prior||depth>prior+1e-5)return false;
    contact=true;improving||=depth<prior-1e-5;
   }
  }
  if(contact&&!improving)return false;
  for(let i=0;i<2;i++){
   const who=occupants?.[i];
   if(occupants&&!who)continue;
   const mob=typeof who?.kind==='string';
   const [u,v,w]=qcBoatSeatPoint({x,y,z,yaw},i,mob?qcBoatMobRecenter(who):0);
   if(mob){
    const [radius,height]=qcBoatMobSize(who);
    if(!qcMobPushSpace(u,v,w,radius,height))return false;
   }else if(collides(u,v,w,STAND_HEIGHT))return false;
  }
  return true;
 }
 function qcBoatRecoverDock(b,dt){
  if(qcBoatClear(b.x,b.y,b.z,b.yaw,true,b.seats))return false;
  const step=Math.min(.085,Math.max(.023,2.4*dt));
  // Wider hulls in old saves can touch a dock when first loaded. Input may
  // nudge that hull out, but never add a collision or deepen one already there.
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[.71,.71],[.71,-.71],[-.71,.71],[-.71,-.71]]){
   const x=b.x+dx*step,z=b.z+dz*step,floor=qcBoatSurface(x,z,b.y,.08,.32);
   if(!floor||!qcBoatClear(x,b.y,z,b.yaw,false,b.seats,b)||qcBoatOverlap(x,b.y,z,b.yaw,b))continue;
   b.x=x;b.z=z;b.vx=b.vz=0;b.floor=floor;b.mesh.position.set(b.x,b.y,b.z);dirty=true;return true;
  }
  return false;
 }
 function qcBoatModel(id,placed=false){
  const palette=(QC_BOAT_TYPES.get(id)||QC_BOAT_TYPES.get(QC_BOAT))[1];
  const mesh=new THREE.Group(),paddles=[],boards=[];
  function board(w,h,d,X,Y,Z,index,parent=mesh){
   const col=palette[index],mat=new THREE.MeshBasicMaterial({color:col});
   const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
   m.position.set(X,Y,Z);parent.add(m);boards.push([mat,new THREE.Color(col)]);return m;
  }
  if(placed){
   board(1.19,.12,QC_BOAT_HALF_L*2-.12,0,.035,0,0);
   for(const side of [-1,1])board(.14,QC_BOAT_H,QC_BOAT_HALF_L*2,side*.59,QC_BOAT_H/2,0,1);
   for(const end of [-1,1])board(1.20,.29,.14,0,.145,end*(QC_BOAT_HALF_L-.07),2);
   for(const seat of [-QC_BOAT_SEAT,QC_BOAT_SEAT])
    board(1.045,.07,.29,0,QC_BOAT_SEAT_Y-.035,seat+.10,2);
  }else{
   board(.84,.11,1.26,0,.03,0,0);
   board(.80,.075,.27,0,.227,.18,2);
   for(const x of [-.425,.425])board(.12,.29,1.28,x,.15,0,1);
   for(const z of [-.585,.585])board(.93,.26,.12,0,.15,z,2);
  }
  for(const sign of [-1,1]){
   const oar=new THREE.Group();oar.position.set(sign*(placed?.66:.48),placed?.44:.38,placed?-QC_BOAT_SEAT+.15:.06);
   board(.065,.065,placed?1.06:.72,0,0,0,3,oar);
   board(placed?.19:.14,.05,placed?.31:.24,0,0,placed?.48:.31,4,oar);
   oar.rotation.y=sign*.49;mesh.add(oar);paddles.push(oar);
  }
  return {mesh,paddles,boards};
 }
 function qcShadeBoat(boat){
  const light=qcEntityLight(boat.x,boat.y+.24,boat.z);
  if(light===boat.light)return;
  boat.light=light;
  for(const [mat,color] of boat.boards)mat.color.copy(color).multiplyScalar(light);
 }
 function qcCreateBoat(x,y,z,yaw=0,id=QC_BOAT,key=++qcBoatSerial){
  if(!QC_BOAT_TYPES.has(id))id=QC_BOAT;
  const model=qcBoatModel(id,true);
  model.mesh.position.set(x,y,z);model.mesh.rotation.y=yaw;scene.add(model.mesh);
  qcBoatSerial=Math.max(qcBoatSerial,key);
  const boat={x,y,z,yaw,id,key,seats:[null,null],vx:0,vy:0,vz:0,t:0,...model};
  qcShadeBoat(boat);qcBoats.push(boat);return boat;
 }
 function qcBoatPayload(){
  return qcBoats.map(({x,y,z,yaw,id})=>({x,y,z,yaw,id}));
 }
 function qcRestoreBoats(s){
  for(const b of qcBoats)disposeMesh(b.mesh);
  qcBoats.length=0;qcRidingBoat=null;qcStandingBoat=null;qcBoatSerial=0;qcBoatInputAt=0;
  for(const b of Array.isArray(s?.qcBoats)?s.qcBoats.slice(0,64):[]){
   if(!b||![b.x,b.y,b.z,b.yaw].every(Number.isFinite)||!inside(Math.floor(b.x),Math.floor(b.y),Math.floor(b.z)))continue;
   qcCreateBoat(b.x,b.y,b.z,b.yaw,b.id);
  }
 }
 function qcAimBoat(limit=Math.min(4,ray()?.dist??4),hit=null){
  const o=qcEyeOrigin(),d=qcEyeDirection();
  let picked=null,near=limit;
  for(const b of qcBoats){
   const sx=Math.sin(b.yaw),cz=Math.cos(b.yaw),x=o.x-b.x,z=o.z-b.z;
   const starts=[x*cz-z*sx,o.y-b.y,x*sx+z*cz],dirs=[d.x*cz-d.z*sx,d.y,d.x*sx+d.z*cz];
   const low=[-QC_BOAT_HALF_W,QC_BOAT_PICK_MIN_Y,-QC_BOAT_HALF_L],high=[QC_BOAT_HALF_W,QC_BOAT_H,QC_BOAT_HALF_L];
   let lo=.05,hi=near;
   for(let i=0;i<3&&lo<=hi;i++){
    if(Math.abs(dirs[i])<1e-6){if(starts[i]<low[i]||starts[i]>high[i])hi=-1;continue}
    const u=(low[i]-starts[i])/dirs[i],v=(high[i]-starts[i])/dirs[i];
    lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
   }
   if(lo<=hi){picked=b;near=lo;}
  }
  if(hit&&picked)hit.dist=near;
  return picked;
 }
 function qcBoatSitter(){
  const account=typeof qc15Remote==='function'&&qc15Remote()?qc15Acting:null;
  return account||'local';
 }
 function qcBoatForRider(who){
  const boat=who==='local'?qcRidingBoat:qcBoatSeats.get(who);
  return qcBoats.includes(boat)?boat:null;
 }
 function qcBoatDetach(b,who){
  const i=b.seats.indexOf(who);if(i>=0)b.seats[i]=null;if(i===0)b.netControl=null;
  if(who==='local')qcRidingBoat=null;
  else if(qcBoatSeats.get(who)===b)qcBoatSeats.delete(who);
 }
 function qcBoatAttach(b,who,mob=false){
  const seat=mob&&who.kind==='horse'?(b.seats[1]===null?1:-1):mob&&b.seats[1]===null?1:b.seats.indexOf(null);
  if(seat<0||qcBoatForRider(who))return false;
  b.seats[seat]=who;
  if(who==='local')qcRidingBoat=b;else qcBoatSeats.set(who,b);
  return true;
 }
 function qcBoatPose(b,who){
  const seat=b.seats.indexOf(who);if(seat<0)return null;
  const [x,y,z]=qcBoatSeatPoint(b,seat,typeof who?.kind==='string'?qcBoatMobRecenter(who):0);
  return {x,y,z,vx:0,vy:0,vz:0,ground:false,fallPeak:null};
 }
 function qcBoatNetFrame(r){
  return qcBoats.slice(0,64).map(b=>[b.key,b.id,b.x,b.y,b.z,b.yaw,...b.seats.map(who=>who==='local'?r?.id??null:who?.netId??null)]);
 }
 function qcBoatForNetId(id){
  if(!id)return null;
  for(const b of qcBoats){
   const seat=(b.netSeats??b.seats?.map(who=>who?.netId??null)).indexOf(id);
   if(seat>=0)return [b,seat];
  }
  return null;
 }
 function qcBoatApplyFrame(rows,netId){
  if(!Array.isArray(rows))return;
  const seen=new Set(),prev=qcRidingBoat;
  for(const row of rows.slice(0,64)){
   if(!Array.isArray(row)||row.length!==8)continue;
   const [key,id,x,y,z,yaw,front,rear]=row;
   if(!Number.isSafeInteger(key)||key<1||seen.has(key)||!QC_BOAT_TYPES.has(id)||![x,y,z,yaw].every(Number.isFinite)||!inside(Math.floor(x),Math.floor(y),Math.floor(z)))continue;
   let b=qcBoats.find(v=>v.key===key);
   if(b&&b.id!==id){qcBoats.splice(qcBoats.indexOf(b),1);disposeMesh(b.mesh);b=null;}
   if(!b)b=qcCreateBoat(x,y,z,yaw,id,key);
   const motion=Math.hypot(x-b.x,z-b.z)+Math.abs(Math.atan2(Math.sin(yaw-b.yaw),Math.cos(yaw-b.yaw)))*.16;
   b.t+=Math.min(motion,.8)*2.8;
   for(const [i,oar] of b.paddles.entries())oar.rotation.x=front&&motion>.009?Math.sin(b.t*3+i*.52)*.43:.15;
   seen.add(key);b.x=x;b.y=y;b.z=z;b.yaw=yaw;b.mesh.position.set(x,y,z);b.mesh.rotation.y=yaw;
   b.netSeats=[front,rear];b.seats=b.netSeats.map(token=>token===netId?'local':null);
  }
  for(let i=qcBoats.length-1;i>=0;i--)if(!seen.has(qcBoats[i].key)){disposeMesh(qcBoats[i].mesh);qcBoats.splice(i,1);}
  qcRidingBoat=qcBoatForNetId(netId)?.[0]??null;
  if(qcRidingBoat){Object.assign(P,qcBoatPose(qcRidingBoat,'local'));P.fly=false;bodyHeight=STAND_HEIGHT}
  if(prev!==qcRidingBoat)qcBoatInputAt=0;
 }
 function qcBoatGuestControl(account,intent){
  const b=qcBoatForRider(account);if(!b)return false;
  if(intent.boatExit===true)return qcLeaveBoat();
  if(qcTickFrozen)return true;
  const pair=intent.boatInput;
  if(b.seats[0]!==account||!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isFinite))return true;
  b.netControl=[Math.max(-1,Math.min(1,pair[0])),Math.max(-1,Math.min(1,pair[1])),performance.now()+420];
  return true;
 }
 const QC_NO_BOAT_MOBS=new Set(['squid','glow_squid','axolotl','turtle','bee','bat','ghast','warden','iron_golem','blaze','dragon','ender_dragon','wither','enderman','ravager']);
 function qcBoatMobSize(m){
  const type=QC_TYPES[m.qcType],scale=qcMobAgeScale(m);
  return [(type?.r??(m.kind==='chicken'?.24:.43))*scale,(type?.h??(m.hostile?1.75:m.kind==='chicken'?.68:1.13))*scale];
 }
 function qcBoatStepMob(m){
  let b=qcBoatForRider(m);
  if(!b&&!m.fish&&!m.dead&&m.hp>0&&!m.qcMountRider&&
     !QC_NO_BOAT_MOBS.has(m.kind)&&!QC_TYPES[m.qcType]?.boss){
   const [r,h]=qcBoatMobSize(m);
   const horse=m.kind==='horse';
   if(r<=.52&&h<=(horse?2.16:1.90))for(const boat of qcBoats){
    const c=Math.cos(boat.yaw),s=Math.sin(boat.yaw),x=m.x-boat.x,z=m.z-boat.z,seat=horse||boat.seats[1]===null?1:0;
    const reach=horse?.23:0;
    if(boat.seats[seat]!==null||Math.abs(m.y-boat.y)>.57||Math.abs(x*c-z*s)>QC_BOAT_HALF_W+reach||
       Math.abs(x*s+z*c)>QC_BOAT_HALF_L+reach)continue;
    const [bx,by,bz]=qcBoatSeatPoint(boat,seat,qcBoatMobRecenter(m));
    if(!qcMobPushSpace(bx,by,bz,r,h))continue;
    // Let an adult horse reach a boat alongside a shore, without boarding through a wall.
    if(horse&&[.33,.66].some(t=>!qcMobPushSpace(m.x+(bx-m.x)*t,m.y+(by-m.y)*t+.015,m.z+(bz-m.z)*t,r,h)))continue;
    if(qcBoatAttach(boat,m,true)){b=boat;break;}
   }
  }
  if(!b)return false;
  Object.assign(m,qcBoatPose(b,m),{yaw:b.yaw});m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=b.yaw;
  return true;
 }
 function qcLeaveBoat(){
  const who=qcBoatSitter(),b=qcBoatForRider(who);
  if(!b)return true;
  const yaw=b.yaw,c=Math.cos(yaw),s=Math.sin(yaw),left=QC_BOAT_HALF_W+.35,end=QC_BOAT_HALF_L+.36;
  for(const [x,z] of [[left,0],[-left,0],[0,end],[0,-end],[left,end],[-left,end],[0,0]]){
   const bx=b.x+x*c+z*s,bz=b.z-x*s+z*c;
   if(collides(bx,b.y+.4,bz,STAND_HEIGHT))continue;
   qcBoatDetach(b,who);Object.assign(P,{x:bx,y:b.y+.4,z:bz,vx:0,vy:0,vz:0,fallPeak:null});
   if(who!=='local'&&who.netId)qc15Send({type:'move',to:who.netId,data:[bx,b.y+.4,bz,P.yaw,P.pitch]});
   bodyHeight=STAND_HEIGHT;dirty=true;return true;
  }
  return false;
 }
function qcVehicleBreakHit(vehicle,item,done){
 if(gameMode!=='survival')return true;
 mining=false;
 if(done)return false;
 const sword=qcToolType(item,'sword');
 const damage=sword?qcMeleeDamage(item,qcInvWear[item]?.[qcStackOffset(item,qcHeldStack(item))]):2.5;
 vehicle.breakDamage=(vehicle.breakDamage||0)+damage;
 if(sword)qcWearItem(item);
 if(vehicle.breakDamage>=7)return true;
 dirty=true;sfx('hit');haptic();return false;
}
 function qcUseBoat(put,id,done=false){
  const who=qcBoatSitter();
  if(qcBoatForRider(who)){if(put)qcLeaveBoat();return true}
  const b=qcAimBoat();
  if(b){
   if(put){
    const seat=b.seats.indexOf(null);if(seat<0||collides(...qcBoatSeatPoint(b,seat),STAND_HEIGHT)||!qcBoatAttach(b,who))return true;
    Object.assign(P,qcBoatPose(b,who));P.fly=false;bodyHeight=STAND_HEIGHT;sfx('plc');
   }else{
    if(qcVehicleBreakHit(b,id,done))qcRemoveBoat(b,qcBoatTouchesLava(b.x,b.y,b.z,b.yaw));
   }
   dirty=true;return true;
  }
  if(!put||!QC_BOAT_TYPES.has(id))return false;
  const h=ray(true);
  if(!h||qcBoats.length>=64)return false;
  const [x,y,z]=h.c,xx=x+.5,zz=z+.5;
  if(!h.water&&(!qcBoatFloor(get(x,y,z))||!(h.prev?.[1]>y)))return false;
  const surface=qcBoatSurface(xx,zz,y+1,.04,1.05);
  if(!surface||surface.wet!==!!h.water||!qcBoatClear(xx,surface.y,zz,P.yaw)||
    qcBoatOverlap(xx,surface.y,zz,P.yaw))return false;
  qcCreateBoat(xx,surface.y,zz,P.yaw,id);if(gameMode==='survival'){qcTakeInvStack(id,qcHeldStack(id),1);renderBar()}
  dirty=true;sfx('plc');return true;
 }
 function qcBoatTouchesLava(x,y,z,yaw,height=QC_BOAT_H,fromY=y){
  return qcBoatProbePoints(x,z,yaw).some(([px,pz])=>{
   const a=Math.floor(px),c=Math.floor(pz);
   for(let h=Math.floor(y-.035);h<=Math.floor(fromY+height);h++)
    if(isLava(get(a,h,c))&&y-.035<=h+lavaHeight(a,h,c)/16)return true;
   return false;
  });
 }
 function qcRemoveBoat(b,burn=false){
  const i=qcBoats.indexOf(b);
  if(i<0)return;
  if(qcRidingBoat===b){
   let spot={x:b.x,y:b.y+.34,z:b.z};
   // Step onto a nearby safe shore if one is reachable; open lava still
   // leaves the player swimming/falling and subject to normal lava damage.
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const x=b.x+dx,z=b.z+dz,f=qcBoatSurface(x,z,b.y,.6,.7);
    if(!f||collides(x,f.y+.08,z,STAND_HEIGHT)||
      qcBoatTouchesLava(x,f.y+.08,z,b.yaw,STAND_HEIGHT))continue;
    spot={x,y:f.y+.08,z};break;
   }
   qcBoatDetach(b,'local');
   Object.assign(P,{...spot,vx:0,vy:0,vz:0,ground:false,fallPeak:null});
   bodyHeight=STAND_HEIGHT;
  }
  for(const who of b.seats.slice())if(who){
   if(who.netId&&who.p){who.p=[b.x,b.y+.4,b.z,...who.p.slice(3)];qc15Send({type:'move',to:who.netId,data:who.p});}
   qcBoatDetach(b,who);
  }
  qcLeadRelease(b);
  qcBoats.splice(i,1);disposeMesh(b.mesh);
  if(burn)sfx('hiss');
  else{
   if(gameMode==='survival')spawnDrop(b.x,b.y+.3,b.z,b.id);
   sfx('hit');
  }
  dirty=true;
 }
 function qcStepBoatVertical(b,dt){
  if(qcBoatTouchesLava(b.x,b.y,b.z,b.yaw)){
   qcRemoveBoat(b,true);return false;
  }
  b.vy=Math.max(-18,b.vy-20*dt);
  const fall=-b.vy*dt;
  let support=null;
  for(const [x,z] of qcBoatProbePoints(b.x,b.z,b.yaw)){
   const f=qcBoatSurface(x,z,b.y,.042,fall+.028);
   if(f&&(!support||f.y>support.y))support=f;
  }
  const y=support?.y??b.y-fall;
  if(y<MIN_Y-.1||qcBoatTouchesLava(b.x,y,b.z,b.yaw,QC_BOAT_H,b.y)){
   qcRemoveBoat(b,true);return false;
  }
  if(support)b.vy=0;
  if(Math.abs(y-b.y)>1e-5){b.y=y;b.mesh.position.y=y;dirty=true}
  return true;
 }
 function qcStepEmptyBoats(dt){
  if(qc15Guest())return;
  const r=qc15Room;
  for(let i=qcBoats.length-1;i>=0;i--){
   const b=qcBoats[i];
   for(const who of b.seats.slice())if(who&&who!=='local'){
    if(who.netId?who.hp<=0||who.bed||!r?.host||r.accounts.get(who.netId)!==who||!qc15Roster.some(row=>row.id===who.netId&&row.ready)||qc15AccountMode(who,r)==='spectator':who.dead||who.hp<=0||!mobs.includes(who))qcBoatDetach(b,who);
   }
   const driver=b.seats[0];
   if(driver==='local'&&playing)continue;
   const input=driver?.netId&&b.netControl?.[2]>performance.now()?b.netControl:[0,0];
   if(driver?.netId||Math.hypot(b.vx,b.vz)>.04)qcAdvanceBoat(b,dt,input[0],input[1]);
   else qcStepBoatVertical(b,dt);
   for(const who of b.seats)if(who?.netId&&who.p){
    const spot=qcBoatPose(b,who);who.p=[spot.x,spot.y,spot.z,...who.p.slice(3)];
   }
  }
 }
 function qcStepBoatMotion(dt,f,s,worldFrozen=false){
  const b=qcRidingBoat;if(!b)return false;
  if(P.hp<=0||gameMode==='spectator'||Math.hypot(P.x-b.x,P.z-b.z)>2){qcBoatDetach(b,'local');return false}
  qcSwimming=qcResumeSwim=false;bodyHeight=STAND_HEIGHT;
  if(qc15Guest()){
   const now=performance.now();
   if(now>=qcBoatInputAt){
    qcBoatInputAt=now+120;
    if(sneakDown())qc15Action('use',{boatExit:true});
    else if(!worldFrozen&&b.seats[0]==='local')qc15Action('use',{boatInput:[f,s]});
   }
  }else{
   if(sneakDown()&&qcLeaveBoat())return true;
   if(!worldFrozen&&b.seats[0]==='local'&&!qcAdvanceBoat(b,dt,f,s))return true;
  }
  Object.assign(P,qcBoatPose(b,'local'));return true;
 }
 function qcAdvanceBoat(b,dt,f,s){
  if(qcBoatTouchesLava(b.x,b.y,b.z,b.yaw)){qcRemoveBoat(b,true);return false}
  const floor=qcBoatSurface(b.x,b.z,b.floor?.y??b.y,.55,1.15)||qcBoatSurface(b.x,b.z,b.y,.55,1.15);
  b.floor=floor;
  const wet=floor?.wet===true;
  const steer=(f!==0?s*.48:s)*(wet?2.4:1.8)*dt;
  const yaw=b.yaw-steer;
  if(!steer||qcBoatClear(b.x,b.y,b.z,yaw,false,b.seats,b)&&!qcBoatOverlap(b.x,b.y,b.z,yaw,b))b.yaw=yaw;
  const goal=f>0?(wet?5.9:1.65)*f:(wet?3.2:1.0)*f,k=1-Math.exp(-(wet?5:8)*dt);
  b.vx+=(Math.sin(-b.yaw)*goal-b.vx)*k;b.vz+=(-Math.cos(b.yaw)*goal-b.vz)*k;
  const x=b.x+b.vx*dt,z=b.z+b.vz*dt,reference=floor?.y??b.y;
  const surface=qcBoatSurface(x,z,reference,wet?1.036:.56,1.10);
  const points=qcBoatProbePoints(x,z,b.yaw);
  // The bow can start rising before the center crosses the shoreline.
  // A dry boat can ride over a slab, but does not climb a full dry wall.
  const oldY=b.y;
  let ride=surface?.y??b.y;
  if(surface)for(const [a,c] of points){
   const q=qcBoatSurface(a,c,reference,wet||surface.wet?1.036:.56,1.10);
   if(q&&!q.wet)ride=Math.max(ride,q.y);
  }
  if(qcBoatClear(x,ride,z,b.yaw,true,b.seats,b)&&!qcBoatOverlap(x,ride,z,b.yaw,b)){
   const y=ride>b.y?mix(b.y,ride,1-Math.exp(-12*dt)):b.y;
   if(qcBoatClear(x,y,z,b.yaw,true,b.seats,b)){
    if(wet&&surface?.wet!==true){b.vx*=.46;b.vz*=.46}
    b.x=x;b.z=z;b.y=y;b.floor=surface;
   }else if(ride>b.y&&(qcBoatClear(b.x,y,b.z,b.yaw,false,b.seats,b)||qcBoatClear(b.x,ride,b.z,b.yaw,false,b.seats,b))){
    b.y=ride-y<.003?ride:y;b.vx*=.54;b.vz*=.54;
   }else{b.vx*=.25;b.vz*=.25}
  }else if(!(f||s)||!qcBoatRecoverDock(b,dt)){b.vx*=.25;b.vz*=.25}
  if(b.y>oldY){
   b.vy=0;
   if(qcBoatTouchesLava(b.x,b.y,b.z,b.yaw)){qcRemoveBoat(b,true);return false}
  }else if(!qcStepBoatVertical(b,dt))return false;
  b.t+=dt*(1+Math.hypot(b.vx,b.vz));b.mesh.position.set(b.x,b.y,b.z);
  b.mesh.rotation.set(0,b.yaw,0);
  for(const [i,oar] of b.paddles.entries())oar.rotation.x=(f||s)?Math.sin(b.t*3+i*.52)*.43:.15;
  for(const who of b.seats)if(who?.netId&&who.p){const spot=qcBoatPose(b,who);who.p=[spot.x,spot.y,spot.z,...who.p.slice(3)];}
  dirty=true;return true;
 }
function qcPlayerClimbable(x,y,z,h){
 for(let a=Math.floor(x-.28);a<=Math.floor(x+.28);a++)for(let b=Math.floor(y+.05);b<=Math.floor(y+h-.1);b++)for(let c=Math.floor(z-.28);c<=Math.floor(z+.28);c++){
  const id=get(a,b,c);
  if(id===103||qcIsBerryVine(id)||qcNetherVineDir(id))return true;
  const hatch=QC_PANEL_FORMS.get(id);
  // An open hatch directly atop a ladder is the final rung; keep climbing until
  // the player's feet reach the exit floor. A closed hatch remains solid.
  const continues=!!(hatch?.open&&!hatch.door&&qcLadders.has(get(a,b-1,c)));
  if(qcLadders.has(id)||continues){
   const dir=qcTorchMount(a,continues?b-1:b,c);
   if(dir===1&&x-a<=.43||dir===2&&x-a>=.57||dir===3&&z-c<=.43||dir===4&&z-c>=.57)return true;
  }
 }
 return false;
}
 function physics(dt,worldFrozen=false){
 if(qc15Sleeping){
  const bed=qc15Sleeping;
  if(jumping||keys.Space||P.hp<=0||(bed.foot&&!qc15BedComplete(bed.foot))){qc15CancelSleep();if(bed.network)window.qc15NetworkWake?.();}
  else{
   if(worldFrozen){P.vx=P.vy=P.vz=0;return;}
   bed.elapsed+=dt;
   if(bed.waking){if((bed.t-=dt)<=0)qc15CancelSleep();}
   else if(!qc15CanSleep()){if(bed.network)window.qc15NetworkWake?.();bed.network=false;bed.waking=true;bed.t=.65;}
   else if(!bed.network&&bed.elapsed>=QC15_SLEEP_SECONDS)qc15FinishSleep();
   P.vx=P.vy=P.vz=0;return;
  }
 }
 qcSprintLens=false;
 if(!worldFrozen)qcStepEmptyBoats(dt);
 qcFluidContact(P);
 let f=(qcHeld('forward')?1:0)-(qcHeld('backward')?1:0)-joy.y,s=(qcHeld('right')?1:0)-(qcHeld('left')?1:0)+joy.x;
 if(qcMountLocalStep(dt,worldFrozen?0:f,worldFrozen?0:s,worldFrozen)||qcTransportRide(worldFrozen?0:f)||qcStepBoatMotion(dt,worldFrozen?0:f,worldFrozen?0:s,worldFrozen)){qcStandingBoat=null;P.qcMeleeJump=false;return;}
 qcCarryBoatDeck();
  const len=Math.max(1,Math.hypot(f,s));
 const b1=get(P.x|0,Math.floor(P.y+.2),P.z|0),b2=get(P.x|0,Math.floor(P.y+.9),P.z|0);
 const dryDeck=!P.fly&&gameMode!=='spectator'&&qcBoatDeckBetween(P.x,P.z,P.y,P.y-.075);
 const water=!dryDeck&&(isWater(b1)||isWater(b2));
 const lava=isLava(b1)||isLava(b2);
 const hasInput=Math.hypot(f,s)>.05;
 const forwardSprint=qcForwardSprint&&qcHeld('forward');
 const wantsSprint=forwardSprint||qcHeld('sprint')||touchSprint;
 // Joystick depth/taps can enter the existing swim posture, but only the
 // explicit sprint button or keyboard may raise land/flight speed.
 const joySwim=water&&(qcJoyForwardSwim||(-joy.y>=Math.abs(joy.x)*.9&&Math.hypot(joy.x,joy.y)>.85));
 const wantsSwim=wantsSprint||joySwim;
 if(qcResumeSwim){
  if(!water||lava||P.fly||sneakDown()||wantsSwim||(qcSwimMoved&&!hasInput))qcResumeSwim=false;
  else if(hasInput)qcSwimMoved=true;
 }
 qcSwimming=qcResumeSwim||(water&&!lava&&!P.fly&&hasInput&&wantsSwim&&!sneakDown()&&!qcShieldBlocking());
 updatePosture();
 if(qcFootEscapeLayer!==null&&(P.vy<=0||P.fly||Math.floor(P.y)!==qcFootEscapeLayer||!collides(P.x,P.y,P.z)))qcFootEscapeLayer=null;
 if(!water&&!lava&&(qcHeld('jump')||jumping))qcTryFootEscape();
 const crawl=bodyHeight===CRAWL_HEIGHT,crouch=bodyHeight<STAND_HEIGHT;
 const guarding=qcShieldBlocking();
 const sprint=wantsSprint&&!water&&!crouch&&!guarding;
 const flightSprint=gameMode==='creative'&&wantsSprint&&!sneakDown()&&!guarding;
 const flightSpeed=flightSprint?12:8.5;
 qcSprintLens=hasInput&&gameMode!=='spectator'&&(P.fly?flightSprint:sprint&&!lava);
 const spd=(P.fly?flightSpeed:lava?1.75:qcSwimming?5.0:water?3.1:crawl?.9:crouch?1.5:(sprint?6.8:4.8))*(1+.35*qcEffectLevel(P,'speed'))*(P.qcFrozen>0&&!P.fly?.42:1)*(guarding?.42:1);
 const forward=qcSwimming?f*Math.cos(P.pitch):f;
 const dirX=(s*Math.cos(P.yaw)-forward*Math.sin(P.yaw))/len;
 const dirZ=(-s*Math.sin(P.yaw)-forward*Math.cos(P.yaw))/len;
 const ice=onIce()&&!water;
 const snowDrag=!P.fly&&qcPowderAt(P.x,P.y+.06,P.z)?.61:1;
 if(!worldFrozen&&hasInput&&!water&&!lava)qcFrostWalk(dt);
 const groundSpeed=(!P.fly&&qcPlayerOnBlock(QC_HONEY_BLOCK,qcHoneyMaterial)?.59:1)*snowDrag*(water||lava?1:qcSoulWalk());
 const iceRun=ice&&P.ground&&sprint?1.20:1;
 const cartPushX=P.x,cartPushY=P.y,cartPushZ=P.z;
 const targetVx=hasInput?dirX*spd*groundSpeed*iceRun:0,targetVz=hasInput?dirZ*spd*groundSpeed*iceRun:0;
 if(P.fly||water||lava){
  P.vx=targetVx;P.vz=targetVz;
 }else if(ice){
  const k=hasInput?2.4:1.35;
  P.vx+=(targetVx-P.vx)*Math.min(1,k*dt);
  P.vz+=(targetVz-P.vz)*Math.min(1,k*dt);
 }else{
  const k=P.ground?18:qcIceJumpCarry?1.35:6;
  P.vx+=(targetVx-P.vx)*Math.min(1,k*dt);
  P.vz+=(targetVz-P.vz)*Math.min(1,k*dt);
 }
 if(hasInput&&P.ground&&!P.fly&&!qcSwimming){
  stepT+=Math.hypot(P.vx,P.vz)*dt;
  if(stepT>=(crouch?.95:ice?2.1:1.65)){stepT=0;qcSoundStep()}
 }else stepT=0;
 for(let i=0;i<4;i++){
  const climbing=!P.fly&&!water&&!lava&&gameMode!=='spectator'&&qcPlayerClimbable(P.x,P.y,P.z,bodyHeight);
  const column=water&&!lava&&!P.fly&&gameMode!=='spectator'&&qcBubbleDirection(Math.floor(P.x),Math.floor(P.y+.24),Math.floor(P.z));
  if(column<0){
   // Override upward swim input while inside a magma column; horizontal input is unaffected.
   P.vy=Math.min(0,P.vy);
   P.vy+=(-5.6-P.vy)*(1-Math.exp(-32*dt/4));
  }else if(P.fly){
   P.vy=(qcHeld('jump')||jumping)?6:(qcHeld('crouch')||touchCrouch)?-6:0;
  }else if(climbing){
   P.vy=qcHeld('jump')||jumping||hasInput&&!sneakDown()?3.1:sneakDown()?0:Math.max(-1.25,P.vy-6*dt/4);
  }else if(qcSwimming){
   const vertical=qcHeld('jump')||jumping?5.25:spd*f*Math.sin(P.pitch)/len;
   P.vy+=(vertical-P.vy)*(1-Math.exp(-14*dt/4));
  }else{
   if((qcHeld('jump')||jumping)&&(P.ground&&!crawl||water||lava)){
    P.qcMeleeJump=P.ground&&!water&&!lava;
    qcIceJumpCarry=P.ground&&!water&&!lava&&onIce();
    P.vy=lava?3.8:water?5.25:([8,10.5,12.65,14.35,15.9][qcEffectLevel(P,'jump_boost')]??8);
    if(P.ground)sfx('jump');
   }
   P.vy=Math.max(lava?-3.2:water?-2.2:-18,P.vy-(lava?12:water?10:24)*dt/4);
  }
  if(column>0){
   const jump=qcHeld('jump')||jumping;
   P.vy+=(4.75-P.vy)*(1-Math.exp(-(jump?13:24)*dt/4));
  }
  const landingTrack=gameMode!=='spectator'&&!P.fly,track=gameMode==='survival'&&landingTrack;
   const web=gameMode!=='spectator'&&qcPlayerInCobweb(P.x,P.y,P.z,bodyHeight),drag=web?.34:1;
   if(P.fly||water||lava||web||climbing||qc15Sleeping)P.qcMeleeJump=false;
   if(!landingTrack||water||lava||web||climbing)P.fallPeak=null;
   else P.fallPeak=Math.max(P.fallPeak??P.y,P.y);
   move('x',P.vx*dt/4*drag);move('z',P.vz*dt/4*drag);qcStepPlayerImpact(dt/4*drag);
   if(web||gameMode!=='spectator'&&qcPlayerInCobweb(P.x,P.y+Math.min(0,P.vy*dt/4),P.z,bodyHeight)){
    P.vy=Math.max(-1.4,Math.min(2,P.vy));P.fallPeak=null;
   }
   if(!P.fly&&P.vy<0&&qcHoneyWall()){P.vy=Math.max(P.vy,-1.65);P.fallPeak=P.y}
   if(!P.fly&&!qcPowderBoots()&&qcPowderAt(P.x,P.y+Math.min(.035,P.vy*dt/4)-.008,P.z)){
    P.vy=Math.max(-.82,Math.min(2.3,P.vy));P.fallPeak=null;
   }
   const impact=P.vy,wasWet=isWater(get(P.x|0,Math.floor(P.y+.12),P.z|0));P.ground=false;qcStandingBoat=null;move('y',P.vy*dt/4);
   const boatGround=qcStandingBoat!==null;
   if(boatGround){qcSwimming=qcResumeSwim=false;}
   if(!worldFrozen&&P.ground&&!boatGround&&landingTrack&&!qc15Guest()&&!water&&!lava&&!web&&!climbing&&impact<0&&(P.fallPeak??P.y)-P.y>=QC_FARM_TRAMPLE_FALL){
    const top=qcTrampleFarmland(P.x,P.y,P.z,gameMode==='survival');
    if(top!==null)P.y=Math.max(P.y,top);
   }
   if(P.ground&&!boatGround&&!P.fly&&!crouch&&impact<-2.0&&qcPlayerOnBlock(QC_SLIME_BLOCK)){
    P.vy=Math.min(12,-impact*.83);P.ground=false;P.fallPeak=null;sfx('jump');
   }
   const wetFeet=isWater(get(P.x|0,Math.floor(P.y+.12),P.z|0));
   if(wetFeet)P.fallPeak=null;
   qcFluidContact(P,Math.max(0,-impact));
   if(!P.fly&&impact<-3&&!wasWet&&P.ground&&!wetFeet&&!lava){qcSoundStep(-impact);stepT=0}
   if(P.ground){
     P.qcMeleeJump=false;
     qcIceJumpCarry=false;
     let damage=track?Math.max(0,fallDamage(P.fallPeak,P.y)-qcEffectLevel(P,'jump_boost')):0;P.fallPeak=null;
     if(track&&!boatGround&&impact<-4.5&&!wetFeet){
      const y=Math.floor(P.y-.1),cx=Math.floor(P.x),cz=Math.floor(P.z);
      for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++){
       const id=get(x,y,z),spike=QC_SPIKES.get(id);
       if(!spike||spike[1]||Math.abs(P.x-x-.5)>.41||Math.abs(P.z-z-.5)>.41)continue;
       const top=y+qcSpikeBoxes(id,x,y,z).at(-1)[4]/16;
       if(P.y>=top-.025&&P.y-top<=.16)damage=Math.max(3,damage+2);
      }
     }
    if(damage){damagePlayer(damage,true,null,'fall');if(P.hp<=0)return}
   }
 }
 if(!worldFrozen){qcTransportPlayerPush(cartPushX,cartPushY,cartPushZ);qcMobLocalBodyPush(cartPushX,cartPushY,cartPushZ);}
}

/* Raycast & 3D wireframe highlight */
const boxGeo=new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006,1.006,1.006));
const mark=new THREE.LineSegments(boxGeo,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.85}));
scene.add(mark);
let qcContainsVoxelPoint=(shapes,x,y,z)=>{
 for(let i=0;i<shapes.length;i++){const b=shapes[i];if(x>=b[0]&&x<=b[3]&&y>=b[1]&&y<=b[4]&&z>=b[2]&&z<=b[5])return true}
 return false
};
import(new URL('src/render/ray.mjs',document.baseURI).href).then(({containsVoxelPoint})=>{qcContainsVoxelPoint=containsVoxelPoint}).catch(()=>{});
function ray(includeWater=false,lightOverlay=false,campfireInteract=false,pickLava=false){
 const ox=P.x,oy=P.y+eyeOffset,oz=P.z,pitchCos=Math.cos(P.pitch);
 const dx=-Math.sin(P.yaw)*pitchCos,dy=Math.sin(P.pitch),dz=-Math.cos(P.yaw)*pitchCos;
 const fromWater=includeWater&&isWater(get(Math.floor(ox),Math.floor(oy),Math.floor(oz)));
 let lastX=Infinity,lastY=Infinity,lastZ=Infinity,prevX,prevY,prevZ,placeX,placeY,placeZ,id=0,plant=false,pass=false,shape=null;
 for(let t=0;t<6;t+=.02){
  const sx=ox+dx*t,sy=oy+dy*t,sz=oz+dz*t,x=Math.floor(sx),y=Math.floor(sy),z=Math.floor(sz);
  let overlay=false,fluid=false,cube=false;
  if(x!==lastX||y!==lastY||z!==lastZ){
   lastX=x;lastY=y;lastZ=z;id=get(x,y,z);
   overlay=lightOverlay&&inside(x,y,z)&&qcLightRows.has(idx(x,y,z));
   fluid=includeWater&&!fromWater&&qcFlowableWater(qcAquaticFluid(id));
   pass=!id||isWater(id)||(id===LAVA_FLOW&&!pickLava);
   cube=!pass&&(id===QC_STRING||campfireInteract&&qcCampfireId(id)||!SHAPED.has(id)&&!isLava(id));
   shape=qcCoralWet(id)?QC_CORAL.get(id).shape:qcIsPickle(id)?qcPickleModel(id):(!pass&&!cube?qcLadders.has(id)?qcLadderPickShape(x,y,z):qcHopperId(id)?[[1,10,1,15,16,15],...qcHopperVisual(id)]:boxes(x,y,z,id):null);
   plant=qcAquaticPlant(id);
  }
  const px=sx-x,py=sy-y,pz=sz-z;
  if(overlay||fluid||cube||shape&&qcContainsVoxelPoint(shape,px*16,py*16,pz*16)||
     plant&&Math.min(Math.abs(px-pz),Math.abs(px+pz-1))<.16){
   const result={c:[x,y,z],prev:prevX===undefined?undefined:[prevX,prevY,prevZ],dist:t,hitY:sy,dy};
   if(overlay)result.light=true;else if(fluid)result.water=true;
   // A ray may pass through the empty part of a snow/slab cell before
   // reaching its neighbor. Keep that placement cell without changing hits.
   if(placeX!==undefined&&Math.abs(placeX-x)+Math.abs(placeY-y)+Math.abs(placeZ-z)===1)
    result.placePrev=[placeX,placeY,placeZ];
   return result;
  }
  if(pass){prevX=x;prevY=y;prevZ=z}
  if(pass||qcSnowReplaceable(id)||SLAB_VARIANTS.has(id)){placeX=x;placeY=y;placeZ=z}
 }
}
// Only keep dirt and grass that can currently change. Recheck after the delay.
const qcGrassDue=new Map();
let qcGrassTime=0,qcGrassTick=0;
function qcGrassCovered(cover){
 return !!cover&&!PLANT.has(cover)&&!isSnowLayer(cover)&&!qcIsTorch(cover)&&!QC_GLASS.has(cover)&&cover!==QC_STRING;
}
function qcGrassChange(x,y,z){
 const soil=get(x,y,z);
 if(soil!==1&&soil!==2)return 0;
 const cover=get(x,y+1,z);
 if(soil===1)return qcGrassCovered(cover)?2:0;
 if(cover)return 0;
 for(const [a,b] of horizontal)for(let d=-1;d<=1;d++)
  if(get(x+a,y+d,z+b)===1&&!qcGrassCovered(get(x+a,y+d+1,z+b)))return 1;
 return 0;
}
function qcQueueGrass(x,y,z){
 if(!inside(x,y,z))return;
 const k=idx(x,y,z),next=qcGrassChange(x,y,z);
 if(!next){qcGrassDue.delete(k);return}
 if(qcGrassDue.get(k)?.next!==next)qcGrassDue.set(k,{next,at:qcGrassTime+8+Math.random()*10});
}
function qcStepGrass(dt){
 if(!dt||!qcGrassDue.size)return;
 qcGrassTime+=dt;qcGrassTick+=dt;if(qcGrassTick<.5)return;qcGrassTick=0;
 for(const [k,{next,at}] of qcGrassDue){
  if(qcGrassTime<at)continue;
  qcGrassDue.delete(k);
  const x=k%N,y=qcIndexY(k),z=Math.floor(k/N)%N;
  if(qcGrassChange(x,y,z)===next)setBlock(x,y,z,next,true);
 }
}
// Track only player-made plots and recovering soil; block IDs preserve crop stages in saves.
const qcFarmPlots=new Map();let qcFarmTick=0;
function qcFarmWet(x,y,z){
 for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++){
  if(a*a+b*b>25)continue;
  for(let d=-1;d<=1;d++)if(isWater(get(x+a,y+d,z+b)))return true;
 }
 return false;
}
function qcTrackFarm(x,y,z,id){
 const k=idx(x,y,z);
 if(!qcFarmSoil(id)){qcFarmPlots.delete(k);return}
 qcFarmPlots.set(k,{wet:id===52&&qcFarmWet(x,y,z),dry:0,grow:12+Math.random()*6});
}
function qcGrowWheat(x,y,z){
 const id=get(x,y,z),crop=qcCropInfo(id);
 if(!crop||get(x,y-1,z)!==52)return false;
 if(crop.stage<3){setBlock(x,y,z,id+1,true);return true}
 const fruit=crop.family[3],p=fruit&&qcFarmFruitSpot(x,y,z,fruit);
 if(!p)return false;
 setBlock(...p,fruit,true);return true;
}
function qcDropCrop(x,y,z,id,fortune=0,dropItems=gameMode==='survival'){
 const {family,stage}=qcCropInfo(id);
 if(!dropItems)return;
 const [seed,produce]=family;
 if(seed!==produce||stage<3)spawnDrop(x+.5,y+.25,z+.5,seed,0,1.2,0,.15,stage===3?2+qcFortuneExtra(fortune):1);
 if(produce&&stage===3)spawnDrop(x+.45,y+.25,z+.55,produce,0,1.4,0,.15,(seed===produce?2+Math.floor(Math.random()*3):1)+qcFortuneExtra(fortune));
}
const QC_FARM_TRAMPLE_FALL=.36;
function qcTrampleFarmland(x,feet,z,dropItems=gameMode==='survival'){
 const y=Math.floor(feet-.035),top=y+1;
 // Farmland is 15/16 tall: a jump landing on a full block beside it must not
 // count as a landing on the plot. Check the actual footprint, not just its center.
 if(Math.abs(feet-(y+15/16))>.036)return null;
 let plot=null,nearest=Infinity;
 for(let a=Math.floor(x-.299);a<=Math.floor(x+.299);a++)
 for(let b=Math.floor(z-.299);b<=Math.floor(z+.299);b++){
  if(get(a,y,b)!==52)continue;
  const distance=(x-a-.5)**2+(z-b-.5)**2;if(distance>=nearest)continue;
  nearest=distance;plot=[a,b];
 }
 if(!plot)return null;
 const [col,row]=plot,crop=get(col,top,row);
 // Guest drops are based on the guest's validated mode, not the host's.
 if(qcCrop(crop)){setBlock(col,top,row,0,true);qcDropCrop(col,top,row,crop,0,dropItems);}
 setBlock(col,y,row,2);
 if(playing&&!qc15Remote())qc15QueueConfirmedMesh(col,y,row);
 return top;
}
function qcStepFarm(dt){
 if(!dt||!qcFarmPlots.size)return;
 qcFarmTick+=dt;if(qcFarmTick<1)return;
 const elapsed=qcFarmTick;qcFarmTick=0;
 for(const [k,plot] of qcFarmPlots){
  const x=k%N,y=qcIndexY(k),z=Math.floor(k/N)%N,id=get(x,y,z),above=get(x,y+1,z);
  if(!qcFarmSoil(id)){qcFarmPlots.delete(k);continue}
  if(id===QC_FARM_RECOVERY){
   if(!above&&(plot.dry+=elapsed)>=14)setBlock(x,y,z,1,true);
   continue;
  }
  const wet=qcFarmWet(x,y,z);
  if(wet!==plot.wet){plot.wet=wet;markLavaMesh(x,z)}
  if(wet){
   plot.dry=0;
   if(qcCrop(above)&&(qcCropInfo(above).stage<3||qcCropInfo(above).family[3])&&(plot.grow-=elapsed)<=0){
    qcGrowWheat(x,y+1,z);plot.grow=12+Math.random()*6;
   }
  }else if((plot.dry+=elapsed)>=25)setBlock(x,y,z,QC_FARM_RECOVERY,true);
 }
}
function qcFarmUse(id){
 const hoe=qcToolType(id,'hoe');
 const crop=qcCropByPlant.get(id);
 if(!hoe&&!crop&&id!==82)return false;
 const h=ray();if(!h)return false;
 let [x,y,z]=h.c,target=get(x,y,z);
 if(hoe&&(target===43||isSnowLayer(target))){y--;target=get(x,y,z)}
 const above=get(x,y+1,z);
 if(hoe&&[1,2,106,229,235,QC_FARM_RECOVERY].includes(target)){
  if(!inside(x,y+1,z)||above&&above!==43&&!isSnowLayer(above))return true;
  if(above)setBlock(x,y+1,z,0);
  setBlock(x,y,z,52);qcWearItem(id);sfx('plc');haptic();return true;
 }
 if(crop){
  if(target===52){
   if(inside(x,y+1,z)&&!above){setBlock(x,y+1,z,crop[2]);qcMobConsume(id);sfx('plc');haptic();}
   return true;
  }
  return !FOOD_VAL[id];
 }
 if(id===82&&(qcCrop(target)||target===52&&qcCrop(above))){
  const cy=target===52?y+1:y;
  if(qcGrowWheat(x,cy,z)){qcMobConsume(id);spawnParticles(x,cy,z,'#9f9',10);sfx('plc')}
  return true;
 }
 return false;
}
function setBlock(x,y,z,id,noWater,axis=0,recoverSpike=false){
 if(!inside(x,y,z)||!(id===0||Object.hasOwn(T,id)))return;
 if(qcAquaticPlant(id)&&get(x,y-1,z)===QC_MAGMA_BLOCK)return;
 if(qcIsPickle(get(x,y,z))&&id===9&&!qcPickleWet(get(x,y,z)))id=get(x,y,z)+4;
 if(qcConcreteByPowder.has(id)&&(isWater(get(x,y,z))||qcConcreteWet(x,y,z)))id=qcConcreteByPowder.get(id);
 if(get(x,y,z)===id)return;
 const k=idx(x,y,z),was=get(x,y,z),covered=qcWaterUnderBlocks.get(k);
 if(!axis&&DOOR.has(was)&&DOOR.has(id)&&canonical(was)===canonical(id))axis=qcBlockAxes.get(k)||0;
 if(typeof qcTransportChange==="function")qcTransportChange(x,y,z,was,id);if(qcFlowableWater(id)&&qcWaterWashTarget(was))spawnDrop(x+.5,y+.15,z+.5,qcRSCanonical(was));qcBlockAxes.delete(k);qcBedColors.delete(k);qc15BedDirs.delete(k);qc15DoubleSlabs.delete(k);if(was!==id)qc15BlockRemoved(k,was,x,y,z);if(was===QC_LILY_PAD)qc14LilyDirs.delete(k);if(was===QC_CAULDRON){if(qcCauldronState.get(k)?.id===QC_LAVA_FLASK){qcChangeLavaLight(x,y,z,-1);markFurnaceArea(x,z)}qcCauldronState.delete(k);qcDripCauldrons.delete(k);qcDripProgress.delete(k);qcRainCauldronProgress.delete(k)}if(id===QC_CAULDRON)qcDripCauldrons.add(k);
 if(id===0&&covered){
  qcWaterUnderBlocks.delete(k);
  const sameSource=(a,b,c)=>get(a,b,c)===covered&&!wl.get(idx(a,b,c));
  if(!qcSiftWaterProtected(x,y,z)&&(sameSource(x,y+1,z)||horizontal.some(([a,b])=>sameSource(x+a,y,z+b)))){id=covered;noWater=false}
 }else if(qcFlowableWater(qcAquaticFluid(was))&&!wl.get(k)&&id!==36&&qcSolid(id)&&!isLava(id))qcWaterUnderBlocks.set(k,qcAquaticFluid(was));
 else if(!qcSolid(id)||id===36||isLava(id))qcWaterUnderBlocks.delete(k);
 if(qcTurtleEggCount(id)){if(qcTurtleEggs.size<256||qcTurtleEggs.has(k))qcTurtleEggs.set(k,qcTurtleEggs.get(k)??(65+Math.random()*30));}
 else if(qcTurtleEggCount(was))qcTurtleEggs.delete(k);
 if(was===QC_WART)qcWartTimers.delete(k);if(id===QC_WART)qcWartTimers.set(k,12+Math.random()*24);
 if(was===QC_BREWER){const s=qcBrewStore()[qcBrewKey([x,y,z])];if(s){if(s.bottle)spawnDrop(x+.5,y+.5,z+.5,s.bottle);if(s.ingredient)spawnDrop(x+.5,y+.5,z+.5,s.ingredient);delete qcBrewStore()[qcBrewKey([x,y,z])];}}
 qcChestBroken(x,y,z,was);if(id===450||id===479||id===QC_BARREL||id===QC_TRAPPED_CHEST||qcRSContainer(id))qcChestPrepareNew(x,y,z);qcCopperTouch(k,id);
 if(was===452||id===452)qcSpawnerBlocks.delete(k);
 if(was===567||id===567)qcChangedHive(k,[x,y,z],was,id);
 if(QC_LANTERNS.has(was)||QC_LANTERNS.has(id)){
  qcTrackLantern(k,QC_LANTERNS.has(id));
  markFurnaceArea(x,z);
 }
 if(was===220)qcNotePitches.delete(k);
 if(was===221)qcEjectRecord(k,[x,y,z]);
 if(furnaceGlow.delete(k))markFurnaceArea(x,z);
 if(was===103)vines.delete(k);if(id===103)vines.add(k);
 if(isLava(was)!==isLava(id))qcChangeLavaLight(x,y,z,isLava(id)?1:-1);
 if(isLava(was)||isLava(id))markLavaMesh(x,z);
 if(was===LAVA_SOURCE)lavaSources.delete(k);
 if(id===LAVA_SOURCE)lavaSources.add(k);
 if(isLava(was)||isLava(id)||lavaSources.size&&
  [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].some(([a,b,c])=>isLava(get(x+a,y+b,z+c))))lavaDirty=true;
 if(qcNetherLight(was)||qcNetherLight(id)){qcSetNetherLight(x,y,z,id);markFurnaceArea(x,z)}
 if(qcIsTorch(id)){torchSet.add(k);qcSoftTorchSet(k,x,y,z,true)}
 else if(qcIsTorch(was)){torchSet.delete(k);qcSoftTorchSet(k,x,y,z,false)}
 // Keep the voxel and its immediate faces current. Wider light borders are
 // coalesced separately from the edit so placement never scans distant sources.
 if(cfg.smoothLighting&&(isLeaf(was)!==isLeaf(id)||Boolean(qcOccludesSky(was))!==Boolean(qcOccludesSky(id))))qc15QueueMeshLight(x,z,QC_CANOPY_RADIUS+1);
 if(cfg.smoothLighting&&qcAmbientSolid(was)!==qcAmbientSolid(id)){
  if(torchSet.size)qc15QueueMeshLight(x,z,QC_SOFT_TORCH_MARGIN);
  else if(qcNetherLights.size||qcLavaLightBins.size||qcLanterns.size)qc15QueueMeshLight(x,z,5);
 }
 if((isLeaf(was)&&!id||
    (was===QC_PUMPKIN||qcFruitFacings.has(was))&&soft(id))&&isSnowLayer(get(x,y+1,z)))
  setBlock(x,y+1,z,0,true);
 if(was===56)qcFrostWalkIce.delete(k);
 data[k]=edits[k]=id;qcChangedBlockHeat(x,y,z,k,was,id);if(qcRSContainer(id))qcWorldChests.set(k,Array(9).fill(null));if(id!==was)qcAddonEvent('block:change',id||was);if(qcLavaMeltDelay(was)||qcLavaMeltDelay(id))qcLavaTrackThaw(x,y,z);qcFoleyInvalidate(x,y,z);if(typeof qc15Patch==='function')qc15Patch(x,y,z);if(axis&&(qcAxisBlocks.has(id)||id===QC_BARREL||DOOR.has(id)||qcAnyTorch(id)||qcLadders.has(id)||qcRSAttachable(id)||id===QC_VILLAGE_BELL||id===QC_GRINDSTONE||QC_LANTERNS.has(id)||qcTrophyHead(id)))qcBlockAxes.set(k,axis);dirty=true;qcSpecialBlockChanged(x,y,z,k,was,id);qcRSNotify(x,y,z,was,id);qcCBChanged(k,was,id);qcVillageDoorEdited(x,y,z);
 qcTrackGroundFire(k,id);qcCampfireChanged(k,x,y,z,was,id);
 qcChorusChanged(x,y,z,k,was,id);
 if(QC_SPIKES.has(was)||QC_SPIKES.has(id)){qcTrackSpikeSeed(x,y,z,id);qcTrackSpikeSeed(x,y-1,z);qcTrackSpikeSeed(x,y+1,z)}
 qcKelpChanged(x,y,z,was,id);
 const pickleAbove=get(x,y+1,z);if(qcIsPickle(pickleAbove)&&!qcPickleFloor(id))qcBreakPickles(x,y+1,z,pickleAbove);
 qcCoralChanged(x,y,z,was,id);
 if(isWater(id))for(const [dx,dy,dz] of qcConcreteWaterSides){
  const p=[x-dx,y-dy,z-dz],neighbor=get(...p);
  if(qcConcreteByPowder.has(neighbor))setBlock(...p,qcConcreteByPowder.get(neighbor),true);
 }
 qcVillageBellSupportChanged(x,y,z,was,id);
 qcTrophySupportChanged(x,y,z,was,id);
 qcGrindstoneSupportChanged(x,y,z,was,id);
 qcPanelBlockChanged(x,y,z,was,id);
 qcSignBlockChanged(x,y,z,was,id);
 qcFrameBlockChanged(x,y,z,was,id);
 if(qcFarmSoil(was)||qcFarmSoil(id))qcTrackFarm(x,y,z,id);
 const nativeAbove=get(x,y+1,z);
 if((QC_SIFT_DECORATIVE_PLANTS.has(nativeAbove)||qcRegionalPlantRows.some(row=>row[0]===nativeAbove))&&!QC_NATIVE_PLANT_SOILS.get(nativeAbove).includes(id)){
  setBlock(x,y+1,z,0,true);
  if(gameMode==='survival')spawnDrop(x+.5,y+1.15,z+.5,nativeAbove);
 }
 const cropAbove=get(x,y+1,z);
 if(qcCrop(cropAbove)&&!qcFarmGrowthSite(x,y+1,z,cropAbove)){setBlock(x,y+1,z,0,true);qcDropCrop(x,y+1,z,cropAbove)}
 if(QC_PORTAL_BLOCKS.has(id))qcPortalCells.add(k);else if(QC_PORTAL_BLOCKS.has(was))qcPortalCells.delete(k);
 if((was===197||was===231||was===232)&&!QC_PORTAL_BLOCKS.has(id))qcCollapseNetherGate(x,y,z,was);
 if(id===1||id===2||was===1||was===2)qcQueueGrass(x,y,z);
 if(y>MIN_Y)qcQueueGrass(x,y-1,z);
 if(id===1||was===1||get(x,y-1,z)===1){
  const gy=id===1||was===1?y:y-1;
  for(const [a,b] of horizontal)for(let d=-1;d<=1;d++)if(get(x+a,gy+d,z+b)===2)qcQueueGrass(x+a,gy+d,z+b);
 }
 if(!noWater||!qcFlowableWater(id))wl.delete(k);
 qc15MarkMeshCell(x,z,cfg.smoothLighting&&(qcStairs.has(was)||qcStairs.has(id))?2:1);
 if(qc15UserMeshDepth>0&&playing&&!qcWorldLoading){
  const clearsShadow=cfg.smoothLighting&&(qcOccludesSky(was)&&!qcOccludesSky(id)||isLeaf(was)&&!isLeaf(id));
  if(typeof qc15Remote!=='function'||!qc15Remote()){
   qc15MarkInteractiveMesh(x,z);
   qc15PatchInteractiveMesh(x,y,z,clearsShadow);
  }else qc15QueueConfirmedMesh(x,y,z,clearsShadow,qc15HostPoseForPvP?.p);
 }else qc15InvalidateOverlayBlock(x,y,z);
 if(qcIsTorch(id)||qcIsTorch(was))qc15QueueMeshLight(x,z,cfg.smoothLighting?QC_SOFT_TORCH_MARGIN:5);
 else if(qcAmethystCluster(id)||qcAmethystCluster(was)||qcJoinedChestId(id)||qcJoinedChestId(was))qc15QueueMeshLight(x,z,3);
 else if(id===0&&!cfg.smoothLighting)qc15QueueMeshLight(x,z,5);
 if(id===78&&[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]].some(([a,b,c])=>isLava(get(x+a,y+b,z+c))))ignite(x,y,z,2.5);
 if(id===87)for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])if(get(x+dx,y+dy,z+dz)===78)ignite(x+dx,y+dy,z+dz,2.5);
 if(!noWater){scheduleWater(x,y,z);fallQueue.push([x,y,z],[x,y+1,z])}
 else if(id===QC_DRAGON_EGG||get(x,y+1,z)===QC_DRAGON_EGG||loose(id)||loose(get(x,y+1,z)))fallQueue.push([x,y,z],[x,y+1,z]);
  qcCheckFire(x,y+1,z);
  if(qcNetherVineDir(was)||qcNetherVineDir(id)||qcNetherVineDir(get(x,y-1,z))||qcNetherVineDir(get(x,y+1,z)))qcNetherVineChange(x,y,z,k,id);
  for(const [dx,dz] of horizontal){
   const a=x+dx,c=z+dz,l=get(a,y,c);if(!qcLadders.has(l)||qcLadderSupport(a,y,c,qcTorchMount(a,y,c)))continue;
   setBlock(a,y,c,0,true);if(gameMode==='survival')spawnDrop(a+.5,y+.2,c+.5,l);
  }
  if(qcFireSupport(was)&&!qcFireSupport(id))for(const [a,b,c] of [[x,y+1,z],[x+1,y,z],[x-1,y,z],[x,y,z+1],[x,y,z-1]]){
   const torch=get(a,b,c);if(!qcAnyTorch(torch)||qcTorchSupported(a,b,c,qcTorchMount(a,b,c)))continue;
   setBlock(a,b,c,0,true);if(gameMode==='survival')spawnDrop(a+.5,b+.2,c+.5,torch);
  }
  if(was&&!soft(was)&&!SHAPED.has(was)&&(soft(id)||SHAPED.has(id)))for(let facing=0;facing<QC_ROD_NORMALS.length;facing++){
   const [dx,dy,dz]=QC_ROD_NORMALS[facing],a=x+dx,b=y+dy,c=z+dz;
   const cluster=get(a,b,c);
   // Legacy worlds can contain hand-placed unsupported floor clusters. Only detach
   // a cluster when its actual supporting face just disappeared.
   if(cluster!==QC_AMETHYST_FACINGS[facing])continue;
   setBlock(a,b,c,0,true);if(gameMode==='survival')spawnDrop(a+.5,b+.3,c+.5,349);
  }
  if(get(x,y+1,z)===QC_LILY_PAD&&!qcLilySource(x,y+1,z)){
   setBlock(x,y+1,z,0,true);
   if(gameMode==='survival')spawnDrop(x+.5,y+1.1,z+.5,QC_LILY_PAD);
  }
  for(const yy of [y-1,y+1]){
   const spike=get(x,yy,z),form=QC_SPIKES.get(spike);
   if(form&&form[1]===(yy<y)&&!qcSpikeSupport(x,yy,z,form[1])){
    setBlock(x,yy,z,0,true,0,recoverSpike);qcDropIcicle(x,yy,z,spike,recoverSpike);
   }
  }
 if(was===77&&id!==77)qcCaneBases.delete(k);
 if(id===77&&get(x,y-1,z)!==77)qcCaneBases.add(k);
 if(was===61&&id!==61)qcCactusBases.delete(k);
 if(id===61&&get(x,y-1,z)!==61)qcCactusBases.add(k);
 if(get(x,y+1,z)===62&&id!==5){
  setBlock(x,y+1,z,0,true);
  if(gameMode==='survival')spawnDrop(x+.5,y+1.15,z+.5,57);
 }
 if(get(x,y+1,z)===QC_CACTUS_FLOWER&&![1,2,55,61,106,229,235].includes(id)){
  setBlock(x,y+1,z,0,true);
  if(gameMode==='survival')spawnDrop(x+.5,y+1.15,z+.5,QC_CACTUS_FLOWER);
 }
 if(was===QC_SUNFLOWER&&id!==QC_SUNFLOWER&&get(x,y+1,z)===QC_SUNFLOWER_TOP)setBlock(x,y+1,z,0,true);
 if(was===QC_SUNFLOWER_TOP&&id!==QC_SUNFLOWER_TOP&&get(x,y-1,z)===QC_SUNFLOWER)setBlock(x,y-1,z,0,true);
 if(get(x,y+1,z)===QC_SUNFLOWER&&!qcSunflowerSoil(id)){
  setBlock(x,y+1,z,0,true);
  if(gameMode==='survival')spawnDrop(x+.5,y+1.2,z+.5,QC_SUNFLOWER);
 }
 const oldPlantTop=qcTallPlantTop(was),oldPlantBase=qcTallPlantBase(was);
 if(oldPlantTop&&id!==was&&get(x,y+1,z)===oldPlantTop)setBlock(x,y+1,z,0,true);
 if(oldPlantBase&&id!==was&&get(x,y-1,z)===oldPlantBase)setBlock(x,y-1,z,0,true);
 const grassAbove=get(x,y+1,z),aboveBase=qcTallPlantBase(grassAbove);
 if(qcReplaceableGrass(grassAbove)&&(aboveBase?id!==aboveBase:grassAbove===QC_DESERT_GRASS?id!==5:![1,2,5,55,106,229,235].includes(id))){
  if(!qc15Applying)qcPlantBreakParticles([x,y+1,z],grassAbove);
  setBlock(x,y+1,z,0,true);
 }
 if(was===102&&id!==102)qc14BambooRoots.delete(k);
 if(id===102&&bambooSoil(get(x,y-1,z)))qc14BambooRoots.add(k);
 if(bambooSoil(id)&&get(x,y+1,z)===102)qc14BambooRoots.add(idx(x,y+1,z));
 if(!qcSolid(id)&&qcCakeBlock(get(x,y+1,z)))setBlock(x,y+1,z,0,true);
 if(!bambooSupport(id)&&get(x,y+1,z)===102)dropUnsupportedBamboo(x,y+1,z);
 const carpet=get(x,y+1,z);
 if(QC_CARPETS.has(carpet)&&!qcCarpetSupport(x,y+1,z)){
  setBlock(x,y+1,z,0,true);if(gameMode==='survival')spawnDrop(x+.5,y+1,z+.5,carpet);
 }
 if(QC_LANTERNS.has(get(x,y+1,z)))qcCheckLantern(x,y+1,z);
 if(QC_LANTERNS.has(get(x,y-1,z)))qcCheckLantern(x,y-1,z);
 if(qcVillageBellSupportBlock(was)&&!qcVillageBellSupportBlock(id))for(const [dx,dz] of horizontal){
  const a=x+dx,c=z+dz;if(QC_LANTERNS.has(get(a,y,c))&&qcTorchMount(a,y,c))qcCheckLantern(a,y,c);
 }
 const below=get(x,y-1,z);
 if(qcIsBerryVine(below)&&!qcBerryVineAttached(x,y-1,z)){
  setBlock(x,y-1,z,0,true);
  if(gameMode==='survival')spawnDrop(x+.5,y-.7,z+.5,QC_BERRY_VINE);
 }
}
function dropUnsupportedBamboo(x,y,z){
 if(get(x,y,z)!==102||bambooSupport(get(x,y-1,z)))return;
 setBlock(x,y,z,0);
 if(gameMode==='survival')spawnDrop(x+.5,y,z+.5,102);
}

/* Books and wall-mounted item displays. IDs and metadata are additive to older saves. */
const QC_PLAIN_BOOK=6000,QC_PAPER=6001,QC_LEATHER=6003,QC_WRITABLE_BOOK=6004,QC_WRITTEN_BOOK=6005,QC_ITEM_FRAME=6006,QC_GLOW_FRAME=6007;
const qcIsFrameItem=id=>id===QC_ITEM_FRAME||id===QC_GLOW_FRAME;
for(const [id,...names] of [
 [QC_PLAIN_BOOK,'Book','Книга','Книга','Libro'],
 [QC_PAPER,'Paper','Бумага','Папір','Papel'],
 [94,'Feather','Перо','Перо','Pluma'],
 [QC_LEATHER,'Leather','Кожа','Шкіра','Cuero'],
 [QC_WRITABLE_BOOK,'Book and Quill','Книга с пером','Книга з пером','Libro y pluma'],
 [QC_WRITTEN_BOOK,'Written Book','Подписанная книга','Підписана книга','Libro firmado'],
 [QC_ITEM_FRAME,'Item Frame','Рамка для предметов','Рамка для предметів','Marco para objetos'],
 [QC_GLOW_FRAME,'Glow Item Frame','Светящаяся рамка','Світна рамка','Marco luminoso']
]){ITEM_EMOJI[id]='◇';qcNameItem(id,names)}
const qcBookIs=id=>+id===QC_WRITABLE_BOOK||+id===QC_WRITTEN_BOOK;
const QC_BOOK_PAGE_MAX=420,QC_BOOK_PAGES=12,QC_BOOK_TITLE=36;
function qcBookText(text,max){
 return (typeof text==='string'?text.slice(0,max*2):'').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').slice(0,max);
}
const qcCleanBookAuthor=value=>typeof value==='string'?qcProfileClean(value.slice(0,96)).replace(/[\uD800-\uDFFF]/gu,''):'';
function qcBookSigner(){
 const room=typeof qc15Room!=='undefined'?qc15Room:null;
 const accepted=room?.ready&&typeof qc15Roster!=='undefined'?qc15Roster.find(player=>player.id===room.id)?.nick:null;
 return qcCleanBookAuthor(accepted)||qcCleanBookAuthor(room?.nick)||qcCleanBookAuthor(qcProfileName());
}
const qcBookAuthorLabel=author=>qc13Text('Author: ','Автор: ','Автор: ','Autor: ')+author;
function qcBookMeta(input,id){
 const rec=input?.book;
 if(!rec||typeof rec!=='object')return null;
 const title=+id===QC_WRITTEN_BOOK?qcBookText(rec.title,QC_BOOK_TITLE).replace(/\s+/g,' ').trim():'';
 const pages=Array.isArray(rec.pages)?rec.pages.slice(0,QC_BOOK_PAGES).map(p=>qcBookText(p,QC_BOOK_PAGE_MAX)):[];
 while(pages.length&&pages[pages.length-1]==='')pages.pop();
 const author=+id===QC_WRITTEN_BOOK?qcCleanBookAuthor(rec.author):'';
 return title||pages.length?{book:{title,pages,...(author?{author}:{})}}:null;
}
let qcBookDialog=null;
function qcOpenBook(id,lectern=null){
 if(typeof qc15Remote==='function'&&qc15Remote())return false;
 if(qcBookDialog||!playing||!qcBookIs(id)||(!lectern&&!(P.inv[id]>0)))return false;
 const signed=!!lectern||id===QC_WRITTEN_BOOK,slot=activeSlot,index=qcHeldStack(id),resume=playing;
 const rec=qcBookMeta(lectern?lectern.wear:qcInvWear[id]?.[index],id)?.book;
 const pages=rec?.pages.slice()||[];if(!pages.length)pages.push('');
 let current=0;
 const L=(en,ru,uk,es)=>qc13Text(en,ru,uk,es),name=id=>tr().items[id]||String(id);
 const cover=document.createElement('div'),form=document.createElement('form');
 cover.id='qc-book-dialog';cover.setAttribute('role','dialog');cover.setAttribute('aria-modal','true');cover.setAttribute('aria-label',name(id));
 cover.style.cssText='position:fixed;inset:0;z-index:9999;display:grid;place-items:center;box-sizing:border-box;padding:10px;background:#131a26bf;touch-action:auto';
 form.style.cssText='box-sizing:border-box;display:grid;gap:9px;width:min(440px,100%);max-height:calc(100dvh - 20px);overflow:auto;padding:15px;color:#3f2d27;background:#f4e4c8;border:3px solid #583d38;border-radius:12px;box-shadow:0 14px 34px #131016aa';
 const heading=document.createElement('strong');heading.textContent=rec?.title||name(id);
 const authorLine=signed&&rec?.author?document.createElement('small'):null;
 if(authorLine){authorLine.id='qc-book-author';authorLine.textContent=qcBookAuthorLabel(rec.author)}
 const area=document.createElement('textarea');area.maxLength=QC_BOOK_PAGE_MAX;area.rows=8;area.readOnly=signed;
 area.placeholder=L('Write a page…','Напиши здесь…','Напиши тут…','Escribe una página…');
 area.setAttribute('aria-label',L('Page text','Текст страницы','Текст сторінки','Texto de la página'));
 area.style.cssText='min-width:0;width:100%;box-sizing:border-box;resize:vertical;max-height:45dvh;padding:9px;background:#fff5df;color:#3e2b26;border:1px solid #b39273;border-radius:6px;line-height:1.45;font-size:16px;user-select:text;-webkit-user-select:text;touch-action:auto';
 const row=document.createElement('div'),actions=document.createElement('div');
 for(const a of [row,actions])a.style.cssText='display:flex;gap:7px;align-items:center;justify-content:space-between;flex-wrap:wrap';
 const button=(label,on)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=on;return b};
 const pageNum=document.createElement('span');pageNum.setAttribute('aria-live','polite');
 const title=document.createElement('input');title.type='text';title.maxLength=QC_BOOK_TITLE;
 title.placeholder=L('Title for signing','Название для подписи','Назва для підпису','Título para firmar');
 title.setAttribute('aria-label',title.placeholder);
 title.style.cssText='box-sizing:border-box;width:100%;padding:7px;background:#fff5df;color:#3e2b26;border:1px solid #b39273;border-radius:6px;font-size:16px;user-select:text;-webkit-user-select:text;touch-action:auto';
 const note=document.createElement('small');note.textContent=L('Signing locks the text.','После подписи текст нельзя изменить.','Після підпису текст не можна змінити.','La firma bloquea el texto.');
 const close=()=>{cover.remove();qcBookDialog=null;resetControls();playing=resume;if(resume)lock()};
 const draft=()=>{if(!signed)pages[current]=qcBookText(area.value,QC_BOOK_PAGE_MAX)};
 const change=delta=>{draft();current+=delta;if(current===pages.length)pages.push('');paint()};
 const back=button('‹',()=>change(-1)),next=button('›',()=>change(1));
 back.setAttribute('aria-label',L('Previous page','Предыдущая страница','Попередня сторінка','Página anterior'));
 next.setAttribute('aria-label',L('Next page','Следующая страница','Наступна сторінка','Página siguiente'));
 function paint(){if(lectern?.redstonePos){if(typeof qc15Guest==='function'&&qc15Guest())qc15Action('use',{lecternPage:current,lecternPos:lectern.redstonePos});else qcRSLecternChanged(lectern.redstonePos,current);}area.value=pages[current]||'';pageNum.textContent=(current+1)+' / '+pages.length;back.disabled=current===0;next.disabled=current>=((signed?pages.length:QC_BOOK_PAGES)-1)}
 function commit(complete){
  if(hotbar[slot]!==id||!qcStackList(id)[index]){close();return}
  draft();const meta={book:{title:title.value,pages,...(complete?{author:qcBookSigner()}:{})}};
  if(complete){
   const row=qcBookMeta(meta,QC_WRITTEN_BOOK),e=qcStoredEnchantments(qcInvWear[id]?.[index]);
   if(!row?.book.title){title.focus();return}
   qcTakeInvStack(id,index,1);const writtenIndex=P.inv[QC_WRITTEN_BOOK]||0;
   giveToHotbar(QC_WRITTEN_BOOK,1,[{...row,e}]);qcSetHotStack(slot,QC_WRITTEN_BOOK,writtenIndex);renderBar();
  }else{
   const list=qcInvWear[id]||=[];while(list.length<index)list.push(null);
   const e=qcStoredEnchantments(list[index]),book=qcBookMeta(meta,id);
   list[index]=Object.keys(e).length?{...book,e}:book;while(list.length&&list[list.length-1]===null)list.pop();
   if(!list.length)delete qcInvWear[id];
  }
  dirty=true;save();close();
 }
 row.append(back,pageNum,next);
 actions.append(button(L('Close','Закрыть','Закрити','Cerrar'),close));
 if(!signed){
  actions.append(button(L('Save draft','Сохранить черновик','Зберегти чернетку','Guardar borrador'),()=>commit(false)));
  const sign=button(L('Sign','Подписать','Підписати','Firmar'),()=>commit(true));sign.className='main';actions.append(sign);
 }
 cover.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}});
 cover.addEventListener('keyup',e=>e.stopPropagation());form.onsubmit=e=>e.preventDefault();
 form.append(heading);if(authorLine)form.append(authorLine);form.append(row,area);if(!signed)form.append(title,note);form.append(actions);cover.append(form);
 resetControls();playing=false;
 qc14ReleaseMouse();
 document.body.append(cover);qcBookDialog=cover;paint();area.focus();return true;
}

const QC_FRAME_AXES=[[0,-1],[0,1],[1,-1],[1,1],[2,-1],[2,1]];
const qcFrames=new Map(),qcFrameMeshes=new Map(),qcFrameDials=new Map(),QC_FRAME_MAX=768;
const qcFrameBoard=new THREE.BoxGeometry(.76,.76,.04),qcFrameBarH=new THREE.BoxGeometry(.78,.075,.068),
 qcFrameBarV=new THREE.BoxGeometry(.075,.64,.068),qcFrameItemPlane=new THREE.PlaneGeometry(.59,.59);
// One pixel-art surface for the mounted frame, inventory and held item.
function qcPaintFrameFace(c,part='all',glow=false){
 const oak=glow?['#8d5024','#b98245','#cd9c54','#e3b96b','#f9d782']:['#724020','#97592e','#b07543','#c78c52','#deab75'];
 const hide=glow?['#956940','#b78448','#c99252','#daaa68','#e9bc7f']:['#654234','#80543e','#915f46','#a77657','#bf8d66'];
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const e=Math.min(x,y,31-x,31-y),u=Math.min(x,31-x),v=Math.min(y,31-y);
  const n=(x*13+y*19+x*y*3)%29;
  if(e===0&&u<1&&v<1)continue;
  if(e<5){
   if(part==='lining')continue;
   if(u>=2&&u<=4&&v>=2&&v<=4){
    c.fillStyle=glow?(u===2||v===2?'#ffedab':'#bfca87'):(u===4&&v===4?'#8b5a36':u===2&&v===2?'#fff0a3':u===2||v===2?'#e4ac63':'#bb8045');
   }else if(e===0)c.fillStyle='#65371f';
   else if(e===1)c.fillStyle=x<2||y<2?'#df9e63':'#9c5730';
   else if(e===4)c.fillStyle=x<5||y<5?'#875029':'#d08b4e';
   else{
    const grain=(Math.min(x,31-x)<Math.min(y,31-y)?y:x)+Math.floor((x+y)/5);
    c.fillStyle=oak[n<3?0:grain%11===0?4:n>21?3:n<8?1:2];
   }
  }else{
   if(part==='rim')continue;
   const crease=(y+Math.round(Math.sin(x*.67)*1.45)+Math.floor(x/4))%8;
   if(e===5)c.fillStyle=x<6||y<6?hide[0]:hide[3];
   else if(e===7&&(u%4===1||v%4===1))c.fillStyle=hide[4];
   else c.fillStyle=crease===1&&n<14?hide[1]:n<3?hide[0]:n>24?hide[3]:hide[2];
  }
  c.fillRect(x,y,1,1);
 }
}
function qcFrameFaceMaterial(part,glow=false){
 const art=document.createElement('canvas');art.width=art.height=32;qcPaintFrameFace(art.getContext('2d'),part,glow);
 const map=new THREE.CanvasTexture(art);map.magFilter=map.minFilter=THREE.NearestFilter;map.generateMipmaps=false;
 return new THREE.MeshBasicMaterial({map,alphaTest:.5});
}
function qcFrameIconArt(glow){
 const art=document.createElement('canvas');art.width=art.height=32;qcPaintFrameFace(art.getContext('2d'),'all',glow);return art;
}
const qcFrameThumb=qcFrameIconArt(false),qcGlowFrameThumb=qcFrameIconArt(true);
const qcFrameFaceGeo=new THREE.PlaneGeometry(.78,.78);
const qcFrameOakSide=new THREE.MeshBasicMaterial({color:0xa66a40});
const qcFrameRim=qcFrameFaceMaterial('rim'),qcFrameLining=qcFrameFaceMaterial('lining');
const qcGlowFrameRim=qcFrameFaceMaterial('rim',true),qcGlowFrameLining=qcFrameFaceMaterial('lining',true);
const qcGlowFrameOak=new THREE.MeshBasicMaterial({color:0xcd9857});
function qcFrameItemOf(row){return row?.glow?QC_GLOW_FRAME:QC_ITEM_FRAME;}
const qcFrameDarkSets=new Map();
function qcShadeFrame(g){
 if(!g||g.userData.glow)return;
 const value=qcEntityLight(g.position.x,g.position.y,g.position.z),bucket=Math.max(1,Math.min(16,Math.round(value*16)));
 if(g.userData.lightBucket===bucket)return;
 g.userData.lightBucket=bucket;
 let materials=qcFrameDarkSets.get(bucket);
 if(!materials){
  materials=[qcFrameOakSide,qcFrameLining,qcFrameRim].map(source=>{
   const m=source.clone();m.color.multiplyScalar(bucket/16);return m;
  });
  qcFrameDarkSets.set(bucket,materials);
 }
 for(const m of g.children)if(m.userData.frameSurface!==undefined)m.material=materials[m.userData.frameSurface];
 if(g.userData.itemSprite)g.userData.itemSprite.material.color.setScalar(bucket/16);
 for(const mark of g.userData.navigation?.dial.children||[])mark.material.color.setHex(mark.userData.dialColor).multiplyScalar(bucket/16);
}
const qcNavigationMarkArt=new Map();
function qcBuildNavigationDial(id){
 let marks=qcNavigationMarkArt.get(id);
 if(!marks){
  marks=id===QC_CLOCK?[[.052,0xffd767,new THREE.CircleGeometry(.018,8)],[-.052,0xd7eaff,new THREE.CircleGeometry(.014,8)]]:
   [[0,0xf96766,.064],[0,0xc6d6e1,-.064]].map(([y,color,tip])=>{
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([-.012,0,0,.012,0,0,0,tip,0],3));
    return [y,color,geo];
   });
  qcNavigationMarkArt.set(id,marks);
 }
 const dial=new THREE.Group();
 for(const [y,color,geo] of marks){
  const mark=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
  mark.position.y=y;mark.userData.dialColor=color;dial.add(mark);
 }
 return dial;
}
function qcOrientFrameDial(g,t){
 const nav=g?.userData.navigation;if(!nav)return;
 const {dial,id,right,forward}=nav;
 if(id===QC_CLOCK){dial.rotation.z=-qcClockAngle(t);return;}
 if(qcDimName!=='overworld'){dial.rotation.z=-qcUnstableCompassAngle(t);return;}
 const spawn=qcNavigationWorldSpawn(),dx=spawn[0]-g.position.x,dz=spawn[2]-g.position.z;
 // The dial is independent of the viewer and compensates for manual frame turns.
 dial.rotation.z=-Math.atan2(dx*right.x+dz*right.z,dx*forward.x+dz*forward.z)-g.userData.itemSprite.rotation.z;
}
let qcFrameLightTick=0,qcFrameNavigationNext=0;
function qcUpdateFrameLight(dt){
 const limit=(cfg.dist+12)**2,t=performance.now();
 if(qcFrameDials.size&&t>=qcFrameNavigationNext){
  qcFrameNavigationNext=t+33;
  for(const g of qcFrameDials.values()){
   const p=g.position;
   if((P.x-p.x)**2+(P.y-p.y)**2+(P.z-p.z)**2<=limit)qcOrientFrameDial(g,t);
  }
 }
 if(!qcFrameMeshes.size)return;
 qcFrameLightTick+=dt;if(qcFrameLightTick<.17)return;qcFrameLightTick=0;
 for(const g of qcFrameMeshes.values()){
  if(g.userData.glow)continue;
  const p=g.position;
  if((P.x-p.x)**2+(P.y-p.y)**2+(P.z-p.z)**2<=limit)qcShadeFrame(g);
 }
}

function qcFrameSupport(pos){
 const id=get(...pos);return id&&qcSolid(id)&&!isLava(id)&&boxes(...pos,id).length;
}
function qcFrameBounds(pos){
 const b=boxes(...pos,get(...pos));return Array.from({length:6},(_,i)=>(i<3?Math.min:Math.max)(...b.map(v=>v[i]))/16);
}
function qcFramePlane(pos,face,b=qcFrameBounds(pos)){
 const [axis,side]=QC_FRAME_AXES[face],center=pos.map((v,i)=>v+(b[i]+b[i+3])*.5);
 center[axis]=pos[axis]+b[axis+(side===1?3:0)]+side*.036;
 return center;
}
function qcFrameFace(h){
 if(!h||!qcFrameSupport(h.c))return -1;
 const d=qcEyeDirection().toArray(),o=qcEyeOrigin().toArray(),p=o.map((v,i)=>v+h.dist*d[i]-h.c[i]);
 let face=-1,min=Infinity;
 for(const b of boxes(...h.c,get(...h.c)))for(let i=0;i<QC_FRAME_AXES.length;i++){
  const [a,s]=QC_FRAME_AXES[i],q=Math.abs(p[a]-b[a+(s===1?3:0)]/16);
  if(s*d[a]<-.002&&q<min&&p.every((v,j)=>j===a||v>=b[j]/16-.03&&v<=b[j+3]/16+.03)){min=q;face=i}
 }
 return face;
}
function qcFrameRemoveMesh(key){
 const mesh=qcFrameMeshes.get(key);if(!mesh)return;
 scene.remove(mesh);mesh.userData.mapArt?.dispose();if(mesh.userData.itemSprite)mesh.userData.itemSprite.material.dispose();
 for(const mark of mesh.userData.navigation?.dial.children||[])mark.material.dispose();
 qcFrameDials.delete(key);qcFrameMeshes.delete(key);
}
function qcFrameRender(key,row){
 qcFrameRemoveMesh(key);
 const pos=qcPortalIndex(row.k),center=qcFramePlane(pos,row.face),[axis,side]=QC_FRAME_AXES[row.face];
 const g=new THREE.Group(),mesh=(geo,material,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);g.add(m);return m};
 const glowing=row.glow===true;g.userData.glow=glowing;
 const oak=glowing?qcGlowFrameOak:qcFrameOakSide;
 mesh(qcFrameBoard,oak).userData.frameSurface=0;
 for(const v of [-.35,.35]){
  mesh(qcFrameBarH,oak,0,v,.013).userData.frameSurface=0;mesh(qcFrameBarV,oak,v,0,.013).userData.frameSurface=0;
 }
 mesh(qcFrameFaceGeo,glowing?qcGlowFrameLining:qcFrameLining,0,0,.024).userData.frameSurface=1;
 mesh(qcFrameFaceGeo,glowing?qcGlowFrameRim:qcFrameRim,0,0,.051).userData.frameSurface=2;
 if(row.item){
  if(row.item===QC16_MAP)g.userData.mapArt=qc16MapTexture(row.wear?.[0]);
  const map=g.userData.mapArt||qcItemDropTexture(row.item);
  const surface=new THREE.MeshBasicMaterial({map,alphaTest:.16,side:THREE.DoubleSide});
  if(qcIsGlintItem(row.item,row.wear?.[0]))qcInstallGearGlint(surface,qcGearAlwaysGlow,qcGearUnitLight);
  g.userData.itemSprite=mesh(qcFrameItemPlane,surface,0,0,.056);
  g.userData.itemSprite.rotation.z=-(row.turn||0)*Math.PI/4;
 }
 const normal=new THREE.Vector3();normal.setComponent(axis,side);
 g.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);g.position.set(...center);
 if(row.item===QC_CLOCK||row.item===QC_COMPASS){
  const dial=qcBuildNavigationDial(row.item);dial.scale.setScalar(.59/.31);dial.position.z=.006;
  g.userData.itemSprite.add(dial);
  const right=new THREE.Vector3(1,0,0).applyQuaternion(g.quaternion);
  // On walls, the top of the compass means "straight through this wall";
  // on floors and ceilings the face itself gives both horizontal axes.
  const forward=axis===1?new THREE.Vector3(0,1,0).applyQuaternion(g.quaternion):normal.negate();
  g.userData.navigation={dial,id:row.item,right,forward};
  qcFrameDials.set(key,g);qcOrientFrameDial(g,performance.now());
 }
 qcShadeFrame(g);scene.add(g);qcFrameMeshes.set(key,g);
}
function qcFrameRestore(s){
 for(const k of qcFrameMeshes.keys())qcFrameRemoveMesh(k);
 qcFrames.clear();
 for(const row of Array.isArray(s?.qcFrames)?s.qcFrames.slice(0,QC_FRAME_MAX):[]){
  if(!Array.isArray(row))continue;
  const [k,face,item,raw,glow,copied,turn]=row;
  if(!Number.isInteger(k)||k<0||k>=data.length||!Number.isInteger(face)||!QC_FRAME_AXES[face]||!qcFrameSupport(qcPortalIndex(k)))continue;
  const key=k*6+face,valid=validItem(item)?item:0;
  const dataRow={k,face,item:valid,wear:valid?qcGearClip(valid,raw,1):[],glow:glow===true,copied:!!valid&&copied===true,turn:valid&&Number.isInteger(turn)?((turn%8)+8)%8:0};
  qcFrames.set(key,dataRow);qcFrameRender(key,dataRow);
 }
}
function qcFrameDrop(key,row){
 const center=qcFramePlane(qcPortalIndex(row.k),row.face),[x,y,z]=center;
 if(row.item&&!row.copied)spawnDrop(x,y,z,row.item,0,1.4,0,.22,1,row.wear);
 if(gameMode==='survival')spawnDrop(x,y,z,qcFrameItemOf(row),0,1.3,0,.22);
 qcFrames.delete(key);qcFrameRemoveMesh(key);dirty=true;
}
function qcFrameBlockChanged(x,y,z,was,id){
 if(!qcFrames.size)return;
 const k=idx(x,y,z);
 for(let face=0;face<6;face++){
  const key=k*6+face,row=qcFrames.get(key);if(!row)continue;
  if(!qcFrameSupport([x,y,z])){
   if(row.item&&!row.copied)spawnDrop(x+.5,y+.5,z+.5,row.item,0,1.4,0,.22,1,row.wear);
   if(gameMode==='survival')spawnDrop(x+.5,y+.5,z+.5,qcFrameItemOf(row),0,1.3,0,.22);
   qcFrames.delete(key);qcFrameRemoveMesh(key);dirty=true;
  }else qcFrameRender(key,row);
 }
}
const QC_FRAME_AIM_OFFSET=.045,QC_FRAME_AIM_RADIUS=.387;
function qcFrameAt(maxDist){
 const o=qcEyeOrigin().toArray(),d=qcEyeDirection().toArray();let found=null;
 for(const [k,v] of qcFrames){
  const [a,s]=QC_FRAME_AXES[v.face];if(d[a]*s>=-.005)continue;
  const center=qcFrameMeshes.get(k)?.position.toArray();if(!center)continue;
  if(center.some((c,i)=>Math.abs(c-o[i])>6.7))continue;
  const t=(center[a]+s*QC_FRAME_AIM_OFFSET-o[a])/d[a];
  if(t<.05||t>maxDist||center.some((c,i)=>i!==a&&Math.abs(o[i]+d[i]*t-c)>QC_FRAME_AIM_RADIUS))continue;
  found=[k,v,t];maxDist=t;
 }
 return found;
}
function qcFrameTarget(){
 if(!qcFrames.size)return null;
 const h=ray();return qcFrameAt(Math.min(h?.dist??6,6));
}
function qcFrameInteract(put,id,done,mode=0){
 if(done||!qcFrames.size&&(!put||!qcIsFrameItem(id)))return false;
 const h=mode===1?null:ray(),hit=mode===2?null:mode===1?qcFrameTarget():qcFrameAt(Math.min(h?.dist??6,6));
 if(hit){
  const [key,row,dist]=hit;if(!put&&aimMob(Math.min(dist,3.5)))return false;
  if(!put){mining=false;creativeMineT=mineT=0;mineKey='';$('cross').textContent='+'}
  if(row.item){
   if(put){
    row.turn=((row.turn||0)+1)%8;
    const g=qcFrameMeshes.get(key),sprite=g?.userData.itemSprite;
    if(sprite){sprite.rotation.z=-row.turn*Math.PI/4;qcOrientFrameDial(g,performance.now())}else qcFrameRender(key,row);
   }else{
    if(!row.copied){const [x,y,z]=qcFrameMeshes.get(key).position.toArray();spawnDrop(x,y,z,row.item,0,1.3,0,.22,1,row.wear)}
    row.item=0;row.wear=[];row.copied=false;row.turn=0;qcFrameRender(key,row);
   }
  }else if(!put)qcFrameDrop(key,row);
  else if(validItem(id)&&P.inv[id]>0){
   const index=qcHeldStack(id);
   row.item=id;row.turn=0;row.copied=gameMode==='creative';
   if(row.copied){
    // Preserve the selected unit's metadata, without removing or duplicating inventory.
    const wear=qcInvWear[id]?.[qcStackOffset(id,index)];
    row.wear=wear==null?[]:qcGearClip(id,[wear],1);
   }else{row.wear=qcTakeInvStack(id,index,1);renderBar()}
   qcFrameRender(key,row);
  }
  dirty=true;save();sfx(put?'plc':'hit');haptic();return true;
 }
 if(mode===1||!put||!qcIsFrameItem(id))return false;
 const face=qcFrameFace(h);if(face<0||qcFrames.size>=QC_FRAME_MAX)return true;
 const k=idx(...h.c),key=k*6+face;if(qcFrames.has(key))return true;
 const pos=qcFramePlane(h.c,face),[a,side]=QC_FRAME_AXES[face],front=pos.map((v,i)=>Math.floor(v+(i===a?side*.06:0)));
 if(front.some((v,i)=>v!==h.c[i])&&qcFrameSupport(front))return true;
 const row={k,face,item:0,wear:[],glow:id===QC_GLOW_FRAME};qcFrames.set(key,row);qcFrameRender(key,row);
 qcMobConsume(id);dirty=true;save();sfx('plc');haptic();return true;
}
function qcPaintBookItems(c,id){
 if(![QC_PLAIN_BOOK,QC_WRITABLE_BOOK,QC_WRITTEN_BOOK,QC_LEATHER,QC_PAPER,QC_ITEM_FRAME,QC_GLOW_FRAME,94].includes(id))return false;
 const p=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 if(qcIsFrameItem(id)){
  c.save();c.imageSmoothingEnabled=false;c.drawImage(id===QC_GLOW_FRAME?qcGlowFrameThumb:qcFrameThumb,3,3,26,26);c.restore();return true;
 }
 if(id===QC_LEATHER){
  p('#553526',8,8,16,16);p('#553526',5,6,6,7);p('#553526',21,5,6,8);p('#553526',5,19,6,7);p('#553526',21,20,6,7);
  p('#a7734a',10,8,12,16);p('#a7734a',8,7,5,7);p('#a7734a',20,7,5,7);p('#885734',10,19,14,5);p('#cc9864',13,12,7,3);return true;
 }
 if(id===QC_PAPER){
  p('#615b54',7,4,14,24);p('#615b54',21,8,4,20);p('#fff0cc',9,6,11,20);p('#fff0cc',20,10,3,16);p('#dbbe92',11,12,10,2);p('#dbbe92',11,17,10,2);p('#dbbe92',11,22,7,2);return true;
 }
 if(id!==94){
  p('#39262a',4,5,21,23);p(id===QC_WRITTEN_BOOK?'#633c82':'#854b44',5,6,19,18);p('#b37561',7,6,15,2);p('#6a3a38',6,8,3,15);p('#dbbc90',7,24,16,2);p('#fcdfa7',9,23,15,2);
  if(id===QC_PLAIN_BOOK)p('#d4a669',13,11,7,7);
  if(id===QC_WRITTEN_BOOK){p('#e0b574',12,11,7,8);p('#f2d38b',14,12,3,6);p('#bc83d1',22,7,2,15);p('#d09452',20,24,2,5)}
 }
 if(id===94||id===QC_WRITABLE_BOOK){
  const x=id===94?4:8,y=id===94?3:0;
  for(let s=0;s<7;s++){p('#56627c',x+2+s*2,y+23-s*3,4,4);p('#f7f5eb',x+3+s*2,y+21-s*3,3,4)}
  p('#dce6ec',x+17,y+2,6,4);p('#f7f5eb',x+19,y+1,5,4);
 }
 return true;
}

const QC_CAULDRON=6900,QC_LAVA_FLASK=6901,QC_LEATHER_ARMOR=[6902,6903,6904,6905],QC_DYED_FLASK=6910;
const qcCauldronDyes=new Map(QC_GLASS_PALETTE.filter(([,id])=>id).map(([,id,hex],i)=>[id,{hex,flask:QC_DYED_FLASK+i}]));
const qcCauldronFlaskDyes=new Map([...qcCauldronDyes].map(([id,a])=>[a.flask,id]));
const qcCauldronState=new Map();
const qcDripCauldrons=new Set(),qcDripProgress=new Map();
const QC_LAVA_DRIP_LEVEL_TIME=42,QC_LAVA_DRIP_AIR_GAP=8,QC_LAVA_DRIP_CHAIN=7;
let qcDripClock=0;
const qcLavaDripSpike=id=>{
 const f=QC_SPIKES.get(id);return !!(f?.[1]&&(f[0]===218||f[0]===213));
};
function qcLavaDripTip(x,y,z){
 if(get(x,y,z)!==QC_CAULDRON||get(x,y+1,z)!==0)return null;
 let tip=y+2;
 for(;tip<=y+1+QC_LAVA_DRIP_AIR_GAP&&tip<H-2&&get(x,tip,z)===0;tip++);
 if(tip>y+1+QC_LAVA_DRIP_AIR_GAP||!qcLavaDripSpike(get(x,tip,z)))return null;
 let roof=tip+1;
 while(roof-tip<=QC_LAVA_DRIP_CHAIN&&qcLavaDripSpike(get(x,roof,z)))roof++;
 if(roof-tip>QC_LAVA_DRIP_CHAIN||roof+1>=H)return null;
 const support=get(x,roof,z);
 return !soft(support)&&!SHAPED.has(support)&&get(x,roof+1,z)===LAVA_SOURCE?tip:null;
}
function qcLavaDripVisual(x,y,z,tip){
 if(particles.length>=85||Math.hypot(x+.5-P.x,y-P.y,z+.5-P.z)>24)return;
 const mat=new THREE.MeshBasicMaterial({color:'#ff8628'});mat.userData.remaining=1;
 const m=new THREE.Mesh(pGeo,mat);m.scale.set(.33,.52,.33);
 const bottom=tip+Math.min(...qcSpikeBoxes(get(x,tip,z),x,tip,z).map(box=>box[1]))/16;
 m.position.set(x+.5,bottom-.04,z+.5);scene.add(m);
 particles.push({m,vy:-1,life:2,qcLavaDrip:true,basin:y+.7});
}
function qcStepLavaDrips(dt){
 if(!gamerules.randomTickSpeed)return;
 if(!qcDripCauldrons.size)return;
 qcDripClock+=dt;if(qcDripClock<.5)return;
 const elapsed=qcDripClock;qcDripClock=0;
 for(const k of qcDripCauldrons){
  const x=k%N,y=qcIndexY(k),z=Math.floor(k/N)%N,old=qcCauldronState.get(k);
  if(old&&(old.id!==QC_LAVA_FLASK||old.n>=3)){qcDripProgress.delete(k);continue}
  const tip=qcLavaDripTip(x,y,z);
  if(tip===null){
   qcDripProgress.delete(k);if(get(x,y,z)!==QC_CAULDRON)qcDripCauldrons.delete(k);
   continue;
  }
  let state=qcDripProgress.get(k);
  if(!state||state.tip!==tip){state={tip,progress:0,fx:1+Math.random()*3};qcDripProgress.set(k,state)}
  state.progress+=elapsed;state.fx-=elapsed;
  if(state.fx<=0){qcLavaDripVisual(x,y,z,tip);state.fx=3+Math.random()*4}
  if(state.progress>=QC_LAVA_DRIP_LEVEL_TIME){
   state.progress=0;
   qcCauldronSet([x,y,z],{id:QC_LAVA_FLASK,n:(old?.n||0)+1,d:0});
  }
 }
}
const qcRainCauldronProgress=new Map(),QC_RAIN_CAULDRON_LEVEL_TIME=45;
let qcRainCauldronClock=0;
function qcCauldronExposedToRain(x,y,z){
 const biome=getBiome(x,z);
 if(biome==='Winter'||biome==='Desert'||biome==='Mountains'&&y>=39+qcOverworldReliefShift())return false;
 for(let roof=y+1;roof<H;roof++){
  const id=get(x,roof,z);
  if(id&&!PLANT.has(id))return false;
 }
 return true;
}
function qcStepRainCauldrons(dt){
 if(qcDimName!=='overworld'||!isRaining||!gamerules.randomTickSpeed||!qcDripCauldrons.size)return;
 qcRainCauldronClock+=dt;if(qcRainCauldronClock<1)return;
 const elapsed=qcRainCauldronClock;qcRainCauldronClock=0;
 for(const k of qcDripCauldrons){
  const old=qcCauldronState.get(k);
  if(old&&(old.id!==QC_WATER_FLASK||old.n>=3)){qcRainCauldronProgress.delete(k);continue}
  const x=k%N,y=qcIndexY(k),z=Math.floor(k/N)%N;
  if(get(x,y,z)!==QC_CAULDRON){qcRainCauldronProgress.delete(k);continue}
  if(!qcCauldronExposedToRain(x,y,z))continue;
  const progress=(qcRainCauldronProgress.get(k)||0)+elapsed;
  if(progress<QC_RAIN_CAULDRON_LEVEL_TIME){qcRainCauldronProgress.set(k,progress);continue}
  qcRainCauldronProgress.set(k,progress-QC_RAIN_CAULDRON_LEVEL_TIME);
  qcCauldronSet([x,y,z],{id:QC_WATER_FLASK,n:(old?.n||0)+1,d:old?.d||0});
 }
}
const qcCauldronBoxes=[[2,0,2,14,5,14],[0,4,0,2,15,16],[14,4,0,16,15,16],[2,4,0,14,15,2],[2,4,14,14,15,16],[1,0,1,4,4,4],[12,0,1,15,4,4],[1,0,12,4,4,15],[12,0,12,15,4,15]];
T[QC_CAULDRON]=[456,457,458];SHAPED.add(QC_CAULDRON);
qcNameItem(QC_CAULDRON,['Cauldron','Котёл','Казан','Caldero']);
qcNameItem(QC_LAVA_FLASK,['Lava Bottle','Пузырёк лавы','Пляшечка лави','Frasco de lava']);ITEM_EMOJI[QC_LAVA_FLASK]='◇';
for(const [i,id] of QC_LEATHER_ARMOR.entries()){
 QC_GEAR_ARMOR.set(id,{slot:i,points:[1,3,2,1][i],max:[55,80,75,65][i]});
 ITEM_EMOJI[id]=['⛑','🛡','👖','🥾'][i];
 qcNameItem(id,['Leather '+['Cap','Tunic','Pants','Boots'][i],['Кожаная шапка','Кожаная туника','Кожаные штаны','Кожаные ботинки'][i],['Шкіряна шапка','Шкіряна туніка','Шкіряні штани','Шкіряні чоботи'][i],['Gorro','Túnica','Pantalones','Botas'][i]+' de cuero']);
}
qcNewArmor.push([QC_LEATHER_ARMOR,6003,'Leather','Кожаный','Шкіряний','cuero',['#503329','#936044','#b88057','#dbad7a']]);
for(const [,dye,,en,ru,uk,es] of QC_GLASS_PALETTE){
 const item=qcCauldronDyes.get(dye)?.flask;if(!item)continue;
 ITEM_EMOJI[item]='◇';
 qcNameItem(item,[en+' Water Bottle','Пузырёк окрашенной воды ('+ru.toLowerCase()+')','Пляшечка фарбованої води ('+uk.toLowerCase()+')','Frasco de agua teñida ('+es.toLowerCase()+')']);
}
for(const tile of [456,457,458]){
 COL[tile]='#4d535a';
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const n=(x*13+y*7+x*y*3)%19,side=tile===457;
  const palette=['#2f353d','#414850','#505861','#606872','#7f8992'];
  cx.fillStyle=palette[side?(y<2?4:y<5?3:y>12?1:n<4?1:n>14?3:2):x<2||y<2?4:x>13||y>13?1:n<4?1:n>14?3:2];cx.fillRect(tile*16+x,y,1,1);
 }
}
tex.needsUpdate=true;
const qcCauldronBottles=new Set([QC_WITHER_POTION,QC_WEAKNESS_POTION,QC_LEAP_POTION,QC_WATER_FLASK,QC_PEARL_FLASK,QC_LAVA_FLASK,QC_DRAGON_FLASK,QC_AWKWARD,QC_HEAL_POTION,QC_SWIFT_POTION,QC_FIRE_POTION,QC_NIGHT_POTION,QC_POWER_POTION,QC_POISON_POTION,QC_FREEZE_POTION,QC_REGEN_POTION,QC_ABSORB_POTION,QC_RESIST_POTION]);
const qcCauldronBuckets=new Map([[QC_WATER_BUCKET,QC_WATER_FLASK],[QC_PEARL_BUCKET,QC_PEARL_FLASK],[QC_LAVA_BUCKET,QC_LAVA_FLASK]]);
const qcCauldronBucketByFlask=new Map([...qcCauldronBuckets].map(([a,b])=>[b,a]));
const qcArmorDye=(id,row)=>QC_LEATHER_ARMOR.includes(+id)&&qcCauldronDyes.has(row?.d)?row.d:0;
function qcDyedWear(id,row,n=qcWearValue(id,row),e=qcEnchantments(row),d=qcArmorDye(id,row)){
 const banner=typeof qcShieldBanner==='function'?qcShieldBanner(id,row):0;
 return banner?{r:n,e,banner}:d?{r:n,e,d}:Object.keys(e).length?{r:n,e}:n;
}
function qcRestoreCauldrons(s){
 qcCauldronState.clear();qcDripCauldrons.clear();qcDripProgress.clear();qcDripClock=0;qcRainCauldronProgress.clear();qcRainCauldronClock=0;
 for(const row of Array.isArray(s?.cauldrons)?s.cauldrons.slice(0,data.length):[]){
  if(!Array.isArray(row))continue;
  const [k,n,id,d]=row;
  if(!Number.isInteger(k)||k<0||k>=data.length||data[k]!==QC_CAULDRON||!Number.isInteger(n)||n<1||n>3||!qcCauldronBottles.has(id))continue;
  qcCauldronState.set(k,{n,id,d:id===QC_WATER_FLASK&&qcCauldronDyes.has(d)?d:0});
 }
}
function qcSaveCauldrons(){return [...qcCauldronState].map(([k,{n,id,d}])=>[k,n,id,d])}
function qcCauldronSet(p,info,remote=false){
 const k=idx(...p),oldLava=qcCauldronState.get(k)?.id===QC_LAVA_FLASK,newLava=info?.n>0&&info.id===QC_LAVA_FLASK;
 if(oldLava!==newLava)qcChangeLavaLight(...p,newLava?1:-1);
 if(info?.n>0)qcCauldronState.set(k,info);else qcCauldronState.delete(k);
 markFurnaceArea(p[0],p[2]);if(!remote){qc15Patch(...p);dirty=true;save();}
}
function qcCauldronSwap(from,to){
 if(gameMode==='survival')qcExchangeBottle(from,to);
 else{
  if(!(P.inv[to]>0)&&!qcCreativeAcquire(to,1))return false;
  qcSetHotStack(activeSlot,to,0);dirty=true;renderBar();showItemName(to);sfx('plc');haptic();
 }
 return true;
}
function qcCauldronUse(id){
 const p=ray()?.c;if(!p||get(...p)!==QC_CAULDRON)return false;
 if(sneakDown()&&placeable(id))return false;
 const old=qcCauldronState.get(idx(...p)),n=old?.n||0,kind=old?.id,d=old?.d||0;
 const bucket=qcCauldronBuckets.get(id),flaskDye=qcCauldronFlaskDyes.get(id);
 const incoming=bucket||(flaskDye?QC_WATER_FLASK:qcCauldronBottles.has(id)?id:0);
 if(incoming){
  if(n&&(kind!==incoming||flaskDye&&d&&d!==flaskDye)||n>=3)return true;
  if(bucket&&gameMode==='creative'){sfx('plc');haptic()}
  else if(!qcCauldronSwap(id,bucket?QC_BUCKET:QC_BOTTLE))return true;
  qcCauldronSet(p,{n:bucket?3:n+1,id:incoming,d:d||flaskDye||0});return true;
 }
 if(id===QC_BOTTLE&&n){
  if(!qcCauldronSwap(id,qcCauldronDyes.get(d)?.flask??kind))return true;
  qcCauldronSet(p,{...old,n:n-1});return true;
 }
 if(id===QC_BUCKET&&n===3&&qcCauldronBucketByFlask.has(kind)&&!d){
  if(!qcCauldronSwap(id,qcCauldronBucketByFlask.get(kind)))return true;qcCauldronSet(p,null);return true;
 }
 if(n&&kind===QC_WATER_FLASK&&qcCauldronDyes.has(id)){
  if(d===id)return true;
  if(gameMode==='survival')qcTakeInvStack(id,qcHeldStack(id),1);
  qcCauldronSet(p,{...old,d:id});renderBar();sfx('plc');haptic();return true;
 }
 if(n&&kind===QC_WATER_FLASK&&QC_LEATHER_ARMOR.includes(id)){
  const i=qcStackOffset(id,qcHeldStack(id)),rows=qcInvWear[id]||=[],row=rows[i];
  if(qcArmorDye(id,row)===d)return true;
  while(rows.length<i)rows.push(qcGearMax(id));rows[i]=qcDyedWear(id,row,qcWearValue(id,row),qcEnchantments(row),d);
  qcCauldronSet(p,{...old,n:n-1});renderBar();sfx('plc');haptic();return true;
 }
 if(n)showItemToast(qc13Text('Cauldron','Котёл','Казан','Caldero')+' · '+(tr().items[qcCauldronDyes.get(d)?.flask??kind]||'')+' '+n+'/3');
 return true;
}
const qcCauldronFluidTint=(id,d)=>qcCauldronDyes.get(d)?.hex??(id===QC_PEARL_FLASK?'#82c3c7':id===QC_DRAGON_FLASK?'#ac66cb':id===QC_AWKWARD?'#9180b8':id===QC_HEAL_POTION?'#dc5784':id===QC_SWIFT_POTION?'#5ddcdd':id===QC_LEAP_POTION?'#78b765':id===QC_FIRE_POTION?'#ef8f37':id===QC_NIGHT_POTION?'#6f76e0':id===QC_POWER_POTION?'#e44d68':id===QC_POISON_POTION?'#79bc4e':id===QC_WITHER_POTION?'#66536f':id===QC_FREEZE_POTION?'#a9eef9':id===QC_REGEN_POTION?'#f68dbf':id===QC_ABSORB_POTION?'#f9cf61':id===QC_RESIST_POTION?'#a7acdc':id===QC_WEAKNESS_POTION?'#9690a7':'#629ad0');
function qcCauldronIcon(c,id){
 if(id===QC_CAULDRON){
  c.fillStyle='#232930';c.fillRect(4,5,24,22);c.fillRect(6,25,4,4);c.fillRect(22,25,4,4);
  c.fillStyle='#53616b';c.fillRect(5,6,22,17);c.fillStyle='#85919b';c.fillRect(5,6,22,4);c.fillStyle='#282e36';c.fillRect(8,8,16,4);
  c.fillStyle='#66737c';c.fillRect(8,15,3,7);c.fillRect(22,15,3,7);return true;
 }
 const d=qcCauldronFlaskDyes.get(id);if(id!==QC_LAVA_FLASK&&!d)return false;
 c.fillStyle='#374957';c.fillRect(10,5,12,4);c.fillRect(12,8,8,8);c.fillRect(8,14,16,13);
 c.fillStyle=d?'#b19376':'#6f4c32';c.fillRect(12,4,8,4);c.fillStyle='#a4bcc9';c.fillRect(13,9,2,6);c.fillRect(9,16,2,9);
 c.fillStyle=d?qcCauldronDyes.get(d).hex:'#f4852d';c.fillRect(11,17,11,8);c.fillStyle='#f4eddf';c.fillRect(12,18,2,3);return true;
}
function qcCauldronDyeIcon(id,row){
 const c=qcCloneIcon(id),banner=typeof qcShieldBanner==='function'?qcShieldBanner(id,row):0,d=qcArmorDye(id,row);
 if(banner)qcShieldBannerPaint(c.getContext('2d'),banner);if(!d)return c;
 const ctx=c.getContext('2d');
 ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=.79;ctx.fillStyle=qcCauldronDyes.get(d).hex;ctx.fillRect(0,0,32,32);return c;
}

const QC_KELP=7200,QC_DRIED_KELP=7201,QC_DRIED_KELP_BLOCK=7202,QC_KELP_TILE=474,QC_DRY_KELP_TILE=475;

const QC_CORAL=new Map(),qcCoralCatalog=[],qcCoralWatch=new Map();
const QC_CORAL_DIRS=[[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,-1,0]];
const QC_CORAL_COLORS=[
 ['Pink','Розовый','Рожевий','rosa',[1,.48,.70]],
 ['Blue','Синий','Синій','azul',[.46,.73,1]],
 ['Yellow','Жёлтый','Жовтий','amarillo',[1,.89,.37]],
 ['Purple','Фиолетовый','Фіолетовий','morado',[.73,.46,1]]
];

const QC_CORAL_BLOCK_ART=[
 [[459,['#642749','#96385f','#bf4b7a','#e96598','#ff8eb5','#ffc6d8']],[460,['#3d3d3f','#555557','#707072','#878789','#a7a7a8','#c2c2c2']]],
 [[461,['#193d72','#235b92','#327fbd','#43a2df','#75cffa','#bceeff']],[462,['#373b40','#50555a','#686c72','#83878c','#a0a4a8','#bebfc2']]],
 [[463,['#76512a','#aa722e','#c48b38','#e7af46','#ffcf63','#ffeaa1']],[464,['#403c37','#58554f','#706d67','#8a867f','#a6a39c','#c3c1bb']]],
 [[465,['#432767','#63358b','#874caf','#aa67d3','#ca92ed','#e9c6fc']],[470,['#3d3a40','#565258','#706c73','#8a868c','#a8a4ab','#c3c0c5']]]
];
const QC_CORAL_PORES=[
 [[2,3,2,2],[10,3,3,2],[6,8,2,3],[14,10,2,2],[3,14,2,2],[10,14,2,1]],
 [[3,2,2,1],[10,2,2,2],[14,6,2,2],[5,7,3,2],[1,12,2,2],[9,13,3,2]],
 [[2,3,3,2],[10,3,2,2],[7,8,2,2],[14,8,2,2],[3,12,2,2],[11,14,3,2]],
 [[3,1,2,2],[10,4,3,2],[15,8,2,3],[5,8,3,2],[2,13,2,2],[10,13,2,2]]
];
function qcPaintCoralBlockAtlas(){
 for(const [species,variants] of QC_CORAL_BLOCK_ART.entries())for(const [tile,p] of variants){
  COL[tile]=p[3];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const noise=Math.imul((x+1)*137+(y+3)*397,(x+1)*(y+3)*71+123+species*227)>>>0;
   let px=0,py=0,nearest=Infinity;
   for(const [cx0,cy0,rx,ry] of QC_CORAL_PORES[species]){
    const a=((x-cx0+24)%16-8)/rx,b=((y-cy0+24)%16-8)/ry,
      d=a*a+b*b+(noise%11)*.009;
    if(d<nearest){nearest=d;px=a;py=b}
   }
   const wrinkle=((x*2+y+Math.floor(3*Math.sin(y*.7+species))*2)%11+11)%11;
   let rank=2;
   if(nearest<.28)rank=noise%7===0?1:0;
   else if(nearest<.60)rank=px+py>.35?3:1;
   else if(nearest<1.28)rank=px+py<-.18?(noise%7<3?5:4):3;
   else if(nearest<1.85)rank=px+py<-.28?3:2;
   else rank=wrinkle===2||wrinkle===3?3:noise%11<3?1:2;
   cx.fillStyle=p[rank];cx.fillRect(tile*16+x,y,1,1);
  }
 }
 tex.needsUpdate=true;
}
qcPaintCoralBlockAtlas();
const QC_CORAL_NAMES=[
 ['Coral Block','коралловый блок','кораловий блок','Bloque de coral'],
 ['Coral Fan','коралловый веер','коралове віяло','Abanico de coral'],
 ['Branch Coral','ветвистый коралл','гіллястий корал','Coral ramificado']
];
const qcCoralId=(color,form,face=0,state=0)=>form===0?9300+color*2+(state>>1):9308+(((color*2+form-1)*6+face)*4+state);
const QC_CORAL_PLANT_SHAPES=[
 // Fans: rounded pink fan, low blue shelf, cupped yellow fan, tall purple fan.
 [
  [[7,0,7,9,6,9],[5,6,7,11,8,9],[3,8,7,13,11,9],[5,11,7,11,12,9]],
  [[7,0,7,10,4,10],[4,4,7,12,6,10],[2,6,7,14,8,10]],
  [[7,0,7,9,5,9],[4,5,7,12,8,9],[3,8,7,5,11,9],[10,8,7,13,12,9]],
  [[7,0,7,9,7,9],[5,7,7,11,10,9],[4,10,7,12,13,9],[6,13,7,10,15,9]]
 ],
 // Branches: fork, offset fork, three low pillars, compact candelabra.
 [
  [[7,0,7,10,7,10],[4,6,7,12,9,10],[4,9,7,6,13,9],[10,9,8,12,12,10]],
  [[7,0,7,10,13,10],[4,4,7,7,7,10],[3,6,7,5,10,9],[10,8,8,12,11,10]],
  [[4,0,5,12,3,11],[4,3,6,6,8,8],[7,3,7,10,11,10],[10,3,9,12,7,11]],
  [[7,0,7,10,9,10],[5,4,5,7,10,8],[10,5,8,13,12,11],[7,8,7,10,14,10]]
 ]
];
const QC_CORAL_PLANT_TILES=[[324,325],[326,327]],qcCoralPlantIcons=new Map();
function qcCoralPlantShade(form,dead,x,y){
 const noise=Math.imul(x+13,y+5)*1231+form*13+x*83-y*29;
 const grain=Math.abs(noise)%19,band=(form===1?(x+y*2)%11:(y+Math.floor(x/3))%8);
 const pore=form===1?(x*7+y*5)%37<2:(x*13+y*3)%39<2;
 if(pore)return dead?120:125;
 if(grain===0||band===1)return dead?194:250;
 if(band===0)return dead?149:179;
 return (dead?175:218)+(grain%5)*5;
}
for(const [f,tiles] of QC_CORAL_PLANT_TILES.entries())for(const [dead,tile] of tiles.entries()){
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const v=qcCoralPlantShade(f+1,dead,x,y);
  cx.fillStyle='rgb('+v+','+v+','+v+')';cx.fillRect(tile*16+x,y,1,1);
 }
 COL[tile]=dead?'#89828a':'#d5a1b9';
}
tex.needsUpdate=true;
function qcCoralShape(form,face,color){
 // The same sculpted silhouette rotates onto the side or underside of the reef.
 const shape=QC_CORAL_PLANT_SHAPES[form-1][color];
 const [dx,dy,dz]=QC_CORAL_DIRS[face];
 const rotate=(x,y,z)=>dy>0?[x,y,z]:dy<0?[x,16-y,z]:dx>0?[y,x,z]:dx<0?[16-y,x,z]:dz>0?[x,z,y]:[x,z,16-y];
 return shape.map(box=>{const a=rotate(...box.slice(0,3)),b=rotate(...box.slice(3));return [0,1,2].map(k=>Math.min(a[k],b[k])).concat([0,1,2].map(k=>Math.max(a[k],b[k])))});
}
for(const [color,[en,ru,uk,es,tint]] of QC_CORAL_COLORS.entries())for(let form=0;form<=2;form++)for(let face=0;face<(form?6:1);face++)for(let state=0;state<(form?4:2);state++){
 const dead=form?!!(state&2):!!state,wet=!!form&&!!(state&1),id=qcCoralId(color,form,face,form?state:state*2);
 const base=qcCoralId(color,form,0,dead?2:0),v={color,form,face,dead,wet,tint:form?(dead?[.56,.56,.56]:tint):null,base,shape:form?qcCoralShape(form,face,color):null};
 const tile=form?QC_CORAL_PLANT_TILES[form-1][+dead]:QC_CORAL_BLOCK_ART[color][+dead][0];
 QC_CORAL.set(id,v);T[id]=[tile,tile,tile];if(form){PLANT.add(id);SHAPED.add(id)}else QC_PICK_BLOCKS.add(id);
 const [e,r,u,s]=QC_CORAL_NAMES[form];qcNameItem(id,[(dead?'Dead ':'')+en+' '+e,(dead?'Мёртвый ':'')+ru.toLowerCase()+' '+r,(dead?'Мертвий ':'')+uk.toLowerCase()+' '+u,s+' '+es+(dead?' muerto':'')]);
 if(id===base)qcCoralCatalog.push(id);
}
let qcSiftCoralsEnabled=false;
const qcSiftCoralId=(color,form,face,dead=false)=>9700+((color*2+form-1)*6+face)*2+Number(dead);
for(let color=0;color<QC_CORAL_COLORS.length;color++)for(let form=1;form<=2;form++)for(let face=0;face<6;face++)for(const dead of [false,true]){
 const id=qcSiftCoralId(color,form,face,dead),original=qcCoralId(color,form,face,dead?3:1);
 QC_CORAL.set(id,{...QC_CORAL.get(original),fluid:210});T[id]=T[original];PLANT.add(id);SHAPED.add(id);
 for(const l of Object.keys(I18N))I18N[l].items[id]=I18N[l].items[original];
}
const qcCoralWet=id=>QC_CORAL.get(id)?.wet===true;
function qcGenerateSiftCoral(){
 if(qcDimName!=='sift'||!qcSiftCoralsEnabled||qcFlatTerrain)return;
 for(let x=3;x<N-3;x+=3)for(let z=3;z<N-3;z+=3){
  if(qcDimNumber(x,8103,z)>.59)continue;
  const color=Math.floor(qcDimNumber(x,8101,z)*QC_CORAL_COLORS.length);
  for(let y=2;y<H-1;y++){
   if(qcSiftWaterProtected(x,y,z)||get(x,y,z)!==210||![209,230,250].includes(get(x,y-1,z)))continue;
   if(qcDimNumber(x,y+8105,z)<.62){
    qcBuild(x,y-1,z,qcCoralId(color,0));
    if([209,230,250].includes(get(x+1,y-1,z))&&get(x+1,y,z)===210&&qcDimNumber(x,y+8134,z)<.33)qcBuild(x+1,y-1,z,qcCoralId(color,0));
   }
   qcBuild(x,y,z,qcSiftCoralId(color,qcDimNumber(x,y+8114,z)<.52?1:2,0));
   if(get(x,y+1,z)===210&&get(x-1,y+1,z)===210&&isWater(get(x-1,y,z))&&qcDimNumber(x,y+8115,z)<.22){
    qcBuild(x,y,z,qcCoralId(color,0));qcBuild(x,y+1,z,qcCoralId(color,0));
    qcBuild(x-1,y+1,z,qcSiftCoralId(color,2,2));
   }
  }
 }
}
function qcSiftCoralBoneMeal(id){
 if(qcDimName!=='sift'||gameMode==='survival'&&!(P.inv[id]>0))return false;
 const direct=ray(),water=ray(true);
 const h=direct&&(!water||direct.dist<=water.dist+.9)?direct:water;if(!h)return false;
 const [x,y,z]=h.c,here=get(x,y,z),info=QC_CORAL.get(here);
 if(qcAquaticFluid(here)!==210&&!QC_CORAL_DIRS.some(([a,b,c])=>get(x+a,y+b,z+c)===210))return false;
 const sites=[];
 for(let a=-2;a<=2;a++)for(let b=-1;b<=1;b++)for(let c=-2;c<=2;c++){
  if(a*a+b*b+c*c>6)continue;
  const p=[x+a,y+b,z+c];if(!inside(...p)||qcSiftWaterProtected(...p)||get(...p)!==210||wl.get(idx(...p)))continue;
  const support=QC_CORAL_DIRS.flatMap(([i,j,k],face)=>{const block=get(p[0]-i,p[1]-j,p[2]-k),v=QC_CORAL.get(block);
   return [209,230,250].includes(block)||v&&!v.form?[{face,v}]:[]});
  if(support.length)sites.push({p,support});
 }
 if(!sites.length)return true;
 const count=Math.min(sites.length,3+Math.floor(Math.random()*2));
 for(let i=0;i<count;i++){
  const {p,support}=sites.splice(Math.floor(Math.random()*sites.length),1)[0],{face,v}=support[Math.floor(Math.random()*support.length)];
  setBlock(...p,face===0&&i===0?QC_SIFT_SEAGRASS:qcSiftCoralId(v?.color??info?.color??Math.floor(Math.random()*QC_CORAL_COLORS.length),Math.random()<.5?1:2,face));
 }
 qcMobConsume(id);sfx('plc');spawnParticles(x,y,z,'#81d9aa',9);haptic();return true;
}

function qcCoralSupported(x,y,z,v){
 const [a,b,c]=QC_CORAL_DIRS[v.face],support=get(x-a,y-b,z-c);
 return qcSolid(support)&&!isLava(support);
}
function qcCoralHydrated(x,y,z,v){return v.wet||QC_CORAL_DIRS.some(([a,b,c])=>isWater(get(x+a,y+b,z+c)))}
function qcCoralMonitor(x,y,z,id=get(x,y,z)){
 if(!inside(x,y,z))return;
 const k=idx(x,y,z),v=QC_CORAL.get(id);
 if(!v||v.dead||qcCoralHydrated(x,y,z,v)){qcCoralWatch.delete(k);return}
 if(!qcCoralWatch.has(k))qcCoralWatch.set(k,4.5+Math.random()*3);
}
function qcCoralChanged(x,y,z,was,id){
 const v=QC_CORAL.get(id);if(v||QC_CORAL.has(was))qcCoralMonitor(x,y,z,id);
 for(const [a,b,c] of QC_CORAL_DIRS){
  const q=[x+a,y+b,z+c],near=get(...q),m=QC_CORAL.get(near);if(!m)continue;
  if(m.form&&!qcCoralSupported(...q,m)){setBlock(...q,m.wet?(m.fluid||9):0);continue}
  qcCoralMonitor(...q,near);
 }
}
let qcCoralClock=0;
function qcCoralTick(dt){
 if(!gamerules.randomTickSpeed)return;
 if(!qcCoralWatch.size)return;
 qcCoralClock+=dt;if(qcCoralClock<.3)return;const elapsed=qcCoralClock;qcCoralClock=0;
 for(const [k,t] of qcCoralWatch){
  const x=k%N,y=qcIndexY(k),z=Math.floor(k/N)%N,v=QC_CORAL.get(get(x,y,z));
  if(!v||v.dead||qcCoralHydrated(x,y,z,v)){qcCoralWatch.delete(k);continue}
  if(t>elapsed){qcCoralWatch.set(k,t-elapsed);continue}
  qcCoralWatch.delete(k);setBlock(x,y,z,qcCoralId(v.color,v.form,v.face,2),true);
 }
}
function qcCoralReset(){
 qcCoralWatch.clear();qcCoralClock=0;
 for(const raw of Object.keys(edits)){
  const k=+raw;if(!QC_CORAL.has(data[k]))continue;
  qcCoralMonitor(k%N,qcIndexY(k),Math.floor(k/N)%N,data[k]);
  for(const [a,b,c] of QC_CORAL_DIRS)qcCoralMonitor(k%N+a,qcIndexY(k)+b,Math.floor(k/N)%N+c);
 }
}
function qcCoralReef(){
 if(typeof qcOceanRuinsEnabled==='undefined'||!qcOceanRuinsEnabled||qcDimension()!=='overworld'||worldConfig.type==='flat')return;
 const grow=(x,y,z,color)=>{
  if(get(x,y+1,z)!==9&&get(x,y+1,z)!==81)return;
  if(![3,5,64,23,466].includes(get(x,y,z))||qcGeneratedLoot.get(idx(x,y-1,z))?.kind==='oceanRuins')return;
  qcBuild(x,y,z,qcCoralId(color,0));
  if(get(x,y+1,z)===81)qcBuild(x,y+1,z,9);
  for(let face=0;face<6;face++){
   const [a,b,c]=QC_CORAL_DIRS[face];if(![9,81].includes(get(x+a,y+b,z+c)))continue;
   const roll=qcCaveRandom(x+a,3131+y*13+face,z+c);
   if(roll<.62)qcBuild(x+a,y+b,z+c,qcCoralId(color,roll<.32?1:2,face,1));
  }
 };
 for(let x=4;x<N-4;x+=3)for(let z=4;z<N-4;z+=3){
  if(getBiome(x,z)!=='Warm Ocean'||qcCaveRandom(x,3101,z)>.43)continue;
  const min=qcOceanTopY()-12;
  let y=qcOceanTopY()-2;while(y>=min&&(isWater(get(x,y,z))||!get(x,y,z)))y--;
  if(y<min||!isWater(get(x,y+1,z))||!isWater(get(x,y+2,z)))continue;
  const color=Math.floor(qcCaveRandom(x,3102,z)*QC_CORAL_COLORS.length);
  grow(x,y,z,color);
  if(qcCaveRandom(x,3103,z)<.59)grow(x+1,y,z,color);
  if(qcCaveRandom(x,3104,z)<.44&&QC_CORAL.has(get(x,y,z))&&[9,81].includes(get(x,y+1,z))&&get(x,y+2,z)===9){
   qcBuild(x,y+1,z,qcCoralId(color,0));
   if(qcCaveRandom(x,3105,z)<.34&&get(x+1,y+1,z)===9&&get(x+1,y+2,z)===9&&get(x,y+3,z)===9){
    qcBuild(x,y+2,z,qcCoralId(color,0));
    qcBuild(x+1,y+2,z,qcCoralId(color,0));
    qcBuild(x+1,y+1,z,qcCoralId(color,1,5,1));
   }else qcBuild(x,y+2,z,qcCoralId(color,2,0,1));
  }
 }
}
function qcCoralPlace(id,h,target){
 const v=QC_CORAL.get(id);if(!v?.form)return false;
 if(gameMode==='survival'&&!(P.inv[id]>0))return false;
 const p=h.prev,face=p?QC_CORAL_DIRS.findIndex((d)=>d.every((n,i)=>h.c[i]+n===p[i])):-1;
 if(face<0||!inside(...p)||!qcSolid(target))return false;
 const old=get(...p);if(old&&old!==9&&old!==210)return false;
 if(old&&wl.get(idx(...p)))return false;
 const placed=old===210?qcSiftCoralId(v.color,v.form,face,v.dead):qcCoralId(v.color,v.form,face,(v.dead?2:0)+(old===9));
 setBlock(...p,placed);
 if(get(...p)!==placed)return false;
 if(gameMode==='survival'){qcTakeInvStack(id,qcHeldStack(id),1);renderBar()}
 placeSound(placed,p);haptic();return true;
}
function qcCoralHarvest(x,y,z,id,tool){
 const v=QC_CORAL.get(id);
 if(gameMode==='survival'&&!qcCanHarvest(id,tool))return;
 const silk=!!qcEnchantLevel(tool,'silk');
 if(v.form)qcPlantBreakParticles([x,y,z],id);
 setBlock(x,y,z,v.wet?(v.fluid||9):0);
 if(gameMode==='survival'&&silk)spawnDrop(x+.5,y+.35,z+.5,v.base);
 if(gameMode==='survival'&&qcToolStats(tool))qcWearItem(tool);
 breakSound(id);haptic();
}
function qcCoralDrain(x,y,z,id){
 const v=QC_CORAL.get(id);if(!v?.wet)return false;
 setBlock(x,y,z,qcCoralId(v.color,v.form,v.face,v.dead?2:0),true);return true;
}
function qcCoralIcon(c,id){
 const v=QC_CORAL.get(id);if(!v)return false;
 c.imageSmoothingEnabled=false;
 if(!v.form){c.drawImage(atlas,T[id][1]*16,0,16,16,4,4,24,24);return true}
 const key=v.color+':'+v.form+':'+Number(v.dead);
 let cache=qcCoralPlantIcons.get(key);
 if(!cache){
  cache=document.createElement('canvas');cache.width=cache.height=16;
  const ctx=cache.getContext('2d'),boxes=QC_CORAL_PLANT_SHAPES[v.form-1][v.color];
  for(const [a,b,,d,e] of boxes)for(let y=b;y<e;y++)for(let x=a;x<d;x++){
   const n=qcCoralPlantShade(v.form,v.dead,x,15-y)+(y===e-1?14:0);
   const [r,g,h]=v.tint.map(k=>Math.min(255,Math.round(k*n)));
   ctx.fillStyle='rgb('+r+','+g+','+h+')';ctx.fillRect(x,15-y,1,1);
  }
  qcCoralPlantIcons.set(key,cache);
 }
 c.drawImage(cache,0,0,16,16,1,1,30,30);
 return true;
}
const QC_SIFT_SEAGRASS=9796;
T[QC_SIFT_SEAGRASS]=T[81];
const qcAquaticPlant=id=>id===81||id===QC_KELP||id===QC_SIFT_SEAGRASS;
const qcAquaticFluid=id=>qcPickleWet(id)?9:qcCoralWet(id)?(QC_CORAL.get(id).fluid||9):id===QC_SIFT_SEAGRASS?210:qcAquaticPlant(id)?9:id;
const QC_PICKLE=9200;
function qcPaintPickleIcon(c){
 for(const [color,x,y,w,h] of [['#2b4728',10,7,12,21],['#437337',12,5,9,22],['#608b38',12,7,3,17],['#a5bd54',12,5,9,4],['#d4df84',13,5,4,2],['#364f2d',10,24,12,4],['#668840',17,14,3,2],['#82a64d',13,18,3,2]]){c.fillStyle=color;c.fillRect(x,y,w,h)}
}
const qcIsPickle=id=>id>=QC_PICKLE&&id<QC_PICKLE+8;
const qcPickleWet=id=>id>=QC_PICKLE+4&&id<QC_PICKLE+8;
const qcPickleCount=id=>((id-QC_PICKLE)&3)+1;
const qcPickleShapes=[[4,0,6,8,6,10],[9,0,3,12,4,6],[10,0,10,14,5,14],[3,0,2,6,4,5]];
const qcPickleModels=qcPickleShapes.map((_,i)=>qcPickleShapes.slice(0,i+1));
const qcPickleModel=id=>qcPickleModels[qcPickleCount(id)-1];
const qcPickleFloor=id=>qcSolid(id)&&!SHAPED.has(id)&&id!==QC_MAGMA_BLOCK&&!isWater(id)&&!isLava(id);
for(let i=0;i<8;i++){
 const id=QC_PICKLE+i;T[id]=T[5].slice();PLANT.add(id);SHAPED.add(id);
 qcNameItem(id,['Sea Pickle','Морской огурец','Морський огірок','Pepino de mar']);
}
function qcEmitPickles(geo,quad,id,x,y,z,wetShade=null){
 const wet=qcPickleWet(id),light=getLight(x,y,z);
 for(const b of qcPickleModel(id))for(const [normal,shade,coords] of qcMeshFaces){
  const cap=normal[1]>0,tint=cap?[.78,.97,.44]:[.39,.62,.26];
  const p=coords.map(([a,c,d,u,v])=>[x+b[a?3:0]/16,y+b[c?4:1]/16,z+b[d?5:2]/16,u,v]);
  quad(geo[wet&&cap?2:0],p,T[5][1],wet&&cap?Math.max(light,.84):light*shade,false,false,false,tint,null,wet&&!cap?wetShade?.(p,.72):null);
 }
}
function qcBreakPickles(x,y,z,id){
 const wet=qcPickleWet(id);
 if(wet){setBlock(x,y,z,9);wl.set(idx(x,y,z),0)}
 else setBlock(x,y,z,0);
 if(gameMode==='survival')spawnDrop(x+.5,y+.25,z+.5,QC_PICKLE,0,1.8,0,.15,qcPickleCount(id));
 breakSound(id);haptic();
}
function qcPlacePickles(id){
 const h=ray();if(!h)return;
 const hit=get(...h.c),stacking=qcIsPickle(hit),p=stacking?h.c:h.prev;
 if(!p||!inside(...p)||!qcPickleFloor(get(p[0],p[1]-1,p[2])))return;
 const was=get(...p),n=stacking?qcPickleCount(was):0,wet=was===9||qcPickleWet(was);
 if(n>=4||!stacking&&was!==0&&was!==9||wet&&wl.get(idx(...p)))return;
 if(gameMode==='survival'&&!(P.inv[id]>0))return;
 setBlock(...p,QC_PICKLE+(wet?4:0)+n);
 if(gameMode==='survival'){qcTakeInvStack(id,qcHeldStack(id),1);renderBar()}
 placeSound(id,p);haptic();return true;
}
function qcGeneratePickles(){
 if(typeof qcWarmOceansEnabled!=='undefined'&&!qcWarmOceansEnabled)return;
 for(const [k,loot] of qcGeneratedLoot){
  if(loot.kind!=='oceanRuins')continue;
  const cx=k%N,cy=qcIndexY(k),cz=Math.floor(k/N)%N,sites=[];
  for(let dx=-5;dx<=5;dx++)for(let dz=-5;dz<=5;dz++){
   if(dx*dx+dz*dz<4||dx*dx+dz*dz>26)continue;
   const x=cx+dx,z=cz+dz,r=qcCaveRandom(x,2746,z);
   for(let y=cy+4;y>=cy-1;y--)if(inside(x,y,z)&&get(x,y,z)===9&&get(x,y+1,z)===9&&qcPickleFloor(get(x,y-1,z))){
    sites.push([r,x,y,z]);break;
   }
  }
  sites.sort((a,b)=>a[0]-b[0]);
  for(const [r,x,y,z] of sites.slice(0,2+Math.floor(qcCaveRandom(cx,2747,cz)*3))){
   const n=1+Math.floor(qcCaveRandom(x,2748,z)*4);data[idx(x,y,z)]=QC_PICKLE+3+n;
  }
 }
}
const qcKelpRoots=new Set();
let qcKelpTime=0;
T[QC_KELP]=Array(3).fill(QC_KELP_TILE);
T[QC_DRIED_KELP_BLOCK]=Array(3).fill(QC_DRY_KELP_TILE);
PLANT.add(QC_KELP);QC_AXE_BLOCKS.add(QC_DRIED_KELP_BLOCK);
ITEM_EMOJI[QC_DRIED_KELP]='◆';FOOD_VAL[QC_DRIED_KELP]=1;
qcNameItem(QC_KELP,['Kelp','Ламинария','Ламінарія','Alga kelp']);
qcNameItem(QC_DRIED_KELP,['Dried Kelp','Сушёная ламинария','Сушена ламінарія','Alga seca']);
qcNameItem(QC_DRIED_KELP_BLOCK,['Dried Kelp Block','Блок сушёной ламинарии','Блок сушеної ламінарії','Bloque de algas secas']);
COL[QC_KELP_TILE]='#34875a';COL[QC_DRY_KELP_TILE]='#4b5540';
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const w=7+Math.round(Math.sin(y*.43)*1.35),n=(x*13+y*17+x*y)%19,leaf=3+Math.abs(y%6-3);
 if(x===w||x===w+1||y%8<4&&x>=w-leaf&&x<w&&x>=w-1-(y%4)||y%8>=4&&x>w&&x<=w+1+y%4){
  cx.fillStyle=x===w?'#6cb16a':x===w+1?'#408a55':n<6?'#1c513c':'#32754a';
  cx.fillRect(QC_KELP_TILE*16+x,y,1,1);
 }
 cx.fillStyle=x===0||y===0||x===15||y===15?'#33392b':x===4||x===11?'#ae9570':(x+y+Math.floor(y/4))%4===0?'#61714d':n>12?'#46523e':'#505b41';
 cx.fillRect(QC_DRY_KELP_TILE*16+x,y,1,1);
}
tex.needsUpdate=true;
function qcKelpBed(x,y,z){
 const id=get(x,y,z);
 return !!id&&id!==QC_MAGMA_BLOCK&&qcSolid(id)&&!SHAPED.has(id)&&!qcSiftWaterProtected(x,y+1,z);
}
const qcKelpWater=(x,y,z)=>inside(x,y,z)&&get(x,y,z)===9&&!(wl.get(idx(x,y,z))>0);
function qcSeedKelp(){
 qcKelpRoots.clear();qcKelpTime=0;
 // Clear naturally generated sea grass or kelp growing on magma in existing worlds.
 // Explicit player edits are kept; reverting a natural plant exposes its source water.
 if(qcDimension()==='overworld')for(let k=0;k<data.length;k++){
  if(!qcAquaticPlant(data[k])||data[qcBlockBelowKey(k)]!==QC_MAGMA_BLOCK)continue;
  const x=k%N,z=Math.floor(k/N)%N;
  for(let y=qcIndexY(k);y<H;y++){
   const cell=idx(x,y,z);
   if(!qcAquaticPlant(data[cell])||Object.hasOwn(edits,cell))break;
   data[cell]=9;
  }
 }
 const natural=generatorVersion>=11&&qcDimension()==='overworld'&&worldConfig.type!=='flat';
 if(natural)for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++){
  if(qcCaveRandom(x,2022,z)>.045)continue;
  for(let y=17;y>2;y--){
   const k=idx(x,y,z);
   if(get(x,y,z)!==9||get(x,y+2,z)!==9||!qcKelpBed(x,y-1,z)||Object.hasOwn(edits,k)||Object.hasOwn(edits,qcBlockBelowKey(k)))continue;
   if(wl.get(k)>0)continue;
   const max=1+Math.floor(qcCaveRandom(x,2023,z)*4);
   for(let h=0;h<max&&get(x,y+h,z)===9&&get(x,y+h+1,z)===9&&!Object.hasOwn(edits,idx(x,y+h,z))&&!(wl.get(idx(x,y+h,z))>0);h++)
    data[idx(x,y+h,z)]=QC_KELP;
   break;
  }
 }
 // On world load, repair orphaned columns after saved block edits were applied.
 for(let k=0;k<data.length;k++){
  if(data[k]!==QC_KELP||data[qcBlockBelowKey(k)]===QC_KELP)continue;
  const x=k%N,y=qcIndexY(k),z=Math.floor(k/N)%N;
  if(qcKelpBed(x,y-1,z)){qcKelpRoots.add(k);continue}
  for(let yy=y;yy<H&&get(x,yy,z)===QC_KELP;yy++){
   const j=idx(x,yy,z);data[j]=9;wl.delete(j);
   if(Object.hasOwn(edits,j))edits[j]=9;
  }
 }
}
function qcGrowKelp(x,y,z){
 if(get(x,y,z)!==QC_KELP)return false;
 let lo=y,hi=y;
 while(lo>MIN_Y+1&&get(x,lo-1,z)===QC_KELP)lo--;
 while(hi<H-1&&get(x,hi+1,z)===QC_KELP)hi++;
 if(hi-lo>=8||!qcKelpWater(x,hi+1,z)||!qcKelpBed(x,lo-1,z))return false;
 setBlock(x,hi+1,z,QC_KELP);return true;
}
function qcKelpChanged(x,y,z,was,id){
 const k=idx(x,y,z),above=get(x,y+1,z);
 if(was===QC_KELP&&id!==QC_KELP)qcKelpRoots.delete(k);
 if(id===QC_KELP){
  if(get(x,y-1,z)!==QC_KELP&&qcKelpBed(x,y-1,z))qcKelpRoots.add(k);
  qcKelpRoots.delete(idx(x,y+1,z));
 }
 if(above===QC_KELP&&id!==QC_KELP&&!qcKelpBed(x,y,z))qcRemoveAquatic(x,y+1,z,true);
 if((above===81||above===QC_SIFT_SEAGRASS)&&!qcKelpBed(x,y,z)&&was!==id)qcRemoveAquatic(x,y+1,z,true);
}
function qcRemoveAquatic(x,y,z,water=true,allowSeagrass=false){
 const id=get(x,y,z);
 if(!qcAquaticPlant(id))return;
 const grass=id===81||id===QC_SIFT_SEAGRASS;
 setBlock(x,y,z,water?qcAquaticFluid(id):0);
 if(gameMode==='survival'&&(!grass||allowSeagrass))spawnDrop(x+.5,y+.3,z+.5,grass?81:id,0,1.1,0,.18);
}
function qcStepKelp(dt){
 if(!dt||!qcKelpRoots.size)return;
 qcKelpTime+=dt;if(qcKelpTime<14)return;qcKelpTime%=14;
 let grown=0;
 for(const [,x,y,z] of qcGrowthSample(qcKelpRoots,24,32,24)){
  if(get(x,y,z)!==QC_KELP||get(x,y-1,z)===QC_KELP){qcKelpRoots.delete(idx(x,y,z));continue}
  if(!qcKelpBed(x,y-1,z)){qcRemoveAquatic(x,y,z,true);continue}
  if(Math.random()<.13&&qcGrowKelp(x,y,z)&&++grown>=3)break;
 }
}
function qcScatterSeaGrass(x,y,z){
 const spots=[];
 for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
  if(!a&&!b||a*a+b*b>9)continue;
  // Include the nearest valid substrate on the adjacent uneven seabed.
  for(const d of [0,-1,1]){
   if(a*a+b*b+d*d>9)continue;
   const xx=x+a,yy=y+d,zz=z+b;
   if(qcKelpWater(xx,yy,zz)&&qcKelpBed(xx,yy-1,zz)){spots.push([xx,yy,zz]);break}
  }
 }
 setBlock(x,y,z,81);
 const extra=Math.min(spots.length,1+Math.floor(Math.random()*4));
 for(let i=0;i<extra;i++){
  const pick=Math.floor(Math.random()*spots.length);
  setBlock(...spots.splice(pick,1)[0],81);
 }
}
function qcBoneMealPickles(id){
 if(id!==82)return false;
 const h=ray();if(!h)return false;
 const [x,y,z]=h.c,base=get(x,y,z);if(!qcIsPickle(base))return false;
 const liveFloor=(a,b,c)=>{const f=QC_CORAL.get(get(a,b-1,c));return f?.form===0&&!f.dead};
 if(!qcPickleWet(base)||!liveFloor(x,y,z)||gameMode==='survival'&&!(P.inv[id]>0))return true;
 let changed=false;
 if(qcPickleCount(base)<4){setBlock(x,y,z,QC_PICKLE+7,true);changed=true}
 const spots=[];
 for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
  if(!dx&&!dz||dx*dx+dz*dz>5)continue;
  for(const dy of [0,-1,1]){
   const a=x+dx,b=y+dy,c=z+dz;if(!inside(a,b,c)||!liveFloor(a,b,c))continue;
   if(get(a,b,c)===9&&!(wl.get(idx(a,b,c))>0)){spots.push([a,b,c]);break}
  }
 }
 for(let i=0,n=Math.min(spots.length,2+Math.floor(Math.random()*3));i<n;i++){
  const p=spots.splice(Math.floor(Math.random()*spots.length),1)[0];
  setBlock(...p,QC_PICKLE+4+Math.floor(Math.random()*3),true);changed=true;
 }
 if(changed){qcMobConsume(id);spawnParticles(x,y+.22,z,'#a2d778',8);sfx('plc');haptic()}
 return true;
}
function qcUseKelp(id){
 if(id===82&&qcSiftCoralBoneMeal(id))return true;
 if(id!==82&&id!==81&&id!==QC_KELP)return false;
 const h=ray();if(!h)return false;
 const [x,y,z]=h.c,t=get(x,y,z);
 if(t===QC_MAGMA_BLOCK)return true;
 if(id===82&&t===QC_KELP){
  if(qcGrowKelp(x,y,z)){qcMobConsume(id);sfx('plc');spawnParticles(x,y+.5,z,'#80b974',8);haptic()}
  return true;
 }
 const a=y+1;
 if(!qcKelpBed(x,y,z)&&t!==QC_KELP)return false;
 if(!qcKelpWater(x,a,z))return false;
 const plant=id===QC_KELP?QC_KELP:81;
 if(plant===81&&t===QC_KELP)return true;
 if(plant===QC_KELP&&t===QC_KELP){if(!qcGrowKelp(x,y,z))return true;}
 else if(id===82)qcScatterSeaGrass(x,a,z);
 else setBlock(x,a,z,plant);
 qcMobConsume(id);sfx('plc');haptic();
 if(id===82)spawnParticles(x,a,z,'#80b974',9);
 return true;
}
function qcKelpPaint(c,id){
 if(id===QC_KELP){c.drawImage(atlas,QC_KELP_TILE*16,0,16,16,0,0,32,32);return true}
 if(id!==QC_DRIED_KELP)return false;
 const rows=['..........','....32....','..23342...','.2455432..','.25455423.','.24355432.','..235432..','...232....','..........'];
 const palette=['#323629','#47422d','#535941','#75804d','#94a36c','#b8b17b'];
 rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.'){c.fillStyle=palette[v];c.fillRect(6+x*2,6+y*2,2,2)}}));
 return true;
}

// Concrete powder shares the gravity rules for sand and gravel, but sets in water.
const qcConcreteByPowder=new Map(),qcConcreteBlocks=new Set(),qcConcreteRecipes=[];
for(const [i,[,dye,hex,en,ru,uk,es]] of QC_GLASS_PALETTE.filter(([,dye])=>dye).entries()){
 const powder=7500+i*2,solid=powder+1;
 const dryTile=480+i*2,solidTile=dryTile+1,rgb=parseInt(hex.slice(1),16);
 qcConcreteByPowder.set(powder,solid);qcConcreteBlocks.add(solid);
 T[powder]=[dryTile,dryTile,dryTile];T[solid]=[solidTile,solidTile,solidTile];
 qcConcreteRecipes.push({out:powder,n:1,req:[[QC_CLAY,1],[dye,1]]});
 qcNameItem(powder,[en+' Concrete Powder',ru+' сухой бетон',uk+' сухий бетон','Hormigón en polvo '+es.toLowerCase()]);
 qcNameItem(solid,[en+' Concrete',ru+' бетон',uk+' бетон','Hormigón '+es.toLowerCase()]);
 for(const [tile,dry] of [[dryTile,true],[solidTile,false]]){
  COL[tile]=hex;
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const r=(x*47+y*53+x*y*31+i*11)%79;
   const pinch=x===0||y===0||x===15||y===15;
   const tone=dry?(r<13?-38:r<33?-18:r>69?35:r>51?17:0):(pinch?-10:r<9?-6:r>68?5:0);
   const pixel=(n)=>Math.max(0,Math.min(255,n+tone));
   cx.fillStyle='rgb('+pixel(rgb>>16)+','+pixel(rgb>>8&255)+','+pixel(rgb&255)+')';
   cx.fillRect(tile*16+x,y,1,1);
  }
 }
}
tex.needsUpdate=true;
function qcAdvanceFallingThroughWeb(f,dt,max,offset=0,height=1){
 f.v=Math.min(max,f.v+20*dt);
 const bottom=f.y+offset,end=bottom-f.v*dt;
 for(let y=Math.floor(bottom+height-.001);y>=Math.floor(end);y--){
  if(get(f.x,y,f.z)===QC_COBWEB){f.v=Math.min(f.v,3);break}
 }
 f.y-=f.v*dt;
}
const qcLoosePasses=id=>!id||id===QC_COBWEB||id===QC_KELP||isWater(id);
function qcDropCrushedKelp(x,y,z){spawnDrop(x+.5,y+.3,z+.5,QC_KELP,0,1.1,0,.18)}
function qcLooseFragile(x,y,z,id){
 if(id===QC_CHEST&&qcGeneratedLoot.get(idx(x,y,z))?.kind==='oceanRuins')return false;
 if(!id||id===QC_COBWEB||isWater(id)||isLava(id)||QC_PORTAL_BLOCKS.has(id))return false;
 if(qcWaterWashTarget(id)||PLANT.has(id)||QC_LANTERNS.has(id)||id===QC_LILY_PAD||id===QC_STRING||qcIsFire(id)||isSnowLayer(id))return true;
 return SHAPED.has(id)&&!boxes(x,y,z,id).some(b=>b[0]<=8&&b[2]<=8&&b[3]>=8&&b[5]>=8&&b[4]===16);
}
const qcConcreteWaterSides=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]];
function qcConcreteWet(x,y,z){
 return qcConcreteWaterSides.some(([a,b,c])=>isWater(get(x+a,y+b,z+c)));
}
// Treat the static-to-moving handoff as a visual edit, not a background remesh.
function qcSetFallingVoxel(x,y,z,id){
 if(!playing||qcWorldLoading||!chunks[qc15OverlayKey(x,z)]||
    (P.x-x)**2+(P.z-z)**2>(cfg.dist+18)**2)return setBlock(x,y,z,id);
 qc15UserMeshDepth++;
 try{return setBlock(x,y,z,id)}finally{qc15UserMeshDepth--}
}
function qcLooseStartFall(x,y,z,id){
 const geom=new THREE.BoxGeometry(1,1,1),tile=T[id][1],uv=geom.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,qcAtlasTileU(tile,.015+uv.getX(i)*.97),qcAtlasTileV(tile,uv.getY(i)));
 const m=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({map:tex}));
 m.position.set(x+.5,y+.5,z+.5);scene.add(m);qcTrackFalling({id,x,y,z,v:0,m});dirty=true;
}
function qcLooseFalling(f,i,dt){
 const {x,z,id}=f,old=f.y,powder=qcConcreteByPowder.get(id);
 qcAdvanceFallingThroughWeb(f,dt,12);
 for(let by=Math.floor(old+.001);by>=Math.floor(f.y+.001);by--){
  let u=get(x,by,z);const y=by+1;
  if(by>MIN_Y&&u===QC_KELP){
   u=qcAquaticFluid(u);qcSetFallingVoxel(x,by,z,u);qcDropCrushedKelp(x,by,z);
  }
  if(powder&&by>MIN_Y&&isWater(u)){
   qcSetFallingVoxel(x,by,z,powder);disposeMesh(f.m);falling.splice(i,1);dirty=true;return;
  }
  if(by>MIN_Y&&qcLoosePasses(u))continue;
  if(qcLooseFragile(x,by,z,u)||!inside(x,y,z)||get(x,y,z)===QC_COBWEB||!qcLoosePasses(get(x,y,z)))spawnDrop(x+.5,Math.max(MIN_Y+1,y)+.09,z+.5,id);
  else qcSetFallingVoxel(x,y,z,id);
  disposeMesh(f.m);falling.splice(i,1);dirty=true;return;
 }
 f.m.position.y=f.y+.5;
}

const QC_TABLE_EGG=7700,QC_MILK_BUCKET=7701,QC_CAKE=7702,QC_CAKE_BITES=7;
const qcCakeBlock=id=>id>=QC_CAKE&&id<QC_CAKE+QC_CAKE_BITES;
qcNameItem(QC_TABLE_EGG,['Egg','Яйцо','Яйце','Huevo']);qcNameItem(QC_MILK_BUCKET,['Milk Bucket','Ведро молока','Відро молока','Cubo de leche']);
ITEM_EMOJI[QC_TABLE_EGG]='◇';ITEM_EMOJI[QC_MILK_BUCKET]='◇';
for(let n=0;n<QC_CAKE_BITES;n++){const id=QC_CAKE+n;T[id]=[432,433,434];SHAPED.add(id);qcNameItem(id,['Cake','Торт','Торт','Pastel']);}
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const dot=[[2,4],[5,11],[8,6],[11,12],[13,3],[13,8]].some(([a,b])=>Math.abs(x-a)+Math.abs(y-b)<=1),n=(x*5+y*11+x*y)%11;
 cx.fillStyle=dot?'#db505c':n<2?'#ead5c3':'#fff1dc';cx.fillRect(432*16+x,y,1,1);
 cx.fillStyle=y<5+(x%4===2?2:0)?'#f6e3d2':y===10?'#9c4b39':n<3?'#c38b65':'#dca475';cx.fillRect(433*16+x,y,1,1);
 cx.fillStyle=n<3?'#a96146':'#bf7c55';cx.fillRect(434*16+x,y,1,1);
}
Object.assign(COL,{432:'#f8decb',433:'#dca475',434:'#bf7c55'});tex.needsUpdate=true;
function qcCakeIcon(c,id){
 if(id===QC_TABLE_EGG){for(let y=4;y<28;y++)for(let x=5;x<27;x++){
  const a=(x-15.5)/(6.8+Math.min(4,(y-4)*.24)),b=(y-15.5)/11.1,v=a*a+b*b;if(v>1)continue;
  c.fillStyle=v>.81?'#9c8061':x+y<25?'#fff2d2':x>18?'#c6a583':'#e6cfab';c.fillRect(x,y,1,1);
 }return true;}
 if(id===QC_MILK_BUCKET){c.fillStyle='#515e6b';c.fillRect(5,8,23,7);c.fillRect(8,15,18,9);c.fillRect(10,24,14,3);c.fillStyle='#8f9eaa';c.fillRect(7,10,20,5);c.fillRect(9,15,15,8);c.fillRect(11,23,12,2);c.fillStyle='#fff4db';c.fillRect(8,10,17,3);c.fillRect(11,9,12,5);c.fillStyle='#c9c5ab';c.fillRect(12,12,11,2);c.fillStyle='#c8d1d5';c.fillRect(11,16,3,6);return true;}
 if(qcCakeBlock(id)){c.imageSmoothingEnabled=false;c.drawImage(atlas,432*16,0,16,16,4,6,24,12);c.drawImage(atlas,433*16,0,16,16,4,18,24,10);return true;}return false;
}
function qcStepChickenEgg(m,dt){if(m.kind!=='chicken'||m.qcBaby>0||Math.hypot(m.x-P.x,m.z-P.z)>36)return;m.qcEggDelay=(m.qcEggDelay??(45+Math.random()*70))-dt;if(m.qcEggDelay>0)return;m.qcEggDelay=50+Math.random()*60;dirty=true;spawnDrop(m.x,m.y+.15,m.z,QC_TABLE_EGG,0,1.15,0,.25);}
const qcEggShotGeometry=new THREE.SphereGeometry(.09,6,5);
function qcUseCakeAndMilk(id){
 if(id===QC_MILK_BUCKET&&P.hp>0){
  qcRemoveEffects(P);
  if(gameMode==='survival')qcExchangeBucket(id,QC_BUCKET,false);
  updateStatsUI();sfx('eat',{qcDrink:true});haptic();save();return true;
 }
 const h=ray();
 if(h&&qcCakeBlock(get(...h.c))&&!sneakDown()){
  if(gameMode==='survival'&&P.hg>=20)return true;
  const now=get(...h.c);P.hg=Math.min(20,P.hg+2);setBlock(...h.c,now+1<QC_CAKE+QC_CAKE_BITES?now+1:0);updateStatsUI();sfx('eat');haptic();return true;
 }
 if(id===QC_BUCKET){const cow=aimMob(Math.min(3.5,h?.dist??3.5));if(cow?.kind!=='cow'||cow.dead||cow.qcBaby>0)return false;qcExchangeBucket(id,QC_MILK_BUCKET);return true;}
 return id===QC_TABLE_EGG&&qcTryHeldThrow(id);
}
function qcEggImpact(o){if(Math.random()>=.125)return;const spot=qcMobSpot(o.x,o.z,1,o.y,2);if(!spot)return;if(spawnEggMob(EGG_ID.get('chicken'),...spot,{qcBaby:600}))mobs.at(-1).placedEgg=0;}

/* Hotbar, Inventory & Crafting/Smelting */
let hotbar=Array(9).fill(0),activeSlot=0,playing=false,toastTimer=0;
function showItemToast(text){const el=$('item-toast');el.textContent=text;el.classList.toggle('show',!!text);toastTimer=1.5;}
function showItemName(id){const el=$('item-toast');el.textContent=id?tr().items[id]||qc13Text('Block','Блок','Блок','Bloque')+' '+id:'';el.classList.toggle('show',!!id);toastTimer=1.5;}
/* Shared pixel art for the inventory, crafting, hands and loose items. */
const qcItemArt=new Map(),qcDropTextures=new Map(),qcDropIconGeo=new THREE.PlaneGeometry(.40,.40);
function qcMakeItemIcon(id){
 if(qcItemArt.has(id))return qcItemArt.get(id);
 const art=document.createElement('canvas');art.width=art.height=32;
 qcPackPaintIcon(art,id);qcItemArt.set(id,art);return art;
}
function qcCloneIcon(id){
 const c=document.createElement('canvas');c.width=c.height=32;
 c.getContext('2d').drawImage(qcMakeItemIcon(id),0,0);
 const tint=qcTorchVisual(id);if(tint)c.dataset.qcLampTint=tint;
 return c;
}
function qcItemDropTexture(id){
 if(!qcDropTextures.has(id)){const t=new THREE.CanvasTexture(qcMakeItemIcon(id));t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;qcDropTextures.set(id,t)}
 return qcDropTextures.get(id);
}
// Distinct silhouettes as well as color, shared by slots, held items and drops.
const qcPotionArt=new Map([
 [QC_WEAKNESS_POTION,[[4,4,2,2,4,6,8,10,10,8,6,4],'#b9b5cd','#5a526d','#9690a7',6]],
 [QC_LEAP_POTION,[[4,4,2,2,2,4,6,8,8,8,6,6],'#bee8a9','#41933f','#8be971',5]],
 [QC_XP_BOTTLE,[[4,4,2,2,4,6,8,10,10,8,6,4],'#d0f5c2','#3d7f45','#c0f467',5]],
 [QC_BOTTLE,[[4,4,2,2,4,6,8,8,8,8,6,4],'#9ebbc8',null,null,12]],
 [QC_WATER_FLASK,[[4,4,2,2,4,6,8,8,8,8,6,4],'#94c8ea','#245db9','#5ec1ff',6]],
 [QC_PEARL_FLASK,[[4,4,2,4,6,10,10,8,8,6,6,4],'#daf0ed','#458f9b','#b5f8ec',6]],
 [QC_DRAGON_FLASK,[[4,4,2,2,4,6,8,10,8,6,4,2],'#d6b1eb','#6433a0','#e996ff',5]],
 [QC_AWKWARD,[[4,4,2,2,4,6,6,8,8,10,10,8],'#bbbadb','#686596','#b0a8da',6]],
 [QC_HEAL_POTION,[[4,4,2,2,6,8,10,10,10,8,6,4],'#efb4bf','#a42653','#ff779c',5]],
 [QC_SWIFT_POTION,[[4,4,2,2,4,4,6,6,6,6,6,4],'#b4e4ef','#247c9a','#60f1ee',5]],
 [QC_FIRE_POTION,[[4,4,2,2,4,6,8,10,10,10,10,8],'#ffd4a6','#b14e27','#ffc166',6]],
 [QC_NIGHT_POTION,[[4,4,2,2,6,8,10,10,10,10,8,6],'#b4b9f0','#343d91','#95abff',6]],
 [QC_POWER_POTION,[[6,6,4,4,6,8,8,10,10,10,10,10],'#e9bdab','#942d31','#ff7956',5]],
 [QC_POISON_POTION,[[4,4,2,2,4,8,10,12,12,10,8,6],'#c1f1ab','#428329','#a4ee58',5]],
 [QC_WITHER_POTION,[[4,4,2,2,4,8,10,12,12,10,8,6],'#c3a5d5','#382b40','#66536f',5]],
 [QC_FREEZE_POTION,[[4,4,2,2,4,6,8,10,10,8,8,6],'#d7fcff','#3777b6','#9af3ff',5]],
 [QC_REGEN_POTION,[[4,4,2,2,4,6,8,10,10,10,8,6],'#f8bfd7','#af467e','#f68dbf',5]],
 [QC_ABSORB_POTION,[[4,4,2,2,6,8,10,12,10,8,6,4],'#ffedaf','#b48020','#f9cf61',5]],
 [QC_RESIST_POTION,[[4,4,2,2,4,6,8,8,8,8,6,6],'#d7daf2','#5e679c','#a7acdc',5]]
]);
function qcPaintPotion(c,id){
 const lingering=QC16_LINGERING.get(id),splash=QC_SPLASH_POTIONS.get(lingering?.splash??id);
 const base=splash?.[0]??id,art=qcPotionArt.get(QC_STRONG_POTIONS.get(base)?.[0]??base);if(!art)return false;
 const [raw,glass,liquid,light,line]=art;
 const width=lingering?[6,6,2,2,6,8,10,12,12,10,8]:splash?[4,4,2,4,8,10,12,12,10,8,6]:raw;
 if(splash&&!lingering){c.save();c.translate(16,16);c.rotate(Math.PI/7);c.translate(-16,-16)}
 const pixel=(x,y,fill)=>{c.fillStyle=fill;c.fillRect(4+x*2,4+y*2,2,2)};
 for(let y=0;y<width.length;y++)for(let i=0;i<width[y];i++){
  const x=(12-width[y])/2+i,l=i===0,r=i===width[y]-1,bottom=y===width.length-1;
  let tone;
  if(y<2)tone=l||r?'#624636':y===0?'#dbab74':'#aa774d';
  else if(l||r||bottom)tone=bottom||r?'#304657':'#466377';
  else if(y>=line&&liquid)tone=y===line||i===1||i===width[y]-3&&y===line+2?light:liquid;
  else tone=i===1||i===width[y]-2?glass:'rgba(201,222,241,.27)';
  pixel(x,y,tone);
 }
 if(splash&&!lingering)c.restore();
 if(lingering){c.fillStyle=lingering.color;c.fillRect(25,22,3,2);c.fillRect(28,19,2,2)}
 return true;
}
// Local inventory rendering: these are models, not enlarged side textures.
// Rendering into the shared icon cache honors both packed textures and explicit pack icon overrides.
function qcIsoPaint(c,id){
 const facets=[];
 const face=(p,col,shade=1,tile=null,uv=null)=>facets.push({p,col,shade,tile,uv});
 const box=(q,art=[q[6],q[6],q[6]],color=q[7],tint=null)=>{
  const [x,y,z,X,Y,Z]=q;
  const trophy=typeof qcTrophyHead==='function'&&qcTrophyHead(id);
  const start=(id===48||QC_BEDS.has(id))&&z>=16?16:0;
  const uv=(u,v,U,V)=>[[u,v],[U,v],[U,V],[u,V]];
  face([[x,Y,Z],[X,Y,Z],[X,Y,z],[x,Y,z]],color,1,art?.[0],trophy?uv(0,0,16,16):uv(x,16-(Z-start),X,16-(z-start)));
  face([[X,Y,Z],[X,Y,z],[X,y,z],[X,y,Z]],color,.72,art?.[1],trophy?uv(0,0,16,16):uv(16-(Z-start),16-Y,16-(z-start),16-y));
  face([[x,Y,Z],[X,Y,Z],[X,y,Z],[x,y,Z]],color,.83,art?.[3]??art?.[1],trophy?uv(0,0,16,16):uv(x,16-Y,X,16-y));
  for(const f of facets.slice(-3))f.tint=tint;
 };
 const shard=(x,y,z,r,h,dx,dz,pal)=>{
  const ring=(a,b,scale)=>[[x+a-r*scale,y+b,z+dx*(b/h)-r*scale],[x+a+r*scale,y+b,z+dx*(b/h)-r*scale],[x+a+r*scale,y+b,z+dx*(b/h)+r*scale],[x+a-r*scale,y+b,z+dx*(b/h)+r*scale]];
  const bot=ring(0,0,.74),mid=ring(dz*.65,h*.66,1),tip=[x+dz,y+h,z+dx];
  for(const [k,j,s] of [[1,2,.84],[2,3,1],[3,0,.63],[0,1,.73]]){
   face([bot[k],bot[j],mid[j],mid[k]],pal[1],s);
   face([mid[k],mid[j],tip],pal[k===2?2:0],s);
  }
 };
 if(id===228||id===216||id===1591||id===349||id===219||id===1592||id===213||id===218||id===1590||id===1593){
  const amethyst=id===228||id===349,sulfur=id===216||id===1591,ice=id===219||id===1592;
  const pal=amethyst?[0x9650c9,0xa774e0,0xe9c4ff]:sulfur?[0xc6911b,0xeecb45,0xfff2a5]:ice?[0x66b2d6,0x9fe0f6,0xeaffff]:[0x947256,0xaa886b,0xe8c4a0];
  if(amethyst&&id!==349||sulfur){
   box([3,0,4,13,2,13],null,pal[0]);shard(9,1,7,2.35,14,-.6,1,pal);
   shard(4,1,9,1.95,7,1.2,-1.6,pal);shard(11,1,11,2,9,1.5,1.5,pal);
  }else shard(8,1,8,id===349?2.8:3.1,14,-.8,id===349?1.8:.2,pal);
  if([219,218,1591,1593].includes(id))for(const f of facets)f.p=f.p.map(([x,y,z])=>[x,16-y,z]);
 }else if(qcHopperId(id)){
  for(const part of qcHeldParts(id))box(part,part[6]);
 }else if(id===QC_TRAPPED_CHEST){
  for(const part of qcHeldParts(id))box(part,part[6]);
 }else if(qcRSFacePreview(id)){
  box([0,0,0,16,16,16],[[0,1,0],[1,0,0],[0,-1,0],[0,0,1]].map(normal=>qcRSFace(id,normal)));
 }else if(qcRSGateParts(id)){
  for(const part of qcHeldParts(id))box(part,part[6]);
 }else if(id===304){
  // Floating End crystal: a luminous faceted core inside two offset corner frames.
  box([3,0,3,13,2,13],null,0x666079);
  const top=[8,18,8],bottom=[8,4,8],ring=[[3,11,8],[8,11,3],[13,11,8],[8,11,13]];
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   face([top,ring[i],ring[j]],i===2?0xffd8f9:0xe881ec,.93);
   face([bottom,ring[i],ring[j]],i===2?0xbd57d9:0x853cac,.96);
  }
  for(const [x,z] of [[2,2],[2,13],[13,2],[13,13]])box([x,5,z,x+1,16,z+1],null,0xcd8de4);
  for(const y of [5,15])for(const z of [2,13])box([2,y,z,14,y+1,z+1],null,0xeb9be7);
  for(const y of [5,15])for(const x of [2,13])box([x,y,2,x+1,y+1,14],null,0xbd72da);
 }else{
  const model=(typeof qcTrophyHead==='function'&&qcTrophyHead(id))||qcRSAttachable(id)||QC_BEDS.has(id)||T[id]&&(QC_LANTERNS.has(id)||qcCampfireId(id)||QC_PANEL_FORMS.has(id)||QC_PANE_IDS.has(id)||FENCE.has(id)||
   GATE.has(id)||OPEN_GATE.has(id)||DOOR.has(id)||qcWalls.has(id)||id===49||qcStairs.has(id)||SLAB_VARIANTS.has(id)||
   QC_SPIKES.has(id)||qcForgeParts.has(id)||qcIsTorch(id)||QC_CARPETS.has(id)||QC_BEDS.has(id)||id===489||
   id===48||qcJoinedChestId(id)||id===QC_DRAGON_EGG||id===QC_ENCHANT_TABLE||id===QC15_LECTERN);
  if(!model)return false;
  // Show the tread and riser from the front, independent of the saved stair facing.
  let pieces=id===49||qcStairs.has(id)?[[0,0,0,16,8,16,T[id]],[0,8,0,16,16,8,T[id]]]:qcHeldParts(id);
  if(id===QC_ENCHANT_TABLE)pieces=[[0,0,0,16,12,16,T[id]],[4,12,6,12,13,11,null,0x673849],[4,13,6,8,14,11,null,0xf1dbc1],[8,13,6,12,14,11,null,0xe6bf94]];
  if(GATE.has(id)&&!QC_BAMBOO_GATE_FORMS.has(id))pieces=[
   [0,0,6,2,16,10,T[id]],[14,0,6,16,16,10,T[id]],[2,6,7,14,9,9,T[id]],[2,12,7,14,15,9,T[id]],[7,7,7,9,14,9,T[id]]
  ];
  if(QC_CARPETS.has(id)&&!SHAPED.has(id))pieces=[[0,0,0,16,1,16,T[id]]];
  const tint=qcCopperTint(id);
  for(const q of pieces)box(q,q[6]??T[id],q[7],tint);
 }
 if(!facets.length)return false;
 const xy=([x,y,z])=>[x-.87*z,.44*(x+z)-1.02*y];
 const flat=facets.flatMap(f=>f.p.map(xy)),l=Math.min(...flat.map(p=>p[0])),r=Math.max(...flat.map(p=>p[0])),
   t=Math.min(...flat.map(p=>p[1])),b=Math.max(...flat.map(p=>p[1])),scale=27/Math.max(r-l,b-t,12);
 const at=c.createImageData(32,32),zbuf=new Float32Array(1024);zbuf.fill(-Infinity);
 const samples=new Map(),readTile=tile=>{
  if(!samples.has(tile))samples.set(tile,cx.getImageData(qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16).data);
  return samples.get(tile);
 };
 const point=(p)=>{
  const [x,y]=xy(p);return [16+(x-(l+r)/2)*scale,16+(y-(t+b)/2)*scale,p[0]*.87+p[1]*.806+p[2]];
 };
 function tri(f,i,j,k){
  const [p,q,r]=[i,j,k].map(n=>point(f.p[n])),[a,b,d]=f.uv?[i,j,k].map(n=>f.uv[n]):[[0,0],[0,0],[0,0]];
  const area=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);if(Math.abs(area)<.001)return;
  const texels=f.col==null&&Number.isInteger(f.tile)?readTile(f.tile):null;
  const color=f.col??0xffffff;
  const lo=(i)=>Math.max(0,Math.floor(Math.min(p[i],q[i],r[i]))),hi=(i)=>Math.min(31,Math.ceil(Math.max(p[i],q[i],r[i])));
  for(let y=lo(1);y<=hi(1);y++)for(let x=lo(0);x<=hi(0);x++){
   const px=x+.5-p[0],py=y+.5-p[1],v=(px*(r[1]-p[1])-py*(r[0]-p[0]))/area,w=((q[0]-p[0])*py-(q[1]-p[1])*px)/area,u=1-v-w;
   if(u<-.001||v<-.001||w<-.001)continue;
   const z=p[2]*u+q[2]*v+r[2]*w,n=x+y*32;if(z<zbuf[n])continue;
   const axis=i=>Math.min(15,Math.max(0,Math.floor(a[i]*u+b[i]*v+d[i]*w)));
   const k=texels?4*(axis(0)+axis(1)*16):0,opacity=texels?texels[k+3]:255;
   if(opacity<48)continue;zbuf[n]=z;
   const aa=4*n;
   for(let j=0;j<3;j++)at.data[aa+j]=(texels?texels[k+j]:(color>>(16-8*j))&255)*f.shade*(f.tint?.[j]??1);
   at.data[aa+3]=opacity;
  }
 }
 for(const f of facets){tri(f,0,1,2);if(f.p.length>3)tri(f,0,2,3)}
 c.putImageData(at,0,0);return true;
}
function qcIsoBucket(c,id){
 const colors=id===QC_BUCKET?['#17222c','#303b45','#48576a']:id===QC_WATER_BUCKET?['#2157a0','#398dea','#bdefff']:id===QC_LAVA_BUCKET?['#bd2d19','#f27725','#ffe27c']:id===QC_PEARL_BUCKET?['#5369a6','#8dd6ce','#f0c9fb']:null;
 if(!colors)return false;
 const rows=[
  '................','.....;;;;;;.....','...;;......;;...','..;..........;..','..;HHHHHHHHHH;..','.HHXXXXXXXXXXHH.','.HXBBAAAABBBBXH.','..HXAAAAAAQQXH..','..qHHXXXXXXHHq..','...qhhHmmmMqq...','...qhMHmMMmqq...','...qhMHmMMmqq...','....qhHmmMq.....','....qHHmMMq.....','.....qqqqq......','................'
 ],pal={';':'#5a6875',H:'#d1dce2',h:'#9eafbc',M:'#788892',m:'#5c6e7c',q:'#313b48',X:'#50616c',B:colors[0],A:colors[1],Q:colors[2]};
 rows.forEach((row,y)=>[...row].forEach((k,x)=>{if(pal[k]){c.fillStyle=pal[k];c.fillRect(2*x,2*y,2,2)}}));
 if(id===QC_PEARL_BUCKET){c.fillStyle='#faf6ff';c.fillRect(13,14,2,2);c.fillStyle='#a5edff';c.fillRect(19,12,2,2);}
 if(id===QC_LAVA_BUCKET){c.fillStyle='#ffb34c';c.fillRect(10,13,2,2);}
 return true;
}

function qcPaintItem(c,id){
 if(id===QC_WITHER_ROSE){
  const tile=qcWitherRosePackTile()??QC_WITHER_ROSE_TILE;
  c.imageSmoothingEnabled=false;c.drawImage(atlas,qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16,0,0,32,32);return;
 }
 if(id===QC_LEAD){qcLeadPaint(c);return}
 if(qcMusicBlockIcon(c,id))return;
 if(qcPaintCartItem(c,id))return;
 if(id===QC_ARMOR_STAND){qcStandPaint(c);return}
 if(qc16PaintStationItem(c,id))return;
 if(typeof qcTrophyHead==='function'&&qcTrophyHead(id)&&qcIsoPaint(c,id))return;
 if(typeof qcDecorPaint==='function'&&qcDecorPaint(c,id))return;
 if(id===QC_CLOCK){
  const p=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  p(6,8,20,17,'#523017');p(9,5,14,23,'#523017');
  p(7,9,18,14,'#bb7830');p(10,6,12,20,'#bb7830');
  p(8,9,16,13,'#edb950');p(11,7,10,18,'#edb950');
  p(9,11,14,10,'#222b4f');p(11,9,10,14,'#222b4f');
  p(9,13,14,3,'#355880');p(11,11,10,2,'#527ba0');p(15,15,2,2,'#d79a46');return;
 }
 if(id===QC_SHIELD||id===QC_COMPASS){
  const p=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  if(id===QC_COMPASS){p(5,8,22,16,'#202838');p(8,5,16,22,'#202838');p(7,9,18,14,'#a6b8bd');p(9,7,14,18,'#a6b8bd');p(9,10,14,12,'#303b4a');p(12,8,8,16,'#303b4a');p(15,11,2,2,'#9aafb9');p(11,15,2,2,'#9aafb9');p(19,15,2,2,'#9aafb9');return}
  p(5,4,22,18,'#414952');p(8,22,16,4,'#414952');p(11,26,10,3,'#414952');
  p(7,5,18,16,'#b6c2c5');p(10,21,12,4,'#b6c2c5');p(13,25,6,2,'#b6c2c5');
  p(9,7,14,14,'#a56e42');p(11,21,10,2,'#a56e42');p(13,23,6,2,'#a56e42');
  for(const x of [12,19])p(x,8,1,14,'#805334');p(14,12,4,7,'#d1dadd');p(15,13,2,5,'#eef6f6');return;
 }
 if(id===QC_HEART_OF_THE_SEA){qcPaintHeartOfSea(c);return}
 if(id===QC_TRIDENT){qcPaintTrident(c);return}
 if(qcDoorOrHatch(id)){qcPanelPaintIcon(c,id);return}
 if(qcCoralIcon(c,id))return;
 if(qcPaintSpecial(c,id))return;
 if(qcPaintRawMetal(c,id))return;
 if(id===QC_INK_SAC||id===QC_GLOW_INK_SAC){
  const pal=id===QC_GLOW_INK_SAC?['#11404d','#1d896f','#53d3a3','#bbffe0']:['#171326','#353045','#575169','#9391a8'];
  const rows=['.....00.....','....0330....','....0220....','...021220...','..02111220..','.0211221110.','.0212232110.','.0112321110.','.0112111110.','..01111100..','...00000....','............'];
  for(let y=0;y<rows.length;y++)for(let x=0;x<12;x++){const v=rows[y][x];if(v!=='.'){c.fillStyle=pal[+v];c.fillRect(4+x*2,4+y*2,2,2)}}
  return;
 }
 if(qcCakeIcon(c,id))return;
 if(qcCampfireId(id)&&qcIsoPaint(c,id)){
  if(qcCampfireLit(id)){
   c.imageSmoothingEnabled=false;
   const tile=qcCampfireSoul(id)?260:259;
   c.drawImage(atlas,qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16,8,4,16,16);
  }
  return;
 }
 if(qcIsoBucket(c,id)||qcIsoPaint(c,id))return;
 if(id===QC_SUNFLOWER){
  c.drawImage(atlas,QC_SUN_HEAD_TILE*16,0,16,16,6,1,20,20);
  c.drawImage(atlas,QC_SUN_STALK_TILE*16,0,16,15,6,21,20,10);return;
 }
 if(qcKelpPaint(c,id))return;
 if(qcCauldronIcon(c,id))return;
 if(id===82){qcPaintCompostBonemeal(c);return;}
 if(id===QC_COMPOSTER){qcPaintCompostIcon(c);return;}
 if(id===QC_VILLAGE_BELL){qcPaintVillageBellIcon(c);return;}
 if(id===323||id===QC14_GOLD_NUGGET||id===QC_COPPER_NUGGET||id===QC14_GOLD_CARROT){
  const carrot=id===QC14_GOLD_CARROT,colors=carrot?['#744718','#d58c12','#ffca3b','#fff0a2','#58964d','#8ac76b']:
    id===QC_COPPER_NUGGET?['#743d30','#a7563a','#dd8051','#ffbe92']:
    id===QC14_GOLD_NUGGET?['#84500c','#cd8e1c','#ffd44d','#fff0a2']:['#526171','#8896a3','#c4d3da','#ebf1f5'];
  const rows=carrot?['.......5..','......454.','.....1445.','....1215..','...1321...','..1321....','.1321.....','.121......','01........','0.........']:
    ['..........','....00....','..001200..','.0133210..','.02222100.','..012210..','...0000...','..........'];
  rows.forEach((row,y)=>[...row].forEach((k,x)=>{if(k!=='.'){c.fillStyle=colors[k];c.fillRect(6+x*2,6+y*2,2,2)}}));return;
 }
 if(qcPaintBookItems(c,id))return;
 if(QC_SIGN_FORMS.has(id)){
  const offset=T[id][1]*16;c.imageSmoothingEnabled=false;
  c.fillStyle="#4d3c2d";c.fillRect(13,16,6,13);c.fillRect(3,3,26,16);
  c.drawImage(atlas,offset+7,3,2,10,14,16,4,12);c.drawImage(atlas,offset,0,16,12,4,4,24,14);return;
 }
 if(qcPaintMountItem(c,id)||qcPaintQuartz(c,id)||qcPaintMeat(c,id)||qc16PaintArrow(c,id)||qcPaintPotion(c,id))return;
 if(id===QC_RABBIT_FOOT){
  const art=['.....11.','....1221','...12321','..12341.','.12341..','12341...','1221....','.11.....'];
  const palette={1:'#634735',2:'#d4aa87',3:'#f6dcc4',4:'#edacaa'};
  art.forEach((row,y)=>[...row].forEach((pixel,x)=>{if(palette[pixel]){c.fillStyle=palette[pixel];c.fillRect(4+x*3,4+y*3,3,3)}}));return;
 }
 if(id===QC_REDSTONE_DUST||id===QC_BREWER||id===453||id===QC_REDSTONE_TORCH){
  const masks={
   [QC_REDSTONE_DUST]:['........','.....2..','..2.121.','...1232.','.1.2312.','..13210.','.02210..','..00....'],
   [QC_BREWER]:['........','...23...','...12...','...12...','..1111..','..1..1..','.300003.','.000000.'],
   453:['........','0000000.','01111110','.001110.','...11...','...11...','..0110..','.000000.'],
   [QC_REDSTONE_TORCH]:['........','...33...','...32...','...11...','...01...','...01...','...01...','........']
  };
  const colors=id===QC_REDSTONE_DUST?['#541a2a','#9d2d40','#df4853','#ff795e']:id===QC_BREWER?['#504553','#8e6642','#e4a95b','#c68963']:id===453?['#313744','#606c7e','#8792a0','#c6cad0']:['#73452f','#aa6e45','#d3293e','#ff586b'];
  masks[id].forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.'){c.fillStyle=colors[v];c.fillRect(4+x*3,4+y*3,3,3)}}));
  return;
 }
 if(id===QC_FIREBALL){
  const a=['#502022','#982d1d','#e75c22','#ffad29','#fff3a6'];
  ['....0.....','...010..0.','...013.01.','..0120010.','.01233110.','012343210.','0134443210','0134433210','.12333210.','..011110..'].forEach((r,y)=>[...r].forEach((v,x)=>{if(v!=='.'){c.fillStyle=a[v];c.fillRect(x*2+6,y*2+6,2,2)}}));return;
 }
 if(id===QC_EMERALD){
  const colors=['#053c34','#067752','#12c873','#56fda1','#ddfff0'];
  ['...0000...','..043330..','.04333220.','0432222210','0322112210','0321221210','0321221210','0321221210','0222112110','.02222110.','..011110..','...0000...'].forEach((row,y)=>{
   [...row].forEach((v,x)=>{if(v!=='.'){c.fillStyle=colors[v];c.fillRect(6+x*2,4+y*2,2,2)}});
  });
  return;
 }
 if(qcPaintTurtleItem(c,id))return;
 if(id===QC_NAUTILUS_SHELL){qcPaintNautilus(c);return}
 if(qcIsPickle(id)){qcPaintPickleIcon(c);return}
 if(qcPaintHoneyItem(c,id))return;
 if(qcPaintCopper(c,id))return;
 if(id===QC_SPYGLASS){
  c.fillStyle='#432632';
  for(let i=0;i<17;i++)c.fillRect(5+i,23-i,7,5);
  c.fillStyle='#bd7843';for(let i=0;i<15;i++)c.fillRect(7+i,23-i,5,3);
  c.fillStyle='#efc071';c.fillRect(19,8,9,7);c.fillRect(6,22,7,4);
  c.fillStyle='#78d9e3';c.fillRect(22,8,5,4);c.fillStyle='#bef0ef';c.fillRect(22,8,3,2);
  return;
 }
 if(qc141FoodIcon(c,id)||qcFarmItemIcon(c,id))return;
 if(qcPaintPearlGear(c,id))return;
 if(id===481){qcPaintNameTag(c);return}
  if(QC_BOAT_TYPES.has(id)){
   const colors=QC_BOAT_TYPES.get(id)[1].map(c=>'#'+c.toString(16).padStart(6,'0'));
   const rows=['................','................','................','................','...dddddddddd...','..dlllllllllld..','.dlammaaaaamld.','.dcccccccccccd.','..dcccccccccd...','...dmmmmmmmd....','....ddddddd.....'];
   rows.forEach((row,y)=>[...row].forEach((v,x)=>{const col={d:colors[3],l:colors[2],a:colors[0],c:colors[1],m:colors[4]}[v];if(col){c.fillStyle=col;c.fillRect(x*2,y*2,2,2)}}));return;
  }
 if(id===QC_WHEAT_SEEDS||id===QC_WHEAT){
  c.imageSmoothingEnabled=false;
  if(id===QC_WHEAT)c.drawImage(atlas,(QC_FARM_TILE+5)*16,0,16,16,0,0,32,32);
  else for(const [x,y] of [[5,17],[11,8],[15,20],[20,12],[23,19]]){c.fillStyle='#586331';c.fillRect(x,y,5,4);c.fillStyle='#a6af58';c.fillRect(x+1,y,3,2)}
  return;
 }
 if(qcToolStats(id)){qcPaintTool(c,id);return}
 if(Object.hasOwn(QC_SONGS,id)){qcDiscIcon(c,id);return}
 if(EGGS.has(id)){drawEgg(c,id);return}
  if(qcWalls.has(id)){
   const tile=T[id][1]*16;c.imageSmoothingEnabled=false;
   c.drawImage(atlas,tile,4,16,12,0,8,32,24);
   c.drawImage(atlas,tile+5,0,6,16,10,0,12,32);return;
  }
  if(qcStairs.has(id)||SLAB_VARIANTS.has(id)){
  const tile=T[id][1]*16;c.imageSmoothingEnabled=false;
  c.drawImage(atlas,tile,8,16,8,0,16,32,16);
  if(qcStairs.has(id))c.drawImage(atlas,tile+8,0,8,8,16,0,16,16);
  return;
 }
 if(qcTallPlantTop(id)){
  c.imageSmoothingEnabled=false;
  const lower=T[id][1],upper=T[qcTallPlantTop(id)][1];
  c.drawImage(atlas,qcAtlasTileX(upper),qcAtlasPixelY(upper),16,16,8,0,16,16);
  c.drawImage(atlas,qcAtlasTileX(lower),qcAtlasPixelY(lower),16,16,8,16,16,16);return;
 }
 if(id===QC15_LECTERN){
  c.imageSmoothingEnabled=false;
  const [top,side]=qc15LecternWood,x=qcAtlasTileX(side),y=qcAtlasPixelY(side);
  c.drawImage(atlas,x+6,y+2,4,10,12,7,8,21);
  c.drawImage(atlas,x+1,y+1,14,2,2,26,28,4);
  c.drawImage(atlas,qcAtlasTileX(top)+1,qcAtlasPixelY(top)+2,14,11,2,1,28,8);
  c.drawImage(atlas,x+1,y+12,14,2,2,9,28,4);
  return;
 }
 if(QC_BEDS.has(id)||T[id]&&id!==QC_STRING){
  const tile=QC_BEDS.get(id)?.tile??(id===9?8:T[id][1]);
  c.imageSmoothingEnabled=false;c.drawImage(atlas,qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16,0,0,32,32);return;
 }
 c.save();c.scale(2,2);
 const block=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const paint=(x,y,col)=>block(x,y,1,1,col);
 const cut=(rows,pal)=>rows.forEach((row,y)=>[...row].forEach((k,x)=>{if(pal[k])paint(x,y,pal[k])}));
 const rim='#252335';
 const orb=(main,shade,shine)=>{
  const pattern=['................','................','.......##.......','.....######.....','....###a####....','...###aaaa###...','...##abaaac##...','..##abbaaacc##..','..##abaaaccc##..','..##aaaacccc##..','...##aacccc##...','...###cccc###...','....########....','......####......','................','................'];
  cut(pattern,{'#':rim,a:main,b:shine,c:shade});
 };
 const crystal=(main,low,high)=>{
  cut(['................','.......##.......','......####......','.....##aa##.....','....##aaaa##....','...##bbaaac##...','..##bbaaaacc##..','..#bbaaaacccc#..','..##baaaaccc##..','...##aaaccc##...','....##accc##....','.....##cc##.....','......####......','.......##.......','................','................'],{'#':rim,a:main,b:high,c:low});
 };
 if(id===QC_LAPIS){crystal('#3c6aca','#253c83','#80bfff');c.restore();return}
 if(id===QC_GOLD_APPLE||id===QC_ENCHANTED_APPLE){
  orb('#e8ac29','#a96a28','#fff5b5');block(8,2,2,3,'#815227');block(9,1,4,2,id===QC_ENCHANTED_APPLE?'#cd94ff':'#f7db5a');if(id===QC_ENCHANTED_APPLE){paint(3,5,'#e8b3ff');paint(12,10,'#e8b3ff')}
 }else if(id===QC_GLOW_DUST){orb("#e9b953","#b5782e","#fff0ac")}else if(id===QC_MAGENTA_DYE||id>=140&&id<151||id===46||id===47||QC_STAINED_DYES.has(id)){
  const shade=id===QC_MAGENTA_DYE?'#be4fc4':id===405?'#e7edf4':id===406?'#447dc7':id===46?'#db4337':id===47?'#f0c746':COL[colorTiles[id-140]];
  crystal(shade,'#573a58','#e1ced5');
 }else if(id===QC_GLOW_BERRY){
  const colors=['#876029','#eda139','#fff293'];
  for(const [x,y] of [[5,8],[10,7],[8,12]]){block(x-2,y-2,5,5,colors[0]);block(x-1,y-1,3,3,colors[1]);paint(x-1,y-1,colors[2])}
  block(7,2,2,5,'#67653a');block(9,3,3,2,'#8eb14e');paint(3,4,'#ffd675');paint(13,11,'#ffd675');
 }else if(id===15||id===18){
  orb(id===15?'#e65039':'#db436f','#95243e','#ffc274');
  block(8,2,2,3,'#57402d');block(9,1,4,2,'#7db854');if(id===18){paint(6,8,'#ffc983');paint(9,10,'#f5bd91')}
 }else if(id===QC_SUGAR){
  cut([
   '................','..........w.....','......h.........','........wh......',
   '........hhw.....','.......whhww....','.....whhwwhwl...','....whhwwhhwls..',
   '...hhwwhwhlwlss.','...hwhhwhhwlsss.','..hwhlwwlhlslss.','..whlwhlhlsssl..',
   '.slhhlshlsssls..','...llslsssls....','.....ssssss..w..','..l.............'
  ],{w:'#ffffff',h:'#f8fcff',l:'#e0e9f1',s:'#b6c5d7'});
 }else if(id===QC_ROTTEN_FLESH){
  cut([
   '................','..........##....','........##rs#...','.......#prvrs#..',
   '.....##prvsrp#..','...##tprrsvprr#.','..#tpsssvrt#rr#.','.#trppvvrss#r#..',
   '.#tsprrrpv#r#...','.#rssvptr#r#....','..#rprsrr##.....','...#trrv#.......',
   '....##tr#.......','......###...##..','............##..','................'
  ],{'#':'#3e2530',p:'#ba6854',r:'#884135',v:'#65333b',s:'#9a9e56',t:'#d49a74'});
 }else if(id===89){
  cut([
   '................','.......##.......','.....##hh##.....','...##hhffha##...',
   '..#hhhffffdaa#..','.#hffHHfffdaab#.','.#affHHfWWaaab#.','..#affWWfAabb#..',
   '...#afWfAabb#...','....#afAAab#....','.....#AAbb#.....','......#Ab#......',
   '.......##.......','................','................','................'
  ],{'#':'#20536c',h:'#a0faec',H:'#cefff9',f:'#64ded9',d:'#46bfc9',a:'#35a8b9',A:'#59e0e9',b:'#2485a3',W:'#f1fffe'});
 }else if(id===16||id===17||id===105){
  block(3,6,10,6,rim);block(5,4,7,9,rim);block(4,7,8,4,id===16?'#d19750':id===17?'#b84350':'#a75b31');
  block(6,5,5,2,id===16?'#f8d17c':'#e9a281');block(8,11,5,2,id===16?'#a96742':'#f4e1c2');
 }else if([31,32,82,374].includes(id)){
  const p=id===31?['#a7b7c9','#e9f7fb']:id===374?['#655568','#bf9ba7']:['#c59b3e','#fee380'];
  block(3,6,10,6,rim);block(5,5,7,6,rim);block(4,7,8,3,p[0]);block(5,6,6,2,p[1]);block(4,10,8,1,p[0]);
 }else if(qcArmorSlot(id)>=0){
  const slot=qcArmorSlot(id),gold=QC_GOLD_ARMOR.includes(id),main=gold?'#ddb857':'#acbbc7',light=gold?'#ffef98':'#dce5ed',dark=gold?'#a06d29':'#768894';
  block(4,3,8,10,rim);block(5,4,6,8,main);block(6,4,4,2,light);
  if(slot===0)block(5,8,6,3,rim);
  if(slot===1){block(2,5,3,4,dark);block(11,5,3,4,dark);block(6,7,4,3,dark)}
  if(slot===2||slot===3)block(7,8,2,5,rim);
  if(slot===3){block(3,10,4,3,dark);block(9,10,4,3,dark)}
 }else if(QC_ENCHANT_BOOKS.has(id)){
  block(3,2,10,12,rim);block(4,3,8,10,'#8242a7');block(5,4,7,6,'#a459cb');block(5,11,7,2,'#e1d0be');block(4,4,1,8,'#6c338e');
  block(7,6,4,3,'#e1bb6a');block(8,6,2,2,'#faeab3');
 }else if(id===92){
  cut([
   '................',
   '..........###...',
   '........#wlht...',
   '......#wl#.s....',
   '.....#wl#..s....',
   '....#wl#...s....',
   '...#wg#....s....',
   '...#gG#....s....',
   '...#Gg#....s....',
   '...#gG#....s....',
   '....#wl#...s....',
   '.....#wl#..s....',
   '......#wl#.s....',
   '........#wlht...',
   '..........###...',
   '................'
  ],{'#':rim,w:'#8f542d',l:'#cf8f4a',h:'#e3b974',t:'#baa992',s:'#e6dbbe',g:'#4c3832',G:'#795348'});
 }else if(id===37){
  cut([
   '................','.............#..','............#h#.','...........#hs#.','..........#hsc..','..#......#hsc...','..#sh...#hsc....','...#ssh#hsc.....','....#scppc###...','.....###c#rr##..','..####cc##..r#..','.#rrrc##.#..r#..','.#...r#..#rr#...','.#rrr#....##....','..###...........','................'
  ],{'#':rim,h:'#f2fbff',s:'#a5c3cf',c:'#5d778b',p:'#f3ba77',r:'#d46d64'});
 }else if(id===93||id===94||id===340||id===57||id===301){
  const shaft=id===301?'#ed8b32':id===94?'#e3d3cb':'#996942';
  for(let k=1;k<12;k++){paint(2+k,13-k,rim);paint(3+k,13-k,shaft)}
  if(id===340){block(12,3,1,9,'#d3d8e1');block(11,11,3,2,'#d34642')}
  if(id===93)block(11,3,3,2,'#d9e5dc');
  if(id===94)block(7,4,6,3,'#efe0ce');
  if(id===301)block(11,2,3,3,'#fbce52');
 }else if([341,342].includes(id)){
  const p=id===341?'#42a4bd':'#c47a42';
  block(3,6,10,5,rim);block(4,7,8,3,p);block(1,5,3,7,p);block(1,7,3,3,rim);paint(10,8,'#f3ead8');
 }else if([344,345,346].includes(id)){
  block(2,7,12,2,rim);block(3,9,10,3,'#8e563e');block(5,12,6,2,'#5e3a35');block(4,10,8,1,'#bc8053');
  if(id!==344){block(3,7,10,2,id===345?'#ac6950':'#d79d55');block(5,6,6,1,'#e8bb74');paint(6,7,'#69a95a');paint(10,7,'#75aa5e')}
 }else if(id===300||id===303||id===84||id===304){
  const p=id===300?['#4fb7aa','#286275','#a8e7c6']:id===303?['#83b95a','#426d45','#eee49c']:id===84?['#deeafd','#9ebed8','#ffffff']:['#ea90cb','#9b5cb7','#fee8fd'];
  if(id===304)crystal(...p);else orb(...p);
  if(id===303)block(8,5,2,6,'#2e3240');
 }else if(id===85||id===349||id===302||id===79){
  const p=id===85?['#85cce8','#4e8eb8','#d3f9ff']:id===349?['#b985df','#7643ad','#eed2ff']:id===79?['#9ba7af','#48495a','#ea8a50']:['#dc882e','#ad3e31','#ffe078'];
  crystal(...p);
 }else if(id===86||id===96||id===305){
  const p=id===305?'#616778':'#e4dbbf';
  if(id===305){block(4,3,8,9,rim);block(5,4,6,6,p);block(6,7,2,2,'#151724');block(9,7,2,2,'#151724');block(6,10,5,2,'#69707b')}
  else {for(let k=3;k<12;k++){block(k,12-k,2,2,p);if(id!==96)paint(k,13-k,'#b1a58e')}if(id!==96){block(2,9,3,4,p);block(10,2,3,4,p)}}
 }else{
  const p=id===33?'#45444d':id===95?'#676877':id===98?'#64606e':id===373?'#825d5d':'#a79a8b';
  crystal(p,'#383744','#c5c2ba');
 }
 c.restore();
}
function drawIcon(el,id,showCount=gameMode==='survival',wear,stackCount){
 el.innerHTML='';
 el.classList.toggle('qc-enchanted',validItem(id)&&qcIsGlintItem(id,wear));
 if(!validItem(id))return;
 el.append(qcCauldronDyeIcon(id,wear));
 if(id===QC_COMPASS){const n=document.createElement('span');n.className='qc-compass-needle';n.style.cssText='position:absolute;top:50%;left:50%;width:3px;height:36%;background:linear-gradient(#f96766 0 50%,#c6d6e1 50%);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);pointer-events:none;transform:translate(-50%,-50%) rotate('+qcCompassAngle()+'rad)';el.append(n)}
 if(id===QC_CLOCK){
  const dial=document.createElement('span');dial.className='qc-clock-dial';dial.setAttribute('aria-hidden','true');
  dial.style.cssText='position:absolute;top:50%;left:50%;width:13%;height:42%;pointer-events:none;transform:translate(-50%,-50%) rotate('+qcClockAngle()+'rad)';
  for(const [edge,color,size] of [['top','#ffd767','100%'],['bottom','#d7eaff','74%']]){
   const mark=document.createElement('span');mark.style.cssText='position:absolute;left:50%;'+edge+':0;width:'+size+';aspect-ratio:1;translate:-50% 0;background:'+color+';clip-path:polygon(25% 0,75% 0,100% 25%,100% 75%,75% 100%,25% 100%,0 75%,0 25%)';dial.append(mark);
  }
  el.append(dial);
 }
 if(id===QC_WRITTEN_BOOK){const book=qcBookMeta(wear,id)?.book;el.title=[book?.title,book?.author&&qcBookAuthorLabel(book.author)].filter(Boolean).join('\n')}
 if(showCount&&id>0&&P.inv[id]>0){
  const sp=document.createElement('span');sp.className='cnt';sp.textContent=stackCount??Math.min(qcStackLimit(id),P.inv[id]||0);el.append(sp);
  qcDurabilityIndicator(el,id,wear??qcInvWear[id]?.[0]);
 }
}
function renderBar(){
 if(typeof qc15Remote==='function'&&qc15Remote())return;
 if(qcBowDraw&&!qcBowValid())qcBowCancel();
 if(qcTridentDraw&&!qcTridentValid())qcTridentCancel();
 if(activeSlot>=qcVisibleSlots())activeSlot=0;
 if(gameMode==='survival'){
  hotbar=hotbar.map(id=>(id&&P.inv[id]>0)?id:0);
 }
 qcSyncHotStacks();
 const bar=$('bar');bar.innerHTML='';
 if(gameMode!=='spectator'){const b=document.createElement('button');qcDrawOffSlot(b);bar.append(b)}
 hotbar.slice(0,qcVisibleSlots()).forEach((id,i)=>{
  const b=document.createElement('button');const index=qcHotStackRefs[i]?.[1]??0;drawIcon(b,id,true,qcInvWear[id]?.[qcStackOffset(id,index)]??qcGearMax(id),qcStackList(id)[index]);
  b.classList.toggle('on',i===activeSlot);
  b.onpointerdown=()=>{if(!qcLiveInput())return;activeSlot=i;renderBar();showItemName(id);haptic()};
  bar.append(b);
 });
 const invBtn=document.createElement('button');invBtn.textContent='⋯';invBtn.onpointerdown=()=>{if(qcLiveInput())openInv(false,false)};bar.append(invBtn);
}
const QC_BAMBOO_BLOCK=7600,QC_BAMBOO_PLANKS=7601,QC_BAMBOO_SLAB=7602,QC_BAMBOO_STAIRS=7604,QC_BAMBOO_FENCE=7612,QC_BAMBOO_GATE=7613;
const QC_BAMBOO_DOOR=7620,QC_BAMBOO_HATCH=7636;
const QC_BAMBOO_GATE_FORMS=new Map();
const QC_BAMBOO_BLD_LABELS=[
 ['Bamboo Block','Бамбуковый блок','Бамбуковий блок','Bloque de bambú'],
 ['Bamboo Planks','Бамбуковые доски','Бамбукові дошки','Tablones de bambú'],
 ['Bamboo Slab','Бамбуковый полублок','Бамбукова плита','Losa de bambú'],
 ['Bamboo Stairs','Бамбуковые ступеньки','Бамбукові сходи','Escaleras de bambú'],
 ['Bamboo Fence','Бамбуковый забор','Бамбуковий паркан','Valla de bambú'],
 ['Bamboo Fence Gate','Бамбуковая калитка','Бамбукова хвіртка','Puerta de valla de bambú']
];
for(const [block,form] of [[QC_BAMBOO_BLOCK,0],[QC_BAMBOO_PLANKS,1],[QC_BAMBOO_SLAB,2],[QC_BAMBOO_SLAB+1,2],...[0,1,2,3,4,5,6,7].map(i=>[QC_BAMBOO_STAIRS+i,3]),[QC_BAMBOO_FENCE,4],...[0,1,2,3].map(i=>[QC_BAMBOO_GATE+i,5])]){
 qcNameItem(block,QC_BAMBOO_BLD_LABELS[form]);T[block]=block===QC_BAMBOO_BLOCK?[510,511,510]:[510,510,510];
 QC_AXE_BLOCKS.add(block);if(form>=2)SHAPED.add(block);
}
SLABS.push([QC_BAMBOO_SLAB,QC_BAMBOO_SLAB+1,QC_BAMBOO_PLANKS,...QC_BAMBOO_BLD_LABELS[2]]);
for(let i=0;i<2;i++)SLAB_VARIANTS.set(QC_BAMBOO_SLAB+i,{lower:QC_BAMBOO_SLAB,upper:QC_BAMBOO_SLAB+1,block:QC_BAMBOO_PLANKS,top:i===1});
for(let i=0;i<8;i++)qcStairs.set(QC_BAMBOO_STAIRS+i,{block:QC_BAMBOO_PLANKS,stairs:QC_BAMBOO_STAIRS,dir:i%4,top:i>=4});
FENCE.add(QC_BAMBOO_FENCE);
for(let i=0;i<2;i++){
 const closed=QC_BAMBOO_GATE+i,open=QC_BAMBOO_GATE+i+2;
 GATE.set(closed,open);OPEN_GATE.add(open);
 QC_BAMBOO_GATE_FORMS.set(closed,{closed,open,axis:i,isOpen:false});
 QC_BAMBOO_GATE_FORMS.set(open,{closed,open,axis:i,isOpen:true});
}
const qcBambooGateBoxes=id=>{
 const {isOpen,axis}=QC_BAMBOO_GATE_FORMS.get(id);
 const model=isOpen?[[0,5,7,2,15,16],[14,5,7,16,15,16]]:[[0,5,7,16,15,9]];
 return axis?model.map(([x,y,z,X,Y,Z])=>[z,y,x,Z,Y,X]):model;
};
COL[510]='#d2ad58';COL[511]='#92ac53';
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const seam=y%4===0,stagger=(x+(y>>2)%2*8)%16;
 cx.fillStyle=seam?'#a1813b':stagger===0?'#aa8642':y%4===1?'#e7c777':(x*7+y*13+x*y)%19<4?'#c29a49':'#d4b463';
 cx.fillRect(510*16+x,y,1,1);
 const line=x%4,n=(x*7+y*13+x*y)%19,ring=(y+(x>>2)*2)%8===3;
 cx.fillStyle=line===0?'#557e37':ring?'#6d8d36':line===1?'#b5c671':n<4?'#88a04b':'#9bb65b';
 cx.fillRect(511*16+x,y,1,1);
}
// Bamboo uses the shared wooden panel states and dedicated atlas cells.
for(const [id,tile,door,name] of [
 [QC_BAMBOO_DOOR,476,true,['Bamboo Door','Бамбуковая дверь','Бамбукові двері','Puerta de bambú']],
 [QC_BAMBOO_HATCH,477,false,['Bamboo Trapdoor','Бамбуковый люк','Бамбуковий люк','Trampilla de bambú']]
]){
 qcPanelRegister(id,name,tile,-1,door);
 qcPanelPaintTile(tile,T[QC_BAMBOO_PLANKS][1],door);
 if(!door)QC_HATCH_ITEMS.push(id);
 QC_PANEL_RECIPES.push({out:id,n:door?3:2,req:[[QC_BAMBOO_PLANKS,6]]});
}
tex.needsUpdate=true;

const QC_WOOD14_VARIANTS=[
 [8,4,'Oak','Дуб','Дуб','roble',['#a97243','#bf8b53','#d7a76a','#e7c08a']],
 [19,20,'Birch','Берёза','Береза','abedul',['#9d855b','#c5a16e','#e0bf87','#eed2a2']],
 [21,22,'Spruce','Ель','Ялина','abeto',['#62412f','#846044','#9f754e','#b88f63']],
 [100,101,'Jungle','Тропическое дерево','Тропічне дерево','jungla',['#845447','#ad7059','#cf8c6a','#e3a781']],
 [203,251,'Crimson','Багровый гриб','Багряний гриб','carmesí',['#74334a','#a34c62','#bc7082','#df8e9d']],
 [204,252,'Warped','Искажённый гриб','Химерний гриб','distorsionado',['#225c58','#377f73','#5fa294','#91c2a8']],
 [243,253,'Sift','Дерево Сифта','Дерево Сіфту','Sift',['#29626c','#478592','#68a8b0','#9ac6c3']],
 [QC_END_LOG,QC_END_PLANKS,'End','Дерево Края','Дерево Енду','End',['#694784','#8d64a3','#ac87ba','#cfa4d4']],
 [7600,7601,'Bamboo','Бамбук','Бамбук','bambú',['#9e7c41','#bb994f','#d5b365','#eaca83']]
];
// Keep legacy oak, bamboo and End IDs. Only the previously missing families get new IDs.
const qcWoodStairItems=new Map([[4,49],[QC_END_PLANKS,QC_END_STAIRS],[QC_BAMBOO_PLANKS,QC_BAMBOO_STAIRS]]);
const qcWoodStairRecipes=[];
for(const [index,[planks,en,ru,uk,es]] of [
 [20,'Birch','Берёзовые ступени','Березові сходи','abedul'],
 [22,'Spruce','Еловые ступени','Ялинові сходи','abeto'],
 [101,'Jungle','Тропические ступени','Тропічні сходи','jungla'],
 [251,'Crimson','Багровые ступени','Багряні сходи','madera carmesí'],
 [252,'Warped','Искажённые ступени','Химерні сходи','madera distorsionada'],
 [253,'Sift Wood','Ступени из дерева Сифта','Сходи з дерева Сіфта','madera de Sift']
].entries()){
 const stairs=13300+index*8;
 qcWoodStairItems.set(planks,stairs);
 qcWoodStairRecipes.push({out:stairs,n:4,req:[[planks,6]]});
 for(let variant=0;variant<8;variant++){
  const id=stairs+variant;
  qcStairs.set(id,{block:planks,stairs,dir:variant%4,top:variant>=4});
  T[id]=T[planks];SHAPED.add(id);QC_AXE_BLOCKS.add(id);qcNameItem(id,[en+' Stairs',ru,uk,'Escaleras de '+es]);
 }
}
const qcWood14Strip=new Map(),qcWood14All=[],qcWood14Recipes=[],qcWood14FireLogs=new Set();
const qcLadders=new Map();
const qcLadderPickShapes=[null,[[0,0,0,3,16,16]],[[13,0,0,16,16,16]],[[0,0,0,16,16,3]],[[0,0,13,16,16,16]]];
const qcLadderPickShape=(x,y,z)=>qcLadderPickShapes[qcTorchMount(x,y,z)]??qcLadderPickShapes[3];
const qcLadderBars=[[2,0,0,4,16,2],[12,0,0,14,16,2],[4,2,0,12,4,2],[4,7,0,12,9,2],[4,12,0,12,14,2]];
const qcLadderModels=[null,...[1,2,3,4].map(dir=>qcLadderBars.map(([a,b,c,d,e,f])=>
 dir===1?[c,b,a,f,e,d]:dir===2?[16-f,b,16-d,16-c,e,16-a]:dir===3?[a,b,c,d,e,f]:[16-d,b,16-f,16-a,e,16-c]))];
for(const [i,[,planks,en,ru,uk,es,colors]] of QC_WOOD14_VARIANTS.entries()){
 const id=8970+i;qcLadders.set(id,{planks,colors});T[id]=[...T[planks]];PLANT.add(id);SHAPED.add(id);
 qcNameItem(id,[en+' Ladder','Лестница: '+ru.toLowerCase(),'Драбина: '+uk.toLowerCase(),'Escalera: '+es]);
 qcWood14Recipes.push({out:id,n:3,req:[[planks,4],[57,3]]});
}
function qcLadderSupport(x,y,z,dir){
 if(!dir)return false;
 const id=get(...qcTorchBase(x,y,z,dir));return !soft(id)&&!SHAPED.has(id)&&id!==QC_BARRIER;
}
for(const [i,[log,planks,en,ru,uk,es,colors]] of QC_WOOD14_VARIANTS.entries()){
 const tile=401+i,stripped=8910+i*3,bark=stripped+1,strippedBark=stripped+2;
 for(let x=0;x<16;x++)for(let y=0;y<16;y++){
  const warp=Math.floor(Math.sin(y*.29+i)*.8),line=(x+warp+17)%5,r=(x*13+y*23+x*y)%29;
  cx.fillStyle=colors[line===0&&r>3?0:line===1||r<3?2:r>25?3:1];cx.fillRect(tile*16+x,y,1,1);
 }
 COL[tile]=colors[1];const [top,side,bottom]=T[log];
 T[stripped]=[top,tile,bottom];T[bark]=Array(3).fill(side);T[strippedBark]=Array(3).fill(tile);
 const stem=i===4||i===5?'Stem':'Log';
 qcNameItem(stripped,['Stripped '+en+' '+stem,'Обтёсанное бревно: '+ru,'Обтесана колода: '+uk,'Tronco sin corteza de '+es]);
 qcNameItem(bark,[en+' Wood','Древесина: '+ru,'Деревина: '+uk,'Madera de '+es]);
 qcNameItem(strippedBark,['Stripped '+en+' Wood','Обтёсанная древесина: '+ru,'Обтесана деревина: '+uk,'Madera sin corteza de '+es]);
 qcWood14All.push(stripped,bark,strippedBark);qcWood14Strip.set(log,stripped);qcWood14Strip.set(bark,strippedBark);
 QC_AXE_BLOCKS.add(stripped);QC_AXE_BLOCKS.add(bark);QC_AXE_BLOCKS.add(strippedBark);
 if(i!==4&&i!==5)for(const id of [stripped,bark,strippedBark])qcWood14FireLogs.add(id);
 qcWood14Recipes.push({out:bark,n:3,req:[[log,3]]},{out:strippedBark,n:3,req:[[stripped,3]]});
 for(const id of [stripped,bark,strippedBark])qcWood14Recipes.push({out:planks,n:i===8?2:4,req:[[id,1]]});
}
const qcAxisBlocks=new Set([39,99,200,QC_MELON,QC_PUMPKIN,...QC_WOOD14_VARIANTS.map(([log])=>log),...qcWood14All]);
function qcStripWood(held,pos){
 const id=get(...pos),to=qcWood14Strip.get(id);
 if(!to||!qcToolType(held,'axe'))return false;
 setBlock(...pos,to,false,qcBlockAxes.get(idx(...pos)));if(gameMode==='survival')qcWearItem(held);
 spawnParticles(pos[0]+.5,pos[1]+.65,pos[2]+.5,COL[T[to][1]],6);
 sfx('craft');haptic();return true;
}
for(const [id,i] of [[QC_END_SLAB,2],[QC_END_SLAB+1,2],...Array.from({length:8},(_,j)=>[QC_END_STAIRS+j,3]),[QC_END_FENCE,4],...Array.from({length:4},(_,j)=>[QC_END_GATE+j,5])]){
 T[id]=T[QC_END_PLANKS];qcNameItem(id,QC_END_WOOD_NAMES[i]);SHAPED.add(id);QC_AXE_BLOCKS.add(id);
}
QC_AXE_BLOCKS.add(QC_END_LOG);QC_AXE_BLOCKS.add(QC_END_PLANKS);FENCE.add(QC_END_FENCE);
SLABS.push([QC_END_SLAB,QC_END_SLAB+1,QC_END_PLANKS,...QC_END_WOOD_NAMES[2]]);
for(let i=0;i<2;i++)SLAB_VARIANTS.set(QC_END_SLAB+i,{lower:QC_END_SLAB,upper:QC_END_SLAB+1,block:QC_END_PLANKS,top:i===1});
for(let i=0;i<8;i++)qcStairs.set(QC_END_STAIRS+i,{block:QC_END_PLANKS,stairs:QC_END_STAIRS,dir:i%4,top:i>=4});
for(const v of QC_BAMBOO_GATE_FORMS.values())v.base=QC_BAMBOO_GATE;
for(let i=0;i<2;i++){
 const closed=QC_END_GATE+i,open=QC_END_GATE+i+2;
 GATE.set(closed,open);OPEN_GATE.add(open);
 QC_BAMBOO_GATE_FORMS.set(closed,{base:QC_END_GATE,closed,open,axis:i,isOpen:false});
 QC_BAMBOO_GATE_FORMS.set(open,{base:QC_END_GATE,closed,open,axis:i,isOpen:true});
}
// Additional craftable fence and gate families; each gate persists both orientations and states.
const qcExtraFences=[
 [20,9800,'Birch','Берёзовый забор','Берёзовая калитка','Березовий паркан','Березова хвіртка','abedul'],
 [22,9805,'Spruce','Еловый забор','Еловая калитка','Ялиновий паркан','Ялинова хвіртка','abeto'],
 [251,9810,'Crimson','Багряный забор','Багряная калитка','Багряний паркан','Багряна хвіртка','madera carmesí'],
 [252,9815,'Warped','Искажённый забор','Искажённая калитка','Спотворений паркан','Спотворена хвіртка','madera distorsionada'],
 [253,9820,'Sift','Забор Сифта','Калитка Сифта','Паркан Сіфту','Хвіртка Сіфту','Sift']
];
const qcExtraFenceCatalog=[];
for(const [planks,fence,en,ruFence,ruGate,ukFence,ukGate,es] of qcExtraFences){
 const gate=fence+1;
 qcExtraFenceCatalog.push(fence,gate);
 FENCE.add(fence);
 for(let i=0;i<5;i++){const id=fence+i;T[id]=T[planks];SHAPED.add(id);QC_AXE_BLOCKS.add(id)}
 qcNameItem(fence,[en+' Fence',ruFence,ukFence,'Valla de '+es]);
 for(let i=0;i<2;i++){
  const closed=gate+i,open=gate+i+2,names=[en+' Fence Gate',ruGate,ukGate,'Puerta de valla de '+es];
  qcNameItem(closed,names);qcNameItem(open,names);
  GATE.set(closed,open);OPEN_GATE.add(open);
  QC_BAMBOO_GATE_FORMS.set(closed,{base:gate,closed,open,axis:i,isOpen:false});
  QC_BAMBOO_GATE_FORMS.set(open,{base:gate,closed,open,axis:i,isOpen:true});
 }
 qcWood14Recipes.push({out:fence,n:3,req:[[planks,4],[57,2]]},{out:gate,n:1,req:[[planks,2],[57,4]]});
}
qcWood14Recipes.push({out:QC_END_PLANKS,n:4,req:[[QC_END_LOG,1]]},{out:QC_END_STAIRS,n:4,req:[[QC_END_PLANKS,6]]},{out:QC_END_FENCE,n:3,req:[[QC_END_PLANKS,4],[57,2]]},{out:QC_END_GATE,n:1,req:[[QC_END_PLANKS,2],[57,4]]});
tex.needsUpdate=true;

/* Qubecraft 1.4 composting. The fill level is a block variant, so normal
   edits, exports, and per-dimension visits preserve it without another registry. */
const QC_COMPOSTER=7100,QC_COMPOST_LEVELS=7,QC_COMPOST_SIDE=466,QC_COMPOST_END=467,QC_COMPOST_FILL=468,QC_COMPOST_RIPE=469;
const qcCompostBlock=id=>id>=QC_COMPOSTER&&id<=QC_COMPOSTER+QC_COMPOST_LEVELS;
const QC_COMPOST_WOODS=new Set([4,20,22,101,251,252,253,QC_BAMBOO_PLANKS,QC_END_PLANKS]);
const QC_COMPOST_MORE_SLABS=[
 [7110,251,'Crimson Slab','Багровая плита','Багряна плита','Losa carmesí'],
 [7112,252,'Warped Slab','Искажённая плита','Спотворена плита','Losa distorsionada'],
 [7114,253,'Sift Wood Slab','Плита из дерева Сифта','Плита з дерева Сіфту','Losa de madera de Sift']
];
for(const [lower,block,...names] of QC_COMPOST_MORE_SLABS){
 SLABS.push([lower,lower+1,block,...names]);
 for(const id of [lower,lower+1]){
  SLAB_VARIANTS.set(id,{lower,upper:lower+1,block,top:id!==lower});
  T[id]=T[block];SHAPED.add(id);QC_AXE_BLOCKS.add(id);qcNameItem(id,names);
 }
}
const QC_COMPOST_SLABS=SLABS.filter(([, ,wood])=>QC_COMPOST_WOODS.has(wood)).map(([lower])=>lower);
const QC_COMPOSTER_NAME=['Composter','Компостер','Компостер','Compostador'];
const qcCompostModels=[];
for(let level=0;level<=QC_COMPOST_LEVELS;level++){
 const id=QC_COMPOSTER+level;
 T[id]=[QC_COMPOST_END,QC_COMPOST_SIDE,QC_COMPOST_END];SHAPED.add(id);QC_AXE_BLOCKS.add(id);qcNameItem(id,QC_COMPOSTER_NAME);
 const model=[[1,0,1,15,3,15,QC_COMPOST_END],[1,3,1,3,14,15],[13,3,1,15,14,15],[3,3,1,13,14,3],[3,3,13,13,14,15]];
 if(level>0)model.push([3,3,3,13,4+level,13,level===7?QC_COMPOST_RIPE:QC_COMPOST_FILL]);
 qcCompostModels.push(model);
}
for(let v=0;v<4;v++){
 const tile=QC_COMPOST_SIDE+v;
 COL[tile]=['#a06d3a','#926338','#635333','#574e42'][v];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const noise=(x*19+y*13+x*y*3)%23;
  const bands=y===3||y===12;
  const colors=v===0?(bands?['#5b402d','#6d4930','#8b623e']:x%4===0?['#634628','#755234','#935e31']:['#9d6b3d','#ad7647','#c18c55']):
    v===1?(x<3||x>12||y<3||y>12?['#946238','#ad7647','#cc965d']:['#6d482d','#805535','#a16a40']):
    v===2?['#4f4227','#655334','#71703f']:['#5a5040','#747053','#d0be92'];
  cx.fillStyle=colors[noise<4?0:noise>17?2:1];cx.fillRect(tile*16+x,y,1,1);
 }
}
tex.needsUpdate=true;
function qcCompostPlant(id){
 return (qcCropByPlant.has(id)||id===QC_WHEAT)||id===82||id===QC_KELP||isLeaf(id)||id!==QC_STRING&&!qcIsFire(id)&&(PLANT.has(id)||[
  QC_LILY_PAD,61,81,211,212,229,QC_CHORUS_FRUIT,18,16,15,39,QC_MELON,QC_PUMPKIN,QC_CARVED_PUMPKIN,
  ...QC_FARM14_EDIBLES.filter(q=>q[0]!==QC_BAKED_POTATO).map(q=>q[0]),...QC_FARM14_SEEDS.map(q=>q[0])
 ].includes(id));
}
function qcUseComposter(id){
 const h=ray();if(!h)return false;
 const b=get(...h.c);if(!qcCompostBlock(b))return false;
 if(sneakDown())return false;
 const [x,y,z]=h.c,level=b-QC_COMPOSTER;
 if(level===QC_COMPOST_LEVELS){
  setBlock(x,y,z,QC_COMPOSTER,true);
  giveToHotbar(82,1);sfx('craft');haptic();return true;
 }
 if(!qcCompostPlant(id))return false;
 if(gameMode==='survival'&&!(P.inv[id]>0))return true;
 setBlock(x,y,z,b+1,true);qcMobConsume(id);
 spawnParticles(x+.5,y+.65,z+.5,level+1===QC_COMPOST_LEVELS?'#dfd7ba':'#809147',5);
 sfx('plc');haptic();return true;
}
function qcPaintCompostBonemeal(c){
 const rows=['............','........8...','..5....8....','.....8...7..','....486.....','...468677...','..46787661..','..468777666.','.3668776662.','.4556666552.','..344555442.','...2233332..'];
 const palette=['#f2e5cd','#8d8185','#574e56','#796a6e','#a89387','#c3ae9a','#dfcaae','#eee2c6','#fff8e5'];
 rows.forEach((row,y)=>[...row].forEach((d,x)=>{if(d!=='.'){c.fillStyle=palette[+d];c.fillRect(4+x*2,4+y*2,2,2)}}));
}
function qcPaintCompostIcon(c){
 const a=QC_COMPOST_SIDE*16,b=QC_COMPOST_END*16;
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(atlas,a,0,16,16,4,11,24,16);
 c.fillStyle='#4d3321';c.fillRect(4,10,24,3);c.fillRect(4,25,24,3);
 c.drawImage(atlas,b,0,16,8,4,4,24,10);
 c.fillStyle='#503922';c.fillRect(8,7,16,4);
 c.fillStyle='#3a2b21';c.fillRect(10,8,12,2);
 c.restore();
}

// Reuse the same connected geometry, orientation, and saved-state rules as
// melon/pumpkin construction blocks. Food storage block IDs stay unchanged.
const qcFoodBuildCatalog=[],qcFoodBuildRecipes=[],qcFoodBuildMaterials=new Map();
for(const [i,[block,en,ru,uk,es]] of [
 [5522,'Beetroot','свёклы','буряка','remolacha'],
 [5523,'Carrot','моркови','моркви','zanahoria'],
 [5524,'Potato','картофеля','картоплі','patata'],
 [5525,'Cabbage','капусты','капусти','repollo'],
 [39,'Hay','сена','сіна','heno'],
 [QC_DRIED_KELP_BLOCK,'Dried Kelp','сушёной ламинарии','сушеної ламінарії','algas secas'],
 [QC_HONEY_BLOCK,'Honey','мёда','меду','miel']
].entries()){
 const lower=8000+i*16,upper=lower+1,stairs=lower+2,wall=lower+10;
 const label=(a,b,c,d)=>[en+' '+a,b+' из '+ru,c+' з '+uk,d+' de '+es];
 const save=(id,names)=>{T[id]=T[block];SHAPED.add(id);QC_AXE_BLOCKS.add(id);qcNameItem(id,names)};
 const slabNames=label('Slab','Плита','Плита','Losa');
 SLABS.push([lower,upper,block,...slabNames]);
 for(const id of [lower,upper]){
  SLAB_VARIANTS.set(id,{lower,upper,block,top:id===upper});save(id,slabNames);
 }
 for(let v=0;v<8;v++){
  const id=stairs+v;qcStairs.set(id,{block,stairs,dir:v%4,top:v>=4});save(id,label('Stairs','Ступеньки','Сходи','Escaleras'));
 }
 qcWalls.set(wall,{block});save(wall,label('Wall','Ограда','Огорожа','Muro'));
 qcFoodBuildCatalog.push(lower,stairs,wall);qcFoodBuildMaterials.set(block,{lower,upper,stairs,wall});
 qcFoodBuildRecipes.push({out:stairs,n:4,req:[[block,6]]},{out:wall,n:6,req:[[block,6]]});
}
const qcHoneyMaterial=id=>id===QC_HONEY_BLOCK||(SLAB_VARIANTS.get(id)||qcStairs.get(id)||qcWalls.get(id))?.block===QC_HONEY_BLOCK;

// Loose chunks are inventory-only. Compacted storage has real block textures.
const qcRawMetals=[
 [8200,8201,25,7903,31,505,['Raw Iron','Рудное железо','Сире залізо','Hierro en bruto'],['Block of Raw Iron','Блок рудного железа','Блок сирого заліза','Bloque de hierro en bruto'],['#594139','#986e58','#c18f70','#edbb95','#fee0b3']],
 [8202,8203,26,7905,32,506,['Raw Gold','Рудное золото','Сире золото','Oro en bruto'],['Block of Raw Gold','Блок рудного золота','Блок сирого золота','Bloque de oro en bruto'],['#674014','#ac701f','#df9e29','#f9ce4f','#fff293']],
 [8204,8205,469,7904,518,507,['Raw Copper','Рудная медь','Сира мідь','Cobre en bruto'],['Block of Raw Copper','Блок рудной меди','Блок сирої міді','Bloque de cobre en bruto'],['#693d33','#955843','#c1784d','#f1a66b','#93a789']]
];
const qcRawOreDrops=new Map(),qcRawMetalChunkColors=new Map();
for(const [raw,block,ore,deep,ingot,tile,rawNames,blockNames,palette] of qcRawMetals){
 ITEM_EMOJI[raw]='◆';qcNameItem(raw,rawNames);
 T[block]=Array(3).fill(tile);qcNameItem(block,blockNames);COL[tile]=palette[2];QC_PICK_BLOCKS.add(block);
 qcRawOreDrops.set(ore,raw);qcRawOreDrops.set(deep,raw);qcRawMetalChunkColors.set(raw,palette);
 // Tile interlocked chunks; each cluster has a rounded rim and highlights.
 const centers=[[2,1],[8,2],[14,0],[4,7],[11,8],[0,12],[7,14],[14,13]];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  let best=Infinity,second=Infinity,winner=null;
  for(const [a,b] of centers){
   let dx=(x-a+24)%16-8,dz=(y-b+24)%16-8;
   const d=dx*dx+dz*dz+((dx+dz+24)%4)*.65;
   if(d<best){second=best;best=d;winner=[dx,dz]}else if(d<second)second=d;
  }
  const [dx,dz]=winner,grain=(x*13+y*17+x*y*3)%23;
  const k=second-best<3?0:grain===2?4:dx+dz>2?1:dx+dz<-1||grain<6?3:2;
  cx.fillStyle=palette[k];cx.fillRect(tile*16+x,y,1,1);
 }
}
tex.needsUpdate=true;
function qcPaintRawMetal(c,id){
 const palette=qcRawMetalChunkColors.get(id);
 if(!palette)return false;
 const shape=[
  '................',
  '........000.....',
  '......003320....',
  '.....04332100...',
  '....033222120...',
  '...03222231220..',
  '..032223332110..',
  '..022343211100..',
  '..02233211000...',
  '..0212221000....',
  '...01111100.....',
  '....00000.......',
  '................'
 ];
 shape.forEach((row,y)=>[...row].forEach((cell,x)=>{
  if(cell!=='.'){c.fillStyle=palette[+cell];c.fillRect(x*2,y*2+2,2,2)}
 }));
 return true;
}
const qcRawMetalRecipes=qcRawMetals.flatMap(([raw,block,ore,deep,ingot])=>[
 {out:ingot,n:1,req:[[raw,1],[33,1]],furnace:true},
 {out:block,n:1,req:[[raw,9]]},{out:raw,n:9,req:[[block,1]]}
]);

// Existing deep terrain and ores keep their IDs; new construction families
// reuse the engine's stair rotations, slab halves and shared wall joins.
const QC_POLISHED_DEEPSLATE=8240,QC_POLISHED_DEEPSLATE_TILE=503;
T[QC_POLISHED_DEEPSLATE]=Array(3).fill(QC_POLISHED_DEEPSLATE_TILE);
QC_PICK_BLOCKS.add(QC_COBBLED_DEEPSLATE);QC_PICK_BLOCKS.add(QC_POLISHED_DEEPSLATE);
qcNameItem(QC_POLISHED_DEEPSLATE,['Polished Deepslate','Полированный глубинный сланец','Полірований глибинний сланець','Pizarra profunda pulida']);
COL[QC_POLISHED_DEEPSLATE_TILE]='#45454e';
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const wave=(x*11+y*19+x*y*3)%41;
 const tone=x===15||y===15?'#2b2b34':x===0||y===0?'#646570':x===14||y===14?'#383944':
   x===1||y===1?'#555663':wave<7?'#4f505b':wave>30?'#3f404a':'#484951';
 cx.fillStyle=tone;cx.fillRect(QC_POLISHED_DEEPSLATE_TILE*16+x,y,1,1);
}
tex.needsUpdate=true;
qcStoneCatalog.push(QC_POLISHED_DEEPSLATE);
qcStoneRecipes.push({out:QC_POLISHED_DEEPSLATE,n:4,req:[[QC_COBBLED_DEEPSLATE,4]]});
const qcDeepslateBuilding=new Map();
for(const [i,[block,en,ru,uk,es]] of [
 [QC_COBBLED_DEEPSLATE,'Cobbled Deepslate','дроблёного глубинного сланца','колотого глибинного сланцю','adoquín de pizarra profunda'],
 [QC_POLISHED_DEEPSLATE,'Polished Deepslate','полированного глубинного сланца','полірованого глибинного сланцю','pizarra profunda pulida']
].entries()){
 const lower=8241+i*16,upper=lower+1,stairs=lower+2,wall=lower+10;
 const title=(enKind,ruKind,ukKind,esKind)=>[en+' '+enKind,ruKind+' из '+ru,ukKind+' з '+uk,esKind+' de '+es];
 const register=(id,names)=>{T[id]=T[block];SHAPED.add(id);qcNameItem(id,names)};
 const slabNames=title('Slab','Плита','Плита','Losa');
 SLABS.push([lower,upper,block,...slabNames]);
 for(const id of [lower,upper]){SLAB_VARIANTS.set(id,{lower,upper,block,top:id===upper});register(id,slabNames)}
 for(let v=0;v<8;v++){
  qcStairs.set(stairs+v,{block,stairs,dir:v%4,top:v>=4});
  register(stairs+v,title('Stairs','Ступеньки','Сходи','Escaleras'));
 }
 qcWalls.set(wall,{block});register(wall,title('Wall','Ограда','Огорожа','Muro'));
 qcStoneCatalog.push(lower,stairs,wall);
 qcStoneRecipes.push({out:stairs,n:4,req:[[block,6]]},{out:wall,n:6,req:[[block,6]]});
 qcDeepslateBuilding.set(block,{lower,upper,stairs,wall});
}

const QC_DRIPSTONE_BLOCK=8320,QC_POLISHED_DRIPSTONE=8321,QC_DRIPSTONE_TILE=346;
for(const [j,[block,names]] of [
 [QC_DRIPSTONE_BLOCK,['Dripstone Block','Блок капельника','Блок натічного каменю','Bloque de espeleotema']],
 [QC_POLISHED_DRIPSTONE,['Polished Dripstone','Полированный капельник','Полірований натічний камінь','Espeleotema pulido']]
].entries()){
 const tile=QC_DRIPSTONE_TILE+j;T[block]=Array(3).fill(tile);QC_PICK_BLOCKS.add(block);
 qcNameItem(block,names);qcStoneCatalog.push(block);COL[tile]='#967568';
 const color=['#513d36','#75594c','#937061','#ad8b73','#c6a48b'];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const ridge=(x+Math.round(Math.sin(y*.47)*2))%6,grain=(x*13+y*19+x*y)%23;
  const c=j?(x===15||y===15?0:x===0||y===0?4:x===14||y===14?1:grain<5?3:2):
    ridge===0&&grain<18?0:ridge===1?1:ridge===3&&grain<15?4:grain<11?3:2;
  cx.fillStyle=color[c];cx.fillRect(tile*16+x,y,1,1);
 }
 const lower=8324+j*16,upper=lower+1,stairs=lower+2,wall=lower+10;
 const adorn=j?['Polished Dripstone','полированного капельника','полірованого натічного каменю','espeleotema pulido']:
                ['Dripstone','капельника','натічного каменю','espeleotema'];
 const title=(a,b,c,d)=>[adorn[0]+' '+a,b+' из '+adorn[1],c+' з '+adorn[2],d+' de '+adorn[3]];
 const register=(id,labels)=>{T[id]=T[block];SHAPED.add(id);qcNameItem(id,labels)};
 const slabNames=title('Slab','Плита','Плита','Losa');SLABS.push([lower,upper,block,...slabNames]);
 for(const id of [lower,upper]){
  SLAB_VARIANTS.set(id,{lower,upper,block,top:id===upper});register(id,slabNames);
 }
 for(let v=0;v<8;v++){
  qcStairs.set(stairs+v,{block,stairs,dir:v%4,top:v>=4});
  register(stairs+v,title('Stairs','Ступеньки','Сходи','Escaleras'));
 }
 qcWalls.set(wall,{block});register(wall,title('Wall','Ограда','Огорожа','Muro'));
 qcStoneRecipes.push({out:stairs,n:4,req:[[block,6]]},{out:wall,n:6,req:[[block,6]]});
 qcStoneCatalog.push(lower,stairs,wall);
}
tex.needsUpdate=true;
qcStoneRecipes.push({out:QC_DRIPSTONE_BLOCK,n:1,req:[[213,4]]},{out:QC_DRIPSTONE_BLOCK,n:1,req:[[218,4]]},
 {out:QC_POLISHED_DRIPSTONE,n:4,req:[[QC_DRIPSTONE_BLOCK,4]]});
const qcSpikeGrowthSeeds=new Set(),qcNaturalSpikeRoots=[];
let qcSpikeGrowthClock=0,qcSpikeGrowthCursor=0;
// Cave shapes are primarily set by world generation. Runtime extension is
// deliberately rare, with a small nearby work budget and no offline catch-up.
const QC_SPIKE_GROWTH_INTERVAL=15,QC_SPIKE_GROWTH_CHANCE=.006,QC_SPIKE_GROWTH_BUDGET=24;
function qcTrackSpikeSeed(x,y,z,id=get(x,y,z)){
 if(!inside(x,y,z))return;
 const k=idx(x,y,z),form=QC_SPIKES.get(id);
 if(form&&!qcSameSpikeFamily(id,get(x,y+(form[1]?1:-1),z),form[1]))qcSpikeGrowthSeeds.add(k);
 else qcSpikeGrowthSeeds.delete(k);
}
function qcNaturalSpike(x,y,z,id){
 const form=QC_SPIKES.get(id),sy=y+(form[1]?1:-1);
 if(!inside(x,y,z)||get(x,y,z)||Object.hasOwn(edits,idx(x,y,z))||Object.hasOwn(edits,idx(x,sy,z)))return;
 qcBuild(x,y,z,id);qcNaturalSpikeRoots.push([x,y,z,id]);
 if(qcIsPointedDripstone(id)&&[3,23,2,64,QC_DEEPSLATE].includes(get(x,sy,z)))
  qcBuild(x,sy,z,QC_DRIPSTONE_BLOCK);
}
function qcCompleteNativeSpikes(){
 // Finish all roots first: extension won't steal the site of an opposite root.
 for(const [x,y,z,id] of qcNaturalSpikeRoots){
  const dir=QC_SPIKES.get(id)[1]?-1:1;
  if(get(x,y,z)!==id||!qcSpikeSupport(x,y,z,dir<0,id)||
     Object.hasOwn(edits,idx(x,y-dir,z)))continue;
  const chance=qcCaveRandom(x,y+8521,z),dense=generatorVersion>=QC_DRIPSTONE_GENERATOR&&qcIsPointedDripstone(id),
   limit=dense?(chance<.16?1:chance<.44?2:chance<.74?3:chance<.93?4:5):chance<.5?1:chance<.84?2:3;
  for(let len=1;len<limit;len++){
   const yy=y+dir*len;
   if(!inside(x,yy,z)||get(x,yy,z)||Object.hasOwn(edits,idx(x,yy,z)))break;
   const opposite=qcSameSpikeFamily(id,get(x,yy+dir,z),dir>0);
   if(opposite&&qcCaveRandom(x,y+8549,z)>(dense?.72:.13))break;
   qcBuild(x,yy,z,id);
  }
 }
 qcNaturalSpikeRoots.length=0;
}
function qcSpikeGrowingOn(x,y,z,id,dir){
 const a=y-dir,support=get(x,a,z),kind=qcSpikeFamily(id);
 if(!qcSpikeSupport(x,y,z,dir<0,id)||qcSameSpikeFamily(id,support,dir<0))return false;
 if(kind===213)return support===QC_DRIPSTONE_BLOCK;
 if(kind===219&&(support===56||support===214||support===QC_POLISHED_ICE)||kind===216&&support===215)return true;
 if(qcDimension()!=='overworld'||worldConfig.type==='flat'||Object.hasOwn(edits,idx(x,a,z)))return false;
 const biome=qcCaveTypeAt(x,y,z,qcCaveProvince(x,z));
 return (kind===219&&biome===3||kind===216&&biome===4)&&[3,23,QC_DEEPSLATE,226].includes(support);
}
function qcGrowSpikeChain(x,y,z,roll=Math.random()){
 const id=get(x,y,z),form=QC_SPIKES.get(id);
 if(!form)return false;
 const dir=form[1]?-1:1;
 if(!qcSpikeGrowingOn(x,y,z,id,dir))return false;
 let len=1;
 while(len<4&&qcSameSpikeFamily(id,get(x,y+dir*len,z),form[1]))len++;
 const clear=yy=>inside(x,yy,z)&&!get(x,yy,z)&&!Object.hasOwn(edits,idx(x,yy,z))&&
  !(P.x+.3>x&&P.x-.3<x+1&&P.z+.3>z&&P.z-.3<z+1&&P.y+1.8>yy&&P.y<yy+1);
 const tip=y+dir*len;
 if(len<3&&roll<.8&&clear(tip)&&
  (!qcSameSpikeFamily(id,get(x,tip+dir,z),!form[1])||roll<.035)){
  setBlock(x,tip,z,id,true);return true;
 }
 if(dir>0||len<2||roll<.9)return false;
 const opposite=qcSpikeForm(id,false);
 for(let gap=2;gap<=6;gap++){
  const at=tip-gap;
  if(!clear(at))break;
  if(!get(x,at-1,z))continue;
  if(qcSpikeGrowingOn(x,at,z,opposite,1)){
   setBlock(x,at,z,opposite,true);return true;
  }
  break;
 }
 return false;
}
function qcStepSpikeGrowth(dt){
 if(!dt||!qcSpikeGrowthSeeds.size)return;
 qcSpikeGrowthClock+=dt;if(qcSpikeGrowthClock<QC_SPIKE_GROWTH_INTERVAL)return;qcSpikeGrowthClock%=QC_SPIKE_GROWTH_INTERVAL;
 const keys=[];
 for(const k of qcSpikeGrowthSeeds){
  const x=k%N,y=qcIndexY(k),z=Math.floor(k/N)%N;
  if(Math.abs(P.y-y)<=24&&Math.hypot(P.x-x,P.z-z)<=24)keys.push([x,y,z]);
 }
 const n=Math.min(QC_SPIKE_GROWTH_BUDGET,keys.length);
 for(let i=0;i<n;i++){
  const [x,y,z]=keys[(qcSpikeGrowthCursor+i)%keys.length];
  if(Math.random()<QC_SPIKE_GROWTH_CHANCE)qcGrowSpikeChain(x,y,z);
 }
 qcSpikeGrowthCursor=keys.length?(qcSpikeGrowthCursor+n)%keys.length:0;
}

// Sandstone is a stable pickaxe-mined building material, unlike loose sand.
const QC_SANDSTONE=8380,QC_SMOOTH_SANDSTONE=8396;
const qcSandstoneBuilding=new Map();
for(const [base,en,ru,uk,es,ruOf,ukOf,tiles] of [
 [QC_SANDSTONE,'Sandstone','Песчаник','Пісковик','Arenisca','песчаника','пісковику',[349,348,350]],
 [QC_SMOOTH_SANDSTONE,'Smooth Sandstone','Гладкий песчаник','Гладкий пісковик','Arenisca lisa','гладкого песчаника','гладкого пісковику',[351,351,351]]
]){
 T[base]=tiles;QC_PICK_BLOCKS.add(base);qcNameItem(base,[en,ru,uk,es]);
 const lower=base+1,upper=base+2,stairs=base+3,wall=base+11;
 const register=(id,names)=>{T[id]=T[base];SHAPED.add(id);qcNameItem(id,names)};
 const names=(e,r,u,sp)=>[en+' '+e,r+' из '+ruOf,u+' з '+ukOf,sp+' de '+es.toLowerCase()];
 const slabNames=names('Slab','Плита','Плита','Losa');
 SLABS.push([lower,upper,base,...slabNames]);
 for(const id of [lower,upper]){SLAB_VARIANTS.set(id,{lower,upper,block:base,top:id===upper});register(id,slabNames)}
 const stairNames=names('Stairs','Ступеньки','Сходи','Escaleras');
 for(let v=0;v<8;v++){const id=stairs+v;qcStairs.set(id,{block:base,stairs,dir:v%4,top:v>=4});register(id,stairNames)}
 qcWalls.set(wall,{block:base});register(wall,names('Wall','Ограда','Огорожа','Muro'));
 qcStoneCatalog.push(base,lower,stairs,wall);
 qcStoneRecipes.push({out:stairs,n:4,req:[[base,6]]},{out:wall,n:6,req:[[base,6]]});
 qcSandstoneBuilding.set(base,{lower,upper,stairs,wall});
}
for(const [tile,palette] of [
 [348,['#bb9d66','#cdae73','#dcbc82','#e8ce95','#f0d8a2']],
 [349,['#c9ab70','#d1b477','#e4c98c','#ead39b','#f0d9a4']],
 [350,['#b39866','#c0a371','#cfb37c','#dabf89','#e1c794']],
 [351,['#d5b981','#dec58c','#e5ce96','#e8d29c','#eed7a3']]
]){
 COL[tile]=palette[2];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const grain=(x*31+y*17+x*y*7+tile)%43;
  const wave=(y+Math.floor(1.6*Math.sin(x*.44+y*.13)+1.6))%7;
  const k=tile===348?(wave===5?0:wave===6?1:wave===0?3:grain<5?4:2):grain<3?0:grain<10?1:grain===16?4:grain>28?3:2;
  cx.fillStyle=palette[k];cx.fillRect(tile*16+x,y,1,1);
 }
}
tex.needsUpdate=true;

// Turquoise trees get a real matching seedling, not a mislabeled oak drop.
const QC_SIFT_SAPLING=8463,QC_SIFT_SAPLING_TILE=359;
const qcSiftLandPlantSoils=[209,230,250,1,106];
const qcSiftSaplingSoils=qcSiftLandPlantSoils;
const QC_SIFT_DECORATIVE_PLANTS=new Set([242,455,456,457,QC_SIFT_SAPLING]);
T[QC_SIFT_SAPLING]=Array(3).fill(QC_SIFT_SAPLING_TILE);
PLANT.add(QC_SIFT_SAPLING);qcSaplingWood.set(QC_SIFT_SAPLING,243);
qcNameItem(QC_SIFT_SAPLING,['Turquoise Sift Sapling','Саженец бирюзового дерева Сифта','Саджанець бірюзового дерева Сіфту','Brote turquesa de Sift']);
COL[QC_SIFT_SAPLING_TILE]='#489a95';
qcPaintPlantTile(QC_SIFT_SAPLING_TILE,(x,y)=>{
 if(y>=8&&Math.abs(x-7-(y<12?1:0))<=1)return x===7?'#755960':'#9a776d';
 const left=(x-5)**2+(y-7)**2,right=(x-10)**2+(y-5)**2;
 if(left<15||right<18)return ['#2e6872','#4a9fa1','#72c8b9'][(x*7+y*5+x*y)%3];
});
tex.needsUpdate=true;
const qcLeafSpecies=new Map([
 [10,[75,8,true]],[63,[75,8,true]],
 [168,[76,19]],[171,[76,19]],
 [169,[QC_SPRUCE_SAPLING,21]],[172,[QC_SPRUCE_SAPLING,21]],
 [170,[117,100]],[173,[117,100]],
 [QC_AZALEA_LEAVES,[QC_AZALEA_GREEN,8]],[QC_FLOWERING_AZALEA_LEAVES,[QC_AZALEA,8]],
 [205,[240,203]],[206,[241,204]],[244,[QC_SIFT_SAPLING,243]]
]);
const qcLeafTreeTrunks=new Set([...qcLeafSpecies.values()].map(v=>v[1]));
function qcDropOrdinaryLeafLoot(x,y,z,id,hoe=false,decay=false){
 const species=qcLeafSpecies.get(id),seed=species?.[0],apple=species?.[2];
 if(Math.random()<(decay?.08:hoe?.6:.35))spawnDrop(x+.5,y+.35,z+.5,57);
 if(seed&&Math.random()<(decay?.055:hoe?.35:.15))spawnDrop(x+.5,y+.38,z+.5,seed);
 if(apple&&Math.random()<(decay?.019:hoe?.09:.035))spawnDrop(x+.5,y+.40,z+.5,15);
}
function qcHarvestLeaf(x,y,z,leaf,tool,silk){
 if(silk||tool===37)spawnDrop(x+.5,y+.35,z+.5,leaf);
 else qcDropOrdinaryLeafLoot(x,y,z,leaf,qcToolType(tool,'hoe'));
}

for(const id of QC_AMETHYST_FACINGS.slice(1)){
 T[id]=T[QC_AMETHYST_CLUSTER];SHAPED.add(id);QC_PICK_BLOCKS.add(id);
 for(const lang of Object.keys(I18N))I18N[lang].items[id]=I18N[lang].items[QC_AMETHYST_CLUSTER];
}
// End rods and 1.4.1 food/storage variants share the normal registry and save IDs.
const qc141CheeseForms={lower:9060,upper:9061,stairs:9062,wall:9070};
const qc141FoodRecipes=[
 {out:QC_CHEESE,n:3,req:[[QC_MILK_BUCKET,1]],returns:[QC_BUCKET,1]},
 {out:QC_CHEESE_BLOCK,n:1,req:[[QC_CHEESE,9]]},{out:QC_CHEESE,n:9,req:[[QC_CHEESE_BLOCK,1]]},
 {out:qc141CheeseForms.stairs,n:4,req:[[QC_CHEESE_BLOCK,6]]},{out:qc141CheeseForms.wall,n:6,req:[[QC_CHEESE_BLOCK,6]]}
];
{
 const wetTile=415,cheeseTile=416;
 for(const [id,tile,palette,pattern] of [
  [QC_WET_SPONGE,wetTile,['#86732d','#b2a042','#d0b35b','#56724f','#74a392'],'sponge'],
  [QC_CHEESE_BLOCK,cheeseTile,['#c88127','#f8c550','#ffe081','#e9aa3d','#fff0aa'],'cheese']
 ]){
  T[id]=Array(3).fill(tile);COL[tile]=palette[1];
  const holes=pattern==='sponge'?[[2,2,1.7],[9,2,1.4],[13,6,2],[4,7,2],[4,13,1.55],[10,11,1.4],[14,14,1.6]]:
   [[2,3,1.3],[8,1,1.5],[13,5,1.9],[5,9,2.2],[12,13,1.7],[1,14,1.3]];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const n=(x*113+y*47+x*y*79)%31;
   const hole=holes.some(([a,b,r])=>(x-a)**2+(y-b)**2<r*r);
   const rim=holes.some(([a,b,r])=>(x-a)**2+(y-b+1)**2<r*r);
   const edge=(x===0||y===0)||(x===15||y===15);
   cx.fillStyle=palette[hole?0:rim?4:pattern==='sponge'&&n<7?3:edge?2:n>22?2:n<4?3:1];
   cx.fillRect(tile*16+x,y,1,1);
  }
 }
 qcNameItem(QC_WET_SPONGE,['Wet Sponge','Мокрая губка','Мокра губка','Esponja mojada']);
 qcNameItem(QC_CHEESE_BLOCK,['Block of Cheese','Блок сыра','Блок сиру','Bloque de queso']);
 qcNameItem(QC_CHEESE,['Cheese','Сыр','Сир','Queso']);
 qcNameItem(QC_POPPED_CHORUS,['Popped Chorus Fruit','Приготовленный плод хоруса','Приготований плід хоруса','Fruta de chorus horneada']);
 ITEM_EMOJI[QC_CHEESE]='◆';ITEM_EMOJI[QC_POPPED_CHORUS]='◆';FOOD_VAL[QC_CHEESE]=4;
 QC_AXE_BLOCKS.add(QC_CHEESE_BLOCK);
 const {lower,upper,stairs,wall}=qc141CheeseForms;
 const slabNames=['Cheese Slab','Плита из сыра','Плита з сиру','Losa de queso'];
 const stairNames=['Cheese Stairs','Ступеньки из сыра','Сходи з сиру','Escaleras de queso'];
 const save=(id,names)=>{T[id]=T[QC_CHEESE_BLOCK];SHAPED.add(id);qcNameItem(id,names)};
 SLABS.push([lower,upper,QC_CHEESE_BLOCK,...slabNames]);
 for(const id of [lower,upper]){SLAB_VARIANTS.set(id,{lower,upper,block:QC_CHEESE_BLOCK,top:id===upper});save(id,slabNames)}
 for(let i=0;i<8;i++){const id=stairs+i;qcStairs.set(id,{block:QC_CHEESE_BLOCK,stairs,dir:i%4,top:i>=4});save(id,stairNames)}
 qcWalls.set(wall,{block:QC_CHEESE_BLOCK});save(wall,['Cheese Wall','Ограда из сыра','Огорожа з сиру','Muro de queso']);
 for(const [i,axis] of QC_ROD_NORMALS.entries()){
  const id=QC_END_ROD+i;
  T[id]=T[55];SHAPED.add(id);qcNameItem(id,['End Rod','Стержень Края','Стрижень Краю','Vara del End']);
  const turn=(x,y,z)=>axis[0]?[axis[0]>0?y:16-y,x,z]:axis[2]?[x,z,axis[2]>0?y:16-y]:[x,axis[1]>0?y:16-y,z];
  qcForgeParts.set(id,[[5,0,5,11,2,11,T[248][1]],[7,2,7,9,16,9,T[55][1]]].map(([x,y,z,X,Y,Z,t])=>{
   const a=turn(x,y,z),b=turn(X,Y,Z);
   return [...a.map((v,j)=>Math.min(v,b[j])),...a.map((v,j)=>Math.max(v,b[j])),t];
  }));
 }
 tex.needsUpdate=true;
}
function qc141FoodIcon(c,id){
 if(id!==QC_CHEESE&&id!==QC_POPPED_CHORUS)return false;
 const cheese=id===QC_CHEESE;
 const colors=cheese?['#9a5923','#d78f36','#ffc754','#ffe17c','#fff4b2']:['#433254','#694778','#95709b','#cb92b4','#ecd1da'];
 const rows=cheese?['............','.......00...','.....00330..','...00333430.','.00333322330','.1340334330.','.1222033320.','.1202233220.','.1222202201.','..12120001..','...0000.....']:
  ['............','.....04.....','...00320....','..02432240..','..023440320.','.0234223210.','.0242104210.','.0232324210.','..012213210.','..00111000..','....000.....'];
 for(const [y,row] of rows.entries())for(const [x,v] of [...row].entries())if(v!=='.'){c.fillStyle=colors[+v];c.fillRect(4+x*2,5+y*2,2,2)}
 return true;
}

const QC_STONECUTTER=9000,QC_SMOOTH_STONE=9001;
const qcSmoothTile=312;
T[QC_SMOOTH_STONE]=[qcSmoothTile,qcSmoothTile,qcSmoothTile];COL[qcSmoothTile]='#a1a4a6';
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 // The same tile is cropped by stair/slab faces; avoid a dark full-block frame.
 const grain=(x*41+y*23+x*y*7)%37, patch=(Math.floor(x/4)+Math.floor(y/3)*3)%6;
 cx.fillStyle=grain<3?'#9da2a4':grain>33?'#b1b5b7':patch===0?'#a4a9ab':patch===3?'#aab0b2':'#a7acae';
 cx.fillRect(qcSmoothTile*16+x,y,1,1);
}
tex.needsUpdate=true;
qcNameItem(QC_SMOOTH_STONE,['Smooth Stone','Гладкий камень','Гладкий камінь','Piedra lisa']);
T[QC_STONECUTTER]=[QF_ANVIL_TOP,T[4][1],T[4][2]];SHAPED.add(QC_STONECUTTER);
qcForgeParts.set(QC_STONECUTTER,[
 [0,0,0,16,7,16,null],[0,7,0,16,9,16,QF_ANVIL_TOP],
 [2,9,7,14,10,9,QF_ANVIL_SIDE],[4,10,7,12,14,9,QF_ANVIL_TOP],
 [6,14,7,10,16,9,QF_ANVIL_TOP],[3,11,7,4,13,9,QF_ANVIL_TOP],[12,11,7,13,13,9,QF_ANVIL_TOP]
]);
qcNameItem(QC_STONECUTTER,['Stonecutter','Камнерез','Каменеріз','Cortapiedras']);
QC_PICK_BLOCKS.add(QC_STONECUTTER);QC_PICK_BLOCKS.add(QC_SMOOTH_STONE);
qcStoneCatalog.push(QC_STONECUTTER,QC_SMOOTH_STONE);
for(const [base,lower,names] of [
 [3,9013,['Stone Slab','Каменная плита','Кам’яна плита','Losa de piedra']],
 [QC_SMOOTH_STONE,9002,['Smooth Stone Slab','Плита из гладкого камня','Плита з гладкого каменю','Losa de piedra lisa']]
]){
 const upper=lower+1;
 SLABS.push([lower,upper,base,...names]);qcStoneCatalog.push(lower);
 for(const id of [lower,upper]){T[id]=T[base];SHAPED.add(id);SLAB_VARIANTS.set(id,{lower,upper,block:base,top:id===upper});qcNameItem(id,names)}
}
const qcSmoothStair=9004,qcSmoothWall=9012;
for(let i=0;i<8;i++){
 const id=qcSmoothStair+i;T[id]=T[QC_SMOOTH_STONE];SHAPED.add(id);
 qcStairs.set(id,{block:QC_SMOOTH_STONE,stairs:qcSmoothStair,dir:i%4,top:i>=4});
 qcNameItem(id,['Smooth Stone Stairs','Ступеньки из гладкого камня','Сходи з гладкого каменю','Escaleras de piedra lisa']);
}
T[qcSmoothWall]=T[QC_SMOOTH_STONE];SHAPED.add(qcSmoothWall);
qcWalls.set(qcSmoothWall,{block:QC_SMOOTH_STONE});
qcNameItem(qcSmoothWall,['Smooth Stone Wall','Ограда из гладкого камня','Огорожа з гладкого каменю','Muro de piedra lisa']);
qcStoneCatalog.push(qcSmoothStair,qcSmoothWall);
qcStoneRecipes.push({out:qcSmoothStair,n:4,req:[[QC_SMOOTH_STONE,6]]},{out:qcSmoothWall,n:6,req:[[QC_SMOOTH_STONE,6]]});

const QC15_LECTERN=15340,QC15_SMOKER=15341,QC15_BLAST_FURNACE=15342,QC15_COAL_BLOCK=15343;
const qc15LecternWood=[2*TILES,2*TILES+1,2*TILES+1];
const qc15LecternPages=[2*TILES+2,2*TILES+3,2*TILES+3];
function qc15PaintLecternArt(){
 const wood=['#a57745','#b88a53','#97683b','#c39358','#a67b47'];
 for(const [tile,owner] of [...new Set(qc15LecternWood)].map(n=>[n,'lectern/wood']).concat([...new Set(qc15LecternPages)].map(n=>[n,'lectern/book']))){
  qcAtlasClaim(tile,owner);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   let color;
   if(tile===qc15LecternWood[0]){
    const seam=x===1||x===14||y===2||y===13;
    color=seam?'#704722':wood[(Math.floor(x/3)+Math.floor((x+y)/8))%wood.length];
   }else if(tile===qc15LecternWood[1]){
    const brass=(x===3||x===12)&&(y===2||y===13),edge=y===2||y===13;
    color=brass?'#dcb573':edge?'#68421f':wood[(Math.floor(y/2)+((x*7+y*11)%17<2?1:0))%wood.length];
   }else if(tile===qc15LecternPages[0]){
    const spine=x===7||x===8,line=(y===5||y===7||y===9)&&x>=4&&x<=11;
    color=spine?'#a88c65':line?'#9d8768':(x+y*5)%13===0?'#e2cfa4':'#f7edcf';
    if(x===10&&y>=10&&y<=13)color='#972b34';
   }else color=y%3===0?'#d6bc90':'#f1e2ba';
   cx.fillStyle=color;cx.fillRect(qcAtlasTileX(tile)+x,qcAtlasPixelY(tile)+y,1,1);
  }
 }
}
qc15PaintLecternArt();
// The third atlas row contains built-in art; the second stays reserved for packs.
const qc15SmokerArt=[4,5,6,7].map(slot=>2*TILES+slot);
const qc15BlastArt=[8,9,10,11].map(slot=>2*TILES+slot);
function qc15PaintFurnaceArt(){
 const wood=['#503124','#62402c','#745035','#855c3c','#986b48'];
 const steel=['#58656c','#69787e','#7b898e','#87959a','#9dacaf'];
 for(const [metal,tiles] of [[false,qc15SmokerArt],[true,qc15BlastArt]]){
  for(const [face,tile] of tiles.entries()){
   qcAtlasClaim(tile,(metal?'blast-furnace/':'smoker/')+['top','front','base','active'][face]);
   COL[tile]=metal?'#76868b':'#684632';
   const front=face===1||face===3,lit=face===3,top=face===0;
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const noise=(x*17+y*23+x*y*7)%19;
    const edge=Math.min(x,15-x,y,15-y);
    let color;
    if(metal){
     color=steel[noise<3?1:noise>16?3:2];
     if(edge===0)color=(x===15||y===15)?'#39454b':'#a1afb2';
     if((x===2||x===13)&&(y===2||y===13))color='#ced8d6';
     if((x===2||x===13)&&(y===3||y===14))color='#425156';
     if(top&&!front&&x>=4&&x<=11&&y>=4&&y<=11)
      color=(x===4||x===11||y===4||y===11)?'#45555c':(x+y)%5===0?'#9aa9ac':'#64747b';
     if(!top&&!front&&y>=5&&y<=10&&x>=4&&x<=11)
      color=y%2?'#566268':'#8f9ba0';
     if(front){
      if(x>=3&&x<=12&&(y===5||y===6))color=y===5?'#435158':'#a4b0b1';
      if(x>=3&&x<=12&&y>=7&&y<=12){
       const rim=y===7||y===12||x===3||x===12;
       color=rim?(y===12?'#a8b2b4':'#333e45'):'#202329';
       if(lit&&!rim){const depth=(x*2+y*3)%7;color=y===8?'#743122':y===9?(depth<2?'#f46b2c':'#ad3c22'):depth<3?'#ffe19a':'#ff963a'}
       else if(!rim&&y===11&&noise>9)color='#4c3933';
      }
     }
    }else{
     const grain=(Math.floor(x/3)+(noise<3?1:0))%wood.length;
     color=wood[grain];
     if(edge===0||x===1||x===14)color=edge?'#39271e':'#261c16';
     if(y===2||y===13)color='#342923';
     if((y===2||y===13)&&(x===2||x===13))color='#9a7963';
     if(top&&x>=3&&x<=12&&y>=3&&y<=12)
      color=x===3||x===12||y===3||y===12?'#a48054':(x===6||x===10)?'#493120':wood[(Math.floor(y/3)+(noise<4?1:0))%wood.length];
     if(front&&x>=3&&x<=12&&y>=4&&y<=11){
      const rim=x===3||x===12||y===4||y===11;
      color=rim?(y===11?'#927257':'#4e4036'):'#241e1a';
      if(!rim&&(y===6||y===8||y===10))color=(x===5||x===10)?'#b2997e':'#796759';
      else if(lit&&!rim&&y>=7){const ember=(x*7+y*3)%9;color=ember<3?'#ec723d':ember<6?'#b54b30':'#6c3024'}
      else if(!lit&&!rim&&y===9&&noise>15)color='#7a402b';
     }
    }
    cx.fillStyle=color;cx.fillRect(qcAtlasTileX(tile)+x,qcAtlasPixelY(tile)+y,1,1);
   }
  }
 }
}
qc15PaintFurnaceArt();
const qc15Furnaces=new Map();
let qc15FuelChoice=0,qc15FuelStatus=null;
const qc15SmokerOutputs=new Set([105,342,QC_BAKED_POTATO,QC_DRIED_KELP,QC_SOUP,...qcMeatCooked.values()]);
const qc15MetalOutputs=new Set([31,32,33,QC_COPPER_INGOT,QC_NETHERITE_SCRAP]);
const qc15Logs=[...new Set([8,19,21,100,254,QC_END_LOG,...QC_WOOD14_VARIANTS.map(r=>r[0]),...qcWood14All])].filter(id=>T[id]);
const qc15Planks=[4,20,22,101,251,252,253,QC_BAMBOO_PLANKS,QC_END_PLANKS];
const qc15FuelValues=new Map([[QC_LAVA_BUCKET,100],[QC15_COAL_BLOCK,80],[33,8],[QC_CHARCOAL,8],...[...qc15Planks,...qc15Logs].map(id=>[id,1])]);
for(const [id,tiles,names] of [
 [QC15_LECTERN,qc15LecternWood,['Lectern','Кафедра','Кафедра','Atril']],
 [QC15_SMOKER,qc15SmokerArt.slice(0,3),['Smoker','Коптильня','Коптильня','Ahumador']],
 [QC15_BLAST_FURNACE,qc15BlastArt.slice(0,3),['Blast Furnace','Плавильня','Плавильня','Alto horno']],
 [QC15_COAL_BLOCK,[508,508,508],['Block of Coal','Угольный блок','Вугільний блок','Bloque de carbón']]
]){T[id]=tiles;qcNameItem(id,names)}
COL[508]='#242528';for(let y=0;y<16;y++)for(let x=0;x<16;x++){const n=(x*17+y*37+x*y*3)%19;cx.fillStyle=n<3?'#16171a':n<13?'#27292d':n<17?'#35363b':'#46484a';cx.fillRect(508*16+x,y,1,1)}tex.needsUpdate=true;
SHAPED.add(QC15_LECTERN);QC_AXE_BLOCKS.add(QC15_LECTERN);
for(const id of [QC15_COAL_BLOCK,QC15_SMOKER,QC15_BLAST_FURNACE])QC_PICK_BLOCKS.add(id);
function qc15IsFurnace(id){return id===30||id===QC15_SMOKER||id===QC15_BLAST_FURNACE}
function qc15KitchenRecipe(r,pos){
 if(!pos||!r.furnace)return false;
 const id=get(...pos);
 return id===30||id===QC15_SMOKER&&qc15SmokerOutputs.has(r.out)||id===QC15_BLAST_FURNACE&&qc15MetalOutputs.has(r.out);
}
function qc15FurnaceKey(pos){return pos&&inside(...pos)?idx(...pos):-1}
function qc15KitchenInputs(r){return r.req.slice(0,-1)}
function qc15KitchenTake(id,qty){
 while(qty>0){const n=Math.min(qty,qcStackList(id)[0]||0);if(!n)return;qcTakeInvStack(id,0,n);qty-=n;}
}
function qc15FuelFor(state){if(state.fuel)return 0;if(qc15FuelChoice)return P.inv[qc15FuelChoice]>0?qc15FuelChoice:-1;return [...qc15FuelValues.keys()].reverse().find(id=>P.inv[id]>0)??-1;}
function qc15QueueSmelt(r,pos){
 if(!qc15KitchenRecipe(r,pos))return;
 const k=qc15FurnaceKey(pos),state=qc15Furnaces.get(k)||{fuel:0,job:null};
 if(state.job)return;
 const fuel=gameMode==='survival'?qc15FuelFor(state):0,needs=qc15KitchenInputs(r);
 if(fuel<0||gameMode==='survival'&&needs.some(([id,n])=>(P.inv[id]||0)<n+(fuel===id?1:0)))return;
 if(gameMode==='survival'){
  for(const [id,n] of needs)qc15KitchenTake(id,n);
  if(fuel){qc15KitchenTake(fuel,1);state.fuel=qc15FuelValues.get(fuel);if(fuel===QC_LAVA_BUCKET)giveToHotbar(QC_BUCKET)}
  state.fuel--;
 }
 state.job={input:needs[0][0],out:r.out,count:r.n,spent:gameMode==='survival'?needs:[],time:get(...pos)===30?4:2};
 qc15Furnaces.set(k,state);lightFurnace(pos);dirty=true;save();renderBar();openInv(true);sfx('craft');
}
function qc15KitchenUpdate(dt){
 for(const [k,state] of qc15Furnaces){
  if(!state.job)continue;
  const x=k%N,y=qcIndexY(k),z=(k/N|0)%N;
  if(!qc15IsFurnace(get(x,y,z))){qc15Furnaces.delete(k);continue}
  if((state.job.time-=dt)>0)continue;
  const job=state.job;state.job=null;if(!state.fuel)qc15Furnaces.delete(k);
  spawnDrop(x+.5,y+.82,z+.5,job.out,0,1.2,0,.20,job.count);dirty=true;save();
  if(atFurnace&&furnacePos&&idx(...furnacePos)===k&&!$('inv').classList.contains('hide'))openInv(true);
 }
 if(qc15FuelStatus?.isConnected){
  const f=qc15Furnaces.get(qc15FurnaceKey(furnacePos));
  const msg=f?.job?qc13Text('Cooking','Готовится','Готується','Cocinando')+' '+f.job.time.toFixed(1)+'s':
   qc13Text('Fuel remaining','Остаток топлива','Залишок палива','Combustible restante')+': '+(f?.fuel||0);
  if(qc15FuelStatus.textContent!==msg)qc15FuelStatus.textContent=msg;
 }
}
function qc15KitchenHeader(g,names){
 const header=document.createElement('div'),select=document.createElement('select');
 select.style.maxWidth='100%';select.style.minHeight='38px';
 select.setAttribute('aria-label',qc13Text('Fuel','Топливо','Паливо','Combustible'));
 for(const [id,n] of [[0,0],...qc15FuelValues])if(!id||P.inv[id]>0||id===qc15FuelChoice){
  const o=document.createElement('option');o.value=id;o.textContent=id?names[id]+' ('+n+')':qc13Text('Auto fuel','Топливо: авто','Паливо: авто','Combustible: auto');select.append(o);
 }
 select.value=qc15FuelChoice;select.onchange=()=>{qc15FuelChoice=Number(select.value);openInv(true)};
 qc15FuelStatus=document.createElement('p');header.append(select,qc15FuelStatus);g.append(header);qc15KitchenUpdate(0);
}
function qc15BlockRemoved(k,was,x,y,z){
 if(qc15IsFurnace(was)){
  const state=qc15Furnaces.get(k);qc15Furnaces.delete(k);
  for(const [id,n] of state?.job?.spent||[])spawnDrop(x+.5,y+.35,z+.5,id,0,1.2,0,.2,n);
 }
 if(was===QC15_LECTERN){const r=qc15Lecterns.get(k);qc15Lecterns.delete(k);if(r)spawnDrop(x+.5,y+.35,z+.5,r.id,0,1.2,0,.2,1,r.wear?[r.wear]:undefined)}
}
function qc15RefreshLecternArt([x,y,z]){
 qcRSLecternChanged([x,y,z]);
 qc15MarkMeshCell(x,z);
 if(playing&&!qcWorldLoading)qc15PatchInteractiveMesh(x,y,z);
}
function qc15UseLectern(pos,id){
 const k=idx(...pos),r=qc15Lecterns.get(k);
 if(r){
  if(sneakDown()){
   if(giveToHotbar(r.id,1,r.wear?[r.wear]:undefined,false)){qc15Lecterns.delete(k);qc15RefreshLecternArt(pos);dirty=true;save();}
   return;
  }
  qcOpenBook(r.id,{...r,redstonePos:pos});return;
 }
 if(!qcBookIs(id)||!P.inv[id])return;
 const slot=qcHeldStack(id),wear=qcBookMeta(qcInvWear[id]?.[qcStackOffset(id,slot)],id);
 if(!qcTakeInvStack(id,slot,1))return;
 qc15Lecterns.set(k,{id,wear});qc15RefreshLecternArt(pos);renderBar();dirty=true;save();
}
qc16StationInit();
qcRSInstall();
qcRegisterCampfires();qcRegisterMeats();
qcRegisterQuartz();
const RECIPES=[
 ...qcQuartzRecipes(),
 ...qcRSRecipes(),
 ...qc16StationRecipes(),
 ...qc16TippedRecipes(),
 {out:QC_SNOW_BRICKS,n:4,req:[[55,4]]},
 {out:QC_SHIELD,n:1,req:[[4,6],[31,1]]},
 {out:QC_COMPASS,n:1,req:[[31,4],[QC_REDSTONE_DUST,1]]},
 {out:QC_CLOCK,n:1,req:[[32,4],[QC_REDSTONE_DUST,1]]},
 {out:6,n:1,req:[[QC_CLAY,4]]},
 {out:QC_TURTLE_HELMET,n:1,req:[[QC_TURTLE_SCUTE,5]]},
 {out:QC_STONECUTTER,n:1,req:[[3,3],[31,1]]},
 {out:3,n:1,req:[[23,1],[33,1]],furnace:true},
 {out:QC_SMOOTH_STONE,n:1,req:[[3,1],[33,1]],furnace:true},
 ...qc141FoodRecipes,
 {out:36,n:1,req:[[QC_WET_SPONGE,1],[33,1]],furnace:true},
 {out:QC_POPPED_CHORUS,n:1,req:[[QC_CHORUS_FRUIT,1],[33,1]],furnace:true},
 {out:248,n:4,req:[[QC_POPPED_CHORUS,4]]},
 {out:QC_END_ROD,n:4,req:[[QC_POPPED_CHORUS,1],[301,1]]},
 {out:QC_SANDSTONE,n:1,req:[[5,4]]},
 {out:QC_SMOOTH_SANDSTONE,n:1,req:[[QC_SANDSTONE,1],[33,1]],furnace:true},
 ...qcRawMetalRecipes,
 {out:140,n:1,req:[[QC_INK_SAC,1]]},
 ...qcDeepOres.filter(v=>v[7]).map(v=>({out:v[7],n:1,req:[[v[0],1],[33,1]],furnace:true})),
 {out:QC_DEEPSLATE,n:1,req:[[QC_COBBLED_DEEPSLATE,1],[33,1]],furnace:true},
 {out:QC_CAKE,n:1,req:[[QC_SUGAR,2],[QC_MILK_BUCKET,3],[QC_TABLE_EGG,1]],returns:[QC_BUCKET,3]},
 ...qcConcreteRecipes,
 {out:QC_PEARL_BLOCK,n:1,req:[[QC_PEARLESCENT,9]]},{out:QC_PEARLESCENT,n:9,req:[[QC_PEARL_BLOCK,1]]},
 {out:QC14_NETHERITE_BLOCK,n:1,req:[[QC_NETHERITE_INGOT,9]]},{out:QC_NETHERITE_INGOT,n:9,req:[[QC14_NETHERITE_BLOCK,1]]},
 {out:QC_DRIED_KELP,n:1,req:[[QC_KELP,1],[33,1]],furnace:true},
 {out:QC_DRIED_KELP_BLOCK,n:1,req:[[QC_DRIED_KELP,9]]},{out:QC_DRIED_KELP,n:9,req:[[QC_DRIED_KELP_BLOCK,1]]},
 {out:QC_CAULDRON,n:1,req:[[31,7]]},
 ...QC_LEATHER_ARMOR.map((out,i)=>({out,n:1,req:[[QC_LEATHER,[5,8,7,4][i]]]})),
 {out:QC_COMPOSTER,n:1,req:[[175,7]]},
 {out:323,n:9,req:[[31,1]]},{out:31,n:1,req:[[323,9]]},
 {out:QC14_GOLD_NUGGET,n:9,req:[[32,1]]},{out:32,n:1,req:[[QC14_GOLD_NUGGET,9]]},
 {out:QC14_GOLD_CARROT,n:1,req:[[QC14_GOLD_NUGGET,8],[5504,1]]},

 {out:QC_PAPER,n:3,req:[[77,3]]},
 {out:QC_PLAIN_BOOK,n:1,req:[[QC_PAPER,3],[QC_LEATHER,1]]},
 {out:QC_WRITABLE_BOOK,n:1,req:[[QC_PLAIN_BOOK,1],[94,1]]},
 {out:QC_ITEM_FRAME,n:1,req:[[57,8],[QC_LEATHER,1]]},
 {out:QC_GLOW_FRAME,n:1,req:[[QC_ITEM_FRAME,1],[QC_GLOW_INK_SAC,1]]},
 ...qcFarmBuildRecipes,...qcFoodBuildRecipes,
 {out:39,n:1,req:[[QC_WHEAT,9]]},{out:QC_WHEAT,n:9,req:[[39,1]]},
 {out:QC_GLISTERING_MELON,n:1,req:[[QC_MELON_SLICE,1],[QC14_GOLD_NUGGET,8]]},
 {out:QC_MELON,n:1,req:[[QC_MELON_SLICE,9]]},{out:QC_MELON_SLICE,n:9,req:[[QC_MELON,1]]},
 ...[QC_BEET,QC_CARROT,QC_POTATO,QC_CABBAGE].flatMap((id,i)=>[
  {out:5522+i,n:1,req:[[id,9]]},{out:id,n:9,req:[[5522+i,1]]}
 ]),
 {out:QC_BAKED_POTATO,n:1,req:[[QC_POTATO,1],[33,1]],furnace:true},
 {out:QC_JACK_O_LANTERN,n:1,req:[[QC_CARVED_PUMPKIN,1],[35,1]]},
 {out:QC_ENCHANT_TABLE,n:1,req:[[197,4],[89,2],[QC_TABLE_BOOK_REFERENCE,1]]},
 {out:QC_BOOKSHELF,n:1,req:[[4,6],[QC_TABLE_BOOK_REFERENCE,3]]},
 {out:QC15_LECTERN,n:1,req:[[QC_BOOKSHELF,1],[175,4]]},
 {out:QC15_SMOKER,n:1,req:[[30,1],[8,4]]},
 {out:QC15_BLAST_FURNACE,n:1,req:[[31,5],[30,1],[QC_SMOOTH_STONE,3]]},
 {out:QC15_COAL_BLOCK,n:1,req:[[33,9]]},{out:33,n:9,req:[[QC15_COAL_BLOCK,1]]},
 {out:QC_LAPIS_BLOCK,n:1,req:[[QC_LAPIS,9]]},{out:QC_LAPIS,n:9,req:[[QC_LAPIS_BLOCK,1]]},
 ...QC_PANEL_RECIPES,
 ...qcWood14Recipes,
 ...QC_SIGN_IDS.map((out,i)=>({out,n:3,req:[[QC_SIGN_WOODS[i][0],6],[57,1]]})),
 {out:16,n:1,req:[[QC_WHEAT,3]]},
 {out:QC_REDSTONE_TORCH,n:1,req:[[QC_REDSTONE_DUST,1],[57,1]]},
 {out:QC_REDSTONE_BLOCK,n:1,req:[[QC_REDSTONE_DUST,9]]},
 {out:QC_REDSTONE_DUST,n:9,req:[[QC_REDSTONE_BLOCK,1]]},
 {out:QC_BOTTLE,n:3,req:[[7,3]]},{out:QC_SUGAR,n:1,req:[[77,1]]},{out:QC_BREWER,n:1,req:[[301,1],[23,3]]},
 ...[...QC_BOAT_TYPES].map(([out,[planks]])=>({out,n:1,req:[[planks,5]]})),
 {out:QC_FIREBALL,n:3,req:[[302,1],[98,1],[33,1]]},
 ...qcStoneRecipes,
 {out:QC_IRON_BLOCK,n:1,req:[[31,9]]},{out:31,n:9,req:[[QC_IRON_BLOCK,1]]},
 {out:QC_DIAMOND_BLOCK,n:1,req:[[89,9]]},{out:89,n:9,req:[[QC_DIAMOND_BLOCK,1]]},
 {out:QC_EMERALD_BLOCK,n:1,req:[[QC_EMERALD,9]]},{out:QC_EMERALD,n:9,req:[[QC_EMERALD_BLOCK,1]]},
 {out:518,n:1,req:[[469,1],[33,1]],furnace:true},

 {out:470,n:1,req:[[518,9]]},{out:518,n:9,req:[[470,1]]},
 {out:478,n:4,req:[[518,1],[57,1],[33,1]]},{out:QC_SOUL_TORCH,n:4,req:[[198,1],[57,1],[33,1]]},
 {out:479,n:1,req:[[450,1],[518,4]]},{out:489,n:1,req:[[518,3]]},
 ...[470,471,472,473].map(id=>({out:id+4,n:1,req:[[id,1],[570,1]]})),
 {out:QC_GOLD_APPLE,n:1,req:[[15,1],[32,8]]},{out:QC_ENCHANTED_APPLE,n:1,req:[[15,1],[454,8]]},
 {out:QC_SLIME_BLOCK,n:1,req:[[571,9]]},{out:571,n:9,req:[[QC_SLIME_BLOCK,1]]},{out:QC_HONEY_BLOCK,n:1,req:[[QC_HONEY_BOTTLE,4]],returns:[QC_BOTTLE,4]},
 {out:QC_HONEYCOMB_BLOCK,n:1,req:[[QC_HONEYCOMB,4]]},
 {out:QC_COARSE_DIRT,n:4,req:[[2,2],[64,2]]},
 {out:467,n:1,req:[[QC_GLOW_DUST,4]]},
 {out:212,n:3,req:[[211,2]]},
 ...QC_WOOL_CARPETS.map((out,i)=>({out,n:3,req:[[QC_BED_WOOL[i],2]]})),
 {out:QC_SPYGLASS,n:1,req:[[349,1],[QC_COPPER_INGOT,2]]},
 {out:450,n:1,req:[[4,8]]},{out:451,n:1,req:[[197,8],[303,1]]},
 {out:453,n:1,req:[[31,7]]},{out:481,n:1,req:[[QC_PAPER,1],[323,1]]},
 {out:143,n:1,req:[[61,1],[33,1]],furnace:true},{out:145,n:1,req:[[QC_CACTUS_FLOWER,1]]},
 {out:47,n:2,req:[[QC_SUNFLOWER,1]]},
 ...QC_DYE_FLOWERS.map(([flower,out])=>({out,n:1,req:[[flower,1]]})),
 {out:141,n:2,req:[[140,1],[405,1]]},{out:142,n:2,req:[[46,1],[47,1]]},
 {out:143,n:2,req:[[47,1],[406,1]]},{out:144,n:2,req:[[46,1],[406,1]]},
 {out:145,n:2,req:[[46,1],[405,1]]},{out:146,n:2,req:[[142,1],[140,1]]},
 {out:147,n:2,req:[[406,1],[144,1]]},{out:148,n:2,req:[[406,1],[405,1]]},
 {out:149,n:2,req:[[140,1],[141,1]]},{out:150,n:2,req:[[143,1],[405,1]]},
 {out:405,n:1,req:[[82,1]]},{out:406,n:1,req:[[91,1]]},
 {out:QC_CLEAR_PANE,n:16,req:[[7,6]]},
 {out:QC_IRON_BARS,n:16,req:[[31,6]]},
 ...QC_GLASS_PALETTE.slice(0,-1).flatMap(([,dye],i)=>[
  {out:410+i,n:8,req:[[7,8],[dye,1]]},
  {out:426+i,n:16,req:[[410+i,6]]},
  {out:426+i,n:8,req:[[QC_CLEAR_PANE,8],[dye,1]]}
 ]),

 {out:7,n:1,req:[[5,1],[33,1]],furnace:true},
 {out:QC_BUCKET,n:1,req:[[31,3]]},
 ...qc15Logs.map(log=>({out:QC_CHARCOAL,n:1,req:[[log,1],[33,1]],furnace:true})),
 {out:35,n:4,req:[[57,1],[QC_CHARCOAL,1]]},

 ...[4,20,22,101].map(w=>({out:QC_BOWL,n:4,req:[[w,3]]})),
 {out:QC_STEW,n:1,req:[[QC_BOWL,1],[255,1],[158,1]]},
 {out:QC_SOUP,n:1,req:[[QC_BOWL,1],[341,1],[33,1]],furnace:true},
 ...[...QC_BEDS].map(([out,v])=>[4,20,22,101].map(plank=>({out,n:1,req:[[plank,3],[v.wool,3]]}))).flat(),

 {out:340,n:1,req:[[57,3],[96,2]]},{out:342,n:1,req:[[341,1],[33,1]],furnace:true},
 ...QC_TOOL_RECIPES.filter(r=>!QC_NETHERITE_ARMOR.includes(r.out)&&QC_TOOL_BY_ID.get(r.out)?.tier!==5),
 {out:454,n:1,req:[[32,9]]},{out:32,n:9,req:[[454,1]]},
 {out:302,n:2,req:[[301,1]]},{out:303,n:1,req:[[300,1],[302,1]]},
 {out:304,n:1,req:[[7,7],[303,1],[302,1]]},
 {out:251,n:4,req:[[203,1]]},{out:252,n:4,req:[[204,1]]},{out:253,n:4,req:[[243,1]]},

 {out:QC_TRAPPED_CHEST,n:1,req:[[QC_CHEST,1],[31,1],[QC_REDSTONE_DUST,1]]},{out:QC_BARREL,n:1,req:[[4,6],[175,2]]},{out:220,n:1,req:[[4,8],[33,1]]},{out:221,n:1,req:[[4,8],[89,1]]},{out:323,n:9,req:[[31,1]]},
 {out:222,n:1,req:[[323,8],[35,1]]},{out:224,n:1,req:[[323,8],[35,1],[198,1]]},
 {out:320,n:1,req:[[33,4],[46,1],[57,1]]},{out:321,n:1,req:[[33,4],[47,1],[23,1]]},
 {out:322,n:1,req:[[33,4],[85,1],[32,1]]},
 {out:QC_BAMBOO_BLOCK,n:1,req:[[102,9]]},
 {out:QC_BAMBOO_PLANKS,n:2,req:[[QC_BAMBOO_BLOCK,1]]},
 {out:QC_BAMBOO_STAIRS,n:4,req:[[QC_BAMBOO_PLANKS,6]]},
 {out:QC_BAMBOO_FENCE,n:3,req:[[QC_BAMBOO_PLANKS,4],[57,2]]},
 {out:QC_BAMBOO_GATE,n:1,req:[[QC_BAMBOO_PLANKS,2],[57,4]]},
 ...SLABS.map(([out,,block])=>({out,n:6,req:[[block,3]]})),
 ...QC_GOLD_ARMOR.map((out,i)=>({out,n:1,req:[[32,QC_GOLD_ARMOR_COST[i]]]})),
 {out:65,n:1,req:[[31,5]]},{out:66,n:1,req:[[31,8]]},{out:67,n:1,req:[[31,7]]},{out:68,n:1,req:[[31,4]]},
 {out:78,n:1,req:[[5,4],[33,4]]},{out:79,n:1,req:[[31,1],[95,1]]},
 {out:214,n:1,req:[[56,9]]},{out:82,n:3,req:[[86,1]]},{out:55,n:1,req:[[84,4]]},{out:56,n:1,req:[[85,4]]},{out:83,n:2,req:[[84,2]]},
 {out:96,n:2,req:[[38,1]]},{out:96,n:1,req:[[94,1]]},{out:92,n:1,req:[[96,3],[57,3]]},{out:93,n:3,req:[[94,1],[95,1],[31,1]]},
 {out:78,n:1,req:[[98,4],[5,4]]},{out:99,n:1,req:[[86,4]]},
 {out:4,n:4,req:[[8,1]]},
 {out:20,n:4,req:[[19,1]]},
 {out:22,n:4,req:[[21,1]]},
 {out:29,n:1,req:[[4,4]]},
 {out:30,n:1,req:[[23,8]]},



 {out:31,n:1,req:[[25,1],[33,1]],furnace:true},
 {out:32,n:1,req:[[26,1],[33,1]],furnace:true},
 {out:35,n:4,req:[[57,1],[33,1]]},
 {out:37,n:1,req:[[31,2]]},

 {out:49,n:4,req:[[4,6]]},
 {out:50,n:6,req:[[23,3]]},
 {out:53,n:4,req:[[4,4]]},
 {out:54,n:2,req:[[4,2]]},
 {out:46,n:1,req:[[44,1]]},
 {out:47,n:1,req:[[45,1]]},
 {out:57,n:4,req:[[4,2]]},
 {out:58,n:3,req:[[4,6]]},
 {out:59,n:3,req:[[20,6]]},
 {out:60,n:3,req:[[22,6]]},
 {out:40,n:1,req:[[38,1],[46,1]]},
 {out:41,n:1,req:[[38,1],[47,1]]},{out:105,n:1,req:[[17,1],[33,1]],furnace:true},
 {out:101,n:4,req:[[100,1]]},{out:111,n:4,req:[[101,4]]},{out:112,n:2,req:[[101,2]]},{out:113,n:3,req:[[101,6]]},...dyeRecipes,
 {out:42,n:1,req:[[38,1],[406,1]]},
 ...qcCampfireRecipes(),...qcMeatRecipes(),
 {out:QC_COPPER_NUGGET,n:9,req:[[QC_COPPER_INGOT,1]]},{out:QC_COPPER_INGOT,n:1,req:[[QC_COPPER_NUGGET,9]]}, {out:227,n:1,req:[[349,4]]},
 // Append only: multiplayer sends the recipe index.
 ...qcWoodStairRecipes
];
{
 const oakLabels=[
  [[4],['Oak Planks','Дубовые доски','Дубові дошки','Tablones de roble']],
  [[8],['Oak Log','Дубовое бревно','Дубова колода','Tronco de roble']],
  [[49,...[...qcStairs].filter(([,v])=>v.block===4).map(([id])=>id)],['Oak Stairs','Дубовые ступени','Дубові сходи','Escaleras de roble']],
  [[...SLAB_VARIANTS].filter(([,v])=>v.block===4).map(([id])=>id),['Oak Slab','Дубовая плита','Дубова плита','Losa de roble']],
  [[53],['Oak Fence','Дубовый забор','Дубовий паркан','Valla de roble']],
  [[54,GATE.get(54)].filter(Number.isInteger),['Oak Fence Gate','Дубовая калитка','Дубова хвіртка','Puerta de valla de roble']],
  [[58,DOOR_OPEN.get(58)].filter(Number.isInteger),['Oak Door','Дубовая дверь','Дубові двері','Puerta de roble']]
 ];
 for(const [ids,labels] of oakLabels)for(const id of ids)qcNameItem(id,labels);
}
const STACK_SIZE=64, QC_INVENTORY_CAP=36;
const QC_STACK_SINGLES=new Set([QC_WITHER_POTION,QC_WEAKNESS_POTION,QC_LEAP_POTION,QC_SPYGLASS,QC_AWKWARD,QC_HEAL_POTION,QC_SWIFT_POTION,QC_FIRE_POTION,QC_NIGHT_POTION,QC_POWER_POTION,QC_POISON_POTION,QC_FREEZE_POTION,QC_REGEN_POTION,QC_ABSORB_POTION,QC_RESIST_POTION,...QC_STRONG_POTIONS.keys(),...QC_SPLASH_POTIONS.keys(),...QC16_LINGERING.keys()]);
const QC_STACK_FILLED_VESSELS=new Set([
 QC_WATER_BUCKET,QC_LAVA_BUCKET,QC_PEARL_BUCKET,QC_MILK_BUCKET,
 QC_HONEY_BOTTLE,QC_WATER_FLASK,QC_PEARL_FLASK,QC_DRAGON_FLASK,QC_LAVA_FLASK,...qcCauldronFlaskDyes.keys()
]);
// Snowball, Ice Shard, Ender Pearl, Eye of Ender and the ordinary chicken egg.
const QC_STACK_SMALL_AMMO=new Set([84,85,300,303,QC_TABLE_EGG]);
function qcStackLimit(id){
 if(QC_STACK_SMALL_AMMO.has(id))return 16;
 if(qcBookIs(id)||id===QC16_MAP)return 1;
 return QC_STACK_FILLED_VESSELS.has(id)||QC_STACK_SINGLES.has(id)||QC_ENCHANT_BOOKS.has(id)||qcGearMax(id)?1:STACK_SIZE;
}
// Keep aggregate counts for legacy recipes and saves, and remember the real stack boundaries separately.
let qcStackState=new Map(),qcHotStackRefs=[],qcOffHand=null,qcOffUse=false,qcShieldUse=null,qcCompassSpawn=null;
const qcOffLabel=()=>qc13Text('Off hand','Левая рука','Ліва рука','Mano secundaria');
const qcHandItem=off=>(off?qcOffHand?.[0]:hotbar[activeSlot])||0;
const qcHandIndex=(off,id)=>off?(qcOffHand?.[0]===id?qcOffHand[1]:0):(hotbar[activeSlot]===id?qcHotStackRefs[activeSlot]?.[1]??0:0);
const qcSameStack=(a,b)=>!!a&&!!b&&a[0]===b[0]&&a[1]===b[1];
function qcWithOffHand(off,fn){const old=qcOffUse;qcOffUse=off;try{return fn()}finally{qcOffUse=old}}
function qcApplyOffHandSwap(slot=activeSlot){
 qcSyncHotStacks();
 if(gameMode==='spectator'||!Number.isInteger(slot)||slot<0||slot>=hotbar.length)return false;
 const old=qcHotStackRefs[slot]||null;qcHotStackRefs[slot]=qcOffHand;hotbar[slot]=qcOffHand?.[0]||0;qcOffHand=old;
 qcShieldUse=null;qcBowCancel();qcTridentCancel();dirty=true;renderBar();save();haptic();
 if(qcInventoryOpen())qcRefreshInventorySelection();return true;
}
function qcSwapOffHand(){
 if(!qcLiveInput()||!window.dispatchEvent(new CustomEvent('qc-offhand-request',{cancelable:true,detail:{slot:activeSlot}})))return false;
 return qcApplyOffHandSwap();
}
function qcSetOffHand(id,index){
 if(typeof qc15Action==='function'&&qc15Action('offhand',{bind:true,id,index}))return false;
 qcSyncHotStacks();
 if(id&&!qcStackList(id)[index])return false;
 if(id===QC16_MAP)qc16SurveyStack(index);
 const prev=qcOffHand,slot=id?qcBindingSlot(id,index):-1;
 if(id&&qcSameStack(prev,[id,index]))return true;
 qcOffHand=id?[id,index]:null;
 if(slot>=0){qcHotStackRefs[slot]=prev;hotbar[slot]=prev?.[0]||0}
 qcShieldUse=null;dirty=true;return true;
}
function qcDrawOffSlot(b,inv=false){
 const [id,index]=qcOffHand||[0,0],label=qcOffLabel();
 b.className='qc-offhand-slot';b.title=label;b.setAttribute('aria-label',label+(id?' · '+(tr().items[id]||id):''));
 drawIcon(b,id,true,qcInvWear[id]?.[qcStackOffset(id,index)],qcStackList(id)[index]);
 if(!id)b.textContent='⇄';
 b.style.cssText='position:relative;border:1px solid #acc5de;border-radius:7px;background:#26374acc;color:#d3e7ff;min-width:24px;touch-action:none;flex:none';
 if(inv){
  b.dataset.qcOffTarget='';if(id)qcBindInvSource(b,id,'offhand',-1,index);
  b.onclick=()=>{
   const selected=qcInvSelection,chosen=qcInvSelectionStack;
   if(selected&&qcStackList(selected)[chosen]){
    if(!qcSetOffHand(selected,chosen))return;qcInvSelection=0;
   }else if(id){qcInvSelection=id;qcInvSelectionStack=index}else return;
   renderBar();qcRefreshInventorySelection();save();haptic();
  };
 }else{
  b.style.marginInlineEnd='3px';b.onpointerdown=e=>{e.preventDefault();qcSwapOffHand()};
 }
}
function qcNavigationWorldSpawn(){return qcCustomWorldSpawn||qcCompassSpawn||[N/2+.5,0,N/2+.5]}
function qcUnstableCompassAngle(t){return t*.007+Math.sin(t*.003)*1.6}
function qcCompassAngle(t=performance.now()){
 if(qcDimName!=='overworld')return qcUnstableCompassAngle(t);
 const p=qcNavigationWorldSpawn();
 return Math.atan2(p[0]-P.x,-(p[2]-P.z))+P.yaw;
}
function qcClockAngle(t=performance.now()){
 if(qcDimName!=='overworld')return t*.008+Math.sin(t*.004)*1.7;
 // The gold sun is at the top at noon; the pale moon takes its place at midnight.
 return (qcWorldTick()-6000)*Math.PI*2/QC_DAY_TICKS;
}
let qcCompassNext=0;
function qcUpdateNavigationItems(t){
 if(t<qcCompassNext)return;qcCompassNext=t+33;
 let compass,clock;
 for(const n of document.querySelectorAll('.qc-clock-dial,.qc-compass-needle')){
  const angle=n.classList.contains('qc-clock-dial')?(clock??=qcClockAngle(t)):(compass??=qcCompassAngle(t));
  n.style.transform='translate(-50%,-50%) rotate('+angle+'rad)';
 }
}
function qcShieldBlocking(){
 const h=qcShieldUse;
 return !!h&&qcLiveInput()&&P.hp>0&&gameMode!=='spectator'&&(h.off||h.slot===activeSlot)&&qcHandItem(h.off)===QC_SHIELD&&qcHandIndex(h.off,QC_SHIELD)===h.index;
}
function qcShieldRelease(source){if(qcShieldUse?.source===source)qcShieldUse=null}
const QC_SHIELD_FRONT_DOT=Math.cos(75*Math.PI/180);
function qcShieldFaces(impact,attacker){
 if(!qcShieldBlocking()||!impact&&!attacker)return false;
 // Matter coming in from the sky has no horizontal side to raise the shield at.
 // Projectile velocity points at the player; melee uses the attacker's position.
 const d=impact?.v,enemy=attacker||impact,x=d?-d.x:enemy.x-P.x,z=d?-d.z:enemy.z-P.z;
 const len=Math.hypot(x,z);
 return len>1e-6&&Number.isFinite(len)&&-x*Math.sin(P.yaw)-z*Math.cos(P.yaw)>=len*QC_SHIELD_FRONT_DOT;
}
function qcShieldTryBlock(amt,impact,cause,attacker){
 // A host-validated melee axe strike penetrates immediately; other hits still use normal guard.
 if(cause==='sonic'||cause==='attack'&&impact?.axe===true||!qcShieldFaces(impact,attacker))return false;
 qcWithOffHand(qcShieldUse.off,()=>qcWearItem(QC_SHIELD,Math.max(1,Math.ceil(amt/2))));
 sfx('hit');haptic();return true;
}
function qcRetireStack(id,index){
 if(qcOffHand?.[0]===id){if(qcOffHand[1]===index)qcOffHand=null;else if(qcOffHand[1]>index)qcOffHand[1]--}
 qcHotStackRefs.forEach((ref,i)=>{
  if(ref?.[0]!==id)return;
  if(ref[1]===index){if(hotbar[i]===id)hotbar[i]=0;qcHotStackRefs[i]=null}
  else if(ref[1]>index)ref[1]--;
 });
}
function qcStackList(id){
 const total=Math.max(0,Math.floor(P.inv[id]||0)),cap=qcStackLimit(id);
 let row=qcStackState.get(id);
 if(!row){if(!total)return [];row={n:0,counts:[]};qcStackState.set(id,row)}
 if(row.n===total)return row.counts;
 if(total<row.n){
  let left=row.n-total;
  while(left>0&&row.counts.length){
   const i=row.counts.length-1,count=Math.min(left,row.counts[i]);
   row.counts[i]-=count;left-=count;
   if(!row.counts[i]){row.counts.pop();qcRetireStack(id,i)}
  }
 }else{
  let left=total-row.n;
  // Add to existing non-full stacks without merging or changing their identities.
  for(let i=0;i<row.counts.length&&left&&cap>1;i++){
   const n=Math.min(left,cap-row.counts[i]);row.counts[i]+=n;left-=n;
  }
  while(left>0){const n=Math.min(cap,left);row.counts.push(n);left-=n}
 }
 row.n=total;
 if(!total)qcStackState.delete(id);
 return row.counts;
}
function qcInventoryUsed(){
 let used=0;for(const key of Object.keys(P.inv)){const id=+key;if(P.inv[id]>0&&validItem(id))used+=qcStackList(id).length}
 return used;
}
function qcInventoryRoom(id){
 if(!validItem(id))return 0;
 const cap=qcStackLimit(id),free=Math.max(0,QC_INVENTORY_CAP-qcInventoryUsed());
 return qcStackList(id).reduce((sum,n)=>sum+Math.max(0,cap-n),free*cap);
}
function qcInventoryFull(){showItemToast(qc13Text("Inventory full","Инвентарь заполнен","Інвентар заповнено","Inventario lleno"))}
function qcCreativeAcquire(id,n,reuse=false){
 if(qcCBItem(id)&&!qcCBCanEdit())return false;
 if(typeof qc15Action==='function'&&qc15Action('select',{id,index:0}))return false;
 const added=Math.min(n,qcInventoryRoom(id));
 if(added){
  if(id===QC16_MAP){const map=qc16CaptureMap();qcGearPut(id,added,Array(added).fill(map))}
  P.inv[id]=(P.inv[id]||0)+added;qcStackList(id);return true;
 }
 if(reuse&&P.inv[id]>0)return true;
 qcInventoryFull();return false;
}
function qcStackOffset(id,index){
 if(qcBookIs(id)||id===QC16_MAP)return Math.max(0,index);
 if(qcStackLimit(id)===1)return Math.max(0,index);
 let offset=0,counts=qcStackList(id);for(let i=0;i<index;i++)offset+=counts[i]||0;return offset;
}
function qcSyncHotStacks(){
 qcHotStackRefs.length=hotbar.length;
 const used=new Set();
 if(qcOffHand){
  const id=qcOffHand[0],counts=qcStackList(id);
  // Reconciliation can retire the referenced stack or shift its index.
  if(qcOffHand&&counts[qcOffHand[1]])used.add(id+':'+qcOffHand[1]);else qcOffHand=null;
 }
 // Existing valid bindings win over newly assigned legacy ID-only slots.
 for(let i=0;i<hotbar.length;i++){
  const id=hotbar[i],ref=qcHotStackRefs[i],counts=id?qcStackList(id):[];
  if(!id||ref?.[0]!==id||!counts[ref[1]]||used.has(id+':'+ref[1])){qcHotStackRefs[i]=null;continue}
  used.add(id+':'+ref[1]);
 }
 for(let i=0;i<hotbar.length;i++){
  const id=hotbar[i];if(!id||qcHotStackRefs[i])continue;
  const index=qcStackList(id).findIndex((_,j)=>!used.has(id+':'+j));
  if(index<0){hotbar[i]=0;continue}
  qcHotStackRefs[i]=[id,index];used.add(id+':'+index);
 }
}
function qcHeldStack(id){qcSyncHotStacks();if(qcOffUse&&qcOffHand?.[0]===id)return qcOffHand[1];return hotbar[activeSlot]===id?qcHotStackRefs[activeSlot]?.[1]??0:0}
function qcBindingSlot(id,index){return qcHotStackRefs.findIndex(ref=>ref?.[0]===id&&ref[1]===index)}
function qcSetHotStack(slot,id,index=0,swap=true){
 if(typeof qc15Action==='function'&&qc15Action('select',{slot,id,index}))return false;
 qcSyncHotStacks();if(!qcStackList(id)[index])return false;
 if(id===QC16_MAP)qc16SurveyStack(index);
 const from=qcBindingSlot(id,index);
 if(from===slot)return true;
 const old=qcHotStackRefs[slot];
 if(qcSameStack(qcOffHand,[id,index]))qcOffHand=swap?old:null;
 if(from>=0){hotbar[from]=swap?(old?.[0]||0):0;qcHotStackRefs[from]=swap?old:null}
 hotbar[slot]=id;qcHotStackRefs[slot]=[id,index];return true;
}
function qcTakeInvStack(id,index,n){
 const counts=qcStackList(id);n=Math.max(0,Math.min(n,counts[index]||0));
 if(!n)return [];
 const wear=qcGearTake(id,n,qcStackOffset(id,index));
 counts[index]-=n;P.inv[id]-=n;
 const row=qcStackState.get(id);if(row)row.n=P.inv[id];
 if(!counts[index]){counts.splice(index,1);qcRetireStack(id,index)}
 if(!P.inv[id]){delete P.inv[id];qcStackState.delete(id)}
 return wear;
}
function qcUnusedStack(id,last=false){
 qcSyncHotStacks();const counts=qcStackList(id);
 if(last){for(let i=counts.length-1;i>=0;i--)if(qcBindingSlot(id,i)<0&&!qcSameStack(qcOffHand,[id,i]))return i}
 else{for(let i=0;i<counts.length;i++)if(qcBindingSlot(id,i)<0&&!qcSameStack(qcOffHand,[id,i]))return i}
 return -1;
}
function qcStackInventoryRows(){
 return Object.entries(P.inv).filter(([id,n])=>n>0&&validItem(+id)).flatMap(([id])=>qcStackList(+id).map((n,i)=>[+id,i,n]));
}
function qcStackSave(){
 qcSyncHotStacks();
 for(const id of [...qcStackState.keys()])qcStackList(id);
 return [...qcStackState].filter(([,r])=>r.counts.length>0).map(([id,r])=>[id,r.counts.slice()]);
}
function qcLoadStacks(s){
 qcStackState=new Map();qcHotStackRefs=[];qcOffHand=null;
 for(const value of Array.isArray(s?.invStacks)?s.invStacks.slice(0,2400):[]){
  if(!Array.isArray(value))continue;
  const [id,counts]=value,total=P.inv[id],cap=qcStackLimit(id);
  if(!validItem(id)||!total||!Array.isArray(counts)||counts.length>total||counts.some(n=>!Number.isInteger(n)||n<1||n>cap)||counts.reduce((a,b)=>a+b,0)!==total)continue;
  qcStackState.set(id,{n:total,counts:counts.slice()});
 }
 for(const [i,r] of (Array.isArray(s?.hotStacks)?s.hotStacks:[]).slice(0,hotbar.length).entries()){
  if(Array.isArray(r)&&r[0]===hotbar[i]&&Number.isInteger(r[1])&&r[1]>=0)qcHotStackRefs[i]=r.slice(0,2);
 }
 const off=s?.qcOffHand;
 if(Array.isArray(off)&&off.length===2&&validItem(off[0])&&Number.isInteger(off[1])&&off[1]>=0&&qcStackList(off[0])[off[1]])qcOffHand=off.slice();
 qcSyncHotStacks();
}
qcNameItem(LAVA_SOURCE,['Lava Block','Блок лавы','Блок лави','Bloque de lava']);
const foldItemName=s=>String(s??'').toLowerCase().replace(/ё/g,'е').normalize('NFKC').replace(/[’'ʼ`]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function matchCreativeItem(id,query){
 const words=foldItemName(query).split(' ').filter(Boolean);
 const names=['en','ru','uk','es'].map(l=>foldItemName(I18N[l].items[id]));
 if(id===LAVA_SOURCE)names.push(foldItemName('Lava Lava Block Лава Блок лавы Источник лавы Джерело лави Bloque de lava'));
 if(id===QC_RS_QUARTZ)names.push(foldItemName('Незерский кварц Незерський кварц'));
 const book=QC_ENCHANT_BOOKS.get(id);
 if(book){
  names.push(foldItemName('Enchanted Book Enchanted Books Зачарованная книга Зачарованные книги Зачарована книга Зачаровані книги Libro encantado Libros encantados'));
  if(book.key==='flame')names.push(foldItemName('Flame Горящая стрела Полум’я Llama'));
 }
 const haystack=names.join(' ')+' '+id;
 return words.every(word=>haystack.includes(word));
}
function bindTapHold(el,action,holdAllowed=true){
 let press=null,timer=null,ignoreClick=false;
 const clear=()=>{clearTimeout(timer);timer=null;press=null};
 el.onpointerdown=e=>{
  clear();ignoreClick=false;
  if(!holdAllowed||e.pointerType!=='touch'||e.isPrimary===false||e.target.closest?.('.qc-inv-grip'))return;
  press={id:e.pointerId,x:e.clientX,y:e.clientY};
  timer=setTimeout(()=>{if(press&&el.isConnected){ignoreClick=true;clear();action(true)}},430);
 };
 el.onpointermove=e=>{
  if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12){ignoreClick=true;clear()}
 };
 el.onpointerup=clear;
 el.onpointercancel=()=>{ignoreClick=true;clear()};
 el.onclick=e=>{if(ignoreClick){ignoreClick=false;e.preventDefault();return}action(e.ctrlKey===true)};
}
let atTable=false,atFurnace=false,ownedOnly=false,furnacePos=null;
let qcCutPos=null,qcCutSelected=0;
function qcCutOptions(){
 const map=new Map(),add=(base,id,n)=>{
  if(qcMiningProfile(base)[0]!=='pick'&&base!==55&&base!==QC_POLISHED_SNOW&&base!==QC_CHEESE_BLOCK)return;
  if(!map.has(base))map.set(base,[]);
  map.get(base).push([id,n]);
 };
 for(const [id,row] of SLAB_VARIANTS)if(!row.top)add(row.block,id,2);
 for(const [id,row] of qcStairs)if(id===row.stairs)add(row.block,id,1);
 for(const [id,row] of qcWalls)add(row.block,id,1);
 for(const r of qcStoneRecipes){
  const [base,count]=r.req[0];
  if(r.req.length!==1||count!==r.n||base===r.out||!map.has(r.out))continue;
  add(base,r.out,1);
  for(const [id,n] of map.get(r.out))if(!map.get(base)?.some(([other])=>id===other))add(base,id,n);
 }
 return map;
}
function qcRenderStonecutter(){
 const grid=$('craft-grid'),pick=document.createElement('select'),options=qcCutOptions(),surv=gameMode==='survival';
 grid.classList.remove('qc-brew-grid');
 const label=qc13Text('Choose a material','Выбери материал','Вибери матеріал','Elige un material');
 pick.setAttribute('aria-label',label);
 pick.add(new Option(label,'0'));
 const name=id=>tr().items[id]||('#'+id);
 for(const id of [...options.keys()].sort((a,b)=>name(a).localeCompare(name(b),cfg.lang))){
  if(!surv||(P.inv[id]||0)>0)pick.add(new Option(name(id)+(surv?' ×'+P.inv[id]:''),id));
 }
 if(!Array.from(pick.options).some(o=>+o.value===qcCutSelected))qcCutSelected=0;
 pick.value=qcCutSelected;pick.onchange=()=>{qcCutSelected=+pick.value;openInv(true);$('qc-stonecutter-material').focus()};
 pick.id='qc-stonecutter-material';grid.append(pick);
 if(pick.options.length<2){const note=document.createElement('p');note.textContent=qc13Text('Bring a stone building block.','Нужен каменный строительный блок.','Потрібен кам’яний будівельний блок.','Trae un bloque de construcción de piedra.');grid.append(note)}
 const source=qcCutSelected;
 for(const [out,n] of options.get(source)||[]){
  const b=document.createElement('button');b.className='craft-btn';b.dataset.qcCutOutput=out;
  const ic=qcCloneIcon(out);ic.style.cssText='display:inline-block;vertical-align:middle;width:28px;height:28px;margin-right:8px';
  b.append(ic,document.createTextNode(name(out)+' ×'+n));
  b.onclick=()=>{
   if(!qcCutPos||get(...qcCutPos)!==QC_STONECUTTER||gameMode==='spectator'||surv&&!(P.inv[source]>0))return;
   if(surv)qcTakeInvStack(source,0,1);
   giveToHotbar(out,n);qcRememberInventoryItem(out);sfx('craft');dirty=true;renderBar();openInv(true);save();
  };
  grid.append(b);
 }
}
let qcInvSelection=0,qcInvSelectionStack=0;
const qcStackPages={inventory:0,chest:0};
function qcRenderStackPage(grid,total,key,render){
 const size=126,pages=Math.max(1,Math.ceil(total/size)),page=qcStackPages[key]=Math.min(qcStackPages[key],pages-1);
 if(pages>1){
  const nav=document.createElement('div');nav.style.cssText='grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:.5em';
  const step=delta=>{const button=document.createElement('button');button.type='button';button.style.cssText='min-width:2em;padding:.3em;aspect-ratio:auto';button.disabled=delta<0?!page:page>=pages-1;button.textContent=delta<0?'‹':'›';button.onclick=()=>{qcStackPages[key]=page+delta;key==='chest'?qcRenderChest():openInv(false);grid.scrollTop=0};return button};
  const pageLabel=document.createElement('span');pageLabel.textContent=(page+1)+' / '+pages;
  nav.append(step(-1),pageLabel,step(1));grid.append(nav);
 }
 render(page*size,Math.min(total,(page+1)*size));
}
let qcTrashDesktop=null,qcTrashTouch=null,qcTrashGhost=null,qcTrashDragNo=0,qcInvOver=null;
const qcTrashMime='application/x-qubecraft-inventory';
function qcInventoryOpen(){
 return gameMode!=='spectator'&&!$('inv').classList.contains('hide');
}
function qcTrashOpen(){
 return gameMode==='creative'&&qcInventoryOpen()&&!$('qc-inv-trash').classList.contains('hide');
}
function qcInvHighlight(el){
 if(el===qcInvOver)return;
 qcInvOver?.classList.remove('qc-inv-over','qc-trash-over');
 qcInvOver=el;
 if(el)el.classList.add(el.id==='qc-inv-trash'?'qc-trash-over':'qc-inv-over');
}
function qcClearTrashDrag(){
 qcTrashDesktop=qcTrashTouch=null;
 qcTrashGhost?.remove();qcTrashGhost=null;qcInvHighlight(null);
}
function qcTrashText(){
 const slot=$('qc-inv-trash');
 $('qc-inv-trash-name').textContent=qc13Text('Trash','Корзина','Кошик','Papelera');
 $('qc-inv-trash-tip').textContent=qc13Text('Drag here or select an owned item and tap to delete its whole stack.',
  'Перетащи сюда свой предмет или выбери его и нажми. Удаляется весь стак.',
  'Перетягни сюди свій предмет або вибери його й натисни. Видаляється весь стак.',
  'Arrastra un objeto propio aquí o selecciónalo y toca para borrar su pila.');
 slot.classList.toggle('qc-trash-ready',!!qcInvSelection&&P.inv[qcInvSelection]>0);
}
function qcTrashDelete(id,index=qcInvSelection===id?qcInvSelectionStack:qcHeldStack(id)){
 const count=qcStackList(id)[index]||0;
 if(!qcTrashOpen()||!validItem(id)||count<=0)return false;
 qcTakeInvStack(id,index,count);
 if(id===481)qcTrimTagNames();
 qcInvSelection=0;qcClearTrashDrag();dirty=true;
 renderBar();openInv(false);save();sfx('brk');haptic();
 return true;
}
function qcInvDragAllowed(d){
 if(!qcInventoryOpen()||!d?.el.isConnected||!validItem(d.id))return false;
 if(d.kind==='armor')return !!P.armor[d.id];
 qcSyncHotStacks();
 if(d.kind==='offhand')return qcSameStack(qcOffHand,[d.id,d.index]);
 if(d.kind==='hotbar')return hotbar[d.from]===d.id&&qcHotStackRefs[d.from]?.[1]===d.index;
 return (d.catalog&&gameMode==='creative'&&!ownedOnly)||!!qcStackList(d.id)[d.index];
}
function qcInvDropTarget(d,node){
 if(!qcInvDragAllowed(d))return null;
 const el=node?.closest?.('[data-qc-hot-target], [data-qc-off-target], .qc-armor-slot, #qc-inv-trash, #inv-grid');
 if(!el||!el.isConnected||el.closest('.hide'))return null;
 if(el.id==='qc-inv-trash')return qcTrashOpen()&&d.kind!=='armor'&&qcStackList(d.id)[d.index??qcHeldStack(d.id)]>0?el:null;
 if(el.id==='inv-grid')return ['hotbar','armor','offhand'].includes(d.kind)?el:null;
 if(el.hasAttribute('data-qc-off-target'))return d.kind==='offhand'||d.kind==='armor'?null:el;
 if(el.classList.contains('qc-armor-slot')){
  return d.kind!=='armor'&&QC_GEAR_ARMOR.get(d.id)?.slot===+el.dataset.slot&&!P.armor[d.id]?el:null;
 }
 return d.kind==='hotbar'&&d.from===+el.dataset.qcHotTarget?null:el;
}
function qcFinishInvDrag(d,node){
 const el=qcInvDropTarget(d,node);
 qcClearTrashDrag();
 if(!el)return false;
 const id=d.id;
 if(el.id==='qc-inv-trash')return qcTrashDelete(id,d.index??qcHeldStack(id));
 if(el.id==='inv-grid'){
  if(d.kind==='armor')qcArmorUnequip(id,false);
  else if(d.kind==='offhand')qcSetOffHand(0,0);
  else{hotbar[d.from]=0;qcHotStackRefs[d.from]=null}
 }else{
  let index=d.index??0;
  if(d.catalog){
   if((!(P.inv[id]>0)||d.stack)&&!qcCreativeAcquire(id,d.stack?qcStackLimit(id):1,!d.stack))return false;
   qcStackList(id);
   const free=qcUnusedStack(id,d.stack);
   index=free<0?qcHeldStack(id):free;
  }
  if(el.hasAttribute('data-qc-off-target'))qcSetOffHand(id,index);
  else if(el.classList.contains('qc-armor-slot')){
   qcArmorEquip(id,false,index);
  }else{
   if(d.kind==='armor'){if(!qcArmorUnequip(id,false))return false;index=qcUnusedStack(id,true);if(index<0)index=qcHeldStack(id)}
   qcSetHotStack(+el.dataset.qcHotTarget,id,index);
  }
 }
 const scroll=$('inv-grid').closest('.qc-inv-body').scrollTop;
 qcInvSelection=0;dirty=true;renderBar();openInv(false);$('inv-grid').closest('.qc-inv-body').scrollTop=scroll;save();haptic();
 return true;
}
function qcBindInvSource(el,id,kind='item',from=-1,index=null){
 if(gameMode==='spectator'||!id)return;
 const catalog=kind==='item'&&gameMode==='creative'&&!ownedOnly;
 const data=stack=>({id,el,kind,from,catalog,stack,index:kind==='hotbar'?qcHotStackRefs[from]?.[1]:index});
 el.draggable=kind==='armor'||catalog||P.inv[id]>0;el.classList.toggle('qc-trash-source',el.draggable);
 let blockClickUntil=0;
 el.addEventListener('click',e=>{
  if(performance.now()<blockClickUntil){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 el.ondragstart=e=>{
  const d=data(e.ctrlKey===true);
  if(!qcInvDragAllowed(d)||!e.dataTransfer){e.preventDefault();return}
  qcTrashDesktop={...d,token:String(++qcTrashDragNo)};
  e.dataTransfer.setData(qcTrashMime,qcTrashDesktop.token);e.dataTransfer.effectAllowed='move';
 };
 el.ondragend=qcClearTrashDrag;
 if(kind==='item'&&touch){
  const handle=document.createElement('span');handle.setAttribute('aria-hidden','true');handle.className='qc-inv-grip';handle.textContent='⠿';el.append(handle);
 }
 el.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||e.isPrimary===false||!qcInvDragAllowed(data(false)))return;
  qcClearTrashDrag();
  qcTrashTouch={...data(false),pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  try{el.setPointerCapture(e.pointerId)}catch{}
 });
 el.addEventListener('pointermove',e=>{
  const d=qcTrashTouch;
  if(!d||d.el!==el||d.pointer!==e.pointerId)return;
  if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<10)return;
  if(!d.moved){
   d.moved=true;qcTrashGhost=document.createElement('div');qcTrashGhost.className='qc-trash-ghost';
   qcTrashGhost.append(qcCloneIcon(id));document.body.append(qcTrashGhost);
  }
  qcTrashGhost.style.left=e.clientX+'px';qcTrashGhost.style.top=e.clientY+'px';
  qcInvHighlight(qcInvDropTarget(d,document.elementFromPoint(e.clientX,e.clientY)));
 });
 el.addEventListener('pointerup',e=>{
  const d=qcTrashTouch;
  if(!d||d.el!==el||d.pointer!==e.pointerId)return;
  if(d.moved){
   blockClickUntil=performance.now()+400;
   qcFinishInvDrag(d,document.elementFromPoint(e.clientX,e.clientY));
  }else qcClearTrashDrag();
 });
 el.addEventListener('pointercancel',e=>{if(qcTrashTouch?.el===el&&qcTrashTouch.pointer===e.pointerId)qcClearTrashDrag()});
}
{
 const root=$('inv'),slot=$('qc-inv-trash');
 slot.onclick=()=>{if(qcInvSelection)qcTrashDelete(qcInvSelection)};
 root.addEventListener('dragover',e=>{
  if(!e.dataTransfer?.types.includes(qcTrashMime))return;
  const dest=qcInvDropTarget(qcTrashDesktop,e.target);
  qcInvHighlight(dest);
  if(dest){e.preventDefault();e.dataTransfer.dropEffect='move'}
 });
 root.addEventListener('dragleave',e=>{if(!root.contains(e.relatedTarget))qcInvHighlight(null)});
 root.addEventListener('drop',e=>{
  const d=qcTrashDesktop;
  if(!d||e.dataTransfer?.getData(qcTrashMime)!==d.token)return;
  e.preventDefault();qcFinishInvDrag(d,e.target);
 });
}
function qcNextInventorySlot(){
 const n=qcVisibleSlots();
 for(let d=1;d<n;d++){
  const right=activeSlot+d,left=activeSlot-d;
  if(right<n&&!hotbar[right])return right;
  if(left>=0&&!hotbar[left])return left;
 }
 return -1;
}
function qcRememberInventoryItem(id,index=null,preferActiveEmpty=false){
 qcSyncHotStacks();
 if(index===null){index=qcUnusedStack(id,true);if(index<0)index=qcHeldStack(id)}
 qcInvSelection=id;qcInvSelectionStack=index;
 // A creative catalogue pick goes into the empty hand first. If the same
 // stack is already bound, move that binding rather than aliasing the stack.
 if(preferActiveEmpty&&!hotbar[activeSlot]&&qcSetHotStack(activeSlot,id,index))return;
 if(qcBindingSlot(id,index)>=0||qcSameStack(qcOffHand,[id,index]))return;
 const slot=qcNextInventorySlot();
 if(slot>=0)qcSetHotStack(slot,id,index);
}
function qcRefreshInventorySelection(){
 const wrap=$('qc-inv-hotbar-wrap'),row=$('qc-inv-hotbar'),hint=$('qc-inv-hotbar-hint'),spectate=gameMode==='spectator';
 wrap.classList.toggle('hide',spectate);if(spectate)return;
 qcSyncHotStacks();
 const used=qcInventoryUsed(),badge=$('qc142-bag-count');badge.textContent=used+'/'+QC_INVENTORY_CAP;badge.toggleAttribute('data-full',used>=QC_INVENTORY_CAP);
 badge.title=qc13Text('Used inventory slots','Занято слотов','Зайнято комірок','Ranuras ocupadas');badge.setAttribute('aria-label',badge.title+': '+badge.textContent);
 if(qcInvSelection&&!qcStackList(qcInvSelection)[qcInvSelectionStack])qcInvSelection=0;
 const active=qcInvSelection,known=active&&qcBindingSlot(active,qcInvSelectionStack)>=0;
 qcTrashText();
 const names=tr().items;
 const label=qc13Text('Hotbar','Панель быстрого доступа','Панель швидкого доступу','Barra rápida');
 row.setAttribute('aria-label',label);row.style.setProperty('--qc-inv-slots',qcVisibleSlots());if(row.contains(qcGearTipOwner))qcHideGearTooltip();row.replaceChildren();
 for(const [i,id] of hotbar.slice(0,qcVisibleSlots()).entries()){
  const b=document.createElement('button');b.type='button';const index=qcHotStackRefs[i]?.[1]??0;
  drawIcon(b,id,true,qcInvWear[id]?.[qcStackOffset(id,index)]??qcGearMax(id),qcStackList(id)[index]);
  b.classList.toggle('on',i===activeSlot);b.classList.toggle('qc-target',!!active&&(id!==active||index!==qcInvSelectionStack));
  b.setAttribute('aria-label',label+' '+(i+1)+(id?' · '+(names[id]||id):''));
  const number=document.createElement('small');number.className='qc-inv-number';number.textContent=i+1;b.append(number);
  b.dataset.qcHotTarget=i;qcBindGearTooltip(b,id,qcInvWear[id]?.[qcStackOffset(id,index)]);b.onclick=()=>qcUseInventorySlot(i);qcBindInvSource(b,id,'hotbar',i);row.append(b);
 }
 row.style.setProperty('--qc-inv-slots',qcVisibleSlots()+1);const offButton=document.createElement('button');offButton.type='button';qcDrawOffSlot(offButton,true);row.append(offButton);
 const selectedName=names[active]||String(active);
 hint.textContent=!active?qc13Text('Drag items between slots, or tap a slot to select it.','Перетаскивай предметы между ячейками или нажми на ячейку, чтобы выбрать её.','Перетягуй предмети між комірками або натисни на комірку, щоб вибрати її.','Arrastra objetos entre ranuras o toca una ranura para seleccionarla.'):
  known?qc13Text(selectedName+' · Choose a slot to move it.',selectedName+' · Выбери ячейку для переноса.',selectedName+' · Вибери комірку, щоб перемістити.',selectedName+' · Elige una ranura para moverlo.'):
  qc13Text(selectedName+' · In inventory. Choose a slot to assign it.',selectedName+' · В инвентаре. Выбери ячейку для назначения.',selectedName+' · В інвентарі. Вибери комірку для призначення.',selectedName+' · Está en el inventario. Elige una ranura para asignarlo.');
 for(const b of $('inv-grid').querySelectorAll('[data-qc-inv-item]')){
  const picked=+b.dataset.qcInvItem===active&&(b.dataset.qcStack===undefined||+b.dataset.qcStack===qcInvSelectionStack);
  b.classList.toggle('qc-picked',picked);b.setAttribute('aria-pressed',String(picked));
 }
}
function qcUseInventorySlot(slot){
 if(gameMode==='spectator'||!Number.isInteger(slot)||slot<0||slot>=qcVisibleSlots())return;
 const id=qcInvSelection;
 if(id&&qcStackList(id)[qcInvSelectionStack]){
  qcSetHotStack(slot,id,qcInvSelectionStack);
  qcInvSelection=0;dirty=true;
 }else activeSlot=slot;
 renderBar();qcRefreshInventorySelection();
 if(!$('qc-armor-rack').classList.contains('hide'))qcRenderArmorRack(true);
 save();haptic();
}
function qcCloseLabel(b){b.title=qc13Text('Close','Закрыть','Закрити','Cerrar');b.setAttribute('aria-label',b.title)}
function qcCloseInventory(resume=true){
 if(typeof QC_LOOM!=='undefined'&&qcLoomPos){qcLoomPos=null;atTable=false}
 if(qcCutPos){qcCutPos=null;qcCutSelected=0;atTable=false;}
 if(qcBrewPos){qcBrewPos=qcBrewLive=null;atTable=false;}
 qcHideGearTooltip();qcClearTrashDrag();qcInvSelection=0;$('inv').classList.add('hide');document.activeElement?.blur?.();
 if(resume){playing=true;lock();}
}
const qcCraftRecipesByButton=new WeakMap();
const qcCraftPlanks=[4,20,22,101,251,252,253,QC_BAMBOO_PLANKS,QC_END_PLANKS];
const qcCraftAnyPlanks=new Set([...qc16Stations,QC_BARREL,QC_SHIELD,QC_BOOKSHELF,29,57,...QC_WOOD_ARMOR,220,221,QC_CHARCOAL,...Object.values(QC_TOOL_IDS).map(ids=>ids[0])]);
// Shaped tools require a workbench even if they use four ingredients or fewer.
const qcCraftNeedsTable=r=>QC_TOOL_BY_ID.has(r.out)||r.out===QC_ROD||r.out===92||r.req.reduce((n,[,count])=>n+count,0)>4;
function qcCraftIngredientOptions(r,id){
 return qcNameTagNuggets(r,id)??qcCampfireRecipeOptions(r,id)??(
  (r.out===QC_COMPOSTER||r.out===QC15_LECTERN||r.out===QC_BARREL)&&id===175?QC_COMPOST_SLABS:
  r.out===QC15_SMOKER&&id===8?qc15Logs:r.out===QC_STRING&&id===38?QC_BED_WOOL:
  r.furnace&&id===33?[33,QC_CHARCOAL]:id===4&&qcCraftAnyPlanks.has(r.out)?qcCraftPlanks:[id]);
}
function qcFilterCraft(){
 const input=$('craft-search'),grid=$('craft-grid'),query=input.value.trim();
 if(input.classList.contains('hide'))return;
 let shown=0;
 for(const b of grid.querySelectorAll('button[data-qc-craft-output]')){
  const ids=qcCraftRecipesByButton.get(b);
  if(!ids)continue;
  const match=!query||ids.some(id=>matchCreativeItem(id,query));
  b.classList.toggle('hide',!match);if(match)shown++;
 }
 const status=grid.querySelector('[data-qc-craft-empty]');
 if(status)status.classList.toggle('hide',!query||shown>0);
 const scroller=grid.closest('.qc-inv-body');if(scroller.scrollTop>scroller.scrollHeight-scroller.clientHeight)scroller.scrollTop=0;
}
$('craft-search').addEventListener('input',()=>{$('craft-grid').closest('.qc-inv-body').scrollTop=0;qcFilterCraft()});
function qcCreativeInventoryGroups(creative=true){
 const orderedEquipment=kind=>{
  const row=QC_TOOL_IDS[kind];
  return [row[0],row[1],QC_COPPER_TOOLS[kind],row[2],row[3],row[4],QC_PEARL_TOOLS[kind],row[5]];
 };
 const groups=[
  ['Redstone','Редстоун','Редстоун',[QC_RS_TARGET,QC_RS_LAMP,QC_RS_REPEATER,QC_RS_COMPARATOR,QC_RS_OBSERVER,QC_RS_DROPPER,QC_RS_DISPENSER,QC_RS_PISTON,QC_RS_STICKY,QC_RS_LEVER,QC_RS_BUTTON,...qcRSExtraButtons,QC_RS_WOOD_PLATE,...qcRSExtraPlates,QC_RS_STONE_PLATE,QC_RS_GOLD_PLATE,QC_RS_IRON_PLATE,QC_REDSTONE_BLOCK,...(creative&&qcCBCanEdit()?QC_CB_IDS:[])]],
  ['Copper','Медь','Мідь',QC_COPPER_NAMES.map(x=>x[0])],
  ['Chests','Сундуки','Скрині',[450,451,QC_BARREL,...(typeof QC_TRAPPED_CHEST==='number'?[QC_TRAPPED_CHEST]:[])]],
  ['Books & frames','Книги и рамки','Книги й рамки',[QC_PAPER,QC_LEATHER,QC_PLAIN_BOOK,QC_WRITABLE_BOOK,QC_WRITTEN_BOOK,QC_ITEM_FRAME,QC_GLOW_FRAME,QC16_EMPTY_MAP,QC16_MAP]],
  ['Torches','Факелы','Смолоскипи',[35,QC_SOUL_TORCH,QC_REDSTONE_TORCH]],
  ['Music & lighting','Музыка и свет','Музика й освітлення',[QC_END_ROD,QC_JACK_O_LANTERN,QC_CAMPFIRE,QC_SOUL_CAMPFIRE,220,221,222,224,...Object.keys(QC_SONGS).map(Number)]],
  ['Weapons','Оружие','Зброя',[...orderedEquipment('sword'),QC_TRIDENT,QC_SHIELD,92,93,...QC16_TIPPED.keys(),QC_FIREBALL,84,85,300]],
  ['Tools','Инструменты','Інструменти',[...['pick','axe','shovel','hoe'].flatMap(orderedEquipment),37,79,QC_SPYGLASS,QC_COMPASS,QC_CLOCK,QC_LEAD]],
  ['Armor','Броня','Броня',[...QC_LEATHER_ARMOR,...QC_WOOD_ARMOR,...QC_STONE_ARMOR,...QC_COPPER_ARMOR,65,66,67,68,...QC_GOLD_ARMOR,...QC_DIAMOND_ARMOR,...QC_PEARL_ARMOR,...QC_NETHERITE_ARMOR,QC_TURTLE_HELMET,QC_CARVED_PUMPKIN]],
  ['Buckets','Вёдра','Відра',[QC_BUCKET,QC_WATER_BUCKET,QC_PEARL_BUCKET,QC_LAVA_BUCKET,QC_MILK_BUCKET]],
  ['Transport','Транспорт','Транспорт',[QC_RAIL,QC_POWERED_RAIL,QC_DETECTOR_RAIL,QC_HOPPER,QC_MINECART,QC_HOPPER_CART,QC_TNT_CART,QC_SPAWNER_CART,QC_CHEST_CART,...(creative&&qcCBCanEdit()?[QC_COMMAND_CART]:[]),...QC_BOAT_TYPES.keys(),QC_SADDLE,QC_CARROT_STICK,...QC_HORSE_ARMOR.keys()]],
  ['Fishing','Рыбалка','Риболовля',[QC_ROD]],
  ['Ladders','Лестницы','Драбини',[...qcLadders.keys()]],
  ['Vines','Лозы и лианы','Лози й ліани',[103,QC_BERRY_VINE,QC_BARE_VINE,QC_CRIMSON_VINE,QC_WARPED_VINE]],
  ['Food','Еда','Їжа',[QC_CHEESE,QC_CHEESE_BLOCK,QC_CAKE,QC_TABLE_EGG,QC_DRIED_KELP,QC_DRIED_KELP_BLOCK,...QC_FARM14_EDIBLES.map(a=>a[0]),QC_GOLD_APPLE,QC_ENCHANTED_APPLE,...qcMeatTiles.keys(),15,16,17,18,105,QC_ROTTEN_FLESH,341,342,344,345,346,QC14_GOLD_CARROT]],
  ['Concrete','Бетон','Бетон',[...qcConcreteByPowder.keys(),...qcConcreteBlocks]],
  ['Terrain & ores','Природа и руды','Природа й руди',[QC_END_SOIL,QC_RS_QUARTZ_ORE,...qcRawMetals.map(row=>row[1]),QC_ROOTED_DIRT,QC_COARSE_DIRT,QC_DIRT_PATH,QC_DEEPSLATE,QC_COBBLED_DEEPSLATE,...qcDeepOreById.keys(),QC_POWDER_SNOW,QC14_NETHERITE_BLOCK,1,2,3,23,5,64,55,56,83,106,11,24,25,26,88,QC_EMERALD_ORE,QC_IRON_BLOCK,QC_DIAMOND_BLOCK,QC_EMERALD_BLOCK,9,87,52,...QC_CAVE_BLOCKS.filter(id=>id!==212),229,235,...QC_DUNGEON_BRICKS,466,QC_REDSTONE_ORE,QC_MAGMA_BLOCK,QC_LAPIS_ORE,QC_LAPIS_BLOCK]],
  ['Wood','Дерево','Дерево',QC_WOOD14_VARIANTS.flatMap(([log,planks],i)=>{
   const fence=qcExtraFences.find(row=>row[0]===planks)?.[1];
   const rails=planks===4?[53,54]:planks===101?[111,112]:planks===QC_BAMBOO_PLANKS?[QC_BAMBOO_FENCE,QC_BAMBOO_GATE]:planks===QC_END_PLANKS?[QC_END_FENCE,QC_END_GATE]:[fence,fence+1];
   return [log,...qcWood14All.slice(i*3,i*3+3),planks,qcWoodStairItems.get(planks),SLABS.find(row=>row[2]===planks)?.[0],...rails];
  })],
  ['Dimensions','Измерения','Виміри',[QC_PEARL_BLOCK,QC_SOUL_SOIL,...QC_DIM_BLOCKS.map(b=>b[0]).filter(id=>id===236||!QC_PORTAL_BLOCKS.has(id)&&![234,240,241].includes(id)),...QC_DIM_ITEMS.map(i=>i[0]).filter(id=>![240,241,300,305,306].includes(id)),239]],
  ['Stonework','Каменные блоки','Кам’яні блоки',[QC_SNOW_BRICKS,...qcStoneCatalog.filter(id=>id!==QC_STONECUTTER),...qcFarmBuilds,...qcFoodBuildCatalog,qc141CheeseForms.lower,qc141CheeseForms.stairs,qc141CheeseForms.wall,...QC_FARM14_BLOCKS.slice(2).map(a=>a[0])]],
  ['Doors & trapdoors','Двери и люки','Двері й люки',[...DOOR_CLOSED,QC_RS_IRON_DOOR,QC_RS_IRON_HATCH,QC_END_DOOR,QC_BAMBOO_DOOR,...QC_COPPER_PANEL_ITEMS.filter(id=>QC_PANEL_FORMS.get(id).door),...QC_HATCH_ITEMS,...QC_COPPER_PANEL_ITEMS.filter(id=>!QC_PANEL_FORMS.get(id).door)]],
  ['Building','Строительство','Будівництво',[QC_END_LOG,QC_END_PLANKS,QC_END_SLAB,QC_END_STAIRS,QC_END_FENCE,QC_END_GATE,...qcExtraFenceCatalog,...qcWood14All,QC_BAMBOO_BLOCK,QC_BAMBOO_PLANKS,QC_BAMBOO_SLAB,QC_BAMBOO_STAIRS,QC_BAMBOO_FENCE,QC_BAMBOO_GATE,QC_COMPOSTER,QC_VILLAGE_BELL,QC_HONEYCOMB_BLOCK,...QC_COMPOST_MORE_SLABS.map(a=>a[0]),...QC_SIGN_IDS,8,19,21,100,4,20,22,101,53,54,111,112,6,27,28,48,49,QC_WET_SPONGE,...SLABS.filter(([lower])=>lower<700).map(([lower])=>lower),36,78,99]],
  ['Beds','Кровати','Ліжка',[...QC_BEDS.keys()]],
  ['Springy & sticky','Пружинящие и липкие','Пружні та липкі',[QC_SLIME_BLOCK,QC_HONEY_BLOCK]],
  ['Carpets','Ковры','Килими',[212,...QC_WOOL_CARPETS]],
  ['Spawn eggs','Яйца призыва','Яйця виклику',[452,...EGGS.keys()]],
  ...(creative?[['Creative tools','Инструменты креатива','Інструменти креативу',[QC_BARRIER,...qcLightTools]]]:[]),
  ['Brewing','Зельеварение','Зіллєваріння',[QC_CAULDRON,QC_LAVA_FLASK,...QC_BREW_LABELS.map(a=>a[0]),...qcCauldronFlaskDyes.keys()]],
  ['Workstations','Рабочие блоки','Робочі блоки',[29,30,QC15_SMOKER,QC15_BLAST_FURNACE,QC16_SMITH,QC16_FLETCH,QC16_CARTO,QC_STONECUTTER,QC_GRINDSTONE,QC_LOOM,QC_ARMOR_STAND]],
   ['Anvil & tags','Зачарования и бирки','Зачарування та бирки',[QC_ENCHANT_TABLE,QC_BOOKSHELF,QC15_LECTERN,453,481,...QC_ENCHANT_BOOKS.keys()]],
  ['Plants','Растения','Рослини',[QC_WITHER_ROSE,...qcCoralCatalog,QC_COBWEB,QC_END_SAPLING,QC_END_LEAVES,QC_END_GRASS,QC_END_MUSHROOM,QC_END_MUSHROOM_PALE,QC_SIFT_SAPLING,...qcHugeMushroomMaterial.keys(),QC_SUNFLOWER,QC_AZALEA_GREEN,QC_AZALEA_LEAVES,QC_FLOWERING_AZALEA_LEAVES,240,241,...qcRegionalPlantRows.map(a=>a[0]),QC_KELP,QC_TALL_GRASS,QC_FERN,QC_TALL_FERN,QC_DESERT_GRASS,QC_CACTUS_FLOWER,...QC_DYE_FLOWERS.map(v=>v[0]),...QC_FARM14_SEEDS.map(a=>a[0]),QC_WHEAT_SEEDS,QC_WHEAT,QC_LILY_PAD,567,43,44,45,91,...LEAF_IDS,61,62,75,76,QC_SPRUCE_SAPLING,77,81,102,117,237,255,158,556,QC_GLOW_BERRY,QC_PICKLE]],
  ['Glass & panes','Стекло и панели','Скло й панелі',[7,QC_CLEAR_PANE,...QC_STAINED_BLOCKS,...QC_STAINED_PANES,QC_IRON_BARS]],
  ['Wool & dyes','Шерсть и красители','Вовна й барвники',[38,40,41,42,46,47,405,406,...colorNames.map((_,i)=>120+i),...colorNames.map((_,i)=>140+i),QC_MAGENTA_WOOL,QC_MAGENTA_DYE]],
  ['Materials','Материалы','Матеріали',[QC_RS_QUARTZ,QC16_TEMPLATE,QC15_COAL_BLOCK,QC_HEART_OF_THE_SEA,QC_NAUTILUS_SHELL,QC_TURTLE_SCUTE,QC_TURTLE_EGG,QC_POPPED_CHORUS,QC_GLISTERING_MELON,...qcRawMetalChunkColors.keys(),QC_INK_SAC,QC_GLOW_INK_SAC,323,QC14_GOLD_NUGGET,...(typeof QC_COPPER_NUGGET==='number'?[QC_COPPER_NUGGET]:[]),QC_REDSTONE_DUST,QC_LAPIS,570,571,572,57,31,32,33,39,82,86,89,QC_EMERALD,94,95,96,98,QC_NETHERITE_SCRAP,QC_NETHERITE_INGOT,349,QC_CHARCOAL,QC_PEARLESCENT,QC_GLOW_DUST]]];
 if(typeof QC_LOOM!=='undefined')groups.unshift(['Banners & heads','Флаги и головы','Прапори та голови',[305,...QC_DECOR_HEADS.keys(),...QC_BANNER_CATALOG,...QC_BANNER_MOTIFS.slice(1).map(row=>row[0])]]);
 const seen=new Set();
 return groups.map(([en,ru,uk,ids])=>[en,ru,uk,ids.filter(id=>{
  if(!Number.isInteger(id)||!validItem(id)||seen.has(id))return false;
  seen.add(id);return true;
 })]);
}
function openInv(craftTab,table,pos){
 $('craft-grid').classList.remove('qc-craft-recipes');
 if(typeof qc15Remote==='function'&&qc15Remote())return;
 qcEffectUiRender(0,true);
 qcHideGearTooltip();
 const pane=$('inv'),body=pane.querySelector('.qc-inv-body'),viewKey=craftTab?'craft':ownedOnly&&table===undefined?'owned':'inventory';
 if(table!==undefined||pane.dataset.qcView!==viewKey)body.scrollTop=0;pane.dataset.qcView=viewKey;
 if(typeof QC_LOOM!=='undefined'&&table!==undefined)qcLoomPos=table==='loom'?pos:null;
 if(table!==undefined){qcInvSelection=0;atTable=!!table;atFurnace=table==='furnace';furnacePos=atFurnace?pos:null;qcBrewPos=table==='brewer'?pos:null;qcCutPos=table==='stonecutter'?pos:null;qcCutSelected=0;ownedOnly=false;$('inv-search').value='';$('craft-search').value=''}
 if(!$('chat-box').classList.contains('hide'))toggleChat(false,false);
 resetControls();
 qc14ReleaseMouse();
 playing=false;$('inv').classList.remove('hide');
 qcClearTrashDrag();$('qc-inv-trash').classList.toggle('hide',gameMode!=='creative'||!!craftTab);
 $('inv-grid').classList.toggle('hide',!!craftTab);$('craft-grid').classList.toggle('hide',!craftTab);
 const tab=craftTab?'tab-craft':ownedOnly?'tab-owned':'tab-inv';
 for(const id of ['tab-inv','tab-craft','tab-owned']){$(id).classList.toggle('main',id===tab);$(id).setAttribute('aria-pressed',String(id===tab))}
 $('inv').setAttribute('aria-label',$(tab).textContent);
 const names=tr().items,surv=gameMode==='survival',have=i=>P.inv[i]||0,search=$('inv-search');
 const spectate=gameMode==='spectator';
 const craftSearch=$('craft-search');
 craftSearch.classList.toggle('hide',!craftTab||!!qcBrewPos||!!qcCutPos||(typeof QC_LOOM!=='undefined'&&!!qcLoomPos)||spectate);
 craftSearch.placeholder=qc13Text('Search recipes…','Поиск рецептов…','Пошук рецептів…','Buscar recetas…');
 craftSearch.setAttribute('aria-label',craftSearch.placeholder);
 qcRefreshInventorySelection();
 qcRenderArmorRack(!craftTab&&!spectate);
 const canSearch=!surv&&!craftTab;
 $('tab-craft').classList.toggle('hide',spectate);
 search.classList.toggle('hide',!canSearch);
 const searches=pane.querySelector('.qc-inv-searches'),side=pane.querySelector('.qc-inv-side');
 const searchHidden=!canSearch&&craftSearch.classList.contains('hide');
 const sideHidden=[...side.children].filter(el=>el.classList.contains('hide')).length>=2;
 searches.classList.toggle('qc-searches-hidden',searchHidden);side.classList.toggle('qc-side-hidden',sideHidden);
 body.classList.toggle('qc-inv-columns',!craftTab);body.classList.toggle('qc-no-side',sideHidden);
 search.placeholder={en:'Search items…',es:'Buscar objetos…',ru:'Поиск предметов…',uk:'Пошук предметів…'}[cfg.lang];search.setAttribute('aria-label',search.placeholder);
 const query=canSearch?search.value.trim():'';
 $('tab-owned').classList.toggle('hide',surv);
 const groups=qcCreativeInventoryGroups(gameMode==='creative');
 const groupFor=new Map(groups.flatMap(g=>g[3].map(id=>[id,g])));
 const ORDER=[...new Set([...groups.flatMap(g=>g[3]),...qcAddonItemIds(),...Object.keys(P.inv).map(Number).filter(validItem)])];
 const item=(g,id,title,fn,index=null)=>{
  const b=document.createElement('button');b.type='button';b.dataset.qcInvItem=id;if(index!==null)b.dataset.qcStack=index;if(spectate)b.setAttribute('aria-disabled','true');else{b.setAttribute('aria-pressed',String(qcInvSelection===id));b.classList.toggle('qc-picked',qcInvSelection===id)}drawIcon(b,id,surv||ownedOnly,index===null?undefined:qcInvWear[id]?.[qcStackOffset(id,index)]??qcGearMax(id),index===null?undefined:qcStackList(id)[index]);b.title=(title||String(id))+(b.title?' • '+b.title:'');
  b.setAttribute('aria-label',b.title);
  if(query){b.classList.add('inv-search-result');const name=document.createElement('small');name.textContent=b.title;b.append(name)}
  const potion=qcEffectPotionInfo(id);if(potion){const badge=document.createElement('small');badge.className='qc-potion-duration';badge.textContent=qcEffectUiRoman(potion.level)+(potion.time>0?' '+(potion.splash?'≤':'')+qcEffectClock(potion.time):'');b.append(badge)}
  qcBindGearTooltip(b,id,index===null?undefined:qcInvWear[id]?.[qcStackOffset(id,index)]);
  bindTapHold(b,fn,gameMode==='creative'&&!ownedOnly);qcBindInvSource(b,id,'item',-1,index);g.append(b);return b;
 };
 if(!craftTab){
  const g=$('inv-grid');g.innerHTML='';
  let previousGroup,shown=0;
  const owned=surv||ownedOnly;
  const records=ORDER.filter(id=>(!qcCBItem(id)||qcCBCanEdit())&&(!owned||have(id))&&(!query||matchCreativeItem(id,query))).flatMap(id=>owned?qcStackList(id).map((_,index)=>[id,index]):[[id,null]]);
  qcRenderStackPage(g,records.length,'inventory',(from,to)=>{for(let row=from;row<to;row++){
   const [id,index]=records[row];
   shown++;
   const group=groupFor.get(id);
   if(!surv&&group!==previousGroup&&group){const h=document.createElement('h4');h.className='inv-heading';h.textContent=cfg.lang==='es'?({'Weapons':'Armas','Tools':'Herramientas','Armor':'Armadura','Buckets':'Cubos','Food':'Comida','Terrain & ores':'Terreno y minerales','Glass & panes':'Cristales y paneles','Stonework':'Cantería','Concrete':'Hormigón','Building':'Construcción','Doors & trapdoors':'Puertas y trampillas','Spawn eggs':'Huevos generadores','Creative tools':'Herramientas creativas','Plants':'Plantas','Wool & dyes':'Lana y tintes','Materials':'Materiales','Dimensions':'Dimensiones','Torches':'Antorchas','Workstations':'Bloques de trabajo','Transport':'Transporte','Chests':'Cofres','Banners & heads':'Estandartes y cabezas','Music':'Música','Music & lighting':'Música e iluminación','Fishing':'Pesca','Beds':'Camas','Springy & sticky':'Elásticos y pegajosos','Carpets':'Alfombras','Redstone':'Redstone','Copper':'Cobre','Books & frames':'Libros y marcos','Ladders':'Escaleras de mano','Vines':'Enredaderas','Wood':'Madera','Brewing':'Alquimia','Anvil & tags':'Yunque y etiquetas'}[group[0]]||group[0]):group[{en:0,ru:1,uk:2}[cfg.lang]];g.append(h);previousGroup=group}
   item(g,id,names[id],stack=>{
    if(spectate)return;
    if(QC_GEAR_ARMOR.has(id)&&(surv||gameMode==='creative'&&ownedOnly)){qcInvSelection=0;if(qcArmorEquip(id,true,index??0)){save();sfx('craft')}openInv(false);return}
    const cataloguePick=gameMode==='creative'&&!ownedOnly;
    if(cataloguePick&&!qcCreativeAcquire(id,stack?qcStackLimit(id):1,!stack))return;
    qcRememberInventoryItem(id,index,cataloguePick);dirty=true;renderBar();qcRefreshInventorySelection();save();haptic();
   },index).classList.toggle('on',hotbar[activeSlot]===id&&(index===null||qcHotStackRefs[activeSlot]?.[1]===index));
  }});
  if(query&&!shown){const d=document.createElement('p');d.className='inv-search-empty';d.textContent={en:'No matching items',es:'No hay resultados',ru:'Ничего не найдено',uk:'Нічого не знайдено'}[cfg.lang];g.append(d)}
 }else{
  const g=$('craft-grid');g.innerHTML='';
   if(qcBrewPos){qcRenderBrew();return}
   if(qcCutPos){qcRenderStonecutter();return}
   if(typeof QC_LOOM!=='undefined'&&qcLoomPos){qcRenderLoom();return}
   g.classList.remove('qc-brew-grid');qcBrewLive=null;
  const substitute=qcCraftIngredientOptions;
  const amount=(r,i)=>substitute(r,i).reduce((n,j)=>n+have(j),0);
  const label=(r,i)=>qcNameTagNuggets(r,i)?.map(id=>names[id]).join(' / ')??qcCampfireRecipeLabel(r,i)??(r.out===QC15_SMOKER&&i===8?qc13Text('Logs (any)','Брёвна (любые)','Колоди (будь-які)','Troncos (cualquiera)'):(r.out===QC_COMPOSTER||r.out===QC15_LECTERN||r.out===QC_BARREL)&&i===175?qc13Text("Any wooden slabs","Любые деревянные плиты","Будь-які дерев’яні плити","Losas de madera (cualquiera)"):r.out===QC_STRING&&i===38?qc13Text('Any wool','Любая шерсть','Будь-яка вовна','Cualquier lana'):r.furnace&&i===33?names[33]+' / '+names[QC_CHARCOAL]:i===4&&qcCraftAnyPlanks.has(r.out)?({en:'Planks (any)',ru:'Доски (любые)',uk:'Дошки (будь-які)',es:'Tablones (cualquiera)'})[cfg.lang]:names[i]);
  const tableLocked=r=>surv&&!atTable&&!r.furnace&&qcCraftNeedsTable(r);
  const can=r=>r.furnace?(!qc15Furnaces.get(qc15FurnaceKey(furnacePos))?.job&&(!surv||qc15FuelFor(qc15Furnaces.get(qc15FurnaceKey(furnacePos))||{fuel:0})>=0&&qc15KitchenInputs(r).every(([i,n])=>have(i)>=n))):!surv||(!tableLocked(r)&&r.req.every(([i,q])=>amount(r,i)>=q)),
    inStation=r=>r.furnace?atFurnace&&qc15KitchenRecipe(r,furnacePos):!atFurnace;
   if(atFurnace)qc15KitchenHeader(g,names);
  for(const r of RECIPES.filter(r=>!r.loom&&inStation(r)).sort((a,b)=>can(b)-can(a))){
   const b=document.createElement('button');b.className='craft-btn';b.style.cssText=`display:flex;gap:10px;align-items:center;text-align:left;opacity:${can(r)?1:.45}`;
   b.disabled=tableLocked(r);
   g.classList.add('qc-craft-recipes');b.dataset.qcCraftOutput=r.out;qcCraftRecipesByButton.set(b,[r.out,...r.req.flatMap(([id])=>substitute(r,id))]);
   const ic=document.createElement('i');ic.style.cssText='width:32px;height:32px;flex:none;font:24px/32px sans-serif;font-style:normal';
   const itemIcon=qcCloneIcon(r.out);itemIcon.style.cssText='width:32px;height:32px;image-rendering:pixelated';ic.append(itemIcon);
   const t=document.createElement('span');t.innerText=`${names[r.out]} ×${r.n}\n`+(r.furnace?qc15KitchenInputs(r):r.req).map(([i,q])=>`${label(r,i)} ${surv?amount(r,i)+'/':''}${q}`).join(', ');
   if(b.disabled){const hint=document.createElement('small');hint.style.display='block';hint.textContent=qc13Text('Requires a crafting table','Нужен верстак','Потрібен верстак','Requiere una mesa de trabajo');t.append(hint)}
   b.append(ic,t);b.onclick=()=>{if(tableLocked(r))return;if(typeof qc15Action==='function'&&qc15Action('craft',{recipe:RECIPES.indexOf(r),fuel:qc15FuelChoice}))return;if(!can(r))return;if(r.furnace){qc15QueueSmelt(r,furnacePos);return}if(surv)for(const [i,q] of r.req){
    let left=q;
    for(const j of substitute(r,i)){const use=Math.min(left,have(j));if(use){let rest=use;while(rest>0){const part=Math.min(rest,qcStackList(j)[0]||0);if(!part)break;qcTakeInvStack(j,0,part);rest-=part}}left-=use;if(left<=0)break}
   }if(surv&&r.returns)giveToHotbar(...r.returns);giveToHotbar(r.out,r.n);qcRememberInventoryItem(r.out);sfx('craft');dirty=true;renderBar();openInv(true);save()};
   g.append(b);
  }
  const empty=document.createElement('p');empty.dataset.qcCraftEmpty='';empty.setAttribute('role','status');empty.className='inv-search-empty hide';
  empty.textContent=qc13Text('No matching recipes','Рецепты не найдены','Рецептів не знайдено','No hay recetas que coincidan');
  g.append(empty);qcFilterCraft();
 }
}
$('tab-inv').onclick=()=>{ownedOnly=false;qcStackPages.inventory=0;openInv(false)};
$('tab-owned').onclick=()=>{ownedOnly=true;qcStackPages.inventory=0;openInv(false)};
$('tab-craft').onclick=()=>{if(gameMode!=='spectator')openInv(true)};
$('inv-search').oninput=()=>{qcStackPages.inventory=0;if(gameMode!=='survival'&&!$('inv').classList.contains('hide'))openInv(false)};

// End Layout 2 is selected only on the first visit of a world.
const QC_END_SOIL=8800,QC_END_LEAVES=8801,QC_END_SAPLING=8802,QC_END_GRASS=8803,QC_END_MUSHROOM=8804,QC_END_MUSHROOM_PALE=8805,QC_END_TREE_TRUNK=8850;
const qcEndProps=[
 [QC_END_SOIL,[394,395,106],['End Soil','Почва Края','Ґрунт Енду','Suelo del End']],
 [QC_END_LEAVES,[396,396,396],['Violet End Leaves','Фиолетовая листва Края','Фіолетове листя Енду','Hojas violetas del End']],
 [QC_END_SAPLING,[400,400,400],['Violet End Sapling','Саженец фиолетового дерева Края','Саджанець фіолетового дерева Енду','Brote violeta del End']],
 [QC_END_GRASS,[397,397,397],['End Grass Tuft','Трава Края','Трава Енду','Mata de hierba del End']],
 [QC_END_MUSHROOM,[398,398,398],['Amaranth End Mushroom','Амарантовый гриб Края','Амарантовий гриб Енду','Seta amaranto del End']],
 [QC_END_MUSHROOM_PALE,[399,399,399],['Mooncap End Mushroom','Лунный гриб Края','Місячний гриб Енду','Seta lunar del End']]
];
for(const [id,tiles,names] of qcEndProps){T[id]=tiles;qcNameItem(id,names)}
QC_SHOVEL_BLOCKS.add(QC_END_SOIL);LEAF_SET.add(QC_END_LEAVES);SHAPED.add(208);
for(const id of [QC_END_SAPLING,QC_END_GRASS,QC_END_MUSHROOM,QC_END_MUSHROOM_PALE])PLANT.add(id);
qcLeafSpecies.set(QC_END_LEAVES,[QC_END_SAPLING,QC_END_TREE_TRUNK]);for(const id of [QC_END_TREE_TRUNK,8931,8932,8933])qcLeafTreeTrunks.add(id);
Object.assign(COL,{394:'#816880',395:'#77616e',396:'#9744b3',397:'#b57ad8',398:'#ad46ae',399:'#a4b5de',400:'#a864b5'});
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const n=(x*17+y*29+x*y*7)%43;
 cx.fillStyle=x%7===0||n<4?'#51335d':n>31?'#b176be':'#855295';cx.fillRect(107*16+x,y,1,1);
 cx.fillStyle=['#504455','#6d5471','#816382','#96739a'][n%4];cx.fillRect(394*16+x,y,1,1);
 cx.fillStyle=y<4?['#543d62','#81618d','#926e99'][n%3]:['#7a7065','#8a7d6a','#9b896f','#716963'][n%4];cx.fillRect(395*16+x,y,1,1);
 if(n>4){cx.fillStyle=['#58276b','#7a368b','#9c4db4','#c66ed5'][n%4];cx.fillRect(396*16+x,y,1,1)}
}
for(const [tile,stem,cap,spot] of [[398,'#7e465e','#a540a1','#ec83c7'],[399,'#627893','#b1b6e1','#e8e4f9']])
 qcPaintPlantTile(tile,(x,y)=>{
  const r=tile===398?(y===7?2:y<9?4:5):(y===4?0:y<7?2:y<9?3:4);
  if(y>=(tile===398?7:4)&&y<=11&&Math.abs(x-8)<=r)return (x*5+y*7)%11<3?spot:cap;
  if(y>=11&&Math.abs(x-8)<2)return stem;
 });
qcPaintPlantTile(397,(x,y)=>{
 const rise=15-y;
 for(const [b,d,h] of [[3,-1,5],[6,-2,8],[8,0,10],[10,2,7],[13,2,5]])
  if(rise<h&&Math.abs(x-b-Math.round(d*rise/h))<=+(rise<3))return rise>h*.55?'#e5b4ff':rise>2?'#ba79d9':'#6a4678';
});
qcPaintPlantTile(400,(x,y)=>{
 if(y>9&&Math.abs(x-7-(y<12?1:0))<=1)return x===7?'#665268':'#a485a2';
 if((x-5)**2+(y-7)**2<14||(x-10)**2+(y-6)**2<23)return ['#723e94','#a854bf','#e598dd'][(x*7+y*5+x*y)%3];
});
tex.needsUpdate=true;
const qcEndSoil=id=>id===207||id===QC_END_SOIL;
const qcIsChorus=id=>id===208||id===QC_CHORUS_FLOWER;
const qcChorusDirs=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
const qcChorusfruitCount=()=>2+(Math.random()*3|0);
const qcEndSeedPhase=k=>qcDimNumber(k,117,k/2)*Math.PI*2;
function qcEndBiomeAt(x,z){
 const c=N/2;
 if(qcEndLayout<2||Math.hypot(x-c,z-c)<15)return 'End Barrens';
 const q=Math.sin((x-c)*.116+qcEndSeedPhase(13))*.56+Math.cos((z-c)*.12+qcEndSeedPhase(31))*.52+Math.sin((x+z)*.093+qcEndSeedPhase(59))*.29;
 return q>.12?'Violet Groves':'End Barrens';
}
function qcGrowEndTree(x,y,z,native=false){
 if(get(x,y-1,z)!==QC_END_SOIL||(native?get(x,y,z)!==0:get(x,y,z)!==QC_END_SAPLING)||!T[QC_END_TREE_TRUNK])return false;
 const h=4+Math.floor(qcDimNumber(x,y+8791,z)*3),core=[],skirt=[];
 for(let d=0;d<h;d++)core.push([x,y+d,z,QC_END_TREE_TRUNK]);
 for(let d=h-2;d<=h+1;d++)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
  if(d<h&&!a&&!b||Math.abs(a)+Math.abs(b)>(d===h+1?1:d===h-2?2:3))continue;
  skirt.push([x+a,y+d,z+b,QC_END_LEAVES]);
 }
 const plan=native?[...core,...skirt]:qcPlanRoomyGrowth(core,skirt);
 if(!plan||native&&plan.some(([a,b,c])=>!inside(a,b,c)||get(a,b,c)))return false;
 for(const [a,b,c,id] of plan)(native?qcBuild:setBlock)(a,b,c,id,true);
 return true;
}
function qcEndChorusNative(x,y,z,h){
 if(!qcEndSoil(get(x,y-1,z)))return;
 const free=([a,b,c])=>inside(a,b,c)&&get(a,b,c)===0;
 let core=[];
 for(let i=0;i<=h;i++){const p=[x,y+i,z];if(!free(p))break;core.push(p)}
 if(core.length<3)return;
 for(const [i,p] of core.entries())qcBuild(...p,i===core.length-1?QC_CHORUS_FLOWER:208);
 for(let layer=2;layer<core.length-1;layer++){
  const q=qcDimNumber(x,y+8864+layer,z);
  if(q>.58)continue;
  const [a,b]=horizontal[(q*12|0)%horizontal.length],length=q<.22?2:1,rise=q<.35?2:1,branch=[];
  for(let i=1;i<=length;i++)branch.push([x+a*i,y+layer,z+b*i]);
  for(let i=1;i<=rise;i++)branch.push([x+a*length,y+layer+i,z+b*length]);
  if(!branch.every(free))continue;
  for(const [i,p] of branch.entries())qcBuild(...p,i===branch.length-1?QC_CHORUS_FLOWER:208);
 }
}
function* qcGenerateNewEnd(){
 const c=N/2,centerRad=N*.295,surface=[];
 const phase=qcEndSeedPhase(7),islands=[];
 for(let i=0;i<6;i++){
  const a=phase+i*Math.PI/3+(qcDimNumber(i,812,8)-.5)*.36,r=N*(.405+qcDimNumber(i,813,7)*.042);
  islands.push([c+Math.cos(a)*r,c+Math.sin(a)*r,N*(.058+qcDimNumber(i,814,6)*.046),N*(.052+qcDimNumber(i,815,5)*.050),20+Math.floor(qcDimNumber(i,816,4)*13)-6]);
 }
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){
  if(z===0&&x%8===0)yield;
  const a=x-c,b=z-c,r=Math.hypot(a,b),angle=Math.atan2(b,a),arrival=Math.max(Math.abs(x-(c+12)),Math.abs(z-c));
  const spread=1-r/(centerRad+Math.sin(angle*3+phase)*4.7+Math.cos(angle*5-phase)*2.8);
  let mass=spread,h0=20;
  if(!qcFlatTerrain&&x>1&&x<N-2&&z>1&&z<N-2)for(const [ix,iz,rx,rz,h] of islands){
   const edge=1-Math.hypot((x-ix)/rx,(z-iz)/rz)+Math.sin(x*.43+z*.29+phase)*.068;
   if(edge>mass){mass=edge;h0=h}
  }
  if(!qcFlatTerrain&&(mass<=0||x<=1||x>=N-2||z<=1||z>=N-2))continue;
  const wiggle=Math.sin(x*.19+phase)*Math.cos(z*.16-phase)*4.8+Math.cos((x-z)*.29+phase)*2.2+Math.sin((x+z)*.11-phase)*2.7;
  const flatten=smooth(6,16,r),arrivalBlend=smooth(5,10,arrival);
  let h=qcFlatTerrain?20:Math.floor(mix(20,mix(17,h0+wiggle,flatten),arrivalBlend));
  h=Math.max(10,Math.min(H-12,h));
  const low=qcFlatTerrain?1:Math.max(2,h-(3+Math.floor(Math.min(1,mass)*13+Math.max(0,Math.sin(x*.26-phase)*Math.sin(z*.27+phase))*4)));
  if(qcFlatTerrain)qcBuild(x,0,z,11);
  const grove=qcEndBiomeAt(x,z)==='Violet Groves';
  for(let y=low;y<=h;y++)qcBuild(x,y,z,y===h&&grove?QC_END_SOIL:207);
  if(r>9&&arrival>6&&x>2&&x<N-3&&z>2&&z<N-3)surface.push([x,h+1,z,grove]);
 }
 if(qcStructuresEnabled())for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7,x=Math.floor(c+Math.cos(a)*21),z=Math.floor(c+Math.sin(a)*21);
  for(let y=13;y<28+(i*5)%14;y++)for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)qcBuild(x+dx,y,z+dz,197);
 }
 qcPlatform(...qcEndExitCenter(),3,207);qcSetEndExit();qcPlatform(c+12,21,c,4,207);
 const forest=[];
 for(const [i,[x,y,z,grove]] of surface.entries()){
  if(i%650===0)yield;
  if(!grove||get(x,y,z)||qcDimNumber(x,8888,z)<.956||forest.some(p=>Math.hypot(x-p[0],z-p[1])<5))continue;
  if(qcGrowEndTree(x,y,z,true))forest.push([x,z]);
 }
 for(const [i,[x,y,z,grove]] of surface.entries()){
  if(i%620===0)yield;
  if(get(x,y,z))continue;
  const roll=qcDimNumber(x,8910,z);
  if(roll>(grove?.982:.957))qcEndChorusNative(x,y,z,4+(qcDimNumber(x,8912,z)*4|0));
  else if(grove&&roll<.29&&get(x,y-1,z)===QC_END_SOIL)
   qcBuild(x,y,z,roll<.024?QC_END_SAPLING:roll<.065?QC_END_MUSHROOM:roll<.103?QC_END_MUSHROOM_PALE:QC_END_GRASS);
 }
}
function qcChorusBoxes(x,y,z){
 const boxes=[[5,5,5,11,11,11]];
 if(qcIsChorus(get(x,y+1,z)))boxes.push([5,11,5,11,16,11]);
 if(qcIsChorus(get(x,y-1,z))||qcEndSoil(get(x,y-1,z)))boxes.push([5,0,5,11,5,11]);
 if(qcIsChorus(get(x+1,y,z)))boxes.push([11,5,5,16,11,11]);
 if(qcIsChorus(get(x-1,y,z)))boxes.push([0,5,5,5,11,11]);
 if(qcIsChorus(get(x,y,z+1)))boxes.push([5,5,11,11,11,16]);
 if(qcIsChorus(get(x,y,z-1)))boxes.push([5,5,0,11,11,5]);
 return boxes;
}
const qcChorusTips=new Set(),qcChorusCheck=new Set();
let qcChorusClock=0,qcChorusCursor=0,qcChorusPruning=false;
function qcChorusNetwork(x,y,z){
 const points=[[x,y,z]],seen=new Set([idx(x,y,z)]);let root=null;
 for(let i=0;i<points.length&&i<160;i++){
  const [a,b,c]=points[i];
  if(qcEndSoil(get(a,b-1,c)))root=root===null?b:Math.min(b,root);
  for(const [u,v,w] of qcChorusDirs)if(qcIsChorus(get(a+u,b+v,c+w))){
   const k=idx(a+u,b+v,c+w);
   if(!seen.has(k)){seen.add(k);points.push([a+u,b+v,c+w])}
  }
 }
 return {points,root,large:points.length>=160};
}
function qcChorusChanged(x,y,z,k,was,id){
 if(was===QC_CHORUS_FLOWER)qcChorusTips.delete(k);
 if(id===QC_CHORUS_FLOWER)qcChorusTips.add(k);
 if(qcChorusPruning||qcIsChorus(id)||qcEndSoil(id)||!(qcIsChorus(was)||qcEndSoil(was)))return;
 for(const [a,b,c] of qcChorusDirs)if(qcIsChorus(get(x+a,y+b,z+c)))qcChorusCheck.add(idx(x+a,y+b,z+c));
}
function qcStepChorusSupport(){
 let budget=3,scans=24;
 for(const k of qcChorusCheck){
  if(!budget||!scans--)break;qcChorusCheck.delete(k);
  const x=k%N,y=qcIndexY(k),z=Math.floor(k/N)%N;
  if(!qcIsChorus(get(x,y,z)))continue;budget--;
  const {points,root,large}=qcChorusNetwork(x,y,z);
  if(root!==null||large)continue;
  qcChorusPruning=true;
  try{for(const [a,b,c] of points){
   if(gameMode==='survival'&&get(a,b,c)===QC_CHORUS_FLOWER)spawnDrop(a+.5,b+.35,c+.5,QC_CHORUS_FRUIT,0,1.6,0,.2,qcChorusfruitCount());
   setBlock(a,b,c,0,true);
  }}finally{qcChorusPruning=false}
 }
}
function qcGrowChorus(x,y,z){
 if(get(x,y,z)!==QC_CHORUS_FLOWER)return false;
 const net=qcChorusNetwork(x,y,z);
 if(net.large||net.root===null||net.points.length>=46||y-net.root>=8)return false;
 const free=(a,b,c)=>inside(a,b,c)&&!get(a,b,c)&&!qcGrowthTouchesPlayer(a,b,c);
 const up=free(x,y+1,z),branches=[];
 if(y-net.root>=1)for(const [a,b] of horizontal)
  if(free(x+a,y,z+b)&&free(x+a,y+1,z+b))branches.push([x+a,z+b]);
 if(!up&&!branches.length)return false;
 const branch=branches.length&&(!up||y-net.root>=2&&Math.random()<.48)?branches[Math.random()*branches.length|0]:null;
 setBlock(x,y,z,208,true);
 if(up)setBlock(x,y+1,z,QC_CHORUS_FLOWER,true);
 if(branch){setBlock(branch[0],y,branch[1],208,true);setBlock(branch[0],y+1,branch[1],QC_CHORUS_FLOWER,true)}
 return true;
}
function qcTickChorus(dt){
 if(!dt||!qcChorusTips.size)return;
 qcChorusClock+=dt;if(qcChorusClock<10)return;qcChorusClock%=10;
 const near=[];
 for(const k of qcChorusTips){
  const x=k%N,y=qcIndexY(k),z=Math.floor(k/N)%N;
  if(Math.hypot(P.x-x,P.y-y,P.z-z)<22)near.push([x,y,z]);
 }
 const count=Math.min(12,near.length);
 for(let i=0;i<count;i++)if(Math.random()<.22)qcGrowChorus(...near[(qcChorusCursor+i)%near.length]);
 qcChorusCursor=near.length?(qcChorusCursor+count)%near.length:0;
}

const QC_NATIVE_PLANT_SOILS=new Map([[QC_WITHER_ROSE,[1,2,5,55,106,198,199,201,202,207,229,235,QC_COARSE_DIRT,QC_ROOTED_DIRT,QC_SOUL_SOIL,QC_END_SOIL,...qcSiftLandPlantSoils]],[QC_WART,[198]],[QC_DESERT_GRASS,[5]],
 [208,[207,208,QC_END_SOIL]],[QC_CHORUS_FLOWER,[207,208,QC_END_SOIL]],
 [QC_END_SAPLING,[QC_END_SOIL]],[QC_END_GRASS,[207,QC_END_SOIL]],
 [QC_END_MUSHROOM,[207,QC_END_SOIL]],[QC_END_MUSHROOM_PALE,[207,QC_END_SOIL]],
 [240,[201,199,198]], [241,[202,199,198]],
 ...Array.from(QC_SIFT_DECORATIVE_PLANTS,id=>[id,qcSiftLandPlantSoils]),
 [556,[...qcAzaleaGround]],[QC_AZALEA_GREEN,[...qcAzaleaGround]],
 [158,[...qcHugeMushroomSoils]],[255,[...qcHugeMushroomSoils]],[QC_SIFT_SAPLING,qcSiftSaplingSoils]
]);
// Sapling fungi and decorative mushrooms deliberately have separate blocks.
const QC_CRIMSON_MUSHROOM=7940,QC_WARPED_MUSHROOM=7941;
const QC_CRIMSON_GRASS=7942,QC_WARPED_GRASS=7943,QC_SIFT_GRASS_SPROUT=7944;
const qcRegionalPlantRows=[
 [QC_CRIMSON_MUSHROOM,341,['Crimson Nether Mushroom','Багровый гриб Незера','Багряний гриб Незеру','Seta carmesí del Nether'],['#6d182f','#ae3150','#f16e58','#ef9b70'],[201,199,198],1],
 [QC_WARPED_MUSHROOM,342,['Warped Nether Mushroom','Бирюзовый гриб Незера','Бірюзовий гриб Незеру','Seta distorsionada del Nether'],['#1a4d63','#258b85','#69dcb3','#a4eed3'],[202,199,198],2],
 [QC_CRIMSON_GRASS,343,['Crimson Grass','Багровая трава Незера','Багряна трава Незеру','Hierba carmesí'],['#681636','#a32b53','#f16876'],[201],0],
 [QC_WARPED_GRASS,344,['Warped Grass','Бирюзовая трава Незера','Бірюзова трава Незеру','Hierba distorsionada'],['#124d58','#238c7f','#67d9ba'],[202],0],
 [QC_SIFT_GRASS_SPROUT,345,['Sift Grass Tuft','Пучок травы Сифта','Пучок трави Сіфту','Mata de hierba de Sift'],['#6d235a','#bb435e','#fd7f88'],qcSiftLandPlantSoils,0]
];
for(const [id,tile,names,c,soils,shape] of qcRegionalPlantRows){
 T[id]=Array(3).fill(tile);COL[tile]=c[1];PLANT.add(id);qcNameItem(id,names);
 QC_NATIVE_PLANT_SOILS.set(id,soils);
 qcPaintPlantTile(tile,(x,y)=>{
  if(shape===1){
   if(y>=11&&[7,8,9].includes(x))return x===8?c[3]:c[0];
   if(y>=6&&y<=11&&Math.abs(x-8)<=(y===6?3:y===7?4:6))return y===11?c[0]:(x*13+y*17)%13<4?c[2]:c[1];
  }else if(shape===2){
   if(y>=10&&y<=15&&Math.abs(x-8)<=1)return x===8?c[3]:c[0];
   if(y>=3&&y<=9&&Math.abs(x-8)<=Math.min(4,Math.floor((y-2)*.7)))return y===9?c[0]:(x*5+y*7)%11<4?c[3]:c[1];
   if(y>=10&&y<=12&&Math.abs(x-4)<=1)return c[2];
  }else for(const [base,lean,h] of [[4,-3,6],[6,-2,9],[8,0,11],[9,2,8],[11,3,6]]){
   const rise=15-y;if(rise<h&&Math.abs(x-base-Math.round(lean*rise/h))<=+(rise<3))return c[rise>h*.6?2:rise>2?1:0];
  }
 });
}
// Sift species have their own pixel art and arrangement of cutout planes.
const qcSiftPlantArt=new Map([
 [455,{tile:481,p:['#17535e','#28898b','#58c9b3','#a5f7d5'],w:1.01,h:.82,planes:[[.78,0,0],[-.78,0,0],[.2,-.09,.08]],rows:[
 '........1.......','...2....3...2...','....2...3..2....','..23.3.23.3.32..','...223.232.22...','....22333322....','..23.223322.32..','...2232332232...','....22333222....','..23.233322.32..','...2233332222...','.....223322.....','......1331......','.......23.......','.......21.......','.......11.......']}],
 [456,{tile:482,p:['#3d466f','#668593','#a4a8e6','#e8f2fc','#e7a9da'],w:.78,h:.95,planes:[[0,0,0],[1.08,0,-.06]],rows:[
 '.......12.......','......12221.....','.....12...12....','.....12...12....','....122...122...','...1331...1331..','...1341...1431..','....44.....44...','.....1..........','.....22.........','...2232.22......','....221222......','.....1231.......','......21........','......21........','......11........']}],
 [457,{tile:483,p:['#64254a','#b83d63','#f86b6b','#ffc17e','#499480'],w:.86,h:1.02,planes:[[.38,0,0],[1.95,0,0]],rows:[
 '.......33.......','.....332233.....','...3322112233...','..322133331223..','...2213443122...','....22333322....','....12222221....','......1441......','.......44.......','.......44.44....','....44.4444.....','.....44444......','......144.......','.......44.......','.......41.......','.......11.......']}],
 [242,{tile:484,p:['#653869','#a6579a','#ef83c0','#ffc1e0','#49a6a0'],w:1.02,h:.75,planes:[[0,-.08,0],[1.57,.08,0],[.78,0,.10]],rows:[
 '................','................','...3.......3....','..232.3...232...','...2.232...2....','...22.2...22....','....223..22.....','.....22222......','......121.......','...4..121..4....','...444121444....','.....41214......','......111.......','......141.......','......141.......','......111.......']}],
 [QC_SIFT_GRASS_SPROUT,{tile:345,p:['#702956','#b44465','#f58a99','#ffd2ab'],w:.94,h:.55,planes:[[0,0,0],[1.11,0,0],[2.15,0,0]],rows:[
 '................','....3.....3.....','....3.....3.....','....2..3..2.....','...222.3..22....','...222.3.222....','....2..2..2.....','....2..22.2.....','....22.22.2.....','..3..2.22.2..3..','..22.2.22.2.22..','...222.222.22...','....12222222....','.....122221.....','......1111......','......1111......']}]
]);
for(const [id,art] of qcSiftPlantArt){
 T[id]=Array(3).fill(art.tile);COL[art.tile]=art.p[1];
 qcPaintPlantTile(art.tile,(x,y)=>art.p[(art.rows[y][x]||'.')-1]);
}
function qcEmitSiftPlant(g,quad,id,x,y,z){
 const art=qcSiftPlantArt.get(id),light=getLight(x,y,z);
 const turn=(((x*31+z*17)>>>0)%11)*.285;
 for(const [angle,ox,oz] of art.planes){
  const a=angle+turn,dx=Math.cos(a)*art.w/2,dz=Math.sin(a)*art.w/2;
  const cx=x+.5+ox*Math.cos(turn)-oz*Math.sin(turn),cz=z+.5+ox*Math.sin(turn)+oz*Math.cos(turn);
  quad(g,[[cx-dx,y,cz-dz,0,0],[cx+dx,y,cz+dz,1,0],[cx-dx,y+art.h,cz-dz,0,1],[cx+dx,y+art.h,cz+dz,1,1]],art.tile,light,true);
 }
}
tex.needsUpdate=true;
const qcFungusWood=new Map([[240,[201,203,205]],[241,[202,204,206]]]);
const qcBoneMealRegional=new Map([
 [207,[QC_CHORUS_FLOWER]],
 [QC_END_SOIL,[QC_END_GRASS,QC_END_GRASS,QC_END_MUSHROOM,QC_END_MUSHROOM_PALE,QC_END_SAPLING]],
 [199,[QC_CRIMSON_MUSHROOM,QC_WARPED_MUSHROOM]],
 [198,[QC_WART,QC_CRIMSON_MUSHROOM,QC_WARPED_MUSHROOM]],
 [201,[QC_CRIMSON_GRASS,QC_CRIMSON_GRASS,240,QC_CRIMSON_MUSHROOM]],
 [202,[QC_WARPED_GRASS,QC_WARPED_GRASS,241,QC_WARPED_MUSHROOM,QC_WARPED_VINE]],
 [209,[QC_SIFT_GRASS_SPROUT,QC_SIFT_GRASS_SPROUT,242,455,456,457]],
 [230,[242,455,456,457]],[250,[242,455,456,457]]
]);
function qcGrowNetherFungus(x,y,z){
 const form=qcFungusWood.get(get(x,y,z));
 if(!form||get(x,y-1,z)!==form[0])return false;
 const [,stem,cap]=form,h=4+Math.floor(qcDimNumber(x,1191+y,z)*3),parts=[];
 for(let a=0;a<h;a++)parts.push([x,y+a,z,stem]);
 for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=-2;dy<=1;dy++){
  if((dx||dz||dy>=0)&&Math.abs(dx)+Math.abs(dz)+Math.max(0,dy)<4)parts.push([x+dx,y+h+dy,z+dz,cap]);
 }
 // Commit only after checking the entire canopy and trunk; keep terrain,
 // liquids, other plants and the player's standing room untouched.
 if(parts.some(([a,b,c],i)=>!inside(a,b,c)||(i>0&&get(a,b,c)!==0)||
     P.x+.3>a&&P.x-.3<a+1&&P.z+.3>c&&P.z-.3<c+1&&P.y+1.8>b&&P.y<b+1))return false;
 for(const [a,b,c,id] of parts)setBlock(a,b,c,id,true);
 qcDecorateNetherTree(x,y,z,h,stem===203,(a,b,c,id)=>setBlock(a,b,c,id,true));
 return true;
}
const qcGroundSpreadOffsets=[];
for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)if(a*a+b*b<=9)qcGroundSpreadOffsets.push([a,b]);
function qcPaintRegionalGround(x,y,z,ground){
 const grass=ground===1||ground===106, moss=ground===211;
 const plants=qcBoneMealRegional.get(ground)??(grass?[43,43,43,QC_TALL_GRASS,44,45]:moss?[43,43,QC_AZALEA_GREEN,556,212]:null);
 if(!plants)return false;
 const offsets=qcGroundSpreadOffsets.slice();
 for(let i=offsets.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[offsets[i],offsets[j]]=[offsets[j],offsets[i]]}
 const places=[];
 for(const [a,b] of offsets)for(const dy of [0,-1,1]){
  const xx=x+a,yy=y+dy,zz=z+b,current=get(xx,yy,zz);
  if(!inside(xx,yy+1,zz)||get(xx,yy+1,zz)||(grass?current!==1&&current!==106:current!==ground))continue;
  places.push([xx,yy+1,zz]);break;
 }
 const amount=Math.min(places.length,2+(Math.random()*4|0),Math.max(1,Math.ceil(places.length*.42)));
 for(let i=0;i<amount;i++){
  const [xx,yy,zz]=places[i];
  const fern=grass&&getBiome(xx,zz)==='Taiga'&&Math.random()<.4;
  let id=fern?(Math.random()<.30?QC_TALL_FERN:QC_FERN):plants[Math.random()*plants.length|0];
  const top=qcTallPlantTop(id),canGrow=top&&inside(xx,yy+1,zz)&&get(xx,yy+1,zz)===0;
  if(top&&!canGrow)id=fern?QC_FERN:43;
  setBlock(xx,yy,zz,id,true);if(canGrow)setBlock(xx,yy+1,zz,top,true);
 }
 return amount>0;
}

const qcProtectedPortalBlock=id=>id===QC_BARRIER||id===QC_REINFORCED_DEEPSLATE||id===239||id===231||id===232||id===233||id===234||id===236||id===238;
// Bow charging is shared by desktop and touch input.
const QC_BOW_DRAW=950,QC_BOW_MIN=155;
let qcBowDraw=null;
const qcBowMeter=document.createElement('progress');qcBowMeter.max=1;qcBowMeter.hidden=true;
qcBowMeter.setAttribute('aria-hidden','true');
qcBowMeter.style.cssText='position:fixed;left:50%;top:calc(50% + 19px);transform:translateX(-50%);width:58px;height:5px;accent-color:#a9d7f1;pointer-events:none';
$('hud').append(qcBowMeter);
function qcBowCancel(){qcBowDraw=null;qcBowMeter.hidden=true}
function qcBowCanFire(off=false){return qcLiveInput()&&P.hp>0&&gameMode!=='spectator'&&qcHandItem(off)===92&&(gameMode!=='survival'||P.inv[92]>0&&qc16BowAmmo())}
function qcBowBegin(source,off=false){
 if(!qcBowDraw&&qcBowCanFire(off)){
  qcBowDraw={source,off,slot:activeSlot,index:qcHandIndex(off,92),started:performance.now()};
  qcBowMeter.value=0;qcBowMeter.hidden=false;mining=false;qcHeldBlock=0;return true;
 }
 return false;
}
function qcBowValid(){return qcBowDraw&&qcBowCanFire(qcBowDraw.off)&&(qcBowDraw.off||activeSlot===qcBowDraw.slot)&&qcHandIndex(qcBowDraw.off,92)===qcBowDraw.index}
function qcBowUpdate(){
 if(!qcBowDraw)return 0;
 if(!qcBowValid()){qcBowCancel();return 0}
 const strength=Math.min(1,(performance.now()-qcBowDraw.started)/QC_BOW_DRAW);
 qcBowMeter.value=strength;return strength;
}
function qcBowRelease(source){
 if(typeof qc15Action==='function'&&qc15Action('release')){qcBowCancel();qcTridentCancel();return;}
 if(qcBowDraw?.source!==source)return;
 const time=performance.now()-qcBowDraw.started,valid=qcBowValid(),{off,index}=qcBowDraw;
 qcBowCancel();if(!valid||time<QC_BOW_MIN||shots.length>=128)return;
 const raw=Math.min(1,time/QC_BOW_DRAW),power=raw*(.58+.42*raw);
 const ammo=qc16BowAmmo();if(!ammo)return;
 const [arrowId,ammoStack]=ammo,m=qcArrowModel(arrowId),v=qcEyeDirection().multiplyScalar(8+19*power);
 m.position.copy(qcEyeOrigin());qcOrientArrow(m,v);scene.add(m);
 const ench=qcEnchantments(qcInvWear[92]?.[index]);
 const infinite=arrowId===93&&ench.infinity;
 shots.push({kind:'arrow',arrowId,m,v,t:3.5,qc15Shooter:typeof qc15Shooter==='function'?qc15Shooter():null,recover:gameMode==='creative'||gameMode==='survival'&&!infinite,qcCreativeBolt:gameMode==='creative',dmg:qcBowDamage(qcInvWear[92]?.[index],power),fire:!!ench.flame});
 if(gameMode==='survival'){
  if(!infinite)qcTakeInvStack(arrowId,ammoStack,1);
  qcWithOffHand(off,()=>qcWearItem(92));save();
 }
 handSwing=.18;sfx('bow');haptic();
}
const qcArrowZ=new THREE.Vector3(0,0,1),qcArrowAxis=new THREE.Vector3();
function qcOrientArrow(m,v){if(v.lengthSq()>.000001)m.quaternion.setFromUnitVectors(qcArrowZ,qcArrowAxis.copy(v).normalize())}
const qcStuckBolts=[],qcBoltRay=new THREE.Ray(),qcBoltBox=new THREE.Box3(),qcBoltHitPoint=new THREE.Vector3();
const qcBoltNose=id=>id===QC_TRIDENT?.695:.298;
const qcBoltDetachableSpike=id=>QC_SPIKES.get(id)?.[1]===true||qcIsPointedDripstone(id);
function qcBoltBlockHit(from,to,hitSpike=false){
 const dist=from.distanceTo(to);if(dist<.00001)return null;
 qcBoltRay.origin.copy(from);qcBoltRay.direction.copy(to).sub(from).divideScalar(dist);
 const minX=Math.floor(Math.min(from.x,to.x)),maxX=Math.floor(Math.max(from.x,to.x));
 const minY=Math.floor(Math.min(from.y,to.y)),maxY=Math.floor(Math.max(from.y,to.y));
 const minZ=Math.floor(Math.min(from.z,to.z)),maxZ=Math.floor(Math.max(from.z,to.z));
 let near=dist+.00001,hitX,hitY,hitZ,pointX,pointY,pointZ;
 for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++)for(let z=minZ;z<=maxZ;z++){
  const id=get(x,y,z);if(!inside(x,y,z)||(soft(id)&&!(hitSpike&&qcBoltDetachableSpike(id)))||OPEN_GATE.has(id))continue;
  for(const [a,b,c,d,e,f] of boxes(x,y,z,id)){
   qcBoltBox.min.set(x+a/16,y+b/16,z+c/16);qcBoltBox.max.set(x+d/16,y+e/16,z+f/16);
   const p=qcBoltRay.intersectBox(qcBoltBox,qcBoltHitPoint);if(!p)continue;
   const span=p.distanceTo(from);if(span>=near)continue;
   near=span;hitX=x;hitY=y;hitZ=z;pointX=p.x;pointY=p.y;pointZ=p.z;
  }
 }
 return hitX===undefined?null:{p:new THREE.Vector3(pointX,pointY,pointZ),cell:[hitX,hitY,hitZ]};
}
const qcBoltTipOffset=new THREE.Vector3(),qcBoltSweptTip=new THREE.Vector3();
function qcBoltImpact(id,from,to,velocity){
 const pointed=qc16IsArrow(id)||id===QC_TRIDENT;
 qcBoltTipOffset.copy(velocity).normalize().multiplyScalar(qcBoltNose(id));
 const tip=qcBoltSweptTip.copy(to).add(qcBoltTipOffset),impact=qcBoltBlockHit(from,tip,pointed);
 const crystal=pointed&&qcCrystalBoltTrace(from,tip,impact?.p);if(crystal)return crystal;
 if(impact&&pointed&&!(typeof qc15Guest==='function'&&qc15Guest())){qcBoltDetachSpike(impact.cell);if(id!==QC_TRIDENT)qcRSProjectile(impact.cell,impact.p);}
 return impact;
}
function qcBoltDetachSpike(cell){
 const [x,y,z]=cell,spike=get(x,y,z);
 if(!qcBoltDetachableSpike(spike))return false;
 const shade=COL[T[spike][1]];
 // setBlock queues the authoritative voxel patch and detaches any unsupported segments.
 setBlock(x,y,z,0,false,0,true);
 if(get(x,y,z)===spike)return false;
 qcDropIcicle(x,y,z,spike,true);spawnParticles(x,y,z,shade,7);breakSound(spike,cell);
 return true;
}
function qcProjectileLight(mesh,at=mesh.position){
 const light=qcItemWorldLight(at.x,at.y,at.z);
 mesh.traverse(node=>{const mat=node.material;if(!mat?.color)return;mat.userData.qcBoltColor??=mat.color.clone();mat.color.copy(mat.userData.qcBoltColor).multiplyScalar(light)});
}
function qcStickBolt(id,mesh,impact,velocity,wear,collect=true,age=0,ttl=collect?QC_DROP_LIFE:15,qcCreativeBolt=false){
 const dir=velocity.clone().normalize();
 if(!collect&&ttl<QC_DROP_LIFE&&qcStuckBolts.filter(q=>!q.collect&&q.ttl<QC_DROP_LIFE).length>=160){
  const i=qcStuckBolts.findIndex(q=>!q.collect&&q.ttl<QC_DROP_LIFE);disposeMesh(qcStuckBolts[i].mesh);qcStuckBolts.splice(i,1);
 }
 mesh.position.copy(impact.p).addScaledVector(dir,.06-qcBoltNose(id));qcOrientArrow(mesh,dir);
 const q={id,mesh,tip:impact.p.clone(),cell:impact.cell.slice(),dir,wear,collect,age,ttl,qcCreativeBolt,falling:false,vy:0};
 qcStuckBolts.push(q);if(!mesh.parent)scene.add(mesh);qcProjectileLight(mesh);if(collect)dirty=true;
}
function qcStuckSave(){
 return qcStuckBolts.filter(q=>q.collect&&!q.qcCreativeBolt&&q.age<QC_DROP_LIFE).map(q=>({id:q.id,count:1,x:q.mesh.position.x,y:q.mesh.position.y,z:q.mesh.position.z,age:q.age,wear:q.wear,...(q.falling?{}:{qcBolt:[...q.tip.toArray(),...q.dir.toArray(),...q.cell]})}));
}
function qcStuckRestore(d){
 const v=d.qcBolt;if(!(qc16IsArrow(d.id)||d.id===QC_TRIDENT)||!Array.isArray(v)||v.length!==9||!v.every(Number.isFinite)||!v.slice(6).every(Number.isInteger)||!inside(...v.slice(6)))return false;
 const p=new THREE.Vector3(...v.slice(0,3)),dir=new THREE.Vector3(...v.slice(3,6));
 if(dir.length()<.9||dir.length()>1.1||p.distanceTo(new THREE.Vector3(...v.slice(6,9)).addScalar(.5))>1)return false;
 const mesh=qc16IsArrow(d.id)?qcArrowModel(d.id):qcTridentModel();
 qcStickBolt(d.id,mesh,{p,cell:v.slice(6)},dir,d.wear,true,clamp(d.age,0,QC_DROP_LIFE,0));return true;
}
const qcPlayerArrowMarks=[];
function qcMarkPlayerArrow(p,v){
 if(qcPlayerArrowMarks.length>=14){const q=qcPlayerArrowMarks.shift();qcAvatarPose.remove(q.mesh);disposeMesh(q.mesh)}
 const yawAxis=new THREE.Vector3(0,1,0),dir=v.clone().normalize().applyAxisAngle(yawAxis,-P.yaw);
 const hit=new THREE.Vector3(p.x-P.x,p.y-P.y,p.z-P.z).applyAxisAngle(yawAxis,-P.yaw);
 hit.set(clamp(hit.x,-.30,.30,0),clamp(hit.y,.27,1.58,.9),clamp(hit.z,-.16,.16,0));
 const mesh=qcArrowModel();mesh.scale.setScalar(.78);
 mesh.position.copy(hit).addScaledVector(dir,-.205);qcOrientArrow(mesh,dir);
 qcAvatarPose.add(mesh);qcPlayerArrowMarks.push({mesh,t:180});
}
function qcClearPlayerArrows(){
 for(const q of qcPlayerArrowMarks){qcAvatarPose.remove(q.mesh);disposeMesh(q.mesh)}
 qcPlayerArrowMarks.length=0;
}
function qcStepPlayerArrows(dt){
 if(P.hp<=0){qcClearPlayerArrows();return}
 for(let i=qcPlayerArrowMarks.length-1;i>=0;i--){
  const q=qcPlayerArrowMarks[i];if((q.t-=dt)>0)continue;
  qcAvatarPose.remove(q.mesh);disposeMesh(q.mesh);qcPlayerArrowMarks.splice(i,1);
 }
}
function qcStepFallingBolt(q,dt){
 const at=q.mesh.position;
 q.vy=Math.max(-16,(q.vy||0)-19*dt);
 const from=at.clone(),to=at.clone();from.y-=.095;to.y+=q.vy*dt-.095;
 const support=qcBoltBlockHit(from,to);
 if(support){at.y=support.p.y+.101;q.vy=0}
 else{at.y+=q.vy*dt;
  q.fallLean=Math.min(1,(q.fallLean||0)+dt*3.8);
  const direction=q.dir.clone();direction.y*=1-q.fallLean;
  if(direction.lengthSq()<.03)direction.x=.3*q.fallLean;
  qcOrientArrow(q.mesh,direction);
 }
 return at.y<MIN_Y-.6;
}
function qcTickStuckBolts(dt){
 for(let i=qcStuckBolts.length-1;i>=0;i--){
  const q=qcStuckBolts[i],at=q.mesh.position;q.age+=dt;
  let remove=q.age>=q.ttl;
  if(!remove&&!q.falling&&!qcBoltBlockHit(q.tip.clone().addScaledVector(q.dir,-.025),q.tip.clone().addScaledVector(q.dir,.075))){
   q.falling=true;if(q.collect)dirty=true;
  }
  if(!remove&&q.falling)remove=qcStepFallingBolt(q,dt);
  if(!remove&&q.collect&&q.age>.20&&P.hp>0&&gameMode!=='spectator'&&Math.hypot(P.x-at.x,P.y+.7-at.y,P.z-at.z)<1.35){
   const player=new THREE.Vector3(P.x,P.y+.7,P.z);
   if(!qcBoltBlockHit(player,at)&&(gameMode==='creative'||q.qcCreativeBolt||giveToHotbar(q.id,1,q.wear,false))){if(gameMode!=='creative'&&!q.qcCreativeBolt)showItemName(q.id);sfx('click');remove=true;}
  }
  if(remove){disposeMesh(q.mesh);qcStuckBolts.splice(i,1);if(q.collect)dirty=true}
 }
}
function qcLightProjectiles(){
 for(const q of shots)if(q.kind==='arrow')qcProjectileLight(q.m);
 for(const q of qcTridentShots)qcProjectileLight(q.m);
 for(const q of qcMobShots)if(q.qcUndead)qcProjectileLight(q.mesh);
 for(const q of qcStuckBolts)if(Math.hypot(q.mesh.position.x-P.x,q.mesh.position.z-P.z)<cfg.dist+8)qcProjectileLight(q.mesh);
 if(qcWorldAvatar.visible)for(const q of qcPlayerArrowMarks)qcProjectileLight(q.mesh,P);
}
function qcArrowModel(id=93){
 const m=new THREE.Group(),tint=QC16_TIPPED.get(id)?.tint;
 for(const [x,y,z,w,h,d,color,rot=0] of [
  [0,0,-.018,.037,.036,.40,0x7e9fae],
  [0,.016,-.02,.014,.009,.36,0xaad0dd],
  [0,0,.198,.067,.054,.078,0xb6d9e8],
  [0,0,.25,.042,.041,.043,0xd7ebf0],
  [0,0,.284,.021,.022,.027,0xbadce9],
  [0,.032,-.162,.018,.050,.11,0xd0e3e8],
  [0,-.032,-.162,.018,.050,.11,0xaebfce],
  [.031,0,-.162,.05,.018,.11,0xb6d1df],
  [-.031,0,-.162,.05,.018,.11,0xb6d1df],
  [0,0,-.231,.046,.041,.035,0x647e90]
 ]){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:tint!==undefined&&(z>.17||z<-.12)?tint:color}));
  mesh.position.set(x,y,z);mesh.rotation.z=rot;m.add(mesh);
 }
 return m;
}
function qcHeldBow(){
 const g=new THREE.Group(),string=new THREE.LineBasicMaterial({color:0xdfded3});
 const points=[[-.078,-.16],[-.019,-.14],[.037,-.09],[.06,0],[.037,.09],[-.019,.14],[-.078,.16]];
 for(let i=1;i<points.length;i++){
  const [ax,ay]=points[i-1],[bx,by]=points[i],part=new THREE.Mesh(
   new THREE.BoxGeometry(.023,Math.hypot(bx-ax,by-ay)+.008,.023),
   new THREE.MeshBasicMaterial({color:i===3||i===4?0x775038:i%2?0xaf7751:0x98683f}));
  part.position.set((ax+bx)*.5,(ay+by)*.5,0);part.rotation.z=-Math.atan2(bx-ax,by-ay);g.add(part);
 }
 const line=new THREE.BufferGeometry();line.setAttribute('position',new THREE.Float32BufferAttribute([-.078,-.16,0,-.078,0,0,-.078,.16,0],3));
 g.add(new THREE.Line(line,string));
 const arrow=new THREE.Mesh(new THREE.BoxGeometry(.25,.013,.013),new THREE.MeshBasicMaterial({color:0xa2bfce}));
 arrow.position.set(.009,0,.014);arrow.visible=false;g.add(arrow);g.rotation.set(.12,.31,-.40);
 g.userData.bow={line,arrow};return g;
}

const shots=[];let mining=false,mineT=0,mineKey='',creativeMineT=0;
function digTime(t,id){
 if(t===QC_KELP)return .05; // No tool is needed to harvest kelp.
 if(t===QC_LILY_PAD)return .15;
 const [kind,time]=qcMiningProfile(t),tool=qcToolStats(id);
 const efficiency=qcEnchantLevel(id,'efficiency'),factor=1+efficiency*.23;
 if(t===QC_COBWEB&&tool?.kind!=='sword')return 4.2;
 if(isLeaf(t)){
  if(id===37)return .11;
  if(tool?.kind==='hoe')return Math.max(.055,.44/(tool.speed*factor));
  if(tool?.kind==='sword')return .26;
 }
 if(kind===tool?.kind&&tool)return Math.max(.055,(t===199?.65:time)/(tool.speed*factor));
 if(tool&&efficiency&&!kind)return Math.max(.055,time/factor);
 if(kind==='hoe'&&(id===37||tool?.kind==='sword')){
  const material=(SLAB_VARIANTS.get(t)||qcStairs.get(t)||qcWalls.get(t))?.block??t;
  if(material!==39)return .22;
 }
 return time;
}
let qcEchoCooldown=0,qcMineVibration=0;
function qcDeepMiningCue(dt,h){
 qcEchoCooldown=Math.max(0,qcEchoCooldown-dt);
 if(!qcStructuresEnabled()||!h||gameMode!=='survival'||qcDimension()!=='overworld'||!worldLoaded){qcMineVibration=0;return}
 const [x,y,z]=qcGateSite('sift'),dx=x+.5-P.x,dz=z+.5-P.z,dy=y+.65-P.y;
 const dist=Math.hypot(dx,dy*1.50,dz);
 if(dist>22||P.y>y+13||hasSky(P.x|0,Math.floor(P.y),P.z|0)){qcMineVibration=0;return}
 if((qcMineVibration+=dt)<.8||qcEchoCooldown>0)return;
 qcEchoCooldown=5.5;qcMineVibration=0;
 qcCaption('warden-echo',{x:x+.5,y:y+.65,z:z+.5});
 if(!cfg.snd)return;
 qcStartSound();if(!audio||audio.state!=='running')return;
 let out=qcAudio.worldFxGain;
 if(typeof audio.createStereoPanner==='function'){
  const pan=audio.createStereoPanner(),side=(dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw))/Math.max(1,Math.hypot(dx,dz));
  pan.pan.value=Math.max(-.8,Math.min(.8,side));pan.connect(out);out=pan;
  setTimeout(()=>pan.disconnect(),1400);
 }
 const vol=(.075+Math.max(0,1-dist/22)*.12)*(cfg.vol??1);
 if(vol<=0)return;
 qcChime(43,.90,vol,.01,'triangle',out);qcChime(84,.76,.42*vol,.035,'sine',out);qcChime(59,.51,.55*vol,.22,'triangle',out);
}
let qcMineTarget=null,qcMineProgress=0,qcMineDrawnKey='';
function qcClearMiningProgress(){qcMineTarget=null;qcMineProgress=0;qcMineDrawnKey='';mineT=0;mineKey=''}
function updateMining(dt){
 qcMineTarget=null;qcMineProgress=0;
 if(qcAdventure){mining=false;qcClearMiningProgress();return}
 if(!mining||!playing){qcDeepMiningCue(dt,null);creativeMineT=0;qcClearMiningProgress();return}
 const h=ray();
 // A closer attack target owns the click; never charge a break through it.
 if(aimMob(Math.min(3.5,h?.dist??3.5))){
  creativeMineT=0;qcClearMiningProgress();qcDeepMiningCue(dt,null);return;
 }
 if(gameMode==='creative'){
  creativeMineT+=dt;
  if(creativeMineT>=.16){creativeMineT=0;if(h)act(false,true)}
  return;
 }
 if(gameMode!=='survival'){qcClearMiningProgress();return}
 const tile=h?get(...h.c):0;
 const permitted=h&&tile&&h.c[1]>MIN_Y&&tile!==11&&tile!==QC_BARRIER&&tile!==QC_DRAGON_EGG&&!isLava(tile)&&!qcProtectedPortalBlock(tile)&&(!qcCBItem(tile)||qcCBCanEdit());
 qcDeepMiningCue(dt,permitted?h:null);
 if(!permitted){qcClearMiningProgress();return}
 let id=hotbar[activeSlot];if(!(P.inv[id]>0))id=0;
 const time=digTime(tile,id),key=h.c+':'+tile+':'+activeSlot+':'+id+':'+time;
 if(key!==mineKey){mineKey=key;qcMineDrawnKey='';mineT=0}
 if(handSwing<=.035)handSwing=.24;
 mineT+=dt;
 if(mineT>=time&&(qcMineDrawnKey===key||qcHudHidden())){qcClearMiningProgress();act(false,true);return}
 qcMineTarget=[...h.c,tile];qcMineProgress=Math.min(1,mineT/time);
}
function qcShotDamage(q,m){return q.dmg+(m.qcType==='blaze'&&(q.kind==='snowball'||q.kind==='iceShard')?4:0)}
let qcShotBefore=null;
function updateShots(dt){
 for(let i=shots.length-1;i>=0;i--){
  const q=shots[i],o=q.m.position,arrow=q.kind==='arrow',before=arrow?(qcShotBefore??=new THREE.Vector3()):null;
  const steps=Math.max(1,Math.ceil(q.v.length()*dt/.24)),slice=dt/steps;
  for(let j=0;j<steps;j++){
   if(!qcBubbleProjectileMotion(q,o,slice,9))q.t-=slice;
   if(q.qcBubbleHeld&&qcBubbleTouchedPlayer(o)){
    if(arrow&&q.recover&&!q.qcCreativeBolt)spawnDrop(o.x,o.y-.3,o.z,q.arrowId||93,0,0,0);
    else if(!arrow)q.onImpact?.(o);
    spawnParticles(o.x-.5,o.y-.5,o.z-.5,arrow?'#b6d9e8':'#fff',4);
    disposeMesh(q.m,!arrow);shots.splice(i,1);break;
   }
   if(arrow){qcOrientArrow(q.m,q.v);before.copy(o)}o.addScaledVector(q.v,slice);
   const impact=arrow?qcBoltImpact(q.arrowId||93,before,o,q.v):null;
   if(impact){
    if(impact.crystal){qcBreakCrystal(impact.crystal,true);disposeMesh(q.m)}
    else if(qcFlameArrowTnt(impact.cell,q.fire))disposeMesh(q.m);
    else qcStickBolt(q.arrowId||93,q.m,impact,q.v,null,q.recover===true,0,QC_DROP_LIFE,q.qcCreativeBolt);
    shots.splice(i,1);break;
   }
   if(arrow&&typeof qc15ProjectilePlayerHit==='function'&&qc15ProjectilePlayerHit(q,before,o,q.dmg)){disposeMesh(q.m);shots.splice(i,1);break}
   const stopped=arrow?!inside(Math.floor(o.x),Math.floor(o.y),Math.floor(o.z)):!soft(get(Math.floor(o.x),Math.floor(o.y),Math.floor(o.z)));
   const struck=!arrow&&!stopped&&qcCrystals.find(c=>qcCrystalContains(c,o.x,o.y,o.z,.14));
   if(struck){qcBreakCrystal(struck,true);disposeMesh(q.m,!arrow);shots.splice(i,1);break}
   const m=(!arrow||!stopped)&&mobs.find(m=>{
   if(m.dead>0)return false;
   const d=QC_TYPES[m.qcType];
   return d?Math.hypot(m.x-o.x,m.z-o.z)<d.r+.22&&o.y>m.y-.18&&o.y<m.y+d.h+.22:Math.hypot(m.x-o.x,m.y+.7-o.y,m.z-o.z)<.8;
  });
  if(m?.qcType&&(m.qcType!=='iron_golem'||qcShotDamage(q,m)>0))qcMobProvoke(m,16,q.qc15Shooter);
  if(m&&qcShotDamage(q,m)>0){m.hp-=qcMitigateDamage(m,qcShotDamage(q,m));if(q.fire)qcEnchantBurn(m);qcMarkMobHurt(m,.35);qcKnockMob(m,3.3);if(m.hp<=0){m.dead=.45;if(m.qcType==='wither_skeleton')m.qcPlayerLooting=0;}sfx('hit')}
   if(m||q.t<0||stopped){if(m&&m.hp>0&&QC16_TIPPED.has(q.arrowId))qcApplyPotion(q.arrowId,m);if(m||stopped)q.onImpact?.(o);spawnParticles(o.x-.5,o.y-.5,o.z-.5,arrow?'#b6d9e8':'#fff',5);disposeMesh(q.m,!arrow);shots.splice(i,1);break}
  }
 }
}

function qcBucketTrace(h=ray()){
 const origin=qcEyeOrigin(),dir=qcEyeDirection(),max=Math.min(5.8,h?.dist??5.8);
 for(let t=0;t<max;t+=.035){
  const height=origin.y+dir.y*t;
  const x=Math.floor(origin.x+dir.x*t),y=Math.floor(height),z=Math.floor(origin.z+dir.z*t);
  if(!inside(x,y,z))continue;
  const id=get(x,y,z),fluid=qcAquaticFluid(id);
  if(qcFlowableWater(fluid)&&height-y<waterHeight(x,y,z)/16)
   return {pos:[x,y,z],fluid,source:qcWaterSourceAt(x,y,z,fluid)};
  if(isLava(id)&&height-y<lavaHeight(x,y,z)/16)return {pos:[x,y,z],fluid:id,source:id===LAVA_SOURCE};
 }
 if(h&&h.dist<=5.8&&get(...h.c)===LAVA_SOURCE)return {pos:h.c,fluid:LAVA_SOURCE,source:true};
 return null;
}
function qcBucketRay(){
 const hit=qcBucketTrace();
 return hit?.source?[...hit.pos,hit.fluid]:null;
}
function qcHandBucket(to){
 if(!qcOffUse){hotbar[activeSlot]=to;return}
 const i=qcUnusedStack(to,true);if(i>=0)qcSetOffHand(to,i);
}
function qcExchangeBucket(from,to,feedback=true){
 if(gameMode==='survival'){
  qcTakeInvStack(from,qcHeldStack(from),1);
  if(qcInventoryRoom(to)){P.inv[to]=(P.inv[to]||0)+1;qcHandBucket(to);showItemName(to)}
  else spawnDrop(P.x,P.y+.3,P.z,to,0,1,0,.8);
  renderBar();
 }else if(from===QC_BUCKET){
  if(!(P.inv[to]>0)&&!qcCreativeAcquire(to,1))return;
  qcHandBucket(to);renderBar();showItemName(to);
 }
 dirty=true;if(feedback){sfx('plc');haptic()}
}
function qcUseBucket(put,id){
 if(!put||![QC_BUCKET,QC_WATER_BUCKET,QC_PEARL_BUCKET,QC_LAVA_BUCKET].includes(id))return false;
 if(id===QC_BUCKET){
  const b=qcBucketRay();if(!b)return false;
  const [x,y,z,block]=b;if(!qcCoralDrain(x,y,z,get(x,y,z))){if(qcAquaticPlant(get(x,y,z)))qcRemoveAquatic(x,y,z,false);else setBlock(x,y,z,0)}
  qcExchangeBucket(id,block===9?QC_WATER_BUCKET:block===210?QC_PEARL_BUCKET:QC_LAVA_BUCKET);return true;
 }
 const water=id===QC_WATER_BUCKET?9:id===QC_PEARL_BUCKET?210:0,h=ray();
 const hit=water?qcBucketTrace(h):null;
 const flowing=hit&&!hit.source&&hit.fluid===water&&get(...hit.pos)===water;
 const wash=water&&h&&qcWaterWashTarget(get(...h.c)),p=flowing?hit.pos:wash?h.c:h?.prev;
 if(!p||!inside(...p)||(!flowing&&!wash&&get(...p)!==0))return false;
 if(water&&qcDimension()==='nether'){
  qcExchangeBucket(id,QC_BUCKET);sfx('hiss');spawnParticles(p[0],p[1],p[2],'#dadada',5);return true;
 }
 if(water){if(!qcPourWaterSource(...p,water))return false}
 else setBlock(...p,LAVA_SOURCE);
 qcExchangeBucket(id,QC_BUCKET);return true;
}
let qcHeldBlock=0,qcPlaceDelay=0;
let qcHeldThrow=null,qcThrowProbe=null;
const qcLocalThrowClock={pearl:-Infinity,other:-Infinity};
const qcIsHeldThrowable=id=>id===84||id===85||id===300||id===QC_TABLE_EGG||id===QC_XP_BOTTLE||
 id===QC_FIREBALL||QC_SPLASH_POTIONS.has(id)||QC16_LINGERING.has(id);
function qcThrowHand(off){
 const id=qcHandItem(off),index=qcHandIndex(off,id);
 return qcIsHeldThrowable(id)&&qcStackList(id)[index]?{id,index,off,slot:activeSlot}:null;
}
function qcSameThrowHand(a,b){
 return !!a&&!!b&&a.id===b.id&&a.index===b.index&&a.off===b.off&&a.slot===b.slot;
}
function qcProbeThrowable(fn){
 const old=qcThrowProbe,probe={hand:null,food:null,result:false};qcThrowProbe=probe;
 try{probe.result=fn();return probe}finally{qcThrowProbe=old;}
}
// The interaction that reaches a food branch authorizes the specific held stack.
const qcFoodIsSpecial=id=>id===QC_CHORUS_FRUIT||id===QC_GOLD_APPLE||id===QC_ENCHANTED_APPLE;
const qcFoodDuration=id=>id===QC_MELON_SLICE||id===QC_DRIED_KELP?800:1500;
const qcFoodAllowed=id=>P.hp>0&&gameMode!=='spectator'&&(gameMode!=='survival'||(P.inv[id]||0)>0&&(qcFoodIsSpecial(id)||P.hg<20));
function qcFoodHand(off){
 const id=qcHandItem(off),index=qcHandIndex(off,id);
 if(!qcFoodIsSpecial(id)&&(!FOOD_VAL[id]||id===QC_HONEY_BOTTLE)||!qcStackList(id)[index]||!qcFoodAllowed(id))return null;
 return {id,index,off,slot:activeSlot};
}
function qcRequestHeldFood(id){
 const h=qcFoodHand(qcOffUse);
 if(!qcThrowProbe||h?.id!==id)return false;
 qcThrowProbe.food=h;return true;
}
function qcConsumeFood(id,audio=true){
 if(!qcFoodAllowed(id))return false;
 if(id===QC_CHORUS_FRUIT){qcEatChorus(audio);return true}
 if(id===QC_GOLD_APPLE||id===QC_ENCHANTED_APPLE){qcEatGoldenApple(id,audio);return true}
 if(!FOOD_VAL[id])return false;
 qcEatFoodNutrition(P,id);
 if(gameMode==='survival'){
  qcTakeInvStack(id,qcHeldStack(id),1);
  if(id===QC_STEW||id===QC_SOUP)giveToHotbar(QC_BOWL,1);else if(id===QC_HONEY_BOTTLE)giveToHotbar(QC_BOTTLE,1);else renderBar();
  if(id===QC_ROTTEN_FLESH)P.qcRot=9;
 }
 updateStatsUI();if(audio)sfx('eat',id===QC_HONEY_BOTTLE?{qcDrink:true}:undefined);haptic();save();return true;
}
let qcHeldFood=null,qcFoodToken=0;
const qcFoodMeter=document.createElement('progress');
qcFoodMeter.max=1;qcFoodMeter.hidden=true;qcFoodMeter.setAttribute('aria-label','Eating');
qcFoodMeter.style.cssText='position:fixed;left:50%;bottom:100px;transform:translateX(-50%);width:72px;height:6px;pointer-events:none;z-index:2';
$('hud').append(qcFoodMeter);
function qcFoodBegin(source,hand,capture,remote=false){
 if(!remote&&!qcSameThrowHand(hand,qcFoodHand(hand?.off)))return null;
 const now=performance.now(),token=remote?++qcFoodToken:null;
 qcHeldFood={source,room:qc15Room,mode:gameMode,hand:remote?null:hand,token,start:now,bite:0,expires:now+6500};
 qcHeldBlock=0;mining=false;capture?.();
 return token;
}
function qcFoodAccept(token,hand){
 const food=qcHeldFood;
 if(food?.token!==token||food.hand||!qcSameThrowHand(hand,qcFoodHand(hand?.off)))return;
 food.hand=hand;food.start=performance.now();
}
function qcCancelHeldFood(source){
 const h=qcHeldFood;
 if(!h||(source!==undefined&&h.source!==source))return;
 qcHeldFood=null;qcFoodMeter.hidden=true;
 if(h.token&&h.room===qc15Room&&qc15Guest())qc15Action('use',{foodCancel:h.token});
}
function qcFoodTick(now){
 const food=qcHeldFood;if(!food)return;
 if(!qcLiveInput()||document.hidden||food.room!==qc15Room||food.mode!==gameMode||P.hp<=0||now>food.expires){qcCancelHeldFood();return;}
 const h=food.hand;if(!h)return;
 if(!qcSameThrowHand(h,qcFoodHand(h.off))){qcCancelHeldFood();return;}
 const elapsed=now-food.start,duration=qcFoodDuration(h.id);
 qcFoodMeter.hidden=false;qcFoodMeter.value=Math.max(0,Math.min(1,elapsed/duration));
 if(elapsed>=duration){
  qcHeldFood=null;qcFoodMeter.hidden=true;
  if(food.token)qc15Action('use',{foodFinish:food.token});
  else qcWithOffHand(h.off,()=>qcConsumeFood(h.id,false));
 }else if(elapsed>=170+food.bite*330){
  food.bite++;sfx('eat');
 }
}
function qcTryHeldThrow(id){
 const hand=qcThrowHand(qcOffUse);
 if(!hand||hand.id!==id||gameMode==='spectator'||P.hp<=0)return false;
 if(qcThrowProbe)qcThrowProbe.hand=hand;
 const account=typeof qc15Remote==='function'&&qc15Remote()?qc15Acting:null;
 const clock=account?(account.throwClock||={pearl:-Infinity,other:-Infinity}):qcLocalThrowClock;
 const now=performance.now(),pearl=id===300,key=pearl?'pearl':'other';
 if(now-clock[key]<(pearl?1000:165))return true;
 if(pearl){if(qcPearls.length>=8)return true;qcThrowPearl(account);}
 else if(id===QC_XP_BOTTLE||QC_SPLASH_POTIONS.has(id)||QC16_LINGERING.has(id)){
  if(qcSplashShots.length>=10)return true;
  qcThrowSplash(id);
 }else if(id===QC_FIREBALL){
  if(!qcLaunchFireball(qcEyeOrigin(),qcEyeDirection()))return true;
  qcMobConsume(id);
 }else{
  if(shots.length>=128)return true;
  const egg=id===QC_TABLE_EGG;
  const m=new THREE.Mesh(egg?qcEggShotGeometry:pGeo,new THREE.MeshBasicMaterial({color:egg?0xffe8c5:id===84?0xffffff:0x9bd4ff}));
  if(egg)m.scale.set(.85,1.05,.85);
  m.position.copy(qcEyeOrigin());scene.add(m);
  shots.push({m,v:qcEyeDirection().multiplyScalar(egg?15:16),t:2,dmg:egg?0:id===84?1:2,
   kind:egg?'egg':id===84?'snowball':'iceShard',...(egg?{onImpact:qcEggImpact}:{})});
  qcMobConsume(id);sfx('throw');if(egg)haptic();
 }
 // Single-slot splash/lingering potions may refill the same hand from another owned identical potion.
 if(gameMode==='survival'&&qcStackLimit(id)===1&&P.inv[id]>0&&!qcHandItem(hand.off)){
  const available=qcUnusedStack(id),next=available>=0?available:qcStackList(id).findIndex((n,i)=>n>0&&!qcSameStack(qcOffHand,[id,i]));
  if(next>=0){
   if(hand.off)qcSetOffHand(id,next);else qcSetHotStack(hand.slot,id,next);
   renderBar();
   if(qcThrowProbe)qcThrowProbe.hand=qcThrowHand(hand.off)||hand;
  }
 }
 clock[key]=now;
 return true;
}
function qcArmHeldThrow(source,hand,capture){
 if(!hand||!qcSameThrowHand(hand,qcThrowHand(hand.off)))return;
 qcHeldThrow={...hand,source,next:performance.now()+(hand.id===300?1000:220),room:qc15Room};
 capture?.();
}
function qcCancelHeldThrow(source){if(source===undefined||qcHeldThrow?.source===source)qcHeldThrow=null;}
function qcRepeatHeldThrow(now){
 const h=qcHeldThrow;if(!h)return;
 const current=qcThrowHand(h.off);
 if(!qcLiveInput()||document.hidden||qc15Room!==h.room||gameMode==='spectator'||P.hp<=0||
    !current||current.id!==h.id||current.slot!==h.slot||
    (current.index!==h.index&&qcStackLimit(h.id)!==1)||qcMountForPlayer()||qcRidingBoat||qcTransportRiding){
  qcCancelHeldThrow();return;
 }
 h.index=current.index;
 if(now<h.next)return;
 if(qc15Guest()){
  // The host checks that the first press actually reached a throwable branch.
  qc15Send({type:'pose',p:[P.x,P.y,P.z,P.yaw,P.pitch],held:hotbar[activeSlot]},qc15Room);
  qc15Action('use',{throwRepeat:true,throwId:h.id,throwIndex:h.index,throwOff:h.off});
 }else qcWithOffHand(h.off,()=>qcTryHeldThrow(h.id));
 h.next=now+(h.id===300?1000:180);
}
function qcRepeatPlacement(dt){
 if(!qcHeldBlock)return;
 const id=hotbar[activeSlot];
 if(!qcLiveInput()||id!==qcHeldBlock||gameMode==='spectator'||gameMode==='survival'&&!(P.inv[id]>0)){qcHeldBlock=0;return}
 qcPlaceDelay-=dt;if(qcPlaceDelay>0)return;qcPlaceDelay+=.16;
 if(id===81||id===QC_KELP)return;
 if(qcFrameTarget()){qcHeldBlock=0;return}
 const h=ray(id!==81);if(!h)return;
 const target=get(...h.c);
 if(!sneakDown()&&(qcDeepRedOre(target)||qcJoinedChestId(target)||[29,30,48,116,220,221,452].includes(target)||DOOR.has(target)||QC_PANEL_FORMS.has(target)||GATE.has(target)||OPEN_GATE.has(target)))return;
 if(qcCompostBlock(target)&&!sneakDown())return;
 handSwing=.24;
 // Repeat uses the same immediate mesh lane as the initial click.
 qc15UserMeshDepth++;
 try{qcPlaceBlock(id,h,target)}finally{qc15UserMeshDepth--;}
}
function qcSpongeAbsorb(p,displaced){
 const [x,y,z]=p;
 let n=Number(isWater(displaced));const drained=[];
 for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++)for(let dz=-4;dz<=4;dz++){
  const a=x+dx,b=y+dy,c=z+dz;if(!isWater(get(a,b,c)))continue;
  if(!qcCoralDrain(a,b,c,get(a,b,c)))setBlock(a,b,c,0,true);
  drained.push([a,b,c]);n++;
 }
 if(n){
  // Do not immediately erase the player's sponge work by replaying queued
  // inflow at its edge. A new bucket source can wake these shores again.
  const drainedCells=new Set(drained.map(([x,y,z])=>idx(x,y,z)));
  let kept=0;
  for(const pos of waterQueue){
   const [x,y,z]=pos;
   if(drainedCells.has(idx(x,y,z))||QC_RS_DIR.some(([dx,dy,dz])=>inside(x+dx,y+dy,z+dz)&&drainedCells.has(idx(x+dx,y+dy,z+dz))))continue;
   waterQueue[kept++]=pos;
  }
  waterQueue.length=kept;waterDirty=true;
  qcFluidSound(displaced===210||qcDimName==='sift'?210:9,{x:x+.5,y:y+.5,z:z+.5},true,.2);
 }
 return n;
}
function qcSnowReplaceable(id){return isSnowLayer(id)&&snowDepth(id)<8}
function qcDoubleSlabAt(p){return inside(...p)?qc15DoubleSlabs.get(idx(...p)):undefined}
function qcJoinSlabs(p,slab,held){
 const before=get(...p);
 setBlock(...p,slab.block);
 if(collides(P.x,P.y,P.z)){setBlock(...p,before);return false}
 qc15DoubleSlabs.set(idx(...p),slab.lower);
 if(gameMode==='survival'){qcTakeInvStack(held,qcHeldStack(held),1);renderBar()}
 placeSound(held,p);haptic();return true;
}
function qcPlaceBlock(id,h,target){
 if(qcCBItem(id)&&!qcCBCanEdit())return false;
 if(qcAdventure)return false;
 if(QC_CORAL.get(id)?.form)return qcCoralPlace(id,h,target);
 if(id===QC_TURTLE_EGG&&qcTurtleEggCount(target)){
  const n=qcTurtleEggCount(target);if(n>=4||gameMode==='survival'&&!(P.inv[id]>0))return;
  setBlock(...h.c,QC_TURTLE_EGG_FORMS[n]);qcMobConsume(id);placeSound(id,h.c);haptic();return true;
 }
 if(id===QC_KELP)return;
 if(id===QC_LILY_PAD){
  if(gameMode==='survival'&&!(P.inv[id]>0)||target!==9)return;
  const [x,wy,z]=h.c,y=wy+1;
  if(!inside(x,y,z)||get(x,y,z)||!qcLilySource(x,y,z))return;
  qc14LilyDirs.set(idx(x,y,z),qc14LilyTurn(P.yaw));setBlock(x,y,z,id);
  if(collides(P.x,P.y,P.z)){setBlock(x,y,z,0);return}
  if(gameMode==='survival'){qcTakeInvStack(id,qcHeldStack(id),1);renderBar()}
  placeSound(id,h.c);haptic();return true;
 }
  const qcBed=id===48||QC_BEDS.has(id);if(!qcBed&&!placeable(id)&&id!==QC_REDSTONE_DUST)return;
  if(gameMode==='survival'&&(P.inv[id]||0)<=0)return;
  if(id===83&&qcSnowReplaceable(target)&&h.dy<0&&Math.abs(h.hitY-(h.c[1]+snowDepth(target)/8))<.045){
   const depth=snowDepth(target),next=depth>=7?55:SNOW_LAYERS[depth];
   setBlock(...h.c,next);
   if(collides(P.x,P.y,P.z)){setBlock(...h.c,target);return}
   if(gameMode==='survival'){qcTakeInvStack(id,qcHeldStack(id),1);renderBar()}
   placeSound(id,h.c);haptic();return true;
  }
  const slab=SLAB_VARIANTS.get(id),existing=SLAB_VARIANTS.get(target);
  if(slab&&existing?.lower===slab.lower){
   const mid=h.c[1]+.5,joins=(existing.top?h.dy>0:h.dy<0)&&Math.abs(h.hitY-mid)<.035;
   if(joins)return qcJoinSlabs(h.c,slab,id);
  }
  // Clicking a neighboring face in the exposed half may fill the half too.
  const next=h.placePrev;
  if(slab&&next&&next[1]===h.c[1]){
   const before=SLAB_VARIANTS.get(get(...next));
   if(before?.lower===slab.lower&&before.top===(h.hitY-next[1]<.5))return qcJoinSlabs(next,slab,id);
  }
  const coversLava=!soft(id)&&!isLava(id),replacesHitSnow=qcSnowReplaceable(target)&&id!==83;
  const replaceHere=h.water||coversLava&&isLava(target)||qcReplaceableGrass(target)||replacesHitSnow;
  let p=replaceHere?h.c:next||h.prev;
  // A direct click on snow uses its supporting face, not the direction the
  // player approached the snow from. A clicked wall keeps its own face.
  if(replacesHitSnow)h={...h,c:[p[0],p[1]-1,p[2]],prev:p,hitY:p[1],dy:Math.min(-.01,h.dy)};
   if(id===QC_STRING&&(target===77||target===102)){
    const [x,y,z]=h.c;let top=y;
    while(top+1<H&&get(x,top+1,z)===target)top++;
    p=[x,top+1,z];
    if(!inside(...p)||get(...p))return;
   }
   if(id===QC_STRING&&target===103){
    const [x,y,z]=h.c;let bottom=y;
    while(bottom>1&&get(x,bottom-1,z)===103)bottom--;
    p=[x,bottom-1,z];
    if(bottom<=1||get(...p))return;
   }
   if(p&&p[1]>=H){qcTouchBuildCeiling();return}
   if(!p||!inside(...p))return;
   const old=get(...p),replaceSnow=qcSnowReplaceable(old)&&id!==83,overgrowth=qcReplaceableGrass(old)||replaceSnow;
   if(qcCampfireId(id)&&qcFlowableWater(old))return;
   if(id===QC_TURTLE_EGG&&(old&&!replaceSnow||get(p[0],p[1]-1,p[2])!==5||qcTurtleEggs.size>=256))return;
   if(id===QC_CAKE&&((old&&!overgrowth)||!qcSolid(get(p[0],p[1]-1,p[2]))))return;
   const oldGrassMate=qcTallUndergrowth(old)?[p[0],p[1]+(qcTallPlantTop(old)?1:-1),p[2]]:null;
   const oldGrassMateId=oldGrassMate?get(...oldGrassMate):0;
   if(id===QC_SUNFLOWER&&(!qcSunflowerSoil(get(p[0],p[1]-1,p[2]))||!inside(p[0],p[1]+1,p[2])||get(p[0],p[1]+1,p[2])||old!==0&&!overgrowth))return;
   if(qcTallPlantTop(id)&&(!inside(p[0],p[1]+1,p[2])||get(p[0],p[1]+1,p[2])))return;
   if(qcTallPlantTop(id)&&!(old===0||overgrowth))return;
  const torchMount=qcAnyTorch(id)||qcLadders.has(id)?qcSideAxis(p,h):0;
   if(qcAnyTorch(id)&&(old!==0&&!overgrowth||p[1]<h.c[1]||!qcTorchSupported(...p,torchMount)))return;
   if(old!==0&&!qcFlowableWater(qcAquaticFluid(old))&&old!==LAVA_FLOW&&!(coversLava&&old===LAVA_SOURCE)&&!overgrowth&&!(old===81&&qcWashableFlowers.has(id)))return;
   if(qcWashableFlowers.has(id)&&isWater(old)){
    if(gameMode==='survival'){
     qcTakeInvStack(id,qcHeldStack(id),1);
     spawnDrop(p[0]+.5,p[1]+.15,p[2]+.5,id,0,1.2,0,.45);dirty=true;renderBar();
    }
    qcFluidSound(old,{x:p[0],y:p[1],z:p[2]});return true;
   }
   const topHalf=replaceHere?Math.abs(h.dy)<.5&&h.hitY-p[1]>=.5:p[1]<h.c[1]||p[1]===h.c[1]&&h.hitY-h.c[1]>=.5;
   let placing=slab?(topHalf?slab.upper:slab.lower):qcBed?48:qcRSPlacement(id,p,h,replaceSnow);
   if(placing<0)return;
   const bellMount=id===QC_VILLAGE_BELL?qcVillageBellPlacement(p,h):0;
   if(bellMount<0||id===QC_VILLAGE_BELL&&old&&!overgrowth)return;
   const trophyMount=qcTrophyHead(id)?qcTrophyPlacement(p,h):0;
   if(trophyMount<0||qcTrophyHead(id)&&old&&!overgrowth)return;
   const grindstoneMount=id===QC_GRINDSTONE?qcGrindstonePlacement(p,h):0;
   if(grindstoneMount<0||id===QC_GRINDSTONE&&old&&!overgrowth)return;
   if(qcEndRod(id))placing=qcEndRodBlock(p,h.c);
   if(id===QC_AMETHYST_CLUSTER){
    const facing=QC_ROD_NORMALS.findIndex(normal=>normal.every((v,i)=>p[i]-h.c[i]===v));
    if(facing<0||old&&!overgrowth)return;
    placing=QC_AMETHYST_FACINGS[facing];
    if(!qcAmethystSupported(...p,placing))return;
   }
   if(QC_BAMBOO_GATE_FORMS.has(id))placing=QC_BAMBOO_GATE_FORMS.get(id).base+((Math.round(P.yaw/(Math.PI/2))%2+2)%2);
   const panel=QC_PANEL_FORMS.get(id);
   if(panel){
    if(panel.door){const floor=get(p[0],p[1]-1,p[2]);if(soft(floor)||SHAPED.has(floor))return}
    placing=panel.base+qcPanelDirection(p,h)+(!panel.door&&topHalf?4:0);
   }
   if(QC_SIGN_FORMS.has(id)){
    if(old&&!overgrowth)return;
    placing=qcSignPlacement(id,p,h.c);if(!placing)return;
   }
   if(qcFruitFacings.has(id))placing=qcFruitFacings.get(id).base+((Math.round(P.yaw/(Math.PI/2))%4+6)%4);
   if(qcStairs.has(id)){
    const dir=((Math.round(P.yaw/(Math.PI/2))%4)+4)%4;
    placing=qcStairs.get(id).stairs+dir+(topHalf?4:0);
   }
    if(QC_SPIKES.has(id)){
     const [x,y,z]=p,below=qcSpikeSupport(x,y,z,false,id),above=qcSpikeSupport(x,y,z,true,id);
     if(!above&&!below)return;
     const clicked=QC_SPIKES.get(target);
     const fromTip=clicked&&x===h.c[0]&&z===h.c[2]&&y===h.c[1]+(clicked[1]?-1:1);
     if(fromTip){
      if(!qcSameSpikeFamily(id,target)||!(clicked[1]?above:below))return;
      placing=qcSpikeForm(id,clicked[1]);
     }else placing=qcSpikeForm(id,above&&(y<h.c[1]||!below));
    }
    if(old===placing)return;
   const level=qcFlowableWater(qcAquaticFluid(old))?wl.get(idx(...p)):undefined,up=[p[0],p[1]+1,p[2]];
  if(id===239){
   if(gameMode!=='creative'||!['overworld','sift'].includes(qcDimName)||old!==0||
      ![[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]].some(([a,b,c])=>{
       const v=get(p[0]+a,p[1]+b,p[2]+c);return v===239||!soft(v);
      }))return;
  }
  if(id===236&&(gameMode!=='creative'||old!==0))return;
  if(QC_CARPETS.has(id)&&(old&&!overgrowth||!qcCarpetSupport(...p)))return;
  let lanternMount=0;
  if(QC_LANTERNS.has(id)){
   if(old&&!overgrowth)return;
   const [x,y,z]=p,bottom=qcLanternAnchor(x,y,z,false),top=qcLanternAnchor(x,y,z,true);
   const side=qcSideAxis(p,h);
   if(side&&qcLanternWallAnchor(x,y,z,side))lanternMount=side;
   if(!lanternMount&&!bottom&&!top)return;
   const hang=!lanternMount&&top&&(p[1]<h.c[1]||!bottom);
   placing=(id>=224?224:222)+(hang?1:0);
  }
   if(id===81){const f=get(...p);if(f!==9&&f!==210)return;if(f===210){if(!qcKelpBed(p[0],p[1]-1,p[2]))return;placing=QC_SIFT_SEAGRASS}}
  if(PLANT.has(id)){
   const [x,y,z]=p,u=get(x,y-1,z);
   if(qcLadders.has(id)){if(old&&!overgrowth||!qcLadderSupport(x,y,z,torchMount))return}
   else if(qcNetherVineDir(id)){if(old&&!overgrowth||!qcNetherVineSupported(x,y,z,id))return}
   else if(qcIsBerryVine(id)){if(old&&!overgrowth||!qcBerryVineAttached(x,y,z))return}
   else if(qcIsChorus(id)){if(old&&!overgrowth||!qcEndSoil(u)&&u!==208&&!horizontal.some(([a,b])=>get(x+a,y,z+b)===208))return}
   else if(QC_NATIVE_PLANT_SOILS.has(id)){if(old&&!overgrowth||!QC_NATIVE_PLANT_SOILS.get(id).includes(u))return}
   else if(id===QC_COBWEB){if(old&&!overgrowth)return}
   else if(id===103){if(old&&!overgrowth||!vineAnchored(x,y,z))return}
    else if(id===102){if(old&&!overgrowth||!bambooSupport(u))return}
    else if(id===QC_CACTUS_FLOWER){if(old&&!overgrowth||![1,2,55,61,106,229,235].includes(u))return}
    else if(id===62){if(old&&!overgrowth||u!==5)return}
    else if(id===77){if(u!==77&&!qcCaneGround(x,y,z))return}
   else if(!(qcSaplingWood.has(id)?[1,2,55,106,229,235]:[1,2,5,55,106,229,235]).includes(u))return;
  }
  const bedDir=((Math.round(P.yaw/(Math.PI/2))%4)+6)%4,[bdx,bdz]=QC15_BED_DIRS[bedDir];
  const bedHead=[p[0]+bdx,p[1],p[2]+bdz];
  if(qcBed&&(!inside(...bedHead)||get(...bedHead)||soft(get(bedHead[0],bedHead[1]-1,bedHead[2]))))return;
  const legacyDoor=DOOR_CLOSED.has(id),pairedDoor=legacyDoor||panel?.door;
  if(pairedDoor&&(!inside(...up)||get(...up)))return;
  const legacyDoorAxis=legacyDoor?qcPanelDirection(p,h)+1:0;
  setBlock(...p,placing,false,placing===QC_VILLAGE_BELL?bellMount:qcTrophyHead(placing)?trophyMount:placing===QC_GRINDSTONE?grindstoneMount:QC_LANTERNS.has(placing)?lanternMount:(qcAnyTorch(placing)||qcLadders.has(placing))?torchMount:qcRSAttachable(placing)?qcRSMount(p,h):placing===QC_BARREL?(p[1]<h.c[1]?5:qcSideAxis(p,h)):qcAxisBlocks.has(placing)?qcSideAxis(p,h):legacyDoorAxis);if(pairedDoor)setBlock(...up,panel?.door?placing+4:id,false,legacyDoorAxis);if(qcTallPlantTop(id)||id===QC_SUNFLOWER)setBlock(p[0],p[1]+1,p[2],id===QC_SUNFLOWER?QC_SUNFLOWER_TOP:qcTallPlantTop(id),true);if(qcBed){
   setBlock(...bedHead,116);qc15BedDirs.set(idx(...p),bedDir);qc15BedDirs.set(idx(...bedHead),bedDir);
   if(QC_BEDS.has(id)){qcBedColors.set(idx(...p),id);qcBedColors.set(idx(...bedHead),id)}
  }
  if(collides(P.x,P.y,P.z)){setBlock(...p,old===LAVA_FLOW?0:old);if(oldGrassMateId&&qcTallUndergrowth(oldGrassMateId))setBlock(...oldGrassMate,oldGrassMateId,true);if(level!==undefined)wl.set(idx(...p),level);if(pairedDoor)setBlock(...up,0);if(qcBed)setBlock(...bedHead,0);return}
  if(gameMode==='survival'){qcTakeInvStack(id,qcHeldStack(id),1);renderBar()}
  if(old===QC_KELP&&loose(id))qcDropCrushedKelp(...p);
  if(placing===QC_BARE_VINE)qcBerryTimers.set(idx(...p),18+Math.random()*16);
  if(id===36&&qcSpongeAbsorb(p,old)){
   setBlock(...p,QC_WET_SPONGE,true);
  }else if(id===QC_WET_SPONGE&&qcDimName==='nether'){
   setBlock(...p,36,true);sfx('hiss');spawnParticles(p[0]+.5,p[1]+.9,p[2]+.5,'#cfd4d9',6);
  }
  if(placing===234&&qcDimName==='overworld')qcTryEndFrame(...p);
 if(placing===QC_PUMPKIN||qcFruitFacings.get(placing)?.base===QC_CARVED_PUMPKIN)qcGolemCheckBuild(...p);
  placeSound(qcBed?id:placing,p);return true;
}
const qcPearls=[];
function qcClearPearls(){
 for(const p of qcPearls)disposeMesh(p.mesh,true);
 qcPearls.length=0;
}
function qcTeleportBody(x,y,z,requireGround=true){
 if(!inside(Math.floor(x),Math.floor(y+STAND_HEIGHT),Math.floor(z))||
    collides(x,y,z,STAND_HEIGHT)||requireGround&&!collides(x,y-.10,z,STAND_HEIGHT)||
    [get(x|0,Math.floor(y),z|0),get(x|0,Math.floor(y-.10),z|0)].some(v=>isLava(v)||qcIsFire(v)))return false;
 P.x=x;P.y=y;P.z=z;P.vx=P.vy=P.vz=0;P.ground=false;P.qcMeleeJump=false;qcClearPlayerImpact();
 P.fallPeak=null;dirty=true;
 spawnParticles(x-.5,y,z-.5,'#ac67e0',10);
 return true;
}
function qcPearlTeleport(p){
 const a=Math.floor(p.x),b=Math.floor(p.y),c=Math.floor(p.z),list=[];
 for(const y of [b,b+1,b-1,b+2,b-2])for(let x=a-1;x<=a+1;x++)for(let z=c-1;z<=c+1;z++)
  list.push([x+.5,y,z+.5,Math.hypot(x+.5-p.x,y-p.y,z+.5-p.z)]);
 list.sort((a,b)=>a[3]-b[3]);
 for(const [x,y,z] of list)if(qcTeleportBody(x,y,z))return true;
 for(const [x,y,z] of list)if(Math.hypot(x-p.x,y-p.y,z-p.z)<=1.7&&qcTeleportBody(x,y,z,false))return true;
 return false;
}
function qcThrowPearl(owner=null){
 if(qcPearls.length>=8)return;
 const mesh=new THREE.Mesh(pGeo,new THREE.MeshBasicMaterial({color:0x35b49d}));
 mesh.position.copy(qcEyeOrigin());scene.add(mesh);
 qcPearls.push({mesh,v:qcEyeDirection().multiplyScalar(16),t:4,owner});qcMobConsume(300);sfx('throw');
}
function qcStepPearls(dt){
 for(let i=qcPearls.length-1;i>=0;i--){
  const q=qcPearls[i],p=q.mesh.position;
  const n=Math.max(1,Math.ceil(q.v.length()*dt/.17)),slice=dt/n;let hit=false;
  for(let j=0;j<n;j++){
   if(!qcBubbleProjectileMotion(q,p,slice,10))q.t-=slice;
   if(q.qcBubbleHeld&&qcBubbleTouchedPlayer(p)){hit=true;break}
   p.addScaledVector(q.v,slice);
   if(!inside(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))){q.t=0;break}
   const id=get(p.x|0,Math.floor(p.y),p.z|0);
   if(qcCrystalProjectile(p)){hit=true;break}
   if((qcSolid(id)&&boxes(p.x|0,Math.floor(p.y),p.z|0,id).some(b=>
      p.x>=Math.floor(p.x)+b[0]/16&&p.x<=Math.floor(p.x)+b[3]/16&&
      p.y>=Math.floor(p.y)+b[1]/16&&p.y<=Math.floor(p.y)+b[4]/16&&
      p.z>=Math.floor(p.z)+b[2]/16&&p.z<=Math.floor(p.z)+b[5]/16))||
      mobs.some(m=>!m.dead&&Math.hypot(m.x-p.x,m.z-p.z)<(QC_TYPES[m.qcType]?.r??.35)&&p.y>=m.y&&p.y<m.y+(QC_TYPES[m.qcType]?.h??1.1))){
    hit=true;break;
   }
  }
  if(hit||q.t<=0){
   if(hit){
    const land=()=>{if(qcPearlTeleport(p)){sfx('click');qcPearlArrivalMite();return true;}return false;};
    const a=q.owner,r=qc15Room;
    if(!a)land();
    else if(r?.host&&a.hp>0&&qc15Roster.some(row=>row.id===a.netId&&row.ready)&&r.accounts.get(a.netId)===a&&qc15WithPlayer(a,land))
     qc15Send({type:'move',to:a.netId,data:a.p},r);
   }
   disposeMesh(q.mesh,true);qcPearls.splice(i,1);
  }
 }
}
function qcEatChorus(audio=true){
 const d=qcEyeDirection();const yaw=P.yaw,dx=Math.hypot(d.x,d.z)>.025?d.x:-Math.sin(yaw),dz=Math.hypot(d.x,d.z)>.025?d.z:-Math.cos(yaw),len=Math.hypot(dx,dz)||1;
 const ox=P.x,oy=P.y,oz=P.z;
 for(let r=4.80-Math.random()*.65;r>=.9;r-=.33){
  const x=ox+dx*r/len,z=oz+dz*r/len;
  if([oy,Math.floor(oy),Math.floor(oy)+1,Math.floor(oy)-1].some(y=>Math.hypot(x-ox,y-oy,z-oz)<=5&&qcTeleportBody(x,y,z)))break;
 }
 if(gameMode==='survival'){P.hg=Math.min(20,P.hg+4);qcMobConsume(QC_CHORUS_FRUIT);updateStatsUI()}
 if(audio)sfx('eat');haptic();
}
function qcFortuneExtra(level,rand=Math.random){return level>0?Math.floor(rand()*(level+1)):0}
function qcFortuneFlint(level){return [.20,.30,.50,1][level]??.20}
function qcFortuneDropCount(target,drop,tool,silk,luck,rand=Math.random){
 if(silk)return 1;
 if(target===QC_CHORUS_FLOWER&&drop===QC_CHORUS_FRUIT)return qcChorusfruitCount();
 if(target===QC_BOOKSHELF)return rand()<.5?2:3;
 const kind=qcToolStats(tool)?.kind;
 if(qcAmethystCluster(target))return kind==='pick'?4*(luck>0?Math.max(1,Math.floor(rand()*(luck+2))):1):2;
 if(target===QC_MELON)return Math.min(9,3+Math.floor(rand()*5)+qcFortuneExtra(kind==='axe'?luck:0,rand));
 if(target===467)return 2+Math.floor(rand()*3)+qcFortuneExtra(kind==='axe'?luck:0,rand);
 const base=target===QC_LAPIS_ORE||target===7907?3+Math.floor(rand()*3):target===QC_RS_QUARTZ_ORE||qcDeepRedOre(target)?2+Math.floor(rand()*3):
  target===QC_NETHER_GOLD?2+Math.floor(rand()*5):1;
 const ore=qcDeepOreById.has(target)||qcRawOreDrops.has(target)||[24,88,QC_LAPIS_ORE,QC_REDSTONE_ORE,QC_EMERALD_ORE,QC_PEARL_ORE,QC_NETHER_GOLD,QC_RS_QUARTZ_ORE].includes(target);
 return kind==='pick'&&ore&&luck?base*Math.max(1,Math.floor(rand()*(luck+2))):base;
}
function qcHarvestSnow(pos,target,tool){
 const [x,y,z]=pos,layer=isSnowLayer(target),info=qcToolStats(tool),shovel=info?.kind==='shovel',silk=qcEnchantLevel(tool,'silk')>0;
 setBlock(x,y,z,layer?SNOW_LAYERS[snowDepth(target)-2]||0:0);
 if(gameMode==='survival'&&(shovel||silk)){
  const rank=[1,2,3,2,4,5,5,3][info.tier]??1;
  spawnDrop(x+.5,y+.34,z+.5,silk?(layer?83:target):84,0,1.7,0,.15,silk?1:rank+(layer?0:1));
  qcWearItem(tool);
 }
 breakSound(target,pos);haptic();
}
function qcMeleeCritMedium(x,y,z){
 const bx=Math.floor(x),bz=Math.floor(z);
 for(const offset of [.12,.9]){
  const type=get(bx,Math.floor(y+offset),bz);
  if(isWater(type)||isLava(type))return true;
 }
 return qcPlayerClimbable(x,y,z,playerHeight())||qcPlayerInCobweb(x,y,z,playerHeight());
}
function qcMeleeCritical(){
 if(qc15Acting)return qc15GuestMeleeCritical(qc15Acting);
 return !!(P.qcMeleeJump&&P.vy<-.2&&!P.ground&&!P.fly&&!qcSwimming&&!qc15Sleeping&&!qcRidingBoat&&
  qcTransportRiding===null&&!qcMountForPlayer()&&!qcMeleeCritMedium(P.x,P.y,P.z));
}
function qcMeleeHit(id,wear,tryCritical=true){
 const base=qcWeakAttack(qcMeleeDamage(id,wear)+3*qcEffectLevel(P,'strength'),P);
 const critical=base>0&&tryCritical&&qcMeleeCritical();
 return {damage:critical?base*1.5:base,critical};
}
function qcMeleeCritFx(x,y,z,relay=false){
 spawnParticles(x-.5,y-.5,z-.5,'#fff1b8',10);
 spawnParticles(x-.5,y-.5,z-.5,'#f4a862',5);
 if(relay)qcNetworkMeleeCritFx(x,y,z);
}
function act(put,done,frameChecked=false){
 qc15UserMeshDepth++;
 try{return qcActImpl(put,done,frameChecked)}finally{qc15UserMeshDepth--;}
}
function qcPlantBreakParticles([x,y,z],id){
 if(gameMode!=='survival'||Math.abs(P.x-(x+.5))>18||Math.abs(P.y-(y+.5))>18||Math.abs(P.z-(z+.5))>18)return;
 const other=qcTallPlantTop(id)||qcTallPlantBase(id)||(id===QC_SUNFLOWER?QC_SUNFLOWER_TOP:id===QC_SUNFLOWER_TOP?QC_SUNFLOWER:0);
 const yy=y+(qcTallPlantBase(id)||id===QC_SUNFLOWER_TOP?-1:1);
 const color=block=>COL[T[block]?.[1]]||(QC_WART_IDS.includes(block)?'#8a3443':qcAquaticPlant(block)?'#4e9871':'#73a552');
 const pair=other&&get(x,yy,z)===other;
 spawnParticles(x,y,z,color(id),pair?4:8);
 if(pair)spawnParticles(x,yy,z,color(other),4);
}
function qcShovelPackPath(tool,pos,target){
 if(!qcToolType(tool,'shovel')||!qcDirtPathSoils.has(target))return false;
 const [x,y,z]=pos;
 if(get(x,y+1,z))return false;
 setBlock(x,y,z,QC_DIRT_PATH);qcWearItem(tool);placeSound(QC_DIRT_PATH,pos);haptic();return true;
}
function qcActImpl(put,done,frameChecked=false){
 if(gameMode==='spectator')return put&&!qcChatOpen()&&qcRSSpectatorClick();
 if(qcAdventure&&!put&&done)return false;
 if(typeof qc15Action==='function'&&qc15Action(put?'use':'hit',{done:!!done})){
  if(!put&&!done&&sneakDown()&&qcAimedNoteBlock())mining=false;
  return false;
 }
 if((qcChatOpen()&&!(typeof qc15Remote==='function'&&qc15Remote()))||gameMode==='spectator')return false;
 let id=qcHandItem(put&&qcOffUse);if(gameMode==='survival'&&!(P.inv[id]>0))id=0;
 if(qcStandInteract(put,id,done))return true;
 if(put&&id!==QC_LEAD&&qcTryVillageInteract())return true;
 if(put&&qcLeadUse(id)){handSwing=.24;return true}
 if(put&&!frameChecked&&qcFrameInteract(true,id,done,1)){handSwing=.24;return true}
 if(put&&id===QC_ROD&&qcBobber?.rodIndex===qcHeldStack(id)&&qcBobber.off===qcOffUse)return qcUseFishingRod(id);
 if(put&&qcRecords.size){
  const musicHit=ray();
  if(musicHit&&get(...musicHit.c)===221&&qcRecords.has(idx(...musicHit.c))){
   qcUseMusicBlock(musicHit.c,221,id,musicHit.prev);haptic();return true;
  }
 }
 if(put&&!sneakDown()&&!(typeof qc15Remote==='function'&&qc15Remote())){
  const hit=ray();if(hit&&qcHopperId(get(...hit.c)))return qcOpenChest(hit.c);
 }
 if(!done&&!put&&typeof qc15MeleePlayer==='function'&&qc15MeleePlayer(id)){mining=false;return true}
 if(!done&&!put&&qcCrystalMelee()){mining=false;handSwing=.24;return true}
 if(!done&&!put&&qcTryReflectFireball()){mining=false;handSwing=.24;return true}
 if(!done&&(put||gameMode!=='creative')&&qcDragonEggInteract())return true;
 handSwing=.24;
 if(typeof qcDarkVibration==='function')qcDarkVibration(playerHeight()>1.71?(put?1.28:1.52):(put?.23:.38));
 if(put&&typeof qcLoomInteract==='function'&&qcLoomInteract(ray()))return true;
 if(qcSpecialInteract(put,id))return true;
 if(qcFrameInteract(put,id,done,put?2:0))return true;
 const noteHit=(put||sneakDown())?qcAimedNoteBlock():null;
 if(noteHit){
  if(put){qcPlayNoteBlock(noteHit.c,true);haptic();return true}
  if(!aimMob(Math.min(3.5,noteHit.dist))){mining=false;if(!done){qcPlayNoteBlock(noteHit.c);haptic()}return true}
 }
 if(put&&qcSulfurInteract(id))return true;
 if(put){const q=ray();if(q&&get(...q.c)===QC15_LECTERN){qc15UseLectern(q.c,id);return true}}
 if(put&&qc16StationInteract((()=>{const h=ray();return h?get(...h.c):0})(),id))return true;
 if(put&&qcCampfireUse(id))return true;
 if(put&&qcOpenBook(id))return true;
 if(put&&qcUseComposter(id))return true;
 if(put&&qcCauldronUse(id))return true;
 if(put&&qcMountInteract(id))return true;
 if(put&&qcTryBreed(id))return true;
 if(put&&!sneakDown()){
  const h=ray();if(h&&qcDeepRedOre(get(...h.c))){qc14TouchOre(...h.c);return true}
 }
 if(put&&qcSpawnerInteract(id))return true;
 if(put){
  const h=ray();if(h&&(qcSignInteract(h,id)||qcStripWood(id,h.c)||qcCopperInteract(id,h.c)||(!sneakDown()&&qcTransportAim()?.id!==QC_CHEST_CART&&qcOpenChest(h.c))))return true;
 }
 if(put&&id===300)return qcTryHeldThrow(id);
 if(put&&id===QC_CHORUS_FRUIT)return qcRequestHeldFood(id);
 if(qcTransportUse(put,id,done)||qcUseBoat(put,id,done))return true;
 if(put&&qcUseCakeAndMilk(id))return true;
 if(qcUseBucket(put,id))return true;
 if(put&&qcIsPickle(id))return qcPlacePickles(id);
 if(put&&qcHarvestHive(id))return true;
 if(qcBrewUse(put,id))return true;
 if(put&&qcInteractBlab(id))return true;
 if(qcDimensionInteract(put,id))return true;
 if(qcTryMobSpecial(put,id))return true;
 if(put&&id===37){
  const sheep=aimMob(Math.min(3.5,ray()?.dist??3.5));
  if(sheep?.kind==='sheep'){if(shearSheep(sheep))qcWearItem(id);return true}
 }
 if(put&&(id===92||id===QC_TRIDENT))return false;
 if(put&&(id===QC_FIREBALL||id===84||id===85))return qcTryHeldThrow(id);
 if(put&&id===QC_SPYGLASS){qcSpyglassActive=!qcSpyglassActive;sfx('click');return true}
 if(put&&id===QC_ROD)return qcUseFishingRod(id);
 if(put&&id===QC_CARVED_PUMPKIN&&sneakDown()&&qcEquipArmor(id))return true;
 if(put&&qcFarmShear(id))return true;
 if(put&&id===82){
  const h=ray();
  if(h&&qcSunflower(get(...h.c))){
   qcMobConsume(id);const [x,y,z]=h.c;
   spawnDrop(x+.5,y+.35,z+.5,QC_SUNFLOWER);spawnParticles(x,y+.45,z,'#b1d66a',7);sfx('plc');haptic();return true;
  }
 }
 if(put&&qcBoneMealPickles(id))return true;
 if(put&&qcUseKelp(id))return true;
 if(put&&qcFarmUse(id))return true;
 if(put&&!qcIsBerryVine(id)&&qcBerryInteract())return true;
 if(put&&(qcFoodIsSpecial(id)||FOOD_VAL[id]))return id===QC_HONEY_BOTTLE?qcConsumeFood(id):qcRequestHeldFood(id);
 if(!put){
  const m=aimMob(Math.min(3.5,ray()?.dist??3.5));
  if(m){
   // A click that hit an entity cannot become a held mining action after the mob moves or dies.
   mining=false;creativeMineT=mineT=0;mineKey='';$('cross').textContent='+';
   const wear=qcInvWear[id]?.[qcStackOffset(id,qcHeldStack(id))];
   const {damage:hitDamage,critical}=qcMeleeHit(id,wear,!done);
   if(!hitDamage)return true;
   m.hp-=qcMitigateDamage(m,hitDamage);if(id===QC_TRIDENT)qcWearItem(id);else if(QC_TOOL_BY_ID.has(id))qcWearItem(id,qcToolType(id,'sword')?1:2);if(qcEnchantments(wear).flame)qcEnchantBurn(m);qcKnockMob(m,qcMeleeKnockback(wear));qcMarkMobHurt(m,.35);sfx('hit');if(qcCanPlayMobVoice(m))sfx('mob',m);haptic();
   if(critical)qcMeleeCritFx(m.x,m.y+(m.h??1)*.6,m.z,true);
   if(m.qcType)qcMobProvoke(m,17);
   else if(!m.hostile){m.yaw=Math.atan2(m.x-P.x,m.z-P.z);m.walk=true;m.timer=2.5}
   if(m.hp<=0){m.dead=.45;if(m.qcType==='wither_skeleton')m.qcPlayerLooting=qcEnchantments(wear).looting||0;}
   return true;
  }
 }
 // Water is a placement target, but remains transparent to mining and bucket selection.
 const eggType=put?EGGS.get(id)?.[0]:null,aquaticEgg=qcIsAquaticEgg(eggType)||eggType==='turtle';
 const h=ray(put&&id!==81&&(placeable(id)||id===QC_REDSTONE_DUST||QC_BEDS.has(id)||aquaticEgg),false,false,put&&placeable(id)&&!soft(id));if(!h)return false;
 if(put&&eggType){
  const surface=get(...h.c),snow=isSnowLayer(surface);
  const p=snow||aquaticEgg&&isWater(surface)?h.c:h.prev;
  if(!p||!inside(...p))return false;
  const feet=p[1]+(snow?snowDepth(surface)/8:0);
  if(spawnEggMob(id,p[0]+.5,feet,p[2]+.5)){
   if(gameMode==='survival'){qcTakeInvStack(id,qcHeldStack(id),1);renderBar()}dirty=true;sfx('plc');haptic();
  }else if(qcEggSpawnCount()>=QC_MANUAL_EGG_LIMIT||mobs.filter(m=>m.qcType&&!m.dead&&m.hp>0).length>=QC_SPECIAL_TOTAL_LIMIT){
   showItemToast(qc13Text('Mob limit reached.','Лимит мобов достигнут.','Досягнуто ліміту істот.','Límite de criaturas alcanzado.'));
  }
  return true;
 }
 if(!put&&gameMode==='creative'&&qcToolType(id,'sword'))return true;
 if(!put&&gameMode==='survival'&&!done)return true;
 if(put){
  if(id===82){
   const [x,y,z]=h.c,t=get(x,y,z);
   if(qcHugeMushroomTypes.has(t)){if(!qcGrowHugeMushroom(x,y,z))return false}
   else if(t===QC_FERN){
    if(!inside(x,y+1,z)||get(x,y+1,z))return false;
    setBlock(x,y,z,QC_TALL_FERN,true);setBlock(x,y+1,z,QC_TALL_FERN_TOP,true);
   }
   else if(qcAzaleaPlants.has(t)){if(!qcAzaleaTree(x,y,z))return false}
   else if(t===QC_END_SAPLING){if(!qcGrowEndTree(x,y,z))return false}
   else if(t===QC_CHORUS_FLOWER){if(!qcGrowChorus(x,y,z))return false}
   else if(qcFungusWood.has(t)){if(!qcGrowNetherFungus(x,y,z))return false}
   else if(qcNetherVineDir(t)){if(!qcGrowNetherVineTip(x,y,z,t))return false}
   else if(qcBoneMealRegional.has(t)||t===1||t===106||t===211){if(!qcPaintRegionalGround(x,y,z,t))return false}
   else if(t===QC_BARE_VINE){setBlock(x,y,z,QC_BERRY_VINE,true);qcBerryTimers.delete(idx(x,y,z))}
   else if(qcSaplingWood.has(t)){if(!growSaplings(0,idx(x,y,z)))return false}
   else return false;
   if(gameMode==='survival'){qcTakeInvStack(id,qcHeldStack(id),1);renderBar()}spawnParticles(x,y+1,z,'#9f9',10);sfx('plc');return true;
  }
  const target=get(...h.c);
  if(qcUseMusicBlock(h.c,target,id,h.prev)){haptic();return true}
  if(target===QC_STONECUTTER&&!sneakDown()){openInv(true,'stonecutter',h.c);return true}
  if((target===29||qc15IsFurnace(target))&&!sneakDown()){openInv(true,qc15IsFurnace(target)?'furnace':true,h.c);return true}
  if(target===QC_VILLAGE_BELL&&!sneakDown())return qcVillageRingBell(h.c);
  if(target===QC15_LECTERN){qc15UseLectern(h.c,id);return true}
  if((target===48||target===116)&&!sneakDown()){qc15UseBed(h.c,target);return true;}
  if(qcCBUse(h.c,target)||qcRSUse(h.c,target))return true;
  if(QC_PANEL_FORMS.has(target)&&!sneakDown()){if(!qcRSIron(target))qcPanelToggle(h.c,target);return true}
  if((GATE.has(target)||OPEN_GATE.has(target)||DOOR.has(target))&&!(sneakDown()&&QC_CARPETS.has(id))){
   const to=(QC_BAMBOO_GATE_FORMS.get(target)?.isOpen?QC_BAMBOO_GATE_FORMS.get(target).closed:0)||GATE.get(target)||DOOR_OPEN.get(target)||canonical(target),[x,y,z]=h.c;
   if(DOOR.has(target)){const mateY=qcLegacyDoorMateY(x,y,z,target);if(mateY!==null)setBlock(x,mateY,z,to);}
   setBlock(x,y,z,to);sfx('plc');return true;
  }
  if(target===78&&id===79){ignite(...h.c,2.5);qcWearItem(id);sfx('hiss');return true}
  if(id===79)return qcLightGround(h);
  if(qcShovelPackPath(id,h.c,target))return true;
  return qcPlaceBlock(id,h,target);
 }else{
  const target=get(...h.c);
  if(QC_WART_IDS.includes(target)){
   const hoe=qcToolType(id,'hoe'),n=target===QC_WART_RIPE?2+(Math.random()<.5?1:0)+qcFortuneExtra(hoe?qcEnchantLevel(id,'fortune'):0):1;
   qcPlantBreakParticles(h.c,target);setBlock(...h.c,0);if(gameMode==='survival')spawnDrop(h.c[0]+.5,h.c[1]+.35,h.c[2]+.5,QC_WART,0,1.8,0,.15,n);
   if(hoe)qcWearItem(id);breakSound(target);return
  }
  if(qcCBItem(target)&&!qcCBCanEdit())return;
  if(gameMode!=='creative'&&(h.c[1]===MIN_Y||target===11||isLava(target)||qcProtectedPortalBlock(target)))return;
  if(qcIsFire(target)){setBlock(...h.c,0);sfx('hiss');haptic();return}
  if(target===56&&qcFrostWalkIce.has(idx(...h.c))){qcThawWalkIce(...h.c);return}
  if(QC_CORAL.has(target)){qcCoralHarvest(...h.c,target,id);return}
  if(qcIsPickle(target)){qcBreakPickles(...h.c,target);return}
  if(qcAquaticPlant(target)){
   const seagrass=(target===81||target===QC_SIFT_SEAGRASS)&&(id===37||!!qcEnchantLevel(id,'silk'));
   qcPlantBreakParticles(h.c,target);qcRemoveAquatic(...h.c,true,seagrass);if(seagrass)qcWearItem(id);breakSound(target);haptic();return;
  }
  if(qcTurtleEggCount(target)){
   const silk=gameMode==='survival'&&!!qcEnchantLevel(id,'silk');setBlock(...h.c,0);
   if(silk){spawnDrop(h.c[0]+.5,h.c[1]+.35,h.c[2]+.5,QC_TURTLE_EGG,0,1.3,0,.15,qcTurtleEggCount(target));qcWearItem(id);}
   breakSound(target);haptic();return;
  }
  if(qcCakeBlock(target)){setBlock(...h.c,0);breakSound(target);haptic();return;}
  if(qcCrop(target)){
   const hoe=qcToolType(id,'hoe'),luck=hoe?qcEnchantLevel(id,'fortune'):0;
   qcPlantBreakParticles(h.c,target);setBlock(...h.c,0);qcDropCrop(...h.c,target,luck);if(hoe)qcWearItem(id);breakSound(target);haptic();return
  }
  if(qcSunflower(target)){
   const [x,y,z]=h.c;qcPlantBreakParticles(h.c,target);setBlock(x,y,z,0);
   if(gameMode==='survival')spawnDrop(x+.5,y+.35,z+.5,QC_SUNFLOWER);
   breakSound(target);haptic();return;
  }
  if(qcTallUndergrowth(target)||target===QC_FERN||target===QC_DESERT_GRASS){
   const [x,y,z]=h.c,drop=canonical(target),shear=id===37,silk=!!qcEnchantLevel(id,'silk');
   qcPlantBreakParticles(h.c,target);setBlock(x,y,z,0);
   if(gameMode==='survival'){
    if(shear||silk){spawnDrop(x+.5,y+.35,z+.5,drop);qcWearItem(id)}
    else if(qcTallGrass(target)&&Math.random()<.32)spawnDrop(x+.5,y+.35,z+.5,QC_WHEAT_SEEDS);
   }
   breakSound(target);haptic();return;
  }
  if(qcRSForm(target)?.kind==='head'){qcRSBreakHead(h.c,target);breakSound(target);return;}
  if(target===55||target===QC_POWDER_SNOW||isSnowLayer(target)){qcHarvestSnow(h.c,target,id);return}
  const silk=!!qcEnchantLevel(id,'silk'),luck=silk?0:qcEnchantLevel(id,'fortune');
  if(gameMode==='survival'&&(QC_TOOL_BY_ID.has(id)||id===37&&(isLeaf(target)||target===43||target===103)))qcWearItem(id,qcToolType(id,'sword')?2:1);
  if(target===567){qcBreakHive(h.c,id,silk);return;}
  if(target===QC_COBWEB){
   const [x,y,z]=h.c;setBlock(x,y,z,0);
   const drop=gameMode==='survival'?qcCobwebDrop(id,silk):0;
   if(drop)spawnDrop(x+.5,y+.35,z+.5,drop,0,1.8,0,.15,1);
   spawnParticles(x,y,z,COL[QC_COBWEB_TILE],5);breakSound(target);haptic();return;
  }
  const qc15SlabDrop=qcDoubleSlabAt(h.c);
  const qcBedDrop=(target===48||target===116)?qcBedColors.get(idx(...h.c)):null;
  if(target===48||target===116){const mate=qc15BedPair(h.c,target);if(get(...mate)===(target===48?116:48))setBlock(...mate,0);}
  if(DOOR.has(target)){const [x,y,z]=h.c,mateY=qcLegacyDoorMateY(x,y,z,target);if(mateY!==null)setBlock(x,mateY,z,0);}
  setBlock(...h.c,target===81?9:0);
  for(let y=h.c[1]+1;;y++){
   const up=get(h.c[0],y,h.c[2]);if(up===QC_COBWEB||qcAquaticPlant(up)||qcIsBerryVine(up)||qcNetherVineDir(up)||qcLadders.has(up)||qcIsChorus(up)||!PLANT.has(up)&&up!==61&&!isSnowLayer(up))break;
   setBlock(h.c[0],y,h.c[2],0);
   if(gameMode==='survival'&&(up===61||up===77||up===102||up===103||up===556))spawnDrop(h.c[0]+.5,y,h.c[2]+.5,up);
  }
  if(gameMode==='survival'&&PLANT.has(target))qcPlantBreakParticles(h.c,target);
  else spawnParticles(...h.c,COL[T[target]?.[1]||0]||'#aaa',8);
  if(qcLeafTreeTrunks.has(target))queueLeaves(...h.c);
  if(gameMode==='survival'){
   if(!qcCanHarvest(target,id)){breakSound(target);return}
   if(isLeaf(target)){qcHarvestLeaf(...h.c,target,id,silk);breakSound(target);haptic();return}
   let drop=target===QC_RS_QUARTZ_ORE?QC_RS_QUARTZ:target===QC_REDSTONE_ORE?QC_REDSTONE_DUST:target===QC_CHORUS_FLOWER&&!qcToolType(id,'pick')?QC_CHORUS_FRUIT:target===QC_UNRIPE_BUSH?0:target===467?QC_GLOW_DUST:target===QC_PEARL_ORE?QC_PEARLESCENT:target===236||target===239?0:target===64&&Math.random()<qcFortuneFlint(qcToolType(id,'shovel')?luck:0)?95:qcAmethystCluster(target)?349:target===QC_EMERALD_ORE?QC_EMERALD:target===88?89:target===43?0:target===62?57:target===1||target===106?2:target===3?23:target===24?33:canonical(target);
   if(qcIsBerryVine(target))drop=id===37?QC_BERRY_VINE:target===QC_BERRY_VINE?QC_GLOW_BERRY:0;
   if(target===QC_LAPIS_ORE)drop=QC_LAPIS;
   if(target===QC_NETHER_GOLD)drop=QC14_GOLD_NUGGET;
   if(qcHugeMushroomMaterial.has(target))drop=qcHugeMushroomMaterial.get(target);
   const deepOre=qcDeepOreById.get(target);if(deepOre)drop=deepOre[2];
   if(qcRawOreDrops.has(target))drop=qcRawOreDrops.get(target);
   if(target===QC_DEEPSLATE)drop=QC_COBBLED_DEEPSLATE;
   if(target===QC_BOOKSHELF)drop=QC_TABLE_BOOK_REFERENCE;
   if(id===37&&(target===43||target===62))drop=target;else if(target===83)drop=qcToolType(id,'shovel')?84:0;else if(target===214)drop=0;else if(target===QC_MELON)drop=QC_MELON_SLICE;else if(target===56)drop=qcToolType(id,'pick')?85:0;
   else if(target===43&&Math.random()<.30)drop=QC_WHEAT_SEEDS;
   else if(target===52||target===QC_FARM_RECOVERY||target===QC_DIRT_PATH)drop=2;
   if(silk&&(placeable(canonical(target))||placeable(target)))drop=target===81?0:PLANT.has(target)?target:canonical(target);
   if(qcBedDrop)drop=qcBedDrop;
   if(qc15SlabDrop)drop=qc15SlabDrop;
   if(drop)spawnDrop(h.c[0]+.5,h.c[1]+.35,h.c[2]+.5,drop,0,1.8,0,.15,qc15SlabDrop?2:qcFortuneDropCount(target,drop,id,silk,luck));
  }
  breakSound(target);
 }
 haptic();
}

/* Sun, Moon, Drifting Clouds, Day/Night cycle & Weather */
const sun=new THREE.Mesh(new THREE.BoxGeometry(6,6,1),new THREE.MeshBasicMaterial({color:0xfff3a1,fog:false}));
const moon=new THREE.Mesh(new THREE.BoxGeometry(5,5,1),new THREE.MeshBasicMaterial({color:0xdbe6ff,fog:false}));
scene.add(sun,moon);
// A world-space grid follows the view without sticking to it or ending at terrain boundaries.
const QC_CLOUD_TILE=30,QC_CLOUD_RADIUS=Math.ceil(camera.far/QC_CLOUD_TILE)+1,QC_CLOUD_SIDE=2*QC_CLOUD_RADIUS+1;
// Cloud outlines are adjacent strips of one shape: no overlapping translucent faces.
const QC_CLOUD_SHAPES=[
 [[-4,-1,2],[-2,-2,3],[0,-2,2],[2,-1,1]],                  // elongated
 [[-2,0,2],[-1,-2,2],[0,-3,3],[1,-2,2],[2,0,1]],           // tall puff
 [[-5,0,2],[-3,-1,2],[-1,-1,1],[1,-2,1],[3,-2,0]],        // stepped wisp
 [[-3,-1,1],[-2,-2,2],[0,-1,1],[1,-2,3],[3,0,2]],          // two lobes
 [[-2,-1,1],[-1,-2,2],[1,-1,2]],                           // small puff
 [[-4,1,2],[-3,-1,3],[-1,-2,2],[1,-3,1],[3,-2,0]],         // drifting bank
];
const QC_CLOUD_MAX_STRIPS=Math.max(...QC_CLOUD_SHAPES.map(shape=>shape.length));
const qcCloudMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,fog:false,depthWrite:false});
const qcCloudField=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),qcCloudMat,QC_CLOUD_SIDE**2*QC_CLOUD_MAX_STRIPS),clouds=[qcCloudField];
const qcCloudTransform=new THREE.Matrix4();
let qcCloudDrift=0,qcCloudTileX=Infinity,qcCloudTileZ=Infinity,qcCloudSeed=Infinity;
qcCloudField.frustumCulled=false;qcCloudField.count=0;qcCloudField.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(qcCloudField);
function qcCloudNoise(x,z,salt){
 let h=(Math.imul(x,0x6c8e9cf5)^Math.imul(z,0x4b55d6a3)^salt)|0;
 h=Math.imul(h^(h>>>16),0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
function qcUpdateCloudField(dt){
 qcCloudField.visible=cfg.showClouds&&qcDimName==='overworld';
 if(!qcCloudField.visible)return;
 qcCloudDrift+=1.2*dt;
 const ix=Math.floor((camera.position.x-qcCloudDrift)/QC_CLOUD_TILE),iz=Math.floor(camera.position.z/QC_CLOUD_TILE),salt=seed|0;
 if(ix!==qcCloudTileX||iz!==qcCloudTileZ||salt!==qcCloudSeed){
  qcCloudTileX=ix;qcCloudTileZ=iz;qcCloudSeed=salt;
  let i=0;
  for(let z=iz-QC_CLOUD_RADIUS;z<=iz+QC_CLOUD_RADIUS;z++)for(let x=ix-QC_CLOUD_RADIUS;x<=ix+QC_CLOUD_RADIUS;x++){
   // Leave broad gaps while keeping a stable, weather-independent pattern.
   if(qcCloudNoise(x,z,salt^0x72b7a64d)>=.45)continue;
   const cx=(x+.19+.62*qcCloudNoise(x,z,salt))*QC_CLOUD_TILE;
   const cz=(z+.19+.62*qcCloudNoise(x,z,salt^0x5b119e5b))*QC_CLOUD_TILE;
   const form=qcCloudNoise(x,z,salt^0x2d7b60ad);
   const shape=QC_CLOUD_SHAPES[Math.floor(form*QC_CLOUD_SHAPES.length)];
   const size=1.35+qcCloudNoise(x,z,salt^0x97ad3ac5)*.6;
   const height=.75+qcCloudNoise(x,z,salt^0xa5a2bc11)*.6;
   const orientation=Math.floor(qcCloudNoise(x,z,salt^0x36c8575f)*8);
   for(let k=0;k<shape.length;k++){
    const [left,back,front]=shape[k],right=shape[k+1]?.[0]??left+1;
    const u=(left+right)*.5*size*(orientation&1?-1:1);
    const v=(back+front)*.5*size*(orientation&2?-1:1);
    const w=(right-left)*size,d=(front-back)*size;
    if(orientation&4){qcCloudTransform.makeScale(d,height,w);qcCloudTransform.setPosition(cx+v,form*3,cz+u)}
    else{qcCloudTransform.makeScale(w,height,d);qcCloudTransform.setPosition(cx+u,form*3,cz+v)}
    qcCloudField.setMatrixAt(i++,qcCloudTransform);
   }
  }
  qcCloudField.count=i;qcCloudField.instanceMatrix.needsUpdate=true;
 }
 qcCloudField.position.set(qcCloudDrift,H+6,0);
 const day=smooth(-.32,.46,Math.sin(worldTime/QC_DAY_TIME*Math.PI*2));
 qcCloudMat.opacity=(.71+.06*day)*(1-wetView*.48)*(1-thunderView*.24)*(1-wetView*sandView*.86);
 qcCloudMat.color.setRGB(.65+.35*day,.73+.27*day,.91+.09*day);
 if(qc14Flash)qcCloudMat.color.lerp(qc14LightningColor,qc14Flash*.8);
}
// Keep the saved clock in its original units, so old worlds keep the same time of day.
const QC_DAY_TIME=180,QC_DAY_TICKS=24000,QC_DAY_RATE=QC_DAY_TIME/300;
const QC_WEATHER_TICKS_PER_SECOND=QC_DAY_TICKS*QC_DAY_RATE/QC_DAY_TIME;
const QC_TIME_PRESETS=new Map([['morning',0],['day',1000],['noon',6000],['evening',12000],['night',13000],['midnight',18000],['dawn',0],['sunrise',0],['dusk',12000],['sunset',12000],['утро',0],['день',1000],['вечер',12000],['ночь',13000],['полночь',18000]]);
function qcNormalizeWorldTime(value){return Number.isFinite(value)?(value%QC_DAY_TIME+QC_DAY_TIME)%QC_DAY_TIME:0}
function qcWorldTick(value=worldTime){return Math.floor(qcNormalizeWorldTime(value)*QC_DAY_TICKS/QC_DAY_TIME+1e-8)%QC_DAY_TICKS}
function qcWorldIsNight(value){return qcWorldTick(value)>=13000}
function qcTimeSuggestions(arg){
 const prefix=arg.trimStart().toLowerCase();
 if(!/\s/u.test(prefix))return 'set'.startsWith(prefix)?['/time set']:[];
 const m=prefix.match(/^set\s+(\S*)$/u);if(!m)return [];
 const choices=['morning','day','noon','evening','night','midnight','0','6000','12000','18000','23999'];
 if(m[1]&&!/^\d/u.test(m[1]))choices.push(...QC_TIME_PRESETS.keys());
 return [...new Set(choices)].filter(v=>v.startsWith(m[1])).map(v=>'/time set '+v);
}
let worldTime=0,isRaining=false,isThunder=false,weatherTimer=45,rainGain=null,snowTick=0,qcFreezeSurfaceTick=0;
const snowGround=id=>isLeaf(id)||id===1||id===2||id===3||id===5||id===55||id===56||id===64||id===106;
function qcColdSurfaceBiome(x,z){
 const b=getBiome(x,z);
 return b==='Winter'||b==='Mountains'||(b==='Taiga'&&biomeWeights(x,z)[3]>=.08)?b:null;
}
function accumulateSnow(x,z){
 const biome=qcColdSurfaceBiome(x,z);if(!biome)return false;
 for(let y=H-2;y>=1;y--){
  const id=get(x,y,z);
  if(!id)continue;
  if(biome==='Mountains'&&y<36+qcOverworldReliefShift())break;
  if(isSnowLayer(id)){
   const next=SNOW_LAYERS[snowDepth(id)];
   if(next&&!get(x,y+1,z)&&qcMeltLightAt(x,y,z)<QC_MELT_LIGHT){setBlock(x,y,z,next,true);return true}
  }else if(snowGround(id)&&!get(x,y+1,z)&&qcMeltLightAt(x,y+1,z)<QC_MELT_LIGHT){
   setBlock(x,y+1,z,83,true);return true;
  }
  break;
 }
 return false;
}
function stepSnow(dt){
 if(!gamerules.randomTickSpeed)return;
 if(!isRaining){snowTick=0;return}
 snowTick+=dt*gamerules.randomTickSpeed;if(snowTick<.9)return;snowTick=0;
 if(biomeWeights(P.x,P.z)[3]<.08&&!(getBiome(P.x,P.z)==='Mountains'&&P.y>=35+qcOverworldReliefShift()))return;
 for(let i=0;i<4;i++){
  const range=i===0?2:7,x=Math.floor(P.x+(Math.random()*2-1)*range),z=Math.floor(P.z+(Math.random()*2-1)*range);
  if(inside(x,0,z)&&accumulateSnow(x,z))break;
 }
}
function qcFreezeSurfaceWater(x,z){
 if(qcDimName!=='overworld'||!inside(x,0,z))return false;
 if(getBiome(x,z)!=='Winter')return false;
 for(let y=H-1;y>=1;y--){
  const id=get(x,y,z);if(!id)continue;
  // Leave flowing water, aquatic plants and sheltered water alone.
  if(id!==9||wl.get(idx(x,y,z))||qcMeltLightAt(x,y,z)>=QC_MELT_LIGHT)return false;
  setBlock(x,y,z,56,true);
  qcWaterUnderBlocks.delete(idx(x,y,z)); // Ice is not a block temporarily covering a water source.
  return true;
 }
 return false;
}
function qcStepSurfaceFreeze(dt){
 if(qcDimName!=='overworld'){qcFreezeSurfaceTick=0;return}
 if(!gamerules.randomTickSpeed)return;
 qcFreezeSurfaceTick+=dt*gamerules.randomTickSpeed;
 if(qcFreezeSurfaceTick<1.1)return;
 qcFreezeSurfaceTick=0;
 for(let i=0;i<10;i++){
  const range=i<2?3:14;
  qcFreezeSurfaceWater(Math.floor(P.x+(Math.random()*2-1)*range),Math.floor(P.z+(Math.random()*2-1)*range));
 }
}
// Original procedural weather: discrete rain drops and a softer blowing-snow bed.
let qcWeatherAudio=null,qcWeatherNearSky=0,qcWeatherScanAt=0,qcWeatherScanPos='';
function* qcWeatherSamples(rate,kind){
 const n=rate*4,out=new Float32Array(n);
 let random=kind==='rain'?11787:kind==='sand'?27376:5323,low=0,soft=0,grain=0;
 const rng=()=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return random/4294967296};
 for(let i=0;i<n;i++){
  const white=rng()*2-1,t=i/n*2*Math.PI;
  low+=(white-low)*.08;soft+=(white-soft)*.011;
  if(kind==='rain'){
   grain+=(white-grain)*.23;
   const swell=1+.065*Math.sin(t*3+.4)+.04*Math.cos(t*7-.6);
   out[i]=swell*(.48*low+.068*(grain-low)+.012*(white-grain));
  }
  else if(kind==='sand'){
   grain+=(white-grain)*.26;
   const gust=(.51+.22*Math.sin(t*2-.7)+.18*Math.cos(t*3+.9)+.09*Math.sin(t*5))**1.5;
   const hiss=.44+.56*Math.sin(t*7+.24)**2;
   out[i]=gust*(1.50*soft+.22*low+hiss*(.37*(grain-soft)+.03*(white-grain)));
  }else{
   const drift=.63+.19*Math.sin(t)+.18*Math.cos(t*3+.8);
   out[i]=drift*(1.08*soft+.16*low)+.029*(white-low)*(.60+.4*Math.sin(t*6));
  }
  if((i&511)===511)yield;
 }
 if(kind==='rain'){
  for(let k=0;k<156;k++){
   const start=Math.floor(rng()*n),seconds=.03+rng()*.07,vol=.038+rng()*.21,f=420+rng()*1060,len=Math.floor(seconds*rate);
   const decay=2.35+rng()*.65;
   let splash=0;
   for(let j=0;j<len;j++){
    const t=j/rate,envelope=Math.sin(Math.PI*.5*Math.min(1,j/(rate*.008)))**2*(1-j/len)**decay;
    splash+=.21*(rng()*2-1-splash);
    const tone=Math.sin(2*Math.PI*f*t*(1-3.5*t));
    out[(start+j)%n]+=vol*envelope*(.28*splash+.72*tone);
    if((j&127)===127)yield;
   }
  }
 }
 return out;
}
// Build weather PCM away from the frame that first becomes rainy. Restrictive
// WebViews may reject Blob workers; bounded yielding then keeps rendering responsive.
function qcPrepareWeatherBuffers(rate,kinds,sink){
 const pending=new Set(kinds);
 const ready=(name,samples)=>{
  if(!pending.has(name))return;
  pending.delete(name);sink(name,samples);
 };
 const fallback=()=>{
  let it=null,kind=null;
  const schedule=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:50}):setTimeout(fn,0);
  const work=deadline=>{
   const begin=performance.now();
   do{
    if(!it){kind=pending.values().next().value;if(!kind)return;it=qcWeatherSamples(rate,kind)}
    const value=it.next();
    if(value.done){ready(kind,value.value);it=null}
   }while(performance.now()-begin<2&&(!deadline||deadline.timeRemaining()>1));
   if(pending.size)schedule(work);
  };
  schedule(work);
 };
 let worker,url;
 try{
  const code=qcWeatherSamples.toString()+'\nonmessage=({data:{rate,kinds}})=>{for(const name of kinds){const chunks=qcWeatherSamples(rate,name);let step;do{step=chunks.next()}while(!step.done);const samples=step.value;postMessage({name,samples},[samples.buffer]);}};';
  url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  worker=new Worker(url,{name:'qubecraft-weather'});
  const close=()=>{worker.terminate();URL.revokeObjectURL(url)};
  worker.onmessage=({data:{name,samples}})=>{
   if(samples instanceof Float32Array&&samples.length===rate*4)ready(name,samples);
   if(!pending.size)close();
  };
  worker.onerror=e=>{e.preventDefault();close();fallback()};
  worker.postMessage({rate,kinds});
 }catch{
  if(worker)worker.terminate();if(url)URL.revokeObjectURL(url);
  fallback();
 }
}
function qcWeatherExposure(outside){
 if(outside>.90)return outside;
 const x=Math.floor(P.x),y=Math.floor(P.y+1),z=Math.floor(P.z),key=x+':'+y+':'+z,now=performance.now();
 if(key!==qcWeatherScanPos||now>=qcWeatherScanAt){
  qcWeatherScanPos=key;qcWeatherScanAt=now+500;qcWeatherNearSky=0;
  // A little muffled weather at a nearby opening, none deep underground.
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   for(let d=1;d<=3;d++){
    if(!soft(get(x+dx*d,y,z+dz*d)))break;
    if(hasSky(x+dx*d,y,z+dz*d)){qcWeatherNearSky=Math.max(qcWeatherNearSky,.20/d);break}
   }
  }
 }
 return Math.max(outside,qcWeatherNearSky);
}
function qcWeatherLayers(ctx){
 const master=ctx.createGain(),filter=ctx.createBiquadFilter();
 master.gain.value=0;filter.type='lowpass';filter.frequency.value=6600;filter.Q.value=.18;
 filter.connect(master).connect(qcAudio.worldOutput);
 const bus={master,filter,ready:0};
 const priority=snowView>.52?'snow':sandView>.52?'sand':'rain';
 const kinds=[priority,...['rain','snow','sand'].filter(name=>name!==priority)];
 for(const name of kinds){bus[name]=ctx.createGain();bus[name].gain.value=0;bus[name].connect(filter)}
 qcPrepareWeatherBuffers(ctx.sampleRate,kinds,(name,samples)=>{
  if(ctx.state==='closed')return;
  const node=ctx.createBufferSource(),g=bus[name],buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);
  buffer.getChannelData(0).set(samples);node.buffer=buffer;node.loop=true;
  if(name==='sand'){
   const shape=ctx.createBiquadFilter();shape.type='lowpass';shape.frequency.value=2950;shape.Q.value=.42;
   node.connect(shape).connect(g);
  }else node.connect(g);
  node.start();bus.ready++;
 });
 rainGain=master;return bus;
}
function updateRainSound(level=wetView){
 const live=qcWorldAudioLive()&&qcDimName==='overworld'&&isRaining;
 const open=clamp(weatherOpen,0,1),exposure=live&&level>.005?qcWeatherExposure(open):0;
 const wet=live?clamp(level,0,1):0,snow=clamp(snowView,0,1),sand=clamp(sandView,0,1);
 const liquid=Math.max(0,1-snow-sand);
 // Captions remain available with actual sound muted.
 if(live)qcWeatherCaption(wet*exposure);
 const v=cfg.snd?wet*exposure*cfg.amb*cfg.vol:0;
 if(v<=.00015){if(qcWeatherAudio&&audio)qcWeatherAudio.master.gain.setTargetAtTime(0,audio.currentTime,.12);return}
 if(!audio||audio.state!=='running')qcStartSound();
 if(audio?.state!=='running')return;
 safe(()=>{
  qcWeatherAudio ||= qcWeatherLayers(audio);
  const b=qcWeatherAudio,t=audio.currentTime;
  b.filter.frequency.setTargetAtTime(420+open*6200,t,.18);
  b.master.gain.setTargetAtTime(v,t,.16);
  b.rain.gain.setTargetAtTime(liquid*(.93+.25*thunderView),t,.30);
  b.snow.gain.setTargetAtTime(.64*snow,t,.30);
  b.sand.gain.setTargetAtTime(.68*sand,t,.36);
 });
}
const WN=700,wp=new Float32Array(WN*3).map((_,i)=>Math.random()*(i%3==1?14:24)-(i%3==1?4:12));
const wGeo=new THREE.BufferGeometry();wGeo.setAttribute('position',new THREE.BufferAttribute(wp,3));
const wMat=new THREE.PointsMaterial({size:.1,transparent:true,opacity:0,depthWrite:false}),weather=new THREE.Points(wGeo,wMat);weather.frustumCulled=false;weather.visible=false;scene.add(weather);
const wrap=(v,min,size)=>((v-min)%size+size)%size+min;
const clearPalette=['#8fc7f0','#82c9eb','#78aeb4','#7ab8e8','#a8d4f0','#8bc4ed'].map(c=>new THREE.Color(c));
const wetPalette=['#5c7085','#5c7085','#5c7085','#9aa8b8','#c9a464','#5c7085'].map(c=>new THREE.Color(c));
const particlePalette=['#66aaff','#ffffff','#e0bd72'].map(c=>new THREE.Color(c));
const nightSky=new THREE.Color('#0c1424'),thunderSky=new THREE.Color('#263044');
const clearTarget=new THREE.Color(),wetTarget=new THREE.Color(),skyView=new THREE.Color(),qcDawn=new THREE.Color('#e8a879'),qcDusk=new THREE.Color('#d48888');
let weatherVisualReady=false,wetView=0,thunderView=0,snowView=0,sandView=0,weatherOpen=1;
let qc14Bolt=null,qc14Flash=0,qc14ThunderBuf=null;
const qc14SkyWithoutFlash=new THREE.Color(),qc14LightningColor=new THREE.Color('#b5c9f5');
function qc14ClearLightning(){
 if(qc14Bolt){const b=qc14Bolt;for(const m of b.group.children){m.geometry.dispose();m.material.dispose()}scene.remove(b.group);qc14Bolt=null}
 qc14Flash=0;
}
function qc14Thunder(x,z){
 if(!qcWorldAudioLive())return;
 qcCaption('thunder',{x,y:P.y,z});if(!cfg.snd||!cfg.vol)return;
 safe(()=>{
  startAmbient();if(!audio||audio.state!=='running')return;
  if(!qc14ThunderBuf||qc14ThunderBuf.sampleRate!==audio.sampleRate){
   qc14ThunderBuf=audio.createBuffer(1,Math.floor(audio.sampleRate*2.25),audio.sampleRate);
   const a=qc14ThunderBuf.getChannelData(0);let bass=0,body=0;
   for(let i=0;i<a.length;i++){
    const q=i/audio.sampleRate,white=Math.random()*2-1;
    bass+=.008*(white-bass);body+=.052*(white-body);
    const crack=Math.exp(-q*43)*white*.32,rolling=(.70+.30*Math.sin(q*25+Math.sin(q*12)))*Math.exp(-q*1.8);
    a[i]=(crack+(bass*3.1+body*.32)*rolling)*Math.min(1,q*300)*Math.min(1,(2.25-q)*13);
   }
  }
  const dist=Math.hypot(x-P.x,z-P.z),src=audio.createBufferSource(),lp=audio.createBiquadFilter(),g=audio.createGain(),t=audio.currentTime;
  src.buffer=qc14ThunderBuf;lp.type='lowpass';lp.frequency.value=Math.max(380,6500/(1+dist*.30));
  g.gain.value=cfg.vol*(.69/(1+dist*.035));src.connect(lp);lp.connect(g);g.connect(qcAudio.worldFxGain);
  src.start(t+.09+Math.min(.43,dist*.015));src.onended=()=>{src.disconnect();lp.disconnect();g.disconnect()};
 });
}
function qc14Strike(x,y,z,direct=false){
 qc14ClearLightning();
 const group=new THREE.Group(),path=[],parts=[],skyY=Math.max(H+12,y+31),n=14;
 for(let i=0;i<=n;i++){
  const progress=i/n,bend=Math.sin(progress*Math.PI)*(1.2+Math.random()*3);
  path.push(new THREE.Vector3(x+bend*(Math.random()-.5),mix(skyY,y,progress),z+bend*(Math.random()-.5)));
 }
 const start=new THREE.Vector3(),delta=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
 function segment(a,b,p,end,r,glow=false){
  const size=a.distanceTo(b),m=new THREE.Mesh(new THREE.CylinderGeometry(r*.72,r,1,5,1),
   new THREE.MeshBasicMaterial({color:glow?0xa9c9ff:0xe8f3ff,fog:false,transparent:true,opacity:0,depthWrite:false}));
  m.visible=false;m.renderOrder=glow?4:5;group.add(m);parts.push({a,b,p,end,size,m,glow});
 }
 for(let i=0;i<n;i++){
  const r=mix(.13,.045,i/n);
  segment(path[i],path[i+1],i/n,(i+1)/n,r*2.7,true);
  segment(path[i],path[i+1],i/n,(i+1)/n,r);
  if(i===3||i===7||i===10){
   const a=path[i],b=a.clone().add(new THREE.Vector3((i===7?-1:1)*(2.8+Math.random()*2),-3.5,Math.random()*3-1.5));
   const c=b.clone().add(new THREE.Vector3((i===7?-1:1)*2,-3,Math.random()*2-1));
   segment(a,b,i/n,(i+2)/n,.052);segment(b,c,(i+2)/n,Math.min(1,(i+4)/n),.023);
  }
 }
 scene.add(group);qc14Bolt={group,parts,age:0,x,y,z,start,delta,up,direct,sounded:false};return qc14Bolt;
}
function qc14TickLightning(dt){
 const b=qc14Bolt;if(!b)return;
 b.age+=dt;
 if(!b.chargedAtImpact&&b.age>=.235){b.chargedAtImpact=true;qcChargeCreepersAtStrike(b.x,b.y,b.z,b.direct)}
 if(b.age>=.71){qc14ClearLightning();return}
 const drawn=smooth(0,.245,b.age),fade=1-smooth(.285,.71,b.age),pulse=smooth(.13,.25,b.age)*fade,reduce=reducedMotion.matches;
 qc14Flash=pulse*(reduce?.027:.18);
 for(const {a,b:tip,p,end,size,m,glow} of b.parts){
  const f=Math.max(0,Math.min(1,(drawn-p)/(end-p)));m.visible=f>.001;
  if(!m.visible)continue;
  b.start.lerpVectors(a,tip,f*.5);b.delta.subVectors(a,tip).normalize();
  m.position.copy(b.start);m.quaternion.setFromUnitVectors(b.up,b.delta);m.scale.y=size*f;
  m.material.opacity=fade*(glow?(reduce?.05:.23):(reduce?.51:.93));
 }
 if(!b.sounded&&b.age>=.235){b.sounded=true;qc14Thunder(b.x,b.z);spawnParticles(b.x,b.y+.12,b.z,'#e8f3ff',reduce?3:8)}
}
function updateWeather(dt,day,preview,twilight,dawn){
 const weights=biomeWeights(P.x,P.z),k=weatherVisualReady?1-Math.exp(-dt*2):1;
 const outside=hasSky(P.x|0,Math.floor(P.y),P.z|0);
 weatherVisualReady=true;
 const alpineSnow=getBiome(P.x,P.z)==='Mountains'?smooth(32,47,P.y-qcOverworldReliefShift()):0;
 snowView=mix(snowView,Math.max(weights[3],alpineSnow),k);sandView=mix(sandView,weights[4],k);
 const front=k===1?1:1-Math.exp(-dt*.92);
 wetView=mix(wetView,+isRaining,front);thunderView=mix(thunderView,+isThunder,front);
 weatherOpen=mix(weatherOpen,+outside,1-Math.exp(-dt*8));
 clearTarget.setRGB(0,0,0);wetTarget.setRGB(0,0,0);
 for(let i=0;i<weights.length;i++){
  const w=weights[i],a=clearPalette[i],b=wetPalette[i];
  clearTarget.r+=a.r*w;clearTarget.g+=a.g*w;clearTarget.b+=a.b*w;
  wetTarget.r+=b.r*w;wetTarget.g+=b.g*w;wetTarget.b+=b.b*w;
 }
 skyView.copy(clearTarget.lerp(wetTarget,wetView)).lerp(thunderSky,thunderView);
 skyView.lerp(nightSky,1-day).lerp(dawn?qcDawn:qcDusk,twilight*.62*(1-wetView*.87)*(1-thunderView*.55));
 scene.background.lerp(skyView,k);
 // Apply the flash to this frame without feeding it back into the weather interpolation.
 scene.fog.color.copy(scene.background);
 const storm=wetView*sandView,fogFar=cfg.fog?cfg.dist:Math.min(camera.far,120),fogNear=cfg.fog?cfg.dist*.5:fogFar-1;
 scene.fog.near=mix(fogNear,2,storm);scene.fog.far=mix(fogFar,20,storm);
 const snow=snowView,sand=sandView,rain=Math.max(0,1-snow-sand);
 wMat.opacity=wetView*weatherOpen;weather.visible=wMat.opacity>.008;weather.position.set(P.x,P.y,P.z);
 wMat.color.copy(particlePalette[0]).multiplyScalar(rain);
 wMat.color.r+=particlePalette[1].r*snow+particlePalette[2].r*sand;
 wMat.color.g+=particlePalette[1].g*snow+particlePalette[2].g*sand;
 wMat.color.b+=particlePalette[1].b*snow+particlePalette[2].b*sand;
 wMat.size=mix(.1,.16,snow);
 if(weather.visible){
  const fall=sand*.6+snow*1.8+rain*13;
  for(let i=0;i<WN*3;i+=3){
   wp[i]=wrap(wp[i]+(sand*14+snow*Math.sin(wp[i+1]+i)*.6)*dt,-12,24);
   wp[i+1]=wrap(wp[i+1]-fall*dt,-4,14);
  }
  wGeo.attributes.position.needsUpdate=true;
 }
 // Audio follows the same precipitation weights from the sound tick.
}
function updateEnvironment(dt,preview=false){
 if(!preview){const before=worldTime;if(qcDimName==='overworld'&&gamerules.doDaylightCycle)worldTime=(worldTime+dt*QC_DAY_RATE)%QC_DAY_TIME;qcCommandWorldAge(dt,before,worldTime)}
 if(qcDimensionFrame(dt,preview)){if(preview){if(qc14Bolt)qc14ClearLightning()}else qc14TickLightning(dt);return}
 const ang=(worldTime/QC_DAY_TIME)*Math.PI*2;
 isNight=qcWorldIsNight(worldTime);
 const altitude=Math.sin(ang),dawn=Math.cos(ang)>=0;
 const day=smooth(-.32,.46,altitude),twilight=1-smooth(.015,.43,Math.abs(altitude));
 mats[0].color.setRGB(.4+.6*day,.4+.6*day-.058*twilight,.4+.6*day-.13*twilight);mats[1].color.copy(mats[0].color);mats[3].color.copy(mats[0].color);
 if(!preview&&!qc14Bolt&&isThunder&&Math.random()<dt*.12){
  const lx=Math.max(1,Math.min(N-2,P.x+(Math.random()-.5)*24)),lz=Math.max(1,Math.min(N-2,P.z+(Math.random()-.5)*24));
  const ix=Math.floor(lx),iz=Math.floor(lz);
  let y=H-1;while(y>0&&(!get(ix,y,iz)||PLANT.has(get(ix,y,iz))))y--;
  const [sx,sy,sz]=qcCopperLightning(lx,lz)||[lx,y+1,lz];qc14Strike(sx,sy,sz);
 }
 if(preview){if(qc14Bolt)qc14ClearLightning()}else qc14TickLightning(dt);
 if(!preview&&gamerules.doWeatherCycle)weatherTimer-=dt;
 if(!preview&&gamerules.doWeatherCycle&&weatherTimer<=0){
  isRaining=!isRaining;isThunder=isRaining&&Math.random()<.35;
  weatherTimer=isRaining?25+Math.random()*20:50+Math.random()*40;updateRainSound();
 }
 updateWeather(dt,day,preview,twilight,dawn);
 if(!preview){stepSnow(dt);qcStepSurfaceFreeze(dt)}
 sun.position.set(P.x+Math.cos(ang)*65,P.y+Math.sin(ang)*65,P.z);sun.lookAt(P.x,P.y,P.z);
 moon.position.set(P.x-Math.cos(ang)*65,P.y-Math.sin(ang)*65,P.z);moon.lookAt(P.x,P.y,P.z);

}

/* Chat & Commands */
const QC_CHAT_LOG_LIMIT=48,QC_CHAT_LOG_KEY='qc_game_chat_log';
const qcSavedChat=(()=>{
 try{const rows=JSON.parse(sessionStorage.getItem(QC_CHAT_LOG_KEY)||'[]');return Array.isArray(rows)?rows.filter(v=>typeof v==='string'||v?.type==='presence'&&typeof v.text==='string').slice(-QC_CHAT_LOG_LIMIT):[]}
 catch{return []}
})();
const qcChatLog=qcSavedChat.map(v=>(typeof v==='string'?v:v.text).slice(0,4096));
const qcChatTones=qcSavedChat.map(v=>v?.type==='presence'?'presence':'');
function qcChatLogText(key){
 return ({
  title:['Chat history','История чата','Історія чату','Historial del chat'],
  copy:['Copy all','Копировать всё','Копіювати все','Copiar todo'],
  copied:['Copied','Скопировано','Скопійовано','Copiado'],
  selected:['Text selected','Текст выделен','Текст виділено','Texto seleccionado'],
  empty:['No messages yet','Сообщений пока нет','Ще немає повідомлень','No hay mensajes']
 })[key][['en','ru','uk','es'].indexOf(cfg.lang)]||key;
}
function qcChatLogLine(msg,tone=''){
 const line=document.createElement('div');line.textContent=msg;
 if(tone==='presence')line.classList.add('qc-chat-presence');
 return line;
}
let qcChatAuditView=false;
function qcChatPanelLines(){return qcChatAuditView?qcCommandAuditLines():qcChatLog}
function qcShowChatLog(){
 const list=$('qc-chat-history'),copy=$('qc-chat-copy'),audit=$('qc-chat-audit'),lines=qcChatPanelLines();
 const title=qc13Text('Command journal','Журнал команд','Журнал команд','Registro de comandos');
 $('qc-chat-history-label').textContent=qcChatAuditView?title:qcChatLogText('title');
 audit.textContent=qcChatAuditView?qc13Text('Chat','Чат','Чат','Chat'):qc13Text('Commands','Команды','Команди','Comandos');
 audit.setAttribute('aria-pressed',String(qcChatAuditView));
 copy.textContent=qcChatLogText('copy');copy.disabled=!lines.length;
 const empty=qcChatAuditView?qc13Text('No commands yet','Команд пока нет','Команд ще немає','Todavía no hay comandos'):qcChatLogText('empty');
 list.replaceChildren(...(lines.length?lines:[empty]).map((msg,i)=>qcChatLogLine(msg,qcChatAuditView?'':qcChatTones[i])));
 list.scrollTop=list.scrollHeight;
}
async function qcCopyChatLog(){
 const lines=qcChatPanelLines();
 if(!lines.length)return;
 const label=$('qc-chat-history-label'),text=lines.join('\n');
 let copied=false;
 try{await navigator.clipboard.writeText(text);copied=true}
 catch{
  const range=document.createRange(),sel=getSelection();
  if(!sel)return;
  range.selectNodeContents($('qc-chat-history'));sel.removeAllRanges();sel.addRange(range);
  try{copied=document.execCommand('copy')}catch{}
  if(copied)sel.removeAllRanges();
 }
 label.textContent=qcChatLogText(copied?'copied':'selected');
}
let qc15OperatorReplies=null;
function addChat(msg,tone=''){
 if(qcCBCapture(msg))return;
 if(qc15OperatorReplies){if(qc15OperatorReplies.length<4)qc15OperatorReplies.push(String(msg).slice(0,384));return;}
 if(typeof qc15Remote==='function'&&qc15Remote())return;
 msg=String(msg).slice(0,4096);
 const wasEmpty=!qcChatLog.length;
 tone=tone==='presence'?'presence':'';
 qcChatLog.push(msg);qcChatTones.push(tone);
 if(qcChatLog.length>QC_CHAT_LOG_LIMIT){qcChatLog.shift();qcChatTones.shift()}
 try{sessionStorage.setItem(QC_CHAT_LOG_KEY,JSON.stringify(qcChatLog.map((text,i)=>qcChatTones[i]?{type:qcChatTones[i],text}:text)))}catch{}
 if(!$('chat-box').classList.contains('hide')&&!qcChatAuditView){
  if(wasEmpty)qcShowChatLog();
  else{
   const list=$('qc-chat-history'),atEnd=list.scrollHeight-list.scrollTop-list.clientHeight<16;
   list.append(qcChatLogLine(msg,tone));
   while(list.children.length>QC_CHAT_LOG_LIMIT)list.firstElementChild.remove();
   if(atEnd)list.scrollTop=list.scrollHeight;
  }
 }
 const log=$('chat-log'),d=qcChatLogLine(msg,tone);
 log.append(d);
 while(log.children.length>5)log.firstChild.remove();
 setTimeout(()=>d.remove(),7000);
}
const qcCommandDecimal=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/;
function qcCommandCoordinates(tokens){
 const origin=qcCBOrigin||[P.x,P.y,P.z];
 return tokens.map((token,i)=>{
  const relative=token.startsWith('~'),n=relative?token.slice(1):token;
  if(relative&&!n)return origin[i];
  return qcCommandDecimal.test(n)?(relative?origin[i]:0)+Number(n):NaN;
 });
}
// The voxel world has no negative X/Z. Center an edge block when the player's body would overhang it.
const qcCommandEdge=v=>v<.3?.5:v>=N-.3?N-.5:v;
const qcCommandInWorld=([x,y,z],dim=qcDimName)=>x>=0&&x<N&&z>=0&&z<N&&y>=qcDimensionMinY(dim)&&y<=qcDimensionHeight(dim)+79;
const QC_SUMMON_BOATS=new Map([[QC_BOAT,'oak'],[1660,'birch'],[1661,'spruce'],[1662,'jungle'],[1663,'crimson'],[1664,'warped'],[1665,'sift'],[QC_END_BOAT,'end']]);
const qcSummonCarts=()=>new Map([[QC_MINECART,'normal'],[QC_HOPPER_CART,'hopper'],[QC_TNT_CART,'tnt'],[QC_SPAWNER_CART,'spawner'],[QC_CHEST_CART,'chest'],[QC_COMMAND_CART,'command']]);
function qcSummonTransportLookup(key){
 if(['minecart','cart','вагонетка','вагонетка звичайна','vagoneta'].includes(key))return 'minecart';
 for(const [id,name] of QC_SUMMON_BOATS){
  if(key===foldItemName(name+' boat')||[...Object.values(I18N)].some(lang=>lang.items[id]&&foldItemName(lang.items[id])===key))return id;
 }
 for(const [id,name] of qcSummonCarts()){
  if([name+' minecart',name+' cart','minecart with '+name].includes(key)||id===QC_COMMAND_CART&&['command block minecart','command block cart'].includes(key)||[...Object.values(I18N)].some(lang=>lang.items[id]&&foldItemName(lang.items[id])===key))return id;
 }
 return null;
}
function qcSummonLookup(raw){
 const s=raw.trim().replace(/^(['"])(.*)\1$/u,'$2').replace(/^(?:minecraft|qubecraft):/,'');
 const key=foldItemName(s);
 if(['lightning','lightning bolt','молния','блискавка','rayo','relampago','relámpago'].includes(key))return 'lightning';
 if(['boat','oak boat','лодка','човен','barca','bote'].includes(key))return 'boat';
 const transport=qcSummonTransportLookup(key);if(transport!==null)return transport;
 const alias=new Map([['ender dragon','dragon'],['zombie pigman','zombified_piglin'],['zombified hoglin','zoglin'],['husk','desert:zombie'],['stray','snow:skeleton'],['drowned','drowned:zombie'],['drowned zombie','drowned:zombie']]);
 if(alias.has(key))return EGG_ID.get(alias.get(key));
 if(EGG_ID.has(s))return EGG_ID.get(s);
 if(/^\d+$/u.test(s)&&EGGS.has(Number(s)))return Number(s);
 const match=[...EGGS].find(([id,[name,en,ru,uk]])=>
  [name,en,ru,uk,QC_TYPES[name]?.es,I18N.es.items[id]?.split(': ').at(-1)?.replace(/^Huevo de /i,'')].some(n=>n&&foldItemName(n)===key));
 return match?.[0];
}
const QC_SUMMON_WOOL=['white','red','yellow','blue','black','gray','orange','green','purple','pink','brown','indigo','light_blue','dark_gray','lime','magenta'];
const QC_SUMMON_COATS={
 fish:['orange','teal','purple','blue'],
 axolotl:['pink','albino','brown','gold','blue','twilight','opal'],
 rabbit:['brown','tan','white','black','silver','black_blue_eyes'],
 fox:['red',null,null,null,'snow'],
 turtle:['green','olive','moss','jade','dark_green'],
 slime:['green',null,null,null,'lime']
};
function qcSummonVariants(id){
 if(id==='boat'||id==='minecart'){
  const boats=id==='boat',types=boats?QC_SUMMON_BOATS:qcSummonCarts();
  return [...types].map(([entity,name],index)=>({name,index,entity,aliases:boats?[]:[name+' minecart',...(name==='normal'?['default','regular','plain']:[])]}));
 }
 const type=EGGS.get(id)?.[0];if(!type)return [];
 const [group,kind]=type.includes(':')?type.split(':'):[null,type];
 const rows=[];
 if(QC_SUMMON_COATS[type]){
  for(const [coat,name] of QC_SUMMON_COATS[type].entries())if(name)rows.push({name,index:coat,options:{coat},aliases:type==='fox'&&coat===4?['snowy','white','arctic']:type==='axolotl'&&coat===1?['white']:type==='rabbit'&&coat===QC_RABBIT_BLUE_EYES?['blue_eyes','blue_eyed_black']:[]});
 }
 if(type==='sheep')for(const [index,name] of QC_SUMMON_WOOL.entries()){
  const wool=QC_BED_WOOL[index],aliases=[wool,...Object.values(I18N).map(l=>l.items[wool])];
  rows.push({name,index,options:{wool},aliases});
 }
 if(kind==='zombie'||kind==='skeleton'){
  for(const [index,name] of ['normal','swamp','snow','desert','drowned'].entries()){
   if(group&&group!==name)continue;
   const egg=EGG_ID.get(index?name+':'+kind:kind);
   const aliases=index===0?['regular','default']:index===1?['bog']:index===4?['aquatic']:index===2?['snowy','winter','frost',...(kind==='skeleton'?['stray']:[])]:kind==='zombie'?['husk']:[];
   rows.push({name,index:name==='drowned'?6:index,egg,aliases});
  }
  if(kind==='zombie'&&(!group||group==='snow')){
   const egg=EGG_ID.get('snow:zombie');
   rows.push({name:'ice_carrier',index:4,egg,options:{qcIceCarrier:true},aliases:['icy','ice']},{name:'unarmed_snow',index:5,egg,options:{qcIceCarrier:false},aliases:['unarmed']});
  }
 }
 if(kind==='creeper'){
  if(!group)rows.push({name:'normal',index:0,egg:EGG_ID.get('creeper'),aliases:['regular','default']});
  rows.push({name:'charged',index:1,egg:QC_CHARGED_CREEPER_EGG,aliases:['electric']});
 }
 if(!QC_SCRIPTED_ADULT.has(kind))rows.push({name:'baby',options:{qcBaby:QC_BABY_SECONDS}}, {name:'adult',options:{qcBaby:0}});
 return rows;
}
function qcSummonVariantLookup(rows,name){
 const key=foldItemName(name);
 return rows.find(row=>[row.name,row.index,...(row.aliases||[])].some(v=>v!==undefined&&foldItemName(v)===key));
}
function qcSummonRollEgg(id){
 const type=EGGS.get(id)?.[0];
 if(type==='zombie'||type==='skeleton'){
  const biome=[null,'swamp','snow','desert'][Math.floor(Math.random()*4)];
  return biome?EGG_ID.get(biome+':'+type):id;
 }
 return type==='creeper'&&Math.random()<.125?QC_CHARGED_CREEPER_EGG:id;
}
function qcSummonCompletions(input){
 const m=input.match(/^\/summon\s+(.*)$/u);if(!m)return null;
 const text=m[1],opt=text.match(/^(.*?)\s+variant[=:](\S*)$/u);
 if(opt){
  const target=opt[1].trim(),cols=target.split(/\s+/u);
  const id=qcSummonLookup(target)||(cols.length>=4?qcSummonLookup(cols.slice(0,-3).join(' ')):null);
  const rows=qcSummonVariants(id),prefix=foldItemName(opt[2]);
  if(!rows.length)return [];
  return ['random',...rows.filter(row=>[row.name,row.index,...(row.aliases||[])].some(v=>v!==undefined&&foldItemName(v).startsWith(prefix))).map(row=>/^\d/u.test(prefix)&&row.index!==undefined&&String(row.index).startsWith(prefix)?String(row.index):row.name)]
   .filter(name=>name!=='random'||'random'.startsWith(prefix)).map(name=>'/summon '+target+' variant='+name);
 }
 const trimmed=text.trimEnd(),split=trimmed.split(/\s+/u),partial=trimmed.match(/^(.*?)\s+(v|va|var|vari|varia|varian|variant)$/u);
 const subject=partial?partial[1]:trimmed,parts=subject.split(/\s+/u);
 const chosen=qcSummonLookup(subject)||(parts.length>=4?qcSummonLookup(parts.slice(0,-3).join(' ')):null);
 if(chosen&&(partial||text!==trimmed)&&qcSummonVariants(chosen).length)return ['/summon '+subject+' variant='];
 if(split.length!==1||text!==trimmed)return [];
 return [...new Set(['lightning_bolt','boat','minecart',...[...QC_SUMMON_BOATS.values()].map(n=>n+'_boat'),...[...qcSummonCarts().values()].filter(n=>n!=='normal').map(n=>n+'_minecart'),...[...EGG_ID.keys()].flatMap(k=>[k,k.replace(':','_')])])]
  .filter(k=>k.startsWith(trimmed)).slice(0,18).map(k=>'/summon '+k);
}
function qcSummonMobSpace(id,x,y,z){
 const name=EGGS.get(id)[0],def=QC_TYPES[name],kind=name.split(':').at(-1);
 const r=def?.r??(kind==='panda'?.5:kind==='fish'?.3:.34),h=def?.h??(kind==='chicken'?.65:kind==='fish'?.38:['zombie','skeleton','creeper'].includes(kind)?1.77:1.05);
 const aquatic=qcIsAquaticEgg(name);
 const feet=get(Math.floor(x),Math.floor(y),Math.floor(z));
 if(x-r<0||z-r<0||x+r>=N||z+r>=N||y<=MIN_Y||y>=H||aquatic!==isWater(feet))return false;
 for(let xx=Math.floor(x-r);xx<=Math.floor(x+r);xx++)for(let zz=Math.floor(z-r);zz<=Math.floor(z+r);zz++)
  for(let yy=Math.floor(y);yy<=Math.floor(y+h-.001);yy++){
   const b=get(xx,yy,zz);if(isLava(b))return false;
   if(!qcSolid(b))continue;
   if(boxes(xx,yy,zz,b).some(q=>x+r>xx+q[0]/16&&x-r<xx+q[3]/16&&y+h>yy+q[1]/16&&y<yy+q[4]/16&&z+r>zz+q[2]/16&&z-r<zz+q[5]/16))return false;
  }
 return true;
}
function qcSummonCommand(args){
 const say=(...names)=>addChat(qc13Text(...names));
 if(qcHardcore||gameMode==='spectator'||!worldLoaded||P.hp===0){
  say('Command unavailable in this mode.','Команда недоступна в этом режиме.','Команда недоступна в цьому режимі.','Comando no disponible en este modo.');return;
 }
 const flags=args.filter(v=>/^variant[=:]/u.test(v));
 args=args.filter(v=>!/^variant[=:]/u.test(v));
 const requested=flags[0]?.slice(8);
 let id=qcSummonLookup(args.join(' ')),point=qcCBOrigin||[P.x,P.y,P.z],supplied=false,variant=null;
 if(!id&&args.length>=4){
  id=qcSummonLookup(args.slice(0,-3).join(' '));point=qcCommandCoordinates(args.slice(-3));supplied=true;
 }
 if(!id||!point.every(Number.isFinite)||flags.length>1||flags.length&&!requested){
  say('Usage: /summon <mob|boat|minecart|lightning_bolt> [x y z] [variant=name]','Формат: /summon <моб|boat|lightning_bolt> [x y z] [variant=name]','Формат: /summon <моб|boat|lightning_bolt> [x y z] [variant=name]','Uso: /summon <criatura|boat|lightning_bolt> [x y z] [variant=name]');return;
 }
 const rows=qcSummonVariants(id),transport=id==='boat'||id==='minecart';
 const selection=requested&&requested!=='random'?qcSummonVariantLookup(rows,requested):
  requested==='random'&&transport?rows[Math.floor(Math.random()*rows.length)]:null;
 if(requested&&(!rows.length||requested!=='random'&&!selection)){
  const choices=rows.map(r=>r.name).join(', ');
  const info=choices?' ('+choices+')':'';
  say('Invalid variant'+info,'Недопустимый вариант'+info,'Неприпустимий варіант'+info,'Variante no válida'+info);return;
 }
 const original=EGGS.get(id)?.[0];
 id=selection?.entity??selection?.egg??(id==='boat'?QC_BOAT:id==='minecart'?QC_MINECART:qcSummonRollEgg(id));
 if(selection?.name==='baby'||selection?.name==='adult')variant=selection.options||null;
 else if(selection)variant=selection.options||null;
 if(selection&&original==='creeper'&&selection.name==='normal')id=EGG_ID.get('creeper');
 if(!qcCommandInWorld(point)){
  say('Those coordinates are outside the world.','Эти координаты за границей мира.','Ці координати за межами світу.','Esas coordenadas están fuera del mundo.');return;
 }
 let [x,y,z]=point;
 if(id==='lightning'){qc14Strike(x,y,z,true);qcCBReport(true);say('Lightning summoned.','Молния призвана.','Блискавку викликано.','Rayo invocado.');return}
 x=qcCommandEdge(x);z=qcCommandEdge(z);
 if(QC_CART_TYPES.has(id)){
  if(id===QC_COMMAND_CART&&!qcCBCanEdit()){
   say('Command minecarts require Creative mode and cheats.','Для командной вагонетки нужны творческий режим и читы.','Для командної вагонетки потрібні творчий режим і чити.','La vagoneta de comandos requiere modo creativo y trucos.');return;
  }
  const rail=[Math.floor(x),Math.floor(y),Math.floor(z)];
  const offsets=supplied?[[0,0,0],[0,-1,0]]:[[0,0,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[1,-1,0],[-1,-1,0],[0,-1,1],[0,-1,-1]];
  const at=offsets.map(delta=>rail.map((v,i)=>v+delta[i])).find(p=>inside(...p)&&QC_RAIL_TYPES.has(get(...p))&&
   ![...qcTransportCarts.values()].some(c=>qcTransportDist(c.p,p)<.1));
  if(!at||!qcTransportNewCart(id,at)){
   say('A free rail is required to summon a minecart.','Для призыва вагонетки нужны свободные рельсы.','Для виклику вагонетки потрібна вільна колія.','Se necesita un raíl libre para invocar una vagoneta.');return;
  }
  dirty=true;save();qcCBReport(true);const cell=at.join(' ');
  say('Minecart summoned at '+cell,'Вагонетка призвана: '+cell,'Вагонетку викликано: '+cell,'Vagoneta invocada en '+cell);return;
 }
 if(!supplied&&!qcSummonSpace(id,x,y,z)){
  const spot=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dz])=>qcSummonSpace(id,x+dx,y,z+dz));
  if(spot){x+=spot[0];z+=spot[1]}
 }
 if(!qcSummonSpace(id,x,y,z)||(QC_BOAT_TYPES.has(id)?!qcCreateBoat(x,y+.025,z,P.yaw,id):!spawnEggMob(id,x,y,z,null,false,variant))){
  say('Not enough space or the entity limit was reached.','Не хватает места или достигнут лимит сущностей.','Бракує місця або досягнуто ліміт сутностей.','No hay espacio o se alcanzó el límite de entidades.');return;
 }
 dirty=true;save();
 const at=[x,y,z].map(v=>Number(v.toFixed(2))).join(' ');
 qcCBReport(true);say('Entity summoned at '+at,'Сущность призвана: '+at,'Сутність викликано: '+at,'Entidad invocada en '+at);
}
function qcSummonSpace(id,x,y,z){
 return QC_BOAT_TYPES.has(id)?y>MIN_Y&&y<H&&qcBoats.length<64&&qcBoatClear(x,y+.025,z,P.yaw)&&!qcBoatOverlap(x,y+.025,z,P.yaw):qcSummonMobSpace(id,x,y,z);
}
const qcLiveTeleportMob=m=>!!m.kind&&!m.dead&&m.hp>0;
const qcMobIds=new WeakMap();
let qcMobIdSequence=0,qcChatTargetMobId='',qcMobBadgeNext=0;
let qcHeightLimitUntil=0;
function qcTouchBuildCeiling(){qcHeightLimitUntil=performance.now()+2200}
function qcHeightLimitNotice(active,t){
 const badge=$('qc-build-ceiling'),visible=active&&(P.y>=H-1||t<qcHeightLimitUntil);
 badge.hidden=!visible;
 if(!visible)return;
 const label=({en:'Build limit reached',ru:'Лимит высоты строительства',uk:'Ліміт висоти будівництва',es:'Límite de construcción'})[cfg.lang]||'Build limit reached';
 const text=label+' · Y '+(H-1);if(badge.textContent!==text)badge.textContent=text;
}
function qcTickTeleportBadge(active,obstacle,t){
 if(!active){qcMobBadgeNext=0;qcShowMobTeleportId(null);return}
 if(t<qcMobBadgeNext)return;qcMobBadgeNext=t+85;qcShowMobTeleportId(qcAimedTeleportMob(obstacle));
}
function qcIdForMob(m){
 if(!m)return '';
 let id=qcMobIds.get(m);
 if(!id){id='m'+(++qcMobIdSequence);qcMobIds.set(m,id)}
 return id;
}
function qcAimedTeleportMob(obstacle){
 const length=Math.min(6,obstacle?.dist??6);
 return length>0?aimMob(length,qcLiveTeleportMob):null;
}
function qcMobSuggestions(prefix){
 const id=qcChatTargetMobId;
 return id&&mobs.some(m=>qcLiveTeleportMob(m)&&qcMobIds.get(m)===id)?[prefix+id+' @s',prefix+id+' player']:[];
}
function qcMobCustomTag(m){
 const name=qcCleanTag(m?.qcName),sprite=m?.qcNameSprite;
 return name&&sprite?.userData?.qcNameLabel===true&&sprite.userData.qcTaggedName===name?name:"";
}
function qcTeleportHintMobName(command){
 const match=command.match(/^\/tp (?:mob id )?(m[1-9]\d*) (?:@s|player)$/iu);
 if(!match)return '';
 const m=mobs.find(o=>qcLiveTeleportMob(o)&&qcMobIds.get(o)===match[1].toLowerCase());
 if(!m)return '';
 const name=qcMobCustomTag(m);if(name)return name;
 const egg=qcTeleportMobEgg(m),d=EGGS.get(egg);
 return d?qc13Text(d[1],d[2],d[3],QC_TYPES[d[0]]?.es||I18N.es.items[egg]?.replace(/^Huevo de (?:invocaci[oó]n de )?/iu,'')||d[1]):m.kind;
}
function qcShowMobTeleportId(m){
 const badge=$('qc-mob-target-id'),label=qcMobCustomTag(m);
 badge.hidden=!label;
 if(!label){if(badge.textContent)badge.textContent='';return}
 if(badge.textContent!==label)badge.textContent=label;
 const cross=$('cross');
 badge.style.left=cross.style.left||'50%';
 badge.style.top=cross.style.top?'calc('+cross.style.top+' + 19px)':'calc(50% + 19px)';
}
const qcTeleportMobEgg=m=>pickedEgg(m)||EGG_ID.get(m.qcType||m.kind);
const qcTeleportNameKey=str=>qcClearUnquote(String(str).trim()).normalize('NFC').toLowerCase();
function qcTeleportMobPoint(m,id){
 const name=EGGS.get(id)[0],def=QC_TYPES[name];
 const aquatic=name==='axolotl'||qcIsSquid(name)||m.kind==='fish',fly=def?.fly===true;
 const dx=-Math.sin(P.yaw),dz=-Math.cos(P.yaw),gap=Math.max(1.6,(def?.r??.34)+.94);
 const yy=Math.floor(P.y),levels=[yy,yy+1,yy-1,yy+2,yy-2,yy+3,yy-3,yy-4,yy+4,yy-5];
 for(const y of levels){
  for(let step=0;step<48;step++){
   const a=Math.atan2(dz,dx)+step*2.399963,r=gap+Math.floor(step/8);
   const x=Math.floor(P.x+Math.cos(a)*r)+.5,z=Math.floor(P.z+Math.sin(a)*r)+.5;
   if(Math.hypot(x-P.x,z-P.z)<gap-.22||!qcSummonMobSpace(id,x,y,z))continue;
   const floor=get(Math.floor(x),y-1,Math.floor(z));
   if([y,y+1].some(by=>QC_PORTAL_BLOCKS.has(get(Math.floor(x),by,Math.floor(z)))))continue;
   if(!aquatic&&!fly&&(!qcSolid(floor)||SHAPED.has(floor)||isLava(floor)||floor===61||floor===QC_MAGMA_BLOCK))continue;
   if(mobs.some(o=>o!==m&&qcLiveTeleportMob(o)&&Math.abs(o.y-y)<1&&Math.hypot(o.x-x,o.z-z)<Math.max(.85,(def?.r??.34)+.42)))continue;
   return [x,y+(aquatic?.24:0),z];
  }
 }
 return null;
}
function qcTeleportMobCommand(raw){
 const say=(...names)=>addChat(qc13Text(...names));
 const body=String(raw).trim().replace(/\s+(?:@s|player)$/iu,"");
 const m=body.match(/^(?:(name|nearest)\b\s*)?(.*)$/iu);
 const mode=m?.[1]?.toLowerCase(),value=m?.[2]?.trim()||'';
 if(!value){say('Usage: /tp mob name "name" or /tp mob nearest <type>.','Формат: /tp mob name "имя" или /tp mob nearest <тип>.','Формат: /tp mob name "ім’я" або /tp mob nearest <тип>.','Uso: /tp mob name "nombre" o /tp mob nearest <tipo>.');return}
 const byName=mobs.filter(o=>qcLiveTeleportMob(o)&&o.qcName&&qcTeleportNameKey(o.qcName)===qcTeleportNameKey(value));
 const target=mode==='name'||!mode&&byName.length?byName:null,id=target?0:qcSummonLookup(value.toLowerCase());
 const def=EGGS.get(id),baseName=def?.[0];
 const matching=target||(!def?[]:mobs.filter(o=>qcLiveTeleportMob(o)&&(qcTeleportMobEgg(o)===id||!baseName.includes(':')&&o.kind===baseName)));
 let chosen=null,dist=Infinity;
 for(const o of matching){const d=(o.x-P.x)**2+(o.y-P.y)**2+(o.z-P.z)**2;if(d<dist){chosen=o;dist=d}}
 return qcTeleportExactMob(chosen,/\s+(?:@s|player)$/iu.test(String(raw).trim())?P.yaw:undefined);
}
function qcTeleportExactMob(chosen,playerYaw){
 const say=(...names)=>addChat(qc13Text(...names));
 if(!chosen){say('No matching mob in this dimension.','В этом измерении нет подходящего моба.','У цьому вимірі немає відповідного моба.','No hay criaturas que coincidan en esta dimensión.');return}
 const egg=qcTeleportMobEgg(chosen),here=[P.x,P.y,P.z];
 const exact=Number.isFinite(playerYaw)&&qcCommandMoveEntity({kind:'mob',value:chosen},here,playerYaw);
 const point=exact?here:egg&&qcTeleportMobPoint(chosen,egg);
 if(!point){say('No safe space nearby for this mob.','Рядом нет безопасного места для этого моба.','Поруч немає безпечного місця для цієї істоти.','No hay espacio seguro cerca para esa criatura.');return}
 [chosen.x,chosen.y,chosen.z]=point;chosen.mesh.position.set(...point);
 if(Number.isFinite(playerYaw)){chosen.yaw=playerYaw+Math.PI;chosen.mesh.rotation.y=chosen.yaw}
 chosen.vx=chosen.vy=chosen.vz=0;chosen.fallPeak=null;chosen.qcGateExit=true;chosen.qcGateTicks=0;chosen.qcPortalSaved=true;
 qcFluidContacts.delete(chosen);
 const label=chosen.qcName||tr().items[egg]||chosen.kind;
 dirty=true;save();say('Teleported to you: '+label,'К тебе перемещён: '+label,'До тебе переміщено: '+label,'Teletransportado a tu lado: '+label);
}
async function qcTeleportCommand(args,raw=''){
 const say=(...names)=>addChat(qc13Text(...names));
 if(qcHardcore||gameMode==='spectator'||!worldLoaded||P.hp===0){
  say('Command unavailable in this mode.','Команда недоступна в этом режиме.','Команда недоступна в цьому режимі.','Comando no disponible en este modo.');return;
 }
 const exact=String(raw).trim().match(/^(?:(?:mob|entity)\s+id\s+)?#?(m[1-9]\d*)\s+(@s|player)$/iu);
 if(exact){
  const key=exact[1].toLowerCase();
  return qcTeleportExactMob(mobs.find(m=>qcLiveTeleportMob(m)&&qcMobIds.get(m)===key),P.yaw);
 }
 if(['mob','entity','name','nearest'].includes(args[0])){
  const first=args[0],body=raw.trim().slice(first.length).trimStart();qcTeleportMobCommand((first==='name'||first==='nearest'?first+' ':'')+body);return;
 }
 const aliases={world:'overworld',surface:'overworld',мир:'overworld',незер:'nether',ад:'nether',край:'end',энд:'end',сіфт:'sift',сифт:'sift'};
 const dim=QC_DIMENSIONS.includes(args[0])?args[0]:Object.hasOwn(aliases,args[0])?aliases[args[0]]:null;
 if(dim)args=args.slice(1);
 if(dim&&!args.length){
  if(dim===qcDimName){say('Already in '+dim,'Ты уже в измерении '+dim,'Ти вже у вимірі '+dim,'Ya estás en '+dim);return;}
  if(await qcTravel(dim,false,{command:true})){say('Teleported to '+dim,'Телепорт в измерение '+dim,'Телепорт у вимір '+dim,'Teletransporte a '+dim);}
  return;
 }
 const xyz=qcCommandCoordinates(args);
 if(xyz.length!==3||!xyz.every(Number.isFinite)){
  say('Usage: /tp x y z or /tp nether [x y z] (relative: ~)','Пример: /tp x y z или /tp nether [x y z] (относительные: ~)','Приклад: /tp x y z або /tp nether [x y z] (відносні: ~)','Uso: /tp x y z o /tp nether [x y z] (relativas: ~)');return;
 }
 const [x,y,z]=xyz;
 if(!qcCommandInWorld(xyz,dim||qcDimName)){
  say('Those coordinates are outside the current world.','Эти координаты за пределами текущего мира.','Ці координати за межами поточного світу.','Esas coordenadas quedan fuera del mundo actual.');return;
 }
 const target=[qcCommandEdge(x),y,qcCommandEdge(z)];
if(dim&&dim!==qcDimName){
  if(await qcTravel(dim,false,{point:target,command:true}))say('Teleported to '+dim+' '+target.join(' '),'Телепорт: '+dim+' '+target.join(' '),'Телепорт: '+dim+' '+target.join(' '),'Teletransporte a '+dim+' '+target.join(' '));
  else say('That destination is blocked or unavailable.','Эта точка недоступна или занята блоками.','Ця точка недоступна або зайнята блоками.','Ese destino está bloqueado o no está disponible.');
  return;
 }
 if(collides(...target,playerHeight())){
  say('That destination is blocked.','В этой точке нет места для игрока.','У цій точці немає місця для гравця.','El destino está bloqueado.');return;
 }
 qcRidingBoat=null;qcSetTravelPoint(target);
 qcPortalDelay=1.6;qcPortalMustLeave=true;save();
 const to=target.map(v=>String(Math.round(v*1e6)/1e6)).join(' ');
 say('Teleported to '+to,'Телепорт: '+to,'Телепорт: '+to,'Teletransporte a '+to);
}
const qcClearLanguageKeys=['en','ru','uk','es'];
const qcClearAllWords=new Set(['all','все','усе','todo','todos']);
const qcClearName=id=>I18N[cfg.lang]?.items[id]||I18N.en.items[id]||'#'+id;
const qcClearUnquote=s=>s.replace(/^(['"])(.*)\1$/u,'$2');
function qcClearFindItem(raw){
 const name=qcClearUnquote(raw.trim()),numeric=name.match(/^#?(\d+)$/);
 if(numeric){const id=Number(numeric[1]);return validItem(id)?[id]:[]}
 const wanted=foldItemName(name);if(!wanted)return [];
 const known=new Set(qcClearLanguageKeys.flatMap(l=>Object.keys(I18N[l].items).map(Number).filter(validItem)));
 const names=[...known].filter(id=>qcClearLanguageKeys.some(l=>foldItemName(I18N[l].items[id])===wanted));
 const carried=names.filter(id=>P.inv[id]>0);
 return carried.length?carried:[...new Set(names.map(canonical))].filter(validItem);
}
function qcClearOneItem(id,count){
 const have=Math.max(0,Math.floor(P.inv[id]||0)),n=Math.min(have,count);
 if(!n)return 0;
 if(n===have){
  delete P.inv[id];delete qcInvWear[id];qcStackState.delete(id);
  for(let i=0;i<hotbar.length;i++)if(hotbar[i]===id||qcHotStackRefs[i]?.[0]===id){hotbar[i]=0;qcHotStackRefs[i]=null}
 }else{
  // Remove last stacks first, retaining the wear/books and bindings of any
  // older stacks that survive. Finishing whole stacks uses the normal API.
  let left=n;
  while(left){
   const counts=qcStackList(id),i=counts.length-1,take=Math.min(left,counts[i]||0);
   if(!take)break;
   qcTakeInvStack(id,i,take);left-=take;
  }
  return n-left;
 }
 return n;
}
function qcClearCommand(input){
 const text=(...l)=>addChat(qc13Text(...l));
 if(qcHardcore||gameMode==='spectator'){
  text('Command unavailable in this mode.','Команда недоступна в этом режиме.','Команда недоступна в цьому режимі.','Comando no disponible en este modo.');return;
 }
 let moved=0,name='',raw=input.trim();
 if(!raw){
  moved=Object.values(P.inv).reduce((n,v)=>n+Math.max(0,Math.floor(+v||0)),0);
  P.inv={};qcInvWear=Object.create(null);qcStackState.clear();
  hotbar.fill(0);qcHotStackRefs=hotbar.map(()=>null);
 }else{
  let options=qcClearFindItem(raw),count=Infinity,query=raw;
  if(!options.length){
   const part=raw.match(/^(.*?)\s+(\S+)$/u);
   if(part){
    const last=foldItemName(part[2]),matches=qcClearFindItem(part[1]);
    if(matches.length){
     if(/^\d+$/.test(part[2])&&Number.isSafeInteger(+part[2])&&+part[2]>0)count=+part[2];
     else if(!qcClearAllWords.has(last)){
      text('Use a positive whole count or all.','Укажи целое количество больше нуля или all.','Укажи цілу кількість понад нуль або all.','Indica una cantidad entera positiva o all.');return;
     }
     options=matches;query=part[1];
    }
   }
  }
  if(!options.length){
   text('Unknown item: '+query,'Неизвестный предмет: '+query,'Невідомий предмет: '+query,'Objeto desconocido: '+query);return;
  }
  if(options.length>1){
   const choices=options.slice(0,6).map(id=>qcClearName(id)+' #'+id).join(', ');
   text('Several items match. Use an ID: '+choices,'Есть несколько вариантов. Укажи ID: '+choices,'Є кілька варіантів. Укажи ID: '+choices,'Hay varios resultados. Usa un ID: '+choices);return;
  }
  const id=options[0];name=qcClearName(id);moved=qcClearOneItem(id,count);
 }
 qcInvSelection=qcInvSelectionStack=0;
 renderBar();dirty=true;save();
 if(moved){
  const suffix=name?' ('+name+')':'';
  text('Removed '+moved+' from your inventory'+suffix+'.','Удалено из инвентаря: '+moved+suffix+'.',
   'Видалено з інвентарю: '+moved+suffix+'.','Eliminados del inventario: '+moved+suffix+'.');
 }else{
  text(name?'None in your inventory: '+name:'Your inventory is already empty.',
   name?'В инвентаре нет: '+name:'Инвентарь уже пуст.',
   name?'В інвентарі немає: '+name:'Інвентар уже порожній.',
   name?'No tienes en el inventario: '+name:'El inventario ya está vacío.');
 }
}
const qcChatCommandNames=['/help','/clear','/kill','/give','/enchant','/effect','/tp','/summon','/tick','/time','/weather','/gamemode','/difficulty','/gamerule','/locate','/seed','/dimension'];
const qcEnchantCommandIds={silk:'silk_touch',sharp:'sharpness',flame:'fire_aspect',soulSpeed:'soul_speed',frostWalker:'frost_walker'};
const qcEnchantCommandText=k=>qcEnchantCommandIds[k]||k;
const qcEnchantCommandName=value=>foldItemName(String(value).trim().replace(/^[a-z_]+:/i,'').replace(/[_-]/g,' '));
function qcFindCommandEnchant(name){
 const q=qcEnchantCommandName(name);
 return Object.keys(QC_ENCHANT_RULES).find(k=>[k,qcEnchantCommandText(k),...QC_ENCHANT_RULES[k][2],...(k==='flame'?['flame']:[])].some(n=>qcEnchantCommandName(n)===q));
}
function qcEnchantCommand(input){
 const args=input.trim(),id=hotbar[activeSlot];
 if(gameMode==='spectator'||qcHardcore){
  addChat(qc13Text('Command unavailable in this mode.','Команда недоступна в этом режиме.','Команда недоступна в цьому режимі.','Comando no disponible en este modo.'));return;
 }
 if(!args||args==='list'){
  if(!args)addChat('/enchant <enchantment> [level] · /enchant list');
  addChat(Object.keys(QC_ENCHANT_RULES).map(qcEnchantCommandText).join(', '));return;
 }
 const stackIdx=qcHeldStack(id),count=id?qcStackList(id)[stackIdx]:0;
 if(!count){addChat(qc13Text('Hold an item first.','Возьми предмет в руку.','Візьми предмет у руку.','Sostén un objeto primero.'));return}
 const m=args.match(/^(.*?)(?:\s+(-?\d+(?:[.,]\d+)?))?$/u),key=m&&qcFindCommandEnchant(m[1]);
 if(!key){addChat(qc13Text('Unknown enchantment. Try /enchant list.','Нет такого зачарования. Помощь: /enchant list.','Немає такого зачарування. Допомога: /enchant list.','Encantamiento desconocido. Prueba /enchant list.'));return}
 const n=m[2]===undefined?1:Number(m[2]),index=qcStackOffset(id,stackIdx);
 if(!Number.isSafeInteger(n)||n<1||n>QC_COMMAND_ENCHANT_MAX){
  addChat(qc13Text('Allowed level: ','Допустимый уровень: ','Допустимий рівень: ','Nivel permitido: ')+'1–'+QC_COMMAND_ENCHANT_MAX);return;
 }
 const stack=qcInvWear[id]||=[],plain=qcBookIs(id)?null:qcGearMax(id);
 while(stack.length<index)stack.push(plain);
 for(let i=index;i<index+count;i++){
  const row=stack[i],e={...qcEnchantments(row),[key]:n};
  stack[i]=qcBookIs(id)?{...qcBookMeta(row,id),e}:qcDyedWear(id,row,qcWearValue(id,row),e);
 }
 dirty=true;renderBar();save();sfx('plc');
 addChat((tr().items[id]||String(id))+' · '+qcEnchantLabel(key,n));
}
function qcEnchantCommandCompletions(input){
 const m=input.match(/^\/enchant\s+(.*)$/u);if(!m)return null;
 const args=m[1],number=args.match(/^(.+?)\s+(\d*)$/u),key=number&&qcFindCommandEnchant(number[1]);
 if(key){
  const levels=number[2]?Array.from({length:QC_COMMAND_ENCHANT_MAX},(_,i)=>i+1):[...Array.from({length:QC_ENCHANT_RULES[key][0]},(_,i)=>i+1),10,25,100,255];
  return [...new Set(levels)].map(String).filter(n=>n.startsWith(number[2])).slice(0,12).map(n=>'/enchant '+qcEnchantCommandText(key)+' '+n);
 }
 const query=qcEnchantCommandName(args);
 return ['list',...Object.keys(QC_ENCHANT_RULES).filter(k=>[k,qcEnchantCommandText(k),...QC_ENCHANT_RULES[k][2]].some(n=>qcEnchantCommandName(n).startsWith(query))).map(qcEnchantCommandText)].filter(n=>n!=='list'||n.startsWith(query)).map(n=>'/enchant '+n);
}
function qcEffectSuggestions(arg){
 const trimmed=arg.trimStart(),parts=trimmed.split(/\s+/u),clearing=parts[0]==='clear';
 if(parts.length>3||!clearing&&parts.length>2)return [];
 const aim=gameMode!=='spectator'&&!qcHardcore&&qcEffectMobById(qcChatTargetMobId)?qcChatTargetMobId:'';
 const chosen=qcEffectMobToken(parts[clearing?1:0]);
 if(chosen&&!qcEffectMobById(chosen))return [];
 if(chosen&&parts.length===(clearing?2:1))return ['/effect '+(clearing?'clear ':'')+parts[clearing?1:0]+' '];
 const available=Object.keys(QC_EFFECTS).filter(k=>clearing||gameMode!=='spectator'||qcSpectatorEffects.has(k));
 const q=parts.at(-1).replace(/^#/u,''),prefix='/effect '+(clearing?'clear ':'')+(chosen?parts[clearing?1:0]+' ':'');
 const names=available.filter(k=>k.startsWith(q)||QC_EFFECTS[k].aliases.some(a=>a.startsWith(q))).map(k=>prefix+k);
 if(!chosen&&aim&&aim.startsWith(q))names.unshift(prefix+(parts.at(-1).startsWith('#')?'#':'')+aim+' ');
 if(parts.length===1&&!clearing)names.unshift(...['list','clear'].filter(k=>k.startsWith(q)).map(k=>'/effect '+k));
 return names;
}
function qcEffectHintMobName(command){
 const token=/^\/effect (?:clear )?(#?m[1-9]\d*)(?: |$)/u.exec(command)?.[1];
 const id=qcEffectMobToken(token);return id?qcTeleportHintMobName('/tp '+id+' @s'):'';
}
function qcCommandMoreSuggestions(raw){
 const m=raw.trimStart().match(/^\/([a-z]+)\s+(.*)$/iu);if(!m)return null;
 const command=m[1].toLowerCase(),arg=m[2],typed=arg.toLowerCase();
 const matches=(values,prefix=typed)=>values.filter(n=>n.toLowerCase().startsWith(prefix)).map(n=>'/'+command+' '+n);
 if(command==='tp'){
  const selector=arg.match(/^(@[en](?:\[[^\]]*\])?)\s+(.*)$/iu);
  if(selector&&qcEntitySelector(selector[1]))return matches([...qcPlayerCommandChoices(selector[2]),'~ ~ ~'].map(v=>selector[1]+' '+v));
  const filter=arg.match(/^(@[en])\[\s*type\s*=\s*/iu);
  if(filter)return matches(qcKillEntityChoices().filter(type=>!['item_frame','glow_item_frame','item','end_crystal'].includes(type)).map(type=>filter[1]+'[type='+type+']'),typed.replace(/^(@[en])\[\s*type\s*=\s*/u,'$1[type='));
  if(/^@[en]?$/iu.test(arg))return matches(['@e[type=','@n[type=']);
  const mob=arg.match(/^(?:mob|entity)(?:\s+(.*))?$/iu);
  if(mob){
   const rest=mob[1]||'',exact=rest.match(/^id(?:\s+(.*))?$/iu);
   if(exact)return matches(qcMobSuggestions('/tp mob id ').map(text=>text.slice(4)),'mob id '+(exact[1]||'').toLowerCase());
   const tag=rest.match(/^name(?:\s+(.*))?$/iu),nearest=rest.match(/^nearest(?:\s+(.*))?$/iu);
   if(tag){
    const q=qcTeleportNameKey((tag[1]||'').replace(/^['"]/u,''));
    return [...new Set(mobs.filter(o=>qcLiveTeleportMob(o)&&o.qcName&&qcTeleportNameKey(o.qcName).startsWith(q)).map(o=>'/tp mob name "'+o.qcName+'"'))];
   }
   if(nearest){
    const q=(nearest[1]||'').toLowerCase().trim();
    const kinds=[...new Set(mobs.filter(qcLiveTeleportMob).flatMap(o=>[o.kind,EGGS.get(qcTeleportMobEgg(o))?.[0]]).filter(Boolean))].sort();
    return matches(kinds.map(n=>'mob nearest '+n),'mob nearest '+q);
   }
   return matches(['mob id','mob name','mob nearest'],'mob '+rest.toLowerCase());
  }
  return matches([...qcMobSuggestions('/tp ').map(text=>text.slice(4)),'mob',...QC_DIMENSIONS,'~ ~ ~']);
 }
 if(command==='difficulty')return matches(['peaceful','easy','normal','hard']);
 if(command==='weather'){
  const modes=['clear','rain','thunder'],parts=typed.split(/\s+/u);
  return parts.length===2&&modes.includes(parts[0])?matches([1000,6000,10000,24000].map(n=>parts[0]+' '+n),parts.join(' ')):matches(modes);
 }
 if(command==='time')return qcTimeSuggestions(arg);
 if(command==='gamemode')return matches(['creative','survival','adventure','spectator']);
 if(command==='dimension')return matches(QC_DIMENSIONS);
 if(command==='locate')return qcLocateCompletions(arg);
 if(command==='gamerule'){
  const [key,value]=typed.split(/\s+/),rules=[...Object.keys(gamerules),'tntGriefing'];
  if(value!==undefined)return matches(key==='randomtickspeed'?['0','1','2','3','4','5'].map(v=>key+' '+v):['true','false'].map(v=>key+' '+v));
  return matches([...new Set(rules)]);
 }
 if(command==='give'){
  const parts=arg.trimStart().split(/\s+/);
  if(parts.length>1&&/^\d+$/.test(parts[0])&&validItem(+parts[0]))return matches(['1','16','32','64'].map(n=>parts[0]+' '+n));
  const q=foldItemName(arg),ids=Object.keys(tr().items).map(Number).filter(id=>validItem(id)&&(!qcCreativeOnly(id)||gameMode==='creative'));
  return ids.filter(id=>/^\d+$/.test(typed)?String(id).startsWith(typed):q?matchCreativeItem(id,arg):false).slice(0,12).map(id=>'/give '+id);
 }
 if(command==='effect')return qcEffectSuggestions(typed);
 if(command==='kill'){
  const filter=arg.match(/^(@[en])\[\s*type\s*=\s*/iu);
  if(filter)return matches(qcKillEntityChoices().map(type=>filter[1]+'[type='+type+']'),typed.replace(/^(@[en])\[\s*type\s*=\s*/u,'$1[type='));
  return matches([...new Set(['@s','@a','@p','@r','@e','@n','@e[type=','@n[type=',...qc15Roster.filter(p=>p.ready).map(p=>p.nick),
   qc15AimedDrop(),qcChatTargetMobId,...drops.map(d=>qc15DropIds.get(d)),...mobs.filter(qcLiveTeleportMob).map(m=>qcMobIds.get(m))].filter(Boolean))]);
 }
 return null;
}
function qcClearCompletions(value){
 const lower=value.trimStart().toLowerCase();
 if(!lower.startsWith('/'))return [];
 if(!lower.includes(' '))return qcChatCommandNames.filter(cmd=>cmd.startsWith(lower));
 const enchant=qcEnchantCommandCompletions(lower);if(enchant)return enchant;
 const summon=qcSummonCompletions(lower);if(summon)return summon;
 const other=qcCommandMoreSuggestions(value);if(other)return other;
 const m=lower.match(/^\/clear\s+(.*)$/u);if(!m)return [];
 const typed=m[1],target=typed.trim(),body=typed.match(/^(.*?)(?:\s+(\S*))$/u);
 if(body&&qcClearFindItem(body[1]).length===1&&/^(?:\d*|[a-z]*)$/.test(body[2]))
  return ['all','1','16','32','64'].filter(n=>n.startsWith(body[2])).map(n=>'/clear '+body[1]+' '+n);
 const eligible=Object.keys(P.inv).map(Number).filter(id=>P.inv[id]>0&&validItem(id));
 const results=new Set();
 for(const id of eligible){
  const names=target?[qcClearName(id),...qcClearLanguageKeys.map(l=>I18N[l].items[id]),String(id),'#'+id]:[qcClearName(id)];
  for(const name of names)if(name&&(foldItemName(name).startsWith(foldItemName(target))||name.toLowerCase().startsWith(target)))
   results.add('/clear '+name);
 }
 return [...results].slice(0,18);
}
function qcChatChoices(){
 const value=$('chat-in').value.trimStart();
 const aimedEffect=()=>gameMode!=='spectator'&&!qcHardcore&&qcEffectMobById(qcChatTargetMobId)?['/effect '+qcChatTargetMobId+' ']:[];
 const choices=!value&&qcChatTargetMobId?[...qcMobSuggestions('/tp '),...aimedEffect()]:[...qcExtraCommandChoices(value),...qcClearCompletions(value)];
 return [...new Set([...(typeof qc15NetworkSuggestions==='function'?qc15NetworkSuggestions(value):[]),...choices])].filter(t=>{
  if(t.trimEnd().toLowerCase()===value.toLowerCase())return false;
  const entry=QCCommandSyntax.parse(t);
  return entry&&qcCommandAccess(entry)==='submitted';
 }).slice(0,12);
}
function qcApplyChatChoice(text){
 const input=$('chat-in');
 const tail=/^\/(?:clear|summon|tp|give|gamerule|enchant|effect|weather|time|gamemode|difficulty|locate|dimension|teleport|setblock|fill|say|me|spawnpoint|setworldspawn|kill|op|unop)$|^\/time (?:set|query|add)$|^\/tp mob(?: id| name| nearest)?$|^\/enchant (?!list$)\S+$|^\/gamerule \w+$/i;
 const summonSubject=/^\/summon (.+)$/iu.exec(text)?.[1];
 const needsSpace=/^\/effect (?:clear(?: #?m[1-9]\d*)?|#?m[1-9]\d*)$/u.test(text);
 input.value=text+(tail.test(text)||needsSpace||summonSubject&&qcSummonVariants(qcSummonLookup(summonSubject)).length?' ':'');
 input.focus({preventScroll:true});input.setSelectionRange(input.value.length,input.value.length);
 qcHistoryAt=-1;qcRefreshCommandCompletions();
}
function qcRefreshCommandCompletions(){
 const list=$('qc-command-suggestions'),choices=qcChatChoices();
 list.setAttribute('aria-label',qc13Text('Command suggestions','Подсказки команд','Підказки команд','Sugerencias de comandos'));
 list.replaceChildren(...choices.map(text=>{
  const b=document.createElement('button');b.type='button';b.dataset.command=text;b.textContent=text;
  const targetName=qcTeleportHintMobName(text)||qcEffectHintMobName(text);
  if(targetName){
   const target=document.createElement('small');target.className='qc-command-target';target.textContent=targetName;b.append(target);
  }
  b.onmousedown=e=>e.preventDefault();b.onclick=()=>qcApplyChatChoice(text);return b;
 }));
 list.hidden=!choices.length;
}
function qcCompleteChatInput(){
 const first=qcChatChoices()[0];if(!first)return false;qcApplyChatChoice(first);return true;
}

const qc15DropIds=new WeakMap();let qc15DropSeq=0;
function qc15AimedDrop(){
 const rayBlock=ray(),max=Math.min(8,rayBlock?.dist??8),eye=qcEyeOrigin(),dir=qcEyeDirection();
 let depth=Infinity,best=null;
 for(const d of drops){const r=new THREE.Vector3(d.x,d.y,d.z).sub(eye),n=r.dot(dir);
  if(n>0&&n<=max&&n<depth&&r.addScaledVector(dir,-n).lengthSq()<.09){depth=n;best=d;}
 }
 if(!best)return '';
 if(!qc15DropIds.has(best))qc15DropIds.set(best,'d'+(++qc15DropSeq));
 return qc15DropIds.get(best);
}
function qcKillTypeKey(value){
 return String(value??'').trim().toLowerCase().replace(/^(?:minecraft|qubecraft):/u,'').replace(/[\s:-]+/gu,'_');
}
function qcKillEntityChoices(){
 return [...new Set(['item','boat','minecart','item_frame','glow_item_frame','armor_stand','end_crystal','villager','zombie_villager',
  ...[...QC_SUMMON_BOATS.values()].map(n=>n+'_boat'),...[...qcSummonCarts().values()].map(n=>n+'_minecart'),
  ...[...EGG_ID.keys()].map(qcKillTypeKey),...mobs.filter(qcLiveTeleportMob).flatMap(m=>[m.kind,m.qcType].filter(Boolean).map(qcKillTypeKey))])].sort();
}
function qcKillMobMatches(m,type,egg){
 const actual=qcTeleportMobEgg(m),entry=EGGS.get(actual);
 if(typeof egg==='number'&&egg===actual)return true;
 if(type===qcKillTypeKey(m.qcType||m.kind)||type===qcKillTypeKey(entry?.[0]))return true;
 return type===qcKillTypeKey(m.kind);
}

function qcEntitySelector(token){
 const m=/^@([en])(?:\[\s*type\s*=\s*([^\[\],=!]+?)\s*\])?$/iu.exec(String(token??''));
 return m?{nearest:m[1].toLowerCase()==='n',type:m[2]===undefined?null:qcKillTypeKey(m[2])}:null;
}
function qcCommandObjects(type){
 const rows=[],caps=kind=>!type||type===kind;
 const boats=type?.endsWith('_boat')?[...QC_SUMMON_BOATS].find(([,name])=>type===name+'_boat')?.[0]:null;
 const carts=type?.endsWith('_minecart')?[...qcSummonCarts()].find(([,name])=>type===name+'_minecart'||name==='command'&&type==='command_block_minecart')?.[0]:null;
 if(caps('item_frame')||type==='glow_item_frame')for(const [key,row] of qcFrames){
  if(type!=='glow_item_frame'||row.glow)rows.push({kind:'frame',value:row,key,p:qcFrameMeshes.get(key)?.position.toArray()||qcPortalIndex(row.k).map(v=>v+.5)});
 }
 if(caps('armor_stand'))for(const s of qcArmorStands.values())rows.push({kind:'stand',value:s,p:s.p});
 if(caps('boat')||boats)for(const b of qcBoats)if(!boats||b.id===boats)rows.push({kind:'boat',value:b,p:[b.x,b.y,b.z]});
 if(caps('minecart')||carts)for(const c of qcTransportCarts.values())if(!carts||c.id===carts)rows.push({kind:'cart',value:c,p:c.pos});
 return rows;
}
function qcCommandEntityRows(type,includeLoose=false){
 const rows=qcCommandObjects(type);
 if(includeLoose){
  if(!type||type==='item')for(const d of drops)rows.push({kind:'drop',value:d,p:[d.x,d.y,d.z]});
  if(!type||type==='end_crystal')for(const c of qcCrystals)rows.push({kind:'crystal',value:c,p:c.mesh.position.toArray()});
 }
 const egg=type?qcSummonLookup(type):null;
 for(const mob of mobs)if(qcLiveTeleportMob(mob)&&(!type||qcKillMobMatches(mob,type,egg)))rows.push({kind:'mob',value:mob,p:[mob.x,mob.y,mob.z]});
 return rows;
}
function qcCommandClosestEntity(rows,origin){
 return rows.reduce((best,row)=>{
  const distance=Math.hypot(row.p[0]-origin[0],row.p[1]-origin[1],row.p[2]-origin[2]);
  return distance<(best?.distance??Infinity)?{row,distance}:best;
 },null)?.row??null;
}
function qcCommandRefreshCartSignals(){
 const detector=new Map();
 for(const c of qcTransportCarts.values())if(get(...c.p)===QC_DETECTOR_RAIL)detector.set(idx(...c.p),c.p);
 qcTransportToggleDetectors(detector);
}
function qcCommandKillObject(row){
 const {kind,value,key}=row;
 if(kind==='frame'){
  if(!qcFrames.delete(key))return false;qcFrameRemoveMesh(key);return true;
 }
 if(kind==='stand')return qcStandRemove(value);
 if(kind==='boat'){
  // /kill removes the entity outright, just like the original boat command.
  qcLeadRelease(value,false);qcRemoveBoat(value,true);return true;
 }
 if(kind==='cart'){qcTransportDropCart(value,false);qcCommandRefreshCartSignals();return true;}
 if(kind==='drop'){
  const i=drops.indexOf(value);if(i<0)return false;drops.splice(i,1);disposeMesh(value.m,true);return true;
 }
 if(kind==='crystal'){qcBreakCrystal(value,false,false);return true;}
 if(kind==='mob'){value.hp=0;value.dead=.45;return true;}
 return false;
}
function qcCommandMoveRider(who,point){
 if(who==='local'){qcSetTravelPoint(point);bodyHeight=STAND_HEIGHT;return}
 const a=typeof who==='string'?qc15Room?.accounts.get(who):who;
 if(a?.netId&&a.p){a.p=[...point,...a.p.slice(3,5)];a.fallTop=null;qc15Send({type:'move',to:a.netId,data:a.p});return}
 if(a?.mesh){
  [a.x,a.y,a.z]=point;a.vx=a.vy=a.vz=0;a.fallPeak=null;a.mesh.position.fromArray(point);
 }
}
function qcCommandMoveEntity(row,target,playerYaw){
 const {kind,value:v}=row,[x,y,z]=target;
 if(!qcCommandInWorld(target)||!inside(Math.floor(x),Math.floor(y),Math.floor(z)))return false;
 if(kind==='stand'){
  if(isLava(get(Math.floor(x),Math.floor(y),Math.floor(z)))||!qcMobPushSpace(x,y,z,.39,1.76)||
     [...qcArmorStands.values()].some(s=>s!==v&&Math.abs(s.p[1]-y)<1.65&&Math.hypot(s.p[0]-x,s.p[2]-z)<.82))return false;
  v.p=target.slice();v.vy=0;v.lightAt=0;v.mesh.position.fromArray(v.p);
  if(Number.isFinite(playerYaw)){v.yaw=playerYaw;v.mesh.rotation.y=v.yaw}
  return true;
 }
 if(kind==='boat'){
  const yaw=Number.isFinite(playerYaw)?playerYaw:v.yaw,hull=qcBoatRect(x,z,yaw);
  const safe=by=>qcBoatClear(x,by,z,yaw,false,v.seats)&&!qcBoats.some(b=>b!==v&&Math.abs(b.y-by)<.6&&qcBoatRectsIntersect(hull,qcBoatRect(b.x,b.z,b.yaw)));
  // A grounded hull needs a little clearance above the block surface.
  const by=Number.isFinite(playerYaw)&&safe(y)?y:safe(y+.025)?y+.025:null;
  if(by===null)return false;
  Object.assign(v,{x,y:by,z,yaw,vx:0,vy:0,vz:0,floor:null,netControl:null});
  v.mesh.position.set(x,by,z);v.mesh.rotation.y=yaw;qcShadeBoat(v);
  for(const who of v.seats)if(who){const p=qcBoatPose(v,who);if(p)qcCommandMoveRider(who,[p.x,p.y,p.z]);}
  return true;
 }
 if(kind==='cart'){
  const p=target.map(Math.floor),pos=[p[0]+.5,p[1]+.05,p[2]+.5],seat=[pos[0],pos[1]+.27,pos[2]];
  if(!QC_RAIL_TYPES.has(get(...p))||[...qcTransportCarts.values()].some(c=>c!==v&&qcTransportDist(c.p,p)<.1)||
     v.rider&&collides(...seat,STAND_HEIGHT))return false;
  if(v.mob){
   const m=v.mob,d=QC_TYPES[m.qcType],scale=qcMobAgeScale(m);
   if(!qcMobPushSpace(pos[0],pos[1]+.23,pos[2],(d?.r??.43)*scale,(d?.h??1.1)*scale))return false;
  }
  let route=null,yaw=v.yaw;
  if(Number.isFinite(playerYaw)){
   const fx=-Math.sin(playerYaw),fz=-Math.cos(playerYaw);
   // Cart +Z points down the track; pick the available rail closest to the player's forward direction.
   const along=q=>(q[0]-p[0])*fx+(q[2]-p[2])*fz;
   route=qcRailLinks(p).sort((a,b)=>along(b)-along(a))[0]||null;
   yaw=route?Math.atan2(route[0]-p[0],route[2]-p[2]):(fz>=0?0:Math.PI);
  }
  Object.assign(v,{p,pos,yaw,qcRouteHint:route,from:null,to:null,speed:0,progress:0,lightAt:0,tick:0});
  v.mesh.rotation.y=yaw;
  if(v.id===QC_COMMAND_CART)v.cbRail=null;
  v.mesh.position.fromArray(pos);qcTransportCartLight(v);
  if(v.mob)qcCommandMoveRider(v.mob,[pos[0],pos[1]+.23,pos[2]]);
  if(v.rider)qcCommandMoveRider(v.rider,seat);
  qcCommandRefreshCartSignals();return true;
 }
 if(kind==='mob'){
  const id=qcTeleportMobEgg(v);
  if(!id||!qcSummonMobSpace(id,x,y,z))return false;
  // An independent mob teleport is distinct from moving its vessel, which preserves its seat.
  const boat=qcBoatForRider(v);if(boat)qcBoatDetach(boat,v);
  const cart=qcTransportMobSeat(v);if(cart)qcCartMobDetach(cart);
  qcCommandMoveRider(v,target);
  if(Number.isFinite(playerYaw)){v.yaw=playerYaw+Math.PI;v.mesh.rotation.y=v.yaw}
  v.qcGateExit=true;v.qcGateTicks=0;v.qcPortalSaved=true;qcFluidContacts.delete(v);return true;
 }
 return false;
}
function qcCommandEntityTeleport(entry,issuer=null){
 const {head,tokens}=entry;
 if(head!=='tp')return false;
 const id=/^#?(m[1-9]\d*)$/iu.exec(tokens[0]||'')?.[1]?.toLowerCase();
 // Keep the existing id-to-self command's specially searched mob landing.
 const direct=id&&(tokens.length===4||tokens.length===2&&!['@s','player'].includes(tokens[1].toLowerCase()));
 if(!direct&&!/^@[en](?:\[|$)/iu.test(tokens[0]||''))return false;
 const say=(...words)=>qcCommandSay(...words);
 if(qcHardcore||(issuer?qc15AccountMode(issuer):gameMode)==='spectator'||!worldLoaded||(issuer?.hp??P.hp)<=0){
  say('Command unavailable in this mode.','Команда недоступна в этом режиме.');return true;
 }
 const selector=direct?{type:null,nearest:false}:qcEntitySelector(tokens[0]);
 if(!selector){addChat('/tp <@n[type=entity] | @e[type=entity]> <player | x y z>');return true}
 const {type,nearest}=selector;
 if(['item_frame','glow_item_frame'].includes(type)){say('Item frames cannot be teleported.','Рамки нельзя телепортировать.');return true}
 const origin=qcCBOrigin||issuer?.p||[P.x,P.y,P.z],named=tokens.length===2?qcPlayerTargetRows(tokens[1],issuer):null;
 const point=tokens.length===4?qcCommandPosition(tokens.slice(1),false,origin):named?.length===1?named[0].p?.slice(0,3):null;
 if(!point){say('Choose one player or enter three valid coordinates.','Укажи одного игрока или три допустимые координаты.');return true}
 let rows=qcCommandEntityRows(type).filter(row=>row.kind!=='frame');
 if(direct)rows=rows.filter(row=>row.kind==='mob'&&qcMobIds.get(row.value)===id);
 if(nearest){const first=qcCommandClosestEntity(rows,origin);rows=first?[first]:[]}
 if(!rows.length){say('No matching entity in this dimension.','В этом измерении нет подходящей сущности.');return true}
 let moved=0;const occupied=[];
 for(const row of rows){
  let ok=false;
  const place=p=>{
   if(occupied.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])<.85)||!qcCommandMoveEntity(row,p,named?.[0].p?.[3]))return false;
   occupied.push(p);return true;
  };
  if(moved===0||rows.length===1)ok=place(point);
  if(!ok&&(named||moved>0)){
   const [x,y,z]=point;
   for(let radius=1;radius<=4&&!ok;radius++)for(const dy of [0,1,-1,2,-2])for(let dx=-radius;dx<=radius&&!ok;dx++)for(let dz=-radius;dz<=radius&&!ok;dz++){
    if(Math.abs(dx)+Math.abs(dz)!==radius)continue;
    ok=place([x+dx,y+dy,z+dz]);
   }
  }
  if(ok)moved++;
 }
 if(moved){dirty=true;save();qcCBReport(true);say('Entities teleported: '+moved+' / '+rows.length,'Телепортировано сущностей: '+moved+' / '+rows.length,'Телепортовано сутностей: '+moved+' / '+rows.length,'Entidades teletransportadas: '+moved+' / '+rows.length);}
 else say('No safe space at the destination. Minecarts need a free rail.','В точке назначения нет безопасного места. Вагонеткам нужен свободный рельс.');
 return true;
}

function qcKillWorldEntities(type){
 let killed=0;
 const clear=(entities,dispose=entity=>{
  const mesh=entity.mesh||entity.m;if(mesh)disposeMesh(mesh,mesh.geometry===pGeo);
 })=>{for(const entity of entities.splice(0)){dispose(entity);killed++}};
 if(!type||type==='item')clear(drops,d=>disposeMesh(d.m,true));
 for(const row of qcCommandObjects(type))if(qcCommandKillObject(row))killed++;
 if(!type||type==='end_crystal')for(const crystal of qcCrystals.slice()){qcBreakCrystal(crystal,false,false);killed++}
 if(!type){
  qcClearCrystalBeam();
  clear(shots,q=>disposeMesh(q.m,q.kind!=='arrow'));
  clear(qcMobShots,qcDisposeMobShot);
  for(const list of [qcPearls,qcDragonShots])clear(list,q=>disposeMesh(q.mesh,true));
  clear(qcXpOrbs,q=>scene.remove(q.mesh));
  for(const list of [qcTridentShots,qcStuckBolts,qcDragonClouds,falling,fuses])clear(list);
  if(qcBobber){qcClearFishing();killed++}
  killed+=qc15KillNetworkFishing();
 }
 const egg=type?qcSummonLookup(type):null;
 for(const mob of mobs)if(qcLiveTeleportMob(mob)&&(!type||qcKillMobMatches(mob,type,egg))){
  mob.hp=0;mob.dead=.45;killed++;
 }
 return killed;
}
function qcKillCurrentPlayer(){
 if(P.hp<=0)return 0;
 damagePlayer(P.hp,true,null,'command');
 return P.hp<=0?1:0;
}
function qc15KillCommand(args,issuer=null){
 const usage=()=>addChat(qc13Text('Usage: ','Использование: ','Використання: ','Uso: ')+'/kill [player selector | nickname | @e[type=<type>] | @n[type=<type>] | entity ID]');
 const target=(args.join(' ')||'@s').trim().toLowerCase(),selector=qcEntitySelector(target);
 const exactName=qc15Roster.some(p=>p.ready&&p.nick.toLowerCase()===target)||String(qcProfileName()).toLowerCase()===target;
 if(!selector&&(args.length>1&&!exactName&&!qcPlayerTargetRef(target)?.selector||target.startsWith('@')&&!qcPlayerTargetRef(target)))return usage();
 let n=0;
 if(selector?.nearest){
  const account=issuer?qc15Room?.accounts.get(issuer):null,origin=qcCBOrigin||account?.p||[P.x,P.y,P.z];
  const row=qcCommandClosestEntity(qcCommandEntityRows(selector.type,true),origin);
  if(row&&qcCommandKillObject(row))n=1;
 }else if(selector)n=qcKillWorldEntities(selector.type);
 else{
  const players=qc15KillNetworkPlayers(target,issuer);
  if(players!==null)n=players;
  else if(qcPlayerTargetRows(target)?.length)n=qcKillCurrentPlayer();
  else{
   const mob=mobs.find(m=>qcLiveTeleportMob(m)&&qcMobIds.get(m)===target);
   if(mob){mob.hp=0;mob.dead=.45;n=1}
   else{const index=drops.findIndex(d=>qc15DropIds.get(d)===target);if(index>=0){disposeMesh(drops[index].m,true);drops.splice(index,1);n=1}}
  }
 }
 if(n){dirty=true;save()}qcCBReport(n>0);
 addChat(qc13Text('Entities removed: ','Удалено сущностей: ','Видалено сутностей: ','Entidades eliminadas: ')+n);
}
function qcWeatherCommand(args){
 const [mode,count]=args,n=count===undefined?null:/^\d+$/u.test(count)?Number(count):NaN;
 if(args.length>2||!['clear','rain','thunder'].includes(mode)||n!==null&&(!Number.isSafeInteger(n)||n<=0)){
  addChat(qc13Text('Usage: ','Использование: ','Використання: ','Uso: ')+'/weather clear|rain|thunder [ticks]');return;
 }
 isRaining=mode!=='clear';isThunder=mode==='thunder';weatherTimer=n===null?40:n/QC_WEATHER_TICKS_PER_SECOND;
 updateRainSound();dirty=true;save();
 qcCBReport(true);const name=({clear:['clear','ясно','ясно','despejado'],rain:['rain','дождь','дощ','lluvia'],thunder:['thunder','гроза','гроза','tormenta']})[mode];
 addChat(qc13Text('Weather: ','Погода: ','Погода: ','Tiempo: ')+qc13Text(...name)+(n===null?'':qc13Text(' for ',' на ',' на ',' durante ')+n+qc13Text(' ticks',' тиков',' тіків',' ticks')));
}
function runCmd(raw){
 const txt=String(raw).trim();if(!txt)return;
 if(!txt.startsWith('/')){if(!(typeof qc15NetworkCommand==='function'&&qc15NetworkCommand(txt)))addChat('<'+qcProfileName()+'> '+txt);return}
 const entry=qcParseGameCommand(txt);if(!entry)return;
 const command=entry.head===entry.source?entry.raw:'/'+entry.head+(entry.body?' '+entry.body:'');
 qcCommandAuditEntry(entry,'submitted');
 if(qc15Guest()&&typeof qc15OperatorCommand==='function'&&qc15OperatorCommand(command))return;
 if(typeof qc15NetworkCommand==='function'&&qc15NetworkCommand(command))return;
 return qcDispatchGameCommand(entry);
}
function qcDispatchGameCommand(entry,playerScope=false){
 if(!playerScope&&(qcCommandEntityTeleport(entry)||qcDispatchPlayerCommand(entry)))return;
 const txt=entry.raw;
 if(qcModernCommand(entry))return;
 const p=[entry.head,...entry.tokens.map(v=>v.toLowerCase())];
 if(p[0]==='difficulty'){qc15DifficultyCommand(p.slice(1));return}
 if(p[0]==='enchant'){qcEnchantCommand(txt.slice('/enchant'.length));return}
 if(p[0]==='effect'){const args=p.slice(1);if(args[0]==='give')args.shift();if(args[0]==='@s')args.shift();else if(args[0]==='clear'&&args[1]==='@s')args.splice(1,1);qcEffectCommand(args);return}
 if(p[0]==='time'){qcTimeCommandNext(p.slice(1));return}
 if(p[0]==='weather'){qcWeatherCommand(p.slice(1));return}
 if(p[0]==='clear'){qcClearCommand(txt.slice(6));return}
 if(p[0]==='tp'){const args=p.slice(1);if(args[0]==='@s')args.shift();qcTeleportCommand(args,entry.body);return}
 if(p[0]==='summon'){qcSummonCommand(p.slice(1));return}
 if(p[0]==='kill'){qc15KillCommand(entry.tokens);return}
 if(p[0]==='dimension'&&gameMode==='creative'&&QC_DIMENSIONS.includes(p[1])){qcTravel(p[1]);return}

 if(p[0]==='gamemode'){
  const m=QCCommandSyntax.modes[p[1]];
  if(m){qcCBReport(qcSetMode13(m,true))}
  else addChat(qc13Text('Usage: ','Использование: ','Використання: ','Uso: ')+'/gamemode survival|creative|adventure|spectator');
 }else if(p[0]==='gamerule'){
  const key=({keepinventory:'keepInventory',randomtickspeed:'randomTickSpeed',dofiretick:'doFireTick',dodaylightcycle:'doDaylightCycle',doweathercycle:'doWeatherCycle',mobgriefing:'mobGriefing',tntgriefing:'tntGriefing',pvp:'pvp',commandblockoutput:'commandBlockOutput'})[p[1]];
  if(!key&&p.length===1){addChat(Object.entries(gamerules).map(([k,v])=>k+'='+v).join(', '));return}
  if(!key){addChat(qc13Text('Usage: ','Использование: ','Використання: ','Uso: ')+'/gamerule keepInventory true|false | randomTickSpeed 0-5 | doFireTick true|false | doDaylightCycle true|false | doWeatherCycle true|false | mobGriefing true|false | tntGriefing true|false');return}
  const val=p[2];
  if(val===undefined){addChat(key+' = '+gamerules[key]);return}
  if(key==='randomTickSpeed'){if(!Number.isFinite(Number(val))||Number(val)<0||Number(val)>5){addChat(qc13Text('Value must be 0-5','Значение должно быть от 0 до 5','Значення має бути від 0 до 5','El valor debe estar entre 0 y 5'));return}gamerules[key]=Number(val)}
  else if(qcHardcore&&key==='keepInventory'&&val==='true'){addChat(qc13Text('Keep inventory is unavailable in Hardcore.','Сохранение инвентаря недоступно в хардкоре.','Збереження інвентарю недоступне в хардкорі.','Conservar el inventario no está disponible en modo extremo.'));return}
  else if(val==='true'||val==='false'){gamerules[key]=val==='true';qcCBReport(true)}
  else {addChat(qc13Text('Value must be true or false','Значение должно быть true или false','Значення має бути true або false','El valor debe ser true o false'));return}
  dirty=true;save();addChat(`${key} = ${gamerules[key]}`);
 }else if(p[0]==='seed'){
  addChat(qcDebugText('Seed')+': '+seed);
 }else if(p[0]==='help'){
  addChat(qc13Text('Commands: ','Команды: ','Команди: ','Comandos: ')+'/enchant <enchantment> [level], /effect [mob-id] <effect> [level [seconds [hideParticles]]], /effect clear [mob-id] [effect], /tp [dimension] [x y z], /tp <mob-id> @s | /tp mob name <name> | /tp mob nearest <type>, /summon <entity> [x y z] [variant=name], /time set morning|day|noon|evening|night|midnight|0-23999, /weather clear|rain|thunder [ticks], /gamemode s|c|sp, /difficulty [peaceful|easy|normal|hard], /gamerule, /give <id> [n], /clear [item] [count|all], /kill [@s|@e[type=item]|mob-id], /seed');
 }else if(p[0]==='give'){
  if(qcHardcore||gameMode==='spectator'){addChat(qc13Text('Command unavailable in this mode.','Команда недоступна в этом режиме.','Команда недоступна в цьому режимі.','Comando no disponible en este modo.'));return}
  const gid=+p[1],gn=Math.max(1,+p[2]||1);
  if(validItem(gid)&&Number.isFinite(gn)&&(!qcCreativeOnly(gid)||gameMode==='creative')){const n=giveToHotbar(gid,gn,undefined,false);addChat(n?qc13Text('Gave ','Выдано ','Видано ','Entregado ')+n+'x #'+gid:qc13Text('Inventory full','Инвентарь заполнен','Інвентар заповнено','Inventario lleno'))}
  else addChat(qc13Text('Usage: ','Использование: ','Використання: ','Uso: ')+'/give <id> [count]');
 }else addChat(qc13Text('Unknown command. Try /help.','Неизвестная команда. Попробуй /help.'));
}
function qc15ExecuteOperatorCommand(entry,account){
 if(!entry||!account||!qc15Room?.host||worldConfig.allowCheats===false||
    ['op','unop'].includes(entry.head)||!QCCommandSyntax.known.has(entry.head))return [];
 const output=[];qc15OperatorReplies=output;
 try{
  if(qcCommandEntityTeleport(entry,account)||qcDispatchPlayerCommand(entry,account))return output;
  if(entry.head==='kill'){qc15KillCommand(entry.tokens,account.netId);return output}
  if(entry.head==='dimension'){
   if((account.mode||qc15Room.guestMode)!=='creative'){
    qcCommandSay('Use creative mode to change dimension.','Для смены измерения нужен творческий режим.');return output;
   }
   const dim=entry.tokens[0]?.toLowerCase();
   if(entry.tokens.length===1&&QC_DIMENSIONS.includes(dim))void qcTravel(dim);
   else addChat(qc13Text('Usage: ','Использование: ','Використання: ','Uso: ')+'/dimension <dimension>');
   return output;
  }
  qc15WithPlayer(account,()=>{
   if(entry.head==='gamemode'){
    const mode=QCCommandSyntax.modes[entry.tokens[0]?.toLowerCase()];
    if(entry.tokens.length===1&&mode&&qcSetMode13(mode,true))account.mode=mode;
    else addChat(qc13Text('Usage: ','Использование: ','Використання: ','Uso: ')+'/gamemode survival|creative|adventure|spectator');
    return;
   }
   qcDispatchGameCommand(entry);
  });
  dirty=true;
  return output;
 }finally{
  qc15OperatorReplies=null;
  renderBar();updateStatsUI();
 }
}
let qcChatHadLock=false,qcChatInputEpoch=0;
const qcChatOpen=()=>!$('chat-box').classList.contains('hide');
const qcLiveInput=()=>!qcWorldLoading&&((playing&&!qcChatOpen())||(typeof qc15Remote==='function'&&qc15Remote()));
const qcCommandHistory=[];
let qcHistoryAt=-1,qcChatDraft='';
function qcSubmitChat(){
 const input=$('chat-in'),value=input.value,command=value.trim();
 if(command.startsWith('/')&&command.length>1&&qcCommandHistory.at(-1)!==command){
  qcCommandHistory.push(command);if(qcCommandHistory.length>48)qcCommandHistory.shift();
 }
 runCmd(value);input.value='';qcHistoryAt=-1;qcChatDraft='';toggleChat(false);
}
function qcBrowseCommands(up){
 const input=$('chat-in');if(!qcCommandHistory.length)return;
 if(qcHistoryAt<0){
  if(!up)return;
  qcChatDraft=input.value;qcHistoryAt=qcCommandHistory.length;
 }
 qcHistoryAt=Math.max(0,Math.min(qcCommandHistory.length,qcHistoryAt+(up?-1:1)));
 if(qcHistoryAt===qcCommandHistory.length){input.value=qcChatDraft;qcHistoryAt=-1}
 else input.value=qcCommandHistory[qcHistoryAt];
 input.setSelectionRange(input.value.length,input.value.length);qcRefreshCommandCompletions();
}
function toggleChat(open,relock=true){
 const box=$('chat-box'),input=$('chat-in');
 if(open&&(!playing||qcChatOpen())||!open&&!qcChatOpen())return;
 qcChatTargetMobId=open?qcIdForMob(qcAimedTeleportMob(ray())):'';
 const restoreLock=qcChatHadLock;qcChatHadLock=false;qcChatInputEpoch++;
 resetControls();qcCancelDebugCombo();qcCancelChatDrop();box.classList.toggle('hide',!open);$('chat-log').classList.toggle('hide',open);
 if(open){
  qcChatHadLock=cfg.captureMouse;
  qc14ReleaseMouse();
  qcHistoryAt=-1;qcChatDraft='';qcChatAuditView=false;qcShowChatLog();if(!touch)input.focus({preventScroll:true});qcRefreshCommandCompletions();
 }else{
  input.blur();
  if(playing&&relock){
   canvas.focus({preventScroll:true});
   if(restoreLock)lock();
  }
 }
}
$('btn-chat').onclick=()=>toggleChat($('chat-box').classList.contains('hide'));
$('chat-close').onclick=()=>toggleChat(false);
$('chat-send').onclick=qcSubmitChat;
$('qc-chat-copy').onclick=qcCopyChatLog;
$('qc-chat-audit').onclick=()=>{qcChatAuditView=!qcChatAuditView;qcShowChatLog()};
$('chat-in').oninput=()=>{qcHistoryAt=-1;qcRefreshCommandCompletions()};
$('chat-in').onkeydown=e=>{
 if(e.isComposing||e.keyCode===229){e.stopPropagation();return;}
 if(e.code==='Tab'&&!e.shiftKey&&qcCompleteChatInput()){e.preventDefault();e.stopPropagation();return}
 if(e.code==='Enter'){e.preventDefault();qcSubmitChat()}
 if(e.code==='ArrowUp'||e.code==='ArrowDown'){e.preventDefault();qcBrowseCommands(e.code==='ArrowUp')}
 if(e.code==='Escape'){e.preventDefault();toggleChat(false)}
 e.stopPropagation();
};

/* F3 Debug Overlay */
const qc13Modes=['creative','survival','adventure','spectator'];
const qc13ModeNames=()=>[qc13Text('Creative','Творческий','Творчий','Creativo'),qc13Text('Survival','Выживание','Виживання','Supervivencia'),qc13Text('Adventure','Приключение','Пригода','Aventura'),qc13Text('Spectator','Наблюдатель','Спостерігач','Espectador')];
// Re-materialize near the spectator's actual position, not the surface spawn.
function qcSpectatorExitPoint(x,y,z){
 const clear=(px,py,pz,landing)=>{
  if(![px,py,pz].every(Number.isFinite)||collides(px,py,pz,STAND_HEIGHT))return false;
  for(let ix=Math.floor(px-.3);ix<=Math.floor(px+.3);ix++)
   for(let iz=Math.floor(pz-.3);iz<=Math.floor(pz+.3);iz++)
    for(let iy=Math.floor(py-.02);iy<=Math.floor(py+STAND_HEIGHT-.001);iy++){
     const id=get(ix,iy,iz);
     if(id===61||id===QC_POWDER_SNOW||isLava(id)||qcIsFire(id)||id===QC_MAGMA_BLOCK||landing&&(isWater(id)||QC_PORTAL_BLOCKS.has(id)))return false;
    }
  return true;
 };
 if(clear(x,y,z,false))return[x,y,z];
 if(![x,y,z].every(Number.isFinite))return null;
 const ox=Math.floor(x),oy=Math.floor(y),oz=Math.floor(z),radius=8,limit=radius*radius;
 const below=y<0||!hasSky(ox,oy,oz);
 let near=null,nearDist=Infinity,covered=null,coveredDist=Infinity;
 for(let ix=Math.max(0,ox-radius);ix<=Math.min(N-1,ox+radius);ix++)
  for(let iz=Math.max(0,oz-radius);iz<=Math.min(N-1,oz+radius);iz++){
   const px=ix+.5,pz=iz+.5,horiz=(px-x)**2+(pz-z)**2;
   if(horiz>limit)continue;
   for(let iy=Math.max(MIN_Y,oy-radius-1);iy<=Math.min(H-1,oy+radius);iy++){
    const base=get(ix,iy,iz);
    if(soft(base)||OPEN_GATE.has(base)||base===61||base===QC_MAGMA_BLOCK)continue;
    for(const b of boxes(ix,iy,iz,base)){
     if(b[0]>8||b[2]>8||b[3]<8||b[5]<8)continue;
     const py=iy+b[4]/16,dist=horiz+(py-y)**2;
     if(dist>limit||dist>=Math.max(nearDist,below?coveredDist:nearDist)||!clear(px,py,pz,true))continue;
     if(dist<nearDist){near=[px,py,pz];nearDist=dist}
     if(below&&dist<coveredDist&&(py<0||!hasSky(ix,Math.floor(py),iz))){covered=[px,py,pz];coveredDist=dist}
    }
   }
  }
 return covered||near;
}
function qcSetMode13(m,announce=false){
 if(!qc13Modes.includes(m))return false;
 if(qcHardcore){if(announce)addChat(qc13Text('Hardcore is survival only.','Хардкор доступен только в выживании.','Хардкор доступний лише у виживанні.','El modo extremo es solo de supervivencia.'));return false}
 const leavingSpectator=gameMode==='spectator'&&m!=='spectator';
 qcAdventure=m==='adventure';gameMode=qcAdventure?'survival':m;P.fallPeak=null;P.fly=m==='spectator';P.vy=0;qcClearPlayerImpact();
 const near=leavingSpectator?qcSpectatorExitPoint(P.x,P.y,P.z):null;
 if(leavingSpectator){P.vx=P.vz=0;P.ground=false;bodyHeight=STAND_HEIGHT}
 if(near){[P.x,P.y,P.z]=near}
 else if(leavingSpectator||m!=='spectator'&&collides(P.x,P.y,P.z)){[P.x,P.y,P.z]=P.spawn||findDrySpawn();if(collides(P.x,P.y,P.z,leavingSpectator?STAND_HEIGHT:playerHeight()))[P.x,P.y,P.z]=findDrySpawn()}
 resetControls();updateStatsUI();renderBar();dirty=true;save();
 if(announce)addChat(qc13ModeNames()[qc13Modes.indexOf(m)]);
 return true;
}
let qcChunkBorders=false,qcChunkLine=null,qcChunkKey='',qcF3Down=false,qcF3Used=false,qcQuickMode=null;
const qcSwitcher=document.createElement('div');
qcSwitcher.id='qc-gm-switcher';qcSwitcher.className='hide';qcSwitcher.setAttribute('role','status');qcSwitcher.style.cssText='position:absolute;pointer-events:none;z-index:80;top:50%;left:50%;transform:translate(-50%,-50%);padding:14px 18px;border:2px solid #86ad83;border-radius:10px;background:#20242bea;color:white;text-align:center;white-space:nowrap';document.body.append(qcSwitcher);
function qcQuickModeDenied(){
 if(worldConfig.allowCheats===false){
  addChat(qc13Text('No permission: cheats are disabled in this world.','Нет прав: в этом мире отключены читы.','Немає прав: у цьому світі вимкнено чити.','Sin permiso: los trucos de este mundo están desactivados.'));
  return true;
 }
 if(qc15Guest()&&!qc15CanOperate()){
  addChat(qc13Text('No permission: only the host can change game mode.','Нет прав: менять режим игры может только хост.','Немає прав: лише хост може змінювати режим гри.','Sin permiso: solo el anfitrión puede cambiar el modo.'));
  return true;
 }
 return false;
}
function qcModeSwitchDraw(){
 const names=qc13ModeNames();
 qcSwitcher.replaceChildren();
 const row=document.createElement('div');row.style.marginBottom='8px';
 for(const m of qc13Modes){const el=document.createElement('strong');el.style.cssText='display:inline-block;padding:4px 8px;color:'+(m===qcQuickMode?'#ffdc72':'#fff');el.textContent=names[qc13Modes.indexOf(m)];row.append(el)}
 const help=document.createElement('small');help.textContent=qc13Text('F4 to cycle · Release F3 to confirm','F4 — выбор · отпустите F3 для подтверждения','F4 — вибір · відпустіть F3 для підтвердження','F4 para elegir · Suelta F3 para confirmar');
 qcSwitcher.append(row,help);qcSwitcher.classList.remove('hide');
}
function qcUpdateChunkBorders(on){
 if(qcChunkLine)qcChunkLine.visible=qcChunkBorders&&on;
 if(!qcChunkBorders||!on)return;
 const x=Math.floor(P.x/C)*C,z=Math.floor(P.z/C)*C,key=[x,z,H,MIN_Y,C].join(':');
 if(key===qcChunkKey&&qcChunkLine)return;
 qcChunkKey=key;
 if(qcChunkLine){scene.remove(qcChunkLine);qcChunkLine.geometry.dispose();qcChunkLine.material.dispose()}
 const v=[],line=(a,b,c,d,e,f)=>v.push(x+a,b,z+c,x+d,e,z+f);
 for(const y of Array.from({length:Math.ceil((H-MIN_Y)/4)+1},(_,i)=>Math.min(MIN_Y+i*4,H))){
  line(0,y,0,C,y,0);line(C,y,0,C,y,C);line(C,y,C,0,y,C);line(0,y,C,0,y,0);
 }
 for(const offset of new Set([0,...Array.from({length:Math.ceil(C/4)},(_,i)=>4*i),C])){
  for(const side of [0,C]){line(offset,MIN_Y,side,offset,H,side);line(side,MIN_Y,offset,side,H,offset)}
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
 qcChunkLine=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xffd045,transparent:true,opacity:.64,depthWrite:false}));scene.add(qcChunkLine);
}
function qcCancelDebugCombo(){qcF3Down=false;qcF3Used=false;qcQuickMode=null;qcSwitcher.classList.add('hide')}
addEventListener('blur',qcCancelDebugCombo);

let showF3=false,fps=60;
$('btn-f3').onclick=()=>{showF3=!showF3;$('f3').classList.toggle('hide',!showF3)};

/* Menu & Settings */
const locked=()=>document.pointerLockElement===canvas;
let qc14MouseState='idle',qc14MouseRequest=0,qc14MouseHere=false,qc14MousePoint=null;
const qc14EmbeddedPointer=window.self!==window.top||!!(tg?.initData||tg?.platform&&tg.platform!=='unknown');
const qc14CanCapture=()=>qcDesktopPointer&&cfg.captureMouse&&qcLiveInput()&&!document.hidden&&document.hasFocus();
const qc14MouseHelp=document.createElement('div');
qc14MouseHelp.setAttribute('role','status');
qc14MouseHelp.style.cssText='position:fixed;left:50%;top:14%;transform:translateX(-50%);pointer-events:none;z-index:28;background:#192231de;color:#fff;padding:7px 11px;border-radius:8px;font:600 12px system-ui;text-align:center;max-width:64vw';
qc14MouseHelp.className='hide';$('hud').append(qc14MouseHelp);
let qc14MouseHelpTime=0,qc14LegacyPointerSeq=0,qc14MouseSuspended=false,qc14ExitPending=false,qc14RelockUntil=0;
const qc14NativeMouseActive=()=>qc14MouseState==='native'&&locked()&&qc14CanCapture()&&!qc14MouseSuspended;
function qc14SuspendMouse(){
 if(!qcDesktopPointer||qc14MouseSuspended)return;
 qc14MouseSuspended=true;resetControls();qc14ReleaseMouse();
}
function qc14ResumeMouse(){
 if(document.hidden||!document.hasFocus()||!qc14MouseSuspended)return;
 qc14MouseSuspended=false;
 if(qc14MouseState==='idle'&&locked())qc14ExitPointer();
 qcUpdateMouseButton();qc14ShowCaptureHint();
}
function qc14ShowCaptureHint(){
 if(qc14CanCapture()&&qc14MouseState==='idle'&&!qc14NativeMouseActive()){
  qc14MouseHelp.textContent=qc13Text('Click the game to capture the mouse','Кликни по игре, чтобы снова захватить мышь','Клацни по грі, щоб знову захопити мишу','Haz clic en el juego para volver a capturar el ratón');
  qc14MouseHelp.classList.remove('hide');qc14MouseHelpTime=4;
 }
}
function qc14MouseFallback(request){
 if(request!==qc14MouseRequest||locked()||!qc14CanCapture())return;
 if(qc14MouseState!=='fallback'){
  const key=cfg.hotkeys.mouse.replace(/^Key/,'');
  qc14MouseHelp.textContent=qc13Text(
   'Mouse look without locking · '+key+' releases',
   'Обзор мышью без захвата · '+key+' отключает',
   'Огляд мишею без захоплення · '+key+' вимикає',
   'Vista con ratón sin bloqueo · '+key+' desactiva');
  qc14MouseHelp.classList.remove('hide');qc14MouseHelpTime=4;
 }
 qc14MouseState='fallback';qcUpdateMouseButton();
}
function qc14ResetMouseLook(){
 qc14MouseHere=false;qc14MousePoint=null;canvas.style.cursor='';
 qc14MouseHelp.classList.add('hide');qc14MouseHelpTime=0;
}
function qc14ExitPointer(){
 if(!locked()||qc14ExitPending)return;
 qc14ExitPending=true;
 try{document.exitPointerLock()}catch{qc14ExitPending=false}
}
function qc14ReleaseMouse(){
 qc14MouseRequest++;qc14LegacyPointerSeq=0;qc14RelockUntil=0;
 // Mark deliberate release before the async pointerlockchange event, even if
 // the player reopens play immediately. Keep confirmed fallback for this host.
 if(qc14MouseState!=='fallback')qc14MouseState='idle';
 qc14ResetMouseLook();qcUpdateMouseButton();
 qc14ExitPointer();
}
function qc14MouseFailed(seq,error,reported=true){
 if(seq!==qc14MouseRequest||qc14MouseState!=='asking'||locked())return;
 // Transient native failures (activation, Escape cooldown, lost focus) should
 // never trap ordinary desktop browsers in synthetic mouse look.
 const blocked=error?.name==='SecurityError'||error?.name==='NotSupportedError';
 if(qc14CanCapture()&&(blocked||reported&&qc14EmbeddedPointer&&document.hasFocus())){
  qc14MouseFallback(seq);return;
 }
 qc14MouseState='idle';qcUpdateMouseButton();qc14ShowCaptureHint();
}
const lock=(gesture=false)=>{
 if(qc14MouseSuspended)qc14ResumeMouse();
 if(!qc14CanCapture()||qc14NativeMouseActive()||qc14MouseState==='asking'||qc14MouseState==='fallback')return;
 const activation=navigator.userActivation;
 if(activation?!activation.isActive:!gesture&&!document.hasFocus()){qc14ShowCaptureHint();return}
 // The UI may close again before the browser acknowledges exitPointerLock().
 // Remember this gesture until the release event, rather than requiring a second click.
 if(qc14ExitPending||locked()){
  qc14RelockUntil=performance.now()+1500;
  qc14ExitPointer();return;
 }
 canvas.focus({preventScroll:true});
 const seq=++qc14MouseRequest;qc14LegacyPointerSeq=0;
  qc14MouseState='asking';qcUpdateMouseButton();
  if(typeof canvas.requestPointerLock!=='function'){qc14MouseFallback(seq);return}
 try{
  const r=canvas.requestPointerLock();
  if(r?.catch)r.catch(error=>qc14MouseFailed(seq,error));else qc14LegacyPointerSeq=seq;
  // Older implementations return void. If there is no outcome, let the
  // next genuine gesture retry instead of silently replacing native capture.
  setTimeout(()=>qc14MouseFailed(seq,null,false),1000);
 }catch(error){qc14MouseFailed(seq,error)}
};
function qc14TickPointer(dt){
 if(qc14MouseHelpTime&&(qc14MouseHelpTime=Math.max(0,qc14MouseHelpTime-dt))===0)qc14MouseHelp.classList.add('hide');
 const on=qc14MouseState==='fallback'&&cfg.captureMouse&&qcLiveInput()&&document.hasFocus()&&qc14MouseHere;
 if(canvas.style.cursor!==(on?'none':''))canvas.style.cursor=on?'none':'';
 if(!on||!qc14MousePoint)return;
 // A parked cursor near a WebView edge must not steer forever. Only extend
 // recent motion toward that edge briefly, fading out before idle or a drop.
 const {x,y,edgeX,edgeY}=qc14MousePoint,w=canvas.clientWidth,h=canvas.clientHeight,edge=24,now=performance.now();
 const fade=until=>Math.max(0,Math.min(1,(until-now)/105));
 const bias=(p,n)=>Math.max(0,1-(n-p)/edge)**2-Math.max(0,1-p/edge)**2;
 if(x>=0&&y>=0&&x<=w&&y<=h){const dx=bias(x,w)*fade(edgeX)*475*dt,dy=bias(y,h)*fade(edgeY)*375*dt;if(dx||dy)look(dx,dy,.0025);}
}
function qcUpdateMouseButton(){
 const b=$('qc-mouse-toggle'),tip={
  en:['Release mouse','Capture mouse'],ru:['Отпустить мышь','Захватить мышь'],
  uk:['Відпустити мишу','Захопити мишу'],es:['Liberar ratón','Capturar ratón']
 }[cfg.lang];
 b.classList.toggle('hide',!qcDesktopPointer);
 const captured=qc14NativeMouseActive()||(qc14CanCapture()&&qc14MouseState==='fallback');
 const hint=captured&&qc14MouseState==='fallback'?qc13Text('Disable mouse look','Отключить обзор мышью','Вимкнути огляд мишею','Desactivar vista con ratón'):tip[captured?0:1];
 const label=hint+' ('+cfg.hotkeys.mouse.replace(/^Key/,'')+')';
 b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(captured));
}
function qcToggleMouse(){
 if(!qcLiveInput()||!qcDesktopPointer)return;
 cfg.captureMouse=!(qc14NativeMouseActive()||qc14MouseState==='asking'||qc14MouseState==='fallback');store('qc_cfg',cfg);qcUpdateMouseButton();
 if(!cfg.captureMouse){qcCancelHeldThrow();qcBowCancel();mining=false;qcHeldBlock=0;qc14MouseState='idle';qc14ReleaseMouse();}
 else lock();
}
$('qc-mouse-toggle').onclick=qcToggleMouse;
function resetControls(){qcCancelHeldFood();qcCancelHeldThrow();qcFootEscapeLayer=null;qcIceJumpCarry=false;qcShieldUse=null;qcTridentCancel();qcTridentDash=null;qcSprintLens=false;qcFlightPress.key=-Infinity;qcCancelTouchControls();qcBowCancel();qc14ResetMouseLook();qcForwardSprint=qcResumeSwim=qcSwimMoved=false;qcForwardTap=-Infinity;qcRestoredPose=0;qcSwimming=false;qcHeldBlock=0;mining=false;jumping=false;touchCrouch=false;crawlHeld=false;lastSneakTap=-Infinity;joy.x=joy.y=0;for(const k in keys)keys[k]=false;$('knob').style.translate='';}
let panoramaMenu=true;
function qcWorldShowWhenVisible(capture=false){
 if(!worldLoaded||qcWorldLoading)return false;
 if(document.hidden){qcWorldPendingPlay=true;return false}
 qcWorldPendingPlay=false;
 show(true);
 // Returning to a tab is not a user gesture: offer click-to-capture instead.
 if(capture&&playing&&document.hasFocus())lock();
 return playing;
}
function qcWorldResumePending(){
 if(qcWorldPendingPlay&&!document.hidden)qcWorldShowWhenVisible();
}
function show(game){
 if(typeof qc15Remote==='function'&&qc15Remote())return;
 qcWorldPendingPlay=false;
 if(game&&(qcHardcoreDead||P.hp===0)){panoramaMenu=false;playing=false;if(!qcWorldAudioLive(true))qcStopWorldAudio();if(qcChatOpen())toggleChat(false,false);resetControls();$('menu').classList.add('hide');$('hud').classList.add('hide');$('dead').classList.remove('hide');qcRefreshDeathLabels();return}
 panoramaMenu=false;
 playing=game;if(game)qcAudioExited=false;resetControls();
 if(!game){if(!qcWorldAudioLive(true))qcStopWorldAudio(true);qc14ReleaseMouse();if(!$('chat-box').classList.contains('hide'))toggleChat(false,false)}
 else{qcUpdateMouseButton();qc14ShowCaptureHint()}
 $('knob').style.translate='';
 $('hud').classList.toggle('hide',!game);$('menu').classList.toggle('hide',game);
 if(game&&worldLoaded)for(let i=drops.length-1;i>=0;i--)qcCollectDrop(i);
}
function pause(fromInventory=false){
 if(!playing&&(!fromInventory||!worldLoaded||panoramaMenu))return;if(qc15Sleeping?.network)window.qc15NetworkWake?.();qc15CancelSleep();show(false);save();hasStarted=true;applyLang();
 $('play').classList.remove('hide');$('save').classList.remove('hide');$('pause-export').classList.remove('hide');$('worlds-btn').classList.add('hide');$('to-main').classList.remove('hide');
}
/* Local, declarative resource packs */
const QC_PACK_KEY='qc_resource_pack_v1',QC_PACK_LIMIT=8*1024*1024;
var qcPackLocalizedText;
const QC_PACK_TEXT={
 en:['Resource pack','Import pack','Download example','Restore original','.qcpack, JSON, ZIP or folder: textures, game text and audio. Download the example for supported keys.','Original textures','Active: ','Invalid pack. The active pack is unchanged.','Active until this tab closes: '],
 ru:['Ресурс-пак','Импортировать пак','Скачать пример','Вернуть оригинал','Файл .qcpack, JSON, ZIP или папка: PNG-текстуры, текст и аудио. Номера блоков и предметов есть в примере.','Оригинальные текстуры','Включён: ','Пак не загрузился. Текущий пак не изменён.','До закрытия вкладки: '],
 uk:['Ресурс-пак','Імпортувати пак','Завантажити приклад','Повернути оригінал','Файл .qcpack, JSON, ZIP або папка: PNG-текстури, текст і аудіо. Номери блоків і предметів є у прикладі.','Оригінальні текстури','Активний: ','Не вдалося завантажити пак. Поточний пак не змінено.','До закриття вкладки: '],
 es:['Paquete de recursos','Importar paquete','Descargar ejemplo','Restaurar original','Archivo .qcpack, JSON, ZIP o carpeta: texturas, texto y audio. El ejemplo incluye los identificadores.','Texturas originales','Activo: ','Paquete no válido. El paquete activo no ha cambiado.','Hasta cerrar esta pestaña: ']
};
let qcPackEpoch=0,qcPackDefaultAtlas=null,qcPackTiles=new Map(),qcPackIcons=new Map(),qcPackName='',qcPackStatus='original';
function qcPackLanguage(){
 const t=QC_PACK_TEXT[cfg.lang]||QC_PACK_TEXT.en;
 for(const [i,key] of ['title','import','sample','reset','help'].entries())$('qc-pack-'+key).textContent=t[i];
 $('qc-pack-status').textContent=qcPackStatus==='invalid'?t[7]+(qcPackLastError?' '+qcPackLastError:'')+(qcPackName?' '+t[6]+qcPackName:''):qcPackName?(qcPackStatus==='volatile'?t[8]:t[6])+qcPackName:t[5];
 $('qc-pack-reset').disabled=!qcPackName&&qcPackStatus!=='invalid';
 qcPackRenderStack();
}
function qcPackPaintIcon(art,id){
 const c=art.getContext('2d');c.clearRect(0,0,art.width,art.height);c.imageSmoothingEnabled=false;
 const blockTile=qcPackFaceTiles.size?(qcPackOverrideFace(id,[0,0,1],[0,0,1],'front')??qcPackOverrideFace(id,[0,1,0])):undefined;
 if(qcPackIcons.has(id))c.drawImage(qcPackIcons.get(id),0,0,32,32);
 else if(blockTile!==undefined)c.drawImage(atlas,qcAtlasTileX(blockTile),qcAtlasPixelY(blockTile),16,16,2,2,28,28);
 else if(qcLadders.has(id)){
  const {colors}=qcLadders.get(id);
  for(const [a,b,,d,e] of qcLadderBars){c.fillStyle=colors[0];c.fillRect(a*2+1,(16-e)*2+1,(d-a)*2,(e-b)*2);c.fillStyle=colors[2];c.fillRect(a*2,(16-e)*2,(d-a)*2-1,(e-b)*2-1);}
 }else qcPaintItem(c,id);
}
function qcDecodePackTexture(src){
 if(typeof src!=='string'||src.length>360000||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(src))throw Error('PNG only');
 const b=Uint8Array.from(atob(src.slice(22)),x=>x.charCodeAt(0)),v=new DataView(b.buffer);
 if(b.length<33||v.getUint32(0)!==0x89504e47||v.getUint32(4)!==0x0d0a1a0a||v.getUint32(8)!==13||v.getUint32(12)!==0x49484452)throw Error('Invalid PNG');
 const w=v.getUint32(16),h=v.getUint32(20);
 if(w!==h||w<8||w>256)throw Error('PNG must be square and 8 to 256 pixels');
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(new Blob([b],{type:'image/png'})),image=new Image();
  const timer=setTimeout(()=>{URL.revokeObjectURL(url);reject(Error('PNG decode timed out'))},10000);
  const close=()=>{clearTimeout(timer);URL.revokeObjectURL(url)};
  image.onload=()=>{close();image.naturalWidth===w&&image.naturalHeight===h?resolve(image):reject(Error('PNG size mismatch'))};
  image.onerror=()=>{close();reject(Error('PNG decode failed'))};image.src=url;
 });
}
function qcPackEntries(obj,valid){
 if(obj===undefined)return [];
 if(!QCSchema.plainObject(obj))throw Error('Invalid texture table');
 const entries=Object.entries(obj);
 if(entries.length>256||entries.some(([k])=>!/^(0|[1-9]\d{0,4})$/.test(k)||!valid(+k)))throw Error('Invalid texture ID');
 return entries;
}

const qcPackOriginalLabels=[];
function qcPackDictionary(value){
 if(!QCSchema.plainObject(value))throw Error('Invalid localization table');
 return Object.entries(value);
}
function qcPackDecodeLocale(value){
 const edits=[],text=Object.create(null);let count=0;
 if(value===undefined)return {edits,text};
 for(const [language,entry] of qcPackDictionary(value)){
  if(!Object.hasOwn(I18N,language))throw Error('Unsupported language');
  const target=I18N[language];
  for(const [kind,dict] of qcPackDictionary(entry)){
   if(!['ui','items','text'].includes(kind))throw Error('Unknown localization table');
   const phrases=kind==='text'?(text[language]??=new Map()):null;
   for(const [key,value] of qcPackDictionary(dict)){
    const max=kind==='items'?90:600;
    if(++count>8192||typeof value!=='string'||!value.trim()||value.length>max||/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(value))throw Error('Invalid translation');
    if(kind==='text'){
     if(!key||key.length>600)throw Error('Invalid source text');
     phrases.set(key,value);continue;
    }
    const obj=kind==='ui'?target:target.items;
    if(kind==='ui'?(!Object.hasOwn(obj,key)||typeof obj[key]!=='string'):(!/^[1-9]\d{0,4}$/.test(key)||!validItem(+key)))throw Error('Invalid localization key');
    edits.push([obj,key,value]);
   }
  }
 }
 return {edits,text};
}
function qcPackSetLocale(locale){
 for(let i=qcPackOriginalLabels.length-1;i>=0;i--){const [obj,key,original,had]=qcPackOriginalLabels[i];if(had)obj[key]=original;else delete obj[key]}
 qcPackOriginalLabels.length=0;qcPackLocalizedText=locale?.text;
 for(const [obj,key,value] of locale?.edits||[]){
  qcPackOriginalLabels.push([obj,key,obj[key],Object.hasOwn(obj,key)]);obj[key]=value;
 }
}
function qcPackStorage(mode,value){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('qc_custom_resources',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('packs');
  request.onblocked=()=>reject(Error('Pack storage blocked'));
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result;
   try{
    const txn=db.transaction('packs',mode==='read'?'readonly':'readwrite'),packs=txn.objectStore('packs');
    const req=mode==='read'?packs.get('active'):mode==='reset'?packs.delete('active'):packs.put(value,'active');
    txn.oncomplete=()=>{db.close();resolve(req.result)};
    txn.onabort=txn.onerror=()=>{db.close();reject(txn.error)};
   }catch(e){db.close();reject(e)}
  };
 });
}
let qcPackStorageQueue=Promise.resolve();
function qcPackSaveFile(raw){
 const reset=raw===undefined;
 const write=async()=>{
  try{
   await qcPackStorage(reset?'reset':'write',raw);
   safe(()=>localStorage.removeItem(QC_PACK_KEY));return true;
  }catch{return store(QC_PACK_KEY,reset?false:raw)===true}
 };
 return (qcPackStorageQueue=qcPackStorageQueue.then(write,write));
}

function qcApplyPack(tiles,icons,name,status,locale,audioPack,faceRules=new Map()){
 qcPackSetLocale(locale);qcPackSetAudio(audioPack);
 qcPackTiles=tiles;qcPackIcons=icons;qcPackName=name;qcPackStatus=status;
 cx.putImageData(qcPackDefaultAtlas,0,0);cx.imageSmoothingEnabled=false;
 for(const [i,img] of tiles){cx.clearRect(16*i,0,16,16);cx.drawImage(img,16*i,0,16,16)}
 if(tiles.has(QC_LEGACY_ROOTED_DIRT_TILE)){
  cx.clearRect(qcRootedDirtAtlasX,qcRootedDirtAtlasY,16,16);
  cx.drawImage(tiles.get(QC_LEGACY_ROOTED_DIRT_TILE),qcRootedDirtAtlasX,qcRootedDirtAtlasY,16,16);
 }
 qcPackCommitFaceTiles(faceRules);
 tex.needsUpdate=true;qcLiquidFrame=-1;
 for(const [id,art] of qcItemArt){qcPackPaintIcon(art,id);const t=qcDropTextures.get(id);if(t)t.needsUpdate=true}
 for(const [key,mat] of handMaterials){
  if(!key.startsWith('item'))continue;
  const id=+key.slice(4),image=mat.map?.image;
  if(!validItem(id)||!image)continue;
  const c=image.getContext('2d');c.clearRect(0,0,image.width,image.height);c.drawImage(qcMakeItemIcon(id),0,0);mat.map.needsUpdate=true;
 }
 applyLang();
 if(worldLoaded)renderBar();
}
const QC_PACK_MAX_LAYERS=6;
let qcPackLayers=[],qcPackWorldProfile=null,qcPackFaceTiles=new Map();
let qcPackModules=null;
const qcPackNamedBlocks=new Map(),qcPackOrientFaces=['east','west','top','bottom','south','north'];
const qcPackLoadModules=()=>qcPackModules??=Promise.all([
 import(new URL('src/app/pack-files.mjs',document.baseURI)),
 import(new URL('src/app/pack-layers.mjs',document.baseURI)),
]).catch(error=>{qcPackModules=null;throw error});
const qcPackFaceLabel=(x,y,z)=>y>0?'top':y<0?'bottom':x>0?'east':x<0?'west':z>0?'south':'north';
function qcPackFaceDirection(id,n,fruit=qcFruitFacings.get(id)){
 if(n[1])return null;
 const vector=fruit?qcStairDirs[fruit.dir]:QC_PANEL_FORMS.has(id)||DOOR.has(id)?[0,1]:null;
 if(!vector)return null;
 if(n[0]===vector[0]&&n[2]===vector[1])return 'front';
 if(n[0]===-vector[0]&&n[2]===-vector[1])return 'back';
 return null;
}
function qcPackOverrideFace(id,n,oriented=n,forceRelative){
 if(!qcPackFaceTiles.size)return undefined;
 const face=qcPackFaceLabel(...n),relative=forceRelative??qcPackFaceDirection(id,oriented);
 let entries=qcPackFaceTiles.get(id);
 if(!entries){const base=canonical(id);if(base!==id)entries=qcPackFaceTiles.get(base)}
 if(!entries)return undefined;
 for(const tiles of entries){
  const tile=(relative?tiles[relative]:undefined)??tiles[face]??(!n[1]?tiles.side:undefined)??tiles.all;
  if(tile!==undefined)return tile;
 }
}
function qcPackCatalog(){return qcPackLayers.map(({id,name,enabled})=>({id,name,enabled}))}
function qcPackProfile(){return qcPackWorldProfile?.slice()??null}
function qcPackSetWorldProfile(profile){
 const next=Array.isArray(profile)?[...new Set(profile.filter(id=>typeof id==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(id)))].slice(0,QC_PACK_MAX_LAYERS):null;
 if(JSON.stringify(next)===JSON.stringify(qcPackWorldProfile))return Promise.resolve(true);
 qcPackWorldProfile=next;
 return qcPackChange(qcPackLayers,false,++qcPackEpoch);
}
const qcPackSlug=name=>name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');
function qcPackEntry(raw,settings={}){
 if(typeof raw!=='string'||raw.length>QC_PACK_LIMIT)throw Error('Pack too large');
 const pack=QCSchema.jsonRecord(raw,QC_PACK_LIMIT);
 if(!pack||!['qubecraft-resources-1','qubecraft-resources-2'].includes(pack.format)||typeof pack.name!=='string')throw Error('Unknown pack format');
 const name=pack.name.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,72);
 if(!name)throw Error('Missing name');
 const declared=pack.id;
 if(declared!==undefined&&(typeof declared!=='string'||!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(declared)))throw Error('Invalid pack ID');
 let hash=2166136261;
 if(declared===undefined&&!settings.id)for(let i=0;i<raw.length;i++)hash=Math.imul(hash^raw.charCodeAt(i),16777619);
 const id=declared||settings.id||'legacy-'+(hash>>>0).toString(36);
 if(typeof id!=='string'||!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(id))throw Error('Invalid pack ID');
 return {raw,id,name,enabled:settings.enabled!==false,decoded:null};
}
async function qcPackDecodeEntry(entry){
 if(entry.decoded)return entry.decoded;
 const p=QCSchema.jsonRecord(entry.raw,QC_PACK_LIMIT),resolve=name=>/^\d+$/.test(name)?+name:qcPackNamedBlocks.get(name.replace(/^qubecraft:/,''));
 const t=qcPackEntries(p.tiles,id=>id<TILES),i=qcPackEntries(p.items,id=>validItem(id)),locale=qcPackDecodeLocale(p.lang);
 const [{resolveBlockResources}]=await qcPackLoadModules();
 const rows=p.blocks===undefined?{}:resolveBlockResources(p.blocks,val=>val,key=>Object.hasOwn(T,resolve(key)));
 const imageReads=new Map();
 const png=val=>{if(!imageReads.has(val))imageReads.set(val,qcDecodePackTexture(val));return imageReads.get(val)};
 const read=entries=>Promise.all(entries.map(async ([key,val])=>[+key,await png(val)]));
 const readFaces=Promise.all(Object.entries(rows).map(async ([key,b])=>[resolve(key),new Map(await Promise.all(Object.entries(b).map(async ([face,val])=>[face,await png(val)])))]));
 const [tiles,icons,faces,audio]=await Promise.all([read(t),read(i),readFaces,qcPackDecodeAudio(p.audio)]);
 if(!tiles.length&&!icons.length&&!faces.length&&!locale.edits.length&&!Object.values(locale.text).some(group=>group.size)&&!audio.size)throw Error('Empty pack');
 return entry.decoded={tiles:new Map(tiles),icons:new Map(icons),faces:new Map(faces),locale,audio};
}
function qcPackCommitFaceTiles(rules){
 const next=new Map(),art=new Map();
 for(const [id,stages] of rules){
  next.set(id,stages.map(stage=>{
   const faces=Object.create(null);
   for(const [face,image] of stage){
    let tile=art.get(image);
    if(tile===undefined){
     if(art.size>=TILES)throw Error('Active block-face textures exceed 512');
     tile=TILES+art.size;art.set(image,tile);
    }
    faces[face]=tile;
   }
   return faces;
  }));
 }
 const changed=qcPackFaceTiles.size>0||next.size>0;
 qcPackFaceTiles=next;
 for(const [image,tile] of art)cx.drawImage(image,qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16);
 if(changed){
  if(worldLoaded){qc15ClearMeshJobs();buildAll()}
  if(typeof qcClearPackModelUV==='function')qcClearPackModelUV();
  if(typeof buildPanorama==='function'&&!worldLoaded)buildPanorama();
 }
}
async function qcPackChange(entries,persist,epoch=++qcPackEpoch){
 try{
  const count=entries.reduce((n,row)=>n+row.raw.length,0);
  if(entries.length>QC_PACK_MAX_LAYERS||count>2*QC_PACK_LIMIT)throw Error('Installed resource packs exceed the storage limit');
  const active=qcPackWorldProfile===null?entries.filter(row=>row.enabled):qcPackWorldProfile.map(id=>entries.find(row=>row.id===id)).filter(Boolean);
  const [,layerTools]=await qcPackLoadModules();
  const layers=[];for(const row of active)layers.push(await qcPackDecodeEntry(row));
  if(epoch!==qcPackEpoch)return false;
  const combo=layerTools.mergePackLayers(layers);
  const images=new Set();
  for(const stages of combo.faceRules.values())for(const faces of stages)for(const image of faces.values())images.add(image);
  if(images.size>TILES)throw Error('Active block-face textures exceed 512');
  let pcm=0;for(const b of combo.audio.values())pcm+=b.length*b.numberOfChannels*4;
  if(pcm>96*1024*1024)throw Error('Active audio packs exceed the memory budget');
  qcPackLayers=entries;
  qcApplyPack(combo.tiles,combo.icons,active.map(row=>row.name).join(' · '),active.length?'saved':'original',combo.locale,combo.audio,combo.faceRules);
  for(const row of entries)if(!active.includes(row))row.decoded=null;
  document.dispatchEvent(new Event('qc-packs-change'));
  if(persist){const saved=await qcPackSaveFile({version:2,layers:entries.map(({id,enabled,raw})=>({id,enabled,raw}))});if(!saved&&epoch===qcPackEpoch){qcPackStatus='volatile';qcPackLanguage()}}
  return true;
 }catch(error){
  if(epoch===qcPackEpoch){qcPackLastError=error?.message||'';qcPackStatus='invalid';qcPackLanguage()}
  return false;
 }
}
async function qcLoadPack(raw,persist=true){
 const epoch=++qcPackEpoch;
 try{
  const entry=qcPackEntry(raw);
  await qcPackDecodeEntry(entry);
  if(epoch!==qcPackEpoch)return false;
  const old=qcPackLayers.find(x=>x.id===entry.id);
  if(old)entry.enabled=old.enabled;
  const entries=old?qcPackLayers.map(row=>row===old?entry:row):[entry,...qcPackLayers];
  qcPackModified=!!persist||qcPackModified;
  return qcPackChange(entries,persist,epoch);
 }catch(error){
  if(epoch===qcPackEpoch){qcPackLastError=error?.message||'';qcPackStatus='invalid';qcPackLanguage()}
  return false;
 }
}
let qcPackLastError='',qcPackModified=false;

function qcPackSample(){
 const art=document.createElement('canvas');art.width=art.height=16;
 const g=art.getContext('2d');g.fillStyle='#574a78';g.fillRect(0,0,16,16);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  if((x*9+y*17+x*y)%11<5){g.fillStyle=(x+y)%3?'#73669d':'#8c7bb1';g.fillRect(x,y,1,1)}
 }
 const sample={format:'qubecraft-resources-2',id:'lavender_demo',name:'Lavender demo',
  blocks:{stone:{top:art.toDataURL('image/png')}},items:{3:art.toDataURL('image/png')},audio:{menu:qcPackAudioExample('menu'),click:qcPackAudioExample('click')},
  lang:{
   en:{ui:{opts:'Options · Lavender',cont:'Continue · Lavender'},items:{3:'Lavender Stone'},text:{'Generate structures':'Generate landmarks'}},
   ru:{ui:{opts:'Настройки · Лаванда',cont:'Продолжить · Лаванда'},items:{3:'Лавандовый камень'},text:{'Generate structures':'Создавать постройки'}},
   uk:{ui:{opts:'Налаштування · Лаванда',cont:'Продовжити · Лаванда'},items:{3:'Лавандовий камінь'}},
   es:{ui:{opts:'Ajustes · Lavanda',cont:'Continuar · Lavanda'},items:{3:'Piedra lavanda'}}
  },
  reference:{description:'Select only entries you want to replace. Use square PNG data URLs (8–256 px) for tiles and item icons. Each language can replace ui keys, item IDs and text keys (exact English phrases for supported labels/messages). Use embedded audio data URLs for the audio IDs below. Total pack limit: 8 MiB. Supports a prioritized stack and Qubecraft manifest ZIP/folder imports. Native Minecraft ZIP format is not supported. The reference section is ignored.',
   languages:['en','ru','uk','es'],uiKeys:Object.keys(I18N.en).filter(k=>typeof I18N.en[k]==='string'),audioIds:qcPackAudioKeys(),
   blocks:Object.fromEntries(Object.entries(T).map(([id,tiles])=>[id,{name:I18N.en.items[id]||id,topSideBottom:tiles}])),
   itemIds:Object.fromEntries(Object.entries(I18N.en.items).filter(([id])=>validItem(+id)))}};
 const url=URL.createObjectURL(new Blob([JSON.stringify(sample,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='Qubecraft-example.qcpack';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
const qc15PodzolTiles=new Map();
function qc15PaintPodzolFaces(){
 const spare=[478,437,419,418];
 const pod=cx.getImageData(150*16,0,16,16);
 for(const [i,soil] of [QC_DIRT_TILE,QC14_SOIL_WINTER,QC14_SOIL_TAIGA,QC14_SOIL_SWAMP].entries()){
  const tile=spare[i];if(tile===undefined)continue;
  const img=cx.getImageData(soil*16,0,16,16);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const n=(x*17+y*11+x*y*9)%19,k=(x+16*y)*4;
   const h=5+Math.sin(x*.65)*2+Math.cos(x*.28)*2;
   const weight=y<h+(n%4-1)?1:n<4?.66:n<8?.22:0;
   for(let c=0;c<3;c++)img.data[k+c]=Math.round(img.data[k+c]*(1-weight)+pod.data[k+c]*weight);
  }
  cx.putImageData(img,tile*16,0);COL[tile]='#795740';qc15PodzolTiles.set(soil,tile);
 }
 if(qc15PodzolTiles.has(QC_DIRT_TILE))T[235]=[150,qc15PodzolTiles.get(QC_DIRT_TILE),qc15PodzolTiles.get(QC_DIRT_TILE)];
 tex.needsUpdate=true;
}
function qcPackEditorTexts(){return ({
 en:['Import folder','Global stack (top is strongest)','Enable','Raise priority','Lower priority','Remove','Vanilla textures: disable all packs'],
 ru:['Импортировать папку','Общий стек (верхний важнее)','Включить','Повысить приоритет','Понизить приоритет','Удалить','Оригинальные текстуры: отключить все паки'],
 uk:['Імпортувати папку','Спільний стек (верхній важливіший)','Увімкнути','Підвищити пріоритет','Знизити пріоритет','Видалити','Початкові текстури: вимкнути всі паки'],
 es:['Importar carpeta','Pila global (arriba prevalece)','Activar','Subir prioridad','Bajar prioridad','Eliminar','Texturas originales: desactivar todos'],
 }[cfg.lang]||[])}
function qcPackRenderStack(){
 const box=$('qc-pack-layers');if(!box)return;
 const t=qcPackEditorTexts();box.replaceChildren();
 box.setAttribute('aria-label',t[1]);
 $('qc-pack-folder-button').textContent=t[0];
 if(qcPackLayers.length){
  const label=document.createElement('p');label.className='note';label.textContent=t[1];box.append(label);
 }
 function saveLayers(entries){qcPackModified=true;void qcPackChange(entries,true)}
 for(const [index,entry] of qcPackLayers.entries()){
  const node=document.createElement('div');node.className='qc-pack-layer';
  const label=document.createElement('label'),toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=entry.enabled;
  toggle.setAttribute('aria-label',t[2]+' '+entry.name);
  toggle.onchange=()=>saveLayers(qcPackLayers.map(x=>x===entry?{...x,enabled:toggle.checked}:x));label.append(toggle,document.createTextNode(entry.name));node.append(label);
  const btn=(symbol,description,disabled,call)=>{
   const b=document.createElement('button');b.type='button';b.textContent=symbol;b.disabled=disabled;b.title=description;b.setAttribute('aria-label',description+' '+entry.name);b.onclick=call;node.append(b);
  };
  const move=delta=>{const next=qcPackLayers.slice();[next[index],next[index+delta]]=[next[index+delta],next[index]];saveLayers(next)};
  btn('↑',t[3],index===0,()=>move(-1));btn('↓',t[4],index===qcPackLayers.length-1,()=>move(1));btn('×',t[5],false,()=>saveLayers(qcPackLayers.filter(x=>x!==entry)));
  box.append(node);
 }
}
function qcPackInit(){
 qc15PaintPodzolFaces();
 qcPackDefaultAtlas=cx.getImageData(0,0,atlas.width,atlas.height);
 for(const id of Object.keys(T).map(Number))if(canonical(id)===id){
  const key=qcPackSlug(I18N.en.items[id]||'');if(key&&!qcPackNamedBlocks.has(key))qcPackNamedBlocks.set(key,id);
 }
 const panel=$('qc-pack'),file=$('qc-pack-file'),folder=document.createElement('input'),open=document.createElement('button'),list=document.createElement('div');
 file.accept='.json,.qcpack,.zip,application/json,application/zip';
 folder.id='qc-pack-folder';folder.type='file';folder.setAttribute('webkitdirectory','');folder.multiple=true;folder.hidden=true;
 open.id='qc-pack-folder-button';open.type='button';open.onclick=()=>folder.click();list.id='qc-pack-layers';list.className='qc-pack-layers';
 file.after(folder);$('qc-pack-import').after(open);panel.append(list);
 $('qc-pack-import').onclick=()=>file.click();
 file.onchange=folder.onchange=async e=>{
  const files=[...(e.target.files||[])];e.target.value='';if(!files.length)return;
  const epoch=++qcPackEpoch;
  try{
   const [{readPackSelection}]=await qcPackLoadModules();
   const raw=await readPackSelection(files);if(epoch===qcPackEpoch)await qcLoadPack(raw);
  }catch(error){if(epoch===qcPackEpoch){qcPackLastError=error?.message||'';qcPackStatus='invalid';qcPackLanguage()}}
 };
 $('qc-pack-sample').onclick=qcPackSample;
 $('qc-pack-reset').onclick=()=>{
  qcPackModified=true;qcPackWorldProfile=null;
  void qcPackChange(qcPackLayers.map(row=>({...row,enabled:false})),true);
 };
 qcPackRenderStack();const legacy=load(QC_PACK_KEY);
 const restore=async raw=>{
  if(qcPackModified||!raw)return;
  if(typeof raw==='string'){await qcLoadPack(raw,false);return}
  if(raw.version!==2||!Array.isArray(raw.layers))return;
  const restored=[],seen=new Set();
  for(const x of raw.layers.slice(0,QC_PACK_MAX_LAYERS)){
   try{const row=qcPackEntry(x.raw,x);if(!seen.has(row.id)){seen.add(row.id);restored.push(row)}}catch{}
  }
  if(!await qcPackChange(restored,false)&&!qcPackModified){
   qcPackLayers=restored.map(row=>({...row,enabled:false,decoded:null}));
   qcPackApplyFallback();document.dispatchEvent(new Event('qc-packs-change'));
  }
 };
 if(legacy===false)return;
 if(legacy){void restore(legacy);return}
 qcPackStorage('read').then(restore).catch(()=>{});
}
function qcPackApplyFallback(){
 qcApplyPack(new Map(),new Map(),'','original',undefined,undefined,new Map());
}

function applyLang(){
 if(typeof qcProfileTranslate==='function')qcProfileTranslate();
 if(typeof qc15Translate==='function')qc15Translate();
 qcViewButtonLanguage();
 qcPackLanguage();
 qcSkinLanguage();
 qcShotLanguage();
 qcHudButtonLanguage();
 qcRefreshDeathLabels();
 qcShowChatLog();qcCloseLabel($('qc-chest-close'));
 $('qc-command-suggestions').setAttribute('aria-label',qc13Text('Command suggestions','Подсказки команд','Підказки команд','Sugerencias de comandos'));
 $('qc-horse-jump').querySelector('progress').setAttribute('aria-label',qc13Text('Horse jump','Прыжок лошади','Стрибок коня','Salto del caballo'));
 qcFoodMeter.setAttribute('aria-label',qc13Text('Eating','Приём пищи','Споживання їжі','Comiendo'));
 qcBowMeter.setAttribute('aria-label',qc13Text('Bow draw','Натяжение лука','Натягування лука','Tensión del arco'));
 $('qc-difficulty-label').textContent=qc13Text('Difficulty','Сложность','Складність','Dificultad');
 for(const op of $('qc-difficulty').options){const labels=QC15_DIFFICULTIES[op.value];op.textContent=labels[cfg.lang]||labels.en;}
 $('lbl-menu-music').textContent={en:'Menu music',ru:'Музыка в меню',uk:'Музика в меню',es:'Música del menú'}[cfg.lang]||'Menu music';
 $('lbl-sound-captions').textContent={en:'Sound subtitles',ru:'Субтитры звуков',uk:'Субтитри звуків',es:'Subtítulos de sonido'}[cfg.lang]||'Sound subtitles';
 const t=tr();document.documentElement.lang=cfg.lang;qcApplyControlsLanguage();$('chat-close').setAttribute('aria-label',({en:'Close chat',ru:'Закрыть чат',uk:'Закрити чат',es:'Cerrar chat'})[cfg.lang]);
 $('play').textContent=hasStarted?t.cont:t.play;
 $('save').textContent=t.save;
 const [m,v,am]={es:['Menú principal','Volumen de efectos','Ambiente y clima'],en:['Main menu','Effects volume','Ambient & weather'],uk:['Головне меню','Гучність ефектів','Фон і погода'],ru:['Главное меню','Громкость эффектов','Фон и погода']}[cfg.lang];
 $('to-main').textContent=m;$('lbl-vol').textContent=v;$('lbl-amb').textContent=am;$('pause-export').textContent=t.exp;
 $('opts').textContent=t.opts;$('open-web').textContent=t.openWeb;$('warn').textContent=qcInTelegram?t.warn:QC_BROWSER_SAVE_WARN[cfg.lang]||QC_BROWSER_SAVE_WARN.en;
 $('lbl-dist').textContent=t.dist;$('lbl-sens').textContent=t.sens;$('lbl-hbar').textContent=t.hbar;$('lbl-snd').textContent=t.snd;$('lbl-fog').textContent=t.fog;
 $('back').textContent=t.done;$('jump').textContent=t.jump;$('drop-btn').textContent=t.drop;$('break').textContent=t.brk;$('place').textContent=t.plc;
 $('pause').setAttribute('aria-label',t.pause);$('tab-inv').textContent=t.inv;$('tab-owned').textContent={en:'My items',es:'Mis objetos',ru:'Мои вещи',uk:'Мої речі'}[cfg.lang];$('tab-craft').textContent=t.craft;qcCloseLabel($('inv-close'));
 $('lbl-mode').textContent=t.mode;
 $('mode-in').querySelector('[value=survival]').text=t.surv;$('mode-in').querySelector('[value=creative]').text=t.crea;$('mode-in').querySelector('[value=spectator]').text=t.spec;
 $('lbl-seed').textContent=t.seed;$('seed-in').placeholder=t.seedPh;
 $('dead-title').textContent=t.dead;$('respawn').textContent=t.respawn;
 const extra={es:['Seleccionar','Agacharse','Tipo de mundo','Bioma','Reglas de juego','Conservar inventario','Velocidad del juego','Ciclo día/noche','Ciclo del clima','Normal','Plano','Un solo bioma','Llanuras','Jungla','Pantano','Invierno','Desierto','Océano','Montañas'],en:['Pick','Crouch','World type','Biome','Game rules','Keep inventory','Game speed','Day/night cycle','Weather cycle','Normal','Flat','Single biome','Plains','Jungle','Swamp','Winter','Desert','Ocean'],ru:['Выбор','Присесть','Тип мира','Биом','Правила игры','Сохранять инвентарь','Скорость игры','Смена дня и ночи','Смена погоды','Обычный','Плоский','Один биом','Равнины','Джунгли','Болото','Зима','Пустыня','Океан'],uk:['Вибір','Присісти','Тип світу','Біом','Правила гри','Зберігати інвентар','Швидкість гри','Зміна дня й ночі','Зміна погоди','Звичайний','Плаский','Один біом','Рівнини','Джунглі','Болото','Зима','Пустеля','Океан']}[cfg.lang];
 $('pick-btn').textContent=qc13Text('Pick block','Выбрать блок','Вибрати блок','Seleccionar bloque');$('crouch-btn').textContent=extra[1];
 $('structures-label').textContent=qc13Text('Generate structures','Генерировать структуры','Генерувати споруди','Generar estructuras');
 qcStructuresHint();
 $('world-type').previousElementSibling.textContent=extra[2];$('world-biome').previousElementSibling.textContent=extra[3];

 [...$('world-type').options].forEach((o,i)=>o.text=extra[9+i]);[...$('world-biome').options].forEach((o,i)=>{if(!o.hasAttribute('value'))o.value=o.text;if(extra[12+i])o.text=extra[12+i]});
 const mountainOption=$('world-biome').querySelector('option[value="Mountains"]');
 if(mountainOption)mountainOption.textContent={en:'Mountains',ru:'Горы',uk:'Гори',es:'Montañas'}[cfg.lang]||'Mountains';
 const warmOceanOption=$('world-biome').querySelector('option[value="Warm Ocean"]');
 if(warmOceanOption)warmOceanOption.textContent=qc13Text('Warm Ocean','Тёплый океан','Теплий океан','Océano cálido');
 const taigaOption=$('world-biome').querySelector('option[value="Taiga"]');
 if(taigaOption)taigaOption.textContent={en:'Taiga',ru:'Тайга',uk:'Тайга',es:'Taiga'}[cfg.lang]||'Taiga';

}

$('menu-music-volume').value=cfg.music;
 $('sound-captions-toggle').checked=cfg.captions;
 $('sound-captions-toggle').onchange=e=>{cfg.captions=e.currentTarget.checked;store('qc_cfg',cfg);qcTickCaptions(true)};
 $('menu-music-volume').oninput=e=>{
  cfg.music=+e.currentTarget.value;store('qc_cfg',cfg);
  if(cfg.music>0&&cfg.snd)qcStartSound();
 };
 function qcUnlockSoundFromGesture(event){
  if(!event.isTrusted||document.hidden||event.type==='pointerdown'&&event.pointerType&&event.pointerType!=='mouse')return;
  if(event.type==='keydown'&&event.repeat)return;
  qcAudioGesture=true;
  if(!qcAudio.voices||audio?.state!=='running')qcStartSound();
 }
 // Do not create an AudioContext or synthesize noise on load, pageshow or a synthetic event.
 for(const event of ['pointerdown','pointerup','touchend','click','keydown'])
  addEventListener(event,qcUnlockSoundFromGesture,{passive:true,capture:true});
 const click=(id,f)=>$(id).onclick=()=>{haptic();qcUiClick();f()};
async function qcFinishWorldLoading(){
 qcWorldLoadProgress(3,64);await qcWorldYield();
 for(const [stage,n] of qcWarmWorldMeshes()){
  qcWorldLoadProgress(stage,n);await qcWorldYield();
 }
 qcWorldLoadProgress(4,100);
}
function qcWorldError(){
 const msg=qc13Text('Could not load the world. The last save is still available.','Не удалось загрузить мир. Последнее сохранение осталось на месте.','Не вдалося завантажити світ. Останнє збереження залишилося на місці.','No se pudo cargar el mundo. Se conserva el guardado anterior.');
 const menu=$('menu'),note=$('qc-world-load-error')||document.createElement('p');
 note.id='qc-world-load-error';note.className='note';note.textContent=msg;
 menu.querySelector('.panel').append(note);
}
async function qcEnterWorld(args,dim){
 if(qcWorldLoading)return false;
 // On errors, restore the previous play session before re-enabling menus or autosave.
 const prior=worldLoaded?worldPayload():null;
 let failed=false;
 try{
  await qcWithWorldLoading(dim,async()=>{
   try{
    await start(...args);
    if(typeof qcPackSetWorldProfile==='function')await qcPackSetWorldProfile(worldConfig.resourcePacks??null).catch(error=>console.warn('World resource packs could not be applied',error));
    await qcFinishWorldLoading();
   }
   catch(e){
    failed=true;console.error('World load failed',e);
    if(prior){await start(false,prior);await qcFinishWorldLoading()}
    else worldLoaded=false;
   }
  });
 }catch(e){console.error('World restore failed',e);worldLoaded=false;return false}
 return !failed;
}
click('play',async()=>{
 if(qcWorldLoading)return;
 if(!worldLoaded&&!await qcEnterWorld([false],null)){qcWorldError();return}
 $('qc-world-load-error')?.remove();dirty=true;hasStarted=true;qcWorldShowWhenVisible(true);
});
click('save',()=>{$('save').textContent=save()?tr().saved:tr().saveFail});
click('worlds-btn',()=>qcWorldShowList());
click('pause-export',()=>void qcWorldExport());
click('to-main',async()=>{qcLeaveWorldAudio();panoramaMenu=true;if(qc15Room)await qc15Close(true);save();for(const id of ['play','save','pause-export','to-main'])$(id).classList.add('hide');$('worlds-btn').classList.remove('hide');if(typeof qcPackSetWorldProfile==='function')qcPackSetWorldProfile(null)});
function qcNewSeed(){
 const prior=worldLoaded?seed:(typeof qc15LoadSlot==='function'?qc15LoadSlot():load('qc_world'))?.seed;
 let raw=Math.floor(Math.random()*4294967296);
 if(globalThis.crypto?.getRandomValues){const sample=new Uint32Array(1);globalThis.crypto.getRandomValues(sample);raw=sample[0]}
 const pick=1+raw%2147483646;
 return pick===prior?1+pick%2147483646:pick;
}
function parseSeed(val){
 const s=val.trim();if(!s)return qcNewSeed();
 if(/^-?\d+$/.test(s))return(Math.abs(parseInt(s,10))%2147483646)||1;
 let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%2147483646;
 return Math.abs(h)||1;
}
function qcStructuresHint(){
 const hint=$('structures-hint');
 hint.classList.toggle('hide',$('world-structures').checked);
 hint.textContent=$('world-type').value==='flat'
  ?qc13Text('Only flat layers in the Overworld. No structures, trees, ores or caves.','В обычном мире останутся только ровные слои без построек, деревьев, руд и пещер.','У звичайному світі залишаться лише рівні шари без споруд, дерев, руд і печер.','El mundo normal solo tendrá capas planas, sin estructuras, árboles, minerales ni cuevas.')
  :qc13Text('Plants and caves remain. No strongholds, dungeons or Sift shrines.','Растения и пещеры сохранятся. Крепостей, сокровищниц и святилищ Сифта не будет.','Рослини й печери залишаться. Фортець, скарбниць і святилищ Сіфту не буде.','Se conservan las plantas y las cuevas. No habrá fortalezas, mazmorras ni santuarios de Sift.');
}
$('world-structures').onchange=qcStructuresHint;
function syncWorldBiome(){qcStructuresHint();const on=$('world-type').value==='biome';$('world-biome-row').classList.toggle('hide',!on);$('world-biome').disabled=!on}
$('world-type').onchange=syncWorldBiome;syncWorldBiome();
click('seed-rnd',()=>{$('seed-in').value=qcNewSeed()});
function qcSyncDifficulty(){
 const hardcore=$('qc-difficulty').querySelector('[value=hardcore]'),survival=$('mode-in').value==='survival';
 hardcore.disabled=!survival||typeof qcWorldEdited!=='undefined'&&!!qcWorldEdited&&!$('mode-in').disabled;if(!survival&&hardcore.selected)$('qc-difficulty').value='hard';
 $('rule-keep').disabled=survival&&hardcore.selected;if($('rule-keep').disabled)$('rule-keep').checked=false;
}
$('mode-in').onchange=$('qc-difficulty').onchange=qcSyncDifficulty;qcSyncDifficulty();
click('qc-hardcore-main',()=>{$('dead').classList.add('hide');show(false);panoramaMenu=true;for(const id of ['play','save','pause-export','to-main'])$(id).classList.add('hide');$('worlds-btn').classList.remove('hide')});
function qcRespawnSafe(p,bed=false){
 const [x,y,z]=p,ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),base=get(ix,iy-1,iz);
 if(!inside(ix,iy,iz)||iy<MIN_Y+1||iy+1>=H||collides(x,y,z,STAND_HEIGHT))return false;
 if(bed?![48,116].includes(base):soft(base)||OPEN_GATE.has(base)||base===61)return false;
 if(!bed&&!boxes(ix,iy-1,iz,base).some(b=>b[0]<=8&&b[3]>=8&&b[2]<=8&&b[5]>=8&&b[4]===16))return false;
 for(let h=iy-1;h<=iy+1;h++){
  const id=get(ix,h,iz);if(isWater(id)||isLava(id)||QC_PORTAL_BLOCKS.has(id)||id===61)return false;
 }
 return !touchesCactus(x,y,z);
}
function qcResolveBedSpawn(bed){
 const validBed=Array.isArray(bed)&&bed.length===3&&bed.every(Number.isFinite)&&qc15BedComplete([Math.floor(bed[0]),Math.floor(bed[1])-1,Math.floor(bed[2])]);
 if(validBed){
  if(qcRespawnSafe(bed,true))return bed;
  const [x,y,z]=bed;
  for(let r=1;r<=3;r++)for(const dy of [-1,0,1])for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)
   if(Math.abs(dx)+Math.abs(dz)===r&&qcRespawnSafe([x+dx,y+dy,z+dz]))return[x+dx,y+dy,z+dz];
 }
 return null;
}
function qcSafeOverworldSpawn(){
 if(qcCommandPlayerSpawn&&qcRespawnSafe(qcCommandPlayerSpawn))return qcCommandPlayerSpawn.slice();
 const bed=!P.qcSiftSpawn&&qcResolveBedSpawn(P.spawn);if(bed)return bed;
 if(qcCustomWorldSpawn&&qcRespawnSafe(qcCustomWorldSpawn))return qcCustomWorldSpawn.slice();
 const usual=findDrySpawn();if(qcRespawnSafe(usual))return usual;
 const c=Math.floor(N/2);
 for(let r=0;r<=c;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
  if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
  const x=c+dx,z=c+dz;if(!inside(x,1,z))continue;
  for(let y=H-2;y>=MIN_Y+1;y--){const p=[x+.5,y,z+.5];if(qcRespawnSafe(p))return p}
 }
 return null;
}
function qcResetRespawnPosition(q=qcSafeOverworldSpawn()){
 if(!q)return false;
 const [x,y,z]=q;qcDeathCause=null;P.qcEffectsMeta=Object.create(null);
 Object.assign(P,{x,y,z,vx:0,vy:0,vz:0,hp:20,hg:20,qcSat:0,air:10,fallPeak:null,lavaBurn:0,ground:false,fly:false,qcAbsorb:0,qcGoldenTime:0,qcRegen:0,qcRegenBeat:0,qcPoison:0,qcPoisonBeat:0,qcFireRes:0,qcResistance:0,qcSwift:0,qcJumpBoost:0,qcStrength:0,qcNightVision:0,qcFrozen:0,qcFrozenBeat:0,qcFireTime:0,qcFireBeat:0,qcSoulBurn:false,qcRot:0,qcWitherTime:0,qcWitherBeat:0,qcWitherBoss:false});
 bodyHeight=STAND_HEIGHT;qcPortalDelay=1.6;qcPortalMustLeave=true;dirty=true;updateStatsUI();return true;
}
click('respawn',async()=>{
 if(qcWorldLoading||qcHardcore||qcHardcoreDead||P.hp!==0)return;
 if(qc15Action('jump'))return;
 let okay=false;
 if(P.qcSiftSpawn){
  okay=qcDimName==='sift'?qcResetRespawnPosition(qcResolveBedSpawn(P.qcSiftSpawn)):await qcTravel('sift',true);
  if(!okay){P.qcSiftSpawn=null;P.spawn=null;dirty=true;}
 }
 if(!okay)okay=qcDimName==='overworld'?qcResetRespawnPosition():await qcTravel('overworld',true);
 if(!okay){show(true);return}
 $('dead').classList.add('hide');qcWorldShowWhenVisible(true);save();
});
const view=()=>{scene.fog.near=cfg.fog?cfg.dist*.5:9999;scene.fog.far=cfg.fog?cfg.dist:9999};
click('opts',()=>{$('menu').classList.add('hide');$('settings').classList.remove('hide')});
click('back',()=>{qc15StopFovPreview();if($('qc-touch-preview'))$('qc-touch-preview').hidden=true;qcListening=null;$('qc-key-status').textContent='';$('settings').classList.add('hide');$('menu').classList.remove('hide')});
click('inv-close',qcCloseInventory);
for(const k of ['dist','sens','vol','amb','hbar','snd','fog']){
 const e=$(k),prop=(k=='snd'||k=='fog')?'checked':'value';e[prop]=cfg[k];
 e.oninput=()=>{cfg[k]=(k=='snd'||k=='fog')?e.checked:+e.value;store('qc_cfg',cfg);view();if(k=='hbar')qcRefreshHotbarLayout()};
}
function qcRefreshHotbarLayout(){
 qc15RangeLabels();
 qcClearTrashDrag();renderBar();
 if(!$('inv').classList.contains('hide'))qcRefreshInventorySelection();
}
qcHotbarPortrait.addEventListener?.('change',qcRefreshHotbarLayout);
if(!qcHotbarPortrait.addEventListener)qcHotbarPortrait.addListener(qcRefreshHotbarLayout);
$('hbar').disabled=touch;

$('github-link').addEventListener('click',e=>{
 if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&qcInTelegram&&typeof tg?.openLink==='function'){
  const opened=safe(()=>{tg.openLink(e.currentTarget.href);return true});if(opened)e.preventDefault();
 }
});
click('channel',()=>{const u='https://t.me/qubecraft';if(tg&&tg.initData)tg.openTelegramLink(u);else open(u,'_blank')});
click('open-web',()=>{if(!qcInTelegram)return;const u='https://qubecraft.pages.dev/';if(tg?.openLink)tg.openLink(u);else open(u,'_blank')});
$('pause').onclick=()=>{haptic();pause()};
function qcHudHidden(){return $('hud').classList.contains('qc-hud-hidden')}
function qcHudButtonLanguage(){
 const hidden=qcHudHidden(),button=$('qc-hud-toggle');
 const labels=qc13Text(['Hide HUD','Show HUD'],['Скрыть интерфейс','Показать интерфейс'],['Приховати інтерфейс','Показати інтерфейс'],['Ocultar interfaz','Mostrar interfaz']);
 button.title=labels[+hidden];button.setAttribute('aria-label',labels[+hidden]);button.setAttribute('aria-pressed',String(hidden));
}
function qcToggleHud(){
 if(!playing||!worldLoaded)return;
 const nowHidden=$('hud').classList.toggle('qc-hud-hidden');
 if(nowHidden&&touch)qcCancelChatDrop();
 qcHudButtonLanguage();
}
$('qc-hud-toggle').onclick=()=>{qcToggleHud();haptic();if(qcDesktopPointer)canvas.focus({preventScroll:true})};

/* Save the rendered world, not a screen-level capture. No remote storage or upload. */
let qcShotQueued=false,qcShotBusy=false,qcShotFile=null,qcShotUrl=null;
function qcShotLanguage(){
 const text=qc13Text(['Screenshot','Download PNG','Back to game','Share PNG'],['Снимок экрана','Скачать PNG','Вернуться в игру','Поделиться PNG'],['Знімок екрана','Завантажити PNG','Повернутися до гри','Поділитися PNG'],['Captura de pantalla','Descargar PNG','Volver al juego','Compartir PNG']);
 for(const [i,id] of ['qc-shot-title','qc-shot-download','qc-shot-close','qc-shot-share'].entries())$(id).textContent=text[i];
 const button=$('qc-shot-button');
 button.title=text[0];button.setAttribute('aria-label',text[0]);button.classList.remove('hide');
}
let qcShotPose=0,qcShotSwimming=false;
function qcResetShotControls(){
 resetControls();
 qcRestoredPose=qcShotPose;qcSwimming=qcResumeSwim=qcShotSwimming;
}
function qcShotRequest(){
 if(!playing||!worldLoaded||qcShotBusy||!$('chat-box').classList.contains('hide'))return;
 qcShotSwimming=qcSwimming;qcShotPose=!P.fly&&!qcSwimming&&sneakDown()?(qcRestoredPose||(crawlHeld?CRAWL_HEIGHT:CROUCH_HEIGHT)):0;
 qcShotBusy=true;qcShotQueued=true;qcResetShotControls();haptic();
}
function qcShotCaptureFrame(){
 qcShotQueued=false;
 const hud=$('hud'),wasHudHidden=hud.classList.contains('hide'),wasMark=mark.visible,borders=qcChunkLine?.visible,hitboxes=qcEntityLines?.visible;
 hud.classList.add('hide');mark.visible=false;if(qcChunkLine)qcChunkLine.visible=false;if(qcEntityLines)qcEntityLines.visible=false;
 try{
  qcRenderCameraWithPowder();
  // Read immediately after rendering, before the hand pass or the non-preserved WebGL buffer expires.
  canvas.toBlob(blob=>{
   qcShotBusy=false;
   if(!blob){qcShotError();return}
   if(!playing)return;
   const date=new Date().toISOString().slice(0,19).replace(/[T:]/g,'-');
   const name='qubecraft-'+date+'.png';
   qcShotFile=safe(()=>new File([blob],name,{type:'image/png'}))||blob;
   $('qc-shot-download').dataset.filename=name;
   if(qcShotUrl)URL.revokeObjectURL(qcShotUrl);
   qcShotUrl=URL.createObjectURL(qcShotFile);$('qc-shot-preview').src=qcShotUrl;
   const embedded=!!(tg?.initData||tg?.platform&&tg.platform!=='unknown');
   const share=qcShotCanShare();
   $('qc-shot-share').classList.toggle('hide',!share);
   $('qc-shot-help').textContent=qc13Text('If saving fails, hold the image or use its context menu.','Если PNG не скачался, удерживайте снимок или нажмите на него правой кнопкой.','Якщо PNG не завантажився, утримуйте зображення або клацніть правою кнопкою.','Si no se descarga, mantén pulsada la imagen o usa el menú contextual.');
   $('qc-shot-help').classList.toggle('hide',!embedded);
   $('qc-shot-share').classList.toggle('main',embedded&&share);
   $('qc-shot-download').classList.toggle('main',!embedded||!share);
   if(embedded&&share)$('qc-shot-share').textContent=qc13Text('Save or share PNG','Сохранить или отправить PNG','Зберегти або надіслати PNG','Guardar o compartir PNG');
   resetControls();playing=false;
   hud.classList.add('hide');$('qc-shot').classList.remove('hide');
   qc14ReleaseMouse();
   $(embedded&&share?'qc-shot-share':'qc-shot-download').focus({preventScroll:true});
  },'image/png');
 }catch(e){qcShotBusy=false;qcShotError()}
 finally{
  mark.visible=wasMark;if(qcChunkLine)qcChunkLine.visible=borders;if(qcEntityLines)qcEntityLines.visible=hitboxes;
  hud.classList.toggle('hide',wasHudHidden);
 }
}
function qcShotError(){addChat(qc13Text('Could not capture the screenshot.','Не удалось сделать снимок.','Не вдалося зробити знімок.','No se pudo tomar la captura.'))}
function qcShotClose(){
 $('qc-shot').classList.add('hide');$('qc-shot-preview').removeAttribute('src');
 if(qcShotUrl)URL.revokeObjectURL(qcShotUrl);qcShotUrl=null;qcShotFile=null;
 document.activeElement?.blur?.();playing=true;qcResetShotControls();qcShotPose=0;qcShotSwimming=false;$('hud').classList.remove('hide');
 canvas.focus({preventScroll:true});lock();
}
function qcShotCanShare(){
 try{return !!(qcShotFile&&navigator.share&&navigator.canShare?.({files:[qcShotFile]}))}
 catch{return false}
}
$('qc-shot-button').onclick=qcShotRequest;
$('qc-shot-close').onclick=qcShotClose;
$('qc-shot-download').onclick=()=>{
 if(!qcShotFile)return;
 const href=URL.createObjectURL(qcShotFile),a=document.createElement('a');
 a.href=href;a.download=$('qc-shot-download').dataset.filename;document.body.append(a);a.click();
 $('qc-shot-help').classList.remove('hide');
 setTimeout(()=>a.remove(),1000);
 setTimeout(()=>URL.revokeObjectURL(href),60000);
};
$('qc-shot-share').onclick=async()=>{
 if(!qcShotCanShare())return;
 try{await navigator.share({files:[qcShotFile],title:'Qubecraft'})}
 catch(e){if(e?.name!=='AbortError')$('qc-shot-download').click()}
};

/* Desktop controls */
addEventListener('keydown',e=>{
 if(qcWorldLoading){e.preventDefault();return}
 if(qcSignDialog||qcBookDialog)return;
 if(qcCaptureKey(e))return;
 if(!$('qc-shot').classList.contains('hide')){
  if(e.code==='Escape'){e.preventDefault();qcShotClose()}
  return;
 }
 if(!$('qc-chest-panel').classList.contains('hide')){
  if(e.code==='Escape'||qcIsKey('inventory',e.code)){e.preventDefault();qcCloseChest()}
  return;
 }
 if(!$('chat-box').classList.contains('hide')){if(e.code==='Escape'){e.preventDefault();toggleChat(false)}return}
 if(e.isComposing)return;
 if(e.code==='Escape'&&qcInventoryOpen()){
  e.preventDefault();if(!e.repeat){qcCloseInventory(false);pause(true)}return;
 }
 if(e.target.matches?.('input,select,textarea')||e.target.isContentEditable)return;
 if(qcInventoryOpen()){
  const i=hotbar.slice(0,qcVisibleSlots()).findIndex((_id,n)=>qcIsKey('slot'+(n+1),e.code));
  if(i>=0&&gameMode!=='spectator'){e.preventDefault();if(!e.repeat)qcUseInventorySlot(i);return}
 }
 if(playing&&qcDesktopPointer&&e.code==='F1'){e.preventDefault();if(!e.repeat)qcToggleHud();return}
 if(playing&&qcDesktopPointer&&e.code==='F2'){e.preventDefault();if(!e.repeat)qcShotRequest();return}
 if(playing&&qcDesktopPointer&&qcIsKey('mouse',e.code)){e.preventDefault();if(!e.repeat)qcToggleMouse();return}
 if(e.code==='F3'){e.preventDefault();if(!e.repeat){qcF3Down=true;qcF3Used=false}return}
 if(qcF3Down&&(e.code==='KeyG'||e.code==='KeyB'||e.code==='F4'||e.code==='Escape')){
  e.preventDefault();qcF3Used=true;if(e.repeat)return;
  if(e.code==='Escape'){qcQuickMode=null;qcSwitcher.classList.add('hide');return}
  if(!playing)return;
  if(e.code==='KeyG'){qcChunkBorders=!qcChunkBorders;return}
  if(e.code==='KeyB'){qcShowEntityBounds=!qcShowEntityBounds;qcUpdateEntityBounds(true);return}
  if(qcHardcore){addChat(qc13Text('Hardcore is survival only.','Хардкор доступен только в выживании.','Хардкор доступний лише у виживанні.','El modo extremo es solo de supervivencia.'));return}
  if(qcQuickModeDenied()){qcQuickMode=null;qcSwitcher.classList.add('hide');return;}
  resetControls();qcQuickMode=qc13Modes[(qc13Modes.indexOf(qcQuickMode||qcCurrentMode())+1)%qc13Modes.length];qcModeSwitchDraw();return;
 }
 if(qcIsKey('debug',e.code)){e.preventDefault();if(!e.repeat){showF3=!showF3;$('f3').classList.toggle('hide',!showF3)}return}
 if((qcIsKey('chat',e.code)||e.code==='Slash'&&!Object.keys(qcBaseKeys).some(k=>k!=='chat'&&qcIsKey(k,'Slash')))&&playing&&$('chat-box').classList.contains('hide')){
  e.preventDefault();toggleChat(true);if(e.code==='Slash'){$('chat-in').value='/';qcRefreshCommandCompletions()}return;
 }
 if(qcIsKey('inventory',e.code)&&(playing||!$('inv').classList.contains('hide'))){
  if($('inv').classList.contains('hide'))openInv(false,false);else qcCloseInventory()
  return;
 }
 if(!playing)return;
 if(e.code==='KeyF'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&qcLiveInput()){e.preventDefault();qcSwapOffHand();return}
 if(e.isTrusted&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
    ['forward','backward','left','right','jump'].some(key=>qcIsKey(key,e.code)))lock(true);
 if(!e.repeat&&!keys[e.code]&&qcIsKey('forward',e.code))qcPressForward(performance.now());
 if(shiftKey(e.code)&&!e.repeat)pressSneak(performance.now());keys[e.code]=true;
 if(qcIsKey('drop',e.code)&&!e.repeat&&$('chat-box').classList.contains('hide')&&$('inv').classList.contains('hide')){
  e.preventDefault();dropHeldItem(e.ctrlKey||keys.ControlLeft||keys.ControlRight);return;
 }
 if(qcIsKey('jump',e.code)&&!e.repeat)qcPressFlight('key',performance.now());
 const idx=hotbar.slice(0,qcVisibleSlots()).findIndex((_id,i)=>qcIsKey('slot'+(i+1),e.code));if(idx>=0){activeSlot=idx;renderBar();showItemName(hotbar[idx])}
 if(e.code==='Escape'||(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&
    $('settings').classList.contains('hide')&&$('inv').classList.contains('hide')&&qcIsKey('pause',e.code)))pause();
 if(qcIsKey('jump',e.code))e.preventDefault();
});
addEventListener('keyup',e=>{
 keys[e.code]=false;if(qcIsKey('forward',e.code))qcForwardSprint=false;if(shiftKey(e.code))releaseSneak();
 if(e.code!=='F3'||!qcF3Down)return;
 e.preventDefault();
 if(!qcF3Used&&qcIsKey('debug','F3')){showF3=!showF3;$('f3').classList.toggle('hide',!showF3)}
 if(playing&&$('chat-box').classList.contains('hide')&&qcQuickMode&&!qcQuickModeDenied()){
  if(qc15Guest())runCmd('/gamemode '+qcQuickMode);else qcSetMode13(qcQuickMode);
 }
 qcCancelDebugCombo();
},true);
addEventListener('wheel',e=>{if(qcLiveInput()){const n=qcVisibleSlots();activeSlot=(activeSlot+(e.deltaY>0?1:n-1))%n;renderBar();showItemName(hotbar[activeSlot])}},{passive:true});
function look(dx,dy,k){if(qcSpyglassActive)k*=.43;P.yaw-=dx*k*cfg.sens;P.pitch=Math.max(-1.55,Math.min(1.55,P.pitch-dy*k*cfg.sens))}
canvas.addEventListener('mouseleave',()=>{qc14MouseHere=false;qc14MousePoint=null;canvas.style.cursor=''});
addEventListener('mousemove',e=>{
 if(!qcLiveInput()||!qcDesktopPointer||document.hidden||!document.hasFocus())return;
 if(qc14NativeMouseActive()){look(e.movementX,e.movementY,.0025);return}
 if(locked()||qc14MouseSuspended)return;
 if(qc14MouseState==='fallback'&&cfg.captureMouse){
  if(e.target!==canvas){qc14MouseHere=false;qc14MousePoint=null;canvas.style.cursor='';return}
  const x=e.offsetX,y=e.offsetY,old=qc14MousePoint;
  const now=performance.now(),dx=old?x-old.x:0,dy=old?y-old.y:0;
  const edgeUntil=(p,extent,delta,until=0)=>p<24?(delta<0?now+105:delta>0?0:until):p>extent-24?(delta>0?now+105:delta<0?0:until):0;
  qc14MouseHere=true;qc14MousePoint={x,y,edgeX:edgeUntil(x,canvas.clientWidth,dx,old?.edgeX),edgeY:edgeUntil(y,canvas.clientHeight,dy,old?.edgeY)};
  if(old)look(Math.max(-80,Math.min(80,x-old.x)),Math.max(-80,Math.min(80,y-old.y)),.0025);
 }else if(cfg.captureMouse&&qc14MouseState!=='asking'&&e.target===canvas&&(e.buttons&1))look(e.movementX,e.movementY,.0025);
});
function qcAimedNoteBlock(){const hit=ray();return hit&&get(...hit.c)===220?hit:null}
function qcUsePress(source,capture){
 qcCancelHeldFood();qcCancelHeldThrow();
 if(gameMode==='spectator'){if(!qcChatOpen())qcRSSpectatorClick();return false;}
 if(typeof qc15Guest==='function'&&qc15Guest()&&!qcStandAim()&&!qcFrameTarget()&&qcTryVillageInteract())return false;
 if(typeof qc15GuardUse==='function'&&qc15GuardUse(source,hand=>qcArmHeldThrow(source,hand,capture),()=>qcFoodBegin(source,null,capture,true)))return false;
 if(qcChatOpen()||gameMode==='spectator')return false;
 qcSyncHotStacks();
 const primary=qcHandItem(false),secondary=qcHandItem(true);
 if(qcStandAim()){const off=!primary&&!!secondary;qcWithOffHand(off,()=>act(true,false,true));qcHeldBlock=0;return false}
 if(qcFrameTarget()){
  const off=!validItem(primary)&&!!secondary;
  if(qcWithOffHand(off,()=>qcFrameInteract(true,off?secondary:primary,false,1))){qcHeldBlock=0;handSwing=.24;return false}
 }
 if(qcTryVillageInteract())return false;
 if(qcAimedNoteBlock()){act(true,false,true);qcHeldBlock=0;return false}
 for(const off of [false,true]){
  const id=off?secondary:primary;if(off&&!id)continue;
  if((id===QC_TRIDENT&&qcTridentBegin(source,off))||(id===92&&qcBowBegin(source,off))){capture?.();return false}
  const probe=qcProbeThrowable(()=>qcWithOffHand(off,()=>act(true,false,true)));
  if(probe.result){
   if(probe.food){qcFoodBegin(source,probe.food,capture);return false;}
   if(probe.hand)qcArmHeldThrow(source,probe.hand,capture);
   return !off;
  }
  if(id===QC_SHIELD){
   qcShieldUse={source,off,slot:activeSlot,index:qcHandIndex(off,id)};qcHeldBlock=0;mining=false;capture?.();return false;
  }
 }
 return false;
}
canvas.addEventListener('mousedown',e=>{
 if(!qcLiveInput()||!qcDesktopPointer)return;
 if(document.activeElement!==canvas)canvas.focus({preventScroll:true});
 // The capture click should not also destroy/place a block or shoot.
 if(cfg.captureMouse&&!qc14NativeMouseActive()&&qc14MouseState!=='fallback'){
  if(e.isTrusted&&e.button===0){
   qc14ResumeMouse();
   // Keep this click solely for reacquiring capture, never for mining or placing.
   lock(true);
   e.preventDefault();
  }
  return;
 }
 if(e.button===1){e.preventDefault();pickBlock();return}
  if(e.button==0){mining=true;creativeMineT=0;act(false)}if(e.button===2){
   const id=hotbar[activeSlot];if(!qcUsePress('mouse'))return;
   if(qcLiveInput()&&gameMode!=='spectator'&&placeable(id)&&!FOOD_VAL[id]){qcHeldBlock=id;qcPlaceDelay=.28}
  }
});
document.addEventListener('pointerlockerror',()=>{if(qc14LegacyPointerSeq===qc14MouseRequest)qc14MouseFailed(qc14LegacyPointerSeq)});
document.addEventListener('pointerlockchange',()=>{
 if(locked()){
  // A request may finish after the user already opened a UI or disabled capture.
  if(!qc14CanCapture()||qc14MouseSuspended||qc14MouseState==='idle'){qc14ReleaseMouse();return}
  qc14MouseState='native';qc14ResetMouseLook();qcUpdateMouseButton();return;
 }
 qc14ExitPending=false;
 if(qc14RelockUntil){
  const retry=performance.now()<qc14RelockUntil;qc14RelockUntil=0;
  if(retry&&qc14CanCapture()&&!qc14MouseSuspended){lock(true);return}
 }
 if(qc14MouseState==='native'){
  // A browser can revoke capture on a tab or focus transition, not only on Escape.
  // Actual pause remains a keyboard/UI action; keep this world active and offer recapture.
  qc14MouseState='idle';resetControls();
 }
 qcUpdateMouseButton();qc14ShowCaptureHint();
});
addEventListener('contextmenu',e=>{if(e.target!==$('qc-shot-preview')&&!e.target.closest?.('#qc-chat-history,#chat-in'))e.preventDefault()});
document.addEventListener('touchmove',e=>{if(!e.target.closest('.screen,#chat-box,#qc-enchanting-table'))e.preventDefault()},{passive:false});

/* Touch controls */
// Mobile WebViews may drop pointer capture during a second touch or geometry change.
// Keep a stable Touch.identifier for each drag; pointer events remain for mouse and pen.
var qcTouchCancels;
const qcAppleTouch=touch&&(/iP(?:hone|ad|od)/i.test(navigator.userAgent)||
 /^Mac/i.test(navigator.platform)&&navigator.maxTouchPoints>1);
let qcAppleCameraDragStop=null;
function qcCancelTouchControls(){
 qcCancelHeldThrow();
 qcMountCancelLocalCharge();qcFlightPress.touch=-Infinity;qcResetJoyForward();
 for(const stop of qcTouchCancels||[])stop();
}
function qcTouchViewportChanged(){
 if(qcHeldThrow?.source!=='mouse')qcCancelHeldThrow();
 qcResetJoyForward();
 // WebKit in Telegram frequently delivers cosmetic viewport resizes while a
 // finger is down. Keep the camera finger until release/cancel/real rotation.
 for(const stop of qcTouchCancels||[])if(stop!==qcAppleCameraDragStop)stop();
}
const qcTouchBindStop=stop=>(qcTouchCancels||=new Set()).add(stop);
function qcTouchListHas(list,id){
 for(let i=0;i<list.length;i++)if(list[i].identifier===id)return true;
 return false;
}
function qcAppleCameraSpace(){
 const vv=window.visualViewport;
 return {offsetX:vv?.offsetLeft||0,offsetY:vv?.offsetTop||0,
         scale:vv?.scale||1,landscape:canvas.clientWidth>canvas.clientHeight};
}
function drag(el,onDown,onMove,onUp,appleCamera=false){
 let id=null,last=null,epoch=-1,kind='',space=null;
 const stop=()=>{
  if(id===null)return;
  const old=id,was=kind;id=null;last=null;kind='';space=null;
  if(was==='pointer')safe(()=>{if(el.hasPointerCapture(old))el.releasePointerCapture(old)});
  onUp();
 };
 qcTouchBindStop(stop);
 if(appleCamera)qcAppleCameraDragStop=stop;
 const live=()=>qcLiveInput()&&!document.hidden;
 function begin(e,key,source){
  if(!live()||id!==null||!onDown(e))return false;
  id=key;kind=source;epoch=qcChatInputEpoch;last={x:e.clientX,y:e.clientY};
  space=appleCamera&&source==='touch'?qcAppleCameraSpace():null;
  onMove(e,0,0);
  return true;
 }
 function move(e){
  if(!live()||epoch!==qcChatInputEpoch){stop();return}
  const old=last;last={x:e.clientX,y:e.clientY};
  if(!Number.isFinite(last.x)||!Number.isFinite(last.y)){last=old;return}
  if(space){
   const prev=space;space=qcAppleCameraSpace();
   if(prev.landscape!==space.landscape){stop();return}
   // Rebase only if the coordinate space shifted, not for harmless resize events.
   if(prev.offsetX!==space.offsetX||prev.offsetY!==space.offsetY||prev.scale!==space.scale)return;
  }
  onMove(e,last.x-old.x,last.y-old.y);
 }
 el.addEventListener('touchstart',e=>{
  for(let i=0;i<e.changedTouches.length;i++){
   const t=e.changedTouches[i];
   // Materialize only the fields shared with PointerEvent.
   const p={target:t.target,clientX:t.clientX,clientY:t.clientY,pointerType:'touch'};
   if(begin(p,t.identifier,'touch')){if(e.cancelable)e.preventDefault();break}
  }
 },{passive:false});
 addEventListener('touchmove',e=>{
  if(kind!=='touch')return;
  for(let i=0;i<e.changedTouches.length;i++){
   const t=e.changedTouches[i];
   if(t.identifier===id){if(e.cancelable)e.preventDefault();move(t);break}
  }
 },{capture:true,passive:false});
 const touchEnd=e=>{
  if(kind==='touch'&&(qcTouchListHas(e.changedTouches,id)||!qcTouchListHas(e.touches,id)))stop();
 };
 addEventListener('touchend',touchEnd,true);addEventListener('touchcancel',touchEnd,true);
 el.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||!begin(e,e.pointerId,'pointer'))return;
  safe(()=>el.setPointerCapture(id));
 });
 addEventListener('pointermove',e=>{
  if(kind!=='pointer'||id!==e.pointerId)return;
  if(e.pointerType==='mouse'&&!e.buttons){stop();return}
  move(e);
 },true);
 const pointerEnd=e=>{if(kind==='pointer'&&id===e.pointerId)stop()};
 addEventListener('pointerup',pointerEnd,true);addEventListener('pointercancel',pointerEnd,true);
 el.addEventListener('lostpointercapture',pointerEnd);
}
function qcTouchHold(el,onDown,onUp){
 let id=null;
 const stop=()=>{
  if(id===null)return;
  const old=id;id=null;
  safe(()=>{if(el.hasPointerCapture(old))el.releasePointerCapture(old)});
  onUp();
 };
 qcTouchBindStop(stop);
 el.addEventListener('pointerdown',e=>{
  if(id!==null||!qcLiveInput()||document.hidden||(e.pointerType==='mouse'&&e.button!==0))return;
  id=e.pointerId;safe(()=>el.setPointerCapture(id));onDown();
 });
 const end=e=>{if(e.pointerId===id)stop()};
 addEventListener('pointerup',end,true);addEventListener('pointercancel',end,true);
 el.addEventListener('lostpointercapture',end);
}
addEventListener('orientationchange',qcCancelTouchControls);
addEventListener('qc-game-viewport-changed',qcTouchViewportChanged);
addEventListener('resize',qcTouchViewportChanged);
window.visualViewport?.addEventListener('resize',qcTouchViewportChanged);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){qcCancelTouchControls();qc14SuspendMouse();}
 else{qc14ResumeMouse();qcWorldResumePending() }
});
addEventListener('pageshow',qcWorldResumePending);

$('sprint-btn').onclick=()=>{
 if(!qcLiveInput())return;
 touchSprint=!touchSprint;
 $('sprint-btn').setAttribute('aria-pressed',String(touchSprint));haptic();
};
drag($('joy'),e=>!e.target.closest('#sprint-btn'),e=>{
 const r=$('joy').getBoundingClientRect();
 if(r.width<1||r.height<1)return;
 let x=(e.clientX-r.left-r.width/2)/(r.width*.375),y=(e.clientY-r.top-r.height/2)/(r.height*.375);const l=Math.max(1,Math.hypot(x,y));
 joy.x=x/l;joy.y=y/l;qcPressJoyForward(performance.now());$('knob').style.translate=`${joy.x*r.width*.29}px ${joy.y*r.height*.29}px`;
},()=>{joy.x=joy.y=0;qcJoyForwardPressed=qcJoyForwardSwim=false;$('knob').style.translate=''});
drag(canvas,e=>touch&&e.pointerType!=='mouse',(e,x,y)=>look(x,y,.006),()=>{},qcAppleTouch);
// WKWebView may interpret the second finger as pinch/rotate even though both
// surfaces use touch-action:none. Suppress these proprietary events in play.
if(qcAppleTouch)for(const type of ['gesturestart','gesturechange']){
 document.addEventListener(type,e=>{
  if(qcLiveInput()&&(e.target===canvas||e.target===$('joy')||e.target===document||e.target===document.body)&&e.cancelable)e.preventDefault();
 },{passive:false});
}
qcTouchHold($('jump'),()=>{qcPressFlight('touch',performance.now());jumping=true;haptic()},()=>{jumping=false});
const qcChatDrop=$('drop-btn');
bindTapHold(qcChatDrop,all=>dropHeldItem(all));
const qcChatDropDown=qcChatDrop.onpointerdown,qcChatDropClick=qcChatDrop.onclick;
let qcChatDropEpoch=-1;
qcChatDrop.onpointerdown=e=>{qcChatDropEpoch=qcChatInputEpoch;if(qcLiveInput())qcChatDropDown(e);else qcChatDrop.onpointercancel()};
qcChatDrop.onclick=e=>{if(qcLiveInput()&&(e.detail===0||qcChatDropEpoch===qcChatInputEpoch))qcChatDropClick(e)};
function qcCancelChatDrop(){qcChatDrop.onpointercancel()}
/* The debug outlines use the same targeting bounds as aimMob and radius as item pickup. */
const QC_DROP_PICKUP_RADIUS=1.65;
let qcShowEntityBounds=false,qcEntityLines=null;
function qcMobTargetBounds(m,box){
 const shape=QC_TYPES[m.qcType],w=shape?.r??(m.fish?.32:m.hostile?.32:.46),h=shape?.h??(m.fish?.38:m.hostile?1.77:m.kind==='chicken'?.65:1.05);
 const scale=qcMobAgeScale(m);
 if(m.kind==='villager'&&m.qcVillageSleeping){
  const dx=-Math.sin(m.yaw)*1.83*scale,dz=-Math.cos(m.yaw)*1.83*scale,r=.27*scale;
  box.min.set(m.x+Math.min(0,dx)-r,m.y-.20*scale,m.z+Math.min(0,dz)-r);
  box.max.set(m.x+Math.max(0,dx)+r,m.y+.28*scale,m.z+Math.max(0,dz)+r);return box;
 }
 if(m.qcSwimmer){const r=.57*scale;box.min.set(m.x-r,m.y-.06,m.z-r);box.max.set(m.x+r,m.y+.76*scale,m.z+r);return box}
 box.min.set(m.x-w*scale,m.y-(m.fish?.15:0),m.z-w*scale);box.max.set(m.x+w*scale,m.y+h*scale,m.z+w*scale);return box;
}
const qcBoundsScratch=new THREE.Box3(),qcBoundsEye=new THREE.Vector3(),qcBoundsDirection=new THREE.Vector3();
const QC_BOUNDS_CIRCLE=20,qcBoundsRingX=new Float32Array(QC_BOUNDS_CIRCLE+1),qcBoundsRingY=new Float32Array(QC_BOUNDS_CIRCLE+1);
for(let i=0;i<=QC_BOUNDS_CIRCLE;i++){
 const angle=Math.PI*2*i/QC_BOUNDS_CIRCLE;qcBoundsRingX[i]=Math.cos(angle);qcBoundsRingY[i]=Math.sin(angle);
}
const qcBoundsCorners=new Float32Array(24),QC_BOUNDS_EDGES=new Uint8Array([0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7]);
function qcUpdateEntityBounds(show){
 if(qcEntityLines)qcEntityLines.visible=show&&qcShowEntityBounds;
 if(!show||!qcShowEntityBounds)return;
 const replicaCount=typeof qc15NetBolts==='undefined'?0:qc15NetBolts.size;
 const projectiles=shots.length+qcPearls.length+qcSplashShots.length+qcTridentShots.length+qcMobShots.length+qcStuckBolts.length+replicaCount;
 const n=(1+mobs.length+projectiles)*30+(drops.length+falling.length)*24+(drops.length+qcTransportCarts.size)*QC_BOUNDS_CIRCLE*6+
  (qcBoats.length+qcCrystals.length+qcArmorStands.size*(1+qcStandHandBoxes.length))*24+qcFrames.size*8;
 if(!qcEntityLines||qcEntityLines.geometry.getAttribute('position').count<n){
  if(qcEntityLines){scene.remove(qcEntityLines);qcEntityLines.geometry.dispose();qcEntityLines.material.dispose()}
  const count=2**Math.ceil(Math.log2(Math.max(512,n))),geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage));
  qcEntityLines=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({vertexColors:true,fog:false,transparent:true,opacity:.85,depthWrite:false}));
  qcEntityLines.frustumCulled=false;scene.add(qcEntityLines);
 }
 const geo=qcEntityLines.geometry,points=geo.getAttribute('position'),colors=geo.getAttribute('color');
 let v=0;
 const line=(x,y,z,a,b,c,r,g,blue)=>{points.setXYZ(v,x,y,z);colors.setXYZ(v++,r,g,blue);points.setXYZ(v,a,b,c);colors.setXYZ(v++,r,g,blue)};
 const box=(x,y,z,a,b,c,r,g,blue)=>{
  for(const yy of [y,b]){
   line(x,yy,z,a,yy,z,r,g,blue);line(a,yy,z,a,yy,c,r,g,blue);
   line(a,yy,c,x,yy,c,r,g,blue);line(x,yy,c,x,yy,z,r,g,blue);
  }
  for(const xx of [x,a])for(const zz of [z,c])line(xx,y,zz,xx,b,zz,r,g,blue);
 };
 const gaze=(x,y,z,dx,dy,dz,len)=>{
  const X=x+dx*len,Y=y+dy*len,Z=z+dz*len,h=Math.hypot(dx,dz);
  const sideX=h>.001?dz/h:1,sideZ=h>.001?-dx/h:0;
  line(x,y,z,X,Y,Z,.22,.62,1);
  for(const side of [-1,1])line(X,Y,Z,X-dx*.21+side*sideX*.11,Y-dy*.21,Z-dz*.21+side*sideZ*.11,.22,.62,1);
 };
 box(P.x-.3,P.y,P.z-.3,P.x+.3,P.y+playerHeight(),P.z+.3,1,.9,.36);
 const eye=qcEyeOrigin(qcBoundsEye),aim=qcEyeDirection(qcBoundsDirection);
 gaze(eye.x,eye.y,eye.z,aim.x,aim.y,aim.z,1.85);
 for(const m of mobs){
  if(m.dead>0||Math.hypot(m.x-P.x,m.z-P.z)>cfg.dist+12)continue;
  const {min,max}=qcMobTargetBounds(m,qcBoundsScratch);
  box(min.x,min.y,min.z,max.x,max.y,max.z,.35,1,.70);
  const yaw=Number.isFinite(m.yaw)?m.yaw:(m.mesh?.rotation.y||0);
  const y=m.qcType==='enderman'?m.y+2.24*qcMobAgeScale(m):mix(min.y,max.y,m.fish?.55:.85);
  gaze(m.x,y,m.z,Math.sin(yaw),0,Math.cos(yaw),1.25);
 }
 const limit=(cfg.dist+12)**2,isNear=(x,z)=>(x-P.x)**2+(z-P.z)**2<=limit;
 const sphere=(x,y,z,r,red,g,b)=>{
  // Match the spherical pick/pickup tests; shared sine/cosine tables avoid
  // doing trig work for every item and cart on every debug frame.
  for(let i=0;i<QC_BOUNDS_CIRCLE;i++){
   const p=qcBoundsRingX[i]*r,q=qcBoundsRingY[i]*r,u=qcBoundsRingX[i+1]*r,w=qcBoundsRingY[i+1]*r;
   line(x+p,y+q,z,x+u,y+w,z,red,g,b);
   line(x+p,y,z+q,x+u,y,z+w,red,g,b);
   line(x,y+p,z+q,x,y+u,z+w,red,g,b);
  }
 };
 const meshBounds=(mesh,r,g,blue)=>{
  if(!mesh||!isNear(mesh.position.x,mesh.position.z))return false;
  const bounds=qcBoundsScratch.setFromObject(mesh);if(bounds.isEmpty())return false;
  const {min,max}=bounds,pad=.021;
  box(min.x-pad,min.y-pad,min.z-pad,max.x+pad,max.y+pad,max.z+pad,r,g,blue);return true;
 };
 const projectile=(mesh,velocity)=>{
  if(!meshBounds(mesh,.92,.55,1)||!velocity)return;
  const len=Math.hypot(velocity.x,velocity.y,velocity.z);if(!(len>.001))return;
  const p=mesh.position;
  gaze(p.x,p.y,p.z,velocity.x/len,velocity.y/len,velocity.z/len,.52);
 };
 for(const q of shots)projectile(q.m,q.v);
 for(const q of qcPearls)projectile(q.mesh,q.v);
 for(const q of qcSplashShots)projectile(q.mesh,q.v);
 for(const q of qcTridentShots)projectile(q.m,q.v);
 for(const q of qcMobShots)projectile(q.mesh,q.v);
 for(const q of qcStuckBolts)projectile(q.mesh);
 if(typeof qc15NetBolts!=='undefined')for(const mesh of qc15NetBolts.values())projectile(mesh);
 for(const f of falling)meshBounds(f.m,1,.57,.26);
 for(const d of drops)if(isNear(d.x,d.z)){
  sphere(d.x,d.y,d.z,QC_DROP_PICKUP_RADIUS,1,.75,.29);
  meshBounds(d.m,1,.9,.56);
 }
 const orientedBox=(x,y,z,s,c,minX,minY,minZ,maxX,maxY,maxZ,red,g,blue)=>{
  const q=qcBoundsCorners;
  for(let i=0;i<8;i++){
   const u=(i%4===1||i%4===2)?maxX:minX,w=i%4>=2?maxZ:minZ,j=i*3;
   q[j]=x+u*c+w*s;q[j+1]=y+(i<4?minY:maxY);q[j+2]=z-u*s+w*c;
  }
  for(let i=0;i<QC_BOUNDS_EDGES.length;i+=2){
   const a=QC_BOUNDS_EDGES[i]*3,j=QC_BOUNDS_EDGES[i+1]*3;
   line(q[a],q[a+1],q[a+2],q[j],q[j+1],q[j+2],red,g,blue);
  }
 };
 for(const stand of qcArmorStands.values()){
  const [x,y,z]=stand.p;if(!isNear(x,z))continue;
  const s=Math.sin(stand.yaw),c=Math.cos(stand.yaw),{min,max}=qcStandBounds;
  orientedBox(x,y,z,s,c,min.x,min.y,min.z,max.x,max.y,max.z,.98,.47,.28);
  for(const {min,max} of qcStandHandBoxes)
   orientedBox(x,y,z,s,c,min.x,min.y,min.z,max.x,max.y,max.z,1,.68,.40);
 }
 for(const b of qcBoats)if(isNear(b.x,b.z))orientedBox(b.x,b.y,b.z,Math.sin(b.yaw),Math.cos(b.yaw),
  -QC_BOAT_HALF_W,QC_BOAT_PICK_MIN_Y,-QC_BOAT_HALF_L,QC_BOAT_HALF_W,QC_BOAT_H,QC_BOAT_HALF_L,.29,.88,1);
 for(const [key,row] of qcFrames){
  const pos=qcFrameMeshes.get(key)?.position;
  if(!pos||!isNear(pos.x,pos.z))continue;
  const [axis,side]=QC_FRAME_AXES[row.face],r=QC_FRAME_AIM_RADIUS,at=side*QC_FRAME_AIM_OFFSET;
  const x=pos.x,y=pos.y,z=pos.z,red=.96,g=.43,b=.86;
  if(axis===0){
   line(x+at,y-r,z-r,x+at,y+r,z-r,red,g,b);line(x+at,y+r,z-r,x+at,y+r,z+r,red,g,b);
   line(x+at,y+r,z+r,x+at,y-r,z+r,red,g,b);line(x+at,y-r,z+r,x+at,y-r,z-r,red,g,b);
  }else if(axis===1){
   line(x-r,y+at,z-r,x+r,y+at,z-r,red,g,b);line(x+r,y+at,z-r,x+r,y+at,z+r,red,g,b);
   line(x+r,y+at,z+r,x-r,y+at,z+r,red,g,b);line(x-r,y+at,z+r,x-r,y+at,z-r,red,g,b);
  }else{
   line(x-r,y-r,z+at,x+r,y-r,z+at,red,g,b);line(x+r,y-r,z+at,x+r,y+r,z+at,red,g,b);
   line(x+r,y+r,z+at,x-r,y+r,z+at,red,g,b);line(x-r,y+r,z+at,x-r,y-r,z+at,red,g,b);
  }
 }
 for(const cart of qcTransportCarts.values()){
  const [x,y,z]=cart.pos;if(isNear(x,z))sphere(x,y+QC_CART_TARGET_HEIGHT,z,QC_CART_TARGET_RADIUS,.72,.88,.96);
 }
 for(const crystal of qcCrystals){
  const [x,y,z]=crystal.p;if(!isNear(x,z))continue;
  const r=QC_CRYSTAL_MELEE_HALF;
  box(x+.5-r,y+QC_CRYSTAL_MELEE_MIN_Y,z+.5-r,x+.5+r,y+QC_CRYSTAL_MELEE_MAX_Y,z+.5+r,.74,.43,1);
 }
 geo.setDrawRange(0,v);points.needsUpdate=colors.needsUpdate=true;
}

function aimMob(maxDist,accept=()=>true){
 const dir=qcEyeDirection(),origin=qcEyeOrigin(),r=new THREE.Ray(origin,dir),point=new THREE.Vector3();
 const low=new THREE.Vector3(),high=new THREE.Vector3(),bounds=new THREE.Box3(low,high);
 let best=null,distance=maxDist;
 for(const m of mobs){
  if(m.dead>0||!accept(m))continue;
  qcMobTargetBounds(m,bounds);
  if(r.intersectBox(bounds,point)){const d=point.distanceTo(origin);if(d<distance){best=m;distance=d}}
 }
 return best;
}
function pickedEgg(m){
 if(m.qcCharged&&(m.creeper||m.kind==='creeper'))return QC_CHARGED_CREEPER_EGG;
 if(qcIsDrowned(m))return m.kind==='skeleton'?QC_DROWNED_SKELETON_EGG:QC_DROWNED_EGG;
 if(m.placedEgg)return m.placedEgg;
 const prefix=m.biomeVariant==='Winter'?'snow:':m.biomeVariant==='Swamp'?'swamp:':m.biomeVariant==='Desert'?'desert:':'';
 return EGG_ID.get(prefix+m.kind)||EGG_ID.get(m.kind);
}
function pickBlock(){
 if(qcChatOpen()||gameMode==='spectator')return;
 const creative=gameMode==='creative',h=ray(false,creative&&qcIsLightTool(hotbar[activeSlot]),false,creative),target=qcFrameAt(Math.min(h?.dist??6,6));
 const limit=target?.[2]??h?.dist??6,boatHit={},cartHit={};
 const boat=creative?qcAimBoat(limit,boatHit):null,cart=creative?qcTransportAim(limit,cartHit):null;
 const vehicle=boat&&(!cart||boatHit.dist<cartHit.dist)?boat:cart;
 const vehicleDist=vehicle===boat?boatHit.dist:cartHit.dist;
 const m=creative&&![236,239].includes(get(...(h?.c||[-1,-1,-1])))?aimMob(Math.min(limit,vehicleDist??limit)):null;
 const light=h?.light?QC_LIGHT_BASE+qcLightRows.get(idx(...h.c)).level:0;
 const block=h?get(...h.c):0,egg=m?pickedEgg(m):0;
 const stand=creative?qcStandAim(Math.min(limit,vehicleDist??limit)):null;
 const id=light||(stand?QC_ARMOR_STAND:0)||egg||vehicle?.id||(target?(target[1].item||qcFrameItemOf(target[1])):
  creative&&isLava(block)?LAVA_SOURCE:h?(qcDoubleSlabAt(h.c)||(block===48||block===116)&&qcBedColors.get(idx(...h.c))||canonical(block)):0);
 if(!validItem(id)||gameMode==='survival'&&(qcCreativeOnly(id)||!(P.inv[id]>0)))return;
 let slot=hotbar.slice(0,qcVisibleSlots()).indexOf(id);
 if(slot<0){
  // Favor the nearest empty hotbar slot over replacing a held item.
  // For equally close choices, select the slot to the right first.
  slot=activeSlot;
  if(hotbar[activeSlot])for(let d=1;d<qcVisibleSlots();d++){
   const right=activeSlot+d,left=activeSlot-d;
   if(right<qcVisibleSlots()&&!hotbar[right]){slot=right;break}
   if(left>=0&&!hotbar[left]){slot=left;break}
  }
 }
 const index=hotbar[slot]===id?(qcHotStackRefs[slot]?.[1]??0):0;
 if(creative&&!P.inv[id]&&!qcInventoryRoom(id)){qcInventoryFull();return}
 if(qc15Action('select',{slot,id,index,pick:true}))return;
 if(creative&&!P.inv[id]&&!qcCreativeAcquire(id,1))return;
 if(hotbar[slot]!==id&&!qcSetHotStack(slot,id,index))return;
 activeSlot=slot;
 dirty=true;renderBar();if(egg||target||vehicle){save();haptic()}showItemName(id);
}
$('pick-btn').onpointerdown=pickBlock;
qcTouchHold($('crouch-btn'),()=>{pressSneak(performance.now());touchCrouch=true},()=>{touchCrouch=false;releaseSneak()});
addEventListener('blur',()=>{
 // A key or touch may be released outside the tab; never retain it on returning.
 if(!qcDesktopPointer||qc14MouseSuspended)resetControls();else qc14SuspendMouse();
});
addEventListener('focus',qc14ResumeMouse);
addEventListener('pageshow',qc14ResumeMouse);
 document.addEventListener('pointercancel',e=>{
  qcCancelHeldFood(e.pointerType==='mouse'?'mouse':e.pointerId);qcCancelHeldThrow(e.pointerType==='mouse'?'mouse':e.pointerId);qcShieldRelease(e.pointerId);if(e.pointerType==='mouse'){qcShieldRelease('mouse');qcBowCancel();qcTridentCancel();mining=false;qcHeldBlock=0}
 });
qcTouchHold($('break'),()=>{mining=true;creativeMineT=0;act(false)},()=>{mining=false});
addEventListener('mouseup',e=>{if(e.sourceCapabilities?.firesTouchEvents)return;if(e.button===0)mining=false;if(e.button===2){qcCancelHeldFood('mouse');qcCancelHeldThrow('mouse');qcHeldBlock=0;qcShieldRelease('mouse');qcTridentRelease("mouse");qcBowRelease("mouse")}});
addEventListener('pointercancel',e=>{if(qcBowDraw?.source===e.pointerId||qcBowDraw?.source==='mouse'&&e.pointerType==='mouse')qcBowCancel()});
$('place').onpointerdown=e=>{
 if(!qcLiveInput())return;
 qcUsePress(e.pointerId,()=>safe(()=>e.currentTarget.setPointerCapture(e.pointerId)));
};
addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'||e.button===2){const source=e.pointerType==='mouse'?'mouse':e.pointerId;qcCancelHeldFood(source);qcCancelHeldThrow(source);}qcShieldRelease(e.pointerId);qcTridentRelease(e.pointerId);qcBowRelease(e.pointerId)},true);
$('place').onlostpointercapture=e=>{qcCancelHeldFood(e.pointerId);qcCancelHeldThrow(e.pointerId);qcShieldRelease(e.pointerId);if(qcTridentDraw?.source===e.pointerId)qcTridentCancel();if(qcBowDraw?.source===e.pointerId)qcBowCancel()};
addEventListener('pointercancel',e=>{if(qcTridentDraw?.source===e.pointerId)qcTridentCancel()});

/* First-person arm and held-item overlay, rendered independently of world depth. */
const handScene=new THREE.Scene(),handCam=new THREE.PerspectiveCamera(58,1,.03,8);
const handRoot=new THREE.Group(),armGroup=new THREE.Group(),heldPivot=new THREE.Group();
handScene.add(handRoot);handRoot.add(armGroup,heldPivot);
/* Full-height original pixel skins; game profile data stays in this browser. */
const QC_SKIN_KEY='qc_player_skin',QC_SKIN_MAX=100*1024;
let qcSkinImage=null,qcSkinEpoch=0,qc15SkinId='explorer';
const qc15SkinLabels={
 explorer:['Explorer','Путешественник','Мандрівник','Explorador'],
 ranger:['Ranger','Лесник','Лісник','Guardabosques'],
 miner:['Miner','Шахтёр','Шахтар','Minero'],
 diver:['Diver','Водолаз','Водолаз','Buzo']
};
const qc15SkinPalettes={
 ranger:['#302619','#533421','#936041','#be8b5c','#79512b','#415c36','#283d24','#668751','#c99d54','#836532','#202d20'],
 miner:['#342828','#6f4636','#ab6649','#d59563','#974e38','#6a5149','#323540','#977461','#dfaa46','#a46b30','#302c32'],
 diver:['#182b3f','#513938','#744637','#b77b65','#734c45','#26677b','#173b5c','#419baf','#f37f44','#ae472a','#192d49']
};
const qc15SelectedSkinId=()=>Object.hasOwn(qc15SkinLabels,qc15SkinId)?qc15SkinId:'explorer';
function qc15BuiltInSkin(id){
 return qcDefaultSkin(Object.hasOwn(qc15SkinLabels,id)?id:'explorer');
}
function qc15DrawSkinHead(canvas,id){
 const img=qc15BuiltInSkin(id),ctx=canvas.getContext('2d');
 ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,canvas.width,canvas.height);
 qcSkinLayer(ctx,img,[8,8,8,8],[40,8],0,0,canvas.width,canvas.height);
}
function qc15SkinPresets(){
 const panel=$('qc15-skin-presets');panel.setAttribute('aria-label',qc13Text('Standard skins','Стандартные скины','Стандартні скіни','Aspectos predeterminados'));
 for(const [id,labels] of Object.entries(qc15SkinLabels)){
  let b=panel.querySelector('[data-skin="'+id+'"]');
  if(!b){
   b=document.createElement('button');b.type='button';b.dataset.skin=id;
   const head=qcSkinNew(16,16);head.setAttribute('aria-hidden','true');
   b.append(head,document.createElement('span'));qc15DrawSkinHead(head,id);
   b.onclick=()=>qc15ChooseSkin(id);panel.append(b);
  }
  b.lastElementChild.textContent=qc13Text(...labels);
  b.setAttribute('aria-pressed',String(id===qc15SkinId));
 }
}
function qc15ChooseSkin(id){
 if(!Object.hasOwn(qc15SkinLabels,id))return;
 qcSkinEpoch++;qc15SkinId=id;qcApplySkin(qc15BuiltInSkin(id));
 qcSkinLanguage.status=store(QC_SKIN_KEY,'builtin:'+id)?'saved':'volatile';qcSkinLanguage();
}
const qcSkinNew=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const qcSkinArm=new THREE.Mesh(new THREE.BoxGeometry(.19,.524,.18),Array.from({length:6},()=>new THREE.MeshBasicMaterial({color:0xffffff})));
qcSkinArm.position.set(.06,-.092,.02);armGroup.add(qcSkinArm);
function qcSkinLanguage(){
 const labels=qc13Text(
  ['Player skin','Choose PNG','Reset skin','64×64 or 64×32 PNG. Stored on this device.','Avatar preview','Armor','Skin saved on this device.','Choose a valid 64×64 or 64×32 PNG under 100 KB.','Skin changed for this session; local storage is unavailable.'],
  ['Скин игрока','Выбрать PNG','Сбросить скин','PNG 64×64 или 64×32. Хранится на этом устройстве.','Предпросмотр персонажа','Броня','Скин сохранён на этом устройстве.','Выбери файл PNG 64×64 или 64×32 размером до 100 КБ.','Скин изменён до конца сессии: локальное хранилище недоступно.'],
  ['Скін гравця','Вибрати PNG','Скинути скін','PNG 64×64 або 64×32. Зберігається на цьому пристрої.','Перегляд персонажа','Броня','Скін збережено на цьому пристрої.','Вибери PNG 64×64 або 64×32 розміром до 100 КБ.','Скін змінено до кінця сеансу: локальне сховище недоступне.'],
  ['Aspecto del jugador','Elegir PNG','Restaurar aspecto','PNG de 64×64 o 64×32. Se guarda en este dispositivo.','Vista previa del personaje','Armadura','Aspecto guardado en este dispositivo.','Elige un PNG válido de 64×64 o 64×32 de hasta 100 KB.','Aspecto cambiado solo para esta sesión: no hay almacenamiento local.']);
 for(const [i,id] of ['qc-skin-label','qc-skin-import','qc-skin-reset','qc-skin-format'].entries())$(id).textContent=labels[i];
 for(const id of ['qc-skin-preview','qc-armor-avatar'])$(id).setAttribute('aria-label',labels[4]);
 $('qc-armor-heading').textContent=labels[5];
 $('qc-skin-example').textContent=qc13Text('Download example skin','Скачать пример скина','Завантажити приклад скіна','Descargar ejemplo de aspecto');
 $('qc-skin-status').textContent=labels[{saved:6,bad:7,volatile:8}[qcSkinLanguage.status]]||'';if(qc15SkinPresets.ready)qc15SkinPresets();
}
function qcPaintPresetHead(id,p,palette){
 const [ink,hair,skin,light,shade,coat,edge,stripe,scarf,scarfDark]=palette;
 const side=(x,c)=>p(x,8,8,8,c),face=(x,y,w,h,c)=>p(8+x,8+y,w,h,c);
 const stripes=(x,y,ys,c)=>{for(const offset of ys)p(x,y+offset,8,1,c)};
 // The head UV atlas has a top/underside row and four independent side faces.
 p(8,0,8,8,hair);p(16,0,8,8,shade);
 side(0,skin);side(8,light);side(16,skin);side(24,hair);
 p(0,8,8,3,hair);p(16,8,8,3,hair);p(0,13,3,3,hair);p(21,13,3,3,hair);
 p(4,11,2,4,shade);p(18,11,2,4,shade);p(4,12,1,2,light);p(19,12,1,2,light);
 p(26,13,4,1,ink);p(24,15,8,1,shade);
 face(0,0,8,2,hair);face(0,2,1,2,hair);face(7,1,1,3,hair);
 face(1,3,2,1,ink);face(5,3,2,1,ink);face(3,6,2,1,shade);face(0,7,8,1,skin);
 if(id==='ranger'){
  p(8,0,8,8,edge);p(9,1,6,3,coat);p(11,0,2,8,stripe);
  for(const x of [0,16,24]){side(x,edge);p(x+1,9,6,5,coat);p(x,15,8,1,ink)}
  face(0,0,8,2,coat);face(0,1,1,6,edge);face(7,1,1,6,edge);face(2,0,4,1,stripe);
  p(2,9,2,1,stripe);p(19,10,4,1,stripe);p(27,9,2,6,edge);
 }else if(id==='miner'){
  p(8,0,8,8,scarf);p(11,0,2,8,stripe);p(9,1,1,5,scarfDark);
  for(const x of [0,8,16,24]){p(x,8,8,2,scarf);p(x,10,8,1,scarfDark)}
  face(2,0,4,2,ink);face(3,0,2,1,'#fff0a9');face(1,3,2,1,ink);face(5,3,2,1,ink);
  p(25,11,6,3,hair);p(25,14,6,1,ink);
 }else if(id==='diver'){
  p(8,0,8,8,coat);p(16,0,8,8,edge);p(11,1,2,6,stripe);
  for(const x of [0,8,16,24]){side(x,coat);stripes(x,8,[0,7],edge);p(x+1,9,1,6,stripe)}
  face(1,2,6,4,ink);face(2,3,4,2,'#8ddae1');face(4,3,2,1,'#e3fbff');face(3,6,2,1,scarf);
  p(2,10,4,4,edge);p(18,10,4,4,edge);p(3,11,2,2,scarf);p(19,11,2,2,scarf);
  p(26,10,4,4,edge);p(27,11,2,2,stripe);
 }else{
  p(9,1,5,1,'#62415f');p(10,2,4,1,'#52324f');
  face(0,0,2,1,'#62415f');face(2,1,3,1,'#52324f');face(6,2,2,1,'#62415f');
  face(2,3,1,1,'#e3b893');face(6,3,1,1,'#e3b893');
 }
}
function qcDefaultSkin(id='explorer'){
 const image=qcSkinNew(64,64),c=image.getContext('2d'),p=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const palette=qc15SkinPalettes[id]||['#282039','#392644','#ac745d','#cf9270','#874e4b','#57446e','#382a54','#8065a0','#43b3aa','#227574','#332d48'];
 const [,,skin,light,,coat,edge,stripe,scarf,scarfDark,boot]=palette;
 qcPaintPresetHead(id,p,palette);
 p(0,16,16,16,edge);p(16,16,24,16,coat);p(40,16,16,16,coat);p(16,48,16,16,edge);p(32,48,16,16,coat);
 for(const [x,y] of [[44,20],[36,52]]){
  p(x,y,4,2,stripe);p(x,y+7,4,2,stripe);p(x,y+9,4,3,light);p(x,y+11,4,1,skin);
 }
 p(40,29,16,3,skin);p(32,61,16,3,skin);p(44,29,4,2,light);p(36,61,4,2,light);
 p(20,20,8,2,scarf);p(16,20,4,2,scarfDark);p(27,22,1,5,scarf);p(26,26,2,1,scarfDark);
 p(20,22,1,10,stripe);p(21,30,6,2,edge);p(23,25,1,1,'#f3bd77');p(24,28,1,1,'#f3bd77');
 p(4,20,4,7,'#55516b');p(20,52,4,7,'#55516b');p(0,27,16,5,boot);p(16,59,16,5,boot);
 p(4,28,4,1,'#7c7491');p(20,60,4,1,'#7c7491');
 p(32,20,8,2,scarfDark);p(32,20,3,1,scarf);p(35,22,2,6,edge);
 p(22,26,4,1,stripe);p(22,27,1,2,stripe);p(24,26,1,1,'#f3bd77');
 for(const [x,y] of [[40,24],[32,56]]){p(x,y,4,2,edge);p(x+1,y,2,1,stripe)}
 p(5,25,2,2,'#625b77');p(21,57,2,2,'#625b77');
 // Raised cuffs and a small jacket accent; the rest of the overlay stays transparent.
 p(44,43,4,1,stripe);p(52,59,4,1,stripe);
 p(21,36,6,1,scarf);p(4,44,4,1,edge);p(4,60,4,1,edge);
 if(id==='ranger'){
  for(let k=0;k<7;k++)p(21+k,21+k,1,2,scarfDark);
  p(25,25,2,2,scarf);p(23,28,3,2,edge);
 }else if(id==='miner'){
  p(21,22,1,8,scarf);p(26,22,1,8,scarf);p(22,26,4,4,edge);p(22,26,4,1,stripe);
 }else if(id==='diver'){
  p(22,24,4,4,edge);p(23,25,2,2,scarf);p(34,22,4,7,stripe);
 }
 return image;
}
function qcSkinLayer(c,img,rect,over,dx,dy,w,h,reverse=false){
 const [x,y,rw,rh]=rect;
 c.save();if(reverse){c.translate(dx+w,0);c.scale(-1,1);dx=0}
 c.drawImage(img,x,y,rw,rh,dx,dy,w,h);
 if(over)c.drawImage(img,over[0],over[1],rw,rh,dx,dy,w,h);
 c.restore();
}
const qcSkinWidths=new WeakMap();
function qcSkinSlim(img){
 if(img.height!==64)return false;
 if(qcSkinWidths.has(img))return qcSkinWidths.get(img);
 const c=img.getContext('2d'),region=(x,y,w,h)=>c.getImageData(x,y,w,h).data;
 const alpha=(data)=>data.some((v,i)=>i%4===3&&v>0);
 const slim=!alpha(region(54,20,2,12))&&!alpha(region(46,52,2,12))&&alpha(region(44,20,3,12))&&alpha(region(36,52,3,12));
 qcSkinWidths.set(img,slim);return slim;
}
function qcDrawSkinAvatar(canvas,equipped=false){
 if(!qcSkinImage)return;
 const c=canvas.getContext('2d'),modern=qcSkinImage.height===64,arm=qcSkinSlim(qcSkinImage)?3:4;
 c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);c.save();c.scale(canvas.width/64,canvas.height/96);
 const layer=(r,o,x,y,w,h,flip)=>qcSkinLayer(c,qcSkinImage,r,modern||r[1]===8?o:null,x,y,w,h,flip);
 layer([8,8,8,8],[40,8],20,0,24,24);
 layer([20,20,8,12],[20,36],20,24,24,36);
 layer([44,20,arm,12],[44,36],20-3*arm,24,3*arm,36);
 layer(modern?[36,52,arm,12]:[44,20,arm,12],[52,52],44,24,3*arm,36,!modern);
 layer([4,20,4,12],[4,36],20,60,12,36);
 layer(modern?[20,52,4,12]:[4,20,4,12],[4,52],32,60,12,36,!modern);
 if(equipped){
  const parts=[[19,0,26,9],[20,25,24,12],[20,60,24,15],[20,84,24,12]];
  for(const id of Object.keys(P.armor||{})){
   const slot=QC_GEAR_ARMOR.get(+id)?.slot;if(slot===undefined)continue;
   if(+id===QC_CARVED_PUMPKIN){
    c.globalAlpha=1;c.drawImage(atlas,qcFruitFacings.get(QC_CARVED_PUMPKIN).face*16,0,16,16,19,0,26,24);continue;
   }
   if(typeof qcTrophyHead==='function'&&qcTrophyHead(id)){c.globalAlpha=1;c.drawImage(qcMakeItemIcon(+id),14,-1,36,29);continue;}
   const [x,y,w,h]=parts[slot],color=qc14ArmorPalette(+id)[0];
   c.globalAlpha=.88;c.fillStyle=new THREE.Color(color).getStyle();c.fillRect(x,y,w,h);
   c.globalAlpha=.5;c.fillStyle='#fff';c.fillRect(x,y,w,2);
  }
 }
 c.restore();
}
function qcApplySkin(img){
 qcSkinImage=img;
 qcApplySkinPart(img,qcSkinArm,[40,16,4,12,4],[40,32],null,null,true,qcSkinSlim(img));
 qcApplyWorldAvatarSkin(img);qcDrawSkinAvatar($('qc-skin-preview'));qcDrawSkinAvatar($('qc-armor-avatar'),true);window.dispatchEvent(new CustomEvent('qc15-skin-change',{detail:qc15SelectedSkinId()}));
}
function qcRenderArmorRack(show){
 const rack=$('qc-armor-rack');rack.classList.toggle('hide',!show);
 if(!show)return;
 qcDrawSkinAvatar($('qc-armor-avatar'),true);
 const slots=$('qc-armor-slots'),names=qc13Text(['Helmet','Chestplate','Leggings','Boots'],['Шлем','Нагрудник','Поножи','Ботинки'],['Шолом','Нагрудник','Поножі','Чоботи'],['Casco','Peto','Grebas','Botas']);
 const empty=qc13Text('Empty','Пусто','Порожньо','Vacío'),active=hotbar[activeSlot];slots.replaceChildren();
 for(const [slot,name] of names.entries()){
  const id=Number(Object.keys(P.armor||{}).find(id=>QC_GEAR_ARMOR.get(+id)?.slot===slot));
  const b=document.createElement('button');b.type='button';b.className='qc-armor-slot';b.dataset.slot=slot;
  const equipActive=QC_GEAR_ARMOR.get(active)?.slot===slot&&P.inv[active]>0;
  if(id){
   b.title=tr().items[id]||name;b.append(qcCauldronDyeIcon(id,qcArmorWear[id]));qcDurabilityIndicator(b,id,qcArmorWear[id]);qcBindGearTooltip(b,id,qcArmorWear[id]);
  }else{
   b.title=name+' · '+(equipActive?tr().items[active]:empty);b.textContent=['⛑','🛡','👖','🥾'][slot];
   if(!equipActive)b.setAttribute('aria-disabled','true');
  }
  b.setAttribute('aria-label',b.title);
  b.onclick=()=>{
   if(id){
    qcArmorUnequip(id);
    if(gameMode==='creative'){ownedOnly=true;$('inv-search').value=''}
   }else if(equipActive)qcArmorEquip(active);
   else return;
   save();sfx('craft');openInv(false);
   if(id&&gameMode==='creative')$('inv-grid').querySelector('.qc-picked')?.scrollIntoView({block:'nearest'});
  };
  qcBindInvSource(b,id,'armor',slot);slots.append(b);
 }
}
function qcDecodeSkin(blob){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(blob),img=new Image();
  img.onload=()=>{URL.revokeObjectURL(url);if(img.width!==64||![32,64].includes(img.height)){reject(Error('skin dimensions'));return}
   const c=qcSkinNew(img.width,img.height);c.getContext('2d').drawImage(img,0,0);resolve(c)};
  img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('skin PNG'))};img.src=url;
 });
}
async function qcImportSkin(file){
 const epoch=++qcSkinEpoch;
 try{
  if(!file||file.size>QC_SKIN_MAX||file.size<33)throw Error('skin size');
  const h=new DataView(await file.slice(0,24).arrayBuffer());
  if(h.getUint32(0)!==0x89504e47||h.getUint32(4)!==0x0d0a1a0a||h.getUint32(8)!==13||h.getUint32(12)!==0x49484452||h.getUint32(16)!==64||![32,64].includes(h.getUint32(20)))throw Error('skin PNG');
  const img=await qcDecodeSkin(file);if(epoch!==qcSkinEpoch)return false;
  qc15SkinId='custom';qcApplySkin(img);qcSkinLanguage.status=store(QC_SKIN_KEY,img.toDataURL('image/png'))?'saved':'volatile';qcSkinLanguage();return true;
 }catch{if(epoch===qcSkinEpoch){qcSkinLanguage.status='bad';qcSkinLanguage()}return false}
}
$('qc-skin-import').onclick=()=>$('qc-skin-file').click();
$('qc-skin-example').onclick=()=>{
 const a=document.createElement('a');a.download='Qubecraft-example-skin.png';
 a.href=qcDefaultSkin().toDataURL('image/png');a.click();
};
$('qc-skin-file').onchange=e=>{const file=e.target.files?.[0];e.target.value='';if(file)qcImportSkin(file)};
$('qc-skin-reset').onclick=()=>{
 qcSkinEpoch++;qc15SkinId='explorer';safe(()=>localStorage.removeItem(QC_SKIN_KEY));qcSkinLanguage.status='';qcApplySkin(qcDefaultSkin());qcSkinLanguage();
};/* Camera presentation only: mining, combat and placement continue from the real player's eye. */
let qcViewMode=0,qcAvatarStride=0,qcAvatarSneak=0;
