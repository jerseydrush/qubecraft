'use strict';
const QC_EFFECTS={
 weakness:{prop:'qcWeakness',max:1,color:'#9690a7',names:['Weakness','Слабость','Слабкість','Debilidad'],aliases:['слабость','слабкість','debilidad']},
 healing:{prop:null,max:2,color:'#ff779c',names:['Healing','Лечение','Зцілення','Curación'],aliases:['instant_health','лечение']},
 speed:{prop:'qcSwift',max:4,color:'#60f1ee',names:['Speed','Скорость','Швидкість','Rapidez'],aliases:['swiftness','скорость']},
 jump_boost:{prop:'qcJumpBoost',max:4,color:'#8be971',names:['Jump Boost','Прыгучесть','Стрибучість','Salto mejorado'],aliases:['jump','jumpboost','leaping','прыгучесть','стрибучість','salto']},
 strength:{prop:'qcStrength',max:4,color:'#ff7956',names:['Strength','Сила','Сила','Fuerza'],aliases:['power','сила']},
 fire_resistance:{prop:'qcFireRes',max:1,color:'#ffc166',names:['Fire Resistance','Огнестойкость','Вогнестійкість','Resistencia al fuego'],aliases:['fire','огнестойкость']},
 night_vision:{prop:'qcNightVision',max:1,color:'#95abff',names:['Night Vision','Ночное зрение','Нічне бачення','Visión nocturna'],aliases:['night','ночное_зрение']},
 poison:{prop:'qcPotionPoison',max:4,color:'#a4ee58',names:['Poison','Отравление','Отруєння','Veneno'],aliases:['отравление']},
 freezing:{prop:'qcFrozen',max:1,color:'#9af3ff',names:['Freezing','Замерзание','Замерзання','Congelación'],aliases:['freeze','замерзание']},
 regeneration:{prop:'qcRegen',max:4,color:'#f68dbf',names:['Regeneration','Регенерация','Регенерація','Regeneración'],aliases:['regen','регенерация']},
 absorption:{prop:'qcGoldenTime',max:4,color:'#f9cf61',names:['Absorption','Поглощение','Поглинання','Absorción'],aliases:['поглощение']},
 resistance:{prop:'qcResistance',max:4,color:'#a7acdc',names:['Resistance','Сопротивление','Опір','Resistencia'],aliases:['damage_resistance','сопротивление']}
};
const QC_BASIC_POTION_EFFECTS=new Map([
 [QC_WEAKNESS_POTION,['weakness',75]],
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
 const splash=QC_SPLASH_POTIONS.get(id),v=splash?.[0]??id,strong=QC_STRONG_POTIONS.get(v),base=strong?.[0]??v;
 const def=QC_BASIC_POTION_EFFECTS.get(base);if(!def)return null;
 const baseTime=strong?.[3]??def[1],time=baseTime>0?Math.round(baseTime*(splash?1.10:1.25)):0;
 return {key:def[0],time,level:strong?2:1,base,splash:!!splash};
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
 if(self)updateStatsUI();dirty=true;return true;
}
function qcApplyPotion(id,target=P,scale=1){
 const f=qcPotionInfo(id);
 if(f)qcApplyEffect(target,f.key,f.level,f.time*scale,false,false,scale,f.base);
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
function qcStepMobElixirs(m,dt){
 const regen=Math.min(dt,m.qcRegen||0);
 for(const k of QC_MOB_ELIXIRS)if(m[k]>0)m[k]=Math.max(0,m[k]-dt);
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
function qcThrowSplash(id){
 if(qcSplashShots.length>=10)return;
 const dir=qcEyeDirection(),mesh=new THREE.Sprite(new THREE.SpriteMaterial({map:qcItemDropTexture(id),transparent:true,depthWrite:false,rotation:.4}));
 mesh.scale.set(.37,.37,1);mesh.position.copy(qcEyeOrigin());
 scene.add(mesh);qcSplashShots.push({id,mesh,v:dir.multiplyScalar(11),time:4});
 qcMobConsume(id);sfx('throw');haptic();
}
function qcStepSplashes(dt){
 if(!qcSplashShots.length)return;
 const q=qcSplashProbe??=new THREE.Vector3();
 for(let i=qcSplashShots.length-1;i>=0;i--){
  const o=qcSplashShots[i],p=o.mesh.position;
  o.time-=dt;o.v.y-=12*dt;o.mesh.material.rotation-=dt*5;
  const steps=Math.max(1,Math.ceil(o.v.length()*dt/.13));
  let hit=false,direct=null;
  for(let j=0;j<steps;j++){
   q.copy(p).addScaledVector(o.v,dt/steps);
   if(!inside(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z))){o.time=0;break}
   if(qcSplashSolid(q)||isWater(get(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z)))||isLava(get(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z)))){hit=true;break}
   p.copy(q);
   if(qcCrystalProjectile(p)){hit=true;break}
   direct=mobs.find(m=>{
    const v=QC_TYPES[m.qcType];
    return !m.dead&&m.hp>0&&q.y>=m.y&&q.y<m.y+(v?.h??(m.hostile?1.7:1.05))&&Math.hypot(m.x-q.x,m.z-q.z)<(v?.r??.39);
   });
   if(direct){hit=true;break}
  }
  if(hit||o.time<=0){if(hit)qcSplashImpact(p,o.id,direct);disposeMesh(o.mesh,true);qcSplashShots.splice(i,1)}
 }
}
