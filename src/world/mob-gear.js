'use strict';
/* Independent loadout rules. Keys are vanilla IDs, not a new item/save namespace. */
(function publishMobGear(scope){
 const ARMOR_SETS=[
  {ids:[6902,6903,6904,6905],color:0x92634b},
  {ids:[65,66,67,68],color:0xbec8cc},
  {ids:[484,485,486,487],color:0xdbaf42},
  {color:0x4bbab9}
 ];
 // Diamond IDs are passed by the game; the last row is only its palette.
 const CONFIG=Object.freeze({
  easy:Object.freeze({armor:.10,enchantment:.12,drop:.085}),
  normal:Object.freeze({armor:.23,enchantment:.24,drop:.105}),
  hard:Object.freeze({armor:.36,enchantment:.38,drop:.13}),
  hardcore:Object.freeze({armor:.36,enchantment:.38,drop:.13}),
  peaceful:Object.freeze({armor:0,enchantment:0,drop:0}),
  trident:.30, piece:.40, fullSet:.12, enchantedDropBonus:.02,
  minWear:.10,maxWear:.70
 });
 function enchantedFor(kind,rand){
  if(kind==='armor')return rand()<.72?{protection:1+Math.floor(rand()*2)}:{unbreaking:1+Math.floor(rand()*3)};
  if(kind==='bow')return rand()<.71?{power:1+Math.floor(rand()*3)}:{flame:1};
  return rand()<.57?{sharp:1+Math.floor(rand()*3)}:{loyalty:1+Math.floor(rand()*2)};
 }
 function wear(id,kind,p,maxOf,rand){
  const max=maxOf(id),min=Math.max(1,Math.ceil(max*CONFIG.minWear)),cap=Math.max(min,Math.floor(max*CONFIG.maxWear));
  const remaining=min+Math.floor(rand()*(cap-min+1));
  return {r:remaining,e:rand()<p.enchantment?enchantedFor(kind,rand):{}};
 }
 function roll({kind,drowned,difficulty='normal',trident,bow=92,diamond,maxOf,forcedTrident},rand=Math.random){
  const p=CONFIG[difficulty]||CONFIG.normal;
  if(kind!=='skeleton'&&!(drowned&&kind==='zombie'))return null;
  const armor=[];
  if(rand()<p.armor){
   const t=rand(),ids=t<.33?ARMOR_SETS[0].ids:t<.70?ARMOR_SETS[1].ids:t<.96||difficulty!=='hard'&&difficulty!=='hardcore'?ARMOR_SETS[2].ids:diamond||ARMOR_SETS[1].ids;
   const mandatory=Math.floor(rand()*4),full=rand()<CONFIG.fullSet;
   for(let i=0;i<4;i++)if(full||i===mandatory||rand()<CONFIG.piece)armor.push([ids[i],wear(ids[i],'armor',p,maxOf,rand)]);
  }
  const armed=kind==='skeleton'?bow:(typeof forcedTrident==='boolean'?forcedTrident:rand()<CONFIG.trident)?trident:0;
  return {armor,weapon:armed?[armed,wear(armed,kind==='skeleton'?'bow':'trident',p,maxOf,rand)]:null};
 }
 function loot(loadout,difficulty,rand=Math.random){
  const p=CONFIG[difficulty]||CONFIG.normal;
  if(!loadout||!p.drop)return [];
  const drop=[];
  for(const [id,wear] of loadout.weapon?[...(loadout.armor||[]),loadout.weapon]:loadout.armor||[]){
   const enchanted=Object.keys(wear?.e||{}).length>0,rate=p.drop+(enchanted?CONFIG.enchantedDropBonus:0);
   if(rand()<rate)drop.push([id,1,[wear]]);
  }
  return drop;
 }
 function rangeEffect(loadout){
  const e=loadout?.weapon?.[1]?.e||{};
  return {power:e.power||0,flame:e.flame===1,sharp:e.sharp||0,loyalty:e.loyalty||0};
 }
 scope.QCMobGear=Object.freeze({CONFIG,roll,loot,rangeEffect,palettes:ARMOR_SETS.map(({color})=>color)});
})(globalThis);

function qcUndeadDifficulty(){return qc15DifficultyKey(qcHardcore?'hardcore':worldConfig.difficulty)}
function qcUndeadEligible(m){return m.kind==='skeleton'||m.kind==='zombie'&&qcIsDrowned(m)}
function qcUndeadItemAllowed(m,id,weapon=false){
 if(!Number.isInteger(id))return false;
 if(weapon)return id===(m.kind==='skeleton'?92:qcIsDrowned(m)?QC_TRIDENT:0);
 return QC_GEAR_ARMOR.get(id)?.max>0&&[QC_LEATHER_ARMOR,[65,66,67,68],QC_GOLD_ARMOR,QC_DIAMOND_ARMOR].some(set=>set.includes(id));
}
function qcUndeadSanitizeWear(id,raw){
 const row=qcGearClip(id,[raw],1)[0],e={};
 for(const [key,level] of Object.entries(qcEnchantments(row))){
  if(qcEnchantRulesFor(id,key))e[key]=Math.min(QC_ENCHANT_RULES[key][0],level);
 }
 const r=Math.max(1,qcWearValue(id,row));
 return {r,e};
}
function qcUndeadNormalize(m,value,legacyArmed=false){
 if(!qcUndeadEligible(m)&&!(m.kind==='zombie'&&value?.armor?.length))return null;
 const armor=[],used=new Set();
 for(const row of Array.isArray(value?.armor)?value.armor.slice(0,4):[]){
  if(!Array.isArray(row)||!qcUndeadItemAllowed(m,row[0]))continue;
  const [id,wear]=row,slot=QC_GEAR_ARMOR.get(id).slot;
  if(used.has(slot))continue;used.add(slot);armor.push([id,qcUndeadSanitizeWear(id,wear)]);
 }
 const row=value?.weapon;
 const defaultWeapon=m.kind==='skeleton'?92:legacyArmed?QC_TRIDENT:0;
 const fallback=id=>[id,{r:Math.max(1,Math.floor(qcGearMax(id)*.45)),e:{}}];
 let weapon=Array.isArray(row)&&qcUndeadItemAllowed(m,row[0],true)?[row[0],qcUndeadSanitizeWear(row[0],row[1])]:defaultWeapon?fallback(defaultWeapon):null;
 return {armor,weapon};
}
function qcUndeadLoadMobGear(m,provided,restore){
 if(restore||provided?.qcUndeadLoadout){
  m.qcUndeadLoadout=qcUndeadNormalize(m,provided?.qcUndeadLoadout,provided?.qcHasTrident===true&&qcIsDrowned(m));
 }else if(qcUndeadEligible(m)){
  m.qcUndeadLoadout=QCMobGear.roll({kind:m.kind,drowned:qcIsDrowned(m),difficulty:qcUndeadDifficulty(),
   trident:QC_TRIDENT,diamond:QC_DIAMOND_ARMOR,maxOf:qcGearMax,forcedTrident:provided?.qcHasTrident});
 }
}
function qcUndeadAddGlint(root,wear){
 if(!Object.keys(wear?.e||{}).length)return;
 root.traverse(part=>{
  if(!part.material)return;
  for(const material of Array.isArray(part.material)?part.material:[part.material])qcInstallGearGlint(material,qcGearAlwaysGlow,qcGearUnitLight);
 });
}
function qcUndeadArmorColor(id){
 const i=QC_LEATHER_ARMOR.includes(id)?0:[65,66,67,68].includes(id)?1:QC_GOLD_ARMOR.includes(id)?2:3;
 return QCMobGear.palettes[i];
}
function qcUndeadArmorVisual(m){
 const armor=m.qcUndeadLoadout?.armor||[],model=m.mesh,legs=model.userData.qcHumanoidLegs||[],arms=model.userData.qcHumanoidArms||[];
 let defense=0,protection=0;
 for(const [id,wear] of armor){
  const info=QC_GEAR_ARMOR.get(id),slot=info.slot,color=qcUndeadArmorColor(id);
  defense+=info.points;protection+=wear.e.protection||0;
  const piece=(parent,size,pos)=>{
   const mesh=qcPiece(parent,size,pos,color);mesh.userData.qcUndeadArmor=id;qcUndeadAddGlint(mesh,wear);
  };
  if(slot===0){
   piece(model,[.51,.16,.51],[0,1.715,0]);
   for(const side of [-1,1])piece(model,[.058,.27,.47],[side*.235,1.547,0]);
   piece(model,[.46,.24,.055],[0,1.547,-.238]);
  }else if(slot===1){
   piece(model,[.598,.49,.447],[0,.952,0]);
   for(const arm of arms)piece(arm,[.224,.179,.224],[0,-.081,.003]);
  }else if(slot===2){
   piece(model,[.53,.13,.414],[0,.527,0]);
   for(const hip of legs)piece(hip,[.226,.227,.371],[0,-.123,0]);
  }else for(const hip of legs)piece(hip,[.241,.19,.399],[0,-.376,.017]);
 }
 m.qcUndeadDefense=defense;m.qcUndeadProtection=protection;
}
function qcUndeadGearDamage(m,damage){
 return Math.max(0,damage)*(1-Math.min(.65,(m.qcUndeadDefense||0)*.033+(m.qcUndeadProtection||0)*.035));
}
function qcUndeadGearLoot(m,rand=Math.random){return QCMobGear.loot(m.qcUndeadLoadout,qcUndeadDifficulty(),rand)}
