'use strict';
/* 1.6 potion families use offsets from stable legacy splash IDs, never insertion order. */
const QC16_LINGERING=new Map(),QC16_LINGERING_BY_SPLASH=new Map(),QC16_TIPPED=new Map();
for(const [splash,[,tint,en,ru,uk,es]] of QC_SPLASH_POTIONS){
 const potion=12300+splash-6400,arrow=12400+splash-6400;
 const names=[en.replace('Splash Potion','Lingering Potion'),ru.replace('Взрывное','Оседающее'),uk.replace('Вибухове','Осідаюче'),es.replace('arrojadiza','persistente')];
 const arrowNames=[en.replace('Splash Potion','Arrow'),ru.replace('Взрывное зелье','Стрела'),uk.replace('Вибухове зілля','Стріла'),es.replace('Poción arrojadiza','Flecha')];
 const row={potion,arrow,splash,tint,color:'#'+tint.toString(16).padStart(6,'0'),names,arrowNames};
 QC16_LINGERING.set(potion,row);QC16_LINGERING_BY_SPLASH.set(splash,row);QC16_TIPPED.set(arrow,row);
}
const qc16IsArrow=id=>id===93||QC16_TIPPED.has(id);
const qc16TippedRecipes=()=>[...QC16_TIPPED.values()].map(({arrow,potion})=>({out:arrow,n:8,req:[[93,8],[potion,1]]}));
const qc16FletchingRecipes=()=>[...QC16_TIPPED.values()].map(({arrow,splash})=>({out:arrow,n:8,req:[[93,8],[splash,1]]}));
function qc16BowAmmo(){
 const off=qcOffHand?.[0],held=hotbar[activeSlot];
 if(qc16IsArrow(off)&&(P.inv[off]>0||gameMode==='creative'))return [off,qcOffHand[1]||0];
 if(qc16IsArrow(held)&&(P.inv[held]>0||gameMode==='creative'))return [held,qcHeldStack(held)];
 for(let slot=0;slot<hotbar.length;slot++){const id=hotbar[slot];if(qc16IsArrow(id)&&P.inv[id]>0)return [id,qcHotStackRefs[slot]?.[1]??0]}
 for(const id of [93,...QC16_TIPPED.keys()])if(P.inv[id]>0)return [id,0];
 return gameMode==='survival'?null:[93,0];
}
function qc16PotionNames(){
 return [...QC16_LINGERING.values()].flatMap(({potion,arrow,names,arrowNames})=>[[potion,'◇',...names],[arrow,'➶',...arrowNames]]);
}
const qc16PotionClouds=[];
function qc16PotionAllowedForPlayer(cloud,id){
 return gamerules.pvp||!cloud.owner||cloud.owner===id||!['weakness','poison','freezing','wither'].includes(qcPotionInfo(cloud.id)?.key);
}
function qc16DeleteCloud(i){
 const [cloud]=qc16PotionClouds.splice(i,1);scene.remove(cloud.mesh);
 cloud.mesh.geometry.dispose();cloud.mesh.material.dispose();
}
function qc16ClearClouds(){for(let i=qc16PotionClouds.length-1;i>=0;i--)qc16DeleteCloud(i)}
function qc16StartCloud(p,id,visualOnly=false,owner=null){
 if(!visualOnly){const ground=p.clone();for(let k=0;k<14;k++){if(qcSplashAt(ground.x,ground.y-.06,ground.z)){p=ground;break}ground.y-=.15}}
 if(!QC16_LINGERING.has(id))return false;
 if(qc16PotionClouds.length>=12)qc16DeleteCloud(0);
 const row=QC16_LINGERING.get(id),mesh=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({
  color:row.tint,side:THREE.DoubleSide,transparent:true,opacity:.22,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
 }));
 mesh.rotation.x=-Math.PI/2;mesh.position.copy(p);mesh.position.y+=.035;mesh.scale.setScalar(2.65);scene.add(mesh);
 qc16PotionClouds.push({id,row,mesh,ttl:20,pulse:0,visualOnly,owner,hit:new WeakMap(),remote:new Map()});
 if(!visualOnly&&typeof qc16NetworkCloud==='function')qc16NetworkCloud(p,id);
 return true;
}
function qc16TickClouds(dt){
 for(let i=qc16PotionClouds.length-1;i>=0;i--){
  const cloud=qc16PotionClouds[i];cloud.ttl-=dt;
  if(cloud.ttl<=0){qc16DeleteCloud(i);continue}
  const radius=2.65*(.45+.55*cloud.ttl/20),p=cloud.mesh.position;
  cloud.mesh.scale.setScalar(radius);cloud.mesh.material.opacity=.23*Math.min(1,cloud.ttl/2);
  if((cloud.pulse-=dt)>0)continue;
  cloud.pulse=.55;
  for(let j=0;j<3;j++){
   const angle=Math.random()*Math.PI*2,d=radius*Math.sqrt(Math.random());
   spawnParticles(p.x-.5+Math.cos(angle)*d,p.y-.40,p.z-.5+Math.sin(angle)*d,cloud.row.tint,1);
  }
  if(cloud.visualOnly)continue;
  const apply=(target,y)=>{
   if(!(target.hp>0)||target.dead||Math.abs(y-p.y)>1.5||Math.hypot(target.x-p.x,target.z-p.z)>radius)return;
   if((cloud.hit.get(target)??Infinity)-cloud.ttl<3)return;
   const aim=(qcSplashAim??=new THREE.Vector3()).set(target.x,y,target.z);
   if(!qcSplashClear(p,aim))return;
   cloud.hit.set(target,cloud.ttl);qcApplyPotion(cloud.id,target);
  };
  if(!qc15Room?.host||qc16PotionAllowedForPlayer(cloud,qc15Room.id))apply(P,P.y+.55);
  for(const mob of mobs)apply(mob,mob.y+.55);
  if(typeof qc16NetworkCloudTick==='function')qc16NetworkCloudTick(cloud,p,radius);
 }
}
function qc16PaintArrow(c,id){
 const row=QC16_TIPPED.get(id);if(!row)return false;
 const color=row.color;
 c.save();c.translate(16,16);c.rotate(Math.PI/4);
 c.fillStyle='#543928';c.fillRect(-2,-9,4,19);
 c.fillStyle='#dbc18b';c.fillRect(-1,-9,2,18);
 c.fillStyle='#5e716c';c.fillRect(-5,8,10,4);
 c.fillStyle='#cadacd';c.fillRect(-6,9,12,2);
 c.fillStyle='#333c55';c.fillRect(-5,-12,10,5);c.fillRect(-2,-15,4,4);
 c.fillStyle=color;c.fillRect(-4,-11,8,3);c.fillRect(-1,-14,2,4);
 c.restore();return true;
}
const QC_EFFECTS={
 weakness:{prop:'qcWeakness',max:1,color:'#9690a7',names:['Weakness','Слабость','Слабкість','Debilidad'],aliases:['слабость','слабкість','debilidad']},
 healing:{prop:null,max:2,color:'#ff779c',names:['Healing','Лечение','Зцілення','Curación'],aliases:['instant_health','лечение']},
 speed:{prop:'qcSwift',max:4,color:'#60f1ee',names:['Speed','Скорость','Швидкість','Rapidez'],aliases:['swiftness','скорость']},
 jump_boost:{prop:'qcJumpBoost',max:4,color:'#8be971',names:['Jump Boost','Прыгучесть','Стрибучість','Salto mejorado'],aliases:['jump','jumpboost','leaping','прыгучесть','стрибучість','salto']},
 strength:{prop:'qcStrength',max:4,color:'#ff7956',names:['Strength','Сила','Сила','Fuerza'],aliases:['power','сила']},
 fire_resistance:{prop:'qcFireRes',max:1,color:'#ffc166',names:['Fire Resistance','Огнестойкость','Вогнестійкість','Resistencia al fuego'],aliases:['fire','огнестойкость']},
 night_vision:{prop:'qcNightVision',max:1,color:'#95abff',names:['Night Vision','Ночное зрение','Нічне бачення','Visión nocturna'],aliases:['night','ночное_зрение']},
 poison:{prop:'qcPotionPoison',max:4,color:'#a4ee58',names:['Poison','Отравление','Отруєння','Veneno'],aliases:['отравление']},
 wither:{prop:'qcWitherTime',max:4,color:'#50425e',names:['Wither','Иссушение','Висушення','Wither'],aliases:['wither_effect','иссушение','висушення']},
 freezing:{prop:'qcFrozen',max:1,color:'#9af3ff',names:['Freezing','Замерзание','Замерзання','Congelación'],aliases:['freeze','замерзание']},
 regeneration:{prop:'qcRegen',max:4,color:'#f68dbf',names:['Regeneration','Регенерация','Регенерація','Regeneración'],aliases:['regen','регенерация']},
 absorption:{prop:'qcGoldenTime',max:4,color:'#f9cf61',names:['Absorption','Поглощение','Поглинання','Absorción'],aliases:['поглощение']},
 resistance:{prop:'qcResistance',max:4,color:'#a7acdc',names:['Resistance','Сопротивление','Опір','Resistencia'],aliases:['damage_resistance','сопротивление']}
};
const QC_BASIC_POTION_EFFECTS=new Map([
 [QC_WEAKNESS_POTION,['weakness',75]],[QC_WITHER_POTION,['wither',12]],
 [QC_LEAP_POTION,['jump_boost',75]],
 [QC_HEAL_POTION,['healing',0]],[QC_PEARL_FLASK,['healing',0]],[QC_SWIFT_POTION,['speed',75]],[QC_POWER_POTION,['strength',65]],
 [QC_FIRE_POTION,['fire_resistance',90]],[QC_NIGHT_POTION,['night_vision',75]],[QC_POISON_POTION,['poison',22]],
 [QC_FREEZE_POTION,['freezing',14]],[QC_REGEN_POTION,['regeneration',25]],[QC_ABSORB_POTION,['absorption',80]],[QC_RESIST_POTION,['resistance',75]]
]);
const qcEffectProp=(t,key)=>key==='poison'&&t===P?'qcPoison':QC_EFFECTS[key]?.prop;
function qcEffectTime(t,key){const k=qcEffectProp(t,key);return k?Math.max(0,t[k]||0):0}
const qcEffectName=key=>qcBrewLang(...QC_EFFECTS[key].names);
function qcEffectLevel(t,key){
 if(qcEffectTime(t,key)<=0)return 0;
 if(key==='absorption'&&!t.qcEffectsMeta?.[key])return Math.max(1,Math.min(4,Math.ceil((t.qcAbsorb||0)/4)));
 return t.qcEffectsMeta?.[key]?.level||1;
}
function qcWeakAttack(damage,target){return Math.max(0,damage-4*qcEffectLevel(target,'weakness'))}
function qcSetEffectMeta(t,key,level,hidden){
 (t.qcEffectsMeta??=Object.create(null))[key]={level,hidden:hidden===true};
}
function qcActiveEffects(t){
 return Object.entries(QC_EFFECTS).flatMap(([key,d])=>{
  const time=qcEffectTime(t,key);return time>0?[{key,label:qcEffectName(key),time,level:qcEffectLevel(t,key),color:d.color,hidden:t.qcEffectsMeta?.[key]?.hidden===true}]:[];
 });
}
function qcPotionInfo(id){
 const lingering=QC16_LINGERING.get(id),tipped=QC16_TIPPED.get(id),splash=QC_SPLASH_POTIONS.get((lingering??tipped)?.splash??id),v=splash?.[0]??id,strong=QC_STRONG_POTIONS.get(v),base=strong?.[0]??v;
 const def=QC_BASIC_POTION_EFFECTS.get(base);if(!def)return null;
 const baseTime=strong?.[3]??def[1],time=baseTime>0?Math.max(1,Math.round(baseTime*(tipped?.14:lingering?.28:splash?1.10:1.25))):0;
 return {key:def[0],time,level:strong?2:1,base,splash:!!splash&&!lingering&&!tipped,scale:lingering?.5:tipped?.6:1};
}
function qcPotionDisplay(id){
 const f=qcPotionInfo(id);
 return f?{label:qcEffectName(f.key),level:f.level,time:f.time,splash:f.splash,color:QC_EFFECTS[f.key].color}:null;
}
function qcRegenEvery(t){return 1/Math.max(1,qcEffectLevel(t,'regeneration'))}
function qcPoisonEvery(t){return 1.6/Math.max(1,qcEffectLevel(t,'poison'))}
const qcSpectatorEffects=new Set(['night_vision','speed']);
function qcApplyEffect(t,key,level,seconds,hidden=false,force=false,scale=1,base=0){
 const d=QC_EFFECTS[key],self=t===P;if(!d||(self&&gameMode==='spectator'&&(!force||!qcSpectatorEffects.has(key)))||!(t.hp>0)||t.dead)return false;
 if(key==='wither'&&!force&&['wither','wither_skeleton'].includes(t.qcType))return false;
 level=Math.max(1,Math.min(d.max,level|0));
 if(key==='healing'){
  t.hp=Math.min(self?20:qcPotionMaxHP(t),t.hp+Math.max(1,Math.round((base===QC_PEARL_FLASK?4:level===1?7:13)*scale)));
  if(self)updateStatsUI();dirty=true;return true;
 }
 const k=qcEffectProp(t,key),old=qcEffectTime(t,key),oldLevel=qcEffectLevel(t,key);
 if(!force&&oldLevel>level)return false;
 const time=Math.max(.1,Math.min(QC_EFFECT_LIMIT,seconds));
 t[k]=force||!old||oldLevel!==level?time:Math.max(old,time);
 qcSetEffectMeta(t,key,level,hidden);
 if(key==='absorption'){
  const newHp=Math.max(1,Math.round(level*4*scale));
  t.qcAbsorb=force?newHp:Math.max(t.qcAbsorb||0,newHp);
 }
 if(key==='fire_resistance'){
  if(self)qcQuenchPlayer();else {t.qcBurn=t.qcEnchantBurn=t.qcEnchantBurnTick=t.sunExposure=0}
 }
 if(key==='poison'&&!old){if(self)t.qcPoisonBeat=0;else t.qcPotionPoisonBeat=0}
 if(key==='regeneration'&&!old)t.qcRegenBeat=0;
 if(key==='freezing'&&!old)t.qcFrozenBeat=0;
 if(key==='wither'&&!old){t.qcWitherBeat=0;t.qcWitherBoss=false;}
 if(self)updateStatsUI();dirty=true;return true;
}
function qcApplyPotion(id,target=P,scale=1){
 const f=qcPotionInfo(id);
 if(f)qcApplyEffect(target,f.key,f.level,f.time*scale,false,false,scale*f.scale,f.base);
}
function qcEffectKey(s){
 const key=String(s||'').replace(/-/g,'_');
 return Object.keys(QC_EFFECTS).find(k=>k===key||QC_EFFECTS[k].aliases.includes(key));
}
const qcEffectMobToken=s=>/^#?(m[1-9]\d*)$/u.exec(String(s||'').toLowerCase())?.[1]||'';
function qcEffectMobById(id){
 return id?mobs.find(m=>qcLiveTeleportMob(m)&&qcMobIds.get(m)===id):undefined;
}
function qcRemoveEffects(t,key){
 for(const name of key?[key]:Object.keys(QC_EFFECTS)){
  const prop=qcEffectProp(t,name);if(prop)t[prop]=0;
  if(t.qcEffectsMeta)delete t.qcEffectsMeta[name];
  if(name==='absorption')t.qcAbsorb=0;
  if(name==='poison')t[t===P?'qcPoisonBeat':'qcPotionPoisonBeat']=0;
  if(name==='regeneration')t.qcRegenBeat=0;
  if(name==='freezing')t.qcFrozenBeat=0;
  if(name==='wither'){t.qcWitherBeat=0;t.qcWitherBoss=false;}
 }
 if(t===P&&!key)t.qcRot=0;
 dirty=true;
}
function qcEffectCommand(args){
 const cmd=args[0],clearing=cmd==='clear',id=qcEffectMobToken(args[clearing?1:0]);
 if(cmd==='list'){addChat(Object.keys(QC_EFFECTS).join(', '));return}
 const usage='/effect [mob-id] <effect> [level [seconds [true|false]]] · /effect list · /effect clear [mob-id] [effect]';
 const params=args.slice((clearing?1:0)+(id?1:0));
 if(qcHardcore||gameMode==='spectator'&&(id||!clearing&&!qcSpectatorEffects.has(qcEffectKey(params[0])))||!worldLoaded||P.hp<=0){
  addChat(qcBrewLang('Command unavailable in this mode.','Команда недоступна в этом режиме.','Команда недоступна в цьому режимі.','Comando no disponible en este modo.'));return;
 }
 const t=id?qcEffectMobById(id):P;
 if(!t){
  addChat(qcBrewLang('No living mob with ID ','Нет живого моба с ID ','Немає живого моба з ID ','No hay una criatura viva con ID ')+id);return;
 }
 const key=qcEffectKey(params[0]),tail=id?' · '+id:'';
 if(clearing){
  if(params.length>1||params[0]&&!key){addChat(usage);return}
  qcRemoveEffects(t,key);
  dirty=true;if(t===P)updateStatsUI();save();addChat(qcBrewLang('Effects cleared.','Эффекты сняты.','Ефекти знято.','Efectos eliminados.')+tail);return;
 }
 const level=params[1]===undefined?1:Number(params[1]),seconds=params[2]===undefined?30:Number(params[2]),hide=params[3]??'false';
 if(params.length>4||!key||!Number.isInteger(level)||level<1||level>QC_EFFECTS[key].max||!Number.isFinite(seconds)||seconds<1||seconds>QC_EFFECT_LIMIT||!['true','false'].includes(hide)){addChat(usage);return}
 if(qcApplyEffect(t,key,level,seconds,hide==='true',true)){save();addChat(qcEffectName(key)+' '+['','I','II','III','IV'][level]+(QC_EFFECTS[key].prop?' · '+seconds+' s':'')+tail)}
}
const qcEffectBubbles=[];let qcBubbleFxTexture=null,qcBubbleFxClock=0;
function qcClearEffectBubbles(){
 for(const b of qcEffectBubbles){scene.remove(b.sprite);b.sprite.material.dispose()}
 qcEffectBubbles.length=0;qcBubbleFxClock=0;
 qcBubbleFxTexture?.dispose();qcBubbleFxTexture=null;
}
function qcEffectBubble(t,fx){
 if(qcEffectBubbles.length>=60)return;
 if(!qcBubbleFxTexture){
  const c=document.createElement('canvas');c.width=c.height=16;const ctx=c.getContext('2d');
  ctx.strokeStyle='#fff';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(8,8,5.4,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#fff';ctx.fillRect(5,4,2,2);qcBubbleFxTexture=new THREE.CanvasTexture(c);
 }
 const isPlayer=t===P,angle=Math.random()*Math.PI*2,dist=isPlayer?.48+Math.random()*.25:.35+Math.random()*.27;
 const body=isPlayer?playerHeight():Math.min(2.7,(QC_TYPES[t.qcType]?.h??(t.hostile?1.55:.9))*qcMobAgeScale(t));
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:qcBubbleFxTexture,color:fx.color,transparent:true,opacity:.52,depthWrite:false}));
 sprite.position.set(t.x+Math.cos(angle)*dist,t.y+body*(.34+Math.random()*.78),t.z+Math.sin(angle)*dist);
 const size=.06+Math.random()*.055;sprite.scale.setScalar(size);scene.add(sprite);
 qcEffectBubbles.push({sprite,t:0,life:.55+Math.random()*.35,dx:Math.cos(angle)*.15,dz:Math.sin(angle)*.15,seed:angle});
}
function qcStepEffectBubbles(dt){
 for(let i=qcEffectBubbles.length-1;i>=0;i--){
  const b=qcEffectBubbles[i];b.t+=dt;
  if(b.t>=b.life){scene.remove(b.sprite);b.sprite.material.dispose();qcEffectBubbles.splice(i,1);continue}
  b.sprite.position.x+=(b.dx+Math.sin(b.t*7+b.seed)*.12)*dt;b.sprite.position.y+=dt*.43;b.sprite.position.z+=b.dz*dt;
  b.sprite.material.opacity=.52*(1-b.t/b.life);
 }
 if(!playing||(qcBubbleFxClock+=dt)<.27)return;
 qcBubbleFxClock=0;
 for(const t of [P,...mobs]){
  if(t.hp<=0||t.dead||t!==P&&Math.hypot(t.x-P.x,t.y-P.y,t.z-P.z)>20||t===P&&gameMode==='spectator')continue;
  const show=qcActiveEffects(t).filter(f=>!f.hidden);
  if(show.length)qcEffectBubble(t,show[Math.floor(Math.random()*show.length)]);
 }
}

function qcPotionMaxHP(m){
 return m.qcPotionMaxHp??QC_TYPES[m.qcType]?.hp??mobMaxHp(m.kind,m.hostile);
}
function qcStepWither(t,dt){
 if(t.hp<=0||t.dead)return;
 const rose=get(Math.floor(t.x),Math.floor(t.y+.13),Math.floor(t.z))===QC_WITHER_ROSE;
 if(rose&&qcEffectTime(t,'wither')<1.4)qcApplyEffect(t,'wither',1,2.5);
 const active=Math.min(dt,t.qcWitherTime||0);
 if(active<=0)return;
 const interval=1/Math.max(1,qcEffectLevel(t,'wither'));
 t.qcWitherBeat=(t.qcWitherBeat||0)+active;t.qcWitherTime=Math.max(0,t.qcWitherTime-dt);
 if(t.qcWitherBeat>=interval){
  t.qcWitherBeat%=interval;
  if(t===P)damagePlayer(1,true,null,'wither');
  else{t.hp-=qcMitigateDamage(t,1);qcMarkMobHurt(t,.26);
   if(t.hp<=0){t.dead=.45;t.qcWitherKilled=!!t.qcWitherBoss;}
  }
 }
 if(t.qcWitherTime<=0){t.qcWitherBeat=0;t.qcWitherBoss=false;}
 dirty=true;
}
function qcStepMobElixirs(m,dt){
 qcStepWither(m,dt);if(m.dead)return;
 const regen=Math.min(dt,m.qcRegen||0);
 for(const k of QC_MOB_ELIXIRS)if(k!=='qcWitherTime'&&m[k]>0)m[k]=Math.max(0,m[k]-dt);
 if(!(m.qcGoldenTime>0))m.qcAbsorb=0;
 if(regen>0&&m.hp>0){m.qcRegenBeat=(m.qcRegenBeat||0)+regen;if(m.qcRegenBeat>=qcRegenEvery(m)){m.qcRegenBeat%=qcRegenEvery(m);m.hp=Math.min(qcPotionMaxHP(m),m.hp+1)}}
 if(!(m.qcRegen>0))m.qcRegenBeat=0;
 if(m.qcPotionPoison>0){
  m.qcPotionPoisonBeat=(m.qcPotionPoisonBeat||0)+dt;
  if(m.qcPotionPoisonBeat>=qcPoisonEvery(m)){m.qcPotionPoisonBeat-=qcPoisonEvery(m);if(m.hp>1){m.hp=Math.max(1,m.hp-qcMitigateDamage(m,1));qcMarkMobHurt(m,.26)}}
 }else m.qcPotionPoisonBeat=0;
 if(m.qcFrozen>0){
  m.qcFrozenBeat=(m.qcFrozenBeat||0)+dt;
  if(m.qcFrozenBeat>=2){
   m.qcFrozenBeat-=2;m.hp-=qcMitigateDamage(m,m.qcType==='blaze'?3:1);qcMarkMobHurt(m,.28);if(m.hp<=0)m.dead=.45;
   if(!m.qcEffectsMeta?.freezing?.hidden&&Math.hypot(m.x-P.x,m.z-P.z)<24)spawnParticles(m.x-.5,m.y+.25,m.z-.5,'#b9f5ff',3);
  }
 }else m.qcFrozenBeat=0;
}
function qcMobElixirSpeed(m){return (1+.35*qcEffectLevel(m,'speed'))*(m.qcFrozen>0?.38:1)}
function qcFrozenHud(){
 const b=$('qc-frozen-bar'),remaining=Math.ceil(P.qcFrozen||0);
 b.hidden=!(remaining>0)||gameMode!=='survival'||P.hp<=0;
 // The Creative effect is purely visual, active only while the player's body intersects snow.
 const creativeSnow=gameMode==='creative'&&playing&&worldLoaded&&!qcWorldLoading&&P.hp>0&&(remaining>0||qcCreativePowderContact());
 $('qc-frozen-veil').hidden=b.hidden&&!creativeSnow;
 if(!b.hidden){
  const label=qcBrewLang('Freezing','Замерзание','Замерзання','Congelación')+' '+remaining+qcBrewLang('s',' с',' с',' s');
  if(b.textContent!==label)b.textContent=label;
 }
}
function qcStepPlayerFreeze(dt){
 if(!(P.qcFrozen>0))return;
 if(get(Math.floor(P.x),Math.floor(P.y+.12),Math.floor(P.z))===QC_FIRE||P.qcFireTime>0||isLava(get(Math.floor(P.x),Math.floor(P.y+.12),Math.floor(P.z))))P.qcFrozen=0;
 else{
  P.qcFrozen=Math.max(0,P.qcFrozen-dt);P.qcFrozenBeat=(P.qcFrozenBeat||0)+dt;
  if(P.qcFrozen>0&&P.qcFrozenBeat>=2){P.qcFrozenBeat-=2;damagePlayer(1,true,null,'freeze')}
 }
 if(!(P.qcFrozen>0)){P.qcFrozenBeat=0;dirty=true}
 qcFrozenHud();
}
function qcSplashAt(sx,sy,sz){
 const x=Math.floor(sx),y=Math.floor(sy),z=Math.floor(sz),id=get(x,y,z);
 return qcSolid(id)&&qcContainsVoxelPoint(boxes(x,y,z,id),(sx-x)*16,(sy-y)*16,(sz-z)*16);
}
function qcSplashSolid(p){return qcSplashAt(p.x,p.y,p.z)}
function qcSplashClear(origin,target){
 const dx=target.x-origin.x,dy=target.y-origin.y,dz=target.z-origin.z;
 const steps=Math.ceil(Math.hypot(dx,dy,dz)/.16);
 for(let i=1;i<steps;i++){
  const p=i/steps;if(qcSplashAt(origin.x+dx*p,origin.y+dy*p,origin.z+dz*p))return false;
 }
 return true;
}
let qcSplashAim=null,qcSplashProbe=null;
function qcSplashImpact(p,id,direct=null){
 const [,tint]=QC_SPLASH_POTIONS.get(id);
 for(let i=0;i<7;i++){
  const angle=i*Math.PI*2/7,x=Math.cos(angle)*.8,z=Math.sin(angle)*.8;
  spawnParticles(p.x-.5+x,p.y-.35,p.z-.5+z,tint,4);
 }
 const apply=(target,y)=>{
  const aim=(qcSplashAim??=new THREE.Vector3()).set(target.x,y,target.z),d=p.distanceTo(aim);
  if((target===direct||d<3.15&&qcSplashClear(p,aim)))qcApplyPotion(id,target,target===direct?1:Math.max(.22,1-d/3.55));
 };
 apply(P,P.y+Math.min(.75,playerHeight()*.5));
 for(const m of mobs)if(!m.dead&&m.hp>0)apply(m,m.y+(QC_TYPES[m.qcType]?.h??(m.hostile?1.55:.85))*.46);
 sfx('splash',{x:p.x,y:p.y,z:p.z});
}
function qcXpBottleFx(x,y,z){
 spawnParticles(x-.5,y-.35,z-.5,0xadf477,12);
 sfx('splash',{x,y,z});
}
function qcXpBottleImpact(p){
 const count=3+Math.floor(Math.random()*5)+Math.floor(Math.random()*5);
 qcDropXp(p.x,p.y-.35,p.z,count,true);
 qcXpBottleFx(p.x,p.y,p.z);
 const r=qc15Room;if(r?.host)for(const peer of qc15Roster)if(peer.ready&&peer.id!==r.id)qc15Send({type:'notice',to:peer.id,data:{xpBottle:[p.x,p.y,p.z,qcDimName]}},r);
}
function qcThrowSplash(id){
 if(id===QC_XP_BOTTLE&&gameMode==='survival'&&!(P.inv[id]>0))return;
 if(qcSplashShots.length>=10)return;
 const dir=qcEyeDirection(),mesh=new THREE.Sprite(new THREE.SpriteMaterial({map:qcItemDropTexture(id),transparent:true,depthWrite:false,rotation:.4}));
 mesh.scale.set(.37,.37,1);mesh.position.copy(qcEyeOrigin());
 scene.add(mesh);qcSplashShots.push({id,mesh,v:dir.multiplyScalar(11),time:4,owner:typeof qc15Shooter==='function'?qc15Shooter():null});
 qcMobConsume(id);sfx('throw');haptic();
}
function qcStepSplashes(dt){
 if(!qcSplashShots.length)return;
 const q=qcSplashProbe??=new THREE.Vector3();
 for(let i=qcSplashShots.length-1;i>=0;i--){
  const o=qcSplashShots[i],p=o.mesh.position;
  o.mesh.material.rotation-=dt*5;
  const steps=Math.max(1,Math.ceil(o.v.length()*dt/.13)),slice=dt/steps;
  let hit=false,direct=null;
  for(let j=0;j<steps;j++){
   if(!qcBubbleProjectileMotion(o,p,slice,12))o.time-=slice;
   if(o.qcBubbleHeld&&qcBubbleTouchedPlayer(p)){hit=true;break}
   q.copy(p).addScaledVector(o.v,slice);
   const x=Math.floor(q.x),y=Math.floor(q.y),z=Math.floor(q.z);
   if(!inside(x,y,z)){o.time=0;break}
   const id=get(x,y,z);
   if(qcSplashSolid(q)||isLava(id)||isWater(id)&&!qcBubbleDirection(x,y,z)){hit=true;break}
   p.copy(q);
   if(qcCrystalProjectile(p)){hit=true;break}
   direct=mobs.find(m=>{
    const v=QC_TYPES[m.qcType];
    return !m.dead&&m.hp>0&&q.y>=m.y&&q.y<m.y+(v?.h??(m.hostile?1.7:1.05))&&Math.hypot(m.x-q.x,m.z-q.z)<(v?.r??.39);
   });
   if(direct){hit=true;break}
  }
  if(hit||o.time<=0){if(hit){if(o.id===QC_XP_BOTTLE)qcXpBottleImpact(p);else if(qc16StartCloud(p,o.id,false,o.owner))sfx('splash',{x:p.x,y:p.y,z:p.z});else qcSplashImpact(p,o.id,direct)}disposeMesh(o.mesh,true);qcSplashShots.splice(i,1)}
 }
}
