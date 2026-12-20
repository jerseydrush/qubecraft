'use strict';
const QC_BREW_LABELS=[
 [QC_WITHER_POTION,'◆','Potion of Wither','Зелье иссушения','Зілля висушення','Poción de marchitamiento'],
 [QC_XP_BOTTLE,'','Bottle o’ Enchanting','Пузырёк опыта','Пляшечка досвіду','Frasco de experiencia'],
 [QC_WEAKNESS_POTION,'◌','Potion of Weakness','Зелье слабости','Зілля слабкості','Poción de debilidad'],
 [QC_RABBIT_FOOT,'✿','Rabbit’s Foot','Кроличья лапка','Кроляча лапка','Pata de conejo'],
 [QC_LEAP_POTION,'◌','Potion of Leaping','Зелье прыгучести','Зілля стрибучості','Poción de salto'],
 [I_MAGMA_CREAM,'🟠','Magma Cream','Магмовый сгусток','Магмовий згусток','Crema de magma'],
 [QC_WART,'🍄','Nether Wart','Незерский нарост','Незерський наріст','Verruga del Nether'],
 [QC_BREWER,'🧪','Brewing Stand','Зельеварка','Варильна стійка','Soporte para pociones'],
 [QC_BOTTLE,'◊','Glass Bottle','Стеклянная колба','Скляна пляшка','Frasco de cristal'],
 [QC_WATER_FLASK,'💧','Water Bottle','Колба воды','Пляшка води','Frasco de agua'],
 [QC_PEARL_FLASK,'💠','Pearlescent Water Bottle','Колба перламутровой воды','Пляшка перламутрової води','Frasco de agua nacarada'],
 [QC_DRAGON_FLASK,'🟣','Dragon Breath','Дыхание дракона','Подих дракона','Aliento de dragón'],
 [QC_SUGAR,'◇','Sugar','Сахар','Цукор','Azúcar'],
 [QC_AWKWARD,'🔹','Awkward Potion','Мутное зелье','Дивне зілля','Poción rara'],
 [QC_HEAL_POTION,'🔴','Healing Potion','Зелье лечения','Зілля зцілення','Poción de curación'],
 [QC_SWIFT_POTION,'🔹','Swiftness Potion','Зелье скорости','Зілля швидкості','Poción de rapidez'],
 [QC_FIRE_POTION,'🟠','Fire Resistance Potion','Зелье огнестойкости','Зілля вогнестійкості','Poción de resistencia al fuego'],
 [QC_NIGHT_POTION,'🟣','Night Vision Potion','Зелье ночного зрения','Зілля нічного бачення','Poción de visión nocturna'],
 [QC_POWER_POTION,'🔴','Strength Potion','Зелье силы','Зілля сили','Poción de fuerza'],
 [QC_POISON_POTION,'🟢','Poison Potion','Зелье отравления','Зілля отруєння','Poción de veneno'],
 [QC_FREEZE_POTION,'❄','Freezing Potion','Зелье замерзания','Зілля замерзання','Poción de congelación'],
 [QC_REGEN_POTION,'◇','Regeneration Potion','Зелье регенерации','Зілля регенерації','Poción de regeneración'],
 [QC_ABSORB_POTION,'◇','Absorption Potion','Зелье поглощения','Зілля поглинання','Poción de absorción'],
 [QC_RESIST_POTION,'◇','Resistance Potion','Зелье сопротивления','Зілля опору','Poción de resistencia'],
 ...[...QC_SPLASH_POTIONS].map(([id,[base,color,...names]])=>[id,'◇',...names]),...qc16PotionNames()
];
for(const [id,icon,...names] of QC_BREW_LABELS){ITEM_EMOJI[id]=icon;qcNameItem(id,names)}
for(const [id,[base]] of QC_STRONG_POTIONS){
 const names=['en','ru','uk','es'].map(l=>I18N[l].items[base]+' II');ITEM_EMOJI[id]='◇';qcNameItem(id,names);QC_BREW_LABELS.push([id,'◇',...names]);
}
for(const [l,name] of Object.entries({en:'Gunpowder',ru:'Порох',uk:'Порох',es:'Pólvora'}))I18N[l].items[98]=name;
for(const [l,name] of Object.entries({en:'Ice Shard',ru:'Ледышка',uk:'Крижинка',es:'Fragmento de hielo'}))I18N[l].items[85]=name;
T[QC_WART]=[240,240,240];T[QC_WART_RIPE]=[135,135,135];T[QC_BREWER]=[140,140,140];
const QC_BREW_RECIPES=QCBrewing.baseRecipes({QC_RABBIT_FOOT,QC_AWKWARD,QC_LEAP_POTION,QC_WART,QC_WATER_FLASK,QC_SUGAR,QC_SWIFT_POTION,I_MAGMA_CREAM,QC_FIRE_POTION,QC_RESIST_POTION,QC_HEAL_POTION,QC_NIGHT_POTION,QC_POWER_POTION,QC_POISON_POTION,QC_FREEZE_POTION,QC_DRAGON_FLASK,QC_WEAKNESS_POTION});
QC_BREW_RECIPES.set(QC_WITHER_ROSE,[QC_AWKWARD,QC_WITHER_POTION]);
const QC_WART_IDS=[QC_WART,QC_WART_RIPE];
const qcBrewLang=(en,ru,uk,es)=>qcPackLocalizedText?.[cfg.lang]?.get(en)||({en,ru,uk,es})[cfg.lang]||en;
let qcBrewPos=null,qcBrewLive=null,qcWartTimer=0;
const qcDragonShots=[],qcDragonClouds=[],qcWartTimers=new Map();
function qcBrewXP(count){
 if(gameMode!=='survival')return;
 if(typeof qcAwardXP==='function')qcAwardXP(count);
 else {qcMobXp+=count;qcXPUI();dirty=true}
}
function qcBrewKey(p){return qcDimName+':'+p.join(',')}
function qcBrewStore(){return qcProgress.brewers||(qcProgress.brewers={})}
function qcBrewTake(id){
 if(gameMode==='creative')return true;
 if(!(P.inv[id]>0))return false;
 qcTakeInvStack(id,qcHeldStack(id),1);
 dirty=true;renderBar();return true;
}
function qcBrewGive(id){
 if(!id)return;
 giveToHotbar(id,1);dirty=true;renderBar();
}
function qcRenderBrew(){
 const grid=$('craft-grid'),p=qcBrewPos;
 grid.replaceChildren();grid.classList.add('qc-brew-grid');qcBrewLive=null;
 if(!p||get(...p)!==QC_BREWER)return;
 const list=qcBrewStore(),k=qcBrewKey(p),s=list[k]||(list[k]={bottle:0,fuel:0,time:0});
 const inv=tr().items, lang=qcBrewLang;
 const has=id=>gameMode==='creative'||P.inv[id]>0;
 const node=(tag,text,cls)=>{
  const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;
 };
 const button=(parent,icon,caption,fn,disabled=false)=>{
  const b=node('button',null,'craft-btn');b.type='button';b.disabled=disabled;
  if(icon)b.append(qcCloneIcon(icon));b.append(node('span',caption));b.onclick=()=>{fn();qcRenderBrew();save()};parent.append(b);return b;
 };
 const card=(parent,label)=>{
  const e=node('section',null,'qc-brew-card');e.append(node('h4',label));parent.append(e);return e;
 };
 const header=node('div',null,'qc-brew-head'),intro=node('div');
 intro.append(node('h3',inv[QC_BREWER]),node('p',lang(
  'Water bottle → Nether wart → potion ingredient. Gunpowder makes a splash potion. Blaze powder fuels each step.',
  'Колба воды → незерский нарост → ингредиент зелья. Порох превращает зелье во взрывное. На каждый шаг нужно топливо.',
  'Пляшка води → незерський наріст → інгредієнт зілля. Порох робить зілля вибуховим. Для кожного кроку потрібне паливо.',
  'Frasco de agua → verruga del Nether → ingrediente. La pólvora hace la poción arrojadiza. Cada paso requiere combustible.')));
 header.append(qcCloneIcon(QC_BREWER),intro);grid.append(header);
 const slots=node('div',null,'qc-brew-slots');grid.append(slots);
 const bottle=card(slots,lang('1. Bottle','1. Колба','1. Пляшка','1. Frasco'));
 if(!s.bottle){
  const available=[QC_WATER_FLASK,QC_AWKWARD,...QC_SPLASH_BY_BASE.keys(),...QC_SPLASH_POTIONS.keys(),...QC16_LINGERING.keys()];
  // Survival offers only bottles the player has; in Creative the stand doubles as a test bench.
  for(const id of available.filter(i=>i===QC_WATER_FLASK||has(i)))
   button(bottle,id,id===QC_WATER_FLASK?lang('Insert water bottle','Поставить колбу воды','Поставити пляшку води','Colocar frasco de agua'):lang('Insert: ','Поставить: ','Поставити: ','Colocar: ')+inv[id],()=>{if(qcBrewTake(id))s.bottle=id},!has(id));
 }
 else button(bottle,s.bottle,(s.time>0?'':lang('Collect: ','Забрать: ','Забрати: ','Recoger: '))+inv[s.bottle],()=>{
  if(s.time>0)return;qcBrewGive(s.bottle);s.bottle=0;dirty=true;
 },s.time>0);
 const fuel=card(slots,lang('2. Fuel','2. Топливо','2. Паливо','2. Combustible')),meter=node('progress');
 meter.max=20;meter.value=s.fuel;meter.setAttribute('aria-label',lang('Brewing fuel','Топливо зельеварки','Паливо стійки','Combustible'));
 fuel.append(meter);
 button(fuel,302,inv[302]+' · '+s.fuel+'/20',()=>{if(s.fuel<20&&qcBrewTake(302)){s.fuel=Math.min(20,s.fuel+5);dirty=true}},s.time>0||s.fuel>=20||!has(302));
 const actions=card(grid,lang('3. Ingredient and result','3. Ингредиент и результат','3. Інгредієнт і результат','3. Ingrediente y resultado'));
 if(s.time>0){
  const title=node('p',lang('Brewing: ','Варится: ','Вариться: ','Preparando: ')+inv[s.to],'qc-brew-status');
  title.setAttribute('role','status');
  const progress=node('progress');progress.max=6;progress.value=6-s.time;progress.setAttribute('aria-label',title.textContent);
  const timer=node('p',Math.ceil(s.time)+' '+lang('s','с','с','s'));
  actions.append(title,progress,timer);qcBrewLive={key:k,progress,timer};
 }else{
  if(!s.bottle)actions.append(node('p',lang('Insert a water bottle to see recipes.','Поставь колбу воды, чтобы увидеть рецепты.','Постав пляшку води, щоб побачити рецепти.','Coloca un frasco de agua para ver recetas.')));
  const items=node('div',null,'qc-brew-recipes');actions.append(items);
  let choices=0;
  const splash=QC_SPLASH_BY_BASE.get(s.bottle);
  const base=QC_SPLASH_POTIONS.get(s.bottle)?.[0]??s.bottle,strong=QC_STRONG_BY_BASE.get(base);
  const recipes=[...QC_BREW_RECIPES];
  if(splash)recipes.push([98,[s.bottle,splash]]);
  const lingering=QC16_LINGERING_BY_SPLASH.get(s.bottle);
  if(lingering)recipes.push([QC_DRAGON_FLASK,[s.bottle,lingering.potion]]);
  if(strong)recipes.push([517,[s.bottle,QC_SPLASH_POTIONS.has(s.bottle)?QC_SPLASH_BY_BASE.get(strong):strong]]);
  for(const [ingredient,[from,to]] of recipes){
   if(from!==s.bottle||from===to)continue;choices++;
   button(items,ingredient,inv[ingredient]+' → '+inv[to],()=>{
    if(s.time>0||s.fuel<1||!qcBrewTake(ingredient))return;
    s.fuel--;s.time=6;s.to=to;s.ingredient=ingredient;dirty=true;sfx('craft');
   },s.fuel<1||!has(ingredient));
  }
  if(choices&&!s.fuel)actions.append(node('p',lang('Add blaze powder to start brewing.','Добавь огненный порошок, чтобы начать варку.','Додай вогняний порошок, щоб почати варіння.','Añade polvo de blaze para preparar.')));
  if(s.bottle&&!choices)actions.append(node('p',lang('Ready to collect the potion.','Зелье готово. Можно забрать.','Зілля готове, його можна забрати.','La poción está lista para recoger.')));
 }
}
function qcDragonLaunch(m){
 if(qcDragonShots.length>=8)return;
 const p=new THREE.Vector3(m.x,m.y+1.6,m.z);
 const v=new THREE.Vector3(P.x,P.y+.55,P.z).sub(p).normalize().multiplyScalar(8);
 const mesh=new THREE.Mesh(qcShotGeo,new THREE.MeshBasicMaterial({color:0xad3cd0}));mesh.position.copy(p);scene.add(mesh);
 qcDragonShots.push({mesh,v,t:5});qcMobAttackSound(m,'projectile');
}
function qcDragonImpact(p){
 if(qcDragonClouds.length>=16)qcDragonClouds.shift();
 qcDragonClouds.push({x:p.x,y:p.y,z:p.z,t:30,pulse:0});
}
function qcClearBrewingVisuals(){
 qcClearEffectBubbles();qc16ClearClouds();
 for(const o of qcSplashShots)disposeMesh(o.mesh,true);qcSplashShots.length=0;
 for(const o of qcDragonShots)disposeMesh(o.mesh,true);
 qcDragonShots.length=qcDragonClouds.length=0;qcBrewPos=qcBrewLive=null;qcWartTimers.clear();qcWartTimer=0;
 for(let k=0;k<data.length;k++)if(data[k]===QC_WART)qcWartTimers.set(k,12+Math.random()*24);
}
function qcStepBrewing(dt){
 if(!dt)return;
 if(playing){qcStepSplashes(dt);qc16TickClouds(dt)}
 for(let i=qcDragonShots.length-1;i>=0;i--){
  const o=qcDragonShots[i],p=o.mesh.position;
  const steps=Math.max(1,Math.ceil(dt*35));
  let impact=false;
  for(let n=0;n<steps;n++){
   const q=p.clone().addScaledVector(o.v,dt/steps);
   if(!inside(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z))){o.t=0;break}
   if(qcSolid(get(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z)))){impact=true;break}
   p.copy(q);
   if(Math.hypot(P.x-p.x,P.y+.7-p.y,P.z-p.z)<.8){impact=true;break}
  }
  if(impact|| (o.t-=dt)<=0){
   if(impact)qcDragonImpact(p);
   disposeMesh(o.mesh,true);qcDragonShots.splice(i,1);
  }
 }
 for(let i=qcDragonClouds.length-1;i>=0;i--){
  const o=qcDragonClouds[i];
  if((o.t-=dt)<=0){qcDragonClouds.splice(i,1);continue}
  if((o.pulse-=dt)<=0){o.pulse=.48;
   for(let j=0;j<5;j++){const a=Math.random()*Math.PI*2,r=Math.random()*2;spawnParticles(o.x-.5+Math.cos(a)*r,o.y-.65,o.z-.5+Math.sin(a)*r,'#ae48e4',2)}
   if(gameMode==='survival'&&P.hp>0&&Math.hypot(P.x-o.x,(P.y+.55-o.y)*1.15,P.z-o.z)<2.35)damagePlayer(2,true,null,'breath');
   for(const m of mobs)if(m.hp>0&&!m.dead&&m.qcType!=='dragon'&&Math.hypot(m.x-o.x,m.y+.5-o.y,m.z-o.z)<2.15){m.hp--;qcMarkMobHurt(m,.30);if(m.hp<=0)m.dead=.45}
  }
 }
 const list=qcBrewStore();
 for(const [k,s] of Object.entries(list)){
  if(!k.startsWith(qcDimName+':')||!s||!(s.time>0))continue;
  const p=k.split(':')[1].split(',').map(Number);
  if(get(...p)!==QC_BREWER){delete list[k];dirty=true;continue}
  if((s.time-=dt)<=0){s.time=0;s.bottle=s.to;s.to=s.ingredient=0;qcBrewXP(2);dirty=true}
 }
 if(qcBrewPos&&!$('inv').classList.contains('hide')&&!$('craft-grid').classList.contains('hide')){
  const key=qcBrewKey(qcBrewPos),s=list[key];
  if(qcBrewLive?.key===key&&s){
   if(s.time>0){qcBrewLive.progress.value=6-s.time;qcBrewLive.timer.textContent=Math.ceil(s.time)+' '+qcBrewLang('s','с','с','s')}
   else qcRenderBrew();
  }
 }
}
function qcStepWart(dt){
 qcWartTimer+=dt;
 if(qcWartTimer>=1){
  for(const [k,t] of qcWartTimers){
   const y=qcIndexY(k),z=(k/N|0)%N,x=k%N;
   if(get(x,y,z)!==QC_WART){qcWartTimers.delete(k);continue}
   if(get(x,y-1,z)!==198){setBlock(x,y,z,0,true);spawnDrop(x+.5,y+.2,z+.5,QC_WART);continue}
   if(t>qcWartTimer){qcWartTimers.set(k,t-qcWartTimer);continue}
   qcWartTimers.delete(k);setBlock(x,y,z,QC_WART_RIPE,true);
  }
  qcWartTimer=0;
 }
}
function qcExchangeBottle(from,to){
 if(gameMode==='survival'){
  qcTakeInvStack(from,qcHeldStack(from),1);
  if(!qcInventoryRoom(to)){spawnDrop(P.x,P.y+.3,P.z,to,0,1,0,.8);renderBar();dirty=true;sfx('plc');return}
  P.inv[to]=(P.inv[to]||0)+1;
 }else if(!(P.inv[to]>0)&&!qcCreativeAcquire(to,1))return;
 const index=qcUnusedStack(to,true);if(index>=0)qcSetHotStack(activeSlot,to,index);else qcSetHotStack(activeSlot,to,0);dirty=true;renderBar();showItemName(to);haptic();sfx('plc');
}
function qcBrewUse(put,id){
 if(!put)return false;
 const h=ray();
 if(h&&!sneakDown()&&get(...h.c)===QC_BREWER){openInv(true,'brewer',h.c);return true}
 if(id===QC_BOTTLE){
  const eye=qcEyeOrigin(),dir=qcEyeDirection();
  for(const o of qcDragonClouds){
   const v=new THREE.Vector3(o.x,o.y,o.z).sub(eye),along=v.dot(dir);
   if(along>0&&along<Math.min(6,h?.dist??6)&&v.addScaledVector(dir,-along).length()<1.9){
    qcExchangeBottle(id,QC_DRAGON_FLASK);return true;
   }
  }
  for(let t=.02;t<Math.min(5.8,h?.dist??5.8);t+=.10){
   const b=get(Math.floor(eye.x+t*dir.x),Math.floor(eye.y+t*dir.y),Math.floor(eye.z+t*dir.z));
   if(isWater(b)){qcExchangeBottle(id,b===210?QC_PEARL_FLASK:QC_WATER_FLASK);return true}
  }
  return true;
 }
 if(id===QC_XP_BOTTLE||QC_SPLASH_POTIONS.has(id)||QC16_LINGERING.has(id))return qcTryHeldThrow(id);
 if(id!==QC_WATER_FLASK&&id!==QC_PEARL_FLASK&&!QC_SPLASH_BY_BASE.has(id))return false;
 qcApplyPotion(id);
 if(gameMode==='survival')qcExchangeBottle(id,QC_BOTTLE);
 updateStatsUI();sfx('eat',{qcDrink:true});return true;
}

for(const [id,tile,...names] of QC_DIM_BLOCKS){T[id]=[tile,tile,tile];qcNameItem(id,names)}
T[201]=[238,100,98];T[202]=[239,101,98];
T[240]=[240,240,240];T[241]=[241,241,241];
const QC_DIM_WOOD_ENDS=[
 [203,251,['#421a32','#692743','#87314b','#aa4660','#c16879','#e3919b']],
 [204,252,['#123938','#1c5352','#247573','#328882','#55a69b','#84cab9']],
 [243,253,['#254d57','#347582','#45969a','#61aca8','#89c8b5','#acddca']]
];
// Stretched grain and long even courses read as boards instead of masonry.
for(const [,planks,colors] of QC_DIM_WOOD_ENDS){
 const tile=T[planks][1];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const course=Math.floor(y/4),row=y%4;
  const grain=Math.sin(x*.46+course*1.8+y*.69)+.42*Math.cos(x*.81-y*1.34);
  const knot=(x+5*course)%16;
  const shade=row===0?1:row===1?3:(row===2&&knot>=6&&knot<=10&&grain>.37)?4:grain<-.48?3:2;
  cx.fillStyle=colors[shade];cx.fillRect(tile*16+x,y,1,1);
 }
}
function qcPaintDimWoodEnd(tile,colors,plank,phase=null){QCAtlas.paintWoodEnd(cx,tile,colors,plank,phase)}
for(const [i,[log,planks,colors]] of QC_DIM_WOOD_ENDS.entries())for(const [part,id] of [log,planks].entries()){
 const tile=QC_WOOD_END_TILE+i*2+part;
 T[id]=[tile,T[id][1],tile];COL[tile]=colors[2];
 qcPaintDimWoodEnd(tile,colors,part===1);
}
tex.needsUpdate=true;
const QC_END_LOG=8850,QC_END_PLANKS=8851,QC_END_SLAB=8852,QC_END_STAIRS=8854,QC_END_FENCE=8862,QC_END_GATE=8863,QC_END_BOAT=8867,QC_END_HATCH=8868,QC_END_DOOR=8884,QC_END_SIGN=8900;
const QC_END_WOOD_SIDE=410,QC_END_WOOD_HEART=411,QC_END_WOOD_PLANK=412,QC_END_WOOD_HATCH=413,QC_END_WOOD_DOOR=414;
const QC_END_WOOD_COLORS=['#352947','#513c69','#654c80','#8968a5','#bd98d2','#e5c7f0'];
const QC_END_WOOD_NAMES=[
 ['Purple End Log','Фиолетовое бревно Края','Фіолетова колода Енду','Tronco morado del End'],
 ['End Planks','Доски Края','Дошки Енду','Tablones del End'],
 ['End Slab','Плита Края','Плита Енду','Losa del End'],
 ['End Stairs','Ступеньки Края','Сходи Енду','Escaleras del End'],
 ['End Fence','Забор Края','Паркан Енду','Valla del End'],
 ['End Fence Gate','Калитка Края','Хвіртка Енду','Puerta de valla del End'],
 ['End Boat','Лодка Края','Човен Енду','Bote del End'],
 ['End Trapdoor','Люк Края','Люк Енду','Trampilla del End'],
 ['End Door','Дверь Края','Двері Енду','Puerta del End'],
 ['End Sign','Табличка Края','Табличка Енду','Cartel del End']
];
T[QC_END_LOG]=[QC_END_WOOD_HEART,QC_END_WOOD_SIDE,QC_END_WOOD_HEART];T[QC_END_PLANKS]=Array(3).fill(QC_END_WOOD_PLANK);
qcNameItem(QC_END_LOG,QC_END_WOOD_NAMES[0]);qcNameItem(QC_END_PLANKS,QC_END_WOOD_NAMES[1]);
COL[QC_END_WOOD_SIDE]='#63487e';COL[QC_END_WOOD_HEART]=QC_END_WOOD_COLORS[2];COL[QC_END_WOOD_PLANK]='#a67eb6';
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const bend=Math.floor(Math.sin(y*.50+x*.67)*1.7),groove=(x+bend+18)%6,grain=(x*19+y*13+x*y)%23;
 cx.fillStyle=groove===0?'#382b4b':groove===1?'#51385f':grain===4?'#9a72ad':groove===2?'#755487':'#63487e';
 cx.fillRect(QC_END_WOOD_SIDE*16+x,y,1,1);
 const stagger=(x+8*((y>>2)%2))%16;
 cx.fillStyle=y%4===0?'#76558b':stagger===0?'#866296':y%4===1?'#c79ace':grain<3?'#986ea7':'#ad82ba';
 cx.fillRect(QC_END_WOOD_PLANK*16+x,y,1,1);
}
qcPaintDimWoodEnd(QC_END_WOOD_HEART,QC_END_WOOD_COLORS,false);
tex.needsUpdate=true;

function qcAnimateDimWoodEnds(phase){
 for(let i=0;i<2;i++)for(let part=0;part<2;part++){
  const tile=QC_WOOD_END_TILE+i*2+part;
  if(!qcPackTiles.has(tile))qcPaintDimWoodEnd(tile,QC_DIM_WOOD_ENDS[i][2],part===1,phase+i*1.4);
 }
}
// Oak keeps the original boat ID so old saves and dropped items remain compatible.
const QC_BOAT_TYPES=new Map([
 [QC_END_BOAT,[QC_END_PLANKS,[0x73528a,0xae80be,0xc093cc,0x614672,0xb186c5],...QC_END_WOOD_NAMES[6]]],
 [QC_BOAT,[4,[0xa46939,0xc28b53,0xce9a62,0x80512b,0xca9257],'Oak Boat','Дубовая лодка','Дубовий човен','Bote de roble']],
 [1660,[20,[0xb79461,0xd4b982,0xe5c994,0x8d704f,0xcfb180],'Birch Boat','Берёзовая лодка','Березовий човен','Bote de abedul']],
 [1661,[22,[0x5c3c27,0x845c3e,0x977055,0x423020,0x896447],'Spruce Boat','Еловая лодка','Ялиновий човен','Bote de abeto']],
 [1662,[101,[0x9c5842,0xbe7d60,0xcf9173,0x7d4537,0xc68b70],'Jungle Boat','Тропическая лодка','Тропічний човен','Bote de jungla']],
 [1663,[251,[0x692743,0x91405c,0xb46077,0x421a32,0xa45269],'Crimson Boat','Багровая лодка','Багряний човен','Bote carmesí']],
 [1664,[252,[0x1c5352,0x328882,0x55a69b,0x123938,0x38928b],'Warped Boat','Искажённая лодка','Химерний човен','Bote distorsionado']],
 [1665,[253,[0x347582,0x45969a,0x7cbbb4,0x254d57,0x61aca8],'Sift Boat','Лодка Сифта','Човен Сифту','Bote de Sift']]
]);
for(const [id,[,,...names]] of QC_BOAT_TYPES){ITEM_EMOJI[id]='boat';qcNameItem(id,names)}
 for(const [id,emoji,...names] of QC_DIM_ITEMS){ITEM_EMOJI[id]=emoji;qcNameItem(id,names)}
for(const id of [205,206,244])LEAF_SET.add(id);
const QC_PORTAL_BLOCKS=new Set([231,232,236,238,239]);
const qcPortalCells=new Set(),QC_PORTAL_DIRECTIONS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
let qcPortalSoundClock=0,qcPortalMobQueue={};
function qcPortalIndex(k){
 return [k%N,qcIndexY(k),Math.floor(k/N)%N];
}
for(const [id,tile,...names] of [
 [460,243,'Dungeon Bricks','Кирпичи подземелья','Цегла підземелля','Ladrillos de mazmorra'],
 [461,244,'Mossy Dungeon Bricks','Мшистые кирпичи подземелья','Моховита цегла підземелля','Ladrillos musgosos de mazmorra'],
 [462,245,'Cracked Dungeon Bricks','Треснувшие кирпичи подземелья','Тріснута цегла підземелля','Ladrillos agrietados de mazmorra'],
 [466,255,'Clay','Глина','Глина','Arcilla'],
 [556,246,'Flowering Azalea','Цветущая азалия','Квітуча азалія','Azalea florecida']
]){T[id]=[tile,tile,tile];qcNameItem(id,names)}
const SNOW_LAYERS=[83,160,161,162,163,164,165,166];
const snowDepth=id=>SNOW_LAYERS.indexOf(id)+1;
const isSnowLayer=id=>id===83||id>=160&&id<=166;
for(const id of SNOW_LAYERS.slice(1))T[id]=T[83];
const QC_CAVE_BLOCKS=[211,212,213,214,215,216,217,218,219,226,227,228];
const QC_AMETHYST_CLUSTER=228;
// Keep the original floor-facing ID; new facings travel as ordinary block IDs.
const QC_AMETHYST_FACINGS=[QC_AMETHYST_CLUSTER,9911,9912,9913,9914,9915];
const qcAmethystFacing=id=>id===QC_AMETHYST_CLUSTER?0:id>=9911&&id<=9915?id-9910:-1;
const qcAmethystCluster=id=>qcAmethystFacing(id)>=0;
const qcAmethystSupported=(x,y,z,id)=>{
 const normal=QC_ROD_NORMALS[qcAmethystFacing(id)];
 if(!normal)return false;
 const support=get(x-normal[0],y-normal[1],z-normal[2]);
 return !soft(support)&&!SHAPED.has(support);
};
const QC_AMETHYST_PARTS=[[4,0,4,12,3,12],[6,3,5,11,11,10],[7,11,6,10,15,9],[3,3,8,6,8,12],[10,3,9,14,9,13]];
const QC_AMETHYST_BOXES=QC_AMETHYST_FACINGS.map((id,facing)=>QC_AMETHYST_PARTS.map(([x0,y0,z0,x1,y1,z1])=>{
 switch(facing){
  case 1:return [x0,16-y1,16-z1,x1,16-y0,16-z0];
  case 2:return [y0,16-x1,z0,y1,16-x0,z1];
  case 3:return [16-y1,x0,z0,16-y0,x1,z1];
  case 4:return [x0,16-z1,y0,x1,16-z0,y1];
  case 5:return [x0,z0,16-y1,x1,z1,16-y0];
  default:return [x0,y0,z0,x1,y1,z1];
 }
}));
const qcCaveLabels={
 en:['Moss Block','Moss Mat','Stalagmite','Packed Cave Ice','Sulfur Rock','Sulfur Crystal','Deep Sculk','Stalactite','Icicle','Calcite','Amethyst Block','Amethyst Cluster'],
 ru:['Моховой блок','Моховой ковёр','Сталагмит','Плотный пещерный лёд','Серная порода','Кристалл серы','Глубинный скалк','Сталактит','Сосулька','Кальцит','Аметистовый блок','Скопление аметиста'],
 uk:['Моховий блок','Моховий килим','Сталагміт','Щільний печерний лід','Сірчана порода','Кристал сірки','Глибинний скалк','Сталактит','Бурулька','Кальцит','Аметистовий блок','Скупчення аметисту'],
 es:['Bloque de musgo','Alfombra de musgo','Estalagmita','Hielo compacto de cueva','Roca sulfurosa','Cristal de azufre','Sculk profundo','Estalactita','Carámbano','Calcita','Bloque de amatista','Cúmulo de amatista']
};
for(const [j,id] of QC_CAVE_BLOCKS.entries()){
 const tile=j<9?108+j:124+j-9;T[id]=[tile,tile,tile];
 for(const [lang,labels] of Object.entries(qcCaveLabels))if(I18N[lang])I18N[lang].items[id]=labels[j];
}
ITEM_EMOJI[349]='🔹';
for(const [l,label] of Object.entries({en:'Amethyst Shard',ru:'Осколок аметиста',uk:'Уламок аметисту',es:'Fragmento de amatista'}))
 if(I18N[l])I18N[l].items[349]=label;
const QC_TAIGA=[229,235,237,255,158];
const qcTaigaLabels={
 en:['Taiga Grass','Podzol','Wild Berry Bush','Red Mushroom','Brown Mushroom'],
 ru:['Таёжная трава','Подзол','Куст диких ягод','Красный гриб','Коричневый гриб'],
 uk:['Тайгова трава','Підзол','Кущ диких ягід','Червоний гриб','Коричневий гриб'],
 es:['Césped de taiga','Podzol','Arbusto de bayas','Hongo rojo','Hongo marrón']
};
for(const [j,id] of QC_TAIGA.entries()){
 T[id]=j===0?[149,154,2]:[149+j,149+j,149+j];
 for(const [lang,labels] of Object.entries(qcTaigaLabels))if(I18N[lang])I18N[lang].items[id]=labels[j];
}
const PLANT=new Set([QC_WART,QC_WART_RIPE,43,44,45,62,75,76,QC_SPRUCE_SAPLING,77,91,102,103,117,237,255,158]), DOOR_CLOSED=new Set([58,59,60,113]), DOOR_OPEN=new Map([[58,72],[59,73],[60,74],[113,115]]), DOOR=new Set([...DOOR_CLOSED,...DOOR_OPEN.values()]), OPEN_DOOR=new Set(DOOR_OPEN.values()), FENCE=new Set([53,111]), GATE=new Map([[54,71],[112,114]]), OPEN_GATE=new Set(GATE.values()), SHAPED=new Set([83,35,48,116,49,50,212,213,216,218,219,228,...SLAB_VARIANTS.keys(),...SNOW_LAYERS,...FENCE,...GATE.keys(),...OPEN_GATE,...DOOR]);
for(const id of [208,QC_CHORUS_FLOWER,240,241,242,455,456,457,556])PLANT.add(id);
for(const id of [...QC_PORTAL_BLOCKS,233,234,QC_CHORUS_FLOWER])SHAPED.add(id);
 SHAPED.add(QC_BREWER);
// Qubecraft 1.4 foliage: independent voxel states and a curated flower-to-dye palette.
const QC_TALL_GRASS=6600,QC_TALL_GRASS_TOP=6601,QC_FERN=6602,QC_CACTUS_FLOWER=6603,QC_DESERT_GRASS=6604,QC_TALL_FERN=6605,QC_TALL_FERN_TOP=6606,QC_DESERT_GRASS_TILE=417;
const QC_TALL_FERN_TILES=[1522,1523];
const QC_DYE_FLOWERS=[
 [405,'Oxeye Daisy','Ромашка','Ромашка','Margarita','#fbf6e7','#c8d1d0',['Plains','Mountains']],
 [140,'Black Tulip','Чёрный тюльпан','Чорний тюльпан','Tulipán negro','#59334f','#2d2034',['Swamp','Plains']],
 [141,'Silver Aster','Серебристая астра','Срібляста айстра','Áster plateado','#acadbc','#777d8c',['Mountains','Plains']],
 [142,'Orange Tulip','Оранжевый тюльпан','Помаранчевий тюльпан','Tulipán naranja','#ffab4e','#d46326',['Plains','Taiga']],
 [143,'Green Hellebore','Зелёный морозник','Зелений морозник','Eléboro verde','#a9c374','#607737',['Taiga','Jungle']],
 [144,'Allium','Декоративный лук','Декоративна цибуля','Allium','#b566d0','#753fa1',['Plains','Mountains']],
 [145,'Pink Tulip','Розовый тюльпан','Рожевий тюльпан','Tulipán rosa','#fca4c3','#c34f7b',['Plains','Jungle']],
 [146,'Chocolate Cosmos','Шоколадная космея','Шоколадна космея','Cosmos de chocolate','#9d5c45','#582e27',['Jungle','Swamp']],
 [147,'Indigo Iris','Ирис индиго','Ірис індиго','Iris índigo','#6863ca','#414686',['Swamp','Taiga']],
 [148,'Blue Orchid','Голубая орхидея','Блакитна орхідея','Orquídea azul','#86d7f3','#3a82b7',['Swamp','Jungle']],
 [149,'Dusky Violet','Сумеречная фиалка','Сутінкова фіалка','Violeta oscura','#887e97','#484d68',['Mountains','Taiga']],
 [150,'Lime Zinnia','Лаймовая цинния','Лаймова майорця','Zinnia lima','#c7e57b','#86b341',['Plains','Jungle']]
].map((v,i)=>[6610+i,...v]);
const qcFlowerDyeByBiome=new Map();
function qcPaintPlantTile(tile,paint){QCFoliage.paintPlantTile(cx,tile,paint)}
const qcGrassBlade=QCFoliage.grassBlade;
const qcGrassGreen=['#a7ce65','#71a84c','#407a39'],qcFernGreen=['#9cbf61','#659447','#396233'];
const qcDesertGrassColors=['#e0c38a','#c2a46c','#a78a55'];
COL[QC_DESERT_GRASS_TILE]=qcDesertGrassColors[1];
qcPaintPlantTile(QC_DESERT_GRASS_TILE,(x,y)=>qcGrassBlade(x,y,[[5,1,9,.53],[6,4,6,.48],[8,8,5,.58],[9,11,7,.55],[11,14,10,.48],[8,3,11,.4]],qcDesertGrassColors));
qcPaintPlantTile(32,(x,y)=>qcGrassBlade(x,y,[[5,1,7,.8],[6,4,5,.55],[8,8,4,.7],[9,11,6,.8],[11,15,9,.65],[8,2,10,.7]],qcGrassGreen));
// Existing Dead Bush keeps its ID so saved shrubs become the shorter model too.
qcPaintPlantTile(39,(x,y)=>{
 const h=15-y;
 if(h<0||h>8)return '';
 const branch=Math.abs(x-7.5)<.8&&h<6||
  h>=3&&Math.abs(x-(8+(h-3)*1.05))<.75||
  h>=2&&Math.abs(x-(7-(h-2)*.9))<.74||
  h>=4&&h<=6&&Math.abs(x-(4-(h-4)*.85))<.65;
 return branch?((x+2*y)%4<2?'#b89962':'#80603e'):'';
});
qcPaintPlantTile(440,(x,y)=>{
 // The lower stems continue into the corresponding bottom pixels of the upper tile.
 const stems=qcGrassBlade(x,y,[[4,3,0,.75],[7,7,0,.67],[8,9,0,.65],[11,12,0,.65],[7,1,5,.63],[9,15,6,.8],[11,14,10,.7]],qcGrassGreen);
 return stems;
});
qcPaintPlantTile(441,(x,y)=>qcGrassBlade(x,y,[[3,0,8,.4],[7,5,3,.52],[9,10,0,.58],[12,15,6,.45]],qcGrassGreen));
qcPaintPlantTile(442,(x,y)=>{
 const stem=x===8&&y>1;
 const t=y-4;
 if(stem)return (y%5?'#668946':'#9cbb55');
 for(let i=0;i<6;i++){
  const dy=t-i*2,reach=Math.min(7,2+i);
  if(dy< -1||dy>reach*.55)continue;
  const dx=Math.abs(x-8);
  if(dx>0&&dx<=reach&&Math.abs(dy-(reach-dx)*.40)<.84)return qcFernGreen[(x+y)%5<2?0:x<8?1:2];
 }
 return '';
});
function qcRegisterPlantArt(id,tile,labels){
 T[id]=[tile,tile,tile];PLANT.add(id);
 for(const [i,lang] of ['en','ru','uk','es'].entries())I18N[lang].items[id]=labels[i];
}
qcRegisterPlantArt(QC_TALL_GRASS,440,['Tall Grass','Высокая трава','Висока трава','Hierba alta']);
qcRegisterPlantArt(QC_TALL_GRASS_TOP,441,['Tall Grass','Высокая трава','Висока трава','Hierba alta']);
const qcTallFernNames=['Large Fern','\u0412\u044b\u0441\u043e\u043a\u0438\u0439 \u043f\u0430\u043f\u043e\u0440\u043e\u0442\u043d\u0438\u043a','\u0412\u0438\u0441\u043e\u043a\u0430 \u043f\u0430\u043f\u043e\u0440\u043e\u0442\u044c','Helecho grande'];
qcRegisterPlantArt(QC_TALL_FERN,QC_TALL_FERN_TILES[0],qcTallFernNames);
qcRegisterPlantArt(QC_TALL_FERN_TOP,QC_TALL_FERN_TILES[1],qcTallFernNames);
{
 const tint=['#294d35','#407348','#659953','#9abb63'];
 const colors=new Uint8Array(16*32);
 const pixel=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<16&&y>=0&&y<32)colors[x+y*16]=Math.max(colors[x+y*16],c);};
 const stem=y=>7.5+1.45*Math.sin((y-5)*.19);
 // Sweeping paired fronds with short, staggered leaflets growing from one stem.
 for(let y=1;y<32;y++){pixel(stem(y),y,2+(y%7===2));if(y>12)pixel(stem(y)-.66,y,1);}
 for(const [row,reach,lift] of [[5,2,3],[9,4,4],[13,5,4],[17,6.8,5],[21,6.3,4],[25,5,3],[28,3,2]]){
  for(const side of [-1,1]){
   const r=reach-(side===1?.1:.4),base=row+(side===1?1:0);
   for(let d=.5;d<=r;d+=.45){
    const t=d/r,x=stem(base)+d*side,y=base-lift*t*t;
    pixel(x,y,3);
    if(t>.19&&t<.96){pixel(x-side*.33,y-1,2+(d*3|0)%2);pixel(x-side*.9,y+1,1);}
    if(t<.73&&t>.28&&(d*3|0)%2===0)pixel(x+side*.3,y-2,2);
   }
  }
 }
 for(const [half,tile] of QC_TALL_FERN_TILES.entries()){
  if(!qcAtlasClaim(tile,'large-fern/'+half))continue;
  const x0=qcAtlasTileX(tile),y0=qcAtlasPixelY(tile);
  cx.clearRect(x0,y0,16,16);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const c=colors[x+(y+(1-half)*16)*16];if(!c)continue;
   cx.fillStyle=tint[c-1];cx.fillRect(x0+x,y0+y,1,1);
  }
  COL[tile]=tint[2];
 }
}
// Transparent silk strands are drawn into the atlas and use the ordinary lit crossed planes.
const QC_COBWEB=8950,QC_COBWEB_TILE=479;
qcRegisterPlantArt(QC_COBWEB,QC_COBWEB_TILE,['Cobweb','Паутина','Павутина','Telaraña']);
COL[QC_COBWEB_TILE]='#c6d0db';
function qcCobwebPixels(){
 const pixels=Array(256).fill(0),center=[7,7],rim=[[6,0],[12,1],[15,6],[13,12],[8,15],[2,13],[0,8],[1,2]];
 const line=(a,b,shade)=>{
  const steps=Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
  for(let p=0;p<=steps;p++){
   const t=steps?p/steps:0,x=Math.round(a[0]+(b[0]-a[0])*t),y=Math.round(a[1]+(b[1]-a[1])*t);
   pixels[x+y*16]=Math.max(shade,pixels[x+y*16]);
  }
 };
 for(const end of rim)line(center,end,2);
 for(const [i,scale] of [.34,.60,.83].entries()){
  const ring=rim.map(([x,y],j)=>[Math.round(7+(x-7)*(scale+((j+2*i)%3-1)*.05)),Math.round(7+(y-7)*(scale+((j+2*i)%3-1)*.05))]);
  ring.forEach((p,j)=>line(p,ring[(j+1)%ring.length],1+((i+j)%3===0?2:0)));
 }
 return pixels;
}
const qcCobwebArt=qcCobwebPixels();
qcPaintPlantTile(QC_COBWEB_TILE,(x,y)=>[null,'rgba(183,200,211,.68)','rgba(219,230,239,.88)','#eef3fa'][qcCobwebArt[x+y*16]]);
function qcCobwebDrop(tool,silk){return silk?QC_COBWEB:qcToolType(tool,'sword')?96:0;}

qcRegisterPlantArt(QC_FERN,442,['Fern','Папоротник','Папороть','Helecho']);
qcRegisterPlantArt(QC_DESERT_GRASS,QC_DESERT_GRASS_TILE,['Desert Grass','Пустынная трава','Пустельна трава','Hierba del desierto']);
const QC_SUNFLOWER=8220,QC_SUNFLOWER_TOP=8221;
const qcSunflower=id=>id===QC_SUNFLOWER||id===QC_SUNFLOWER_TOP;
const qcSunflowerSoil=id=>[1,2,55,106,229,235].includes(id);
const QC_SUN_STALK_TILE=435,QC_SUN_HEAD_TILE=436;
const qcSunflowerNames=['Sunflower','Подсолнух','Соняшник','Girasol'];
qcRegisterPlantArt(QC_SUNFLOWER,QC_SUN_STALK_TILE,qcSunflowerNames);
qcRegisterPlantArt(QC_SUNFLOWER_TOP,QC_SUN_HEAD_TILE,qcSunflowerNames);
COL[QC_SUN_STALK_TILE]='#668b32';COL[QC_SUN_HEAD_TILE]='#f3b72a';
const QC_SUNFLOWER_PIXELS=[
 '....yyy....','..oyyyyyo..','..yyyyyyy..','.yyydddyyy.',
 'yyydsssdyoy','yyydsssdyyy','oyydsssdyyo',
 '.yyydddyyy.','..yyyyyyy..','..oyyyyyo..','....yyy....'
];
const QC_SUNFLOWER_PALETTE=['#396326','#5b8c31','#83a937','#abc449','#916018','#c9871a','#f6bd23','#ffe262','#ab6e29','#7d4c27','#513125'];
qcPaintPlantTile(QC_SUN_STALK_TILE,(x,y)=>{
 const stem=x===7||x===8;if(stem)return QC_SUNFLOWER_PALETTE[x===7?2:0];
 const left=x>=2&&x<=7&&y>=5+((x-2)>>1)&&y<=7+((x-2)>>1);
 const right=x>=8&&x<=14&&y>=10-((x-8)>>1)&&y<=12-((x-8)>>1);
 return left||right?QC_SUNFLOWER_PALETTE[(x+y)%4===0?2:1]:'';
});
qcPaintPlantTile(QC_SUN_HEAD_TILE,(x,y)=>{
 const g=QC_SUNFLOWER_PIXELS[y-2]?.[x-2];if(!g||g==='.')return '';
 const p=QC_SUNFLOWER_PALETTE,n=(x*7+y*11+x*y)%9;
 return g==='s'?p[n<2?10:n<5?9:8]:g==='d'?p[n<3?9:8]:g==='o'?p[n<3?4:5]:p[n<3?7:6];
});
for(const [i,c] of QC_SUNFLOWER_PALETTE.entries()){cx.fillStyle=c;cx.fillRect(QC_SUN_STALK_TILE*16+i,15,1,1)}
qcRegisterPlantArt(QC_CACTUS_FLOWER,455,['Cactus Flower','Цветок кактуса','Квітка кактуса','Flor de cactus']);
COL[455]='#da64aa';
qcPaintPlantTile(455,(x,y)=>{
 const a=Math.abs(x-7.5),b=Math.abs(y-9);
 if(y>10&&y<16&&a<1)return '#649642';
 if(a<2&&b<2)return y===8?'#ffe76d':'#e89e46';
 if(a<=6&&b<=3&&(b<2||a>2&&a<5))return (x+y)%5<2?'#ffb9df':'#b64b96';
 if(a<2.5&&y>=4&&y<8)return y===4?'#ffc8e8':'#e075b5';
 return '';
});
for(const [i,l] of ['en','ru','uk','es'].entries())I18N[l].items[43]=['Short Grass','Низкая трава','Низька трава','Hierba corta'][i];
for(const [i,[id,dye,en,ru,uk,es,petal,shadow,biomes]] of QC_DYE_FLOWERS.entries()){
 const tile=443+i;
 COL[tile]=petal;qcRegisterPlantArt(id,tile,[en,ru,uk,es]);
 for(const bm of biomes){const list=qcFlowerDyeByBiome.get(bm)||[];list.push(id);qcFlowerDyeByBiome.set(bm,list)}
 qcPaintPlantTile(tile,(x,y)=>{
  const tulip=[1,3,6].includes(i),cx0=7.5+(i%3-1)*.5,cy=tulip?5:4+(i%2);
  const ox=Math.abs(x-cx0),oy=Math.abs(y-cy),r=ox*ox+oy*oy;
  if(tulip&&y>=2&&y<=8&&ox<=(y<4?3:y<7?3.6:2.5)&&(y>3||ox>=1.7||y===3))
   return (x+y)%5===0||x>cx0+1?shadow:petal;
  if(!tulip&&r<=((i%4===0)?14:11)&&((x+y)%7!==0||r<5))return r<3?(i===0?'#e9ad35':'#ffe09a'):(x+y)%5===0||y>cy+1?shadow:petal;
  if(y>=7&&(x===8||x===7&&y<11))return '#527e38';
  if(y>=9&&y<=13&&((x>=3&&x<=7&&10+(x-3>>1)===y)||(x>=9&&x<=12&&13-(x-9>>1)===y)))return (x+y)%3?'#80ad4c':'#4b7137';
  return '';
 });
}
COL[32]='#71a84c';COL[440]=COL[441]='#71a84c';COL[442]='#659447';tex.needsUpdate=true;
const qcTallGrass=id=>id===QC_TALL_GRASS||id===QC_TALL_GRASS_TOP;
const qcTallFern=id=>id===QC_TALL_FERN||id===QC_TALL_FERN_TOP;
const qcTallUndergrowth=id=>qcTallGrass(id)||qcTallFern(id);
const qcTallPlantTop=id=>id===QC_TALL_GRASS?QC_TALL_GRASS_TOP:id===QC_TALL_FERN?QC_TALL_FERN_TOP:0;
const qcTallPlantBase=id=>id===QC_TALL_GRASS_TOP?QC_TALL_GRASS:id===QC_TALL_FERN_TOP?QC_TALL_FERN:0;
const qcReplaceableGrass=id=>id===43||qcTallUndergrowth(id)||id===QC_FERN||id===QC_DESERT_GRASS;
const qcCaneSoil=id=>[1,2,5,64,106,229,235].includes(id);
function qcCaneGround(x,y,z){
 return qcCaneSoil(get(x,y-1,z))&&horizontal.some(([a,b])=>qcAquaticFluid(get(x+a,y-1,z+b))===9);
}
const qcCaneBases=new Set(),qcCactusBases=new Set();
let qcCaneTick=0;
// Bound each growth pass to nearby plants; sample without favoring the scan order.
function qcGrowthSample(roots,radius,limit,vertical=Infinity){
 const picked=[];let entries=0;
 for(const k of roots){
  const x=k%N,z=Math.floor(k/N)%N,y=qcIndexY(k),dx=x+.5-P.x,dz=z+.5-P.z;
  if(dx*dx+dz*dz>radius*radius||Math.abs(y+.5-P.y)>vertical)continue;
  const sample=[k,x,y,z];
  if(++entries<=limit)picked.push(sample);
  else {const i=Math.floor(Math.random()*entries);if(i<limit)picked[i]=sample;}
 }
 return picked;
}
function qcSeedCane(){
 qcCaneBases.clear();qcCactusBases.clear();qcCaneTick=0;
 for(let k=0;k<data.length;k++){
  const id=data[k];if(id!==77&&id!==61)continue;
  const below=data[qcBlockBelowKey(k)];
  if(id===77&&below!==77)qcCaneBases.add(k);
  if(id===61&&below!==61)qcCactusBases.add(k);
 }
}
function qcStepCane(dt){
 qcCaneTick+=dt;if(qcCaneTick<10)return;qcCaneTick%=10;
 let grown=0;
 for(const [k,x,y,z] of qcGrowthSample(qcCaneBases,27,32,18)){
  if(data[k]!==77||data[qcBlockBelowKey(k)]===77){qcCaneBases.delete(k);continue}
  if(!qcCaneGround(x,y,z))continue;
  let len=1;while(len<3&&get(x,y+len,z)===77)len++;
  if(len<3&&inside(x,y+len,z)&&!get(x,y+len,z)&&Math.random()<.09){
   setBlock(x,y+len,z,77,true);
   if(++grown>=2)break;
  }
 }
 grown=0;
 for(const [k,x,y,z] of qcGrowthSample(qcCactusBases,27,32,18)){
  if(data[k]!==61||data[qcBlockBelowKey(k)]===61){qcCactusBases.delete(k);continue}
  if(get(x,y-1,z)!==5)continue;
  let t=y;while(t<H&&get(x,t,z)===61)t++;
  if(t>=H)continue;
  const now=get(x,t,z),roll=Math.random();
  if(t-y<3&&roll<.075&&(now===0||now===QC_CACTUS_FLOWER)&&horizontal.every(([a,b])=>soft(get(x+a,t,z+b)))){
   const bloom=now===QC_CACTUS_FLOWER&&inside(x,t+1,z)&&!get(x,t+1,z);
   if(now===QC_CACTUS_FLOWER&&!bloom)continue;
   setBlock(x,t,z,61,true);
   if(bloom)setBlock(x,t+1,z,QC_CACTUS_FLOWER,true);
   if(++grown>=2)break;
  }else if(!now&&roll>.982){
   setBlock(x,t,z,QC_CACTUS_FLOWER,true);
   if(++grown>=2)break;
  }
 }
}
// Track generator-owned cells only; saved and manually placed blocks are applied later.
const qcNativeCactusColumns=new WeakMap(),qcNativeFarmFruits=new WeakMap();
function qcWriteNativeCactus(x,y,z){
 const limit=Math.min(H,y+3);
 for(let h=y;h<limit;h++)data[idx(x,h,z)]=61;
 let columns=qcNativeCactusColumns.get(data);
 if(!columns)qcNativeCactusColumns.set(data,columns=new Map());
 columns.set(idx(x,y,z),[x,y,z,limit]);
}
function qcPruneStructureVegetation(){
 const columns=qcNativeCactusColumns.get(data);
 if(columns)for(const [x,y,z,limit] of columns.values()){
  let joined=get(x,y-1,z)===5;
  for(let h=y;h<limit;h++){
   const k=idx(x,h,z);
   if(data[k]!==61)joined=false;
   else if(!joined)data[k]=0;
  }
  if(!joined&&inside(x,limit,z)&&get(x,limit,z)===QC_CACTUS_FLOWER)data[idx(x,limit,z)]=0;
 }
 qcNativeCactusColumns.delete(data);
 const fruits=qcNativeFarmFruits.get(data);
 if(fruits)for(const [k,{fruit,support,snow}] of fruits){
  if(data[k]===fruit&&qcFarmSurfaceSoil(data[support]))continue;
  if(data[k]===fruit)data[k]=0;
  if(snow!==null&&data[snow]===83)data[snow]=0;
 }
 qcNativeFarmFruits.delete(data);
 for(const [k,{support,id,tree}] of qcGeneratedHiveSupports){
  if(data[k]===567&&data[support]===id&&!tree?.removed)continue;
  if(data[k]===567)data[k]=0;
  qcGeneratedHives.delete(k);qcHives.delete(k);
 }
 qcGeneratedHiveSupports.clear();
}
function qcCactusBloom(x,y,z){
 return inside(x,y,z)&&!get(x,y,z)&&get(x,y-1,z)===61;
}
function qcGenerateFoliage14(heights,waterLevel){
 for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++){
  const y=heights[x+N*z]+1;if(y<=waterLevel+1||y+1>=H)continue;
  const under=get(x,y-1,z),now=get(x,y,z);
  if(now===61&&qcCaveRandom(x,1977,z)<.33){
   let t=y;while(t<y+3&&get(x,t,z)===61)t++;
   if(qcCactusBloom(x,t,z))data[idx(x,t,z)]=QC_CACTUS_FLOWER;
  }
  if(!now&&under===5&&getBiome(x,z)==='Desert'){
   const dry=qcCaveRandom(x,1981,z);
   if(dry<.024)data[idx(x,y,z)]=62;
   else if(dry<.105)data[idx(x,y,z)]=QC_DESERT_GRASS;
   continue;
  }
  if(![1,106,229,235].includes(under)||now&&now!==43)continue;
  const biome=getBiome(x,z),r=qcCaveRandom(x,1978,z),flowers=qcFlowerDyeByBiome.get(biome);
  if(biome==='Taiga'&&r<.073){
   if(generatorVersion>=QC_CONNECTED_CAVE_GENERATOR&&r<.021&&!get(x,y+1,z)){
    data[idx(x,y,z)]=QC_TALL_FERN;data[idx(x,y+1,z)]=QC_TALL_FERN_TOP;
   }else data[idx(x,y,z)]=QC_FERN;
  }
  else if(flowers&&r>.19&&r<.22)data[idx(x,y,z)]=flowers[Math.floor(qcCaveRandom(x,1979,z)*flowers.length)];
  else if(['Jungle','Plains','Taiga','Swamp'].includes(biome)&&qcCaveRandom(x,1980,z)<(now===43?.32:.021)&&!get(x,y+1,z)){
   data[idx(x,y,z)]=QC_TALL_GRASS;data[idx(x,y+1,z)]=QC_TALL_GRASS_TOP;
  }
 }
 // Deterministic rare patches rather than a second uniform flower scatter.
 for(let ox=1;ox<N-1;ox+=10)for(let oz=1;oz<N-1;oz+=10){
  if(qcCaveRandom(ox,2531,oz)>.28)continue;
  const cx=ox+Math.floor(8*qcCaveRandom(ox,2532,oz)),cz=oz+Math.floor(8*qcCaveRandom(ox,2533,oz));
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
   const x=cx+dx,z=cz+dz;if(x<1||x>=N-1||z<1||z>=N-1||dx*dx+dz*dz>5||qcCaveRandom(x,2534,z)>.38)continue;
   const y=heights[x+N*z]+1,here=get(x,y,z);
   if(y<=waterLevel+1||!inside(x,y+1,z)||getBiome(x,z)!=='Plains'||get(x,y-1,z)!==1||here&&here!==43||get(x,y+1,z)||Object.hasOwn(edits,idx(x,y-1,z))||Object.hasOwn(edits,idx(x,y,z))||Object.hasOwn(edits,idx(x,y+1,z)))continue;
   data[idx(x,y,z)]=QC_SUNFLOWER;data[idx(x,y+1,z)]=QC_SUNFLOWER_TOP;
  }
 }
}

for(const [id,egg] of EGGS){
 ITEM_EMOJI[id]='🥚';
 I18N.en.items[id]=egg[1]+' Spawn Egg';
 I18N.ru.items[id]='Яйцо призыва: '+egg[2];
 I18N.uk.items[id]='Яйце виклику: '+egg[3];
}
const qcEsItems=I18N.es.items;
Object.assign(qcEsItems,{63:'Hojas de roble nevadas',64:'Grava',65:'Casco de hierro',66:'Peto de hierro',67:'Grebas de hierro',68:'Botas de hierro',71:'Puerta de valla abierta',72:'Puerta de roble abierta',73:'Puerta de abedul abierta',74:'Puerta de abeto abierta',75:'Brote de roble',76:'Brote de abedul',77:'Caña de azúcar',78:'Dinamita',79:'Mechero',80:'Pala',81:'Algas',82:'Harina de hueso',83:'Capa de nieve',84:'Bola de nieve',85:'Esquirla de hielo',86:'Hueso',87:'Lava',88:'Mena de diamante',89:'Diamante',90:'Pico de hierro',91:'Flor azul',92:'Arco',93:'Flecha',94:'Pluma',95:'Pedernal',96:'Hilo',98:'Pólvora',99:'Bloque de hueso',100:'Tronco de jungla',101:'Tablones de jungla',102:'Bambú',103:'Enredaderas',104:'Panda',105:'Carne cocinada',106:'Hierba de pantano',107:'Agua de pantano',108:'Zombi de pantano',109:'Esqueleto de pantano',110:'Zombi de nieve',111:'Valla de jungla',112:'Puerta de valla de jungla',113:'Puerta de jungla',114:'Puerta de valla de jungla abierta',115:'Puerta de jungla abierta',116:'Cabecera de cama',117:'Brote de jungla',168:'Hojas de abedul',169:'Hojas de abeto',170:'Hojas de jungla',171:'Hojas de abedul nevadas',172:'Hojas de abeto nevadas',173:'Hojas de jungla nevadas',174:'Losa de piedra',175:'Losa de roble',176:'Losa de roble',177:'Losa de abedul',178:'Losa de abedul',179:'Losa de abeto',180:'Losa de abeto',181:'Losa de jungla',182:'Losa de jungla'});
['negra','gris','naranja','verde','morada','rosa','marrón','índigo','azul claro','gris oscuro','lima'].forEach((name,i)=>{qcEsItems[120+i]='Lana '+name;qcEsItems[140+i]='Tinte '+name});
const qcEsEggs=['cerdo','oveja','vaca','gallina','panda','pez','zombi','esqueleto','creeper','zombi de pantano','esqueleto de pantano','zombi de nieve','esqueleto de nieve'];
for(const id of EGGS.keys())if(qcEsEggs[id-184])qcEsItems[id]='Huevo de '+qcEsEggs[id-184];
qcEsItems[QC_CHARGED_CREEPER_EGG]='Huevo de creeper cargado';

const QC_LANTERNS=new Set([222,223,224,225]);
const qcLanterns=new Set(),qcLanternNearby=[];
let qcLanternIndex=null;
function qcStartLanternIndex(){
 import(new URL('src/render/spatial-index.mjs',document.baseURI).href).then(({VoxelSourceIndex})=>{
 qcLanternIndex=new VoxelSourceIndex(N);for(const key of qcLanterns)qcLanternIndex.add(key);
}).catch(()=>{});
}
function qcTrackLantern(key,on){
 if(on){qcLanterns.add(key);qcLanternIndex?.add(key)}
 else{qcLanterns.delete(key);qcLanternIndex?.delete(key)}
}
const qcAudioAssets=[
 [220,[118,117,117],null,'Note Block','Нотный блок','Нотний блок','Bloque musical'],
 [221,[120,119,119],null,'Jukebox','Проигрыватель','Програвач','Tocadiscos'],
 [222,[123,121,123],null,'Lantern','Фонарь','Ліхтар','Farol'],
 [223,[123,121,123],null,'Lantern','Фонарь','Ліхтар','Farol'],
 [224,[123,122,123],null,'Soul Lantern','Фонарь душ','Ліхтар душ','Farol de almas'],
 [225,[123,122,123],null,'Soul Lantern','Фонарь душ','Ліхтар душ','Farol de almas'],
 [320,null,'💿','Dawn Steps Disc','Пластинка «Шаги рассвета»','Платівка «Кроки світанку»','Disco «Pasos del alba»'],
 [321,null,'💿','Basalt Echo Disc','Пластинка «Базальтовое эхо»','Платівка «Базальтове відлуння»','Disco «Eco de basalto»'],
 [322,null,'💿','Pearl Rain Disc','Пластинка «Жемчужный дождь»','Платівка «Перлинний дощ»','Disco «Lluvia de perlas»'],
 [323,null,'✦','Iron Nugget','Железный самородок','Залізний самородок','Pepita de hierro'],
 [QC14_GOLD_NUGGET,null,'✦','Gold Nugget','Золотой самородок','Золотий самородок','Pepita de oro'],
 [QC14_GOLD_CARROT,null,'◆','Golden Carrot','Золотая морковь','Золота морква','Zanahoria dorada']
];
for(const [id,tile,icon,...names] of qcAudioAssets){
 if(tile)T[id]=tile;else ITEM_EMOJI[id]=icon;
 ['en','ru','uk','es'].forEach((lang,i)=>{if(I18N[lang])I18N[lang].items[id]=names[i]});
 if(QC_LANTERNS.has(id))SHAPED.add(id);
}
function qcDiscIcon(ctx,id,size=32){
 const hue={320:'#ffbf61',321:'#a077f4',322:'#55eadc',12705:'#fffef2'}[id]||'#bbb',k=size/32;
 ctx.save();ctx.scale(k,k);ctx.lineWidth=1;ctx.beginPath();ctx.arc(16,16,14,0,Math.PI*2);ctx.fillStyle='#202431';ctx.fill();
 for(const r of [8,11,12.6]){ctx.strokeStyle='#3f4759';ctx.beginPath();ctx.arc(16,16,r,0,Math.PI*2);ctx.stroke()}
 ctx.fillStyle=hue;ctx.beginPath();ctx.arc(16,16,5,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#13121d';ctx.fillRect(15,15,2,2);ctx.restore();
}
function qcLanternAnchor(x,y,z,up){
 const by=y+(up?1:-1),id=get(x,by,z);
 if(soft(id))return false;
 if(!SHAPED.has(id))return true;
 return boxes(x,by,z,id).some(b=>b[0]<=8&&b[3]>=8&&b[2]<=8&&b[5]>=8&&(up?b[1]===0:b[4]===16));
}
function qcLanternWallAnchor(x,y,z,mount){
 if(mount<1||mount>4)return false;
 return qcVillageBellSupportBlock(get(...qcTorchBase(x,y,z,mount)));
}
function qcCheckLantern(x,y,z){
 const id=get(x,y,z),mount=qcTorchMount(x,y,z);
 if(!QC_LANTERNS.has(id)||qc15Guest()||(mount?qcLanternWallAnchor(x,y,z,mount):qcLanternAnchor(x,y,z,id===223||id===225)))return;
 setBlock(x,y,z,0);
 if(gameMode==='survival')spawnDrop(x+.5,y+.25,z+.5,canonical(id));
}
function qcLanternLight(x,y,z,l){
 if(!qcLanterns.size)return l;
 const candidates=qcLanternIndex?qcLanternIndex.collect(x,z,5,qcLanternNearby):qcLanterns;
 for(const k of candidates){
  const id=data[k];if(!QC_LANTERNS.has(id))continue;
  const lx=k%N,ly=qcIndexY(k),lz=(k/N|0)%N,d=Math.abs(lx-x)+Math.abs(ly-y)+Math.abs(lz-z),soul=id>=224;
  if(d<=(soul?4:5)){torchLit=true;l=Math.max(l,(soul?.93:1)-d*(soul?.10:.084))}
 }
 return l;
}
const QC_TOOL_IDS={
 pick:[12,350,90,351,306,352],axe:[13,353,354,355,356,357],
 shovel:[80,358,359,360,361,362],sword:[14,363,364,365,366,367],
 hoe:[51,368,369,370,371,372]
};
const QC_GLOW_DUST=517;
ITEM_EMOJI[QC_GLOW_DUST]='◇';
for(const [l,name] of Object.entries({en:'Glowstone Dust',ru:'Светопыль',uk:'Світлопил',es:'Polvo luminoso'}))I18N[l].items[QC_GLOW_DUST]=name;
const QC_NETHERITE_SCRAP=373,QC_NETHERITE_INGOT=374,QC_DEBRIS=254;
const QC_TOOL_INFO={
 pick:['⛏️','Pickaxe','кирка','кайло','Pico',3],
 axe:['🪓','Axe','топор','сокира','Hacha',3],
 shovel:['🪏','Shovel','лопата','лопата','Pala',1],
 sword:['🗡️','Sword','меч','меч','Espada',2],
 hoe:['🌾','Hoe','мотыга','мотика','Azada',2]
};
const QC_TOOL_MATERIALS=[
 [4,'Wooden',['Деревянная','Деревянный'],['Дерев’яна','Дерев’яне','Дерев’яний'],'madera',1,2.5,'#976540','#d1a36f'],
 [23,'Stone',['Каменная','Каменный'],['Кам’яна','Кам’яне','Кам’яний'],'piedra',2,3.5,'#777c85','#aeb3bc'],
 [31,'Iron',['Железная','Железный'],['Залізна','Залізне','Залізний'],'hierro',3,4.8,'#b5bfc8','#edf4fb'],
 [32,'Golden',['Золотая','Золотой'],['Золота','Золоте','Золотий'],'oro',1,8.2,'#d09a2a','#ffdc65'],
 [89,'Diamond',['Алмазная','Алмазный'],['Діамантова','Діамантове','Діамантовий'],'diamante',4,6.1,'#29a4aa','#66f3e5'],
 [QC_NETHERITE_INGOT,'Netherite',['Незеритовая','Незеритовый'],['Незеритова','Незеритове','Незеритовий'],'netherita',5,7.1,'#5b4c61','#a18c9e']
];
const QC_TOOL_BY_ID=new Map(),QC_TOOL_RECIPES=[];
const qcTierName=(id,en,ru,uk,es)=>{
 for(const [k,name] of Object.entries({en,ru,uk,es}))if(I18N[k])I18N[k].items[id]=name;
};
for(const [kind,ids] of Object.entries(QC_TOOL_IDS)){
 const [icon,en,ru,uk,es,amount]=QC_TOOL_INFO[kind];
 for(const [tier,id] of ids.entries()){
  const [component,name,ruForms,ukForms,esMat,harvest,speed,base,shine]=QC_TOOL_MATERIALS[tier];
  QC_TOOL_BY_ID.set(id,{kind,tier,harvest,speed,base,shine});
  ITEM_EMOJI[id]=icon;
  qcTierName(id,name+' '+en,ruForms[+(kind==='axe'||kind==='sword')]+' '+ru,
    ukForms[kind==='pick'?1:kind==='sword'?2:0]+' '+uk,es+' de '+esMat);
  QC_TOOL_RECIPES.push({out:id,n:1,req:tier===5?[[ids[4],1],[component,1]]:[[component,amount],[57,kind==='sword'?1:2]]});
 }
}
ITEM_EMOJI[QC_NETHERITE_SCRAP]='▪️';ITEM_EMOJI[QC_NETHERITE_INGOT]='▰';
qcTierName(QC_NETHERITE_SCRAP,'Netherite Scrap','Незеритовый лом','Незеритовий брухт','Fragmento de netherita');
qcTierName(QC_NETHERITE_INGOT,'Netherite Ingot','Незеритовый слиток','Незеритовий злиток','Lingote de netherita');
if(T[QC_DEBRIS]){
 QC_TOOL_RECIPES.push({out:QC_NETHERITE_SCRAP,n:1,req:[[QC_DEBRIS,1],[33,1]],furnace:true});
 QC_TOOL_RECIPES.push({out:QC_NETHERITE_INGOT,n:1,req:[[QC_NETHERITE_SCRAP,4],[32,4]]});
}
/* Pearlescent gear and Diamond armor. Tool metadata goes through the original mining engine. */
const QC_IRON_BLOCK=589,QC_DIAMOND_BLOCK=590;
for(const [id,tile,en,ru,uk,es] of [
 [QC_IRON_BLOCK,265,'Iron Block','Железный блок','Залізний блок','Bloque de hierro'],
 [QC_DIAMOND_BLOCK,266,'Diamond Block','Алмазный блок','Алмазний блок','Bloque de diamante']
]){
 T[id]=[tile,tile,tile];
 for(const [lang,name] of Object.entries({en,ru,uk,es}))I18N[lang].items[id]=name;
}
const QC_EMERALD=586,QC_EMERALD_ORE=587,QC_EMERALD_BLOCK=588;
T[QC_EMERALD_ORE]=[263,263,263];T[QC_EMERALD_BLOCK]=[264,264,264];
ITEM_EMOJI[QC_EMERALD]='🟢';
for(const [lang,names] of Object.entries({
 en:['Emerald','Emerald Ore','Block of Emerald'],ru:['Изумруд','Изумрудная руда','Изумрудный блок'],
 uk:['Смарагд','Смарагдова руда','Смарагдовий блок'],es:['Esmeralda','Mena de esmeralda','Bloque de esmeralda']
}))names.forEach((name,i)=>I18N[lang].items[QC_EMERALD+i]=name);
const QC_PEARL_ORE=465,QC_PEARLESCENT=500;
const QC_PEARL_TOOLS={pick:501,axe:502,shovel:503,sword:504,hoe:505};
const QC_PEARL_ARMOR=[506,507,508,509],QC_DIAMOND_ARMOR=[511,512,513,514];
const QC_WOOD_ARMOR=[520,521,522,523],QC_STONE_ARMOR=[524,525,526,527],QC_NETHERITE_ARMOR=[528,529,530,531];
const QC_COPPER_ARMOR=[532,533,534,535];
const QC_COPPER_TOOLS={pick:560,axe:561,shovel:562,sword:563,hoe:564};
const QC_COPPER_INGOT_GEAR=518;
const QC_TURTLE_HELMET=8960,QC_TURTLE_SCUTE=8961,QC_TURTLE_EGG=8962,QC_TURTLE_SPAWN_EGG=8963;
const QC_TURTLE_EGG_FORMS=[QC_TURTLE_EGG,8964,8965,8966],qcTurtleEggCount=id=>QC_TURTLE_EGG_FORMS.indexOf(id)+1;
const qcTurtleEggBoxes=[[2,0,2,7,7,7],[9,0,8,14,8,13],[9,0,2,14,6,7],[2,0,9,7,8,14]];
const QC_GEAR_ARMOR=new Map([[QC_TURTLE_HELMET,{slot:0,points:2,max:220}]]);
qcNameItem(QC_TURTLE_HELMET,['Turtle Shell Helmet','Черепаший шлем','Черепашачий шолом','Casco de caparazón de tortuga']);
qcNameItem(QC_TURTLE_SCUTE,['Turtle Scute','Черепаший щиток','Черепашачий щиток','Escama de tortuga']);
qcNameItem(QC_TURTLE_EGG,['Turtle Egg','Черепашье яйцо','Черепашаче яйце','Huevo de tortuga']);
ITEM_EMOJI[QC_TURTLE_HELMET]='◈';ITEM_EMOJI[QC_TURTLE_SCUTE]='◇';
for(const id of QC_TURTLE_EGG_FORMS){T[id]=[124,124,124];SHAPED.add(id);}
for(const [ids,points,durability] of [
 [QC_WOOD_ARMOR,[1,2,2,1],[45,68,60,52]],
 [QC_STONE_ARMOR,[2,4,3,1],[85,124,110,96]],
 [QC_COPPER_ARMOR,[2,6,4,2],[120,176,159,141]],
 [[65,66,67,68],[3,8,6,3],[165,240,225,195]],
 [[484,485,486,487],[2,5,3,2],[77,112,105,91]],
 [QC_DIAMOND_ARMOR,[4,8,6,4],[363,528,495,429]],
 [QC_PEARL_ARMOR,[3,7,5,3],[420,610,575,500]],
 [QC_NETHERITE_ARMOR,[4,9,7,4],[460,650,615,550]]
]){
 for(let slot=0;slot<ids.length;slot++)QC_GEAR_ARMOR.set(ids[slot],{slot,points:points[slot],max:durability[slot]});
}
ITEM_EMOJI[QC_PEARLESCENT]='◈';
qcTierName(QC_PEARLESCENT,'Pearlescent Pearl','Перламутровая жемчужина','Перламутрова перлина','Perla nacarada');
for(const [kind,id] of Object.entries(QC_PEARL_TOOLS)){
 const [icon,en,ru,uk,es,amount]=QC_TOOL_INFO[kind];
 QC_TOOL_BY_ID.set(id,{kind,tier:6,harvest:3,speed:8.2,base:'#8c7bba',shine:'#ebd9ff'});
 ITEM_EMOJI[id]=icon;
 qcTierName(id,'Pearlescent '+en,(kind==='axe'||kind==='sword'?'Перламутровый ':'Перламутровая ')+ru,(kind==='sword'?'Перламутровий ':kind==='pick'?'Перламутрове ':'Перламутрова ')+uk,es+' nacarad'+(kind==='pick'?'o':'a'));
 QC_TOOL_RECIPES.push({out:id,n:1,req:[[QC_PEARLESCENT,amount],[57,kind==='sword'?1:2]]});
}
for(const [kind,id] of Object.entries(QC_COPPER_TOOLS)){
 const [icon,en,ru,uk,es,amount]=QC_TOOL_INFO[kind],male=kind==='axe'||kind==='sword';
 QC_TOOL_BY_ID.set(id,{kind,tier:7,harvest:2,speed:4.1,base:'#ae5838',shine:'#ffc08a'});
 ITEM_EMOJI[id]=icon;
 qcTierName(id,'Copper '+en,(male?'Медный ':'Медная ')+ru,(kind==='sword'?'Мідний ':kind==='pick'?'Мідне ':'Мідна ')+uk,es+' de cobre');
 QC_TOOL_RECIPES.push({out:id,n:1,req:[[QC_COPPER_INGOT_GEAR,amount],[57,kind==='sword'?1:2]]});
}
const qcNewArmor=[
 [QC_COPPER_ARMOR,QC_COPPER_INGOT_GEAR,'Copper','Медный','Мідний','cobre',['#793d2b','#b5633e','#e29563','#ffd0a5']],
 [QC_WOOD_ARMOR,4,'Wooden','Деревянный','Дерев’яний','madera',['#6e472a','#a56e3c','#c18d56','#e2b67b']],
 [QC_STONE_ARMOR,23,'Stone','Каменный','Кам’яний','piedra',['#484b59','#777b8d','#abadba','#d3d3d9']],
 [QC_DIAMOND_ARMOR,89,'Diamond','Алмазный','Діамантовий','diamante',['#257684','#389fb0','#83e5dc','#cafff0']],
 [QC_PEARL_ARMOR,QC_PEARLESCENT,'Pearlescent','Перламутровый','Перламутровий','',['#5c456e','#9a7abd','#9ce4da','#f1dfd4']],
 [QC_NETHERITE_ARMOR,QC_NETHERITE_INGOT,'Netherite','Незеритовый','Незеритовий','netherita',['#393143','#58495f','#867389','#a599b0']]
];
for(const [ids,material,en,ru,uk,es] of qcNewArmor){
 for(const [slot,id] of ids.entries()){
  ITEM_EMOJI[id]=['⛑️','🛡️','👖','🥾'][slot];
  qcTierName(id,en+' '+['Helmet','Chestplate','Leggings','Boots'][slot],
   (slot<2?ru:ru.slice(0,-2)+'ые')+' '+['шлем','нагрудник','поножи','ботинки'][slot],
   (slot<2?uk:uk.slice(0,-2)+'і')+' '+['шолом','нагрудник','поножі','чоботи'][slot],
   ['Casco','Peto','Grebas','Botas'][slot]+(es?' de '+es:slot<2?' nacarado':' nacaradas'));
  QC_TOOL_RECIPES.push({out:id,n:1,req:material===QC_NETHERITE_INGOT?[[QC_DIAMOND_ARMOR[slot],1],[material,1]]:[[material,[5,8,7,4][slot]]]});
 }
}
function qcPaintPearlGear(c,id){
 const material=qcNewArmor.find(([ids])=>ids.includes(id));
 if(id===QC_PEARLESCENT){
  c.fillStyle='#382c58';c.fillRect(8,8,16,16);c.fillRect(11,5,10,22);c.fillRect(5,11,22,10);
  c.fillStyle='#ad8bd5';c.fillRect(9,10,14,13);c.fillRect(12,7,8,18);c.fillRect(7,12,18,8);
  c.fillStyle='#d1c4ff';c.fillRect(10,10,13,10);c.fillStyle='#fff2d8';c.fillRect(11,11,6,4);c.fillStyle='#6cdacb';c.fillRect(15,21,6,2);return true;
 }
 if(!material)return false;
 const [rim,base,accent,shine]=material[6];
 const {slot}=QC_GEAR_ARMOR.get(id);
 const masks=[
  ['..##########..','.############.','##############','##############','####......####','###........###','###........###'],
  ['###..####..###','##############','##############','##############','.############.','...########...','...########...','...########...','...########...'],
  ['.############.','.############.','.############.','.#####..#####.','.#####..#####.','.#####..#####.','.####....####.','.####....####.','.####....####.'],
  ['..####..####..','..####..####..','..####..####..','..####..####..','.#####..#####.','######..######','######..######']
 ];
 const rows=masks[slot],oy=slot===0?3:slot===3?6:3;
 for(const [y,row] of rows.entries())for(let x=0;x<row.length;x++)if(row[x]==='#'){
  c.fillStyle=!y||rows[y-1][x]!=='#'?shine:row[x-1]!=='#'||row[x+1]!=='#'?rim:y%3===1?accent:base;
  c.fillRect(2+x*2,(oy+y)*2,2,2);
 }
 return true;
}

const qcToolStats=id=>QC_TOOL_BY_ID.get(id);
const qcToolType=(id,kind)=>qcToolStats(id)?.kind===kind;

const QC_TRIDENT=7990;
const QC_SHIELD=10010,QC_COMPASS=10011,QC_CLOCK=10012;
ITEM_EMOJI[QC_SHIELD]='🛡';ITEM_EMOJI[QC_COMPASS]='🧭';ITEM_EMOJI[QC_CLOCK]='◷';
qcNameItem(QC_SHIELD,['Shield','Щит','Щит','Escudo']);
qcNameItem(QC_COMPASS,['Compass','Компас','Компас','Brújula']);
qcNameItem(QC_CLOCK,['Clock','Часы','Годинник','Reloj']);
ITEM_EMOJI[QC_TRIDENT]='⚓';
qcNameItem(QC_TRIDENT,['Trident','Трезубец','Тризуб','Tridente']);
function qcTridentConflict(key,e){
 return key==='riptide'&&!!(e.loyalty||e.channeling)||(key==='loyalty'||key==='channeling')&&!!e.riptide;
}
function qcPaintTrident(c){
 const draw=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x*2,y*2,w*2,h*2)};
 draw(7,4,2,11,'#285653');draw(7,5,1,9,'#67b1a4');
 draw(4,4,8,2,'#438781');draw(4,3,8,1,'#82c2b6');
 for(const x of [4,7,10]){
  draw(x,1,2,4,'#519888');draw(x,1,1,3,'#b4e0d0');
 }
 draw(7,0,1,1,'#b4e0d0');draw(8,10,1,3,'#397c78');
}
function qcTridentModel(){
 const m=new THREE.Group();
 const part=(w,h,l,x,y,z,color)=>{
  const box=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),new THREE.MeshBasicMaterial({color}));
  box.position.set(x,y,z);m.add(box);
 };
 part(.045,.046,.88,0,0,-.115,0x467c72);
 part(.019,.011,.77,0,.028,-.11,0x93c9ba);
 part(.054,.055,.14,0,0,-.46,0x396c67);
 part(.245,.047,.072,0,0,.35,0x57988a);
 part(.239,.012,.055,0,.027,.351,0x9dd3c0);
 for(const x of [-.092,0,.092]){
  const plus=x===0?.105:0;
  part(.038,.036,.19+plus,x,0,.447+plus*.5,0x6aab9a);
  part(.023,.024,.060,x,0,.560+plus,0xb2dfce);
 }
 return m;
}
const qcTridentShots=[];
let qcTridentDraw=null,qcTridentDash=null;
const QC_TRIDENT_MIN=160,QC_TRIDENT_MAX=930;
function qcTridentCanUse(off=false){
 return qcLiveInput()&&P.hp>0&&gameMode!=='spectator'&&qcHandItem(off)===QC_TRIDENT&&(gameMode!=='survival'||P.inv[QC_TRIDENT]>0);
}
function qcTridentWet(){
 const x=Math.floor(P.x),z=Math.floor(P.z),y=Math.floor(P.y+.14);
 return [P.y+.12,P.y+.7,P.y+1.15].some(t=>{
  const at=Math.floor(t);return isWater(get(x,at,z))&&t<at+waterHeight(x,at,z)/16;
 })||qcDimName==='overworld'&&isRaining&&!['Desert','Winter'].includes(getBiome(x,z))&&hasSky(x,y,z);
}
function qcTridentBegin(source,off=false){
 if(qcTridentDraw||!qcTridentCanUse(off))return false;
 const index=qcHandIndex(off,QC_TRIDENT),riptide=qcEnchantLevel(QC_TRIDENT,'riptide',index);
 if(riptide&&!qcTridentWet())return false;
 qcTridentDraw={source,index,off,slot:activeSlot,start:performance.now()};
 qcBowMeter.hidden=false;qcBowMeter.value=0;mining=false;qcHeldBlock=0;return true;
}
function qcTridentCancel(){
 if(qcTridentDraw)qcBowMeter.hidden=true;
 qcTridentDraw=null;
}
function qcTridentValid(){return qcTridentDraw&&qcTridentCanUse(qcTridentDraw.off)&&(qcTridentDraw.off||activeSlot===qcTridentDraw.slot)&&qcHandIndex(qcTridentDraw.off,QC_TRIDENT)===qcTridentDraw.index}
function qcTridentDrawUpdate(){
 if(!qcTridentDraw)return 0;
 if(!qcTridentValid()){qcTridentCancel();return 0}
 const k=clamp((performance.now()-qcTridentDraw.start)/QC_TRIDENT_MAX,0,1,0);
 qcBowMeter.value=k;return k;
}
function qcTridentRelease(source){
 if(qcTridentDraw?.source!==source)return;
 const {index,start,off}=qcTridentDraw,valid=qcTridentValid(),elapsed=performance.now()-start;
 qcTridentCancel();if(!valid||elapsed<QC_TRIDENT_MIN)return;
 const row=qcInvWear[QC_TRIDENT]?.[index],e=qcEnchantments(row),damage=qcMeleeDamage(QC_TRIDENT,row);
 const d=qcEyeDirection(),k=Math.min(1,elapsed/QC_TRIDENT_MAX);
 if(e.riptide){
  if(!qcTridentWet())return;
  qcTridentDash={v:d.multiplyScalar(11+e.riptide*4),time:.39+.045*e.riptide,damage,seen:new Set()};
  P.ground=false;P.fallPeak=null;
  qcWithOffHand(off,()=>qcWearItem(QC_TRIDENT));sfx('splash');handSwing=.24;save();return;
 }
 if(qcTridentShots.length>=48)return;
 const m=qcTridentModel(),v=d.multiplyScalar(15+10*k),recoverable=gameMode==='survival';
 m.position.copy(qcEyeOrigin()).addScaledVector(d,.19/Math.max(1,v.length()));
 qcOrientArrow(m,v);scene.add(m);
 let wear=null;
 if(recoverable){
  const remaining=qcWearValue(QC_TRIDENT,row)-qcWearLoss(row,1);
  qcTakeInvStack(QC_TRIDENT,index,1);
  if(remaining>0)wear=[qcWearSet(row,remaining)];else sfx('brk');
  renderBar();
 }
 qcTridentShots.push({m,v,t:4,damage,wear,qc15Shooter:typeof qc15Shooter==='function'?qc15Shooter():null,loyalty:e.loyalty||0,channeling:!!e.channeling,returning:false,qcCreativeBolt:!recoverable});
 handSwing=.24;dirty=true;save();sfx('throw');haptic();
}
function qcTridentFindMob(p,range=0,seen=null){
 return mobs.find(m=>{
  if(m.dead||m.hp<=0||seen?.has(m))return false;
  const d=QC_TYPES[m.qcType];
  if(d)return Math.hypot(m.x-p.x,m.z-p.z)<d.r+.25+range&&p.y>m.y-.28-range&&p.y<m.y+d.h+.25+range;
  return Math.hypot(m.x-p.x,m.y+.7-p.y,m.z-p.z)<.76+range;
 });
}
function qcTridentHit(m,damage,player){
 if(m.qcType)qcMobProvoke(m,16,player);
 m.hp-=qcMitigateDamage(m,damage);qcMarkMobHurt(m,.35);qcKnockMob(m,3.3);
 if(m.hp<=0)m.dead=.45;
 sfx('hit');
}
function qcTridentRemove(i){
 disposeMesh(qcTridentShots[i].m);
 qcTridentShots.splice(i,1);
}
function qcTridentLand(i,p){
 const q=qcTridentShots[i];
 if(q.wear&&q.loyalty){q.returning=true;q.t=10;return}
 if(q.wear){
  const x=clamp(p.x,.4,N-.4,.4),y=clamp(p.y,MIN_Y+.5,H-.5,MIN_Y+.5),z=clamp(p.z,.4,N-.4,.4);
  spawnDrop(x,y-.3,z,QC_TRIDENT,0,.1,0,.3,1,q.wear);
 }
 qcTridentRemove(i);
}
function qcTridentSaveDrops(){
 return qcTridentShots.flatMap(q=>{
  if(!q.wear)return [];
  const p=q.loyalty?(typeof qc15TridentOwner==='function'&&qc15TridentOwner(q)||qcEyeOrigin()):q.m.position;
  return [{id:QC_TRIDENT,count:1,x:clamp(p.x,.4,N-.4,.4),y:clamp(p.y,MIN_Y+.5,H-.5,MIN_Y+.5),z:clamp(p.z,.4,N-.4,.4),age:0,wear:q.wear}];
 });
}
function qcTridentClear(){
 for(let i=qcTridentShots.length-1;i>=0;i--)qcTridentRemove(i);
 qcTridentCancel();qcTridentDash=null;
}
let qcTridentProbe=null,qcTridentPrevPoint=null,qcTridentReturnPoint=null;
function qcTridentTick(dt){
 qcTridentDrawUpdate();
 if(qcTridentDash){
  const a=qcTridentDash;
  const prev=[P.x,P.y,P.z],steps=Math.max(1,Math.ceil(a.v.length()*dt/.21));
  for(let step=0;step<steps;step++){
   move('x',a.v.x*dt/steps,true);move('y',a.v.y*dt/steps,true);move('z',a.v.z*dt/steps,true);
   const m=qcTridentFindMob((qcTridentProbe??=new THREE.Vector3()).set(P.x,P.y+.85,P.z),.35,a.seen);
   if(m){a.seen.add(m);qcTridentHit(m,a.damage)}
  }
  if(Math.hypot(P.x-prev[0],P.y-prev[1],P.z-prev[2])<.002||!qcLiveInput()||P.hp<=0||(a.time-=dt)<=0)qcTridentDash=null;
  else{P.ground=false;P.vy=0;P.fallPeak=null;}
 }
 for(let i=qcTridentShots.length-1;i>=0;i--){
  const q=qcTridentShots[i],p=q.m.position;
  if(q.returning){
   q.t-=dt;
   const owner=typeof qc15TridentOwner==='function'&&qc15TridentOwner(q),v=qcTridentReturnPoint??=new THREE.Vector3();
   if(owner)v.copy(owner);else v.set(P.x,P.y+eyeOffset,P.z);
   v.sub(p);const d=v.length(),step=(8+q.loyalty*4)*dt;
   if(d<.65||q.t<=0){if(!(typeof qc15TridentCredit==='function'&&qc15TridentCredit(q)))giveToHotbar(QC_TRIDENT,1,q.wear);qcTridentRemove(i);dirty=true;save();continue}
   qcOrientArrow(q.m,v);p.addScaledVector(v,Math.min(d,step)/d);continue;
  }
  const steps=Math.max(1,Math.ceil(q.v.length()*dt/.23)),before=qcTridentPrevPoint??=new THREE.Vector3(),slice=dt/steps;
  for(let step=0;step<steps;step++){
   if(!qcBubbleProjectileMotion(q,p,slice,8.7))q.t-=slice;
   if(q.qcBubbleHeld&&qcBubbleTouchedPlayer(p)){qcTridentLand(i,p);break}
   qcOrientArrow(q.m,q.v);before.copy(p);p.addScaledVector(q.v,slice);
   const x=Math.floor(p.x),y=Math.floor(p.y),z=Math.floor(p.z);
   const impact=qcBoltImpact(QC_TRIDENT,before,p,q.v);
   if(impact){
    if(impact.crystal){qcBreakCrystal(impact.crystal,true);qcTridentLand(i,before);break}
    if(q.wear&&q.loyalty){p.copy(impact.p).addScaledVector(q.v.clone().normalize(),-qcBoltNose(QC_TRIDENT));qcTridentLand(i,p)}
    else{qcStickBolt(QC_TRIDENT,q.m,impact,q.v,q.wear,!!q.wear||q.qcCreativeBolt,0,QC_DROP_LIFE,q.qcCreativeBolt);qcTridentShots.splice(i,1)}
    break;
   }
   const stopped=!inside(x,y,z);
   if(!stopped&&typeof qc15ProjectilePlayerHit==='function'&&qc15ProjectilePlayerHit(q,before,p,q.damage)){qcTridentLand(i,before);break}
   const m=!stopped?qcTridentFindMob(p):null;
   if(m){
    qcTridentHit(m,q.damage,q.qc15Shooter);
    if(q.channeling&&qcDimName==='overworld'&&isThunder&&hasSky(Math.floor(m.x),Math.floor(m.y+1.2),Math.floor(m.z))){
     qc14Strike(m.x,m.y+.2,m.z,true);
     if(!(m.creeper||m.kind==='creeper')&&m.hp>0){
      m.hp-=qcMitigateDamage(m,5);qcEnchantBurn(m);if(m.hp<=0)m.dead=.45;
     }
    }
   }
   if(stopped||m||q.t<=0){qcTridentLand(i,before);break}
  }
 }
}

const QC_MELEE_BASE={
 sword:[4,5,6,4,7,8,6,5.5],
 axe:[3,4,5,3,6,7,5,4.5],
 pick:[2.5,3,3.5,2.5,4,4.5,4,3.25],
 shovel:[2,2.5,3,2,3.5,4,3.5,2.75],
 hoe:[1,1.5,2,1,2.5,3,2.5,1.75]
};
// No temporary potion bonuses here: the inventory shows the weapon's own damage.
function qcMeleeDamage(id,wear){
 if(+id===QC_TRIDENT)return 8+(qcEnchantments(wear).sharp||0);
 const t=qcToolStats(+id),base=t?QC_MELEE_BASE[t.kind][t.tier]:id?2:1;
 return base+(qcEnchantments(wear).sharp||0);
}
function qcBowDamage(wear,power=1){
 return Math.max(1,Math.round(5*power))+(qcEnchantments(wear).power||0);
}
const QC_NETHERITE_RESISTANCE_PER_PIECE=.15;
function qcNetheriteResistance(){
 return QC_NETHERITE_ARMOR.reduce((res,id)=>res+(P.armor[id]?QC_NETHERITE_RESISTANCE_PER_PIECE:0),0);
}
function qcClearPlayerImpact(){P.qcImpactX=P.qcImpactZ=0}
function qcPlayerImpact(source,resistance){
 if(P.fly)return;
 let dx=P.x-source.x,dz=P.z-source.z,d=Math.hypot(dx,dz);
 if(d<.08&&source.v){dx=source.v.x;dz=source.v.z;d=Math.hypot(dx,dz)}
 if(d<.08){dx=Math.sin(P.yaw);dz=Math.cos(P.yaw);d=1}
 const scale=(1-resistance)*(source.power??2.75);
 P.qcImpactX=dx/d*scale;P.qcImpactZ=dz/d*scale;
 if(source.lift>0){P.vy=Math.max(P.vy,source.lift*(1-resistance));P.ground=false}
}
function qcStepPlayerImpact(dt){
 if(gameMode!=='survival'||P.fly||P.hp<=0){qcClearPlayerImpact();return}
 const vx=P.qcImpactX||0,vz=P.qcImpactZ||0;
 if(!vx&&!vz)return;
 const decay=Math.exp(-6*dt),distance=(1-decay)/6;
 for(const [axis,v,key] of [['x',vx,'qcImpactX'],['z',vz,'qcImpactZ']]){
  if(Math.abs(v)<.045){P[key]=0;continue}
  const prev=P[axis],arrived=move(axis,v*distance,true);
  P[key]=!arrived||P[axis]===prev?0:v*decay;
 }
}
const QC_PICK_BLOCKS=new Set([3,6,7,11,23,24,25,26,30,56,88,197,199,200,207,213,214,215,216,217,218,219,226,227,228,245,246,247,248,250,254]);
for(const id of [460,461,462])QC_PICK_BLOCKS.add(id);
const QC_AXE_BLOCKS=new Set([4,8,19,20,21,22,27,29,48,49,53,54,58,59,60,71,72,73,74,100,101,111,112,113,114,115,116,203,204,220,221,243,251,252,253]);
const QC_SHOVEL_BLOCKS=new Set([466,1,2,5,52,55,64,83,106,198,209,230]);
function qcMiningProfile(id){
 if(QC_RAIL_TYPES.has(id))return ['pick',.85,0];
 if(qcAmethystCluster(id))return ['pick',1.5,0];
 if(id===QC_IRON_BARS)return ['pick',2,1];
 if(id===QC_COBWEB)return ['sword',1.35,0];
 if(id===QC_DEEPSLATE||id===QC_COBBLED_DEEPSLATE)return ['pick',5.1,1];
 const deep=qcDeepOreById.get(id);if(deep){const [tool,time,tier]=qcMiningProfile(deep[1]);return [tool,time*1.35,tier]}
 const panel=QC_PANEL_FORMS.get(id);if(panel)return panel.metal>=0?["pick",3.2,1]:["axe",2.5,0];
 if(id===QC_REDSTONE_ORE)return ['pick',4,3];
 if(id===QC_REDSTONE_BLOCK||id===453||id===QC_BREWER)return ['pick',3.5,1];
 if(qcConcreteByPowder.has(id))return ['shovel',.65,0];
 if(qcConcreteBlocks.has(id))return ['pick',1.8,1];
 if(id===QC14_NETHERITE_BLOCK)return ['pick',12,4];
 if(id===QC_CAULDRON)return ['pick',2.7,1];
 if(id===QC_LAPIS_ORE)return ['pick',4.2,2];
 if(id===QC_ENCHANT_TABLE||id===QC_LAPIS_BLOCK)return ['pick',3.5,1];
 if(id===QC_BOOKSHELF)return ['axe',2,0];
 if(id===567)return ['axe',.6,0];
 if(id===QC_POWDER_SNOW)return ['shovel',.65,0];
 if(id===QC_MAGMA_BLOCK)return ['pick',2.5,1];
 // Building shapes inherit the material's tool and timing, not generic block timing.
 const form=SLAB_VARIANTS.get(id)||qcStairs.get(id)||qcWalls.get(id);
 if(form)id=form.block;
 if(id===QC_SNOW_BRICKS)return ['shovel',1.8,0];
 if(id===55)return ['shovel',1,0];
 if(id===56)return ['pick',2,1];
 if(id===214||id===QC_POLISHED_ICE)return ['pick',2.9,1];
 if(id===39)return ['hoe',.85,0];
 if(id===36||id===QC_WET_SPONGE)return ['hoe',.8,0];
 if(id===QC_MELON||id===QC_PUMPKIN||qcFruitFacings.has(id))return ['axe',1.15,0];
 if(id>=5522&&id<=5525||id===QC_DRIED_KELP_BLOCK)return ['axe',1.35,0];
 if(id===QC_PEARL_ORE||id===QC_PEARL_BLOCK)return ['pick',7,4];
 if(id===197||id===QC_DEBRIS)return ['pick',14,4];
 if(id===469)return ['pick',4.0,2];
 if(id>=470&&id<=477||id===489)return ['pick',3.2,1];
 if(id===479)return ['axe',2,0];
 if(id===26||id===QC_NETHER_GOLD||id===88||id===QC_DIAMOND_BLOCK||id===QC_EMERALD_ORE||id===QC_EMERALD_BLOCK)return ['pick',4.6,3];
 if(id===25||id===QC_IRON_BLOCK)return ['pick',4.4,2];
 if(QC_PICK_BLOCKS.has(id))return ['pick',QC_GLASS.has(id)?.75:4,1];
 if(QC_AXE_BLOCKS.has(id))return ['axe',2.5,0];
 if(QC_SHOVEL_BLOCKS.has(id)||isSnowLayer(id))return ['shovel',1,0];
 if(isLeaf(id)||id===43||id===103||id===211||id===212)return ['hoe',.8,0];
 return [null,soft(id)||id===78?.05:.6,0];
}
function qcCanHarvest(block,id){
 if(block===467&&qcToolType(id,'axe'))return true;
 const [kind,,minimum]=qcMiningProfile(block);
 if(!minimum)return true;
 const tool=qcToolStats(id);return tool?.kind===kind&&tool.harvest>=minimum;
}
/* Each 32px sword shares the same readable diagonal, not a recolored mask.
   Material bevel, hilt and blade geometry are drawn in integral screen pixels. */
const QC_SWORD_ART=[
 // wood, stone, iron, gold, diamond, netherite, pearlescent, copper
 {o:'#291a1c',sd:'#633825',body:'#a26439',bevel:'#c99153',hi:'#f0bd75',ridge:'#7e4829',gr:['#33211e','#75402a','#b37944'],gem:'#f4c67a',w:5,L:56,g:7},
 {o:'#262631',sd:'#505260',body:'#777a83',bevel:'#9c9da5',hi:'#cfcbcc',ridge:'#5d606e',gr:['#32313a','#655458','#977d71'],gem:'#b3aaa0',w:6,L:57,g:8},
 {o:'#222a39',sd:'#6b778a',body:'#b2bdc6',bevel:'#d9e2e7',hi:'#f5fbf6',ridge:'#8c9bac',gr:['#273243','#594b57','#8e7880'],gem:'#eaf3f8',w:5,L:58,g:10},
 {o:'#4a291c',sd:'#a25f28',body:'#dd9a31',bevel:'#f5c84f',hi:'#fff0a3',ridge:'#bd752a',gr:['#502d25','#a95732','#d99646'],gem:'#e75064',w:6,L:57,g:11},
 {o:'#193942',sd:'#227b88',body:'#42b8bf',bevel:'#80e7df',hi:'#d5fff0',ridge:'#2996a4',gr:['#163e4b','#38717e','#5aa3a4'],gem:'#82f4e8',w:6,L:58,g:10},
 {o:'#211b2b',sd:'#393143',body:'#584d62',bevel:'#83728a',hi:'#b9a2b3',ridge:'#493d56',gr:['#251e2e','#53404d','#7f5e6d'],gem:'#ca8897',w:7,L:57,g:10},
 {o:'#302744',sd:'#615889',body:'#a39acd',bevel:'#d7bee8',hi:'#fff0f2',ridge:'#8b75ab',gr:['#35314e','#77668c','#a693b3'],gem:'#94efdb',w:5,L:59,g:11},
 {o:'#442721',sd:'#8f4b3c',body:'#bf6e50',bevel:'#e8966c',hi:'#ffd1a1',ridge:'#9f584a',gr:['#423435','#795c55','#b78066'],gem:'#78b7a3',w:6,L:57,g:9}
];
function qcPaintSword32(ctx,t,size){
 const tier=t.tier,a=QC_SWORD_ART[tier]||QC_SWORD_ART[0],edge=(t,s)=>t<=a.L&&t>=22&&Math.abs(s)<=wAt(t,s);
 function wAt(u,s){
  let w=a.w;
  if(tier===0&&u<35)w=4;
  if(tier===1&&((u>=31&&u<=33&&s<0)||(u===41&&s>0)))w-=2;
  if(tier===3&&u>=23&&u<=30)w++;
  if(tier===4&&u>=37&&u<=44)w++;
  if(tier===5&&u>=25&&u<=28&&s>0)w-=2;
  if(tier===6){if(u<34)w--;if(u>=42&&u<49)w++;}
  if(tier===7&&u<27)w--;
  return Math.min(w,Math.max(0,Math.floor((a.L-u)*.77)));
 }
 function section(t,s){
  if(edge(t,s))return 1;
  const u=Math.abs(s);
  if((t>=17&&t<=22&&u<=a.g-2)||(u>=a.g-2&&u<=a.g&&t>=19+(tier===5?1:0)&&t<=21+(tier===3||tier===6?2:0)))return 2;
  if(t>=8&&t<18&&u<=2)return 3;
  if(t>=4&&t<=9&&u<=((t===4||t===9)?2:3))return 4;
  return 0;
 }
 ctx.save();ctx.scale(size/32,size/32);ctx.imageSmoothingEnabled=false;
 for(let y=1;y<31;y++)for(let x=1;x<31;x++){
  const u=x+31-y,s=x+y-31,which=section(u,s);
  if(!which)continue;
  const near=[section(u+1,s+1),section(u+1,s-1),section(u-1,s+1),section(u-1,s-1)];
  const outline=near.includes(0);
  let ink=a.o;
  if(which===1&&!outline){
   const d=wAt(u,s)-Math.abs(s),grain=(x*7+y*11+x*y)%17;
   ink=s<0?(d<=2?a.hi:a.bevel):s>1?(d<=1?a.sd:a.body):a.body;
   if(s===0&&u>27&&u<a.L-7)ink=a.ridge;
   if(tier===0&&u>25&&((s===1&&u%7<=3)||(s===-2&&u%9===4)))ink=grain<10?a.ridge:a.bevel;
   if(tier===1&&d>=2)ink=grain<=2?a.sd:grain===8?a.bevel:ink;
   if(tier===2&&s===-1&&u>=31&&u<=49)ink=a.hi;
   if(tier===3&&u>=25&&u<=32&&s>=-1&&s<=1)ink=(s===0||u===28)?a.hi:a.ridge;
   if(tier===4&&u>=34&&u<=47&&s===0)ink=u%4===0?a.hi:a.bevel;
   if(tier===5&&u>=30&&u<=49&&s===1)ink=grain<4?a.gem:a.ridge;
   if(tier===6&&u>26&&u<52&&s>=-2&&s<=1)ink=((u+s+32)%13<6)?'#a6eddd':((u+32)%17<7?'#e6acd9':a.bevel);
   if(tier===7&&u>=24&&u<=42&&s>=1&&grain<4)ink='#779a89';
  }else if(which===2&&!outline){
   ink=u>20?a.hi:s<1?a.bevel:a.sd;
   if(Math.abs(s)<=1&&u>=19&&u<=21)ink=a.gem;
  }else if(which===3&&!outline){
   ink=a.gr[(u%4<=1)?2:(s>0?0:1)];
  }else if(which===4&&!outline){
   ink=u>6?a.bevel:a.sd;
   if(s===0&&u===6)ink=a.gem;
  }
  ctx.fillStyle=ink;ctx.fillRect(x,y,1,1);
 }
 ctx.restore();
}

const QC_TOOL_HEAD_ART={
 shovel:[[11,'dd'],[10,'dhbd'],[9,'dhbbd'],[9,'dhbsd'],[9,'dbsd'],[8,'dsdd'],[8,'dd']],
 hoe:[[8,'ddddd'],[7,'dhhhbd'],[6,'dhdsbd'],[5,'dhbd d'],[5,'dsd'],[5,'dd']],
 axe:[[6,'dddddd'],[5,'dhhbbbd'],[5,'dhbbbdsd'],[5,'dhbbsd d'],[5,'dsbsd'],[6,'dssd'],[7,'dd']],
 pick:[[7,'ddd'],[6,'dhhbdd'],[5,'dhdbbsd'],[4,'dsd dhbd'],[4,'dd   dbsd'],[4,'d     dsd'],[11,'dd'],[12,'d']]
};
function qcPaintToolProfile(ctx,t,size){
 const head=QC_TOOL_HEAD_ART[t.kind],pigments=QC_SWORD_ART[t.tier]||QC_SWORD_ART[0];
 const p={d:pigments.o,s:pigments.sd,b:t.base,h:t.shine};
 ctx.save();ctx.scale(size/16,size/16);ctx.imageSmoothingEnabled=false;
 for(let y=5;y<=14;y++){
  const x=16-y;ctx.fillStyle='#4c3327';ctx.fillRect(x-1,y,3,2);
 }
 for(let y=5;y<=14;y++){
  const x=16-y;ctx.fillStyle=y%3===0?'#a46e43':'#b5814c';ctx.fillRect(x,y,1,1);
 }
 for(const [y,[start,row]] of head.entries())for(const [i,key] of [...row].entries())if(p[key]){
  ctx.fillStyle=p[key];ctx.fillRect(start+i,y+1,1,1);
 }
 ctx.restore();
}
function qcPaintTool(ctx,id,size=32){
 const t=qcToolStats(id);if(!t)return;
 if(t.kind==='sword')qcPaintSword32(ctx,t,size);
 else if(QC_TOOL_HEAD_ART[t.kind])qcPaintToolProfile(ctx,t,size);
}

const QC_CHARCOAL=375,QC_BUCKET=376,QC_WATER_BUCKET=377,QC_LAVA_BUCKET=378,QC_PEARL_BUCKET=499;
for(const [id,icon,en,ru,uk,es] of [
 [QC_CHARCOAL,'🔥','Charcoal','Древесный уголь','Деревне вугілля','Carbón vegetal'],
 [QC_BUCKET,'🪣','Bucket','Ведро','Відро','Cubo'],
 [QC_WATER_BUCKET,'💧','Water Bucket','Ведро воды','Відро води','Cubo de agua'],
 [QC_PEARL_BUCKET,'🫧','Pearlescent Water Bucket','Ведро перламутровой воды','Відро перламутрової води','Cubo de agua nacarada'],
 [QC_LAVA_BUCKET,'🌋','Lava Bucket','Ведро лавы','Відро лави','Cubo de lava']
]){
 ITEM_EMOJI[id]=icon;
 for(const [l,name] of Object.entries({en,ru,uk,es}))if(I18N[l])I18N[l].items[id]=name;
}
const QC_GLASS=new Map(),QC_STAINED_DYES=new Set([405,406]);
const QC_CLEAR_PANE=425,QC_IRON_BARS=13241;
const QC_STAINED_BLOCKS=QC_GLASS_PALETTE.slice(0,-1).map((_,i)=>410+i);
const QC_STAINED_PANES=QC_GLASS_PALETTE.slice(0,-1).map((_,i)=>426+i);
const QC_PANE_IDS=new Set([QC_CLEAR_PANE,...QC_STAINED_PANES,QC_IRON_BARS]);
for(const [i,[wool,dye,shade,en,ru,uk,es]] of QC_GLASS_PALETTE.entries()){
 const clear=dye===0,block=clear?7:410+i,pane=clear?QC_CLEAR_PANE:426+i;
 const tile=190+i*3;
 for(const [id,slim] of [[block,false],[pane,true]]){
  QC_GLASS.set(id,{i,shade,tile,inside:tile,edge:tile+1,icon:tile+2,slim});
  T[id]=[tile+2,tile+2,tile+2];
 }
 const neutral={'Белый':'Белое','Красный':'Красное','Жёлтый':'Жёлтое','Синий':'Синее','Чёрный':'Чёрное','Серый':'Серое','Оранжевый':'Оранжевое','Зелёный':'Зелёное','Фиолетовый':'Фиолетовое','Розовый':'Розовое','Коричневый':'Коричневое','Индиго':'Индиго','Голубой':'Голубое','Тёмно-серый':'Тёмно-серое','Лаймовый':'Лаймовое','Прозрачный':'Прозрачное'}[ru];
 const ukrainian={'Білий':'Біле','Червоний':'Червоне','Жовтий':'Жовте','Синій':'Синє','Чорний':'Чорне','Сірий':'Сіре','Помаранчевий':'Помаранчеве','Зелений':'Зелене','Фіолетовий':'Фіолетове','Рожевий':'Рожеве','Коричневий':'Коричневе','Індиго':'Індиго','Блакитний':'Блакитне','Темно-сірий':'Темно-сіре','Лаймовий':'Лаймове','Прозорий':'Прозоре'}[uk];
 const names={
  en:[clear?'Glass':en+' Stained Glass',clear?'Glass Pane':en+' Stained Glass Pane'],
  ru:[clear?'Стекло':neutral+' стекло',clear?'Стеклянная панель':'Стеклянная панель — '+neutral.toLowerCase()],
  uk:[clear?'Скло':ukrainian+' скло',clear?'Скляна панель':'Скляна панель — '+ukrainian.toLowerCase()],
  es:[clear?'Cristal':'Cristal teñido — '+es.toLowerCase(),clear?'Panel de cristal':'Panel de cristal teñido — '+es.toLowerCase()]
 };
 for(const [l,[a,b]] of Object.entries(names))if(I18N[l]){
  I18N[l].items[block]=a;I18N[l].items[pane]=b;
  if(QC_STAINED_DYES.has(dye))I18N[l].items[dye]=l==='en'?en+' Dye':l==='ru'?ru+' краситель':l==='uk'?uk+' барвник':'Tinte '+es.toLowerCase();
 }
}
for(const id of QC_PANE_IDS)SHAPED.add(id);
for(const id of QC_GLASS.keys())QC_PICK_BLOCKS.add(id);
{
 const tile=1532;
 T[QC_IRON_BARS]=[tile,tile,tile];
 for(const [lang,name] of Object.entries({en:'Iron Bars',ru:'Железная решётка',uk:'Залізні ґрати',es:'Barrotes de hierro'}))
  I18N[lang].items[QC_IRON_BARS]=name;
 if(qcAtlasClaim(tile,'iron-bars/finish')){
  const tx=qcAtlasTileX(tile),ty=qcAtlasPixelY(tile),colors=['#5b6570','#7b8791','#8d9ba4','#a8b4bd','#c1cbd1'];
  COL[tile]=colors[2];
  for(let row=0;row<16;row++)for(let col=0;col<16;col++){
   cx.fillStyle=colors[row===2||row===11?4:row===3||row===12?0:(col*5+row*3+col*row)%11<2?1:(col%4===1?3:2)];
   cx.fillRect(tx+col,ty+row,1,1);
  }
  tex.needsUpdate=true;
 }
}
const qcIronBarMeshes=new Map();
function qcIronBarMesh(parts){
 const key=parts.map(([x,,z,X,,Z])=>10*(X-x)+(Z-z)+100*x+1600*z).join(',');
 if(qcIronBarMeshes.has(key))return qcIronBarMeshes.get(key);
 const mesh=[];
 for(const [x,,z,X,,Z] of parts){
  // Center upright; the rails extend only along the connected arms.
  if(X-x===2&&Z-z===2){mesh.push([x,0,z,X,16,Z]);continue;}
  const alongX=X-x>Z-z;
  const from=alongX?x:z,to=alongX?X:Z;
  const strip=(start,bottom,end,top)=>alongX?[start,bottom,z,end,top,Z]:[x,bottom,start,X,top,end];
  for(const [bottom,top] of [[2,4],[11,13]])mesh.push(strip(from,bottom,to,top));
  const stops=Array.from({length:4},(_,i)=>[1+4*i,3+4*i]).filter(([a,b])=>a<to&&b>from);
  for(const [a,b] of stops)for(const [lo,hi] of [[0,2],[4,11],[13,16]])mesh.push(strip(Math.max(a,from),lo,Math.min(b,to),hi));
 }
 qcIronBarMeshes.set(key,mesh);return mesh;
}
function qcPaneParts(x,y,z){
 const connect=(dx,dz)=>{
  const id=get(x+dx,y,z+dz);
  return QC_PANE_IDS.has(id)||QC_GLASS.has(id)||!soft(id)&&!SHAPED.has(id);
 };
 const left=connect(-1,0),right=connect(1,0),front=connect(0,-1),back=connect(0,1);
 const solo=!left&&!right&&!front&&!back;
 const result=[[7,0,7,9,16,9]];
 if(left||solo)result.push([0,0,7,7,16,9]);
 if(right||solo)result.push([9,0,7,16,16,9]);
 if(front)result.push([7,0,0,9,16,7]);
 if(back)result.push([7,0,9,9,16,16]);
 return result;
}
T[452]=[251,251,251];T[453]=[252,253,253];ITEM_EMOJI[481]='🏷';
for(const [lang,names] of Object.entries({en:['Mob spawner','Anvil','Name tag'],ru:['Спавнер мобов','Наковальня','Бирка'],uk:['Спавнер мобів','Ковадло','Бирка'],es:['Generador de criaturas','Yunque','Etiqueta']})){
 for(const [i,id] of [452,453,481].entries())I18N[lang].items[id]=names[i];
}
qcPaintSpawnerTiles();

T[450]=[247,248,247];T[451]=[249,250,249];SHAPED.add(450);SHAPED.add(451);
for(const [l,plain,ender] of [['en','Chest','Ender Chest'],['ru','Сундук','Сундук Края'],['uk','Скриня','Скриня Енду'],['es','Cofre','Cofre de Ender']])if(I18N[l]){I18N[l].items[450]=plain;I18N[l].items[451]=ender}

const QC_WOOL_CARPETS=QC_BED_WOOL.map((w,i)=>540+i),QC_CARPETS=new Set([212,...QC_WOOL_CARPETS]);
for(const [i,id] of QC_WOOL_CARPETS.entries()){
 const wool=QC_BED_WOOL[i];T[id]=T[wool];SHAPED.add(id);
 for(const [l,name] of [['en','Carpet'],['ru','Ковёр'],['uk','Килим'],['es','Alfombra']]){
  const mat=I18N[l].items[wool]||I18N.en.items[wool];
  I18N[l].items[id]=name+' · '+mat;
 }
}
for(const [l,name] of Object.entries({en:'Moss Carpet',ru:'Моховой ковёр',uk:'Моховий килим',es:'Alfombra de musgo'}))I18N[l].items[212]=name;
function qcCarpetSupport(x,y,z){
 const id=get(x,y-1,z);
 return FENCE.has(id)||GATE.has(id)||OPEN_GATE.has(id)||!soft(id)&&(!SHAPED.has(id)||SLAB_VARIANTS.get(id)?.top===true||qcStairs.get(id)?.top===true);
}
const QC_SLIME_BLOCK=568,QC_HONEY_BLOCK=569,QC_HONEYCOMB_BLOCK=13220;
{
 const tile=1521;
 T[QC_HONEYCOMB_BLOCK]=[tile,tile,tile];
 for(const [lang,name] of Object.entries({en:'Honeycomb Block',ru:'\u0411\u043b\u043e\u043a \u043f\u0447\u0435\u043b\u0438\u043d\u044b\u0445 \u0441\u043e\u0442',uk:'\u0411\u043b\u043e\u043a \u0431\u0434\u0436\u043e\u043b\u0438\u043d\u0438\u0445 \u0441\u0442\u0456\u043b\u044c\u043d\u0438\u043a\u0456\u0432',es:'Bloque de panal'}))
  I18N[lang].items[QC_HONEYCOMB_BLOCK]=name;
 if(qcAtlasClaim(tile,'honeycomb-block/cells')){
  const tx=qcAtlasTileX(tile),ty=qcAtlasPixelY(tile),colors=['#91431d','#b36124','#e49a32','#f7b649','#ffce66','#ffda82'];
  COL[tile]=colors[3];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   let best=Infinity,left=0,up=0;
   for(const [cx0,cy] of [[4,3.5],[12,3.5],[0,11.5],[8,11.5]]){
    const dx=(x+.5-cx0+24)%16-8,dy=(y+.5-cy+24)%16-8;
    const d=Math.max(Math.abs(dx)/4,(Math.abs(dy)+.58*Math.abs(dx))/5.5);
    if(d<best){best=d;left=dx;up=dy;}
   }
   const noise=(x*17+y*13+x*y*7)%11;
   const shade=best>.92?(up<0?1:0):best>.76?(up<0?5:2):best>.56?(up<0?4:2):noise<3?2:left+up<-1?4:3;
   cx.fillStyle=colors[shade];cx.fillRect(tx+x,ty+y,1,1);
  }
  tex.needsUpdate=true;
 }
}
T[QC_SLIME_BLOCK]=[73,73,73];T[QC_HONEY_BLOCK]=[72,72,72];
for(const [l,a,b] of [
 ['en','Slime Block','Honey Block'],['ru','Блок слизи','Блок мёда'],['uk','Блок слизу','Блок меду'],['es','Bloque de limo','Bloque de miel']
]){I18N[l].items[QC_SLIME_BLOCK]=a;I18N[l].items[QC_HONEY_BLOCK]=b}
const QC_DRAGON_EGG=566;
T[QC_DRAGON_EGG]=[96,96,96];
SHAPED.add(QC_DRAGON_EGG);
for(const [l,n] of Object.entries({en:'Dragon Egg',ru:'Яйцо дракона',uk:'Яйце дракона',es:'Huevo de dragón'}))I18N[l].items[QC_DRAGON_EGG]=n;
function qcEggTorch(id){return qcIsTorch(id)||id===QC_REDSTONE_TORCH}
function qcEggSupport(x,y,z){
 const id=get(x,y-1,z);
 return !qcEggTorch(id)&&!soft(id)&&!OPEN_GATE.has(id)&&!QC_LANTERNS.has(id)&&
   boxes(x,y-1,z,id).some(b=>b[0]<=8&&b[3]>=8&&b[2]<=8&&b[5]>=8&&b[4]===16);
}
function qcEggSpot(x,y,z,avoidPlayer=true){
 if(!inside(x,y,z)||get(x,y,z)!==0||!qcEggSupport(x,y,z))return false;
 return !avoidPlayer||Math.abs(x+.5-P.x)>.78||Math.abs(z+.5-P.z)>.78||P.y>=y+1||P.y+playerHeight()<=y;
}
function qcDragonEggInteract(){
 const h=ray();
 if(!h||get(...h.c)!==QC_DRAGON_EGG)return false;
 const [x,y,z]=h.c;
 if(!qcEggSupport(x,y,z))return true;
 const candidates=[];
 for(let dx=-6;dx<=6;dx++)for(let dz=-6;dz<=6;dz++){
  const d=Math.hypot(dx,dz);if(d<1.5||d>6.1)continue;
  for(let dy=-2;dy<=2;dy++)if(qcEggSpot(x+dx,y+dy,z+dz))candidates.push([x+dx,y+dy,z+dz]);
 }
 if(candidates.length){
  const [a,b,c]=candidates[Math.floor(Math.random()*candidates.length)];
  setBlock(a,b,c,QC_DRAGON_EGG);setBlock(x,y,z,0);
  spawnParticles(x,y,z,'#b568ff',12);spawnParticles(a,b,c,'#b568ff',12);sfx('plc');
 }
 return true;
}
function qcEggFall(x,y,z){
 const m=new THREE.Mesh(new THREE.BoxGeometry(.65,.875,.65),new THREE.MeshBasicMaterial({color:'#482861'}));
 m.position.set(x+.5,y+.4375,z+.5);scene.add(m);
 qcTrackFalling({id:QC_DRAGON_EGG,x,y,z,v:0,m});
}
function qcUpdateEggFall(f,i,dt){
 const prev=f.y;qcAdvanceFallingThroughWeb(f,dt,12,0,.875);
 const {x,z}=f;
 for(let by=Math.ceil(prev)-1;by>=Math.ceil(f.y)-1;by--){
  const dest=by+1;if(f.y>dest)continue;
  const id=get(x,by,z),bottom=dest<=MIN_Y+1;
  if(!bottom&&!qcEggTorch(id)&&!qcEggSupport(x,dest,z))continue;
  if(qcEggTorch(id)||!qcEggSpot(x,dest,z,false))spawnDrop(x+.5,Math.max(MIN_Y+1,dest)+.14,z+.5,QC_DRAGON_EGG);
  else setBlock(x,dest,z,QC_DRAGON_EGG);
  disposeMesh(f.m);falling.splice(i,1);dirty=true;return;
 }
 f.m.position.y=f.y+.4375;
}
function qcAwardDragonEgg(){
 if(qcDimName!=='end'||qcProgress.dragonEggAwarded)return;
 const [x,y,z]=qcEndExitCenter();
 // On the rim, not on the return portal or one of the four crystal pads.
 for(const [a,b] of [[2,2],[-2,2],[2,-2],[-2,-2]]){
  if(qcEggSpot(x+a,y+1,z+b,false)){setBlock(x+a,y+1,z+b,QC_DRAGON_EGG);break}
 }
 if(![[2,2],[-2,2],[2,-2],[-2,-2]].some(([a,b])=>get(x+a,y+1,z+b)===QC_DRAGON_EGG))
  spawnDrop(x+.5,y+2,z+.5,QC_DRAGON_EGG);
 qcProgress.dragonEggAwarded=true;dirty=true;
}

const QC_UNRIPE_BUSH=577,QC_GOLD_APPLE=578,QC_ENCHANTED_APPLE=579;
QC_BREW_RECIPES.set(QC_GOLD_APPLE,[QC_AWKWARD,QC_ABSORB_POTION]);
T[QC_UNRIPE_BUSH]=[10,10,10];PLANT.add(QC_UNRIPE_BUSH);
ITEM_EMOJI[QC_GOLD_APPLE]=ITEM_EMOJI[QC_ENCHANTED_APPLE]='◇';
for(const [l,bush,gold,ench] of [
 ['en','Unripe Berry Bush','Golden Apple','Enchanted Golden Apple'],
 ['ru','Неспелый ягодный куст','Золотое яблоко','Зачарованное золотое яблоко'],
 ['uk','Недостиглий ягідний кущ','Золоте яблуко','Зачароване золоте яблуко'],
 ['es','Arbusto de bayas inmaduro','Manzana dorada','Manzana dorada encantada']
]){I18N[l].items[QC_UNRIPE_BUSH]=bush;I18N[l].items[QC_GOLD_APPLE]=gold;I18N[l].items[QC_ENCHANTED_APPLE]=ench}
const QC_BERRY_VINE=580,QC_BARE_VINE=581,QC_GLOW_BERRY=7964,QC_GLOW_BERRY_TILE=471;
qcNameItem(QC_GLOW_BERRY,['Glow Berries','Светящиеся ягоды','Світні ягоди','Bayas luminosas']);
ITEM_EMOJI[QC_GLOW_BERRY]='◆';FOOD_VAL[QC_GLOW_BERRY]=2;
cx.clearRect(QC_GLOW_BERRY_TILE*16,0,16,16);
const qcBerryPixels=['.AA.','ABCA','ABDA','.AA.'],qcBerryPalette={A:'#af5b19',B:'#ffb73e',C:'#ffeb9c',D:'#ed8b27'};
const qcPaintGlowFruit=(left,top,large=false)=>{
 const art=large?['..AA.','.ABC.','ABCCA','ABDDA','.ADAA','..AA.']:qcBerryPixels;
 for(let y=0;y<art.length;y++)for(let x=0;x<art[y].length;x++){
  const col=qcBerryPalette[art[y][x]];if(!col)continue;
  cx.fillStyle=col;cx.fillRect(QC_GLOW_BERRY_TILE*16+left+x,top+y,1,1);
 }
};
for(const [x,y,large] of [[2,3,true],[6,5,false],[10,8,true],[6,11,false]])qcPaintGlowFruit(x,y,large);
COL[QC_GLOW_BERRY_TILE]='#eda339';tex.needsUpdate=true;
T[QC_BERRY_VINE]=Array(3).fill(QC_GLOW_BERRY_TILE);T[QC_BARE_VINE]=T[103];
PLANT.add(QC_BERRY_VINE);PLANT.add(QC_BARE_VINE);
for(const [l,ripe,bare] of [
 ['en','Glow Berry Vine','Glow Berry Vine (without berries)'],
 ['ru','Светящаяся лоза','Светящаяся лоза (без ягод)'],
 ['uk','Світна лоза','Світна лоза (без ягід)'],
 ['es','Enredadera de bayas luminosas','Enredadera luminosa (sin bayas)']
]){I18N[l].items[QC_BERRY_VINE]=ripe;I18N[l].items[QC_BARE_VINE]=bare}
const qcIsBerryVine=id=>id===QC_BERRY_VINE||id===QC_BARE_VINE;
const qcBerryRipe=id=>id===QC_UNRIPE_BUSH?237:id===QC_BARE_VINE?QC_BERRY_VINE:0;
function qcBerryVineAttached(x,y,z){
 const top=get(x,y+1,z);
 return qcIsBerryVine(top)||(!soft(top)&&!SHAPED.has(top));
}
const qcBerryTimers=new Map();
function qcOrchardSave(){
 return {qcBerryTimers:[...qcBerryTimers].slice(0,1500),qcGolden:[P.qcAbsorb||0,P.qcGoldenTime||0,P.qcRegen||0]};
}
function qcOrchardRestore(s){
 qcBerryTimers.clear();
 for(const row of Array.isArray(s?.qcBerryTimers)?s.qcBerryTimers.slice(0,1500):[]){
  if(Array.isArray(row)&&Number.isInteger(row[0])&&row[0]>=0&&row[0]<data.length&&qcBerryRipe(data[row[0]]))qcBerryTimers.set(row[0],clamp(row[1],.05,90,20));
 }
 for(const k of Object.keys(edits))if(qcBerryRipe(data[k])&&!qcBerryTimers.has(+k))qcBerryTimers.set(+k,20);
 const a=s?.qcGolden;
 P.qcAbsorb=clamp(a?.[0],0,16,0);P.qcGoldenTime=clamp(a?.[1],0,QC_EFFECT_LIMIT,0);P.qcRegen=clamp(a?.[2],0,QC_EFFECT_LIMIT,0);P.qcRegenBeat=0;
}
function qcBerryInteract(){
 if(sneakDown())return false;
 const hit=ray();if(!hit)return false;
 const [x,y,z]=hit.c,id=get(x,y,z);
 if(qcBerryRipe(id)){
  showItemToast(({en:'Berries are still growing',ru:'Ягоды ещё растут',uk:'Ягоди ще ростуть',es:'Las bayas aún están creciendo'})[cfg.lang]);return true;
 }
 if(id!==237&&id!==QC_BERRY_VINE)return false;
 setBlock(x,y,z,id===QC_BERRY_VINE?QC_BARE_VINE:QC_UNRIPE_BUSH);qcBerryTimers.set(idx(x,y,z),18+Math.random()*16);
 const berry=id===QC_BERRY_VINE?QC_GLOW_BERRY:18;
 const held=hotbar[activeSlot],hoe=gameMode==='survival'&&qcToolType(held,'hoe');
 giveToHotbar(berry,2+(Math.random()<.38?1:0)+qcFortuneExtra(hoe?qcEnchantLevel(held,'fortune'):0));if(hoe)qcWearItem(held);showItemName(berry);sfx('brk');haptic();return true;
}
function qcEatGoldenApple(id,audio=true){
 const enchanted=id===QC_ENCHANTED_APPLE;
 if(gameMode==='survival'){
  qcTakeInvStack(id,qcHeldStack(id),1);P.hg=Math.min(20,P.hg+(enchanted?7:5));P.hp=Math.min(20,P.hp+(enchanted?3:1));
  renderBar();
 }
 P.qcAbsorb=Math.max(P.qcAbsorb||0,enchanted?16:4);P.qcGoldenTime=Math.max(P.qcGoldenTime||0,enchanted?140:80);
 P.qcRegen=Math.max(P.qcRegen||0,enchanted?20:7);P.qcRegenBeat=0;
 qcSetEffectMeta(P,'absorption',Math.max(1,Math.min(4,Math.ceil(P.qcAbsorb/4))),false);
 if(enchanted){qcApplyEffect(P,'fire_resistance',1,120);qcApplyEffect(P,'resistance',1,120)}
 dirty=true;updateStatsUI();
 if(audio)sfx('eat');haptic();
}
function qcMitigateDamage(t,amt){
 if(t.qcType==='sulfur_cube'&&t.qcCargo)return 0;
 if(QC_HORSE_ARMOR.has(t.qcHorseArmor))amt*=1-QC_HORSE_ARMOR.get(t.qcHorseArmor)[1];
 amt=(t.qcUndeadDefense?qcUndeadGearDamage(t,amt):Math.max(0,amt))*(1-.2*qcEffectLevel(t,'resistance'));
 const shield=Math.max(0,t.qcAbsorb||0),a=Math.min(amt,shield);
 if(a){t.qcAbsorb=shield-a;dirty=true}
 return amt-a;
}
function qcStepBerryGrowth(dt){
 for(const [k,remain] of qcBerryTimers){
  const ripe=qcBerryRipe(data[k]);
  if(!ripe){qcBerryTimers.delete(k);continue}
  const left=remain-dt;
  if(left>0){qcBerryTimers.set(k,left);continue}
  const x=k%N,y=qcIndexY(k),z=(k/N|0)%N;setBlock(x,y,z,ripe,true);qcBerryTimers.delete(k);
 }
}
function qcStepOrchard(dt){
 if(gameMode==='spectator'||P.hp<=0)return;
 if(P.qcGoldenTime>0){
  P.qcGoldenTime-=dt;
  if(P.qcGoldenTime<=0){P.qcAbsorb=0;updateStatsUI()}
 }
 if(P.qcRegen>0){
  P.qcRegenBeat=(P.qcRegenBeat||0)+Math.min(dt,P.qcRegen);P.qcRegen=Math.max(0,P.qcRegen-dt);
  if(P.qcRegenBeat>=qcRegenEvery(P)){P.qcRegenBeat%=qcRegenEvery(P);P.hp=Math.min(20,P.hp+1);dirty=true;updateStatsUI()}
 }
}

for(const id of [469,470,471,472,473,474,475,476,477,478,479,489]){
 const tile=id===469?262:id===478?256:75;
 T[id]=id===479?[247,248,247]:[tile,tile,tile];
}
const QC_SOUL_TORCH=583;
T[QC_SOUL_TORCH]=[257,257,257];
for(const [lang,name] of Object.entries({en:'Soul Torch',ru:'Факел душ',uk:'Смолоскип душ',es:'Antorcha de almas'}))I18N[lang].items[QC_SOUL_TORCH]=name;
for(const id of [478,479,489,QC_SOUL_TORCH])SHAPED.add(id);
ITEM_EMOJI[518]='🟠';
const QC_COPPER_NAMES=[
 [469,'Copper Ore','Медная руда','Мідна руда','Mena de cobre'],
 [470,'Copper Block','Медный блок','Мідний блок','Bloque de cobre'],
 [471,'Exposed Copper','Потемневшая медь','Потемніла мідь','Cobre expuesto'],
 [472,'Weathered Copper','Состарившаяся медь','Зістарена мідь','Cobre desgastado'],
 [473,'Oxidized Copper','Окислившаяся медь','Окиснена мідь','Cobre oxidado'],
 [474,'Waxed Copper Block','Вощёный медный блок','Вощений мідний блок','Bloque de cobre encerado'],
 [475,'Waxed Exposed Copper','Вощёная потемневшая медь','Вощена потемніла мідь','Cobre expuesto encerado'],
 [476,'Waxed Weathered Copper','Вощёная состарившаяся медь','Вощена зістарена мідь','Cobre desgastado encerado'],
 [477,'Waxed Oxidized Copper','Вощёная окислившаяся медь','Вощена окиснена мідь','Cobre oxidado encerado'],
 [478,'Copper Torch','Медный факел','Мідний смолоскип','Antorcha de cobre'],
 [479,'Copper Chest','Медный сундук','Мідна скриня','Cofre de cobre'],
 [489,'Lightning Rod','Громоотвод','Блискавковідвід','Pararrayos'],
 [518,'Copper Ingot','Медный слиток','Мідний злиток','Lingote de cobre']
];
for(const [id,...names] of QC_COPPER_NAMES)for(const [i,l] of ['en','ru','uk','es'].entries())if(I18N[l])I18N[l].items[id]=names[i];

const QC_HONEY_BOTTLE=572;
T[567]=[54,79,54];ITEM_EMOJI[570]='🍯';ITEM_EMOJI[571]='🟢';ITEM_EMOJI[QC_HONEY_BOTTLE]='🍯';
 for(const [lang,names] of Object.entries({en:['Bee Nest','Honeycomb','Slimeball','Honey Bottle'],ru:['Пчелиное гнездо','Медовые соты','Сгусток слизи','Колба мёда'],uk:['Бджолине гніздо','Медові стільники','Згусток слизу','Пляшка меду'],es:['Nido de abejas','Panal','Bola de slime','Frasco de miel']}))
  for(const [i,id] of [567,570,571,572].entries())I18N[lang].items[id]=names[i];
const QC_SOUL_SOIL=582,QC_FIRE=584,QC_SOUL_FIRE=585;
const qcSoulGround=id=>id===198||id===QC_SOUL_SOIL;
const qcIsFire=id=>id===QC_FIRE||id===QC_SOUL_FIRE;
T[QC_SOUL_SOIL]=[258,258,258];T[QC_FIRE]=[259,259,259];T[QC_SOUL_FIRE]=[260,260,260];
PLANT.add(QC_FIRE);PLANT.add(QC_SOUL_FIRE);QC_SHOVEL_BLOCKS.add(QC_SOUL_SOIL);
qcNameItem(QC_SOUL_SOIL,['Soul Soil','Почва душ','Ґрунт душ','Tierra de almas']);
for(const [i,[id,...names]] of QC_ROCKS.entries()){
 T[id]=Array(3).fill(268+i);qcNameItem(id,names);QC_PICK_BLOCKS.add(id);
}
const QC_STRING=96;
T[QC_STRING]=[36,36,36];SHAPED.add(QC_STRING);
qcNameItem(QC_STRING,['String','Нить','Нитка','Hilo']);
const qcStoneRecipes=[],qcStoneCatalog=[],qcStairs=new Map(),qcWalls=new Map();
 // Copy the exposed dirt layer of each turf, without grass or snow along the top.
 const QC14_SOIL_WINTER=426,QC14_SOIL_TAIGA=427,QC14_SOIL_SWAMP=428;
 {
  const normal=cx.getImageData(32,0,16,16);
  cx.putImageData(normal,QC_DIRT_TILE*16,0);COL[QC_DIRT_TILE]=COL[2];
  T[2]=Array(3).fill(QC_DIRT_TILE);T[1][2]=QC_DIRT_TILE;
  for(const [tile,src] of [[QC14_SOIL_WINTER,188],[QC14_SOIL_TAIGA,154],[QC14_SOIL_SWAMP,59]]){
   const dirt=cx.createImageData(16,16),side=cx.getImageData(src*16,0,16,16);
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const py=y<7?8+y:y,k=(x+16*y)*4,from=(x+16*py)*4;
    dirt.data.set(side.data.subarray(from,from+4),k);
   }
   cx.putImageData(dirt,tile*16,0);COL[tile]=COL[2];
  }
  for(const id of [106,229])T[id][2]=QC_DIRT_TILE;
 }
 const QC_SPIKES=new Map([[213,[213,false]],[216,[216,false]],[218,[218,true]],[219,[219,true]],
  [1590,[218,false]],[1591,[216,true]],[1592,[219,false]],[1593,[213,true]]]);
 for(const [id,[base]] of QC_SPIKES)if(id!==base){T[id]=T[base];SHAPED.add(id);qcNameItem(id,['en','ru','uk','es'].map(l=>I18N[l].items[base]))}
 // Both orientations share the cave icicle's luminous cyan facets.
 const qcIceCrystal=id=>id===219||id===1592;
 const QC_ICE_CRYSTAL_TILE=T[219][1],QC_ICE_CRYSTAL_TINT=[.83,1,1];
 COL[QC_ICE_CRYSTAL_TILE]='#84e7f3';
 qcPaintPlantTile(QC_ICE_CRYSTAL_TILE,(x,y)=>{
  const edge=(x*2+y)%15,glint=(2*x+3*y)%19;
  if(edge<2&&glint<11)return '#d6fbff';
  if(glint===0||x===7&&y%5===2)return '#edffff';
  if(edge>=13)return '#5fb7d4';
  return edge<8?(x+y)%5===0?'#93e5f8':'#82d9ef':'#6ac8e6';
 });
 const qcSpikeForm=(id,ceiling)=>[...QC_SPIKES].find(([,v])=>v[0]===QC_SPIKES.get(id)[0]&&v[1]===ceiling)?.[0];
 const qcIsPointedDripstone=(id,ceiling)=>{
  const f=QC_SPIKES.get(id);
  return !!f&&(f[0]===213||f[0]===218)&&(ceiling===undefined||f[1]===ceiling);
 };
 const qcSpikeFamily=id=>{
  const base=QC_SPIKES.get(id)?.[0];return base===218?213:base;
 };
 const qcSameSpikeFamily=(a,b,ceiling)=>{
  const f=QC_SPIKES.get(b);
  return !!f&&qcSpikeFamily(a)===qcSpikeFamily(b)&&(ceiling===undefined||f[1]===ceiling);
 };
 const qcSpikeSupport=(x,y,z,ceiling,point=get(x,y,z))=>{
  const id=get(x,y+(ceiling?1:-1),z);
  return qcSameSpikeFamily(point,id,ceiling)||
   !soft(id)&&(!SHAPED.has(id)||(SLAB_VARIANTS.get(id)?.top===!ceiling)||(qcStairs.get(id)?.top===!ceiling));
 };
 const QC_LILY_PAD=1652,QC_REDSTONE_ORE=1653,QC_REDSTONE_DUST=1654,QC_REDSTONE_BLOCK=1655,QC_REDSTONE_TORCH=1656;
 const [QF_ORE,QF_BLOCK,QF_SHAFT,QF_TIP,QF_ANVIL_SIDE,QF_ANVIL_TOP,QF_BREWER_BASE,QF_BREWER_ROD]=Array.from({length:8},(_,i)=>QC_FORGE_TILE+i);
 for(const [id,tiles,names,icon] of [
  [QC_REDSTONE_ORE,[QF_ORE,QF_ORE,QF_ORE],['Redstone Ore','Редстоуновая руда','Редстоунова руда','Mena de redstone']],
  [QC_REDSTONE_DUST,null,['Redstone Dust','Редстоуновая пыль','Редстоуновий пил','Polvo de redstone'],'◆'],
  [QC_REDSTONE_BLOCK,[QF_BLOCK,QF_BLOCK,QF_BLOCK],['Redstone Block','Редстоуновый блок','Редстоуновий блок','Bloque de redstone']],
  [QC_REDSTONE_TORCH,[QF_TIP,QF_TIP,QF_SHAFT],['Redstone Torch','Редстоуновый факел','Редстоуновий смолоскип','Antorcha de redstone']]
 ]){
  if(tiles)T[id]=tiles;else ITEM_EMOJI[id]=icon;qcNameItem(id,names);
 }
 T[453]=[QF_ANVIL_TOP,QF_ANVIL_SIDE,QF_ANVIL_SIDE];
 T[QC_BREWER]=[QF_BREWER_BASE,QF_BREWER_ROD,QF_BREWER_BASE];
 for(const block of [453,QC_REDSTONE_TORCH])SHAPED.add(block);
 const QC_MAGMA_BLOCK=1657;
 T[QC_MAGMA_BLOCK]=[QC_MAGMA_TILE,QC_MAGMA_TILE,QC_MAGMA_TILE];
 qcNameItem(QC_MAGMA_BLOCK,['Magma Block','Блок магмы','Магмовий блок','Bloque de magma']);
 COL[QC_MAGMA_TILE]='#652c24';
 {
  const palette=['#3e2425','#4e2928','#62302a','#7c3728','#a34224','#d35522','#f38532','#ffac4b'];
  const origins=[[2,3],[8,1],[14,4],[4,9],[11,9],[1,14],[8,15],[15,13]];
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){
   const distances=origins.map(([a,b])=>Math.hypot(x-a,y-b)).sort((a,b)=>a-b);
   const seam=distances[1]-distances[0],pattern=(13*x+11*y+3*x*y)%29;
   const tone=seam<.71?5+pattern%3:seam<1.67?3+pattern%3:pattern%3;
   cx.fillStyle=palette[tone];cx.fillRect(QC_MAGMA_TILE*16+x,y,1,1);
  }
 }
 tex.needsUpdate=true;
const QC_POWDER_SNOW=7800,QC_POWDER_SNOW_TILE=438;
T[QC_POWDER_SNOW]=[438,439,439];
qcNameItem(QC_POWDER_SNOW,['Powder Snow','Рыхлый снег','Пухкий сніг','Nieve en polvo']);
COL[438]='#edf4fb';COL[439]='#dce9f4';
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const n=(x*11+y*19+x*y*3)%29,near=(x%5<2&&y%7<3)||(x+y*3)%13===1;
 for(const t of [438,439]){
  const colors=t===438?['#d6e5f1','#edf4fb','#fbfdff']:['#c6dbea','#dce9f4','#edf6fb'];
  cx.fillStyle=n<4||near&&n<14?colors[0]:n>20?colors[2]:colors[1];
  cx.fillRect(t*16+x,y,1,1);
 }
}
const qcMagmaArt=cx.getImageData(QC_MAGMA_TILE*16,0,16,16),qcMagmaPulse=cx.createImageData(16,16);
function qcAnimateMagma(phase){
 if(qcPackTiles.has(QC_MAGMA_TILE))return;
 for(let i=0;i<qcMagmaArt.data.length;i+=4){
  const k=i>>2,red=qcMagmaArt.data[i];
  const pulse=red>=120?Math.sin(phase*.62+(k%16)*.32+Math.floor(k/16)*.23)*(red>=170?.115:.052):0;
  for(let c=0;c<3;c++)qcMagmaPulse.data[i+c]=qcMagmaArt.data[i+c]*(1+pulse);
  qcMagmaPulse.data[i+3]=qcMagmaArt.data[i+3];
 }
 cx.putImageData(qcMagmaPulse,QC_MAGMA_TILE*16,0);
}
const qcPowderAt=(x,y,z)=>get(Math.floor(x),Math.floor(y),Math.floor(z))===QC_POWDER_SNOW;
const qcPowderBoots=()=>Boolean(P.armor?.[QC_LEATHER_ARMOR[3]]);
function qcCreativePowderContact(){
 const height=playerHeight();
 for(let y=Math.floor(P.y+.04),top=Math.floor(P.y+height-.04);y<=top;y++)
  if(qcPowderAt(P.x,y,P.z))return true;
 return false;
}
function qcPowderMobContact(m,dt){
 if(!qcPowderAt(m.x,m.y+.05,m.z)){m.qcSnowExposure=0;return}
 m.qcSnowExposure=(m.qcSnowExposure||0)+dt;
 if(m.qcSnowExposure>=.7){if(m.qcFrozen<1.6||!m.qcFrozen)dirty=true;m.qcFrozen=Math.max(m.qcFrozen||0,1.65)}
 m.fallPeak=null;
}
function qcPowderPlayerContact(dt){
 if(P.fly||!qcPowderAt(P.x,P.y+.06,P.z)){P.qcSnowExposure=0;return}
 P.qcSnowExposure=(P.qcSnowExposure||0)+dt;
 if(P.qcSnowExposure>=.7){if((P.qcFrozen||0)<2)dirty=true;P.qcFrozen=Math.max(P.qcFrozen||0,2.2)}
}

 const QC_ENCHANT_TABLE=5800,QC_LAPIS_ORE=5801,QC_LAPIS=5802,QC_LAPIS_BLOCK=5803,QC_BOOKSHELF=5804;
 const QC_TABLE_BOOK_REFERENCE=6000;
 const [QT_LAPIS_ORE,QT_LAPIS_BLOCK,QT_TABLE_SIDE,QT_TABLE_TOP,QT_SHELF,QT_TABLE_BOOK]=[420,421,422,423,424,425];
 T[QC_ENCHANT_TABLE]=[QT_TABLE_TOP,QT_TABLE_SIDE,96];
 T[QC_LAPIS_ORE]=Array(3).fill(QT_LAPIS_ORE);
 T[QC_LAPIS_BLOCK]=Array(3).fill(QT_LAPIS_BLOCK);
 T[QC_BOOKSHELF]=[4,QT_SHELF,4];
 ITEM_EMOJI[QC_LAPIS]='◆';
 SHAPED.add(QC_ENCHANT_TABLE);
 for(const [id,labels] of [
  [QC_ENCHANT_TABLE,['Enchanting Table','Стол зачарований','Стіл зачарувань','Mesa de encantamientos']],
  [QC_LAPIS_ORE,['Lapis Lazuli Ore','Лазуритовая руда','Лазуритова руда','Mena de lapislázuli']],
  [QC_LAPIS,['Lapis Lazuli','Лазурит','Лазурит','Lapislázuli']],
  [QC_LAPIS_BLOCK,['Block of Lapis Lazuli','Лазуритовый блок','Лазуритовий блок','Bloque de lapislázuli']],
  [QC_BOOKSHELF,['Bookshelf','Книжная полка','Книжкова полиця','Librería']]
 ])qcNameItem(id,labels);
 {
 const f=(t,x,y,w,h,c)=>{cx.fillStyle=c;cx.fillRect(t*16+x,y,w,h)};
 const bg=(t,s)=>cx.drawImage(atlas,s*16,0,16,16,t*16,0,16,16);
 const ore=['#203065','#29478e','#335bbc','#5794e1','#84c2fa'];
 COL[QT_LAPIS_ORE]='#557cc6';bg(QT_LAPIS_ORE,3);
 for(const [x,y] of [[2,2],[8,4],[11,11],[3,10]]) {
  f(QT_LAPIS_ORE,x,y,4,3,ore[0]);f(QT_LAPIS_ORE,x,y+1,3,2,ore[1]);f(QT_LAPIS_ORE,x+1,y,2,2,ore[3]);f(QT_LAPIS_ORE,x+1,y,1,1,ore[4]);
 }
 COL[QT_LAPIS_BLOCK]='#3057aa';
 f(QT_LAPIS_BLOCK,0,0,16,16,'#243774');f(QT_LAPIS_BLOCK,1,1,14,14,'#3657ad');f(QT_LAPIS_BLOCK,2,2,12,12,'#375fc0');
 f(QT_LAPIS_BLOCK,1,1,14,1,'#698de5');f(QT_LAPIS_BLOCK,1,2,1,13,'#5579d4');f(QT_LAPIS_BLOCK,2,14,13,1,'#293d85');
 for(let y=2;y<14;y++)for(let x=2;x<14;x++)if((x*31+y*17)%11<3)f(QT_LAPIS_BLOCK,x,y,1,1,(x+y)%2?'#416dd0':'#2f56ad');
 COL[QT_TABLE_SIDE]='#4d2948';bg(QT_TABLE_SIDE,96);
 f(QT_TABLE_SIDE,0,0,16,4,'#71223c');f(QT_TABLE_SIDE,0,1,16,1,'#b74763');
 for(const x of [0,12]){f(QT_TABLE_SIDE,x,5,4,5,'#135866');f(QT_TABLE_SIDE,x,5,3,3,'#37bac3');f(QT_TABLE_SIDE,x,5,2,1,'#98ece4')}
 COL[QT_TABLE_TOP]='#9d3350';
 f(QT_TABLE_TOP,0,0,16,16,'#4a233d');f(QT_TABLE_TOP,1,1,14,14,'#9d3350');f(QT_TABLE_TOP,2,2,12,12,'#b54a61');
 for(let k=0;k<4;k++){const x=k%2?13:0,y=k>1?13:0;f(QT_TABLE_TOP,x,y,3,3,'#2d9ca8');f(QT_TABLE_TOP,x+1,y+1,1,1,'#9ee5d9')}
 COL[QT_SHELF]='#996c45';bg(QT_SHELF,4);
 for(const y of [2,9]){
  f(QT_SHELF,1,y,14,5,'#342335');
  const colors=['#b24357','#738bb8','#438874','#bb8646','#80568f','#638451'];
  for(let i=0;i<6;i++){const x=2+i*2,h=i%2?4:5;f(QT_SHELF,x,y+5-h,2,h,colors[(i+y)%colors.length]);f(QT_SHELF,x,y+5-h,1,1,'#e2bd92')}
  f(QT_SHELF,0,y+5,16,1,'#725038');
 }
 COL[QT_TABLE_BOOK]='#d9c59e';f(QT_TABLE_BOOK,0,0,16,16,'#552333');
 f(QT_TABLE_BOOK,1,1,14,14,'#e2cea4');f(QT_TABLE_BOOK,8,1,1,14,'#92745f');
 for(const x of [2,10])for(const y of [4,7,10,12])f(QT_TABLE_BOOK,x,y,4,y===7?2:1,'#b58d6c');
 tex.needsUpdate=true;
 }
 const qcForgeParts=new Map([
  [QC_ENCHANT_TABLE,[[0,0,0,16,12,16,null]]],
  [453,[[2,0,2,14,2,14,QF_ANVIL_SIDE],[3,2,3,13,4,13,QF_ANVIL_SIDE],[5,4,5,11,9,11,QF_ANVIL_SIDE],
   [3,9,3,13,11,13,QF_ANVIL_SIDE],[1,11,4,15,15,12,null],[0,12,6,2,14,10,QF_ANVIL_TOP]]],
  [QC_BREWER,[[2,0,2,14,2,14,QF_BREWER_BASE],[7,2,7,9,14,9,QF_BREWER_ROD],[6,12,6,10,14,10,QF_BREWER_ROD],
   [3,2,6,7,4,8,QF_BREWER_BASE],[9,2,8,13,4,10,QF_BREWER_BASE],[7,2,9,9,4,13,QF_BREWER_BASE],
   [3,4,5,6,5,8,QF_BREWER_ROD],[10,4,8,13,5,11,QF_BREWER_ROD],[7,4,10,10,5,13,QF_BREWER_ROD]]],
  [QC_REDSTONE_TORCH,[[7,0,7,9,8,9,QF_SHAFT],[6.5,8,6.5,9.5,10.5,9.5,QF_TIP]]]
 ]);
 {
  const fill=(tile,x,y,w,h,c)=>{cx.fillStyle=c;cx.fillRect(tile*16+x,y,w,h)};
  const paints=[
   [QF_BLOCK,['#4a111e','#6e1424','#9d2335','#c73745','#ea5351']],
   [QF_SHAFT,['#462721','#593428','#704536','#835439','#976041']],
   [QF_TIP,['#8f1225','#bf1c31','#e33141','#fa5862','#ffa299']],
   [QF_ANVIL_SIDE,['#232832','#323946','#3b4351','#424d5b','#586370']],
   [QF_ANVIL_TOP,['#3f4755','#505969','#5c6574','#687383','#89939d']],
   [QF_BREWER_BASE,['#26252f','#3b343c','#53474f','#635766','#8c7772']],
   [QF_BREWER_ROD,['#71452d','#8e5732','#ab713c','#d08e4a','#f1bb69']]
  ];
  for(const [tile,palette] of paints){
   COL[tile]=palette[2];
   for(let x=0;x<16;x++)for(let y=0;y<16;y++){
    const n=(x*13+y*7+x*y*3)%19,edge=x===0||y===15?0:y===0||x===15?4:null;
    let tone=edge??(n<4?1:n>15?3:2);
    if(tile===QF_BLOCK&&((x+y*2)%9<2))tone=Math.min(4,tone+1);
    if(tile===QF_BREWER_BASE&&(y===3||y===12)&&[3,4,11,12].includes(x)){fill(tile,x,y,1,1,'#db9d5d');continue}
    if(tile===QF_BREWER_ROD&&(x===2||x===8||x===13))tone=Math.min(4,tone+1);
    if(tile===QF_TIP&&((x+y)%6<2))tone=Math.max(3,tone);
    fill(tile,x,y,1,1,palette[tone]);
   }
  }
  COL[QF_ORE]='#924149';
  cx.drawImage(atlas,3*16,0,16,16,QF_ORE*16,0,16,16);
  for(const [x,y] of [[2,3],[8,2],[12,6],[4,10],[10,12],[2,13]]){
   fill(QF_ORE,x,y,3,2,'#751e32');fill(QF_ORE,x+1,y,2,1,'#c23045');fill(QF_ORE,x+1,y+1,1,1,'#ef6666');
  }
 }
 tex.needsUpdate=true;
 T[QC_LILY_PAD]=Array(3).fill(QC_LILY_TILE);SHAPED.add(QC_LILY_PAD);
 qcNameItem(QC_LILY_PAD,['Lily Pad','Кувшинка','Латаття','Nenúfar']);
 COL[QC_LILY_TILE]='#397637';
 {
  const edge=QC_LILY_TILE*16;
  const colors=['#214429','#316438','#438641','#599d4c','#77b45e','#adc378'];
  for(let x=0;x<16;x++)for(let z=0;z<16;z++){
   const a=x-7.5,b=z-7.5,d=Math.hypot(a,b*1.1);
   if(d>7.4||a>=1&&b>=0&&b<=a*.58)continue;
   const vein=x===6&&z>=3&&z<=11||z===7&&x>=3&&x<=11||x+z===14&&x>=4&&x<=10;
   const n=(x*11+z*17+x*z)%23;
   cx.fillStyle=colors[d>6.25||a>=1&&b>=0&&b<a*.58+1.18?0:vein?4:n<4?3:n<7?1:2];
   cx.fillRect(edge+x,z,1,1);
  }
 }
 tex.needsUpdate=true;
 const qcSpikeBoxes=(id,x,y,z)=>{
  const [base,ceiling]=QC_SPIKES.get(id);
  const direction=ceiling?-1:1;
  const prev=get(x,y-direction,z),next=get(x,y+direction,z);
  const prevChain=qcSameSpikeFamily(id,prev,ceiling),nextChain=qcSameSpikeFamily(id,next,ceiling);
  const joined=qcSameSpikeFamily(id,next,!ceiling);
  const profile=prevChain?5:base===216?4:3;
  const boxes=nextChain?[[profile,0,profile,16-profile,5,16-profile],[5,5,5,11,11,11],[5,11,5,11,16,11]]:
    [[profile,0,profile,16-profile,4,16-profile],[5,4,5,11,base===216?11:9,11],[7,base===216?11:9,7,9,joined?16:base===216?15:14,9]];
  return ceiling?boxes.map(([a,b,c,d,e,f])=>[a,16-e,c,d,16-b,f]):boxes;
 };
// Order controls saved IDs. Append new families after the polished variants.
const qcStoneMaterials=[...QC_STONE_BASES,6,245,247,248,460,461,462];
function qcStoneNames(id){
 return ['en','ru','uk','es'].map(lang=>I18N[lang].items[id]);
}
for(const [i,base] of QC_STONE_BASES.entries()){
 const id=610+i,tile=271+i,src=T[base][1];
 const [en,ru,uk,es]=qcStoneNames(base);
 const feminine=['Andesita','Diorita','Calcita','Piedra','Obsidiana','Roca'].some(word=>es.startsWith(word));
 const lowerFirst=name=>name[0].toLowerCase()+name.slice(1);
 qcNameItem(id,['Polished '+en,(base===215?'Полированная ':'Полированный ')+lowerFirst(ru),
  (base===215?'Полірована ':'Полірований ')+lowerFirst(uk),es+(feminine?' pulida':' pulido')]);
 T[id]=[tile,tile,tile];COL[tile]=COL[src];QC_PICK_BLOCKS.add(id);
 cx.drawImage(atlas,src*16,0,16,16,tile*16,0,16,16);
 cx.fillStyle=COL[src];cx.globalAlpha=.42;cx.fillRect(tile*16,0,16,16);cx.globalAlpha=1;
 for(const [edge,color] of [[0,'rgba(255,255,255,.32)'],[15,'rgba(0,0,0,.32)']]){
  cx.fillStyle=color;cx.fillRect(tile*16,edge,16,1);cx.fillRect(tile*16+edge,0,1,16);
 }
 qcStoneMaterials.push(id);qcStoneRecipes.push({out:id,n:4,req:[[base,4]]});
}
// Append rather than inserting so every existing construction block retains its saved ID.
const QC_POLISHED_ICE=630,QC_POLISHED_SNOW=631;
const qcSlipperyIce=id=>{
 const block=(SLAB_VARIANTS.get(id)||qcStairs.get(id)||qcWalls.get(id))?.block??id;
 return block===56||block===214||block===QC_POLISHED_ICE;
};
for(const [i,[id,base,names,palette]] of [
 [QC_POLISHED_ICE,214,['Polished Packed Ice','Полированный плотный лёд','Полірований щільний лід','Hielo compacto pulido'],['#6aaccd','#a9deed','#d2f3f8','#77b8d5']],
 [QC_POLISHED_SNOW,55,['Polished Snow','Полированный снег','Полірований сніг','Nieve pulida'],['#a8becf','#dce9f0','#f4fbff','#c2d5e2']]
].entries()){
 const tile=QC_FROST_TILE+i;T[id]=Array(3).fill(tile);COL[tile]=palette[1];
 qcNameItem(id,names);(base===214?QC_PICK_BLOCKS:QC_SHOVEL_BLOCKS).add(id);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const edge=x===0||y===0?2:x===15||y===15?0:1;
  const grain=(x*17+y*11+x*y)%27;
  cx.fillStyle=palette[edge===1&&grain<4?3:edge===1&&grain===13?2:edge];cx.fillRect(tile*16+x,y,1,1);
 }
 qcStoneRecipes.push({out:id,n:4,req:[[base,4]]});
}
qcStoneMaterials.push(214,55,QC_POLISHED_ICE,QC_POLISHED_SNOW);
for(const [i,block] of qcStoneMaterials.entries()){
 const [en,ru,uk,es]=qcStoneNames(block),lower=700+10*i,stairs=lower+2,wall=1500+i;
 if((block>=600&&block<630)||block===QC_POLISHED_ICE||block===QC_POLISHED_SNOW)qcStoneCatalog.push(block);
 if(block!==3){
  const names=[en+' Slab','Плита — '+ru.toLowerCase(),'Плита — '+uk.toLowerCase(),'Losa de '+es.toLowerCase()];
  SLABS.push([lower,lower+1,block,...names]);qcStoneCatalog.push(lower);
  for(const id of [lower,lower+1]){
   SLAB_VARIANTS.set(id,{lower,upper:lower+1,block,top:id!==lower});
   SHAPED.add(id);T[id]=T[block];qcNameItem(id,names);
  }
 }
 qcStoneCatalog.push(stairs,wall);qcStoneRecipes.push({out:stairs,n:4,req:[[block,6]]},{out:wall,n:6,req:[[block,6]]});
  T[wall]=T[block];SHAPED.add(wall);qcWalls.set(wall,{block});
  qcNameItem(wall,[en+' Wall','Ограда - '+ru.toLowerCase(),'Огорожа - '+uk.toLowerCase(),'Muro de '+es.toLowerCase()]);
 for(let variant=0;variant<8;variant++){
  const id=stairs+variant;
  qcStairs.set(id,{block,stairs,dir:variant%4,top:variant>=4});
  SHAPED.add(id);T[id]=T[block];
  qcNameItem(id,[en+' Stairs','Ступеньки — '+ru.toLowerCase(),'Сходи — '+uk.toLowerCase(),'Escaleras de '+es.toLowerCase()]);
 }
}
const qcStairDirs=[[0,-1],[-1,0],[0,1],[1,0]];
 function qcStairBoxes({dir,top},x,y,z){
  const [dx,dz]=qcStairDirs[dir],along=(a,b,d)=>{const [u,v]=qcStairDirs[d];return a*u+b*v>0};
  const next=qcStairs.get(get(x+dx,y,z+dz)),back=qcStairs.get(get(x-dx,y,z-dz));
  const turn=n=>n?.top===top&&(n.dir%2)!==(dir%2);
  const blocked=(n,sign)=>{
   const [u,v]=qcStairDirs[n.dir],side=qcStairs.get(get(x+sign*u,y,z+sign*v));
   return side?.dir===dir&&side.top===top;
  };
  const outer=turn(next)&&!blocked(next,-1)?next:null,inner=!outer&&turn(back)&&!blocked(back,1)?back:null;
  const out=[[0,top?8:0,0,16,top?16:8,16]],lo=top?0:8,hi=lo+8;
  const raised=[];
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
   const a=i*2-1,b=j*2-1,front=along(a,b,dir);
   if(outer?(front&&along(a,b,outer.dir)):front||(inner&&along(a,b,inner.dir)))raised.push([i,j]);
  }
  const line=raised.length===2&&(raised[0][0]===raised[1][0]||raised[0][1]===raised[1][1]);
  if(line){const [[a,b],[c,d]]=raised;out.push([8*a,lo,8*b,8*c+8,hi,8*d+8])}
  else for(const [a,b] of raised)out.push([8*a,lo,8*b,8*a+8,hi,8*b+8]);
  return out;
 }
 function qcWallLink(x,y,z,dx,dz){
  const id=get(x+dx,y,z+dz);
  if(FENCE.has(id)||qcWalls.has(id)||GATE.has(id)||OPEN_GATE.has(id))return true;
  if(soft(id))return false;
  const stair=qcStairs.get(id);
  if(stair){const [a,b]=qcStairDirs[stair.dir];return a===-dx&&b===-dz}
  return !SHAPED.has(id);
 }
 function qcConnectedWall(x,y,z){
  const links=qcStairDirs.map(([dx,dz])=>qcWallLink(x,y,z,dx,dz));
  const straight=links.filter(Boolean).length===2&&(links[0]&&links[2]||links[1]&&links[3]);
  const above=get(x,y+1,z),stacked=qcWalls.has(above);
  const solidAbove=!soft(above)&&!SHAPED.has(above);
  const o=[[5,0,5,11,straight&&!stacked&&!solidAbove?13:16,11]];
  // Close each seam only where a wall arm or solid block actually sits above it.
  const armHeight=i=>solidAbove||stacked&&qcWallLink(x,y+1,z,...qcStairDirs[i])?16:13;
  if(links[0])o.push([5,0,0,11,armHeight(0),5]);if(links[1])o.push([0,0,5,5,armHeight(1),11]);
  if(links[2])o.push([5,0,11,11,armHeight(2),16]);if(links[3])o.push([11,0,5,16,armHeight(3),11]);
  return o;
 }
tex.needsUpdate=true;
const QC_WHEAT_SEEDS=1670,QC_WHEAT_START=1671,QC_WHEAT_RIPE=1674,QC_WHEAT=1675,QC_FARM_RECOVERY=1676;
const QC_WHEAT_HEIGHT=[4,8,12,15];
const qcCrop=id=>qcCropByStage.has(id);
const qcFarmSoil=id=>id===52||id===QC_FARM_RECOVERY;
const qcWheatNames=['Wheat','Пшеница','Пшениця','Trigo'];
qcNameItem(QC_WHEAT,qcWheatNames);
qcNameItem(QC_WHEAT_SEEDS,['Wheat Seeds','Семена пшеницы','Насіння пшениці','Semillas de trigo']);
qcNameItem(52,['Farmland','Грядка','Грядка','Tierra de cultivo']);
qcNameItem(QC_FARM_RECOVERY,['Dirt','Земля','Земля','Tierra']);
T[QC_FARM_RECOVERY]=T[2];QC_SHOVEL_BLOCKS.add(QC_FARM_RECOVERY);SHAPED.add(52);
for(const id of [QC_WHEAT_SEEDS,QC_WHEAT])ITEM_EMOJI[id]='🌾';
for(let i=0;i<2;i++){
 const tile=QC_FARM_TILE+i;
 COL[tile]=i?'#553320':'#8a5837';
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const shade=(x*9+y*5+x*y)%11;
  cx.fillStyle=i?(x%4===0?'#342118':shade<4?'#63422a':'#543420'):(x%4===0?'#56341f':shade<4?'#9b6743':'#805132');
  cx.fillRect(tile*16+x,y,1,1);
 }
}
T[52]=[QC_FARM_TILE,T[2][1],T[2][2]];
for(let stage=0;stage<4;stage++){
 const id=QC_WHEAT_START+stage,tile=QC_FARM_TILE+2+stage;
 T[id]=[tile,tile,tile];COL[tile]=stage===3?'#d3a646':'#548b3c';
 PLANT.add(id);SHAPED.add(id);qcNameItem(id,qcWheatNames);
 for(let i=0;i<4;i++){
  const x=tile*16+2+i*4,height=QC_WHEAT_HEIGHT[stage]-(i%2);
  cx.fillStyle=stage===3?'#b28235':'#488337';cx.fillRect(x,16-height,1,height);
  cx.fillStyle=stage===3?'#e3c265':'#78ab49';
  for(let row=1;row<height-1;row+=3){cx.fillRect(x-1,16-row,1,1);cx.fillRect(x+1,15-row,1,1)}
  if(stage===3)cx.fillRect(x-1,16-height,3,4);
 }
}
tex.needsUpdate=true;

/* Qubecraft 1.4 farming and garden produce. The block IDs encode stage and facing for saves. */
const QC_BEET_SEEDS=5501,QC_BEET=5503,QC_CARROT=5504,QC_POTATO=5505,QC_CABBAGE=5506,
 QC_BAKED_POTATO=5507,QC_MELON_SEEDS=5508,QC_PUMPKIN_SEEDS=5509,QC_MELON_SLICE=5510,
 QC_MELON=5511,QC_PUMPKIN=5512,QC_CARVED_PUMPKIN=5514,QC_JACK_O_LANTERN=5518;
const QC_GLISTERING_MELON=8290;
ITEM_EMOJI[QC_GLISTERING_MELON]='◆';
qcNameItem(QC_GLISTERING_MELON,['Glistering Melon Slice','Светящийся ломтик арбуза','Блискуча скибка кавуна','Rodaja de sandía reluciente']);
const QC_FARM14_EDIBLES=[
 [QC_BEET,'Beetroot','Свёкла','Буряк','Remolacha',2,'#b52c57'],
 [QC_CARROT,'Carrot','Морковь','Морква','Zanahoria',3,'#ed8128'],
 [QC_POTATO,'Potato','Картофель','Картопля','Patata',1,'#c29252'],
 [QC_CABBAGE,'Cabbage','Капуста','Капуста','Repollo',3,'#62a050'],
 [QC_BAKED_POTATO,'Baked Potato','Печёный картофель','Печена картопля','Patata asada',6,'#a77b48'],
 [QC_MELON_SLICE,'Melon Slice','Ломтик арбуза','Скибка кавуна','Rodaja de sandía',2,'#e65c56']
];
const QC_FARM14_SEEDS=[
 [QC_BEET_SEEDS,'Beetroot Seeds','Семена свёклы','Насіння буряка','Semillas de remolacha','#9e3c56'],
 [QC_MELON_SEEDS,'Melon Seeds','Семена арбуза','Насіння кавуна','Semillas de sandía','#5c533c'],
 [QC_PUMPKIN_SEEDS,'Pumpkin Seeds','Семена тыквы','Насіння гарбуза','Semillas de calabaza','#f0d89d']
];
const QC_FARM14_FAMILIES=[
 [QC_BEET_SEEDS,QC_BEET,5530,0],[QC_CARROT,QC_CARROT,5534,0],[QC_POTATO,QC_POTATO,5538,0],[QC_CABBAGE,QC_CABBAGE,5542,0],
 [QC_MELON_SEEDS,0,5546,QC_MELON],[QC_PUMPKIN_SEEDS,0,5550,QC_PUMPKIN]
];
const qcCropByPlant=new Map(QC_FARM14_FAMILIES.map(info=>[info[0],info]));
qcCropByPlant.set(QC_WHEAT_SEEDS,[QC_WHEAT_SEEDS,QC_WHEAT,QC_WHEAT_START,0]);
const qcCropByStage=new Map(),qcCropInfo=id=>qcCropByStage.get(id);
for(const family of qcCropByPlant.values())for(let stage=0;stage<4;stage++)qcCropByStage.set(family[2]+stage,{family,stage});
function qcFarmPixel(tile,x,y,color,w=1,h=1){
 cx.fillStyle=color;cx.fillRect(tile*16+x,y,w,h);
}
function qcFarmPaint(tile,colors,painter){
 cx.clearRect(tile*16,0,16,16);COL[tile]=colors[1]||colors[0];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const n=(x*83+y*29+x*y*11)%17;
  qcFarmPixel(tile,x,y,colors[painter?painter(x,y,n):n%colors.length]);
 }
}
for(const [id,en,ru,uk,es,value,col] of QC_FARM14_EDIBLES){
 qcNameItem(id,[en,ru,uk,es]);FOOD_VAL[id]=value;ITEM_EMOJI[id]='●';
}
for(const [id,en,ru,uk,es,col] of QC_FARM14_SEEDS){qcNameItem(id,[en,ru,uk,es]);ITEM_EMOJI[id]='◦'}
for(const [i,[seed,food,start]] of QC_FARM14_FAMILIES.entries())for(let stage=0;stage<4;stage++){
 const id=start+stage,t=QC_FARM14_TILE+i*4+stage;
 const height=QC_WHEAT_HEIGHT[stage],fruit=QC_FARM14_EDIBLES.find(a=>a[0]===food),names=fruit?.slice(1,5)||QC_FARM14_SEEDS.find(a=>a[0]===seed).slice(1,5);
 qcNameItem(id,names);T[id]=[t,t,t];PLANT.add(id);SHAPED.add(id);COL[t]='#6f9a35';
 for(const [j,x] of [3,8,12].entries()){
  const h=Math.max(2,height-((i===4||i===5)?2:4)-(j%2));
  qcFarmPixel(t,x,16-h,'#487828',1,h);
  for(let k=1;k<h;k+=3){qcFarmPixel(t,x-2,15-k,'#689f38',2,1);qcFarmPixel(t,x+1,14-k,'#83ae44',2,1)}
  if(stage>=2){
   if(i===3){qcFarmPixel(t,x-2,16-h,'#528342',4,3);qcFarmPixel(t,x-1,15-h,'#93ba55',2,2)}
   else if(i<4)qcFarmPixel(t,x-1,14,i===2?'#bea164':fruit[6],3,2);
   else if(j===1)qcFarmPixel(t,x-1,15-h,'#b4a248',3,2);
  }
 }
}
const QC_FARM14_BLOCKS=[
 [QC_MELON,['Melon','Арбуз','Кавун','Sandía'],['#2f5929','#4a8435','#6b9d3c','#81aa43']],
 [QC_PUMPKIN,['Pumpkin','Тыква','Гарбуз','Calabaza'],['#b95514','#dc751d','#ee8627','#f39f37']],
 [5522,['Beetroot Block','Блок свёклы','Блок буряка','Bloque de remolacha'],['#561942','#99294f','#b94467','#d56881']],
 [5523,['Carrot Block','Блок моркови','Блок моркви','Bloque de zanahoria'],['#a84e1a','#d6742b','#ed852d','#ffb649']],
 [5524,['Potato Block','Блок картофеля','Блок картоплі','Bloque de patata'],['#805938','#a67c49','#c09356','#daa867']],
 [5525,['Cabbage Block','Блок капусты','Блок капусти','Bloque de repollo'],['#3a672f','#629e4c','#7cb65d','#a0bf69']]
];
const qcFruitFacings=new Map(),qcFarmBuilds=[],qcFarmBuildRecipes=[];
for(const [i,[id,names,colors]] of QC_FARM14_BLOCKS.entries()){
 const t=QC_FARM14_TILE+24+i;
 qcNameItem(id,names);T[id]=[t,t,t];QC_AXE_BLOCKS.add(id);
 qcFarmPaint(t,colors,(x,y,n)=>i<2?(x%5===0?0:x%5===1?2:n<4?3:1):
  x%8===0||y%8===0?0:n<4?3:n<8?2:1);
 if(id===5524){
  // Irregular gold-brown tubers over dark seams, with shallow eyes and rims.
  const earth=['#483025','#56392a','#644331','#755039'];
  const skins=['#795034','#9b6843','#b68051','#cc975f','#dca86b','#e3b67a'];
  const potatoes=[[3.2,3.3,4.4,3.5,-.42],[10.8,3.6,4.9,3.2,.32],[5,11.3,4.7,3.9,-.30],[12.1,12,4.3,3.7,.42]];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const grain=(x*17+y*11+x*y*3)%19;
   let color=earth[grain%4],best=1.09;
   for(const [px,py,rx,ry,a] of potatoes){
    const dx=x+.5-px,dy=y+.5-py,u=(dx*Math.cos(a)-dy*Math.sin(a))/rx,v=(dx*Math.sin(a)+dy*Math.cos(a))/ry;
    const d=u*u+v*v+.10*Math.sin(6*u+4*v);
    if(d>=best)continue;best=d;
    color=skins[d>.88?0:d>.65?1:grain===3?1:grain===6?5:u+v<-.43?4:u+v>.55?2:3];
   }
   qcFarmPixel(t,x,y,color);
  }
  for(const [x,y] of [[2,3],[5,4],[10,2],[12,5],[3,10],[6,12],[10,11],[13,13]]){
   qcFarmPixel(t,x,y,'#704229');qcFarmPixel(t,x,y+1,'#dcad73');
  }
  COL[t]='#b68051';
 }
 if(id===5525){
  // One broad rosette per block: cupped outer leaves and pale inner ribs.
  const rows=[
   '0000111221110000',
   '0011222333221100',
   '0112345555432110',
   '1123456766543211',
   '1234567867654321',
   '1235678988765321',
   '1246845764586421',
   '2346765395676432',
   '2348656975686432',
   '1236768976764321',
   '1235867976845321',
   '1134576867543211',
   '0113465756432110',
   '0011234543211100',
   '0011123332110000',
   '0000111211000000'
  ];
  const leaf=['#244137','#30523c','#376547','#46784e','#568955','#6c9d60','#86af6c','#9dc576','#b3cf88','#c8dc9d'];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++)qcFarmPixel(t,x,y,leaf[+rows[y][x]]);
  for(const [x,y,c] of [[2,5,5],[3,6,6],[4,7,7],[5,8,8],[6,8,7],[7,7,7],[8,6,8],[9,5,8],[10,5,7],[12,3,5],[12,6,6],[11,7,7],[10,8,8],[9,9,7],[8,10,8],[7,11,7],[7,12,6],[4,11,5],[3,12,4],[11,11,5],[12,12,4]]){
   qcFarmPixel(t,x,y,leaf[c]);
  }
  COL[t]='#6c9d60';
 }
 if(i>=2)continue;
 const top=QC_FARM14_TILE+30+i;
 qcFarmPaint(top,colors,(x,y,n)=>{const d=Math.hypot(x-7.5,y-7.5),k=Math.atan2(x-7.5,y-7.5);return d<2?0:Math.sin(k*6)>.45?2:n<3?3:1});
 qcFarmPixel(top,7,7,i===0?'#647244':'#7c5936',2,2);
 if(id===QC_MELON){
  const peel=['#234d31','#366839','#4b8748','#6ea552','#92b960'];
  const cut=['#244c31','#57944e','#d3e7a1','#f3b29f','#df5368','#ef6d7c','#fb8591','#b53458'];
  qcFarmPaint(t,peel,(x,y,n)=>{
   const bend=y<6?1:y>11?-1:0, stripe=(x+bend+16)%8;
   return stripe===0||stripe===5?0:stripe===1||stripe===6?1:stripe===3&&n<4?4:n<7?3:2;
  });
  qcFarmPaint(top,cut,(x,y,n)=>{
   const edge=Math.min(x,y,15-x,15-y),corner=Math.abs(x-7.5)+Math.abs(y-7.5);
   if(edge===0||corner>13)return 0;
   if(edge===1||corner>11)return 1;
   if(edge===2)return 2;
   if(edge===3&&n<11)return 3;
   return n<2?7:n<6?4:n<13?5:6;
  });
  for(const [x,y,slant] of [[6,5,1],[10,6,-1],[5,9,-1],[9,10,1],[11,8,-1],[7,12,1]]){
   qcFarmPixel(top,x,y,'#4d263a');
   qcFarmPixel(top,x+slant,y+1,'#723147');
   qcFarmPixel(top,x-slant,y,'#ff9a99');
  }
 }
 T[id]=id===QC_MELON?[top,t,t]:[top,t,top];
 const lower=5560+i*16,stairs=lower+2,wall=lower+10;
 SLABS.push([lower,lower+1,id,...names]);
 for(const v of [lower,lower+1]){
  SLAB_VARIANTS.set(v,{lower,upper:lower+1,block:id,top:v!==lower});T[v]=T[id];SHAPED.add(v);QC_AXE_BLOCKS.add(v);
  qcNameItem(v,[names[0]+' Slab','Плита — '+names[1].toLowerCase(),'Плита — '+names[2].toLowerCase(),'Losa de '+names[3].toLowerCase()]);
 }
 for(let v=0;v<8;v++){
  const form=stairs+v;
  qcStairs.set(form,{block:id,stairs,dir:v%4,top:v>=4});T[form]=T[id];SHAPED.add(form);QC_AXE_BLOCKS.add(form);
  qcNameItem(form,[names[0]+' Stairs','Ступеньки — '+names[1].toLowerCase(),'Сходи — '+names[2].toLowerCase(),'Escaleras de '+names[3].toLowerCase()]);
 }
 qcWalls.set(wall,{block:id});T[wall]=T[id];SHAPED.add(wall);QC_AXE_BLOCKS.add(wall);
 qcNameItem(wall,[names[0]+' Wall','Ограда — '+names[1].toLowerCase(),'Огорожа — '+names[2].toLowerCase(),'Muro de '+names[3].toLowerCase()]);
 qcFarmBuilds.push(id,lower,stairs,wall);
 qcFarmBuildRecipes.push({out:stairs,n:4,req:[[id,6]]},{out:wall,n:6,req:[[id,6]]});
}
for(const [i,[base,names]] of [
 [QC_CARVED_PUMPKIN,['Carved Pumpkin','Вырезанная тыква','Вирізаний гарбуз','Calabaza tallada']],
 [QC_JACK_O_LANTERN,["Jack o’Lantern",'Светильник Джека','Ліхтар Джека','Calabaza luminosa']]
].entries()){
 const face=QC_FARM14_TILE+32+i,t=T[QC_PUMPKIN][1];
 qcAtlasClaim(face,i?"jack-o-lantern/front":"carved-pumpkin/front");
 cx.drawImage(atlas,t*16,0,16,16,face*16,0,16,16);COL[face]=COL[t];
 const eyes=i?'#ffdc55':'#401c15',shade=i?'#fff497':'#57271b';
 for(const dx of [4,11]){qcFarmPixel(face,dx,4,eyes);qcFarmPixel(face,dx-1,5,eyes,3,2);qcFarmPixel(face,dx,5,shade)}
 qcFarmPixel(face,7,8,eyes,2,1);qcFarmPixel(face,3,10,eyes,10,2);qcFarmPixel(face,5,12,eyes,6,1);
 qcFarmPixel(face,5,10,'#dc751d');qcFarmPixel(face,9,11,'#dc751d',2,1);
 for(let dir=0;dir<4;dir++){
  const id=base+dir;qcFruitFacings.set(id,{base,dir,face});qcNameItem(id,names);T[id]=T[QC_PUMPKIN];QC_AXE_BLOCKS.add(id);
 }
}
QC_GEAR_ARMOR.set(QC_CARVED_PUMPKIN,{slot:0,points:0,max:0});
tex.needsUpdate=true;
function qcFarmItemIcon(c,id){
 const item=QC_FARM14_EDIBLES.find(a=>a[0]===id),seed=QC_FARM14_SEEDS.find(a=>a[0]===id),form=qcFruitFacings.get(id);
 if(form){c.imageSmoothingEnabled=false;c.drawImage(atlas,form.face*16,0,16,16,0,0,32,32);return true}
 if(id===QC_MELON_SLICE||id===QC_GLISTERING_MELON){
  const px=[
   '................','................','................','................',
   '.hcchhhhhhhcch..','.cpppppapppppc..','..ppkpapkpppc...',
   '..capppppkpcc...','...cappappcc....','....pcccpcg.....',
   '.....ggggr......','......rrr.......','................','................','................','................'
  ],gold=id===QC_GLISTERING_MELON,colors=gold?{h:'#fff7b1',c:'#ffc55e',p:'#dd803d',a:'#ffe684',k:'#9a4b34',g:'#ffe998',r:'#ba782f'}:{h:'#f9afb1',c:'#ed6d7e',p:'#df5267',a:'#f7818d',k:'#4d263a',g:'#c1d894',r:'#467e46'};
  px.forEach((row,y)=>[...row].forEach((v,x)=>{if(colors[v]){c.fillStyle=colors[v];c.fillRect(x*2,y*2,2,2)}}));
  if(gold){c.fillStyle='#fff1a1';for(const [x,y] of [[24,1],[26,3],[24,5],[22,3],[5,23],[3,25],[5,27],[7,25]])c.fillRect(x,y,2,2)}
  return true;
 }
 if(!item&&!seed)return false;
 const pts=id===QC_CARROT?['.....22.','....22..','...11...','..111...','..113...','.113....','.13.....','.3......']:
 id===QC_BEET?['...22...','..222...','...2....','..111...','.11113..','..113...','...3....','...3....']:
 id===QC_CABBAGE?['........','..222...','.22122..','.211132.','.221332.','..3332..','...22...','........']:
 seed?['........','.21.....','....21..','..21....','.....21.','...21...','........','........']:
 ['........','...111..','..11213.','.111333.','.12113..','..133...','........','........'];
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  const ch=pts[y][x];if(ch==='.')continue;
  c.fillStyle=ch==='1'?(item?.[6]??seed[5]):ch==='2'?(id===QC_POTATO||id===QC_BAKED_POTATO?'#e1b980':id===QC_MELON_SLICE?'#f99682':seed?'#d1bd83':'#79a450'):(id===QC_MELON_SLICE?'#4d8135':id===QC_CABBAGE?'#4c893d':id===QC_BEET?'#7c2349':id===QC_CARROT?'#ba4f21':'#765237');
  c.fillRect(x*4,y*4,4,4);
 }
 return true;
}

function qcFarmSurfaceSoil(id){return [1,2,52,106,229,235].includes(id)}
const QC_FARM14_WILD_START=5580;
function qcFarmWild(id){return id>=QC_FARM14_WILD_START&&id<QC_FARM14_WILD_START+4}
for(const [i] of QC_FARM14_FAMILIES.slice(0,4).entries()){
 const id=QC_FARM14_WILD_START+i,stage=QC_FARM14_FAMILIES[i][2]+3;
 T[id]=T[stage];PLANT.add(id);SHAPED.add(id);qcCropByStage.set(id,qcCropByStage.get(stage));
 qcNameItem(id,QC_FARM14_EDIBLES.find(item=>item[0]===QC_FARM14_FAMILIES[i][1]).slice(1,5));
}
function qcFarmGrowthSite(x,y,z,id){
 const floor=get(x,y-1,z);return floor===52||qcFarmWild(id)&&qcFarmSurfaceSoil(floor);
}
function qcFarmFruitSpot(x,y,z,fruit){
 if(horizontal.some(([dx,dz])=>get(x+dx,y,z+dz)===fruit||fruit===QC_PUMPKIN&&qcFruitFacings.get(get(x+dx,y,z+dz))?.base===QC_CARVED_PUMPKIN))return null;
 const i=Math.floor(Math.random()*horizontal.length);
 for(let j=0;j<horizontal.length;j++){
  const [dx,dz]=horizontal[(i+j)%horizontal.length],a=x+dx,b=z+dz,target=get(a,y,b);
  if(inside(a,y,b)&&(!target||target===43||isSnowLayer(target))&&qcFarmSurfaceSoil(get(a,y-1,b)))return [a,y,b];
 }
 return null;
}
function qcSetWildFarmFruit(x,y,z,fruit){
 const k=idx(x,y,z);data[k]=fruit;
 let fruits=qcNativeFarmFruits.get(data);
 if(!fruits)qcNativeFarmFruits.set(data,fruits=new Map());
 const record={fruit,support:idx(x,y-1,z),snow:null};fruits.set(k,record);
 if(fruit!==QC_PUMPKIN||!inside(x,y+1,z))return;
 const capKey=idx(x,y+1,z),biome=getBiome(x,z);
 // Preserve explicit removals and placements at either voxel on saved maps.
 if(get(x,y+1,z)||Object.hasOwn(edits,k)||Object.hasOwn(edits,capKey))return;
 const snow=biome==='Winter'||biome==='Mountains'&&y-1>=37+qcOverworldReliefShift()+Math.sin((x+z)/6)*5;
 if(snow){data[capKey]=83;record.snow=capKey;}
}
function qcFarmFruits(heights){
 for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
  const y=heights[x+z*N]+1,bm=getBiome(x,z),ground=get(x,y-1,z),target=get(x,y,z);
  if(!inside(x,y,z)||!qcFarmSurfaceSoil(ground)||target&&target!==43&&!isSnowLayer(target))continue;
  const n=qcCaveRandom(x,7639,z),fruit=bm==='Jungle'?QC_MELON:bm==='Plains'||bm==='Winter'?QC_PUMPKIN:0;
  if(fruit&&n<.012){
   qcSetWildFarmFruit(x,y,z,fruit);
   for(const [dx,dz] of horizontal){
    const a=x+dx,b=z+dz,k=heights[a+b*N]+1,old=get(a,k,b);
    if(qcCaveRandom(a,7640,b)<.36&&qcFarmSurfaceSoil(get(a,k-1,b))&&(!old||old===43||isSnowLayer(old)))qcSetWildFarmFruit(a,k,b,fruit);
   }
  }else if((bm==='Plains'||bm==='Taiga'||bm==='Jungle'||bm==='Swamp')&&n>.992&&!isSnowLayer(target)){
   data[idx(x,y,z)]=QC_FARM14_WILD_START+(Math.floor(qcCaveRandom(x,7641,z)*4)%4);
  }
 }
}
function qcFarmShear(id){
 if(id!==37)return false;
 const h=ray();if(!h)return false;
 const target=get(...h.c);
 if(target!==QC_PUMPKIN&&target!==QC_MELON)return false;
 const [x,y,z]=h.c;
 if(target===QC_PUMPKIN){
  const along=h.prev?[h.prev[0]-x,h.prev[2]-z]:[0,0],dir=qcStairDirs.findIndex(([dx,dz])=>along[0]===dx&&along[1]===dz);
  setBlock(x,y,z,QC_CARVED_PUMPKIN+Math.max(0,dir));
 }else setBlock(x,y,z,0);
 if(gameMode==='survival'){
  spawnDrop(x+.5,y+.4,z+.5,target===QC_PUMPKIN?QC_PUMPKIN_SEEDS:QC_MELON_SEEDS,0,1.4,0,.15,3+Math.floor(Math.random()*2));
  if(target===QC_MELON)spawnDrop(x+.5,y+.45,z+.5,QC_MELON_SLICE,0,2,0,.15,3+Math.floor(Math.random()*3));
  qcWearItem(id);
 }
 sfx('hit');haptic();return true;
}

const QC_SIGN_WOODS=[
 [4,'Oak Sign','Дубовая табличка','Дубова табличка','Cartel de roble'],
 [20,'Birch Sign','Берёзовая табличка','Березова табличка','Cartel de abedul'],
 [22,'Spruce Sign','Еловая табличка','Ялинова табличка','Cartel de abeto'],
 [101,'Jungle Sign','Тропическая табличка','Тропічна табличка','Cartel de jungla'],
 [251,'Crimson Sign','Багровая табличка','Багряна табличка','Cartel carmesí'],
 [252,'Warped Sign','Искажённая табличка','Химерна табличка','Cartel distorsionado'],
 [253,'Sift Sign','Табличка Сифта','Табличка Сифту','Cartel de Sift'],
 [QC_END_PLANKS,...QC_END_WOOD_NAMES[9]]
];
const QC_SIGN_IDS=[],QC_SIGN_FORMS=new Map();
const QC_SIGN_DIRS=[[0,1],[1,0],[0,-1],[-1,0]];
for(const [species,[wood,...name]] of QC_SIGN_WOODS.entries()){
 const base=wood===QC_END_PLANKS?QC_END_SIGN:1700+species*8;QC_SIGN_IDS.push(base);
 for(let i=0;i<8;i++){
  const id=base+i,dir=i%4,wall=i>=4,[dx,dz]=QC_SIGN_DIRS[dir],offset=wall*4;
  const board=dx?[7-dx*offset,wall?5:7,1,9-dx*offset,wall?14:16,15]:[1,wall?5:7,7-dz*offset,15,wall?14:16,9-dz*offset];
  const support=wall?(dx?[dx>0?0:8,8,7,dx>0?8:16,10,9]:[7,8,dz>0?0:8,9,10,dz>0?8:16]):[7,0,7,9,7,9];
  QC_SIGN_FORMS.set(id,{base,dir,dx,dz,wall,board,boxes:[board,support]});
  qcNameItem(id,name);T[id]=Array(3).fill(T[wood][1]);SHAPED.add(id);QC_AXE_BLOCKS.add(id);
 }
}
const QC_SIGN_DYES=new Map(QC_GLASS_PALETTE.filter(([,id])=>id).map(([,id,shade])=>[id,shade]));
const QC_SIGN_DEFAULT=140,QC_SIGN_LIMIT=512,QC_SIGN_GLOW_INK=7962;
const qcSignEntries=new Map(),qcSignMeshes=new Map();
let qcSignDialog=null;
function qcSignLines(value){
 return (typeof value==='string'?value:'').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').split('\n',4).map(line=>Array.from(line).slice(0,26).join('')).join('\n');
}
function qcSignSideRecord(value){
 return {body:qcSignLines(value?.body),dye:QC_SIGN_DYES.has(value?.dye)?value.dye:QC_SIGN_DEFAULT,glow:value?.glow===true,dyed:value?.dyed===true||(QC_SIGN_DYES.has(value?.dye)&&value.dye!==QC_SIGN_DEFAULT)};
}
function qcSignAnchor(x,y,z,form){
 const support=form.wall?get(x-form.dx,y,z-form.dz):get(x,y-1,z);
 return !!support&&!soft(support)&&!SHAPED.has(support);
}
function qcSignPlacement(id,p,hit){
 const [x,y,z]=p,[a,b,c]=hit,base=QC_SIGN_FORMS.get(id).base;
 if(y===b){
  const dir=QC_SIGN_DIRS.findIndex(([dx,dz])=>dx===x-a&&dz===z-c);
  if(dir>=0&&qcSignAnchor(x,y,z,QC_SIGN_FORMS.get(base+4+dir)))return base+4+dir;
 }
 if(y===b+1){
  const dir=((Math.round(P.yaw/(Math.PI/2))%4)+4)%4;
  if(qcSignAnchor(x,y,z,QC_SIGN_FORMS.get(base+dir)))return base+dir;
 }
 return 0;
}
function qcSignPickSide(pos,form){
 const [x,,z]=pos,eye=qcEyeOrigin(),offset=form.wall?.25:0;
 const d=(eye.x-x-.5+form.dx*offset)*form.dx+(eye.z-z-.5+form.dz*offset)*form.dz;
 return d<0?1:0;
}
function qcSignClearMesh(k){
 const parts=qcSignMeshes.get(k);if(!parts)return;
 for(const mesh of parts){scene.remove(mesh);mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose()}
 qcSignMeshes.delete(k);
}
function qcSignRender(k){
 qcSignClearMesh(k);
 const pos=qcPortalIndex(k),form=QC_SIGN_FORMS.get(get(...pos)),entry=qcSignEntries.get(k);
 if(!form||!entry)return;
 const [x,y,z]=pos,parts=[],board=form.board;
 for(let i=0;i<2;i++){
  const side=entry[i];if(!side.body.trim())continue;
  const sign=i?-1:1,canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
  const ink=canvas.getContext('2d');ink.textAlign='center';ink.textBaseline='middle';ink.font='bold 23px monospace';
  const lines=side.body.split('\n');ink.fillStyle=QC_SIGN_DYES.get(side.dye);ink.strokeStyle='rgba(0,0,0,.7)';ink.lineWidth=2.2;
  if(side.glow){
   const shade=side.dyed?QC_SIGN_DYES.get(side.dye):'#ffffff';
   ink.fillStyle=shade;ink.strokeStyle='rgba(21,16,12,.9)';
   const bloom=new THREE.Color(shade).lerp(new THREE.Color('#ffffff'),side.dye===QC_SIGN_DEFAULT&&side.dyed?.55:.22);
   ink.shadowColor='#'+bloom.getHexString();ink.shadowBlur=7;
  }else if(side.dye===QC_SIGN_DEFAULT)ink.strokeStyle='rgba(240,200,147,.43)';
  for(const [j,line] of lines.entries()){
   const py=64+(j-(lines.length-1)/2)*27;
   const width=side.glow?230:244;
   if(side.glow){ink.save();ink.globalAlpha=.76;ink.fillText(line,128,py,width);ink.restore()}
   ink.strokeText(line,128,py,width);ink.fillText(line,128,py,width);
  }
  const map=new THREE.CanvasTexture(canvas);map.magFilter=THREE.NearestFilter;map.minFilter=THREE.LinearFilter;map.generateMipmaps=false;
  const art=new THREE.Mesh(new THREE.PlaneGeometry(.83,.535),new THREE.MeshBasicMaterial({map,transparent:true,alphaTest:.12,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  art.position.set(x+(board[0]+board[3])/32+form.dx*sign*.065,y+(board[1]+board[4])/32,z+(board[2]+board[5])/32+form.dz*sign*.065);
  art.rotation.y=Math.atan2(form.dx*sign,form.dz*sign);art.renderOrder=1;scene.add(art);parts.push(art);
 }
 if(parts.length)qcSignMeshes.set(k,parts);
}
function qcSignRead(k){
 const stored=qcSignEntries.get(k);
 return [qcSignSideRecord(stored?.[0]),qcSignSideRecord(stored?.[1])];
}
function qcSignUpdate(k,side,change){
 const entry=qcSignRead(k);
 entry[side]=qcSignSideRecord({...entry[side],...change});
 if(!entry.some(p=>p.body||p.glow||p.dyed))qcSignEntries.delete(k);
 else{
  if(!qcSignEntries.has(k)&&qcSignEntries.size>=QC_SIGN_LIMIT)return false;
  qcSignEntries.set(k,entry);
 }
 qcSignRender(k);dirty=true;return true;
}
function qcSignRestore(s){
 qcSignEntries.clear();
 for(const k of qcSignMeshes.keys())qcSignClearMesh(k);
 if(!Array.isArray(s?.qcSigns))return;
 for(const row of s.qcSigns.slice(0,QC_SIGN_LIMIT)){
  if(!Array.isArray(row))continue;
  const [k,a,b]=row;
  if(!Number.isInteger(k)||k<0||k>=data.length||!QC_SIGN_FORMS.has(data[k]))continue;
  const entry=[qcSignSideRecord(a),qcSignSideRecord(b)];
  if(entry.some(p=>p.body||p.glow||p.dyed)){qcSignEntries.set(k,entry);qcSignRender(k)}
 }
}
function qcSignBlockChanged(x,y,z,was,id){
 const k=idx(x,y,z);
 if(QC_SIGN_FORMS.has(was)){qcSignEntries.delete(k);qcSignClearMesh(k)}
 if(soft(was)||SHAPED.has(was)||!soft(id)&&!SHAPED.has(id))return;
 for(const [a,b,c] of [[x,y+1,z],[x+1,y,z],[x-1,y,z],[x,y,z+1],[x,y,z-1]]){
  const form=QC_SIGN_FORMS.get(get(a,b,c));
  if(form&&!qcSignAnchor(a,b,c,form)){
   setBlock(a,b,c,0,true);if(gameMode==='survival')spawnDrop(a+.5,b+.4,c+.5,form.base);
  }
 }
}
function qcSignOpen(pos,side){
 if(qcSignDialog)return;
 const k=idx(...pos),signId=get(...pos),restart=playing;
 const labels=qc13Text(['Edit sign',side?'Back':'Front','Text (4 lines)','Save','Cancel','This world has reached the sign text limit.'],
  ['Изменить табличку',side?'Обратная сторона':'Лицевая сторона','Текст (4 строки)','Сохранить','Отмена','В мире достигнут лимит подписанных табличек.'],
  ['Редагувати табличку',side?'Зворотний бік':'Лицьовий бік','Текст (4 рядки)','Зберегти','Скасувати','У світі досягнуто ліміту підписаних табличок.'],
  ['Editar cartel',side?'Reverso':'Frente','Texto (4 líneas)','Guardar','Cancelar','Se ha alcanzado el límite de carteles con texto.']);
 resetControls();playing=false;qc14ReleaseMouse();
 const cover=document.createElement('div');cover.id='qc-sign-dialog';cover.setAttribute('role','dialog');cover.setAttribute('aria-modal','true');cover.setAttribute('aria-label',labels[0]);
 cover.style.cssText='position:fixed;inset:0;z-index:9999;background:#071324cb;display:grid;place-items:center;padding:12px;touch-action:auto';
 const form=document.createElement('form');form.style.cssText='display:grid;gap:8px;width:min(380px,100%);max-height:calc(100dvh - 24px);overflow:auto;background:#213049;color:white;border:1px solid #758ba8;border-radius:12px;padding:14px;box-sizing:border-box';
 const title=document.createElement('strong');title.textContent=labels[0]+' · '+labels[1];
 const area=document.createElement('textarea');area.setAttribute('aria-label',labels[2]);area.rows=4;area.maxLength=216;
 area.style.cssText='box-sizing:border-box;width:100%;resize:vertical;min-height:60px;max-height:42dvh;padding:8px;font:16px monospace;user-select:text;-webkit-user-select:text;touch-action:auto';area.value=qcSignRead(k)[side].body;area.placeholder=labels[2];
 const actions=document.createElement('div');actions.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';
 const done=document.createElement('button');done.type='submit';done.className='main';done.textContent=labels[3];
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent=labels[4];
 const status=document.createElement('span');status.setAttribute('aria-live','polite');
 const close=()=>{cover.remove();qcSignDialog=null;resetControls();playing=restart;if(restart)lock()};
 cancel.onclick=close;
 cover.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}});
 cover.addEventListener('keyup',e=>e.stopPropagation());
 form.onsubmit=e=>{
  e.preventDefault();
  if(get(...pos)!==signId){close();return}
  if(!qcSignUpdate(k,side,{body:area.value})){status.textContent=labels[5];return}
  save();close();
 };
 actions.append(done,cancel);form.append(title,area,actions,status);cover.append(form);document.body.append(cover);qcSignDialog=cover;area.focus();
}
function qcSignInteract(h,held){
 if(!h||!playing||gameMode==='spectator')return false;
 const form=QC_SIGN_FORMS.get(get(...h.c));if(!form)return false;
 const side=qcSignPickSide(h.c,form),k=idx(...h.c);
 if(held===QC_SIGN_GLOW_INK){
  if(!qcSignRead(k)[side].glow&&qcSignUpdate(k,side,{glow:true})){
   qcMobConsume(held);save();sfx('plc');haptic();
  }
  return true;
 }
 if(QC_SIGN_DYES.has(held)){
  const record=qcSignRead(k)[side];
  if((!record.dyed||record.dye!==held)&&qcSignUpdate(k,side,{dye:held,dyed:true})){
   qcMobConsume(held);save();sfx('plc');haptic();
  }
  return true;
 }
 if(sneakDown())return false;
 qcSignOpen(h.c,side);return true;
}


const QC_HATCH_WOODS=[
 [4,'Oak Trapdoor','Дубовый люк','Дубовий люк','Trampilla de roble'],
 [20,'Birch Trapdoor','Берёзовый люк','Березовий люк','Trampilla de abedul'],
 [22,'Spruce Trapdoor','Еловый люк','Ялиновий люк','Trampilla de abeto'],
 [101,'Jungle Trapdoor','Тропический люк','Тропічний люк','Trampilla de jungla'],
 [251,'Crimson Trapdoor','Багровый люк','Багряний люк','Trampilla carmesí'],
 [252,'Warped Trapdoor','Искажённый люк','Химерний люк','Trampilla distorsionada'],
 [253,'Sift Trapdoor','Люк Сифта','Люк Сифту','Trampilla de Sift']
];
const QC_PANEL_FORMS=new Map(),QC_HATCH_ITEMS=[],QC_COPPER_PANEL_ITEMS=[],QC_PANEL_RECIPES=[];
const QC_PANEL_AXES=[[0,1],[1,0],[0,-1],[-1,0]];
const QC_COPPER_HATCH_BASE=1912,QC_COPPER_DOOR_BASE=2040;
function qcPanelBox(dir){
 const [x,z]=QC_PANEL_AXES[dir];return x?[x>0?13:0,0,0,x>0?16:3,16,16]:[0,0,z>0?13:0,16,16,z>0?16:3];
}
function qcPanelRegister(base,name,tile,metal=-1,door=false){
 for(let i=0;i<16;i++){
  const id=base+i,dir=i&3,variant=!!(i&4),open=!!(i&8);
  const upper=door&&variant,top=!door&&variant;
  const shape=door||open?qcPanelBox(door&&open?(dir+1)%4:dir):[0,top?13:0,0,16,top?16:3,16];
  QC_PANEL_FORMS.set(id,{base,dir,upper,top,open,door,metal,variant:i,shape});
  qcNameItem(id,name);SHAPED.add(id);T[id]=[tile,tile,tile];
  if(metal<0)QC_AXE_BLOCKS.add(id);
 }
}
const qcDoorOrHatch=id=>DOOR.has(id)||QC_PANEL_FORMS.has(id);
function qcPanelPaintTile(tile,source,door=false){
 cx.drawImage(atlas,source*16,0,16,16,tile*16,0,16,16);
 const fill=(x,y,w,h,c)=>{cx.fillStyle=c;cx.fillRect(tile*16+x,y,w,h)};
 fill(0,0,16,1,'rgba(255,238,219,.30)');fill(0,15,16,1,'rgba(24,13,15,.35)');
 fill(0,1,1,14,'rgba(40,15,14,.38)');fill(15,1,1,14,'rgba(40,15,14,.36)');
 if(door){
   // A full-height door: long stiles, two panels and a single latch below the join.
   const dark='rgba(31,19,22,.62)',light='rgba(255,230,198,.30)';
   for(const [y,h] of [[2,6],[9,5]]){
   fill(3,y,10,h,dark);fill(4,y+1,8,h-2,'rgba(255,227,200,.20)');
   fill(4,y+1,1,h-2,light);fill(4,y+h-1,8,1,'rgba(18,10,12,.45)');
   }
  fill(1,1,1,14,light);fill(14,1,1,14,dark);
  fill(0,7,2,1,'#53424a');fill(0,12,2,1,'#53424a');
  fill(12,9,3,2,'#2d2425');fill(12,9,2,1,'#ffe1a3');
 }else{
  fill(3,2,1,12,'rgba(39,20,19,.65)');fill(12,2,1,12,'rgba(39,20,19,.65)');
  fill(5,3,6,1,'rgba(39,20,19,.48)');fill(5,12,6,1,'rgba(39,20,19,.48)');
  for(const x of [2,13])for(const y of [2,13]){fill(x,y,1,1,'#272027');fill(x-1,y-1,1,1,'#dcbf9f')}
 }
 COL[tile]=COL[source];
}
for(const [i,[wood,...name]] of QC_HATCH_WOODS.entries()){
 const id=1800+i*16,tile=QC_PANEL_TILE+i;
 qcPanelRegister(id,name,tile);QC_HATCH_ITEMS.push(id);QC_PANEL_RECIPES.push({out:id,n:2,req:[[wood,6]]});
 qcPanelPaintTile(tile,T[wood][1]);
}
for(const [id,tile,isDoor] of [[QC_END_HATCH,QC_END_WOOD_HATCH,false],[QC_END_DOOR,QC_END_WOOD_DOOR,true]]){
 qcPanelRegister(id,QC_END_WOOD_NAMES[isDoor?8:7],tile,-1,isDoor);
 qcPanelPaintTile(tile,QC_END_WOOD_PLANK,isDoor);
 if(!isDoor)QC_HATCH_ITEMS.push(id);QC_PANEL_RECIPES.push({out:id,n:isDoor?3:2,req:[[QC_END_PLANKS,6]]});
}
for(const [door,base] of [[false,QC_COPPER_HATCH_BASE],[true,QC_COPPER_DOOR_BASE]]){
 const tile=QC_PANEL_TILE+(door?8:7);qcPanelPaintTile(tile,T[470][1],door);
 const nouns=door?['Door','дверь','двері','Puerta']:['Trapdoor','люк','люк','Trampilla'];
 const adjective=door?
  [['Copper','Медная','Мідні','de cobre'],['Exposed Copper','Потемневшая медная','Потемнілі мідні','de cobre expuesto'],['Weathered Copper','Состарившаяся медная','Зістарені мідні','de cobre desgastado'],['Oxidized Copper','Окислившаяся медная','Окиснені мідні','de cobre oxidado']]:
  [['Copper','Медный','Мідний','de cobre'],['Exposed Copper','Потемневший медный','Потемнілий мідний','de cobre expuesto'],['Weathered Copper','Состарившийся медный','Зістарений мідний','de cobre desgastado'],['Oxidized Copper','Окислившийся медный','Окиснений мідний','de cobre oxidado']];
 for(let i=0;i<8;i++){
  const id=base+i*16,[en,ru,uk,es]=adjective[i%4],wax=i>=4;
  qcPanelRegister(id,[ (wax?'Waxed ':'')+en+' '+nouns[0],
   (wax?(door?'Вощёная ':'Вощёный ')+ru.toLowerCase():ru)+' '+nouns[1],
   (wax?(door?'Вощені ':'Вощений ')+uk.toLowerCase():uk)+' '+nouns[2],
   nouns[3]+' '+es+(wax?' encerada':'') ],tile,i,door);
  QC_PICK_BLOCKS.add(id);
  QC_COPPER_PANEL_ITEMS.push(id);
  if(i===0)QC_PANEL_RECIPES.push({out:id,n:door?3:2,req:[[518,6]]});
  if(wax)QC_PANEL_RECIPES.push({out:id,n:1,req:[[id-64,1],[570,1]]});
 }
}
tex.needsUpdate=true;
function qcPanelDirection(p,h){
 if(p[0]!==h.c[0])return p[0]>h.c[0]?3:1;
 if(p[2]!==h.c[2])return p[2]>h.c[2]?2:0;
 return ((Math.round(P.yaw/(Math.PI/2))%4)+4)%4;
}
function qcPanelChange(pos,form,to){
 const [x,y,z]=pos;
 if(form.door){
  const mateY=y+(form.upper?-1:1),mate=QC_PANEL_FORMS.get(get(x,mateY,z));
  if(mate?.door&&mate.upper!==form.upper&&mate.base===form.base&&mate.dir===form.dir){
   setBlock(x,mateY,z,form.base+((to-form.base)^4),true);
  }
 }
 setBlock(x,y,z,to,true);
 if(!qc15UserMeshDepth)qc15QueueConfirmedMesh(x,y,z,false);
}
function qcPanelToggle(pos,id){
 const form=QC_PANEL_FORMS.get(id);if(!form)return false;
 qcPanelChange(pos,form,form.base+(form.variant^8));
 sfx('plc');haptic();return true;
}
function qcPanelIsAgeable(id){
 if(id>=470&&id<=472)return true;
 if(id<QC_COPPER_HATCH_BASE||id>=QC_COPPER_DOOR_BASE+128)return false;
 const p=QC_PANEL_FORMS.get(id);
 return !!p&&p.metal>=0&&p.metal<3&&!p.upper;
}
function qcPanelNewAge(pos,id,amount){
 const form=QC_PANEL_FORMS.get(id);
 if(!form){setBlock(...pos,Math.min(473,Math.max(470,id+amount)));return}
 if(form.metal>=0&&form.metal<4)qcPanelChange(pos,form,id+(Math.min(3,Math.max(0,form.metal+amount))-form.metal)*16);
}
function qcPanelMetalInteract(held,pos,id){
 const form=QC_PANEL_FORMS.get(id);
 if(!form||form.metal<0)return false;
 let to=0;
 if(held===QC_HONEYCOMB&&form.metal<4){
  if(gameMode==='survival'&&!(P.inv[held]>0))return false;
  to=id+64;qcMobConsume(held);
 }else if(qcToolType(held,'axe')&&form.metal>0){
  to=id-(form.metal>=4?64:16);if(gameMode==='survival')qcWearItem(held);
 }
 if(!to)return false;
 qcPanelChange(pos,form,to);sfx('craft');
 spawnParticles(pos[0]+.5,pos[1]+.65,pos[2]+.5,held===QC_HONEYCOMB?'#ffd67b':'#81c1a4',5);return true;
}
function qcPanelBlockChanged(x,y,z,was,id){
 const before=QC_PANEL_FORMS.get(was),after=QC_PANEL_FORMS.get(id);
 if(before?.door&&!after?.door){
  const oy=y+(before.upper?-1:1),v=QC_PANEL_FORMS.get(get(x,oy,z));
  if(v?.door&&v.upper!==before.upper&&v.base===before.base&&v.dir===before.dir&&v.open===before.open)setBlock(x,oy,z,0,true);
 }
 if(soft(was)||SHAPED.has(was)||!soft(id)&&!SHAPED.has(id))return;
 const above=QC_PANEL_FORMS.get(get(x,y+1,z));
 if(above?.door&&!above.upper){setBlock(x,y+1,z,0,true);if(gameMode==='survival')spawnDrop(x+.5,y+1.35,z+.5,above.base)}
}
function qcPanelPaintIcon(c,id){
 const form=QC_PANEL_FORMS.get(id)||{door:true,metal:-1},tile=T[id][1];
 c.save();c.imageSmoothingEnabled=false;
 const paint=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const tint=form.metal>=0?QC_COPPER_COLOR[form.metal%4][0]:null;
 if(!form.door){
  c.drawImage(atlas,qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16,5,5,22,22);
  if(tint){c.globalCompositeOperation='multiply';c.globalAlpha=.65;paint(5,5,22,22,tint)}
  c.restore();return;
 }
 if(form.metal===-2){
  // Match the two-part steel panel in the world without giving it a wooden handle.
  c.drawImage(atlas,qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16,8,2,16,28);
  c.restore();return;
 }
 // Draw a full-height door rather than stretching the square world tile.
 const rim='rgba(30,18,17,.72)',shade='rgba(23,12,17,.54)',light='rgba(255,239,205,.43)';
 c.drawImage(atlas,qcAtlasTileX(tile)+1,qcAtlasPixelY(tile)+1,14,14,8,2,16,28);
 if(tint){c.globalCompositeOperation='multiply';c.globalAlpha=.65;paint(8,2,16,28,tint);c.globalCompositeOperation='source-over';c.globalAlpha=1}
 paint(8,2,16,2,rim);paint(8,28,16,2,rim);paint(8,4,1,24,rim);paint(23,4,1,24,rim);
 paint(9,4,2,24,light);paint(21,4,2,24,shade);
 paint(11,5,10,12,rim);paint(12,6,8,10,'rgba(203,168,120,.28)');
 paint(11,20,10,7,rim);paint(12,21,8,5,'rgba(231,201,150,.28)');
 paint(11,18,10,2,shade);paint(19,17,3,3,rim);paint(19,17,2,1,'#ffe1a0');
 c.restore();
}

 const validItem=id=>(!qcCampfireId(id)||qcCampfireLit(id))&&(!qcTurtleEggCount(id)||id===QC_TURTLE_EGG)&&(!qcCakeBlock(id)||id===QC_CAKE)&&(!qcCompostBlock(id)||id===QC_COMPOSTER)&&id!==QC_SUNFLOWER_TOP&&!qcTallPlantBase(id)&&!qcIsFire(id)&&Number.isInteger(id)&&id>0&&id!==LAVA_FLOW&&(Object.hasOwn(T,id)||Object.hasOwn(ITEM_EMOJI,id)||QC_STAINED_DYES.has(id));
const placeable=id=>qcRSPlaceable(id)&&(!qcCampfireId(id)||qcCampfireLit(id))&&(!qcAmethystCluster(id)||id===QC_AMETHYST_CLUSTER)&&(!qcTurtleEggCount(id)||id===QC_TURTLE_EGG)&&(!qcEndRod(id)||id===QC_END_ROD)&&(!qcCakeBlock(id)||id===QC_CAKE)&&(!QC_BAMBOO_GATE_FORMS.has(id)||id===QC_BAMBOO_GATE_FORMS.get(id).base)&&(!qcCompostBlock(id)||id===QC_COMPOSTER)&&id!==QC_SUNFLOWER_TOP&&!qcTallPlantBase(id)&&(!qcFruitFacings.has(id)||qcFruitFacings.get(id).base===id)&&(!QC_PANEL_FORMS.has(id)||QC_PANEL_FORMS.get(id).base===id)&&(!QC_SIGN_FORMS.has(id)||QC_SIGN_FORMS.get(id).base===id)&&!qcCrop(id)&&id!==QC_FARM_RECOVERY&&!qcIsFire(id)&&id!==QC_UNRIPE_BUSH&&Object.hasOwn(T,id)&&id!==LAVA_FLOW&&!SLAB_VARIANTS.get(id)?.top&&(!qcStairs.has(id)||qcStairs.get(id).stairs===id)&&id!==116&&!OPEN_DOOR.has(id)&&!OPEN_GATE.has(id);
const canonical=id=>qcCampfireId(id)?qcCampfireCanonical(id):qcRSForm(id)?qcRSCanonical(id):qcIsPickle(id)?QC_PICKLE:QC_CORAL.get(id)?.base??qcCanonicalOther(id);
const qcCanonicalOther=id=>typeof qcHopperId==="function"&&qcHopperId(id)?QC_HOPPER:qcAmethystCluster(id)?QC_AMETHYST_CLUSTER:id===QC_SIFT_SEAGRASS?81:qcTurtleEggCount(id)?QC_TURTLE_EGG:qcEndRod(id)?QC_END_ROD:qcCakeBlock(id)?QC_CAKE:QC_BAMBOO_GATE_FORMS.has(id)?QC_BAMBOO_GATE_FORMS.get(id).base:qcCompostBlock(id)?QC_COMPOSTER:id===QC_SUNFLOWER_TOP?QC_SUNFLOWER:qcTallPlantBase(id)?qcTallPlantBase(id):QC_PANEL_FORMS.has(id)?QC_PANEL_FORMS.get(id).base:QC_SIGN_FORMS.has(id)?QC_SIGN_FORMS.get(id).base:qcFruitFacings.has(id)?qcFruitFacings.get(id).base:qcCrop(id)?qcCropInfo(id).family[0]:id===QC_FARM_RECOVERY?2:id===QC_WART_RIPE?QC_WART:QC_SPIKES.get(id)?.[0]||qcStairs.get(id)?.stairs||qcBerryRipe(id)||(id===223?222:id===225?224:isSnowLayer(id)?83:SLAB_VARIANTS.has(id)?SLAB_VARIANTS.get(id).lower:id===116?48:([...DOOR_OPEN,...GATE].find(([,open])=>open===id)?.[0]??id));

// Creative light occupies an overlay, never replacing a voxel or its fluid state.
const QC_LIGHT_BASE=8440,QC_BARRIER=8456;
const qcLightTools=Array.from({length:16},(_,i)=>QC_LIGHT_BASE+i);
const qcIsLightTool=id=>Number.isInteger(id)&&id>=QC_LIGHT_BASE&&id<QC_BARRIER;
const qcCreativeOnly=id=>qcIsLightTool(id)||id===QC_BARRIER||qcCBItem(id);
for(const [level,id] of qcLightTools.entries()){
 ITEM_EMOJI[id]='◆';qcNameItem(id,[`Light Block (${level})`,`Блок света (${level})`,`Блок світла (${level})`,`Bloque de luz (${level})`]);
}
T[QC_BARRIER]=T[7];ITEM_EMOJI[QC_BARRIER]='◆';qcNameItem(QC_BARRIER,['Barrier','Барьер','Бар’єр','Barrera']);
const qcLightRows=new Map(),qcLightChunks=new Map(),qcBarrierRows=new Set();
let qcSpecialMarkerKey='',qcSpecialRevision=0;
const qcMarkerMats=new Map(),qcMarkerNodes=[];
const qcLightCell=id=>id===0||isWater(id)||qcAquaticPlant(id);
function qcLightInvalidate(x,z){
 for(let a=Math.max(0,Math.floor((x-14)/C));a<=Math.min(CHUNKS-1,Math.floor((x+14)/C));a++)
  for(let b=Math.max(0,Math.floor((z-14)/C));b<=Math.min(CHUNKS-1,Math.floor((z+14)/C));b++)dirtyChunks.add(a+b*CHUNKS);
}
function qcLightSet(x,y,z,level,restore=false){
 if(!inside(x,y,z)||level!==null&&(!Number.isInteger(level)||level<0||level>15||!qcLightCell(get(x,y,z))))return false;
 const k=idx(x,y,z),ck=Math.floor(x/C)+Math.floor(z/C)*CHUNKS,before=qcLightRows.get(k);
 if(level===null){
  if(!before)return false;qcLightRows.delete(k);const row=qcLightChunks.get(ck);row?.delete(k);if(row&&!row.size)qcLightChunks.delete(ck);
 }else{
  if(before?.level===level||!before&&qcLightRows.size>=2048)return false;
  const value={x,y,z,level};qcLightRows.set(k,value);
  let row=qcLightChunks.get(ck);if(!row)qcLightChunks.set(ck,row=new Map());row.set(k,value);
 }
 qcSpecialRevision++;
 if(level>=QC_MELT_LIGHT||before?.level>=QC_MELT_LIGHT)qcQueueThawArea(k);
 if(!restore){if(level||before?.level)qcLightInvalidate(x,z);dirty=true}
 return true;
}
function qcSpecialRestore(s){
 qcLightRows.clear();qcLightChunks.clear();qcBarrierRows.clear();qcSpecialRevision++;qcSpecialMarkers(false);
 const e=Array.isArray(s?.qcCreativeLights)?s.qcCreativeLights.slice(0,2048):[];
 for(const row of e){
  if(!Array.isArray(row)||row.length!==2)continue;
  const [k,level]=row;if(!Number.isInteger(k)||k<0||k>=data.length)continue;
  qcLightSet(k%N,qcIndexY(k),Math.floor(k/N)%N,level,true);
 }
 for(let k=0;k<data.length;k++)if(data[k]===QC_BARRIER)qcBarrierRows.add(k);
}
function qcSpecialBlockChanged(x,y,z,k,was,id){
 if(was===QC_BARRIER||id===QC_BARRIER){
  if(id===QC_BARRIER)qcBarrierRows.add(k);else qcBarrierRows.delete(k);qcSpecialRevision++;
 }
 if(qcLightRows.size&&qcLightRows.has(k)&&!qcLightCell(id))qcLightSet(x,y,z,null);
}
function qcCreativeLightAt(x,y,z){
 if(!qcLightChunks.size)return 0;
 let level=0;
 for(let a=Math.max(0,Math.floor((x-14)/C));a<=Math.min(CHUNKS-1,Math.floor((x+14)/C));a++)
  for(let b=Math.max(0,Math.floor((z-14)/C));b<=Math.min(CHUNKS-1,Math.floor((z+14)/C));b++){
   const rows=qcLightChunks.get(a+b*CHUNKS);if(!rows)continue;
   for(const q of rows.values()){
    level=Math.max(level,q.level-Math.abs(q.x-x)-Math.abs(q.y-y)-Math.abs(q.z-z));
    if(level===15)return level;
   }
  }
 return level;
}
function qcPaintSpecial(c,id){
 if(!qcIsLightTool(id)&&id!==QC_BARRIER)return false;
 c.save();c.lineJoin='round';c.lineCap='round';
 if(id===QC_BARRIER){
  c.beginPath();c.arc(16,16,11.5,0,Math.PI*2);c.fillStyle='#2c1423';c.fill();c.lineWidth=5;c.strokeStyle='#ff5972';c.stroke();
  c.beginPath();c.moveTo(8.5,8.5);c.lineTo(23.5,23.5);c.lineWidth=4;c.stroke();
  c.beginPath();c.arc(16,16,13,3.7,5.5);c.lineWidth=1.1;c.strokeStyle='#ffafb0';c.stroke();
 }else{
  const n=id-QC_LIGHT_BASE;
  c.beginPath();c.moveTo(16,2);c.lineTo(28,10);c.lineTo(26,25);c.lineTo(16,30);c.lineTo(6,25);c.lineTo(4,10);c.closePath();
  c.fillStyle='#203743';c.fill();c.lineWidth=2.2;c.strokeStyle=n?'#ffe294':'#7e9bad';c.stroke();
  c.fillStyle=n?'#fff3c6':'#b1c8d0';c.font='bold 16px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(String(n),16,17);
 }
 c.restore();return true;
}
function qcSpecialMarkers(show){
 const held=hotbar[activeSlot],showId=show&&gameMode==='creative'?(qcIsLightTool(held)?QC_LIGHT_BASE:held===QC_BARRIER?QC_BARRIER:0):0;
 const key=showId?`${showId}:${qcSpecialRevision}:${Math.floor(P.x/4)}:${Math.floor(P.y/4)}:${Math.floor(P.z/4)}`:'';
 if(key===qcSpecialMarkerKey)return;
 qcSpecialMarkerKey=key;
 for(const node of qcMarkerNodes)scene.remove(node);
 qcMarkerNodes.length=0;if(!showId)return;
 const rows=showId===QC_BARRIER?qcBarrierRows:qcLightRows.keys(),near=[];
 for(const k of rows){
  const x=k%N,y=qcIndexY(k),z=Math.floor(k/N)%N,d=(P.x-x-.5)**2+(P.y-y-.5)**2+(P.z-z-.5)**2;
  if(d<=26**2)near.push([d,k,x,y,z]);
 }
 near.sort((a,b)=>a[0]-b[0]);
 for(const [,k,x,y,z] of near.slice(0,256)){
  const id=showId===QC_BARRIER?QC_BARRIER:QC_LIGHT_BASE+qcLightRows.get(k).level;
  let material=qcMarkerMats.get(id);
  if(!material){
   const c=document.createElement('canvas');c.width=c.height=32;qcPaintSpecial(c.getContext('2d'),id);
   const map=new THREE.CanvasTexture(c);map.magFilter=THREE.NearestFilter;map.minFilter=THREE.LinearFilter;
   material=new THREE.SpriteMaterial({map,transparent:true,alphaTest:.08,depthWrite:false});qcMarkerMats.set(id,material);
  }
  const sprite=new THREE.Sprite(material);sprite.position.set(x+.5,y+.5,z+.5);sprite.scale.set(.51,.51,1);sprite.renderOrder=4;
  qcMarkerNodes.push(sprite);scene.add(sprite);
 }
}
function qcSpecialInteract(put,held){
 if(qcCreativeOnly(held)&&gameMode!=='creative')return true;
 if(put&&qcIsLightTool(held)){
  const current=ray(false,true);
  if(current?.light){
   const level=qcLightRows.get(idx(...current.c)).level;
   if(qcLightSet(...current.c,level===0?15:level-1)){save();sfx('plc');haptic()}
   return true;
  }
  const h=ray(true),o=qcEyeOrigin(),v=qcEyeDirection();
  const cell=h?(h.water?h.c:h.prev):[Math.floor(o.x+v.x*3),Math.floor(o.y+v.y*3),Math.floor(o.z+v.z*3)];
  if(cell&&qcLightSet(...cell,held-QC_LIGHT_BASE)){save();sfx('plc');haptic()}
  return true;
 }
 if(put&&held===QC_BARRIER){
  const h=ray(false);if(h)qcPlaceBlock(held,h,get(...h.c));
  return true;
 }
 if(!put&&qcIsLightTool(held)){
  const h=ray(false,true);
  if(h?.light&&qcLightSet(...h.c,null)){mining=false;save();sfx('brk');haptic();return true}
 }
 if(!put&&qcBarrierRows.size){
  const h=ray(false);
  if(h&&get(...h.c)===QC_BARRIER){
   if(gameMode==='creative'&&held===QC_BARRIER){setBlock(...h.c,0);mining=false;save();sfx('brk');haptic()}
   return true;
  }
 }
 return false;
}

// Rails keep their shaped ray and render geometry, but do not support or bump bodies.
const QC_RAIL=13000,QC_POWERED_RAIL=13001,QC_DETECTOR_RAIL=13002;
const QC_RAIL_TYPES=new Set([QC_RAIL,QC_POWERED_RAIL,QC_DETECTOR_RAIL]);
const soft=id=>!id||qcRSWire(id)||qcRSPlate(id)||id===QC_RS_TORCH_OFF||id===QC_POWDER_SNOW||id===QC_REDSTONE_TORCH||id===QC_STRING||id===9||id===210||QC_CARPETS.has(id)||QC_PORTAL_BLOCKS.has(id)||PLANT.has(id)||qcIsTorch(id)||QC_LANTERNS.has(id)||id===81||isSnowLayer(id)||isLava(id)||QC_RAIL_TYPES.has(id);
const qcChorusFlowerBox=[[4,3,4,12,13,12]];
// Generated doorways keep their own orientation, independent of which jambs are still standing.
const QC_VILLAGE_BELL=12000,qcVillageDoorways=new Map(),qcNativeVillageAxes=new Map();
function qcVillageDoorway(x,y,z,id){
 const door=qcVillageDoorways.get(idx(x,y,z));
 return door&&(door.base===id||DOOR_OPEN.get(door.base)===id)?door:null;
}
function qcLegacyDoorFacing(x,y,z,id){
 const axis=qcTorchMount(x,y,z);
 return axis>=1&&axis<=4?(axis-1+Number(OPEN_DOOR.has(id)))%4:null;
}
function qcLegacyDoorBottom(x,y,z,id){
 const village=qcVillageDoorway(x,y,z,id);if(village)return village.y;
 let bottom=y;while(bottom>MIN_Y&&get(x,bottom-1,z)===id)bottom--;
 return y-((y-bottom)&1);
}
function qcLegacyDoorMateY(x,y,z,id){
 const bottom=qcLegacyDoorBottom(x,y,z,id),mateY=y===bottom?y+1:y-1,mate=get(x,mateY,z);
 if(mate===id)return mateY;
 const village=qcVillageDoorway(x,y,z,id);
 return village&&(mate===village.base||mate===DOOR_OPEN.get(village.base))?mateY:null;
}
function boxes(x,y,z,id){
 if(id===QC_VILLAGE_BELL)return qcVillageBellModel(x,y,z).shape;
 if(id===QC_GRINDSTONE)return qcGrindstoneModels[qcTorchMount(x,y,z)]||qcGrindstoneModels[0];
 const track=typeof qcTransportBoxes==="function"?qcTransportBoxes(x,y,z,id):null;if(track)return track;
 const redstone=qcRSBoxes(x,y,z,id);if(redstone)return redstone;
 const decor=typeof qcDecorShape==='function'?qcDecorShape(id,x,y,z):null;if(decor)return decor;
 if(qcIsPickle(id))return qcPickleModel(id);
 const coral=QC_CORAL.get(id);if(coral?.form)return coral.shape;
 if(qcTurtleEggCount(id))return qcTurtleEggBoxes.slice(0,qcTurtleEggCount(id));
 if(id===QC_CHORUS_FLOWER)return qcChorusFlowerBox;
 if(id===208)return qcChorusBoxes(x,y,z);
 if(qcCakeBlock(id))return [[1+(id-QC_CAKE)*2,0,1,15,7,15]];
 if(id===QC_CAULDRON)return qcCauldronBoxes;
 if(qcCompostBlock(id))return qcCompostModels[id-QC_COMPOSTER];
 if(QC_PANEL_FORMS.has(id))return [QC_PANEL_FORMS.get(id).shape];
 if(QC_SIGN_FORMS.has(id))return QC_SIGN_FORMS.get(id).boxes;
 if(id===52||id===QC_DIRT_PATH)return [[0,0,0,16,15,16]];
 if(qcCrop(id))return [[1,0,1,15,QC_WHEAT_HEIGHT[qcCropInfo(id).stage],15]];
 if(id===QC_LILY_PAD)return [[1,0,1,15,1,15]];
 if(qcLadders.has(id))return qcLadderModels[qcTorchMount(x,y,z)]??qcLadderBars;
 if(qcAnyTorch(id)){const mount=qcTorchMount(x,y,z);if(mount)return qcTorchWallBoxes(id,mount)}
 if(qcForgeParts.has(id))return qcForgeParts.get(id);
 if(id===QC_STRING){
  const below=get(x,y-1,z);
  if(below===77||below===102)return [[4,.05,7.8,12,.29,8.2],[7.8,.05,4,8.2,.29,12]];
  return [[0,13,7,16,14,9]];
 }
 if(qcStairs.has(id))return qcStairBoxes(qcStairs.get(id),x,y,z);
  if(qcWalls.has(id))return qcConnectedWall(x,y,z);
 if(id===QC_DRAGON_EGG)return[[5,0,5,11,2,11],[3,2,3,13,8,13],[4,8,4,12,12,12],[6,12,6,10,14,10]];
 if(id===489)return qcChestHeldParts(id);
 if(qcJoinedChestId(id))return qcChestModelParts(id,x,y,z);
 if(QC_PANE_IDS.has(id))return qcPaneParts(x,y,z);
 if(QC_LANTERNS.has(id)){const mount=qcTorchMount(x,y,z);if(mount>=1&&mount<=4)return qcWallLanternBoxes[mount]}
 if(id===222||id===224)return [[4,0,4,12,9,12],[6,9,6,10,11,10]];
 if(id===223||id===225)return [[4,4,4,12,13,12],[7,13,7,9,16,9]];
 if(id===231||id===239)return[[0,0,6,16,16,10]];
 if(id===232)return[[6,0,0,10,16,16]];
 if(id===233||id===234)return[[0,0,0,16,13,16]];
 if(QC_PORTAL_BLOCKS.has(id))return[[0,0,0,16,2,16]];
 if(isSnowLayer(id))return[[0,0,0,16,snowDepth(id)*2,16]];
 if(isLava(id))return[[0,0,0,16,lavaHeight(x,y,z),16]];
 if(qcIsTorch(id))return[[7,0,7,9,10,9]];
 if(QC_CARPETS.has(id))return[[0,0,0,16,1,16]];
 if(QC_SPIKES.has(id))return qcSpikeBoxes(id,x,y,z);
 if(qcAmethystCluster(id))return QC_AMETHYST_BOXES[qcAmethystFacing(id)];
 if(SLAB_VARIANTS.has(id)){const top=SLAB_VARIANTS.get(id).top;return[[0,top?8:0,0,16,top?16:8,16]]}
 if(qcCampfireId(id))return qcCampfireBoxes(id);
 if(id===48||id===116)return[[0,0,0,16,9,16]];
 if(id===QC15_LECTERN){
  const parts=[[1,0,1,15,2,15],[6,2,6,10,12,10],[1,12,2,15,14,14]];
  if(inside(x,y,z)&&qc15Lecterns.has(idx(x,y,z)))parts.push([2.6,14,3.5,13.4,14.65,12.5,qc15LecternWood[1]],[3,14.65,4,13,16,12,qc15LecternPages]);
  return parts;
 }
 if(id===49)return[[0,0,0,16,8,16],[0,8,8,16,16,16]];
 const full=(a,b,level=y)=>{const n=get(a,level,b);return !soft(n)&&!SHAPED.has(n)};
 if(FENCE.has(id)){
  const o=[[6,0,6,10,16,10]],link=(a,b)=>qcWallLink(x,y,z,a-x,b-z);
  for(const h of [6,12]){
   if(link(x-1,z))o.push([0,h,7,6,h+3,9]);if(link(x+1,z))o.push([10,h,7,16,h+3,9]);
   if(link(x,z-1))o.push([7,h,0,9,h+3,6]);if(link(x,z+1))o.push([7,h,10,9,h+3,16]);
  }
  return o;
 }
 if(QC_BAMBOO_GATE_FORMS.has(id))return qcBambooGateBoxes(id);
 if(GATE.has(id))return[[0,5,7,16,15,9]];
 if(OPEN_GATE.has(id))return[[0,5,7,2,15,16],[14,5,7,16,15,16]];
 if(DOOR.has(id)){
  const open=OPEN_DOOR.has(id),facing=qcLegacyDoorFacing(x,y,z,id),door=qcVillageDoorway(x,y,z,id);
  if(facing!==null)return [qcPanelBox(facing)];
  if(door)return [open?(door.entry>0?[0,0,0,3,16,16]:[13,0,0,16,16,16]):
   (door.entry>0?[0,0,13,16,16,16]:[0,0,0,16,16,3])];
  const bottom=qcLegacyDoorBottom(x,y,z,id);
  const ax=full(x-1,z,bottom)||full(x+1,z,bottom)||full(x-1,z,bottom+1)||full(x+1,z,bottom+1);
  return[open?(ax?[0,0,0,3,16,16]:[0,0,0,16,16,3]):(ax?[0,0,6,16,16,9]:[6,0,0,9,16,16])];
 }
 return[[0,0,0,16,16,16]];
}

/* H is the exclusive upper boundary. Keep generator 22–24 cell keys (+128 included). */
const C=16;
const QC_OVERWORLD_MIN_Y=-32,QC_TALL_GENERATOR=22,QC_CONNECTED_CAVE_GENERATOR=23,QC_VILLAGE_PATH_GENERATOR=24,QC_OVERWORLD_192_GENERATOR=25,QC_UPPER_CAVE_GENERATOR=26;
let N=96,H=48,MIN_Y=0,CHUNKS=N/C;
const qcTallOverworld=(version=generatorVersion,dim=qcDimName)=>dim==='overworld'&&version>=QC_TALL_GENERATOR;
const qcDimensionMinY=(dim,version=generatorVersion)=>dim==='overworld'?(qcTallOverworld(version,dim)?-64:QC_OVERWORLD_MIN_Y):0;
const qcDimensionHeight=(dim,version=generatorVersion)=>qcTallOverworld(version,dim)?(version>=QC_OVERWORLD_192_GENERATOR?128:129):version>=4?64:48;
const qcSeaLevel=()=>qcTallOverworld()?63:17;
const qcConnectedCaves=()=>qcDimName==='overworld'&&generatorVersion>=QC_CONNECTED_CAVE_GENERATOR;
// New saves use an exclusive sea plane; v22 keeps its historical top source at Y63.
const qcOceanTopY=()=>qcSeaLevel()-(qcConnectedCaves()?1:0);
const qcOverworldReliefShift=()=>worldConfig.type==='flat'?0:qcSeaLevel()-17;
const qcDataLength=()=>N*N*(H-MIN_Y);
const QC_CURRENT_GENERATOR=QC_UPPER_CAVE_GENERATOR;
function qcGeneratorForSave(s){
 if(!s||s.generatorVersion===QC_CURRENT_GENERATOR)return QC_CURRENT_GENERATOR;
 if(s.generatorVersion===QC_OVERWORLD_192_GENERATOR)return QC_OVERWORLD_192_GENERATOR;
 if(s.generatorVersion===QC_VILLAGE_PATH_GENERATOR)return QC_VILLAGE_PATH_GENERATOR;
 if(s.generatorVersion===23)return 23;
 if(s.generatorVersion===22)return 22;
 if(s.generatorVersion===21)return 21;
 if(s.generatorVersion===20)return 20;
 if(s.generatorVersion===19)return 19;
 if(s.generatorVersion===18)return 18;
 if(s.generatorVersion===17)return 17;
 if(s.generatorVersion===16)return 16;
 if(s.generatorVersion===15)return 15;
 if(s.generatorVersion===14)return 14;
 if(s.generatorVersion===13)return 13;
 if(s.generatorVersion===12)return 12;
 if(s.generatorVersion===11)return 11;
 if(s.generatorVersion===10)return 10;
 if(s.generatorVersion===9)return 9;
 if(s.generatorVersion===8)return 8;
 if(s.generatorVersion===7)return 7;
 if(s.generatorVersion===6)return 6;
 if(s.generatorVersion===5)return 5;
 if(s.generatorVersion===4)return 4;
 if(s.generatorVersion===3)return 3;
 return s.generatorVersion===1||!s.v||s.v==='1.0.8'?1:2;
}
function qcClearWorldChunkMeshes(){
 // Chunks own geometry, but share the atlas materials.
 for(const group of chunks)if(group)for(const mesh of group){mesh.removeFromParent();mesh.geometry.dispose()}
 chunks.length=0;renderer.renderLists.dispose();
}
function qcWorldSize(version){
 const width=version>=4?128:96,height=qcDimensionHeight(qcDimName,version),minY=qcDimensionMinY(qcDimName,version);
 if(N===width&&H===height&&MIN_Y===minY)return;
 qcClearWorldChunkMeshes();N=width;H=height;MIN_Y=minY;CHUNKS=N/C;
}
let data,seed=0,edits={},dirty=false,hasStarted=false,worldLoaded=false,gameMode='survival',isNight=false;
let worldConfig={type:'normal',biome:'Plains'},generatorVersion=3;
let gamerules={keepInventory:false,randomTickSpeed:1,doFireTick:true,doDaylightCycle:true,doWeatherCycle:true,mobGriefing:true,tntGriefing:true};
const P={x:N/2,y:25,z:N/2,vx:0,vy:0,vz:0,yaw:0,pitch:-.2,ground:false,fly:false,hp:20,hg:20,inv:{}};
// Preserve the original nonnegative cell keys (edits, linked storage, signs,
// light indexes, and deterministic loot). Append the negative layers after them.
const idx=(x,y,z)=>y<MIN_Y||y>=H?-1:x+N*(z+N*(y<0?H+y-MIN_Y:y));
const qcIndexY=k=>{const layer=Math.floor(k/N/N);return layer<H?layer:layer-H+MIN_Y};
const qcBlockBelowKey=k=>{
 const y=qcIndexY(k);
 return y<=MIN_Y?-1:y===0?idx(k%N,-1,Math.floor(k/N)%N):k-N*N;
};
const inside=(x,y,z)=>Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(z)&&x>=0&&x<N&&z>=0&&z<N&&y>=MIN_Y&&y<H;
const get=(x,y,z)=>inside(x,y,z)?data[idx(x,y,z)]:0;

const BIOMES=['Plains','Jungle','Swamp','Winter','Desert','Ocean'];
const qcIsOceanBiome=b=>b==='Ocean'||b==='Warm Ocean';
let qcWarmOceansEnabled=false,qcSparseCaveLavaEnabled=false,qcDirtPocketsEnabled=false,qcFancyOakEnabled=false,qcMountainOresEnabled=false,qcDeepPowderEnabled=false;
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
function climateAt(x,z){
 const s1=seed%100,s2=(seed>>4)%100;
 let b=Math.sin((x+s1)/28)*Math.cos((z+s2)/28),v=Math.sin((x+z)/13)*Math.cos((x-z)/17);
 if(generatorVersion>=3){
  b+=.045*Math.sin((x+s2)/5.5)*Math.cos((z+s1)/6.5)+.019*Math.sin((x+z+s1)/2.6);
  v+=.07*Math.sin((x+s1)/7)*Math.cos((z-s2)/7);
 }
 return [b,v];
}
function qcMountainWeight(x,z,c=climateAt(x,z)[0]){
 if(generatorVersion<4||worldConfig.type==='flat')return 0;
 if(worldConfig.type==='biome')return +(worldConfig.biome==='Mountains');
 const ox=seed%119,oz=(seed>>>6)%131;
 const range=Math.sin((x+ox)/21)*Math.cos((z-oz)/20)+.21*Math.sin((x-z+ox)/11);
 return smooth(.20,.62,range)*smooth(-.40,-.14,c);
}
function qcTaigaWeight(x,z,b=climateAt(x,z)[0]){
 if(generatorVersion<4||worldConfig.type==='flat')return 0;
 if(worldConfig.type==='biome')return +(worldConfig.biome==='Taiga');
 const ox=(seed>>>7)%131,oz=(seed>>>12)%137;
 const forest=Math.cos((x-ox)/21)*Math.sin((z+oz)/22)+.2*Math.sin((x-z+ox)/13);
 const temperate=smooth(-.4,-.17,b)*(1-smooth(.055,.24,b));
 const cool=smooth(.235,.44,b)*.85;
 return smooth(.30,.67,forest)*Math.max(temperate,cool)*(1-qcMountainWeight(x,z,b)*.84);
}
function qcWarmOceanHeat(x,z){
 const a=seed%137,b=(seed>>>7)%131;
 return .59*Math.sin((x+a)/19)+.38*Math.cos((z-b)/22)+.19*Math.sin((x+z+a+b)/13);
}
function qcWarmOceanWeight(x,z){
 if(!qcWarmOceansEnabled||worldConfig.type==='flat'||qcDimension()!=='overworld')return 0;
 if(worldConfig.type==='biome')return +(worldConfig.biome==='Warm Ocean');
 const g=climateAt(x,z)[0];
 return (1-smooth(-.39,-.24,g))*smooth(-.06,.32,qcWarmOceanHeat(x,z))*(1-smooth(.42,.63,qcMountainWeight(x,z,g)))*(1-smooth(.43,.64,qcTaigaWeight(x,z,g)));
}
function getBiome(x,z){
 if(qcDimension()!=='overworld')return qcDimensionBiome(x,z);
 if(worldConfig.type==='flat')return 'Plains';
 if(worldConfig.type==='biome')return worldConfig.biome;
 const [b,v]=climateAt(x,z);
 if(qcMountainWeight(x,z,b)>.55)return 'Mountains';
 if(qcTaigaWeight(x,z,b)>.54)return 'Taiga';
 return b<-.3?(qcWarmOceansEnabled&&qcWarmOceanHeat(x,z)>.12?'Warm Ocean':'Ocean'):b>.32?'Winter':b>.05?'Desert':generatorVersion===1?'Plains':v>.40?'Jungle':v<-.40?'Swamp':'Plains';
}
function biomeWeights(x,z){
 if(qcDimension()!=='overworld')return [1,0,0,0,0,0];
 if(worldConfig.type!=='normal'){const bm=getBiome(x,z);return bm==='Mountains'?[.72,0,0,.28,0,0]:bm==='Taiga'?[.86,0,0,.14,0,0]:BIOMES.map(n=>+(n===(qcIsOceanBiome(bm)?'Ocean':bm)))}
 const [b,v]=climateAt(x,z),o=1-smooth(-.39,-.21,b),hot=smooth(-.045,.145,b),cold=smooth(.23,.41,b),land=1-o-hot;
 const j=generatorVersion===1?0:smooth(.24,.56,v),s=generatorVersion===1?0:1-smooth(-.56,-.24,v);
 return [land*(1-j-s),land*j,land*s,cold,hot-cold,o];
}
const QC_CAVE_NAMES=['Cave','Moss','Dripstone','Ice','Sulfur','Dark'];
function qcCaveRandom(x,y,z){
 let n=(Math.imul(x+307,0x1f123bb5)^Math.imul(y+103,0x5f356495)^Math.imul(z+733,0x6c50b47c)^seed)>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
function qcCaveProvince(x,z){
 const xi=Math.floor(x/26),zi=Math.floor(z/26);
 let best=Infinity,type=0;
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
  const a=xi+dx,b=zi+dz,px=a*26+6+qcCaveRandom(a,1,b)*14,pz=b*26+6+qcCaveRandom(a,2,b)*14;
  const distance=(x-px)**2+(z-pz)**2;
  if(distance<best){best=distance;type=((a*2+b*3+Math.floor(a/2)+Math.floor(b/2)+seed%6)%6+6)%6}
 }
 return type;
}
const qcIsCrypt=(x,y,z)=>{if(!qcStructuresEnabled())return false;const p=qcGateSite('sift');return y<=p[1]+7&&Math.abs(x-p[0])<=9&&Math.abs(z-p[2])<=7};
function qcLayerPassage(x,y,z){
 const ox=seed%59,oz=(seed>>>8)%71;
 const wave=Math.sin((x+ox)*.13)*Math.cos((z-oz)*.14);
 const vein=Math.sin((z+oz)*.19+Math.sin((x+y+ox)*.12)*1.6);
 const depth=12+wave*8+Math.sin((x+z+oz)*.17)*3;
 const rim=Math.sin((x-oz)*.10+Math.cos((z-y+ox)*.13));
 return Math.abs(vein)<.20&&Math.abs(y-depth)<2.15 ||
  y<7&&wave>.32&&Math.abs(rim)<.27 ||
  y>=18&&Math.abs(rim)<.16&&Math.abs(y-(22+wave*5))<2.05;
}
function qcCaveTypeAt(x,y,z,province){
 if(y<0)return qcIsCrypt(x,y,z)?5:(y<-17?[5,0,2,3,4,5]:[0,1,2,3,4,0])[province];
 if(generatorVersion>=5){
  if(qcIsCrypt(x,y,z))return 5;
  const phase=(seed>>>6)%173;
  const wobble=Math.sin((x+phase)/10.2)*1.8+Math.cos((z-phase)/9.8)*1.7;
  const depth=y+wobble;
  if(depth<7)return (province===5||province===0)&&depth<5?5:4;
  if(depth<12)return province===4?4:province===0?0:2;
  if(depth<18)return province===3?3:province===1||province===5?1:province===2?2:0;
  const [temperature]=climateAt(x,z);
  return province===3||temperature>.245||qcMountainWeight(x,z,temperature)>.65&&y>25?3:province===2?2:province===0||province===4?0:1;
 }
 if(qcIsCrypt(x,y,z))return 5;
 return province===5&&y>16?0:province;
}
function qcCaveAt(x,y,z){return QC_CAVE_NAMES[qcCaveTypeAt(x,y,z,qcCaveProvince(x,z))]}
const QC_DRIPSTONE_GENERATOR=14;
const qcDripstoneCluster=(x,y,z)=>qcCaveRandom(x>>2,(y>>2)+8353,z>>2)>.64;
function* qcDressCaves(heights){
 const natural=data.slice(),tileByType=[3,211,23,214,215,217],denseDripstone=generatorVersion>=QC_DRIPSTONE_GENERATOR;
 const canCoat=id=>id===3||id===23||id===2||id===64;
 for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
  if(z===2&&x%4==2)yield;
  const deep=heights[x+N*z]-5,province=qcCaveProvince(x,z);
  for(let y=2;y<deep;y++){
   const k=idx(x,y,z),id=natural[k];
   if(id===0){
    const t=qcCaveTypeAt(x,y,z,province);
    const below=natural[idx(x,y-1,z)],above=natural[idx(x,y+1,z)];
    const floor=canCoat(below),ceiling=canCoat(above),r=qcCaveRandom(x,y,z);
    if(floor&&t<=1&&r<(t===1?.005:.003)&&natural[idx(x,y+1,z)]===0){
     let enclosed=0;
     for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(natural[idx(x+a,y,z+b)]!==0)enclosed++;
     if(enclosed>=1)data[k]=9;
    }
    if(data[k]===0){
     if(t===1&&floor&&r<.24)data[k]=212;
     else if(t===2){
      const rich=denseDripstone&&qcDripstoneCluster(x,y,z);
      if(floor&&r<(denseDripstone?(rich?.67:.32):.16))qcNaturalSpike(x,y,z,213);
      else if(ceiling&&(denseDripstone?qcCaveRandom(x,y+8357,z)<(rich?.66:.32):r>.85))qcNaturalSpike(x,y,z,218);
     }
     else if(t===3&&ceiling&&r>.88)qcNaturalSpike(x,y,z,219);
     else if(t===3&&floor&&r<.11)qcNaturalSpike(x,y,z,1592);
     else if(t===4&&floor&&r<.13)qcNaturalSpike(x,y,z,216);
     else if(t===4&&ceiling&&r>.88)qcNaturalSpike(x,y,z,1591);
    }
    continue;
   }
   if(!canCoat(id)||data[k]===QC_DRIPSTONE_BLOCK)continue;
   const adjacent=natural[idx(x-1,y,z)]===0||natural[idx(x+1,y,z)]===0||
    natural[idx(x,y,z-1)]===0||natural[idx(x,y,z+1)]===0||
    natural[idx(x,y-1,z)]===0||natural[idx(x,y+1,z)]===0;
   if(!adjacent)continue;
   const t=qcCaveTypeAt(x,y,z,province);if(!t)continue;
   const coat=qcCaveRandom(x,y,z);
   if(t===2&&denseDripstone){
    if(coat<(qcDripstoneCluster(x,y,z)?.86:.49))data[k]=QC_DRIPSTONE_BLOCK;
   }else if(t===3){
    const patch=qcCaveRandom(x>>1,y>>1,z>>1);
    if(patch<(qcSparseCaveLavaEnabled?.29:.14))data[k]=226;
    else if(patch<(qcSparseCaveLavaEnabled?.55:.41))data[k]=56;
    else if(coat<.82)data[k]=214;
   }else if(coat<[0,.75,.76,.82,.83,.91][t])data[k]=tileByType[t];
  }
 }
}
const QC_DUNGEON_BRICKS=[460,461,462];
function qcCaveFeatureClear(x,z,r){
 return ['end','sift'].every(target=>{
  const [gx,,gz]=qcGateSite(target);
  return Math.hypot(x-gx,z-gz)>r+17;
 });
}
const QC_CLAY=466,qcAxolotlPools=[];
const QC_AZALEA=556;
function qcCopperVeins(heights){
 const ore=469,tall=qcTallOverworld(),ceiling=tall?56:32,steps=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 const stone=id=>id===3||id===23;
 const good=(x,y,z)=>inside(x,y,z)&&y>=5&&y<=ceiling&&y<heights[x+N*z]-3&&stone(get(x,y,z));
 for(let x=2;x<N-2;x+=2)for(let z=2;z<N-2;z+=2){
  for(let y=6;y<=Math.min(ceiling-1,heights[x+N*z]-4);y+=2){
   const xx=x+(qcCaveRandom(x,y+235,z)>.48?1:0),zz=z+(qcCaveRandom(x,y+236,z)>.48?1:0);
   if(!good(xx,y,zz))continue;
   const exposed=steps.some(([a,b,c])=>!get(xx+a,y+b,zz+c));
   const q=qcCaveRandom(xx,y+237,zz),depth=tall?.48+.57*Math.max(0,1-Math.abs(y-31)/26):y<11||y>25?.65:1.15;
   if(q>(exposed?.035:.017)*depth)continue;
   const pending=[[xx,y,zz]],wanted=3+Math.floor(qcCaveRandom(xx,y+238,zz)*5),done=new Set();
   for(let k=0;pending.length&&done.size<wanted&&k<48;k++){
    const [a,b,c]=pending.shift(),index=idx(a,b,c);
    if(done.has(index)||!good(a,b,c)||Math.abs(a-xx)+Math.abs(b-y)+Math.abs(c-zz)>3)continue;
    done.add(index);data[index]=ore;
    const rotate=Math.floor(qcCaveRandom(a,b+239,c)*6);
    for(let j=0;j<6;j++){
     const [dx,dy,dz]=steps[(j+rotate)%6];
     if(qcCaveRandom(a+dx,b+dy+240,c+dz)<.77)pending.push([a+dx,b+dy,c+dz]);
    }
   }
  }
 }
}
function qcAzaleas(heights){
 for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
  let province=-1;
  for(let y=7;y<=Math.min(27,heights[x+N*z]-5);y++){
   if(get(x,y,z)||get(x,y-1,z)!==211||get(x,y+1,z)||qcCaveRandom(x,y+221,z)>=(generatorVersion>=6?.24:.095))continue;
   if(province<0)province=qcCaveProvince(x,z);
   if(qcCaveTypeAt(x,y,z,province)===1)data[idx(x,y,z)]=generatorVersion>=12&&qcCaveRandom(x,y+8126,z)<.43?QC_AZALEA_GREEN:QC_AZALEA;
  }
 }
}
function qcSurfaceClay(heights,waterLevel){
 const sediment=new Set([2,5,64,106,235]);
 for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++){
  const y=heights[x+N*z],rock=get(x,y,z);
  if(y>=waterLevel||!isWater(get(x,y+1,z))||!sediment.has(rock))continue;
  const bed=Math.sin((x+seed%349)/4.2)*Math.cos((z+(seed>>>7)%131)/5.8);
  if(bed+qcCaveRandom(x,202,z)*.19>.72){
   data[idx(x,y,z)]=QC_CLAY;
   if(y>3&&bed>.92&&sediment.has(get(x,y-1,z)))data[idx(x,y-1,z)]=QC_CLAY;
  }
 }
}
function qcMossPools(heights,rooms){
 const clayFloor=new Set([3,23,64,211]),anchors=[],lush=generatorVersion>=6,cap=lush?14:7;
 for(let pass=0;pass<2&&anchors.length<cap;pass++)for(let i=0;i<(lush?14500:7200)&&anchors.length<cap;i++){
  const x=4+Math.floor(qcCaveRandom(i,208,19)*(N-8)),z=4+Math.floor(qcCaveRandom(i,209,23)*(N-8));
  const top=Math.min(29,heights[x+N*z]-3);
  if(top<8||!qcCaveFeatureClear(x,z,0)||rooms.some(([a,,b])=>Math.hypot(x-a,z-b)<14)||anchors.some(([a,,b])=>Math.hypot(x-a,z-b)<(lush?8:15)))continue;
  const y=8+Math.floor(qcCaveRandom(i,210,29)*(top-7)),height=2,province=qcCaveProvince(x,z);
  if(qcCaveTypeAt(x,y,z,province)!==1||qcCaveTypeAt(x,y-1,z,province)!==1)continue;
  const width=pass===0?(lush&&qcCaveRandom(i,219,31)>.62?3:2):1;
  let good=true,open=0;
  for(let dx=-1;dx<=width&&good;dx++)for(let dz=-1;dz<=height&&good;dz++){
   const a=x+dx,b=z+dz,interior=dx>=0&&dx<width&&dz>=0&&dz<height,lower=get(a,y-1,b),floor=get(a,y-2,b);
   if(!(lower===0||clayFloor.has(lower)))good=false;
   if(interior){
    const above=get(a,y,b),roof=get(a,y+1,b);
    if(!above&&!roof)open++;
    if(y+3>=heights[a+N*b]||qcCaveAt(a,y-1,b)!=='Moss'||!(floor===0||clayFloor.has(floor))||!(above===0||above===212||clayFloor.has(above))||!(roof===0||clayFloor.has(roof)))good=false;
   }
  }
  if(!good||open===0)continue;
  anchors.push([x,y,z]);
  for(let dx=-1;dx<=width;dx++)for(let dz=-1;dz<=height;dz++){
   if((dx<0||dx===width||dz<0||dz===height)&&!get(x+dx,y-1,z+dz))data[idx(x+dx,y-1,z+dz)]=211;
  }
  for(let dx=0;dx<width;dx++)for(let dz=0;dz<height;dz++){
   const a=x+dx,b=z+dz;
   data[idx(a,y-2,b)]=QC_CLAY;
   data[idx(a,y-1,b)]=9;
   data[idx(a,y,b)]=data[idx(a,y+1,b)]=0;
   qcAxolotlPools.push([a+.5,y-.7,b+.5]);
  }
 }
}
function qcSulfurPools(heights,rooms){
 const basinStone=new Set([3,23,64,215]),pools=[];
 // Excavate shallow basins only in existing, sheltered sulfur galleries.
 for(const [width,depth] of [[2,2],[2,1],[1,1]]){
  for(let i=0;i<9500&&pools.length<10;i++){
   const x=3+Math.floor(qcCaveRandom(i,2611,3)*(N-7)),z=3+Math.floor(qcCaveRandom(i,2612,7)*(N-7));
   const y=2+Math.floor(qcCaveRandom(i,2613,11)*10);
   if(y+5>=heights[x+N*z]||get(x,y+1,z)!==0||!basinStone.has(get(x,y,z))||qcCaveAt(x,y,z)!=='Sulfur'||
    pools.some(([a,b,c])=>Math.hypot(a-x,(b-y)*1.6,c-z)<9)||!qcCaveFeatureClear(x,z,2)||
    rooms.some(([a,b,c])=>Math.hypot(a-x,(b-y)*1.6,c-z)<9))continue;
   let fits=true;
   for(let a=-1;a<=width&&fits;a++)for(let b=-1;b<=depth&&fits;b++){
    const u=x+a,v=z+b,interior=a>=0&&a<width&&b>=0&&b<depth;
    if(!basinStone.has(get(u,y,v)))fits=false;
    else if(interior&&(!basinStone.has(get(u,y-1,v))||get(u,y+1,v)!==0||get(u,y+2,v)!==0||
        y+5>=heights[u+N*v]||qcCaveAt(u,y,v)!=='Sulfur'))fits=false;
    else if(isLava(get(u,y+1,v)))fits=false;
   }
   if(!fits)continue;
   pools.push([x,y,z]);
   for(let a=0;a<width;a++)for(let b=0;b<depth;b++){
    data[idx(x+a,y-1,z+b)]=215;
    data[idx(x+a,y,z+b)]=9;
   }
  }
 }
}
// Add small, sealed ponds to finished terrain; keep the legacy sulfur pools and ore veins.
const qcSulfurBasinFloor=new Set([3,23,64,215,7900]);
const qcSulfurBasinShapes=[
 [[0,0],[1,0],[0,1],[1,1]],
 [[0,0],[1,0],[0,1]],
 [[0,0],[1,0]],
 [[0,0],[0,1]],
 [[0,0]]
];
function qcTrySulfurBasin(x,y,z,cells){
 for(const [dx,dz] of cells){
  const a=x+dx,b=z+dz;
  if(!qcSulfurBasinFloor.has(get(a,y,b))||!qcSulfurBasinFloor.has(get(a,y-1,b))||
     get(a,y+1,b)||get(a,y+2,b)||hasSky(a,y+2,b)||
     qcCaveAt(a,y,b)!=='Sulfur'||qcCaveAt(a,y+1,b)!=='Sulfur')return false;
  for(let h=-1;h<=2;h++)if(Object.hasOwn(edits,idx(a,y+h,b)))return false;
  // A natural rock lip keeps source water inside and away from lava or other galleries.
  for(const [u,v] of horizontal){
   const c=a+u,d=b+v;
   if(!qcSulfurBasinFloor.has(get(c,y,d))||isLava(get(c,y+1,d))||
      Object.hasOwn(edits,idx(c,y,d))||Object.hasOwn(edits,idx(c,y+1,d)))return false;
  }
 }
 for(const [dx,dz] of cells){
  data[idx(x+dx,y-1,z+dz)]=215;
  data[idx(x+dx,y,z+dz)]=9;
 }
 return true;
}
function* qcSupplementalSulfurPools(){
 if(qcDimName!=='overworld'||generatorVersion<10||worldConfig.type==='flat')return;
 const pools=[],hasGates=qcStructuresEnabled();
 const bands=[[2,13,15,20161]];
 if(MIN_Y<=-16)bands.push([MIN_Y+5,-2,13,20213]);
 for(const [bottom,top,cap,salt] of bands){
  let made=0;
  for(let i=0;i<12500&&made<cap;i++){
   if(i%400===0)yield;
   const x=3+Math.floor(qcCaveRandom(i,salt,17)*(N-7)),z=3+Math.floor(qcCaveRandom(i,salt+1,21)*(N-7));
   const y=bottom+Math.floor(qcCaveRandom(i,salt+2,29)*(top-bottom+1));
   if(!qcSulfurBasinFloor.has(get(x,y,z))||get(x,y+1,z)||get(x,y+2,z))continue;
   const province=qcCaveProvince(x,z);
   if(qcCaveTypeAt(x,y,z,province)!==4||hasGates&&!qcCaveFeatureClear(x,z,3)||
      pools.some(([a,b,c])=>(x-a)**2+(z-c)**2+4*(y-b)**2<36))continue;
   const roll=qcCaveRandom(i,salt+3,37),shape=qcSulfurBasinShapes[Math.floor(roll*5)];
   if(qcTrySulfurBasin(x,y,z,shape)||shape.length>2&&qcTrySulfurBasin(x,y,z,qcSulfurBasinShapes[2])){
    pools.push([x,y,z]);made++;
   }
  }
 }
}

function qcCaveBerryVines(heights){
 for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
  let province=-1;
  for(let y=Math.min(32,heights[x+N*z]-5);y>=9;y--){
   if(get(x,y,z)||get(x,y+1,z)!==211||qcCaveRandom(x,y+449,z)>=.17)continue;
   if(province<0)province=qcCaveProvince(x,z);
   if(qcCaveTypeAt(x,y,z,province)!==1)continue;
   const rank=qcCaveRandom(x,y+463,z),want=2+(rank>.8?1:0);
   if(get(x,y-1,z)||get(x,y-2,z)||get(x,y-3,z))continue;
   for(let d=0;d<want&&!get(x,y-d,z)&&!get(x,y-d-1,z)&&!isWater(get(x,y-d-2,z));d++){
    if(qcCaveTypeAt(x,y-d,z,province)!==1)break;
    data[idx(x,y-d,z)]=QC_BERRY_VINE;
   }
  }
 }
}
function qcLavaNearMoss(x,y,z){
 for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)
  if(Math.abs(dx)+Math.abs(dz)<=3&&qcCaveAt(x+dx,y,z+dz)==='Moss')return true;
 return false;
}
function qcCaveLava(heights){
 const openings=[[1,0],[-1,0],[0,1],[0,-1]];
 for(let x=3;x<N-3;x++)for(let z=3;z<N-3;z++){
  if(!qcCaveFeatureClear(x,z,2))continue;
  for(let y=3;y<=Math.min(10,heights[x+N*z]-7);y++){
   if(get(x,y,z)!==0||get(x,y+1,z)!==0||get(x,y-1,z)===0||isWater(get(x,y-1,z)))continue;
   const score=qcCaveRandom(x,y+110,z);
   if(score>(y<6?.014:.005)||generatorVersion>=6&&qcLavaNearMoss(x,y,z))continue;
   const alcove=openings.filter(([a,b])=>(generatorVersion<6||!qcLavaNearMoss(x+a,y,z+b))&&get(x+a,y,z)===0&&get(x+a,y-1,z)!==0&&!isWater(get(x+a,y-1,z)));
   if(!alcove.length||openings.some(([a,b])=>[9,34,87,216].includes(get(x+a,y,z))))continue;
   data[idx(x,y,z)]=87;
   if(y<6&&score<.006){
    const [a,b]=alcove[0];data[idx(x+a,y,z+b)]=87;
   }
  }
 }
}
function qcDressDungeonWebs(x,y,z,a,b){
 // Upper inside corners leave the center spawner, floor, entrance and chests accessible.
 for(let i=0;i<4;i++){
  if(i>=2&&qcCaveRandom(x,y+331+i,z)>=.66)continue;
  const side=i%2?2:-2,depth=i<2?-2:2,px=x+depth*a+side*b,pz=z+depth*b+side*a;
  const py=y+(i<2?2:1),k=idx(px,py,pz);
  if(!get(px,py,pz)&&!Object.hasOwn(edits,k))data[k]=QC_COBWEB;
 }
}

function qcTreasureRooms(heights){
 const rooms=[],dirs=[[1,0],[-1,0],[0,1],[0,-1]],stone=new Set([3,23,64,211,214,215,217]);
 for(let n=0;n<3500&&rooms.length<6;n++){
  const x=11+Math.floor(qcCaveRandom(n,131,7)*(N-22)),z=11+Math.floor(qcCaveRandom(n,132,11)*(N-22));
  const top=Math.min(31,heights[x+N*z]-6),bottom=worldConfig.type==='biome'&&qcIsOceanBiome(worldConfig.biome)?3:6;
  if(top<=bottom||!qcCaveFeatureClear(x,z,13)||Math.hypot(x-N/2,z-N/2)<11)continue;
  const y=bottom+Math.floor(qcCaveRandom(n,133,13)*(top-bottom+1));
  if(!stone.has(get(x,y,z))||rooms.some(([a,b,c])=>Math.hypot(x-a,(y-b)*1.3,z-c)<20))continue;
  let fits=true,solid=0;
  for(let dx=-3;dx<=3&&fits;dx++)for(let dz=-3;dz<=3&&fits;dz++){
   const a=x+dx,c=z+dz;if(y+5>=heights[a+N*c]){fits=false;break}
   for(let dy=-1;dy<=3;dy++){
    const b=get(a,y+dy,c);
    if([9,34,87,167,226,227,228].includes(b)){fits=false;break}
    if(stone.has(b))solid++;
   }
  }
  if(!fits||solid<170)continue;
  let entrance=null;
  for(let length=4;length<=10&&!entrance;length++)for(const [a,b] of dirs){
   const ex=x+a*length,ez=z+b*length;
   if(!inside(ex,y,ez)||y+4>=heights[ex+N*ez]||get(ex,y,ez)||get(ex,y+1,ez))continue;
   if(!stone.has(get(ex,y-1,ez))||!dirs.some(([u,v])=>(u!==-a||v!==-b)&&!get(ex+u,y,ez+v)&&!get(ex+u,y+1,ez+v)))continue;
   let clear=true;
   for(let step=3;step<length&&clear;step++)for(let dy=-1;dy<=1;dy++){
    const px=x+a*step,pz=z+b*step,id=get(px,y+dy,pz);
    if(y+4>=heights[px+N*pz]||[9,34,87,167,226,227,228,...QC_DUNGEON_BRICKS].includes(id))clear=false;
   }
   if(clear){entrance=[a,b,length];break}
  }
  if(!entrance)continue;
  rooms.push([x,y,z]);
  for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)for(let dy=-1;dy<=3;dy++){
   const a=x+dx,b=y+dy,c=z+dz,r=qcCaveRandom(a,b+158,c);
   const wall=Math.abs(dx)===3||Math.abs(dz)===3||dy===3||dy===-1;
   data[idx(a,b,c)]=wall?(r<.31?461:r<.5?462:460):0;
  }
  const [a,b,length]=entrance;
  for(let d=3;d<length;d++){
   const px=x+a*d,pz=z+b*d;
   data[idx(px,y-1,pz)]=460;
   data[idx(px,y,pz)]=data[idx(px,y+1,pz)]=0;
  }
  data[idx(x,y,z)]=452;
  if(typeof qcGeneratedSpawner==='function')qcGeneratedSpawner(['zombie','skeleton','creeper'][Math.min(2,Math.floor(qcCaveRandom(x,y+182,z)*3))],x,y,z);
  for(const side of [-2,2]){
   const px=x-2*a+b*side,pz=z-2*b+a*side;
   data[idx(px,y,pz)]=450;
   if(typeof qcGeneratedChest==='function')qcGeneratedChest('treasure',px,y,pz);
  }
  qcDressDungeonWebs(x,y,z,a,b);
  qcRememberStructure('treasure_room',[x,y,z]);
 }
 return rooms;
}
function qcBuildGeodes(heights){
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]],placed=[];
 for(let k=0;k<1000&&placed.length<6;k++){
  const x=9+Math.floor(qcCaveRandom(k,91,3)*(N-18)),z=9+Math.floor(qcCaveRandom(k,92,6)*(N-18));
  const cover=heights[x+N*z],top=Math.min(26,cover-5);
  if(top<11||Math.hypot(x-N/2,z-N/2)<7)continue;
  const y=7+Math.floor(qcCaveRandom(k,93,11)*(top-6));
  if(qcIsCrypt(x,y,z)||Math.hypot(x-N*.29,z-N*.69)<16||Math.hypot(x-N*.75,z-N*.55)<14)continue;
  if(placed.some(([a,b,c])=>Math.hypot(x-a,y-b,z-c)<15)||![3,23,64,211,214,215,217].includes(get(x,y,z)))continue;
  const r=3.7+qcCaveRandom(x,y,z)*1.20;
  let exit=null;
  for(let length=Math.ceil(r)+1;length<=9&&!exit;length++)for(const [dx,dz] of dirs){
   const a=x+dx*length,b=z+dz*length;
   if(inside(a,y,b)&&y<heights[a+N*b]-4&&!get(a,y,b)&&!get(a,y+1,b)){exit=[dx,dz,length];break}
  }
  if(!exit)continue;
  placed.push([x,y,z]);
  const bound=Math.ceil(r+.35);
  for(let dx=-bound;dx<=bound;dx++)for(let dz=-bound;dz<=bound;dz++)for(let dy=-bound;dy<=bound;dy++){
   const a=x+dx,b=y+dy,c=z+dz;
   if(!inside(a,b,c)||b<=1||b>=heights[a+N*c]-2)continue;
   const radius=Math.hypot(dx,dy*1.1,dz),edge=r+(qcCaveRandom(a,b,c)-.5)*.52;
   if(radius>edge+.35)continue;
   data[idx(a,b,c)]=radius>edge-.56?226:radius>edge-1.17?227:0;
  }
  let clusterCount=0;
  for(let dx=-bound+1;dx<bound;dx++)for(let dz=-bound+1;dz<bound;dz++){
   if(dx*dx+dz*dz>16)continue;
   for(let b=y-bound+2;b<=y;b++)if(!get(x+dx,b,z+dz)&&get(x+dx,b-1,z+dz)===227&&qcCaveRandom(x+dx,b,z+dz)<.57){
    data[idx(x+dx,b,z+dz)]=228;clusterCount++;break;
   }
  }
  if(clusterCount===0)for(let b=y-bound+2;b<=y;b++)if(!get(x,b,z)&&get(x,b-1,z)===227){data[idx(x,b,z)]=228;break}
  const [dx,dz,length]=exit;
  for(let n=2;n<=length;n++)for(let dy=0;dy<=1;dy++){
   const a=x+n*dx,b=z+n*dz;if(inside(a,y+dy,b))data[idx(a,y+dy,b)]=0;
  }
 }
}
const bambooSoil=id=>id===1||id===2||id===5||id===55||id===106||id===235;
const bambooSupport=id=>id===102||bambooSoil(id);
const QC14_BAMBOO_TILE=431,qc14BambooRoots=new Set();
T[102]=Array(3).fill(QC14_BAMBOO_TILE);COL[QC14_BAMBOO_TILE]='#a0a742';
{
 const tx=QC14_BAMBOO_TILE*16;
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const seam=y===0||y===8,body=x>=6&&x<=10;
  const leaf=y>=2&&y<=6&&x>=10&&x<=13&&y+Math.abs(x-11)<=8||
   y>=10&&y<=13&&x>=2&&x<=6&&y-Math.abs(x-5)>=8;
  if(seam&&x>=5&&x<=11)cx.fillStyle=x===5||x===11?'#545f29':'#768034';
  else if(body)cx.fillStyle=x===6?'#627433':x===7?'#b5b357':x===8?(y===1||y===9?'#f0d879':'#d6bf65'):x===9?'#a5a54a':'#858c38';
  else if(leaf)cx.fillStyle=(x+y)%3===1?'#9caa45':'#667c37';
  else continue;
  cx.fillRect(tx+x,y,1,1);
 }
 tex.needsUpdate=true;
}
let qc14BambooTick=0;
function qc14StepBamboo(dt){
 qc14BambooTick+=dt;if(qc14BambooTick<8||!qc14BambooRoots.size)return;
 qc14BambooTick%=8;let grown=0;
 for(const [k,x,y,z] of qcGrowthSample(qc14BambooRoots,27,36,18)){
  if(get(x,y,z)!==102||!bambooSoil(get(x,y-1,z))){qc14BambooRoots.delete(k);continue}
  let h=1;while(h<8&&get(x,y+h,z)===102)h++;
  if(h<8&&inside(x,y+h,z)&&!get(x,y+h,z)&&Math.random()<.13&&hasSky(x,y+h,z)){
   setBlock(x,y+h,z,102,true);
   if(++grown>=3)break;
  }
 }
}
function repairBamboo(){
 qc14BambooRoots.clear();qc14BambooTick=0;
 for(let y=MIN_Y+1;y<H;y++)for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const k=idx(x,y,z);
  if(data[k]!==102)continue;
  const soil=get(x,y-1,z);
  if(!bambooSupport(soil)){data[k]=0;if(edits[k]===102)edits[k]=0}
  else if(bambooSoil(soil))qc14BambooRoots.add(k);
 }
}
function generateLegacy(){
 data=new Uint16Array(qcDataLength());let a=seed;const rnd=()=>(a=a*16807%2147483647)/2147483647;
 const s1=seed%100,s2=(seed>>4)%100,s3=(seed>>8)%100;
 const biome=(x,z)=>Math.sin((x+s1)/28)*Math.cos((z+s2)/28);
 const height=(x,z)=>{
  const b=biome(x,z);
  let t=Math.max(0,Math.min(1,(b+.5)/.4));t=t*t*(3-2*t);
  const base=12+t*(7+4*Math.sin((x+s1)/9)+3.5*Math.cos((z+s2)/11));
  const detail=2*Math.sin((x+z+s3)/5)+1.5*Math.cos((x-z)/4);
  const ridge=t*Math.max(0,Math.sin((x+s2)/16)*Math.cos((z+s1)/16))*6;
  const v=base+detail+ridge,w=Math.max(0,Math.min(1,(b+.03)/.15,(.4-b)/.15));
  return Math.max(7,Math.min(H-10,Math.round(v+w*Math.max(0,18-v))));
 };
 const waterLevel=17,snowy=[];
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){
  const h=height(x,z),b=biome(x,z),q=Math.sin(x*12.9+z*78.2)*43758,bj=b+(q-Math.floor(q)-.5)*.14,winter=bj>.32,desert=bj>.05&&bj<=.32;
  for(let y=0;y<=Math.max(h,waterLevel);y++){
   if(y===0){data[idx(x,y,z)]=11;continue}
   if(y>h){
    if(winter&&y===waterLevel){data[idx(x,y,z)]=56;continue}
    data[idx(x,y,z)]=9;
    continue;
   }
   if(y>1&&y<h-2){
    const cave=Math.sin((x+s1)*.28)*Math.cos((y+s2)*.35)+Math.sin((z+s3)*.28)*Math.cos((x-y)*.25);
    if(cave>1.15){data[idx(x,y,z)]=(y<10&&rnd()<(10-y)*.04)?87:0;continue}
   }
   const patch=Math.sin(x*.25)*Math.cos(z*.25)+.45*Math.sin((x+z)*.55)+.25*Math.cos((x-z)*.7);
   let blk=y<h-3?3:h<waterLevel?(patch>.3?5:patch<-.3?64:2):(desert||h<=waterLevel+1)?5:y==h?1:2;
   if(blk===3&&y<12&&rnd()<(12-y)*.008)blk=88;
   if(blk===3&&Math.sin(x*.7+s1)*Math.cos(y*.9)*Math.sin(z*.6+s3)>.45)blk=64;
   if(y===h&&h<waterLevel&&rnd()<.18)blk=64;
   data[idx(x,y,z)]=blk;
   if(winter&&y===h)snowy.push([x,h,z]);
  }
 }
 for(let i=0;i<300;i++){
  const x=2+rnd()*(N-4)|0,z=2+rnd()*(N-4)|0,h=height(x,z),b=biome(x,z);
  if(b>.05&&b<=.32){
   if(h>waterLevel&&inside(x,h+1,z)){
    if(rnd()<.45)qcWriteNativeCactus(x,h+1,z);
    else data[idx(x,h+1,z)]=62;
   }
   continue;
  }
  if(i>=90||h<=waterLevel+1)continue;
  if(rnd()<.08&&inside(x,h+1,z))data[idx(x,h+1,z)]=rnd()<.5?43:rnd()<.4?44:rnd()<.5?45:91;
  const wood=b>.32?21:[8,19,21][i%3];
  data[idx(x,h,z)]=2;
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=3;dy<=6;dy++)
   if(Math.abs(dx)+Math.abs(dz)+Math.max(0,dy-4)*2<4&&inside(x+dx,h+dy,z+dz))data[idx(x+dx,h+dy,z+dz)]=leavesForWood(wood,b>.32);
  for(let y=1;y<=4;y++)if(inside(x,h+y,z))data[idx(x,h+y,z)]=wood;
 }
 for(const [x,h,z] of snowy)if(data[idx(x,h,z)]===1&&!data[idx(x,h+1,z)])data[idx(x,h+1,z)]=83;
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){
  const h=height(x,z);
  if(h<waterLevel-1&&rnd()<.1&&data[idx(x,h+1,z)]===9)data[idx(x,h+1,z)]=81;
 }
 for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++){
  const h=height(x,z);
  if(h<waterLevel||h>waterLevel+1||![1,2,5,64].includes(data[idx(x,h,z)])||data[idx(x,h+1,z)]||rnd()>.2)continue;
  if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>data[idx(x+a,h,z+b)]===9))for(let y=1,n=1+rnd()*3;y<=n;y++)data[idx(x,h+y,z)]=77;
 }
 for(let i=0;i<1400;i++){
  const x=rnd()*N|0,z=rnd()*N|0,h=height(x,z);
  if(data[idx(x,h,z)]===1&&!data[idx(x,h+1,z)]){const k=rnd();data[idx(x,h+1,z)]=k<.78?43:k<.89?44:45}
 }
}

/* Persistent linked voxel dimensions */
const QC_DIMENSIONS=['overworld','nether','end','sift'];
let qcDimName='overworld',qcVisits={},qcProgress={},qcPortalDelay=0,qcPortalMustLeave=false,qcPuzzle={step:0,until:0},qcHealT=0;
// Save the terrain choice per dimension so a visit never reshapes existing builds.
let qcFlatTerrain=false;
const QC_NETHER_FORT_LAYOUT=3,QC_NETHER_TERRAIN_LAYOUT=4;
const qcNetherPlacements=new WeakMap();
let qcNetherLayout=1,qcEndLayout=1;
const qcDimension=()=>qcDimName;
const qcStructuresEnabled=()=>worldConfig.structures!==false;
function qcStructuresOffMessage(){
 qcSay('Structure generation is off.','Генерация структур отключена.','Генерацію споруд вимкнено.','La generación de estructuras está desactivada.');
}
const qcDimensionLabel=()=>({overworld:'Overworld',nether:'Nether',end:'End',sift:'Sift'})[qcDimName];
const qcSay=(en,ru,uk,es)=>addChat(({en,ru,uk,es})[cfg.lang]||en);
const qcDimNumber=(x,y,z)=>{const f=Math.sin(x*12.9898+y*78.233+z*37.719+seed*.066)*43758.5453;return f-Math.floor(f)};
const qcNativeTreePlans=[],qcNativeTreeCells=new Map();
function qcOverwriteNativeTreeCell(k){
 if(generatorVersion<21)return;
 const owner=qcNativeTreeCells.get(k);
 if(owner){owner.damaged=true;qcNativeTreeCells.delete(k);}
}
const qcBuild=(x,y,z,id)=>{if(inside(x,y,z)){const k=idx(x,y,z);qcOverwriteNativeTreeCell(k);data[k]=id;}};
function qcWriteNativeTree(plan){
 const [x,y,z]=plan[0],owner={cells:[],ground:idx(x,y-1,z),damaged:false};
 if(!inside(x,y-1,z)||plan.some(([a,b,c],i)=>!inside(a,b,c)||(get(a,b,c)!==0&&(i!==0||![43,44,45,91].includes(get(a,b,c))))))return false;
 for(const [a,b,c,id,axis] of plan){const k=idx(a,b,c);data[k]=id;owner.cells.push([k,id]);qcNativeTreeCells.set(k,owner);if(axis)qcNativeOakAxes.set(k,axis)}
 qcNativeTreePlans.push(owner);return true;
}
function qcRemoveClippedNativeTrees(){
 for(const tree of qcNativeTreePlans){
  if(!tree.damaged&&!tree.cells.some(([k,id])=>data[k]!==id)&&(qcTerrainNativeTop.has(data[tree.ground])||data[tree.ground]===QC_ROOTED_DIRT||data[tree.ground]===QC_COARSE_DIRT))continue;
  tree.removed=true;
  for(const [k,id] of tree.cells){
   if(qcNativeTreeCells.get(k)!==tree)continue;
   if(data[k]===id)data[k]=0;
   qcNativeOakAxes.delete(k);
  }
 }
 qcNativeTreePlans.length=0;qcNativeTreeCells.clear();
}
/* Deterministic, save-preserving portal entrances. */
let qcGateLayouts={},qcLastEye=-Infinity;
const qcRouteDirs=[[0,1],[0,-1],[1,0],[-1,0]];
function qcDefaultGateSite(kind){
 return kind==='end'?[Math.floor(N*.75),8,Math.floor(N*.55)]:[Math.floor(N*.29),worldConfig.type==='flat'?6:9,Math.floor(N*.69)];
}
function qcGateSite(kind){return qcGateLayouts[kind]?.site||qcDefaultGateSite(kind)}
function qcGateSurface(x,z){
 if(x<3||x>=N-3||z<3||z>=N-3)return null;
 for(let y=H-5;y>=3;y--){
  const id=get(x,y,z);
  if(isWater(id)||isLava(id))return null;
  if(!id||soft(id)||isLeaf(id)||[8,19,21,100].includes(id))continue;
  if(y+4>=H)return null;
  return y+1;
 }
 return null;
}
function qcLayoutValid(l){
 if(!l||!Array.isArray(l.site)||l.site.length!==3||!Array.isArray(l.entry)||l.entry.length!==3||
    !inside(...l.site)||!inside(...l.entry)||!Number.isInteger(l.dir)||!qcRouteDirs[l.dir]||
    !Number.isInteger(l.dist)||l.dist<10||l.dist>N-5)return false;
 const [dx,dz]=qcRouteDirs[l.dir],[x,y,z]=l.site,[ex,ey,ez]=l.entry;
 return x>=9&&x<N-9&&z>=8&&z<N-8&&y>=3&&y+5<H&&
  ex===x+dx*l.dist&&ez===z+dz*l.dist&&ey>=y&&ey-y<=l.dist-7;
}
const qcGateBlockEdited=(x,y,z)=>inside(x,y,z)&&Object.hasOwn(edits,idx(x,y,z));
function qcChooseGateLayout(kind){
 const home=qcDefaultGateSite(kind);
 const existing=qcGateLayouts[kind];
 if(qcLayoutValid(existing))return existing;
 // Preserve the original chamber position on worlds that already had its frames and notes.
 const offsets=generatorVersion>=4&&worldConfig.type!=='flat'?[[0,0]]:[[0,0],[-14,0],[14,0],[0,-14],[0,14],[-14,-14],[14,-14]];
 let best=null,score=Infinity;
 for(const [offx,offz] of offsets){
  const site=[home[0]+offx,home[1],home[2]+offz],[x,y,z]=site;
  if(x<9||x>=N-9||z<8||z>=N-8)continue;
  let room=0;
  for(let a=-6;a<=6;a++)for(let b=-5;b<=5;b++)for(let h=0;h<=3;h++)if(qcGateBlockEdited(x+a,y+h,z+b))room++;
  for(let dir=0;dir<qcRouteDirs.length;dir++){
   if(kind==='sift'&&dir===1)continue; // Do not carve through the musical gate itself.
   const [dx,dz]=qcRouteDirs[dir];
   for(let dist=13;dist<Math.min(N-5,63);dist++){
    const ex=x+dx*dist,ez=z+dz*dist,ey=qcGateSurface(ex,ez);
    if(ey===null||ey<y||ey-y>dist-7)continue;
    let conflict=room*80,q=dist*.32+(Math.abs(offx)+Math.abs(offz))*.1;
    for(let k=5;k<=dist;k++){
     const px=x+dx*k,pz=z+dz*k,py=y+Math.max(0,k-(dist-(ey-y)));
     for(let ax=-1;ax<=1;ax++)for(let h=-1;h<=3;h++){
      if(qcGateBlockEdited(px+dz*ax,py+h,pz+dx*ax))conflict+=18;
      const block=get(px+dz*ax,py+h,pz+dx*ax);
      if(isWater(block))q+=.25;
      if([450,452,460,461,462].includes(block))conflict+=75;
     }
    }
    if(q+conflict<score){score=q+conflict;best={site,entry:[ex,ey,ez],dir,dist}}
   }
  }
 }
 if(best)return best;
 // A marked stair tower also works on very low islands or a flooded map.
 const [x,y,z]=home,dir=kind==='sift'?2:1;
 const [dx,dz]=qcRouteDirs[dir],dist=Math.min(22,dir===2?N-x-5:z-4),ey=y+Math.min(10,dist-7);
 return{site:home,entry:[x+dx*dist,ey,z+dz*dist],dir,dist};
}
function qcBuildGateEntrance(layout,wall){
 const {[0]:x,[1]:y,[2]:z}=layout.site,[dx,dz]=qcRouteDirs[layout.dir],rise=layout.entry[1]-y;
 for(let k=5;k<=layout.dist;k++){
  const px=x+dx*k,pz=z+dz*k,py=y+Math.max(0,k-layout.dist+rise);
  for(let a=-1;a<=1;a++){
   qcBuild(px+dz*a,py-1,pz+dx*a,wall);
   for(let h=0;h<=3;h++)qcBuild(px+dz*a,py+h,pz+dx*a,0);
  }
  if(k<layout.dist-1){
   for(const side of [-2,2])for(let h=0;h<=3;h++){
    const xx=px+dz*side,zz=pz+dx*side,id=get(xx,py+h,zz);
    if(isWater(id)||isLava(id))qcBuild(xx,py+h,zz,wall);
   }
   for(let side=-1;side<=1;side++){
    const xx=px+dz*side,zz=pz+dx*side,id=get(xx,py+4,zz);
    if(isWater(id)||isLava(id))qcBuild(xx,py+4,zz,wall);
   }
   if((k-8)%5===0)qcBuild(px+dz,py,pz+dx,wall===247?224:35);
  }
 }
 const [ex,ey,ez]=layout.entry;
 for(const side of [-2,2]){
  for(let h=-1;h<=2;h++)qcBuild(ex+dz*side,ey+h,ez+dx*side,wall);
  qcBuild(ex+dz*side,ey+3,ez+dx*side,222);
 }
 for(let side=-1;side<=1;side++)qcBuild(ex+dz*side,ey+3,ez+dx*side,wall);
 // Connect the endpoint to adjacent open air, including a bridge over nearby water.
 for(let k=1;k<=3;k++)for(let side=-1;side<=1;side++){
  const ax=ex+dx*k+dz*side,az=ez+dz*k+dx*side;
  const id=get(ax,ey-1,az);if(!id||soft(id))qcBuild(ax,ey-1,az,wall);
  for(let h=0;h<=2;h++)qcBuild(ax,ey+h,az,0);
 }
}

function qcChooseDeepDarkLayout(){
 const saved=qcGateLayouts.sift?.site,home=qcDefaultGateSite('sift');
 if(Array.isArray(saved)&&saved.length===3&&inside(...saved)&&saved[0]>=9&&saved[0]<N-9&&saved[2]>=8&&saved[2]<N-8)
  return{site:saved,underground:true};
 const legacy=generatorVersion<4||worldConfig.type==='flat';
 const offsets=legacy?[[0,0],[-14,0],[14,0],[0,-14],[0,14],[-14,-14],[14,-14]]:[[0,0]];
 let best=home,score=Infinity;
 for(const [a,b] of offsets){
  const x=home[0]+a,y=home[1],z=home[2]+b;if(x<9||x>=N-9||z<8||z>=N-8)continue;
  let cost=(Math.abs(a)+Math.abs(b))*.15;
  for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++)for(let h=0;h<=3;h++)
   if(qcGateBlockEdited(x+i,y+h,z+j))cost+=30;
  if(cost<score){score=cost;best=[x,y,z]}
 }
 return{site:best,underground:true};
}
function qcBuildDeepDarkCaveLinks(kind='sift'){
 const [x,y,z]=qcGateSite(kind),candidates=[],wall=kind==='end'?23:247;
 // Short, level cave links only. Never build an entrance or a rise to daylight.
 for(const [dx,dz] of [[0,1],[1,0],[-1,0]]){
  let best=0,score=Infinity;
  for(let k=8;k<=16;k++){
   const a=x+dx*k,b=z+dz*k;
   if(!inside(a,y+1,b)||qcGateSurface(a,b)<=y+3)continue;
   if(get(a,y,b)===0&&get(a,y+1,b)===0&&!isWater(get(a,y-1,b))&&!isLava(get(a,y-1,b))){
    const cost=k+qcDimNumber(a,y,b)*2;if(cost<score){score=cost;best=k}
   }
  }
  candidates.push({dx,dz,max:best||10,score:score===Infinity?50:score});
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(const {dx,dz,max} of candidates.slice(0,2))for(let k=5;k<=max;k++){
  const a=x+dx*k,b=z+dz*k;
  if(!inside(a,y+1,b))break;
  if(qcWetBox(a,y,b,1+dz,1+Math.abs(dx),-1,2))break;
  if(k>7&&[[0,0],[dx,dz],[-dz,-dx],[dz,dx]].some(([a0,b0])=>{
   for(let top=y+3;top<=y+6;top++)if(!soft(get(a+a0,top,b+b0)))return false;
   return true;
  }))break;
  for(let w=-1;w<=1;w++){
   const xx=a+dz*w,zz=b+dx*w;
   if(isWater(get(xx,y-1,zz))||isLava(get(xx,y-1,zz))||!get(xx,y-1,zz))qcBuild(xx,y-1,zz,wall);
   for(let h=0;h<2;h++)qcBuild(xx,y+h,zz,0);
  }
 }
}
function qcLocateGate(kind){
 const l=qcGateLayouts[kind],site=qcGateSite(kind);
 if(kind==='sift'){
  if(gameMode==='creative'){
   const p=site.join(', ');qcSay('Deep Dark chamber: '+p,'Зал Тёмных глубин: '+p,'Зала Темних глибин: '+p,'Cámara de las profundidades oscuras: '+p);
  }else qcSay(
   'Explore deep caves below Y 16. Listen for the Warden and follow the dark sculk.',
   'Исследуй глубокие пещеры ниже Y 16. Прислушивайся к Вардену и ищи тёмный скалк.',
   'Досліджуй глибокі печери нижче Y 16. Прислухайся до Вардена та шукай темний скалк.',
   'Explora las cuevas profundas por debajo de Y 16. Escucha al guardián y sigue el sculk oscuro.'
  );
  return;
 }
 const p=site.join(', ');
 qcSay('Underground End stronghold: '+p,'Подземная крепость Края: '+p,'Підземна фортеця Енду: '+p,'Fortaleza subterránea del End: '+p);
}
function qcGuideEye(){
 if(qcDimName!=='overworld')return false;
 if(!qcStructuresEnabled()){qcStructuresOffMessage();return true}
 const now=performance.now();if(now-qcLastEye<800)return true;qcLastEye=now;
 const p=qcGateSite('end'),dx=p[0]+.5-P.x,dz=p[2]+.5-P.z,d=Math.hypot(dx,dz);
 const scale=Math.min(6,d)/Math.max(.001,d);
 for(let i=1;i<=4;i++)spawnParticles(P.x+dx*scale*i/4-.35,P.y+1.8+i*.15,P.z+dz*scale*i/4-.35,'#86ffd4',2);
 sfx('plc');
 if(d<=4)qcSay('The eye hovers above the buried stronghold. Explore the caves below.','Око парит над подземной крепостью. Ищи её в пещерах внизу.','Око зависає над підземною фортецею. Шукай її в печерах унизу.','El ojo flota sobre la fortaleza enterrada. Explora las cuevas de abajo.');
 else{
  const dist=Math.round(d);
  qcSay('The eye points '+dist+' blocks toward the buried stronghold.','Око указывает на подземную крепость, '+dist+' бл.','Око вказує на підземну фортецю, '+dist+' бл.','El ojo señala la fortaleza enterrada a '+dist+' bloques.');
 }
 return true;
}

const QC_NETHER_BIOMES=['Nether Wastes','Soul Sand Valley','Basalt Deltas','Warped Forest','Crimson Forest'];
let qcNetherSeedCache=null;
function qcNetherSeedFields(){
 if(generatorVersion<18||qcFlatTerrain)return null;
 if(qcNetherSeedCache?.seed===seed)return qcNetherSeedCache;
 const sample=i=>qcDimNumber(183+i*71,119-i*11,31+i*47),phase=i=>sample(i)*Math.PI*2;
 const angle=phase(0),u=Math.cos(angle),v=Math.sin(angle),biomes=QC_NETHER_BIOMES.slice();
 for(let i=biomes.length-1;i>0;i--){const at=Math.floor(sample(2+i)*(i+1));[biomes[i],biomes[at]]=[biomes[at],biomes[i]];}
 qcNetherSeedCache={seed,u,v,biomes,biomeBend:[phase(8),phase(9)],floor:[phase(10),phase(11),phase(12),phase(13)],
  roof:[phase(14),phase(15),phase(16)],lava:[phase(17),phase(18),phase(19)],
  basalt:[phase(20),phase(21),phase(22)],tunnel:[phase(23),phase(24),phase(25),phase(26)]};
 return qcNetherSeedCache;
}
function qcDimensionBiome(x,z){
 if(qcDimName==='overworld')return getBiome(x,z);
 if(qcDimName==='end')return qcEndBiomeAt(x,z);
 if(qcDimName==='sift'){
  return ['Pearl Shoals','Crimson Isles','Turquoise Groves'][(Math.floor((x+Math.sin(z/12)*6)/(N/3))+3)%3];
 }
 const fields=qcNetherSeedFields();
 if(fields){
  const {u,v,biomes,biomeBend}=fields,xx=x+.5-N/2,zz=z+.5-N/2;
  const across=u*xx+v*zz,along=-v*xx+u*zz;
  const bend=Math.sin(along*.115+biomeBend[0])*.071+Math.cos((along+across*.56)*.054+biomeBend[1])*.045;
  return biomes[Math.max(0,Math.min(4,Math.floor((.5+across/(N*(Math.abs(u)+Math.abs(v)))+bend)*5)))];
 }
 return QC_NETHER_BIOMES[Math.max(0,Math.min(4,Math.floor((x+Math.sin(z/9)*7+Math.sin(z/20)*3)/(N/5))))];
}
function qcNetherY(x,z,biome){
 if(qcFlatTerrain)return 22;
 const fields=qcNetherSeedFields(),f=fields?.floor;
 const y=f?19+Math.sin(x/6.5+f[0])*3.7+Math.cos(z/8.5+f[1])*3.5+Math.sin((x+z)/11+f[2])*2.8+Math.cos((x-z)/23+f[3])*.95:
  19+Math.sin(x/6.5+seed%15)*3.5+Math.cos(z/8.5)*3.5+Math.sin((x+z)/11)*2.8;
 return Math.max(10,Math.floor(y+((biome??qcDimensionBiome(x,z))==='Basalt Deltas'?2.5:0)));
}
function qcNetherRoof(x,z,fields=qcNetherSeedFields()){
 if(qcFlatTerrain)return H-8;
 const f=fields?.roof;
 return f?H-8+Math.floor(Math.sin(x/11+f[0])*Math.cos(z/9+f[1])*3.4+Math.sin((x-z)/19+f[2])*1.6):
  H-8+Math.floor(Math.sin(x/11)*Math.cos(z/9)*4);
}
function qcDimensionSpawn(type){
 if(type==='blaze'||type==='piglin'){
  const site=qcNetherPlacements.get(data)?.[type];if(site)return site;
 }
 if(type==='blaze')return[Math.floor(N*.70)+.5,23,Math.floor(N*.30)+.5];
 if(type==='piglin')return[Math.floor(N*.30)+.5,23,Math.floor(N*.68)+.5];
 if(type==='sift'||type==='blab')return[N/2+.5,24,N/2+4.5];
 if(type==='nether')return qcNetherArrival||[N/2+.5,23,N/2-1.5];
 if(type==='dragon')return[N/2+.5,35,N/2+.5];
 if(type==='end')return[N/2+12.5,21,N/2+.5];
 if(type==='warden'){const [x,y,z]=qcGateSite('sift');return[x+.5,y,z+.5]}
 return[N/2+.5,24,N/2+.5];
}
function qcEndExitCenter(){return[N/2,qcFlatTerrain?21:18,N/2]}
function qcNativeTree(x,y,z,log,leaf,height){
 if(generatorVersion>=21&&qcDimName==='overworld'){
  const core=[],crown=[];for(let a=0;a<height;a++)core.push([x,y+a,z,log]);
  for(let a=-2;a<=2;a++)for(let c=-2;c<=2;c++)for(let b=-2;b<=1;b++)if(Math.abs(a)+Math.abs(c)+Math.max(0,b)<4)crown.push([x+a,y+height+b,z+c,leaf]);
  const plan=qcPlanRoomyGrowth(core,crown,true,true);if(plan)qcWriteNativeTree(plan);return;
 }
 for(let a=0;a<height;a++)qcBuild(x,y+a,z,log);
 for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=-2;dy<=1;dy++){
  if(Math.abs(dx)+Math.abs(dz)+Math.max(0,dy)<4&&!get(x+dx,y+height+dy,z+dz))qcBuild(x+dx,y+height+dy,z+dz,leaf);
 }
}
function qcPlatform(x,y,z,r,block){
 for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
  qcBuild(x+a,y-1,z+b,block);for(let h=0;h<4;h++)qcBuild(x+a,y+h,z+b,0);
 }
}
const qcBastionMazeEnabled=()=>generatorVersion>=11&&qcStructuresEnabled();
// Sample the natural floor before any fortress blocks are placed. Keep the
// structure in its original region, but favor continuous dry terrain.
function qcChooseNetherPlacements(){
 if(qcNetherLayout<QC_NETHER_TERRAIN_LAYOUT)return;
 const sites={},samples=new Map(),approach=[[-2,-13],[0,-13],[2,-13],[0,-15]];
 const footprint=[-8,-4,0,4,8].flatMap(a=>[-6,-3,0,3,6].map(b=>[a,b]));
 function surface(x,z){
  const k=x+z*N;if(samples.has(k))return samples.get(k);
  let id=0,y=Math.min(qcNetherRoof(x,z)-9,qcNetherY(x,z)+6);
  for(;y>MIN_Y+2;y--){
   id=get(x,y,z);
   if(isLava(id)||qcAmbientSolid(id)&&!qcAxisBlocks.has(id)&&id!==467&&id!==468)break;
  }
  const row=[y,isLava(id)||!qcAmbientSolid(id)];samples.set(k,row);return row;
 }
 const [px,,pz]=qcNetherArrival||[N/2,0,N/2];
 for(const type of ['blaze','piglin']){
  const [homeX,homeY,homeZ]=qcDimensionSpawn(type),ox=Math.floor(homeX),oz=Math.floor(homeZ);
  let best=Infinity,site=[homeX,homeY,homeZ];
  for(let dx=-24;dx<=24;dx+=4)for(let dz=-24;dz<=24;dz+=4){
   const x=ox+dx,z=oz+dz;
   if(x<10||x>N-11||z<17||z>N-9)continue;
   if(Math.abs(x-px)<14&&z-16<pz+6&&z+8>pz-6)continue;
   if(sites.blaze&&Math.abs(sites.blaze[0]-x)<21&&Math.abs(sites.blaze[2]-z)<23)continue;
   const ground=footprint.map(([a,b])=>surface(x+a,z+b));
   const dry=ground.filter(([,lava])=>!lava).map(([y])=>y).sort((a,b)=>a-b);
   const front=approach.map(([a,b])=>surface(x+a,z+b));
   const center=dry.length?dry[Math.floor(dry.length*.57)]+1:homeY;
   for(let y=center-1;y<=center+2;y++){
    if(y<MIN_Y+6||y+6>=qcNetherRoof(x,z))continue;
    let score=Math.hypot(dx,dz)*.15;
    for(const [h,lava] of ground){const delta=y-1-h;score+=lava?8:delta>=0?Math.min(10,delta)*.67:-delta*1.22;}
    for(const [h,lava] of front)score+=lava?12:Math.abs(y-1-h)*2.5;
    if(score<best){best=score;site=[x+.5,y,z+.5];}
   }
  }
  sites[type]=site;
 }
 qcNetherPlacements.set(data,sites);
}
function qcNetherFoundation(x,y,z,fill){
 // Anchor the floor to real terrain, through low pockets and over lava basins.
 for(let h=y-1;h>MIN_Y;h--){
  const id=get(x,h,z);
  if(qcAmbientSolid(id)&&!isLava(id)&&!qcAxisBlocks.has(id))break;
  qcBuild(x,h,z,fill);
 }
}
function qcNetherStructureFooting(x,y,z,fill){
 if(qcNetherLayout!==QC_NETHER_FORT_LAYOUT)return;
 for(let b=-6;b<=6;b++)for(let a=-8;a<=8;a++)qcNetherFoundation(x+a,y-1,z+b,fill);
 for(let b=-12;b<-6;b++)for(let a=-2;a<=2;a++)qcNetherFoundation(x+a,y-1,z+b,fill);
}
function qcNetherApproach(x,y,z,fill,brick){
 // Lead the covered bridge onto the nearest rise or slope instead of into a wall.
 let level=y;
 for(let b=-13;b>=-21;b--){
  const p=z+b,ground=qcNetherY(x,p);
  let target=ground+1;
  while(target>MIN_Y+2&&!qcAmbientSolid(get(x,target-1,p))&&!isLava(get(x,target-1,p)))target--;
  if(isLava(get(x,target-1,p)))target+=2;
  level+=Math.sign(target-level);
  let joins=level===target;
  for(let a=-1;a<=1;a++){
   const floor=get(x+a,level-1,p),open=!get(x+a,level,p)&&!get(x+a,level+1,p);
   if(!qcAmbientSolid(floor)||isLava(floor)||!open)joins=false;
  }
  if(joins)break;
  for(let a=-1;a<=1;a++){
   qcNetherFoundation(x+a,level-1,p,fill);qcBuild(x+a,level-1,p,brick);
   for(let h=0;h<3;h++)qcBuild(x+a,level+h,p,0);
  }
 }
}
function qcNetherFortressMaze(x,y,z){
 const brick=245,trim=246;
 for(let b=-6;b<=6;b++)for(let a=-8;a<=8;a++){
  const rim=Math.abs(a)===8||Math.abs(b)===6;
  const gate=b===-6&&Math.abs(a)<=1;
  const divider=b===-2&&![-6,-5,5,6].includes(a)||b===2&&Math.abs(a)!==2&&Math.abs(a)!==3||
   a===0&&b>=-1&&b<=1||Math.abs(a)===4&&b>=3&&b!==4;
  const wall=rim&&!gate||divider;
  qcBuild(x+a,y-1,z+b,brick);
  for(let h=0;h<5;h++)qcBuild(x+a,y+h,z+b,wall?h===4?trim:brick:gate&&h>=3?brick:0);
  qcBuild(x+a,y+5,z+b,rim?trim:brick);
 }
 for(let b=-12;b<-6;b++)for(let a=-2;a<=2;a++){
  qcBuild(x+a,y-1,z+b,brick);
  for(let h=0;h<4;h++)qcBuild(x+a,y+h,z+b,Math.abs(a)===2?brick:0);
  qcBuild(x+a,y+4,z+b,trim);
 }
 for(const [a,b] of [[0,-9],[0,-4],[-6,0],[6,0],[0,4]])qcBuild(x+a,y+4,z+b,468);
 for(const [a,b] of [[-6,0],[-5,0],[-4,0],[-6,1],[-5,1],[-4,1]]){
  qcBuild(x+a,y-1,z+b,198);qcBuild(x+a,y,z+b,(a+b)%2?QC_WART_RIPE:QC_WART);
 }
 if(!qcGateBlockEdited(x+6,y,z+4)){qcBuild(x+6,y,z+4,452);qcGeneratedSpawner('blaze',x+6,y,z+4);}
 qcGeneratedChest('fortress',x-6,y,z+4);
}
const QC_BASTION_GUARDS=[[-4,-5],[-6,-2],[0,-1],[6,1],[2,2],[-5,5],[5,5]];
function qcBuildBastionMaze(){
 const [px,y,pz]=qcDimensionSpawn('piglin'),x=Math.floor(px),z=Math.floor(pz);
 const brick=246,trim=200;
 // One entrance leads around alternating partitions. The treasure at the back is split into two alcoves.
 for(let a=-8;a<=8;a++)for(let b=-6;b<=6;b++){
  const outer=Math.abs(a)===8||Math.abs(b)===6;
  const entry=b===-6&&Math.abs(a)<=1;
  const inner=b===-3&&a>-5 || b===0&&a<5 || b===3&&Math.abs(a)>1 || b>=4&&a===0;
  qcBuild(x+a,y-1,z+b,brick);
  for(let h=0;h<5;h++){
   const wall=inner||outer&&!entry||entry&&h>=3;
   qcBuild(x+a,y+h,z+b,wall?(h===4?trim:brick):0);
  }
  qcBuild(x+a,y+5,z+b,trim);
  if(outer)qcBuild(x+a,y+6,z+b,brick);
 }
 // Cover the bridge and shield the approach from outside lava roofs/drips.
 for(let b=-12;b<-6;b++)for(let a=-2;a<=2;a++){
  qcBuild(x+a,y-1,z+b,brick);
  for(let h=0;h<=4;h++)qcBuild(x+a,y+h,z+b,Math.abs(a)===2?brick:0);
  qcBuild(x+a,y+5,z+b,trim);
 }
 // The split rear passage has openings on both sides of the center divider.
 for(const [a,b] of [[-6,-4],[6,-1],[0,2],[-4,4],[4,4]])qcBuild(x+a,y+4,z+b,468);
 for(const [a,b] of [[-7,5],[-6,5],[7,5],[6,5]]){
  qcBuild(x+a,y-1,z+b,454);
 }
 qcGeneratedChest('bastion',x-7,y,z+4);
 qcGeneratedChest('bastion',x+7,y,z+4);
}
function qcSpawnBastionGuards(saved){
 if(!qcBastionMazeEnabled()||saved?.qcBastionGarrison===true)return;
 const [px,y,pz]=qcDimensionSpawn('piglin');
 for(let i=0;i<QC_BASTION_GUARDS.length;i++){
  const [dx,dz]=QC_BASTION_GUARDS[i],x=Math.floor(px)+dx,z=Math.floor(pz)+dz;
  if(get(x,y,z)!==0||get(x,y+1,z)!==0||!qcSolid(get(x,y-1,z))||isLava(get(x,y-1,z)))continue;
  qcAddMob('piglin',[x+.5,y,z+.5],{bastionGuard:true,yaw:i*Math.PI/3});
 }
}

function qcNetherStructure(type){
 const [px,y,pz]=qcDimensionSpawn(type),x=Math.floor(px),z=Math.floor(pz),brick=type==='blaze'?245:246;
 qcNetherStructureFooting(x,y,z,type==='blaze'?199:200);
 if(type==='blaze'&&qcNetherLayout>=QC_NETHER_FORT_LAYOUT){
  qcNetherFortressMaze(x,y,z);
  if(qcNetherLayout===QC_NETHER_FORT_LAYOUT)qcNetherApproach(x,y,z,199,brick);
  qcRememberStructure('fortress',[x,y,z]);return;
 }
 if(type==='piglin'&&qcBastionMazeEnabled()){
  qcBuildBastionMaze();
  if(qcNetherLayout===QC_NETHER_FORT_LAYOUT)qcNetherApproach(x,y,z,200,brick);
  qcRememberStructure('bastion',[x,y,z]);return;
 }
 for(let a=-8;a<=8;a++)for(let b=-6;b<=6;b++){
  qcBuild(x+a,y-1,z+b,brick);
  for(let h=0;h<5;h++){
   const wall=(Math.abs(a)===8||Math.abs(b)===6)&&!(Math.abs(a)<2&&h<3);
   qcBuild(x+a,y+h,z+b,wall&&h!==3?brick:0);
  }
  if((Math.abs(a)>=6&&Math.abs(b)>=4)||(a%5===0&&Math.abs(b)===5))qcBuild(x+a,y+5,z+b,brick);
 }
 for(const a of [-6,6])for(const b of [-4,4])for(let h=0;h<=5;h++)qcBuild(x+a,y+h,z+b,brick);
 for(const [a,b] of [[0,-4],[-4,4],[4,4]])qcBuild(x+a,y,z+b,224);
 for(let b=-12;b<-6;b++)for(let a=-2;a<=2;a++){qcBuild(x+a,y-1,z+b,brick);for(let h=0;h<3;h++)qcBuild(x+a,y+h,z+b,0)}
 if(type==='blaze'){
  for(const [a,b] of [[-4,-2],[-3,-2],[-2,-2],[-4,-1],[-3,-1],[-2,-1]]){
    qcBuild(x+a,y-1,z+b,198);qcBuild(x+a,y,z+b,(a+b)%2?QC_WART_RIPE:QC_WART);
   }
   if(typeof qcGeneratedSpawner==='function'&&!qcGateBlockEdited(x+4,y,z-2)){qcBuild(x+4,y,z-2,452);qcGeneratedSpawner('blaze',x+4,y,z-2);}
  if(typeof qcGeneratedChest==='function'&&!qcGateBlockEdited(x-5,y,z+3))qcGeneratedChest('fortress',x-5,y,z+3);
 }else{
  // Two exposed lava channels leave a traversable bridge and make looting the gold dangerous.
  for(const sign of [-1,1])for(let a=2;a<=4;a++)for(let b=-4;b<=3;b++){
   qcBuild(x+sign*a,y-2,z+b,brick);qcBuild(x+sign*a,y-1,z+b,87);
  }
  for(let a=-5;a<=5;a++)qcBuild(x+a,y-1,z+1,brick);
  for(const [a,b] of [[-5,-4],[-5,-3],[-4,-4],[5,-4],[5,-3],[5,-2]]){
   qcBuild(x+a,y-1,z+b,brick);qcBuild(x+a,y,z+b,454);
   if(Math.abs(a)===5&&b===-4)qcBuild(x+a,y+1,z+b,454);
  }
  if(typeof qcGeneratedChest==='function'){
   if(!qcGateBlockEdited(x-5,y,z+4))qcGeneratedChest('bastion',x-5,y,z+4);
   if(!qcGateBlockEdited(x+5,y,z+4))qcGeneratedChest('bastion',x+5,y,z+4);
  }
 }
 qcRememberStructure(type==='blaze'?'fortress':'bastion',[x,y,z]);
}
function qcGenerateNetherFire(){
 const allowed=new Set([198,199,200,201,202,QC_SOUL_SOIL]), sites=[[],[]];
 const built=['blaze','piglin'].map(k=>qcDimensionSpawn(k));
 for(let x=3;x<N-3;x++)for(let z=3;z<N-3;z++){
  if(Math.hypot(x-N/2,z-(N/2-5))<12||built.some(([a,,b])=>Math.abs(x-a)<12&&Math.abs(z-b)<10))continue;
  const y=qcNetherY(x,z)+1,base=get(x,y-1,z);
  if(!allowed.has(base)||get(x,y,z)||get(x,y+1,z)||get(x,y+2,z))continue;
  if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!allowed.has(get(x+a,y-1,z+b))&&get(x+a,y-1,z+b)!==0||isLava(get(x+a,y,z+b))||qcIsTorch(get(x+a,y,z+b))))continue;
  if([idx(x,y-1,z),idx(x,y,z),idx(x,y+1,z)].some(k=>Object.hasOwn(edits,k)))continue;
  sites[+qcSoulGround(base)].push([x,y,z,qcDimNumber(x,911,z)]);
 }
 for(const [j,set] of sites.entries()){
  set.sort((a,b)=>a[3]-b[3]);const placed=[];
  for(const [x,y,z,n] of set){
   if(n>.0032&&placed.length||placed.length>=15)break;
   if(placed.some(([a,,b])=>Math.hypot(x-a,z-b)<6))continue;
   qcBuild(x,y,z,j?QC_SOUL_FIRE:QC_FIRE);placed.push([x,y,z]);
  }
 }
}
function* qcGenerateNether(){
 qcNetherPlacements.delete(data);
 const qcForestDecor=[],fields=qcNetherSeedFields(),lavaField=fields?.lava,basaltField=fields?.basalt,tunnelField=fields?.tunnel;
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){
  if(z===0&&x%4==0)yield;
  const biome=qcDimensionBiome(x,z),height=qcNetherY(x,z,biome),roof=qcNetherRoof(x,z,fields);
  const basin=lavaField?Math.sin(x*.086+lavaField[0])*Math.cos(z*.108+lavaField[1])+Math.sin((x-z)*.145+lavaField[2])*.35:
   Math.sin((x+seed%31)*.086)*Math.cos((z-seed%17)*.108)+Math.sin((x-z)*.145)*.35;
  const basalt=biome==='Basalt Deltas',basaltPatches=basaltField?Math.sin(x*.44+basaltField[0])+Math.cos(z*.4+basaltField[1])+Math.sin((x+z)*.34+basaltField[2])*.6:
   Math.sin((x+seed%53)*.44)+Math.cos((z-seed%43)*.4)+Math.sin((x+z)*.34)*.6;
  const tunnelX=tunnelField?Math.sin(x*.28+tunnelField[0]):Math.sin(x*.28);
  const tunnelZ=tunnelField?Math.sin(z*.25+tunnelField[1]):Math.sin(z*.25);
  const sea=!qcFlatTerrain&&(basin>(basalt?(generatorVersion>=9?.27:.41):.63)||generatorVersion>=9&&basalt&&basaltPatches>1.2),floor=sea?Math.min(height,10+Math.floor((1-basin)*2)):height;
  const roll99=qcDimNumber(x,99,z),pillarRoom=!qcFlatTerrain&&!sea&&roof-floor>=12&&Math.hypot(x-N/2,z-(N/2-3))>8;
  const newLayout=qcNetherLayout>=2,drip=pillarRoom&&roll99>(newLayout?.9925:.990)&&(!newLayout||!basalt);
  const tallBasalt=newLayout&&basalt&&pillarRoom&&roll99>.982;
  const basaltTop=tallBasalt?Math.min(roof-3,floor+7+Math.floor(qcDimNumber(x,112,z)*14)):floor;
  const dripTip=roof-2-Math.floor(qcDimNumber(x,111,z)*3);
  const top=biome==='Soul Sand Valley'?(generatorVersion>=7&&Math.sin((x+seed%61)/5.7)*Math.cos((z-seed%91)/6.1)+qcDimNumber(x,867,z)*.24>.27?QC_SOUL_SOIL:198):biome==='Basalt Deltas'?200:biome==='Crimson Forest'?201:biome==='Warped Forest'?202:199;
  for(let y=0;y<H;y++){
   let block=0;
   if(y===0||y>=H-2||(y===1&&qcDimNumber(x,3,z)>.65))block=11;
   else if(y>=roof)block=199;
   else if(y<=floor){
    const tunnels=!qcFlatTerrain&&y<floor-3&&y>2&&(tunnelField?tunnelX*Math.cos(y*.35+tunnelField[2])+tunnelZ*Math.cos((y+x)*.19+tunnelField[3]):tunnelX*Math.cos(y*.35)+tunnelZ*Math.cos((y+x)*.19))>1.07;
    if(tunnels)block=y<7?87:0;else block=y===floor?top:biome==='Basalt Deltas'&&y>floor-4?200:199;
   }else if(sea&&y<=14)block=87;
   else if(tallBasalt&&y<=basaltTop)block=200;
   else if(drip&&y>dripTip&&y<roof)block=199;
   else if(drip&&y===dripTip)block=87;
   if(block===199){
    // Separate sparse 3-D pockets; debris clusters in lower strata and good gold veins reach the roof.
    const field=Math.sin((x+seed%41)*.67)*Math.cos((z-y)*.62)*Math.sin(y*1.13+x*.24);
    const roll=qcDimNumber(x,y,z);
    if(y>3&&y<floor-4&&((field>.80&&roll>.83)||roll>.99945))block=254;
    else if((y<floor-1||y>=roof&&y<roof+4)&&((field<-.60&&roll>.49)||roll>.989))block=QC_NETHER_GOLD;
    else if(generatorVersion>=18&&y>3&&(field>.43&&roll>.68||roll>.995))block=QC_RS_QUARTZ_ORE;
   }
   qcBuild(x,y,z,block);
  }
  const n=qcDimNumber(x,1,z);
  if(sea)continue;
  if(top===201||top===202){
   if(n>.76)qcForestDecor.push({x,z,y:floor+1,top,n});
  }else if(!qcFlatTerrain&&top===200&&n>.86)for(let h=1;h<=2+Math.floor(n*10)%4;h++)qcBuild(x,floor+h,z,200);
 }
 // Decorate after all columns are carved; otherwise later columns erase half the canopy.
 const qcTrees=[];
 for(const {x,y,z,top,n} of qcForestDecor){
  if(n<=.965||x<=3||x>=N-4||z<=3||z>=N-4||qcTrees.some(([a,b])=>Math.hypot(x-a,z-b)<3.7))continue;
  const h=Math.min(4+Math.floor(n*17)%3,H-4-y);
  if(h<3||get(x,y-1,z)!==top||Array.from({length:h+2},(_,i)=>get(x,y+i,z)).some(Boolean))continue;
  qcNativeTree(x,y,z,top===201?203:204,top===201?205:206,h);qcDecorateNetherTree(x,y,z,h,top===201,qcBuild);qcTrees.push([x,z]);
 }
 for(const {x,y,z,top} of qcForestDecor)if(!get(x,y,z)&&get(x,y-1,z)===top){
  const flavor=qcDimNumber(x,1221,z);
  const id=flavor<.25?(top===201?QC_CRIMSON_MUSHROOM:QC_WARPED_MUSHROOM):
    flavor<.4?(top===201?QC_CRIMSON_GRASS:QC_WARPED_GRASS):(top===201?240:241);
  qcBuild(x,y,z,id);
 }
 if(qcFlatTerrain){
  for(const [sx,sz] of [[.12,.22],[.46,.8],[.85,.58]]){
   for(let a=-4;a<=4;a++)for(let b=-3;b<=3;b++)
    if(a*a+2*b*b<=15)qcBuild(Math.floor(N*sx)+a,22,Math.floor(N*sz)+b,87);
  }
 }
 qcBuildNetherArrival();

 for(let x=3;x<N-3;x+=4)for(let z=3;z<N-3;z+=4){
  if(qcDimNumber(x,831,z)<.914)continue;
  const roof=qcNetherRoof(x,z,fields);
  if(get(x,roof-1,z)||!get(x,roof,z))continue;
  qcBuild(x,roof-1,z,467);if(!get(x,roof-2,z))qcBuild(x,roof-2,z,467);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   if(!get(x+dx,roof-1,z+dz)&&qcDimNumber(x+dx,832,z+dz)>.46)qcBuild(x+dx,roof-1,z+dz,467);
  }
 }
 for(let y=12;y<H-12;y++)for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
  const id=get(x,y,z);
  if((id===205||id===206)&&qcDimNumber(x,y+653,z)>.962&&horizontal.some(([a,b])=>!get(x+a,y,z+b)))qcBuild(x,y,z,468);
 }
 if(qcStructuresEnabled()){qcChooseNetherPlacements();qcNetherStructure('blaze');qcNetherStructure('piglin')}
 if(generatorVersion>=7)qcGenerateNetherFire();
}
// Find a natural ledge before shaping the minimum clearance for a standard frame.
function qcNetherArrivalSite(){
 const c=N/2,cz=c-5;let x=c,z=cz,y=qcNetherY(c,cz);
 for(let r=0;r<=9;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
  if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;
  const px=c+a,pz=cz+b,py=qcNetherY(px,pz);
  if(qcSolid(get(px,py,pz+1))&&!isLava(get(px,py+1,pz+1))&&
     qcSolid(get(px-1,py,pz))&&qcSolid(get(px,py,pz)))return[px,py,pz];
 }
 return[x,Math.max(y,15),z];
}
let qcNetherArrival=null;
function qcBuildNetherArrival(){
 const [x,y,z]=qcNetherArrivalSite();
 qcNetherArrival=[x+.5,y+1,z+1.5];
 for(let a=-2;a<2;a++)for(let h=0;h<5;h++)
  qcBuild(x+a,y+h,z,a===-2||a===1||h===0||h===4?197:231);
 // Two walkable blocks by the entrance, without a wide brick platform.
 for(let a=-1;a<=0;a++){
  if(!qcSolid(get(x+a,y,z+1)))qcBuild(x+a,y,z+1,199);
  for(let h=1;h<=3;h++)qcBuild(x+a,y+h,z+1,0);
 }
}
// Use the destination's actual portal blocks and terrain after saved edits and lava have loaded.
function qcNetherLandingSafe(p,pad=false){
 if(!pad&&!qcRespawnSafe(p))return false;
 const [x,y,z]=p.map(Math.floor);
 if(get(x,y-1,z)===QC_MAGMA_BLOCK)return false;
 if(pad&&(!inside(x,y+1,z)||y<2||get(x,y-1,z)||Object.hasOwn(edits,idx(x,y-1,z))||qcLavaTarget.has(idx(x,y-1,z))||
    get(x,y,z)||get(x,y+1,z)||collides(...p,STAND_HEIGHT)))return false;
 for(const [a,b] of [[0,0],...horizontal]){
  const xx=x+a,zz=z+b;
  for(let yy=y;yy<=Math.min(H-1,y+1);yy++)if(isLava(get(xx,yy,zz))||qcIsFire(get(xx,yy,zz))||qcLavaTarget.has(idx(xx,yy,zz)))return false;
  if(a||b)continue;
  // Do not stand below a vertical flow that has not yet reached the floor.
  for(let yy=y+2;yy<H;yy++){
   const id=get(x,yy,z);
   if(isLava(id)||qcLavaTarget.has(idx(x,yy,z)))return false;
   if(!soft(id))break;
  }
 }
 return true;
}
function qcSetTravelPoint(p){
 const [x,y,z]=p;
 Object.assign(P,{x,y,z,vx:0,vy:0,vz:0,ground:false,fallPeak:null,lavaBurn:0});qcClearPlayerImpact();
 dirty=true;
}
function qcNetherPortalBottoms(reference){
 const [rx,ry,rz]=reference,starts=[];
 for(const k of qcPortalCells){
  const p=qcPortalIndex(k),[x,y,z]=p,id=get(...p);
  if((id===231||id===232)&&get(x,y-1,z)!==id)
   starts.push({p,id,score:(x+.5-rx)**2+(z+.5-rz)**2+.04*(y-ry)**2});
 }
 starts.sort((a,b)=>a.score-b.score);
 return starts;
}
function qcLandAtNetherArrival(reference=qcNetherArrival||qcDimensionSpawn('nether')){
 const bottoms=qcNetherPortalBottoms(reference);
 if(!bottoms.length)return false;
 const first=bottoms[0], [x,y,z]=first.p, portalAxis=first.id===231?0:2;
 // Favor the matching frame. Include the other feet of a wide frame with the same base height.
 const bases=[first];
 for(let step=1;step<=20;step++)for(const sign of [1,-1]){
  const side=first.p.slice();side[portalAxis]+=step*sign;
  if(get(...side)!==first.id)continue;
  let same=true;
  for(let i=1;i<step;i++){
   const mid=first.p.slice();mid[portalAxis]+=i*sign;
   if(get(...mid)!==first.id){same=false;break}
  }
  if(same)bases.push({p:side});
 }
 const candidate=(a,b,c)=>{const p=[a+.5,b,c+.5];if(!qcNetherLandingSafe(p))return false;qcSetTravelPoint(p);return true};
 for(const {p:[a,b,c]} of bases)for(const normal of [1,-1]){
  if(candidate(a+(portalAxis===2?normal:0),b,c+(portalAxis===0?normal:0)))return true;
 }
 for(let r=1;r<=6;r++)for(const dy of [0,1,-1,2,-2,3,-3,4,-4,5,-5])
 for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
  if(Math.abs(dx)+Math.abs(dz)!==r)continue;
  if(candidate(x+dx,y+dy,z+dz))return true;
 }
 // Add only a one-block step in untouched air, never replace an existing or player-edited block.
 for(const {p:[a,b,c]} of bases)for(const normal of [1,-1]){
  const xx=a+(portalAxis===2?normal:0),zz=c+(portalAxis===0?normal:0),p=[xx+.5,b,zz+.5];
  if(!qcNetherLandingSafe(p,true))continue;
  setBlock(xx,b-1,zz,199);qcSetTravelPoint(p);return true;
 }
 return false; // Remain in the source world rather than landing far away or in lava.
}

function qcSetEndExit(edit=false){
 const [x,y,z]=qcEndExitCenter(),write=edit?setBlock:qcBuild;
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
  write(x+a,y-1,z+b,11);
  const edge=Math.abs(a)===2||Math.abs(b)===2;
  write(x+a,y,z+b,edge?11:(qcProgress.endDefeated?238:0));
 }
}
function qcPlaceChorusPatches(patches){
 for(const [x,y,z,height] of patches){
  if(get(x,y-1,z)!==207)continue;
  for(let k=0;k<height;k++)if(!get(x,y+k,z))qcBuild(x,y+k,z,208);
  if(!get(x,y+height,z)&&get(x,y+height-1,z)===208)qcBuild(x,y+height,z,QC_CHORUS_FLOWER);
 }
}
function* qcGenerateEnd(){
 if(qcEndLayout>=2){yield* qcGenerateNewEnd();return}
 const c=N/2,qcEndChorus=[];
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){
  if(z===0&&x%8==0)yield;
  const r=Math.hypot(x-c,z-c),bias=Math.sin(x/5)*Math.cos(z/5)*5+Math.sin(z/9)*3;
  if(!qcFlatTerrain&&r>Math.min(34,N*.40)+bias)continue;
  const h=qcFlatTerrain?20:19+Math.max(-5,Math.min(5,Math.floor(bias*.5))),low=qcFlatTerrain?1:Math.max(6,Math.floor(7+r*.22));
  if(qcFlatTerrain)qcBuild(x,0,z,11);
  for(let y=low;y<=h;y++)qcBuild(x,y,z,207);
  const n=qcDimNumber(x,2,z);
  if(n>.975&&r>9){
   const height=2+Math.floor(n*29)%4;
   // Record the whole plant for a second pass, after the neighboring terrain is complete.
   qcEndChorus.push([x,h+1,z,height]);
  }
 }
 if(qcStructuresEnabled())for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7,x=Math.floor(c+Math.cos(a)*21),z=Math.floor(c+Math.sin(a)*21);
  for(let y=14;y<28+(i*5)%14;y++)for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)qcBuild(x+dx,y,z+dz,197);
 }
 qcPlaceChorusPatches(qcEndChorus);
 qcPlatform(...qcEndExitCenter(),3,207);qcSetEndExit();
 qcPlatform(c+12,21,c,4,207);
}
const QC_SIFT_LAYOUT=2, QC_SIFT_SEEDED_LAYOUT=3;
let qcSiftTerrainLayout=QC_SIFT_LAYOUT;
function qcSiftWaterProtected(x,y,z){
 const c=N/2;return qcDimName==='sift'&&Math.abs(x-c)<=4&&z>=c-8&&z<=c+8&&y>=23&&y<H;
}
function qcPrepareSiftSave(s){
 if(qcDimName!=='sift')return;
 const discard=new Set();
 const old=s?.qcSiftLayout!==QC_SIFT_LAYOUT&&s?.qcSiftLayout!==QC_SIFT_SEEDED_LAYOUT;
 for(const [k,v] of Object.entries(edits))if(v===9||v===210){
  const i=+k,x=i%N,y=qcIndexY(i),z=((i/N)|0)%N;
  if(qcSiftWaterProtected(x,y,z))discard.add(i);
 }
 if(Array.isArray(s?.wl)){
  if(old)for(const [k,level] of s.wl)if(level>0&&edits[k]===210)discard.add(k);
  s.wl=s.wl.filter(([k])=>!discard.has(k));
 }
 for(const k of discard)delete edits[k];
}
const qcSiftFrameCells=new Map();
function qcLegacySiftFrame(p,id){return Array.isArray(p)&&inside(...p)&&qcSiftFrameCells.get(idx(...p))===id;}
function qcSiftRing(x,y,z,wall,active){
 // Four complete sides. The base is one block below the walkable portal cells.
 for(let a=-2;a<=2;a++)for(let h=-1;h<=4;h++){
  const edge=Math.abs(a)===2||h===-1||h===4;
  qcBuild(x+a,y+h,z,edge?wall:active?239:0);
  if(edge&&wall!==QC_REINFORCED_DEEPSLATE&&inside(x+a,y+h,z))qcSiftFrameCells.set(idx(x+a,y+h,z),wall);
 }
}
function qcSiftOre(x,y,z){
 const field=Math.sin((x+seed%21)*.52+y*.74)*Math.cos(z*.58-y*.63);
 return (field>.83&&qcDimNumber(x,y+801,z)>.78)||qcDimNumber(x,y+901,z)>.9982?465:250;
}
const qcSpringDistance=(a,b)=>Math.hypot(a+8,(b-2)*.91);
function qcGenerateFlatSift(){
 const c=N/2,blooms=[242,455,456,457];
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){
  qcBuild(x,0,z,11);
  for(let y=1;y<23;y++)qcBuild(x,y,z,qcSiftOre(x,y,z));
  qcBuild(x,23,z,qcDimensionBiome(x,z)==='Pearl Shoals'?230:209);
 }
 for(let x=3;x<N-3;x++)for(let z=3;z<N-3;z++){
  if(Math.abs(x-c)<14&&Math.abs(z-c)<12)continue;
  const n=qcDimNumber(x,508,z);
  if(n>(qcDimensionBiome(x,z)==='Turquoise Groves'?.969:.992))qcNativeTree(x,24,z,243,244,4+Math.floor(n*92)%3);
  else if(n<.095)qcBuild(x,24,z,blooms[Math.floor(n*481)%blooms.length]);
 }
 qcSiftTerrace(c,()=>23);
}
function* qcGenerateSift(){
 if(qcFlatTerrain)return qcGenerateFlatSift();
 const c=N/2,lower=new Uint8Array(N*N),upper=new Uint8Array(N*N),variable=qcSiftTerrainLayout===QC_SIFT_SEEDED_LAYOUT;
 const siftShift=(i,axis)=>qcDimNumber(i,2791+axis,11)*2-1;
 const lobes=[[.50,.50,.145],[.24,.27,.116],[.24,.66,.110],[.51,.22,.091],[.75,.25,.122],[.76,.64,.129],[.54,.78,.088]]
  .map(([x,z,r],i)=>variable&&i>0?
   [Math.round((x+.039*siftShift(i,0))*N),Math.round((z+.039*siftShift(i,1))*N),r*N*(1+.14*siftShift(i,2)),.8*siftShift(i,3)]:
   [Math.round(x*N),Math.round(z*N),r*N,0]);
 const phaseX=variable?3*siftShift(9,0):0,phaseZ=variable?3*siftShift(9,1):0;
 const yf=(x,z)=>x+N*z;
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){
  if(z===0&&x%8==0)yield;
  const k=yf(x,z),b=qcDimensionBiome(x,z);
  const land=Math.sin(x*.112+seed%22)*Math.cos(z*.089+phaseZ*.36)+Math.sin((x+z)*.071+phaseX*.41)*.42
   +(variable?.16*Math.sin(x*.066-z*.054+phaseZ):0);
  const shoal=b==='Pearl Shoals'||land<-.56;
  const pool=(shoal&&land<.34)||land<-.64;
  const floor=pool?3+Math.floor(.95+land*.55):Math.max(6,Math.floor(6+land*2.5));
  lower[k]=floor;
  qcBuild(x,0,z,11);
  for(let y=1;y<=floor;y++)qcBuild(x,y,z,y===floor?(pool?230:land>-.35?209:250):qcSiftOre(x,y,z));
  if(pool)for(let y=floor+1;y<=5;y++)qcBuild(x,y,z,210);
  const wav=Math.sin(x/7)*1.8+Math.cos(z/8)*1.5+Math.sin((x-z)/13)*1.4;
  // Keep the central return terrace's approach stable, but break the repeated outer silhouettes.
  const drift=variable?smooth(14,29,Math.hypot(x-c,z-c))*(.72*Math.sin(x/9+phaseX)*Math.cos(z/10+phaseZ)+.34*Math.sin((x+z)/11+phaseX)):0;
  let edge=-Infinity,relief=0;
  for(const [sx,sz,r,h] of lobes){const v=r-Math.hypot(x-sx,z-sz)+(wav+drift)*.65;if(v>edge){edge=v;relief=h}}
  if(edge<0)continue;
  const mesa=smooth(0,12,edge);
  const top=Math.round(19+mesa*5+(wav+drift)*.48+relief*mesa),low=Math.max(8,top-2-Math.round(5*mesa));
  upper[k]=top;
  for(let y=low;y<=top;y++)qcBuild(x,y,z,y===top?(b==='Pearl Shoals'?230:209):qcSiftOre(x,y,z));
 }
 // Small ponds are bowls with a solid top lip, never a sheet on the whole island.
 for(const [i,[sx,sz,rad]] of lobes.entries()){
  if(i===0||rad<8)continue;
  const x=sx+(i%2===0?2:-2)+(variable?Math.round(siftShift(i,4)):0),z=sz+2+(variable?Math.round(siftShift(i,5)):0),r=3+(i%2);
  let waterY=upper[yf(x,z)]-2;
  for(let a=-r-2;a<=r+2;a++)for(let b=-r-2;b<=r+2;b++){
   if(Math.hypot(a,b)>=r+1.3&&Math.hypot(a,b)<=r+2)waterY=Math.min(waterY,upper[yf(x+a,z+b)]-2);
  }
  if(waterY<15)continue;
  for(let a=-r-1;a<=r+1;a++)for(let b=-r-1;b<=r+1;b++){
   const d=Math.hypot(a,b);if(d>r+1.35)continue;
   const px=x+a,pz=z+b,k=yf(px,pz),top=upper[k];
   if(d<=r){
    for(let y=waterY+1;y<=Math.max(top+1,waterY+2);y++)qcBuild(px,y,pz,0);
    qcBuild(px,waterY-1,pz,250);qcBuild(px,waterY,pz,210);upper[k]=waterY;
   }else{
    const lip=Math.max(top,waterY+1);
    for(let y=waterY-1;y<=lip;y++)qcBuild(px,y,pz,d>r+1?250:230);
    upper[k]=lip;
   }
  }
 }
 // Two intentionally exposed springs send a narrow fall off the rim; all other ponds remain inland.
 for(const i of [2,5]){
  const [cx,cz,r]=lobes[i];
  let at=null;
  for(let a=Math.floor(r)-3;a<=r+4&&!at;a++)for(let b=-5;b<=5;b++){
   const x=cx+a,z=cz+b,top=upper[yf(x,z)];
   if(top>=16&&!upper[yf(x+1,z)]&&upper[yf(x-1,z)]&&upper[yf(x,z-1)]&&upper[yf(x,z+1)]){at=[x,top+1,z];break}
  }
  if(!at)continue;
  const [x,y,z]=at;
  for(const [a,b] of [[-1,0],[0,1],[0,-1]])qcBuild(x+a,y,z+b,250);
  qcBuild(x,y,z,210);
 }
 // Reserve the terrace and spring before planting, including two blocks for crowns.
 const nearGate=(a,b)=>(Math.abs(a)<=6&&Math.abs(b)<=10)||
  (Math.abs(a)<=7&&Math.abs(b-4)<=7)||qcSpringDistance(a,b)<=7.8;
 const blooms=[242,455,456,457];
 for(let x=3;x<N-4;x++)for(let z=3;z<N-4;z++){
  const k=x+N*z,b=qcDimensionBiome(x,z);
  for(const [top,island] of [[lower[k],false],[upper[k],true]]){
   if(!top||isWater(get(x,top,z))||get(x,top+1,z))continue;
   const roll=qcDimNumber(x,island?508:509,z);
   const space=[1,2,3,4,5,6,7].every(j=>!get(x,top+j,z));
   if(roll>(b==='Turquoise Groves'?.936:.974)&&space&&!(island&&nearGate(x-c,z-c)))qcNativeTree(x,top+1,z,243,244,4+Math.floor(roll*92)%3);
   else if(roll>(island?.58:.52))qcBuild(x,top+1,z,blooms[Math.floor(roll*481)%blooms.length]);
  }
 }
 qcSiftTerrace(c,(x,z)=>upper[yf(x,z)]);
}
function qcSiftTerrace(c,heightAt){
 qcPlatform(c,24,c+4,5,209);
 // Wide planted terrace and a fully dry path through both sides of the return frame.
 for(let z=c-8;z<=c+8;z++)for(let a=-4;a<=4;a++){
  qcBuild(c+a,23,z,Math.abs(a)>=3?209:250);
  for(let h=0;h<=5;h++)qcBuild(c+a,24+h,z,0);
 }
 qcSiftRing(c,24,c-4,generatorVersion>=18?QC_REINFORCED_DEEPSLATE:250,true);
 // Keep a dry rim around the healing spring and taper it into the island.
 for(let a=-13;a<=-5;a++)for(let b=-3;b<=7;b++){
  const d=qcSpringDistance(a,b);
  if(d>5)continue;
  const x=c+a,z=c+b,top=heightAt(x,z),water=d<=2.65;
  const bank=23+Math.round(((top||19)-23)*smooth(3.65,5,d));
  const surface=water?22:bank;
  for(let y=Math.min(top||19,21);y<surface;y++)qcBuild(x,y,z,250);
  qcBuild(x,surface,z,water?210:209);
  for(let y=surface+1;y<=Math.max(24,top+1);y++)qcBuild(x,y,z,0);
 }
}

function* qcGenerateDimension(){
 data=new Uint16Array(qcDataLength());
 if(qcDimName==='nether')yield* qcGenerateNether();
 else if(qcDimName==='end')yield* qcGenerateEnd();
 else yield* qcGenerateSift();
}
function qcEndVaultSilverfish(x,y,z){
 // This free square is off the frame, clear of the vault fixtures, and
 // outside the four-block torch suppression radius of the corner lighting.
 const p=[x,y,z+4];
 if(!inside(...p)||qcGateBlockEdited(...p)||qcGateBlockEdited(x,y-1,z+4)||
    get(...p)!==0||!qcSolid(get(x,y-1,z+4)))return;
 qcBuild(...p,452);
 qcGeneratedSpawner('silverfish',...p);
}
function qcPearlArrivalMite(){
 if(Math.random()>=.05||mobs.filter(m=>m.qcType==='endermite'&&!m.dead&&Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z)<12).length>=4)return;
 if(qcAddMob('endermite',[P.x,P.y,P.z])){
  dirty=true;spawnParticles(P.x-.5,P.y+.14,P.z-.5,'#a264b0',6);
 }
}

function qcBuildGateVault(kind){
 const [x,y,z]=qcGateSite(kind),wall=kind==='end'?23:247;
 if(qcGateLayouts[kind]?.drySite&&qcWetBox(x,y,z,8,7,-2,6)){
  // Seal the outer layer if even the deepest candidate intersects a liquid pocket.
  for(let i=x-8;i<=x+8;i++)for(let j=z-7;j<=z+7;j++)for(let h=y-2;h<=y+6;h++){
   const id=get(i,h,j);
   if(isWater(id)||isLava(id))qcBuild(i,h,j,3);
  }
 }
 for(let a=-7;a<=7;a++)for(let b=-6;b<=6;b++)for(let h=-1;h<=5;h++){
  const flatLegacy=kind==='end'&&worldConfig.type==='flat'&&y>=8;
  if(flatLegacy&&y+h>12)continue;
  const edge=Math.abs(a)===7||Math.abs(b)===6||h===-1||h===5||(flatLegacy&&y+h===12);
  qcBuild(x+a,y+h,z+b,edge?wall:0);
 }
 // The entrance is carved by the separate persistent layout pass below.
 for(const a of [-5,5])for(const b of [-4,4])qcBuild(x+a,y,z+b,kind==='end'?35:224);
 if(kind==='end'){
  if(typeof qcGeneratedChest==='function'&&!qcGateBlockEdited(x+5,y,z+3))qcGeneratedChest('stronghold',x+5,y,z+3);
  qcEndVaultSilverfish(x,y,z);
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   const edge=Math.abs(a)===2||Math.abs(b)===2,corner=Math.abs(a)===2&&Math.abs(b)===2;
   qcBuild(x+a,y-1,z+b,197);
   if(edge&&!corner)qcBuild(x+a,y,z+b,qcProgress.endUnlocked?234:233);
   if(!edge&&qcProgress.endUnlocked)qcBuild(x+a,y,z+b,236);
  }
 }else{
  qcSiftRing(x,y,z-5,generatorVersion>=18?QC_REINFORCED_DEEPSLATE:247,qcProgress.siftUnlocked);
  for(const a of [-2,0,2])qcBuild(x+a,y,z-3,220);
  if(typeof qcGeneratedChest==='function'&&!qcGateBlockEdited(x+5,y,z+3))qcGeneratedChest('treasure',x+5,y,z+3);
 }
}
function qcReplaceEndLayout(){
 const old=qcGateLayouts.end?.site,p=qcDefaultGateSite('end'),[x,y,z]=p;
 const valid=Array.isArray(old)&&old.length===3&&old.every(Number.isInteger)&&old[0]>=9&&old[0]<N-9&&old[1]>=2&&old[1]+5<H&&old[2]>=8&&old[2]<N-8;
 return{site:valid?old:[x,worldConfig.type==='flat'?6:y,z],underground:true};
}
function qcSourceEndPortal(){
 const x=Math.floor(P.x),y=Math.floor(P.y),z=Math.floor(P.z);
 let near=null,d=Infinity;
 for(let dx=-4;dx<=4;dx++)for(let dy=-2;dy<=2;dy++)for(let dz=-4;dz<=4;dz++){
  if(get(x+dx,y+dy,z+dz)!==236)continue;
  const q=dx*dx+dy*dy+dz*dz;if(q<d){d=q;near=[x+dx,y+dy,z+dz]}
 }
 return near;
}
function qcLandFromEnd(from){
 const c=Array.isArray(from)&&from.length===3&&from.every(Number.isInteger)&&inside(...from)?from:qcGateSite('end');
 const [x,y,z]=c;
 for(let r=1;r<=8;r++)for(const dy of [0,1,-1,2,-2,3,-3])for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
  if(Math.abs(dx)+Math.abs(dz)!==r)continue;
  const a=x+dx,b=y+dy,d=z+dz;
  if(!inside(a,b+1,d)||get(a,b,d)!==0||get(a,b+1,d)!==0||!qcEggSupport(a,b,d)||collides(a+.5,b,d+.5,STAND_HEIGHT))continue;
  if(QC_PORTAL_BLOCKS.has(get(a,b-1,d)))continue;
  P.x=a+.5;P.y=b;P.z=d+.5;P.vy=0;P.fallPeak=null;dirty=true;return;
 }
 [P.x,P.y,P.z]=findDrySpawn();P.vy=0;P.fallPeak=null;dirty=true;
}

function qcWetBox(x,y,z,rx,rz,low,high){
 for(let h=high;h>=low;h--)for(let i=x-rx;i<=x+rx;i++)for(let j=z-rz;j<=z+rz;j++){
  const id=get(i,y+h,j);
  if(isWater(id)||isLava(id))return true;
 }
 return false;
}
function qcDryVault(kind,layout){
 if(layout.site===qcGateLayouts[kind]?.site)return qcGateLayouts[kind];
 const [cx,cy,cz]=layout.site,other=qcGateSite(kind==='end'?'sift':'end');
 // Try dry land first, then descend below the seabed in ocean worlds.
 for(const land of [true,false])for(let r=0;r<=24;r+=3)
 for(let dx=-r;dx<=r;dx+=3)for(let dz=-r;dz<=r;dz+=3){
  if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
  const x=cx+dx,z=cz+dz;
  if(x<9||x>=N-9||z<8||z>=N-8||Math.abs(x-other[0])<20&&Math.abs(z-other[2])<18)continue;
  if(land&&qcGateSurface(x,z)==null)continue;
  for(let y=land?cy:2;y>=(land?Math.max(3,cy-3):2);y--){
   if(qcWetBox(x,y,z,8,7,-2,6))continue;
   if(land&&qcWetBox(x,y,z,7,6,7,H-y-1))break;
   return {...layout,drySite:true,site:[x,y,z]};
  }
 }
 return {...layout,drySite:true,site:[cx,2,cz]};
}
function qcGenerateOverworldGates(){
 if(qcDimName!=='overworld'||!qcStructuresEnabled())return;
 qcGateLayouts.end=qcDryVault('end',qcReplaceEndLayout());
 qcBuildGateVault('end');qcRememberStructure('stronghold',qcGateLayouts.end.site);qcBuildDeepDarkCaveLinks('end');
 qcGateLayouts.sift=qcDryVault('sift',qcChooseDeepDarkLayout());
 qcBuildGateVault('sift');qcRememberStructure('sift',qcGateLayouts.sift.site);qcBuildDeepDarkCaveLinks();
}
function qcOnNote(p,pitch){
 if(!qcStructuresEnabled()||qcDimName!=='overworld'||qcProgress.siftUnlocked)return false;
 const [x,y,z]=qcGateSite('sift'),[a,b,c]=p,offset=a-x;
 if(b!==y||c!==z-3||![-2,0,2].includes(offset))return false;
 const now=performance.now();
 if(now>qcPuzzle.until)qcPuzzle.step=0;
 const need=[-2,0,2][qcPuzzle.step];
 if(offset!==need){
  qcPuzzle.step=offset===-2?1:0;qcPuzzle.until=now+2700;
  qcSay('Play left → middle → right, quickly.','Быстро: левый → средний → правый.','Швидко: лівий → середній → правий.','Toca rápido: izquierda → centro → derecha.');
  return true;
 }
 if(!qcPuzzle.step)qcPuzzle.until=now+2700;
 qcPuzzle.step++;
 if(qcPuzzle.step===3){
  qcProgress.siftUnlocked=true;qcPuzzle.step=0;
  for(let dx=-1;dx<=1;dx++)for(let dy=0;dy<4;dy++)setBlock(x+dx,y+dy,z-5,239);
  sfx('hiss');qcSay('The Sift gate awakens!','Портал Сифта открылся!','Портал Сіфту відкрився!','¡Se abrió el portal de Sift!');save();
 }
 return true;
}

let qcGatePeers=new Map();
const qcGateKind=id=>id===231||id===232?'nether':id===239?'sift':id===236||id===238?'end':null;
const qcGatePeerKey=(from,to,kind,point)=>from+'>'+to+':'+kind+':'+point.join(',');
const qcGateSavedPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isInteger)&&p.every(v=>Math.abs(v)<1024);
function qcRestoreGatePeers(rows){
 qcGatePeers=new Map();
 for(const r of Array.isArray(rows)?rows.slice(-240):[]){
  if(!Array.isArray(r))continue;
  const [a,b,k,p,q]=r;if(a===b||!QC_DIMENSIONS.includes(a)||!QC_DIMENSIONS.includes(b)||!['nether','sift','end'].includes(k)||!qcGateSavedPoint(p)||!qcGateSavedPoint(q))continue;
  qcGatePeers.set(qcGatePeerKey(a,b,k,p),[a,b,k,p.slice(),q.slice()]);
 }
}
function qcRecordGatePeer(from,to,kind,p,q){
 if(!p||!q)return;
 const remember=(a,b,u,v)=>{
  const key=qcGatePeerKey(a,b,kind,u);
  qcGatePeers.delete(key);qcGatePeers.set(key,[a,b,kind,u.slice(),v.slice()]);
 };
 remember(from,to,p,q);remember(to,from,q,p);
 while(qcGatePeers.size>240)qcGatePeers.delete(qcGatePeers.keys().next().value);
}
function qcCanonicalGate(p){
 const id=get(...p);let [x,y,z]=p;
 if(id===231||id===232||id===239){
  const onZ=id===232;
  for(let n=0;n<32&&get(x,y-1,z)===id;n++)y--;
  for(let n=0;n<32&&get(x-(onZ?0:1),y,z-(onZ?1:0))===id;n++)if(onZ)z--;else x--;
 }else if(id===236||id===238){
  for(let i=0;i<32;i++){
   if(get(x-1,y,z)===id)x--;else if(get(x,y,z-1)===id)z--;else break;
  }
 }
 return [x,y,z];
}
function qcClosestGate(kind,to,at,limit=Infinity){
 let best=null,d=limit*limit;
 for(const k of qcPortalCells){
  const p=qcPortalIndex(k),id=get(...p);
  if(qcGateKind(id)!==kind||qcPortalDestination(id)!==to)continue;
  const q=(p[0]+.5-at[0])**2+(p[1]+.45-at[1])**2+(p[2]+.5-at[2])**2;
  if(q<d){d=q;best=p}
 }
 return best;
}
function qcTravelPortalOrigin(to,point){
 const p=qcGateSavedPoint(point)&&inside(...point)&&qcPortalDestination(get(...point))===to?point:qcPortalCellAt(P.x,P.y,P.z,playerHeight());
 if(p&&qcPortalDestination(get(...p))===to)return p;
 const kinds=to==='nether'?['nether']:to==='end'?['end']:to==='sift'?['sift']:qcDimName==='nether'?['nether']:qcDimName==='end'?['end']:['sift'];
 for(const kind of kinds){const q=qcClosestGate(kind,to,[P.x,P.y,P.z],8);if(q)return q}
 return null;
}
function qcGateLandingSafe(p){
 if(qcDimName==='nether'?!qcNetherLandingSafe(p):!qcRespawnSafe(p))return false;
 const [x,y,z]=p.map(Math.floor);
 for(let yy=y-1;yy<=y+1;yy++){
  const id=get(x,yy,z);
  if(id===QC_MAGMA_BLOCK||id===QC_POWDER_SNOW||QC_SPIKES.has(id)||qcIsFire(id))return false;
 }
 return !qcPortalAt(...p,STAND_HEIGHT);
}
function qcLandAroundGate(center,kind){
 const [x,y,z]=center,id=get(...center);
 const place=(a,b,c)=>{
  const p=[a+.5,b,c+.5];if(!qcGateLandingSafe(p))return false;
  qcSetTravelPoint(p);bodyHeight=STAND_HEIGHT;return true;
 };
 // Prefer the door's open front/back at its floor, stepping along wide frames as needed.
 if(id===231||id===232||id===239){
  const onZ=id===232;
  for(let i=0;i<22;i++){
   const a=x+(onZ?0:i),c=z+(onZ?i:0);if(get(a,y,c)!==id)break;
   for(const d of [1,-1])if(place(a+(onZ?d:0),y,c+(onZ?0:d)))return true;
  }
 }
 for(let r=0;r<=8;r++)for(const dy of [0,1,-1,2,-2,3,-3,4,-4])for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
  if(Math.abs(dx)+Math.abs(dz)===r&&place(x+dx,y+dy,z+dz))return true;
 }
 if(qcDimName==='nether'&&(id===231||id===232)){
  // The existing Nether helper can add a single dry step beside a floating gate.
  const onZ=id===232;
  for(let i=0;i<22;i++){
   const a=x+(onZ?0:i),c=z+(onZ?i:0);if(get(a,y,c)!==id)break;
   for(const d of [1,-1]){
    const xx=a+(onZ?d:0),zz=c+(onZ?0:d),p=[xx+.5,y,zz+.5];
    if(!qcNetherLandingSafe(p,true)||qcPortalAt(...p,STAND_HEIGHT))continue;
    setBlock(xx,y-1,zz,199);return place(xx,y,zz);
   }
  }
 }
 return false;
}
function qcLandAtOverworldFallback(){
 const place=p=>{
  if(!Array.isArray(p)||p.length<3||!p.slice(0,3).every(Number.isFinite)||!qcGateLandingSafe(p))return false;
  qcSetTravelPoint(p);bodyHeight=STAND_HEIGHT;return true;
 };
 // A blocked, flooded or removed return portal must not trap players in another dimension.
 for(const p of [qcCommandPlayerSpawn,qcCustomWorldSpawn,findDrySpawn()])if(place(p))return true;
 const c=Math.floor(N/2);
 for(let r=0;r<=c;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
  if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
  const x=c+dx,z=c+dz;if(!inside(x,1,z))continue;
  for(let y=H-2;y>MIN_Y;y--){
   if(qcSolid(get(x,y-1,z))&&place([x+.5,y,z+.5]))return true;
  }
 }
 // Void worlds can lack a floor entirely. Add one block only in a column of empty air.
 const y=H-2;
 for(let r=0;r<=c;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
  if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
  const x=c+dx,z=c+dz;if(!inside(x,y,z)||get(x,y-1,z)||get(x,y,z)||get(x,y+1,z))continue;
  const p=[x+.5,y,z+.5];if(collides(...p,STAND_HEIGHT)||touchesCactus(...p)||qcPortalAt(...p,STAND_HEIGHT))continue;
  setBlock(x,y-1,z,3);return place(p);
 }
 return false;
}

function qcArriveThroughGate(from,to,kind,source,linked,legacyEnd){
 const valid=p=>qcGateSavedPoint(p)&&inside(...p)&&qcGateKind(get(...p))===kind&&qcPortalDestination(get(...p))===from;
 let point=null;
 if(valid(linked))point=qcCanonicalGate(linked);
 else if(kind==='end'&&to==='overworld'&&valid(legacyEnd))point=qcCanonicalGate(legacyEnd);
 else{
  // There is an entry pad but no linked portal block until the dragon opens the fountain.
  const center=kind==='end'&&to==='end'?qcEndExitCenter().map((v,i)=>v-(i===1?0:1)):null;
  const at=(linked||center||source).map((v,i)=>v+(i===1?0:.5));
  const target=qcClosestGate(kind,from,at);
  if(target)point=qcCanonicalGate(target);
  else if(center)point=center;
 }
 return point&&qcLandAroundGate(point,kind)?point:null;
}

function qcRestoreDimension(s){
 qcRestoreGatePeers(s?.qcGatePeers);
 P.qcSiftSpawn=qc15ValidSiftSpawn(s?.qcSiftSpawn)?s.qcSiftSpawn.slice():null;
 qcDimName=QC_DIMENSIONS.includes(s?.dimension)?s.dimension:'overworld';
 qcNetherLayout=qcDimName==='nether'&&[2,QC_NETHER_FORT_LAYOUT,QC_NETHER_TERRAIN_LAYOUT].includes(s?.qcNetherLayout)?s.qcNetherLayout:1;
 qcEndLayout=qcDimName==='end'&&s?.qcEndLayout===2?2:1;
 qcSiftTerrainLayout=qcDimName==='sift'&&s?.qcSiftLayout===QC_SIFT_SEEDED_LAYOUT?QC_SIFT_SEEDED_LAYOUT:QC_SIFT_LAYOUT;
 qcGateLayouts={};for(const k of ['end','sift']){const l=s?.qcGateLayouts?.[k];if(l&&typeof l==='object')qcGateLayouts[k]=l}
 qcLastEye=-Infinity;
 qcVisits={};if(s?.dimensions&&typeof s.dimensions==='object')for(const d of QC_DIMENSIONS){
  const raw=s.dimensions[d];
  if(d!==qcDimName&&raw&&typeof raw==='object'&&raw.seed===s.seed&&raw.edits&&typeof raw.edits==='object')
   qcVisits[d]={...raw,dimensions:undefined,dimensionProgress:undefined,dimension:d};
 }
 qcProgress={endUnlocked:s?.dimensionProgress?.endUnlocked===true,brewers:s?.dimensionProgress?.brewers&&typeof s.dimensionProgress.brewers==='object'?s.dimensionProgress.brewers:{}, endDefeated:s?.dimensionProgress?.endDefeated===true,dragonEggAwarded:s?.dimensionProgress?.dragonEggAwarded===true,siftUnlocked:s?.dimensionProgress?.siftUnlocked===true};
 qcPortalDelay=1.4;qcPortalMustLeave=true;qcPuzzle={step:0,until:0};qcHealT=0;qcPortalSoundClock=0;
 qcPortalMobQueue={};for(const d of QC_DIMENSIONS){
  const rows=s?.qcPortalMobQueue?.[d];
  if(Array.isArray(rows))qcPortalMobQueue[d]=rows.filter(e=>e&&typeof e==='object').slice(0,48);
 }
}
function qcDimensionSave(){return{qcSiftSpawn:P.qcSiftSpawn?.slice()||null,qcGatePeers:[...qcGatePeers.values()],dimension:qcDimName,qcDepthVersion:1,qcFlatTerrain,qcNetherLayout:qcDimName==='nether'?qcNetherLayout:undefined,qcEndLayout:qcDimName==='end'?qcEndLayout:undefined,dimensions:qcVisits,qcPortalMobQueue,dimensionProgress:qcProgress,qcGateLayouts,qcSiftLayout:qcDimName==="sift"?qcSiftTerrainLayout:undefined}}
async function qcTravel(to,respawning=false,options={}){
 if(qcWorldLoading)return false;
 let result=false;
 try{result=await qcWithWorldLoading(to,()=>qcTravelWorld(to,respawning,options))}
 catch(e){console.error('Dimension load failed',e);worldLoaded=false;show(false);panoramaMenu=true;qcWorldError()}
 if(worldLoaded){save();if(result)sfx('plc')}
 return result;
}
async function qcTravelWorld(to,respawning=false,options={}){
 respawning=respawning===true&&(to==='overworld'||to==='sift'&&P.qcSiftSpawn)&&gameMode==='survival'&&P.hp===0&&!qcHardcore;
 if((P.hp===0&&!respawning)||qcHardcoreDead||!QC_DIMENSIONS.includes(to)||to===qcDimName||!worldLoaded)return false;
 const sourceDimension=qcDimName,portalOrigin=options.portal?qcTravelPortalOrigin(to,options.portalCell):null,portalKind=portalOrigin?qcGateKind(get(...portalOrigin)):null;
 if(options.portal&&!portalKind)return false;
 const portalSource=portalKind?qcCanonicalGate(portalOrigin):null;
 const peer=portalKind?qcGatePeers.get(qcGatePeerKey(sourceDimension,to,portalKind,portalSource))?.[4]:null;
 const rollback=options.portal?worldPayload():null;
 if(rollback){
  rollback.qcPortalMobQueue=Object.fromEntries(Object.entries(qcPortalMobQueue).map(([d,rows])=>[d,rows.slice()]));
  qcNearbyTamedTravel(to);
 }
 const current=worldPayload(),snapshot={...current};delete snapshot.invWear;delete snapshot.armorWear;
 const target=options.point,reference=target?null:to==='nether'&&!options.command?current.p:null;
 for(const k of ['dimensions','qcPortalMobQueue','dimensionProgress','enderChest','inv','ar','hotbar','activeSlot','hp','hg','gamerules','mode','hardcore','hardcoreDead','xp','experience','qcXp','qcBossFlags','qcTags','qcPoison','qcBurn','qcElixirs','invStacks','hotStacks','qcOffHand','qcCompassSpawn','qcGatePeers'])delete snapshot[k];
 const fromEnd=qcDimName==='end'&&to==='overworld';
 if(qcDimName==='overworld'&&to==='end'){const p=qcSourceEndPortal();if(p)snapshot.qcEndPortalFrom=p}
 const visits={...qcVisits,[qcDimName]:snapshot},landing=visits[to];
 delete visits[to];
 const spawn=to==='overworld'||to==='nether'?null:qcDimensionSpawn(to);
 const next={
  ...landing,v:current.v,seed,generatorVersion,dimension:to,qcSiftSpawn:current.qcSiftSpawn,qcNetherLayout:to==='nether'?(landing?landing.qcNetherLayout:QC_NETHER_TERRAIN_LAYOUT):undefined,qcEndLayout:to==='end'?(landing?landing.qcEndLayout===2?2:1:2):undefined,qcSiftLayout:to==='sift'?(landing?landing.qcSiftLayout:QC_SIFT_SEEDED_LAYOUT):undefined,qcFlatTerrain:landing?landing.qcFlatTerrain===true:worldConfig.type==='flat',qcSiftCoralsEnabled:to==='sift'&&(!landing||landing.qcSiftCoralsEnabled===true),dimensions:visits,qcGatePeers:current.qcGatePeers,qcPortalMobQueue,dimensionProgress:qcProgress,
  worldConfig:current.worldConfig,qcGateLayouts:current.qcGateLayouts,qcDeepSurfaceClassic:current.qcDeepSurfaceClassic,qcOceanRuinsEnabled:current.qcOceanRuinsEnabled,qcOceanRuinClusters:current.qcOceanRuinClusters,qcWarmOceansEnabled:current.qcWarmOceansEnabled,qcSparseCaveLavaEnabled:current.qcSparseCaveLavaEnabled,qcDirtPocketsEnabled:current.qcDirtPocketsEnabled,qcFancyOakEnabled:current.qcFancyOakEnabled,qcMountainOresEnabled:current.qcMountainOresEnabled,qcDeepPowderEnabled:current.qcDeepPowderEnabled,edits:landing?.edits||{},p:respawning?null:target?[...target,P.yaw,P.pitch]:options.portal||to==='nether'?null:landing?.p||spawn,sp:landing?.sp||spawn,
  inv:current.inv,ar:current.ar,hotbar:current.hotbar,invStacks:current.invStacks,hotStacks:current.hotStacks,qcOffHand:current.qcOffHand,qcCompassSpawn:current.qcCompassSpawn,qcWorldSpawn:current.qcWorldSpawn,qcPlayerSpawn:current.qcPlayerSpawn,qcWorldAge:current.qcWorldAge,qcWorldDay:current.qcWorldDay,qcTickRate:current.qcTickRate,qcTickFrozen:current.qcTickFrozen,activeSlot:current.activeSlot,mode:current.mode,hardcore:current.hardcore,hardcoreDead:current.hardcoreDead,
  hp:respawning?20:current.hp,hg:respawning?20:current.hg,qcSat:respawning?0:current.qcSat,gamerules:current.gamerules,xp:current.xp,experience:current.experience,qcXp:current.qcXp,qcBossFlags:current.qcBossFlags,qcTags:current.qcTags,
  enderChest:current.enderChest,qcGolden:respawning?null:current.qcGolden,qcPoison:respawning?null:current.qcPoison,qcBurn:respawning?null:current.qcBurn,qcElixirs:respawning?null:current.qcElixirs,posture:current.posture,invWear:current.invWear,armorWear:current.armorWear
 };
 try{
  await start(false,next);
  if(target){
   if(collides(...target,STAND_HEIGHT))throw new Error('qc-blocked-command');
   qcSetTravelPoint(target);bodyHeight=STAND_HEIGHT;
  }else if(respawning){
   if(!qcResetRespawnPosition(to==='sift'?qcResolveBedSpawn(P.qcSiftSpawn):undefined))throw new Error(to==='sift'?'qc-missing-sift-bed':'No safe Overworld spawn');
   }else if(options.portal){
    const arrived=qcArriveThroughGate(sourceDimension,to,portalKind,portalSource,peer,landing?.qcEndPortalFrom);
    if(!arrived){
     if(to!=='overworld'||!qcLandAtOverworldFallback())throw new Error('qc-unsafe-portal-arrival');
     qcSay('The return portal is blocked or missing. You arrived at a safe spot instead.','Обратный портал перекрыт или разрушен. Вы появились в безопасном месте.','Зворотний портал заблоковано або зруйновано. Ви з’явилися в безпечному місці.','El portal de regreso está bloqueado o no existe. Has llegado a un lugar seguro.');
    }
    P.yaw=current.p[3];P.pitch=current.p[4];
    if(arrived)qcRecordGatePeer(sourceDimension,to,portalKind,portalSource,arrived);
   }else if(to==='nether'){
    if(!qcLandAtNetherArrival(reference||qcNetherArrival||qcDimensionSpawn('nether')))throw new Error('qc-unsafe-nether-arrival');
   bodyHeight=STAND_HEIGHT;
  }else if(fromEnd)qcLandFromEnd(landing?.qcEndPortalFrom);
  qcRestorePortalMobs();qcPortalDelay=1.6;qcPortalMustLeave=true;await qcFinishWorldLoading();return true;
 }catch(e){
  if(!['qc-blocked-command','qc-unsafe-nether-arrival','qc-unsafe-portal-arrival','qc-missing-sift-bed'].includes(e.message))console.error('Dimension change failed',e);
  await start(false,rollback||current);await qcFinishWorldLoading();
   if(e.message==='qc-unsafe-portal-arrival')qcSay('No safe space next to the destination portal.','Рядом с порталом назначения нет безопасного места.','Поруч із порталом призначення немає безпечного місця.','No hay espacio seguro junto al portal de destino.');
   if(e.message==='qc-unsafe-nether-arrival')qcSay('Clear a dry landing next to the Nether portal.','Освободи безопасное место рядом с порталом в Незере.','Звільни безпечне місце біля порталу в Незері.','Despeja un lugar seguro junto al portal del Nether.');
  return false;
 }
}
function qcDragonDefeated(){
 if(qcDimName!=='end')return;
 qcProgress.endDefeated=true;qcSetEndExit(true);qcAwardDragonEgg();
 qcSay('The return portal is open!','Портал домой открыт!','Портал додому відкрито!','¡El portal de regreso está abierto!');save();
}
function qcDragonRevived(){
 if(qcDimName!=='end')return;
 qcProgress.endDefeated=false;qcSetEndExit(true);save();
}
const qcEndDragonDefeated=()=>!!qcProgress.endDefeated;
function qcPortalDestination(id){
 if(id===231||id===232)return qcDimName==='nether'?'overworld':'nether';
 if(id===236&&qcDimName==='overworld')return 'end';
 if(id===238&&qcDimName==='end'&&qcProgress.endDefeated)return 'overworld';
 if(id===239)return qcDimName==='sift'?'overworld':'sift';
 return null;
}
function qcGateSound(id){
 return id===239?'portal-sift':id===236||id===238?'portal-end':'portal-nether';
}
function qcPortalNearby(dt){
 qcPortalSoundClock-=dt;if(qcPortalSoundClock>0)return;
 qcPortalSoundClock=.45;
 let kBest=-1,dist=5.5*5.5;
 for(const k of qcPortalCells){
  const [x,y,z]=qcPortalIndex(k),d=(x+.5-P.x)**2+(y+.5-P.y)**2+(z+.5-P.z)**2;
  if(d<dist){dist=d;kBest=k}
 }
 if(kBest<0)return;
 const [x,y,z]=qcPortalIndex(kBest);qcPortalSoundClock=2.4+Math.random()*.9;
 sfx(qcGateSound(get(x,y,z)),{x:x+.5,y:y+.5,z:z+.5});
}
function qcPortalCellAt(x,y,z,height=1.8){
 const a=Math.floor(x),b=Math.floor(z);
 for(let h=Math.floor(y-.12);h<=Math.floor(y+Math.min(.75,height-.08));h++){
  const id=get(a,h,b);
  if(id===236||id===238){if(y>h+.45||y+height<h+.02)continue;}
  else if((id===231||id===239)&&Math.abs(z-b-.5)>.38||id===232&&Math.abs(x-a-.5)>.38)continue;
  const gate=qcPortalDestination(id);if(gate)return[a,h,b];
 }
 return null;
}
function qcPortalAt(x,y,z,height=1.8){const p=qcPortalCellAt(x,y,z,height);return p?qcPortalDestination(get(...p)):null}
function qcStepPortalMob(m,dt){
 if(m.qcSitting){m.qcGateTicks=0;return false}
 if(m.qcType==='dragon'||m.qcType==='wither'||m.qcType==='warden'||m.fish||m.qcType==='axolotl')return false;
 const gate=qcPortalAt(m.x,m.y,m.z,QC_TYPES[m.qcType]?.h??1.2);
 if(!gate){m.qcGateTicks=0;m.qcGateExit=false;return false}
 if(m.qcGateExit)return false;
 m.qcGateTicks=(m.qcGateTicks||0)+dt;
 const near=Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z)<3;
 if(m.qcGateTicks<(m.tame&&near?.06:.38))return false;
 return qcSendPortalMob(m,gate);
}
function qcSendPortalMob(m,gate){
 if(m.qcSitting||!mobs.includes(m))return false;
 const egg=pickedEgg(m),type=m.qcType;
 if(!type&&!EGGS.has(egg))return false;
 const waiting=qcPortalMobQueue[gate]??(qcPortalMobQueue[gate]=[]);
 if(waiting.length>=48)return false;
 waiting.push({type,egg,p:[m.x,m.y,m.z],hp:m.hp,yaw:m.yaw,tame:m.tame===true,coat:m.coat,
  name:m.qcName,...qcMountGearState(m),ridden:m.kind==='horse'&&m.qcMountRider==='local',qcCourt:m.qcCourt,qcBreedDelay:m.qcBreedDelay,cargo:m.qcCargo||undefined,cargoCopy:m.qcCargoCopy||undefined,elixirs:qcElixirState(m,QC_MOB_ELIXIRS),wool:m.kind==='sheep'?m.drop:undefined,sheared:m.sheared,shearTime:m.shearTime,qcHasTrident:m.qcHasTrident,qcUndeadLoadout:m.qcUndeadLoadout||undefined,qcIceCarrier:m.qcIceCarrier===true,qcBaby:m.qcBaby,qcBabyUntil:m.qcBabyUntil});
 qcClearMount(m);qcRestoreMobTint(m);disposeMesh(m.mesh);mobs.splice(mobs.indexOf(m),1);dirty=true;return true;
}
function qcNearbyTamedTravel(to){
 const ridden=qcMountForPlayer();if(ridden?.kind==='horse'&&!ridden.dead&&ridden.hp>0)qcSendPortalMob(ridden,to);
 // Only move a tame mob that actually entered the same gate; no long-distance teleport.
 for(const m of [...mobs])if(m.tame===true&&!m.qcSitting&&!m.dead&&m.hp>0&&Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z)<2&&qcPortalAt(m.x,m.y,m.z,QC_TYPES[m.qcType]?.h??1.2)===to)
  qcSendPortalMob(m,to);
}
function qcRestorePortalMobs(){
 const incoming=qcPortalMobQueue[qcDimName];if(!incoming?.length)return;
 const remain=[];
 for(const v of incoming){
  if(!v||!(Object.hasOwn(QC_TYPES,v.type)||EGGS.has(v.egg)))continue;
  const h=Math.ceil(QC_TYPES[v.type]?.h??1.2);
  const i=incoming.indexOf(v),a=i*2.39,r=2.2+Math.sqrt(i),p=qcMobSpot(P.x+Math.cos(a)*r,P.z+Math.sin(a)*r,h,P.y,9);
  if(!p||qcPortalAt(...p,h)){remain.push(v);continue}
  let m;
  if(Object.hasOwn(QC_TYPES,v.type))m=qcAddMob(v.type,p,v);
  else if(spawnEggMob(v.egg,...p,v))m=mobs.at(-1);
  if(!m){remain.push(v);continue}
  m.qcPortalSaved=true;m.qcGateExit=true;
  if(v.ridden&&m.kind==='horse'&&m.tame&&m.qcSaddle&&!qcRidingMount&&!collides(m.x,m.y+qcMountSeatHeight(m),m.z,STAND_HEIGHT)){
   m.qcMountRider='local';qcRidingMount=m;P.fly=false;qcSetTravelPoint([m.x,m.y+qcMountSeatHeight(m),m.z]);
  }
  const name=qcCleanTag(v.name);if(name)qcSetMobName(m,name);
 }
 qcPortalMobQueue[qcDimName]=remain;
}
function qcStepDimension(dt){
 qcPortalNearby(dt);
 if(qcPortalMobQueue[qcDimName]?.length&&!qcPortalDelay&&Math.random()<dt*.7)qcRestorePortalMobs();

 qcPortalDelay=Math.max(0,qcPortalDelay-dt);
 const ride=qcMountForPlayer(),portalCell=qcPortalCellAt(P.x,P.y,P.z,playerHeight())||(ride?.kind==='horse'?qcPortalCellAt(ride.x,ride.y,ride.z,QC_TYPES.horse.h):null),gate=portalCell?qcPortalDestination(get(...portalCell)):null;
 if(!gate)qcPortalMustLeave=false;
 else if(!qcPortalDelay&&!qcPortalMustLeave){void qcTravel(gate,false,{portal:true,portalCell});return true}
 const inHealingWater=(qcDimName==='sift'||qcDimName==='overworld')&&gameMode!=='spectator'&&P.hp>0&&[.13,Math.min(playerHeight()-.1,1.13)].some(offset=>{
  const x=Math.floor(P.x),z=Math.floor(P.z),at=P.y+offset,y=Math.floor(at);
  return qcAquaticFluid(get(x,y,z))===210&&at<y+waterHeight(x,y,z)/16;
 });
 if(inHealingWater){
  qcHealT+=dt;if(qcHealT>=.8){qcHealT=0;if(P.hp<20){P.hp=Math.min(20,P.hp+2);updateStatsUI();dirty=true}}
 }else qcHealT=0;
 if(qcDimName==='end'&&P.y<2&&!P.fly&&gameMode!=='spectator'){
  if(gameMode==='survival')damagePlayer(20,true,null,'void');
  else{[P.x,P.y,P.z]=qcDimensionSpawn('end');P.vy=0}
 }
 return false;
}
const QC_NETHER_GATE_MAX=21;
function qcFindNetherFrame(cx,cy,cz,axis){
 const col=axis?cz:cx,fixed=axis?cx:cz,kind=axis?232:231,max=QC_NETHER_GATE_MAX;
 const at=(u,y)=>axis?[fixed,y,u]:[u,y,fixed];
 const read=(u,y)=>get(...at(u,y));
 const open=(u,y)=>{const p=at(u,y),id=get(...p);return inside(...p)&&(id===0||id===kind||qcIsFire(id))};
 // A clicked frame block borders an interior tile on one edge, or diagonally at a corner.
 for(const [du,dy] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]]){
  const u=col+du,y=cy+dy;if(!open(u,y))continue;
  let left=u,right=u,bottom=y,top=y;
  while(u-left<max&&open(left-1,y))left--;
  while(right-u<max&&open(right+1,y))right++;
  while(y-bottom<max&&open(u,bottom-1))bottom--;
  while(top-y<max&&open(u,top+1))top++;
  const width=right-left+1,height=top-bottom+1;
  if(width<2||height<3||width>max||height>max)continue;
  const edge=col>=left-1&&col<=right+1&&cy>=bottom-1&&cy<=top+1&&
   (col===left-1||col===right+1||cy===bottom-1||cy===top+1);
  if(!edge)continue;
  let ok=true;
  for(let a=left;a<=right&&ok;a++)if(read(a,bottom-1)!==197||read(a,top+1)!==197)ok=false;
  for(let b=bottom;b<=top&&ok;b++)if(read(left-1,b)!==197||read(right+1,b)!==197)ok=false;
  if(!ok)continue;
  for(let a=left;a<=right&&ok;a++)for(let b=bottom;b<=top;b++)if(!open(a,b)){ok=false;break}
  if(ok)return {at,kind,left,right,bottom,top};
 }
 return null;
}
function qcTryNetherFrame(cx,cy,cz){
 if(get(cx,cy,cz)!==197)return false;
 for(const axis of [0,1]){
  const frame=qcFindNetherFrame(cx,cy,cz,axis);if(!frame)continue;
  const {at,kind,left,right,bottom,top}=frame;
  for(let a=left;a<=right;a++)for(let b=bottom;b<=top;b++)setBlock(...at(a,b),kind);
  qcSay('Nether portal lit.','Портал в Незер зажжён.','Портал до Незеру запалено.','Portal del Nether encendido.');
  sfx('hiss');save();return true;
 }
 return false;
}
let qcPortalCollapsing=false;
function qcCollapseNetherGate(x,y,z,was){
 if(qcPortalCollapsing||was!==197&&was!==231&&was!==232)return;
 const queue=[...QC_PORTAL_DIRECTIONS.map(([a,b,c])=>[x+a,y+b,z+c])],pending=new Set();
 for(let i=0;i<queue.length;i++){
  const [a,b,c]=queue[i],kind=get(a,b,c);if(kind!==231&&kind!==232)continue;
  if(was!==197&&kind!==was)continue;
  if(was===197&&((kind===231&&c!==z&&i<6)||(kind===232&&a!==x&&i<6)))continue;
  const k=idx(a,b,c);if(pending.has(k))continue;
  pending.add(k);
  const dirs=kind===231?[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]]:[[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]];
  for(const [u,v,w] of dirs)if(get(a+u,b+v,c+w)===kind)queue.push([a+u,b+v,c+w]);
 }
 if(!pending.size)return;
 qcPortalCollapsing=true;try{for(const k of pending)setBlock(...qcPortalIndex(k),0)}finally{qcPortalCollapsing=false}
 sfx('portal-nether',{x,y,z});
}
function qcTryEndFrame(x,y,z){
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
  const cx=x+a,cz=z+b;
  if(Math.max(Math.abs(a),Math.abs(b))!==2||Math.min(Math.abs(a),Math.abs(b))>1)continue;
  let ok=true;
  for(let u=-2;u<=2&&ok;u++)for(let w=-2;w<=2;w++){
   if(Math.max(Math.abs(u),Math.abs(w))===2&&Math.min(Math.abs(u),Math.abs(w))<=1&&get(cx+u,y,cz+w)!==234){ok=false;break}
  }
  if(!ok)continue;
  let changed=false;
  for(let u=-1;u<=1&&ok;u++)for(let w=-1;w<=1;w++){
   const id=get(cx+u,y,cz+w);
   if(!inside(cx+u,y,cz+w)||id!==236&&id!==0&&!PLANT.has(id)&&!isSnowLayer(id)){ok=false;break}
   changed||=id!==236;
  }
  if(!ok||!changed)continue;
  for(let u=-1;u<=1;u++)for(let w=-1;w<=1;w++)setBlock(cx+u,y,cz+w,236);
  // Player-built portals should not remotely open the generated stronghold.
  if(qcGateLayouts.end&&qcGateSite('end').every((v,i)=>v===[cx,y,cz][i]))qcProgress.endUnlocked=true;
  sfx('portal-end',{x:cx,y,z:cz});
  qcSay('The End portal is active.','Портал в Край открыт.','Портал до Енду відкрито.','El portal del End está activo.');save();return true;
 }
 return false;
}
function qcDimensionInteract(put,id){
 if(!put)return false;
 const h=ray();if(!h)return id===303?qcGuideEye():false;
 const [x,y,z]=h.c,target=get(x,y,z),gate=qcPortalDestination(target);
 if(gate){
  if(sneakDown()||gameMode==='creative'&&QC_PORTAL_BLOCKS.has(id))return false;
  if(!qcPortalDelay&&!qcPortalMustLeave)void qcTravel(gate,false,{portal:true,portalCell:h.c});return true;
 }
 if(id===79&&target===197&&(qcDimName==='overworld'||qcDimName==='nether')){const ignited=qcTryNetherFrame(x,y,z);if(ignited)qcWearItem(id);return ignited;}
 if(id===303&&target===233&&qcDimName==='overworld'){
  setBlock(x,y,z,234);
  if(gameMode==='survival'){qcTakeInvStack(id,qcHeldStack(id),1);renderBar()}
  qcTryEndFrame(x,y,z);sfx('plc');return true;
 }
 return id===303?qcGuideEye():false;
}
function qcDimensionWaterTint(x,z){
 const a=.5+.5*Math.sin(x*.20+z*.1), b=.5+.5*Math.cos(z*.18-x*.06);
 return [.30+.52*a,.47+.42*b,.85+.15*(1-a)];
}
const QC_DIM_SKY={nether:{'Nether Wastes':'#782730','Soul Sand Valley':'#4c4657','Basalt Deltas':'#41404b','Crimson Forest':'#742026','Warped Forest':'#1b6471'},end:{'End Barrens':'#3f2267','Violet Groves':'#4b285e'},sift:{'Pearl Shoals':'#9f8acf','Crimson Isles':'#a75476','Turquoise Groves':'#517c9b'}};
function qcDimensionFrame(dt,preview){
 if(qcDimName==='overworld'){sun.visible=moon.visible=true;for(const c of clouds)c.visible=cfg.showClouds;return false}
 const k=weatherVisualReady?1-Math.exp(-dt*2.2):1;weatherVisualReady=true;
 const col=QC_DIM_SKY[qcDimName][qcDimensionBiome(P.x,P.z)];
 scene.background.lerp(new THREE.Color(col),k);scene.fog.color.copy(scene.background);
 scene.fog.far=cfg.fog?Math.min(cfg.dist,qcDimName==='nether'?45:70):camera.far;
 scene.fog.near=scene.fog.far*.46;
 mats[0].color.setScalar(qcDimName==='nether'?.85:1);mats[1].color.copy(mats[0].color);mats[3].color.copy(mats[0].color);
 sun.visible=moon.visible=weather.visible=false;for(const c of clouds)c.visible=false;
 isRaining=isThunder=isNight=false;
 if(rainGain&&audio)rainGain.gain.setTargetAtTime(0,audio.currentTime,.18);
 return true;
}

function qcFlatResources(){
 // Keep the building area level. Small groves and ore veins supply the portal route.
 const c=N/2;
 for(const [x,z] of [[c-14,c-12],[c+15,c+13],[c-18,c-9],[c+19,c+10]])qcNativeTree(x,13,z,8,10,5);
 for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++)for(let y=2;y<=8;y++){
  if(get(x,y,z)!==3)continue;
  const n=qcCaveRandom(x>>1,810+y,z>>1);
  if(n<(y===2?.012:y===3?.025:.055))qcBuild(x,y,z,y===2?88:y===3?26:y<6?25:y===8?64:24);
 }
}
function generate(){for(const _ of qcGenerateWorldSteps()){}}
function* qcGenerateWorldSteps(){
 qcNativeOakAxes.clear();qcNativeTreePlans.length=0;qcNativeTreeCells.clear();
 // New dry sites are chosen after terrain generation. Replay the same cave exclusions on load.
 const saved=qcGateLayouts;
 if(saved.end?.drySite||saved.sift?.drySite){
  qcGateLayouts={...saved};
  for(const kind of ['end','sift'])if(saved[kind]?.drySite)delete qcGateLayouts[kind];
 }
 try{yield* generateTerrain()}finally{qcGateLayouts=saved}
}
function qcPowderDriftDepth(x,z){
 const wx=x+seed%61,wz=z-seed%47;
 const drift=Math.sin(wx*.22)+Math.cos(wz*.23)+.09*Math.sin((wx+wz)*.49);
 return drift>=1.69?3:drift>=1.46?2:drift>=1.24?1:0;
}
let qcConnectedCaveMask=null;
const qcPlannedCave=k=>((qcConnectedCaveMask[k>>>3]>>>(k&7))&1)!==0;
function* qcPlanConnectedCaves(heights){
 // Three seeded networks. Each spine connects different depths, with winding
 // offshoots, wide pockets, and loops that reconnect instead of isolated noise blobs.
 const mask=new Uint8Array(Math.ceil(qcDataLength()/8)),sea=qcOceanTopY();
 const rand=(system,n)=>qcCaveRandom(system,n+8209,seed%139);
 const point=(x,y,z,r,ry=r*.67)=>[Math.max(5,Math.min(N-6,x)),Math.max(MIN_Y+7,Math.min(H-7,y)),Math.max(5,Math.min(N-6,z)),r,ry];
 function stamp([cx,cy,cz,r,ry],mouth=false){
  const maxR=r*1.12,maxY=ry*1.12;
  for(let x=Math.max(2,Math.floor(cx-maxR));x<=Math.min(N-3,Math.ceil(cx+maxR));x++){
   const dx=(x-cx)/r;
   for(let z=Math.max(2,Math.floor(cz-maxR));z<=Math.min(N-3,Math.ceil(cz+maxR));z++){
    const dz=(z-cz)/r,rr=dx*dx+dz*dz;
    if(rr>1.21)continue;
    const ground=heights[x+N*z],roof=mouth&&ground>sea+1?ground:ground-3;
    for(let y=Math.max(MIN_Y+5,Math.floor(cy-maxY));y<=Math.min(roof,Math.ceil(cy+maxY));y++){
     const dy=(y-cy)/ry;
     const edge=1+.13*Math.sin(x*.61+y*.27+seed%41)*Math.cos(z*.47-y*.29);
     if(rr+dy*dy>edge)continue;
     const k=idx(x,y,z);mask[k>>>3]|=1<<(k&7);
    }
   }
  }
 }
 const spline=(a,b,c,d,t)=>b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d)));
 function* path(nodes,mouth=false){
  let budget=0;
  for(let i=0;i<nodes.length-1;i++){
   const a=nodes[Math.max(0,i-1)],b=nodes[i],c=nodes[i+1],d=nodes[Math.min(nodes.length-1,i+2)];
   const steps=Math.max(4,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1],c[2]-b[2])/.96));
   for(let j=0;j<=steps;j++){
    const t=j/steps;
    stamp(point(spline(a[0],b[0],c[0],d[0],t),spline(a[1],b[1],c[1],d[1],t),spline(a[2],b[2],c[2],d[2],t),mix(b[3],c[3],t),mix(b[4],c[4],t)),mouth&&i===nodes.length-2&&t>.48);
    if(++budget>=15){budget=0;yield;}
   }
  }
 }
 const sweep=rand(4,1)*Math.PI*2;
 for(let system=0;system<3;system++){
  const angle=sweep+Math.PI*2/3*system+(rand(system,2)-.5)*.18;
  const cx=N*.5+Math.cos(angle)*(31+rand(system,3)*7),cz=N*.5+Math.sin(angle)*(31+rand(system,4)*7);
  const turns=(rand(system,5)>.5?1:-1)*(2.5+rand(system,6)*2.1);
  const spine=[];
  for(let i=0;i<=8;i++){
   const t=i/8,a=angle+turns*t+(rand(system,10+i)-.5)*.57;
   const radius=12+rand(system,30+i)*10,y=mix(43+rand(system,60)*5,-54+rand(system,61)*4,t)+(rand(system,70+i)-.5)*6;
   spine.push(point(cx+Math.cos(a)*radius,y,cz+Math.sin(a)*radius,3.0+rand(system,90+i)*1.35));
  }
  yield* path(spine);
  for(let band=0;band<4;band++){
   const i=band*2,a=spine[i],b=spine[i+2];
   const heading=Math.atan2(b[2]-a[2],b[0]-a[0])+(band%2===0?-1:1)*(1.0+rand(system,110+band)*.55);
   const r=9+rand(system,118+band)*8;
   const mx=(a[0]+b[0])*.5+Math.cos(heading)*r,mz=(a[2]+b[2])*.5+Math.sin(heading)*r;
   const y=(a[1]+b[1])*.5+(rand(system,126+band)-.5)*15;
   const branch=point(mx,y,mz,3.15+rand(system,130+band)*1.2);
   yield* path([a,branch,b]);
   const chamber=6.1+rand(system,140+band)*2.4;
   stamp(point(branch[0],branch[1],branch[2],chamber,3.8+rand(system,145+band)*2.0));
   yield;
   if(rand(system,150+band)>.34){
    const turn=heading+(band%2?-1:1)*.7,reach=9+rand(system,157+band)*5;
    const end=point(mx+Math.cos(turn)*reach,y+(rand(system,162+band)-.5)*9,mz+Math.sin(turn)*reach,2.5+rand(system,170+band)*.7);
    yield* path([branch,point(mix(mx,end[0],.55)-Math.sin(turn)*2,y+1.7,mix(mz,end[2],.55)+Math.cos(turn)*2,2.7),end]);
    stamp(point(end[0],end[1],end[2],4.8+rand(system,176+band)*2,3.2));
   }
  }
  // Pick a dry slope so the entrance never drains the ocean. Most of the
  // entrance remains covered until it reaches the final surface opening.
  const head=spine[0];
  let opening=null,best=-Infinity;
  for(let i=0;i<18;i++){
   const a=angle+i*2.399963,reach=9+i*.58;
   const x=Math.round(head[0]+Math.cos(a)*reach),z=Math.round(head[2]+Math.sin(a)*reach);
   if(x<5||z<5||x>=N-5||z>=N-5)continue;
   const h=heights[x+N*z];
   if(h<=sea+1||h>sea+28)continue;
   const score=8-reach*.29-Math.abs(h-sea-6)*.40+rand(system,185+i);
   if(score>best){best=score;opening=[x,h,z]}
  }
  if(opening){
   const [x,y,z]=opening;
   yield* path([head,point(mix(head[0],x,.75),mix(head[1],y,.55),mix(head[2],z,.75),2.55),point(x,y,z,2.35,2.72)],true);
  }
 }
 return mask;
}
// Leave the original seeded stone, caves, ores and structures in place. Excavate a
// few separate upper pockets only where there is solid natural rock around the envelope.
function* qcCarveUpperCaves(){
 const heights=qcAzaleaSurfaceHeights;
 if(generatorVersion<QC_UPPER_CAVE_GENERATOR||qcDimName!=='overworld'||worldConfig.type==='flat'||!heights)return;
 const rock=new Set([2,3,5,23,24,25,26,64,88,211,214,215,217,226,600,601,602,QC_DRIPSTONE_BLOCK,QC_DEEPSLATE,QC_COPPER_ORE,QC_EMERALD_ORE,QC_REDSTONE_ORE,QC_LAPIS_ORE,...qcDeepOreById.keys()]);
 const floor=10,roofClearance=10,sea=qcOceanTopY();
 const rand=(slot,attempt,channel)=>qcCaveRandom(slot*97+attempt,9180+channel,seed%4093);
 const target=rand(0,0,12)<.24?3:2;
 for(let slot=0;slot<target;slot++){
  const chamber=slot===0;
  for(let attempt=0;attempt<24;attempt++){
   const x=17+Math.floor(rand(slot,attempt,1)*(N-34)),z=17+Math.floor(rand(slot,attempt,2)*(N-34));
   const h=heights[x+N*z];
   if(h<=sea)continue;
   yield;
   const y=17+Math.floor(rand(slot,attempt,3)*Math.min(36,h-33));
   const angle=rand(slot,attempt,4)*Math.PI*2,c=Math.cos(angle),s=Math.sin(angle),phase=rand(slot,attempt,5)*Math.PI*2;
   const a=(chamber?9.1:7.2)+rand(slot,attempt,6)*(chamber?2.9:3.5),b=chamber?5.4+rand(slot,attempt,7)*2.3:2.2+rand(slot,attempt,7)*.9;
   const r=chamber?2.5+rand(slot,attempt,8)*1.15:1.6+rand(slot,attempt,8)*.65;
   const span=Math.ceil(a+3),cells=[];
   let blocked=false;
   for(let xx=x-span;xx<=x+span&&!blocked;xx++)for(let zz=z-span;zz<=z+span&&!blocked;zz++){
    const u=(xx-x)*c+(zz-z)*s,v=(zz-z)*c-(xx-x)*s;
    const w=v-(chamber?1.25:2.2)*Math.sin(u*.30+phase);
    if(Math.abs(u)>a+3||Math.abs(w)>b+2.5)continue;
    const middle=y+(chamber?.65:1.35)*Math.sin(u*.26+phase)+.24*Math.cos(w*.62);
    const ceiling=heights[xx+zz*N]-roofClearance;
    for(let yy=Math.floor(middle-r-2);yy<=Math.ceil(middle+r+2);yy++){
     const q=yy-middle,edge=1+.11*Math.sin(u*.63+w*.36+phase)*Math.cos(w*.57+q*.55);
     const d=(u/a)**2+(w/b)**2+(q/r)**2;
     if((u/(a+1.8))**2+(w/(b+1.8))**2+(q/(r+1.8))**2>1.13)continue;
     if(!rock.has(get(xx,yy,zz))){blocked=true;break;}
     if(d<=edge){
      if(yy<floor||yy>ceiling){blocked=true;break;}
      cells.push(idx(xx,yy,zz));
     }
    }
   }
   if(blocked||cells.length<(chamber?180:45))continue;
   for(const k of cells)data[k]=0;
   break;
  }
 }
}
function* generateTerrain(surfacePreview=false){
 if(!surfacePreview){
  qcConnectedCaveMask=null;
  qcAzaleaSurfaceHeights=null;qcVillageSites.length=0;qcVillageDoorways.clear();qcNativeVillageAxes.clear();qcIglooVillagers.length=0;
  qcSiftFrameCells.clear();qcHives.clear();qcGeneratedHives.clear();qcGeneratedHiveSupports.clear();qcAxolotlPools.length=0;
 }
 if(qcDimension()!=='overworld'){yield* qcGenerateDimension();return}
 if(worldConfig.type==='flat'&&!qcStructuresEnabled()){
  const layer=N*N;
  data=new Uint16Array(qcDataLength());
  data.fill(11,0,layer);
  data.fill(3,layer,9*layer);
  data.fill(2,9*layer,12*layer);
  data.fill(1,12*layer,13*layer);
  return;
 }
 if(generatorVersion===1){generateLegacy();return}

 data=new Uint16Array(qcDataLength());let a=seed;const rnd=()=>(a=a*16807%2147483647)/2147483647;
 const s1=seed%100,s2=(seed>>4)%100,s3=(seed>>8)%100;
 const tall=qcTallOverworld(),sea=qcOceanTopY(),shift=qcOverworldReliefShift();
 const biome=(x,z)=>Math.sin((x+s1)/28)*Math.cos((z+s2)/28);
 const height=(x,z)=>{
  if(worldConfig.type==='flat')return 12;
  const bm=getBiome(x,z);
  if(worldConfig.type==='biome'&&qcIsOceanBiome(bm))return 10+shift+Math.round(2*Math.sin(x/9)*Math.cos(z/11));
  if(generatorVersion<3&&bm==='Swamp')return 17+Math.round(Math.sin(x/7)*Math.cos(z/9)*2);
  const b=worldConfig.type==='biome'?.25:biome(x,z);
  let t=Math.max(0,Math.min(1,(b+.5)/.4));t=t*t*(3-2*t);
  const base=12+t*(7+4*Math.sin((x+s1)/9)+3.5*Math.cos((z+s2)/11));
  const detail=2*Math.sin((x+z+s3)/5)+1.5*Math.cos((x-z)/4);
  const ridge=t*Math.max(0,Math.sin((x+s2)/16)*Math.cos((z+s1)/16))*6;
  const v=base+detail+ridge,w=Math.max(0,Math.min(1,(b+.03)/.15,(.4-b)/.15));
  const normal=v+w*Math.max(0,18-v),swamp=17+Math.sin(x/7)*Math.cos(z/9)*2;
  const weight=generatorVersion>=3?biomeWeights(x,z)[2]:0;
  const baseHeight=mix(normal,swamp,weight),mountain=qcMountainWeight(x,z,b);
  const ledges=34+9*Math.sin((x+s1)/12)*Math.cos((z+s3)/13)+12*Math.abs(Math.sin((x+z+s2)/17)*Math.cos((x-z+s1)/21))+3.7*Math.sin((x-z)/4.5);
  // 1.5 adds seed-dependent foothills and mountain saddles without changing the saved grid.
  const shape=generatorVersion>=13?(1-weight)*(1.3*Math.sin((x+s3)/13)*Math.cos((z-s1)/15)+mountain*1.6*Math.sin((x-z+s2)/8)):0;
  const peaks=tall?mountain*(10+5*Math.sin((x+s1)/18)*Math.cos((z-s3)/16)+3*Math.cos((x-z+s2)/12)):0;
  return Math.max(7,Math.min(H-10,Math.round(mix(baseHeight,ledges,mountain)+shape+shift+peaks)));
 };
 const heights=new Uint8Array(N*N);
 for(let x=0;x<N;x++){
  if(surfacePreview&&x%4===0)yield;
  for(let z=0;z<N;z++)heights[x+N*z]=height(x,z);
 }
 if(!surfacePreview){
  qcAzaleaSurfaceHeights=heights;
  if(qcConnectedCaves()&&worldConfig.type!=='flat')qcConnectedCaveMask=yield* qcPlanConnectedCaves(heights);
 }
 const surface=(x,z)=>heights[x+N*z],bamboo=[],fancyOakSites=[];
 const waterLevel=worldConfig.type==='flat'?12:sea,snowy=[],vineStarts=[];
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){
  if(z===0&&x%4==0)yield;
  const h=surface(x,z),bm=getBiome(x,z),jungle=bm==='Jungle',swamp=bm==='Swamp',taiga=bm==='Taiga';
  const mountain=bm==='Mountains',alpineFrost=mountain&&h>=37+shift+Math.sin((x+z)/6)*5;
  const powderDepth=qcDeepPowderEnabled&&generatorVersion>=11&&alpineFrost&&worldConfig.type!=='flat'?qcPowderDriftDepth(x,z):0;
  const foothill=generatorVersion>=4&&h>=25+shift&&(mountain||qcMountainWeight(x,z)>.38+qcCaveRandom(x,31,z)*.19);
  let winter=bm==='Winter',desert=bm==='Desert';
  if(generatorVersion>=3&&worldConfig.type==='normal'){
   const [b]=climateAt(x,z),patch=Math.sin((x+z)/3)*Math.cos((x-z)/4);
   if(generatorVersion>=4){
    const coast=smooth(-.065,.138,b)*(1-smooth(.209,.423,b))*(1-qcMountainWeight(x,z,b)*.73);
    const frost=smooth(.205,.438,b);
    const mosaic=.24+qcCaveRandom(x,49,z)*.48+.12*Math.sin((x+z)/4.2)*Math.cos((x-z)/5.1);
    winter=!mountain&&!taiga&&frost>mosaic;
    desert=!mountain&&!taiga&&!winter&&coast>mosaic;
   }else{
    winter=!mountain&&b+.032*patch>.32;
    desert=!mountain&&!winter&&b+.035*patch>.05;
   }
  }
  for(let y=0;y<=Math.max(h,waterLevel);y++){
   if(qcConnectedCaveMask&&qcPlannedCave(idx(x,y,z)))continue;
   if(y===0){data[idx(x,y,z)]=11;continue}
   if(y>h){
    if(winter&&y===waterLevel){data[idx(x,y,z)]=56;continue}
    data[idx(x,y,z)]=9;
    continue;
   }
   if(!qcConnectedCaveMask&&worldConfig.type!=='flat'&&y>1&&y<h-2){
    if(generatorVersion>=4&&y<h-4){
     const tunnel=Math.cos((x+s3)/8)*Math.sin((z+s1)/9)+.7*Math.cos((z+y+s2)/7)*Math.sin((x-y)/8);
     const band=6+6*Math.sin((x+s2)/13)*Math.sin((z+s3)/15);
     if(y>=3&&y<=32&&tunnel>(tall?1.29:1.11)-.18*Math.sin((y+s1)/11)&&Math.abs(y-band-9*Math.sin((x+z)/21))<(tall?3.3:4.2)){
      data[idx(x,y,z)]=0;continue;
     }
    }
    if(generatorVersion>=5&&y>=3&&y<h-5&&(!tall||Math.sin((x+s1)/11)+Math.cos((z-s2)/14)>.32)&&qcLayerPassage(x,y,z)){data[idx(x,y,z)]=0;continue}
    const cave=Math.sin((x+s1)*.28)*Math.cos((y+s2)*.35)+Math.sin((z+s3)*.28)*Math.cos((x-y)*.25);
    if(cave>(tall?1.57:1.15)){data[idx(x,y,z)]=(generatorVersion<5&&y<10&&rnd()<(10-y)*.04)?87:0;continue}
   }
   const patch=Math.sin(x*.25)*Math.cos(z*.25)+.45*Math.sin((x+z)*.55)+.25*Math.cos((x-z)*.7);
   let blk=y<h-3?3:h<waterLevel?(swamp?2:patch>.3?5:patch<-.3?64:2):desert?5:y===h?(swamp?106:(h<=waterLevel+1&&worldConfig.type!=='flat'&&!jungle?5:1)):2;
   if(foothill&&y>=h-3)blk=y===h&&h>=47+shift&&mountain?55:3;
   if(!qcDeepPowderEnabled&&y===h&&generatorVersion>=11&&alpineFrost&&worldConfig.type!=='flat'){
    const drift=Math.sin((x+seed%61)*.29)+Math.cos((z-seed%53)*.37);
    if(drift>1.19&&qcCaveRandom(x,7840,z)<.64)blk=QC_POWDER_SNOW;
   }
   if(taiga&&h>waterLevel&&y===h){
    const q=qcCaveRandom(x,55,z),m=Math.cos((x-seed%73)/5)*Math.sin((z+seed%47)/6);
    blk=m*.26+q>.64?235:229;
   }
   if(worldConfig.type!=='flat'&&blk===3&&y<(tall?17:12)&&rnd()<(tall?.00015+Math.max(0,13-y)*.00030:(12-y)*.008))blk=88;
   else if(worldConfig.type!=='flat'&&blk===3&&rnd()<(tall?Math.max(.005,.016-y*.00011):.016))blk=24+(rnd()*3|0);
   if(worldConfig.type!=='flat'&&blk===3&&Math.sin(x*.7+s1)*Math.cos(y*.9)*Math.sin(z*.6+s3)>.45)blk=64;
   if(y===h&&h<waterLevel&&rnd()<.18)blk=64;
   if(bm==='Warm Ocean'&&h<waterLevel-1&&y>=h-1&&qcCaveRandom(x,y+2914,z)<(y===h?.86:.62))blk=5;
   if(powderDepth&&y>h-powderDepth&&[1,2,3,55,64].includes(blk))blk=QC_POWDER_SNOW;
   data[idx(x,y,z)]=blk;
   if((winter||alpineFrost)&&y===h)snowy.push([x,h,z]);
  }
 }
 if(qcFlatTerrain)qcFlatResources();
 for(let i=0;i<(worldConfig.type==='flat'?0:generatorVersion>=4?540:300);i++){
  const x=2+rnd()*(N-4)|0,z=2+rnd()*(N-4)|0,h=surface(x,z),bm=getBiome(x,z),jungle=bm==='Jungle',winter=bm==='Winter',taiga=bm==='Taiga';
  if(bm==='Desert'){
   if(h>waterLevel&&inside(x,h+1,z)&&(generatorVersion<4||get(x,h,z)===5)){
    if(rnd()<.45)qcWriteNativeCactus(x,h+1,z);
    else data[idx(x,h+1,z)]=62;
   }
   continue;
  }
  if((!jungle&&!taiga&&i>=90)||h<=waterLevel||qcIsOceanBiome(bm)||![1,106,229,235].includes(get(x,h,z))||get(x,h+1,z))continue;
  if(generatorVersion>=4){
   const nearby=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
   if(nearby.some(([dx,dz])=>{const a=x+dx,b=z+dz,y=surface(a,b);return y<=waterLevel||![1,2,106,229,235].includes(get(a,y,b))}))continue;
  }
  if(rnd()<.08&&inside(x,h+1,z))data[idx(x,h+1,z)]=rnd()<.5?43:rnd()<.4?44:rnd()<.5?45:91;
  if(taiga){
   const length=5+Math.floor(qcCaveRandom(x,h,z)*3),cold=h>=31+shift,leaf=leavesForWood(21,cold);
   data[idx(x,h,z)]=235;
   if(generatorVersion>=21){
    const core=[],crown=[[x,h+length+1,z,leaf]];
    for(let d=1;d<=length;d++)core.push([x,h+d,z,21]);
    for(let d=2;d<=length;d++){
     const radius=d===length?0:d===length-1?1:d%2===0?2:1;
     for(let a=-radius;a<=radius;a++)for(let b=-radius;b<=radius;b++)if((a||b)&&Math.abs(a)+Math.abs(b)<=radius+1)crown.push([x+a,h+d,z+b,leaf]);
    }
    const plan=qcPlanRoomyGrowth(core,crown,true,true);if(plan)qcWriteNativeTree(plan);
    continue;
   }
   for(let d=1;d<=length+1;d++)if(inside(x,h+d,z))data[idx(x,h+d,z)]=d===length+1?leaf:21;
   for(let d=2;d<=length;d++){
    const r=d===length?0:d===length-1?1:d%2===0?2:1;
    for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
     if((!a&&!b)||!inside(x+a,h+d,z+b)||Math.abs(a)+Math.abs(b)>r+1)continue;
     const k=idx(x+a,h+d,z+b);if(!data[k])data[k]=leaf;
    }
   }
   continue;
  }
  const wood=jungle?100:bm==='Swamp'?8:[8,19,21][i%3];
  data[idx(x,h,z)]=2;
  if(wood===8&&qcFancyOakEnabled&&qcCaveRandom(x,h+8312,z)<.22){fancyOakSites.push([x,h+1,z,winter]);continue}
  if(generatorVersion>=21){
   const core=[],crown=[];for(let y=1;y<=4;y++)core.push([x,h+y,z,wood]);
   for(let a=-2;a<=2;a++)for(let c=-2;c<=2;c++)for(let b=3;b<=6;b++)
    if(Math.abs(a)+Math.abs(c)+Math.max(0,b-4)*2<4)crown.push([x+a,h+b,z+c,leavesForWood(wood,winter)]);
   const plan=qcPlanRoomyGrowth(core,crown,true,true);if(plan)qcWriteNativeTree(plan);
  }else{
   for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=3;dy<=6;dy++)
    if(Math.abs(dx)+Math.abs(dz)+Math.max(0,dy-4)*2<4&&inside(x+dx,h+dy,z+dz))data[idx(x+dx,h+dy,z+dz)]=leavesForWood(wood,winter);
   for(let y=1;y<=4;y++)if(inside(x,h+y,z))data[idx(x,h+y,z)]=wood;
  }
   if(jungle&&rnd()<.75){const bx=x+(rnd()*5|0)-2,bz=z+(rnd()*5|0)-2;if(generatorVersion>=3)bamboo.push([bx,bz]);else for(let yy=1;yy<=3;yy++)if(inside(bx,h+yy,bz)&&!data[idx(bx,h+yy,bz)])data[idx(bx,h+yy,bz)]=102;}
   if(jungle&&rnd()<.55){const vx=x+(rnd()*5|0)-2,vz=z+(rnd()*5|0)-2;if(generatorVersion>=3)vineStarts.push([vx,h,vz]);else for(let yy=2;yy<=5;yy++)if(inside(vx,h+yy,vz)&&!data[idx(vx,h+yy,vz)])data[idx(vx,h+yy,vz)]=103;}
 }
 for(const [x,y,z,snow] of fancyOakSites){
  if(qcGrowFancyOak(x,y,z,snow,true))continue;
  const core=[],canopy=[];for(let j=0;j<4;j++)core.push([x,y+j,z,8]);
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let h=2;h<=5;h++)if(Math.abs(a)+Math.abs(b)+Math.max(0,h-3)*2<4)canopy.push([x+a,y+h,z+b,leavesForWood(8,snow)]);
  const small=qcPlanRoomyGrowth(core,canopy,true,generatorVersion>=21);
  if(small){if(generatorVersion>=21)qcWriteNativeTree(small);else for(const [a,b,c,id] of small)qcBuild(a,b,c,id);}
 }
 for(const [x,h,z] of snowy)if((data[idx(x,h,z)]===1||(generatorVersion>=4&&[3,55].includes(data[idx(x,h,z)])))&&!data[idx(x,h+1,z)])data[idx(x,h+1,z)]=83;
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){
  if(z===0&&x%12===0)yield;
  const h=surface(x,z);
  if(h<waterLevel-1&&rnd()<.1&&data[idx(x,h+1,z)]===9)data[idx(x,h+1,z)]=81;
 }
 for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++){
  if(z===1&&x%12===1)yield;
  const h=surface(x,z);
  if(h<waterLevel||h>waterLevel+1||![1,2,5,64].includes(data[idx(x,h,z)])||data[idx(x,h+1,z)]||rnd()>.2)continue;
  if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>data[idx(x+a,h,z+b)]===9))for(let y=1,n=1+rnd()*3;y<=n;y++)data[idx(x,h+y,z)]=77;
 }
 for(let i=0;i<(worldConfig.type==='flat'?0:1400);i++){
  const x=rnd()*N|0,z=rnd()*N|0,h=surface(x,z);
  if([1,106].includes(data[idx(x,h,z)])&&!data[idx(x,h+1,z)]){const k=rnd();data[idx(x,h+1,z)]=generatorVersion<4?(k<.78?43:k<.89?44:45):(k<.74?43:k<.86?44:k<.96?45:91)}
 }
 for(const [x,h,z] of vineStarts){
  for(let y=h+5;y>=h+2;y--)if(inside(x,y,z)&&!get(x,y,z)&&vineAnchored(x,y,z)){data[idx(x,y,z)]=103;break}
 }
 for(const [x,z] of bamboo){
  const h=surface(x,z);
  if(h<waterLevel||getBiome(x,z)!=='Jungle'||!bambooSoil(get(x,h,z)))continue;
  if([43,44,45,91].includes(get(x,h+1,z)))data[idx(x,h+1,z)]=0;
  for(let y=h+1;y<=h+3&&inside(x,y,z)&&!get(x,y,z);y++)data[idx(x,y,z)]=102;
 }
 if(generatorVersion>=4&&worldConfig.type!=='flat'){
  for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++){
   const h=surface(x,z);if(h<=waterLevel||!QC_TAIGA.slice(0,2).includes(get(x,h,z))||get(x,h+1,z))continue;
   const n=qcCaveRandom(x,57,z);
   if(n<.032)data[idx(x,h+1,z)]=237;
   else if(n<.066)data[idx(x,h+1,z)]=n<.047?255:158;
  }
  qcSwampPlants(heights,waterLevel);
  if(surfacePreview){yield;if(generatorVersion>=11)qcGenerateFoliage14(heights,waterLevel);return heights}
  yield* qcDressCaves(heights);yield;qcBuildGeodes(heights);
  // Small outcrops just below mountain summits, replacing only plain stone.
  for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
   const h=heights[x+N*z];
   if(getBiome(x,z)!=='Mountains')continue;
   for(let y=5;y<h-1;y++){
    if(get(x,y,z)===3&&qcCaveRandom(x,y+730,z)<.0025)data[idx(x,y,z)]=QC_EMERALD_ORE;
   }
   if(h<24||qcCaveRandom(x,413,z)>.026)continue;
   const y=h-Math.floor(qcCaveRandom(x,414,z)*5);
   for(const [a,b,c] of [[0,0,0],[1,0,0],[0,-1,0],[0,0,1]])
    if(get(x+a,y+b,z+c)===3)data[idx(x+a,y+b,z+c)]=226;
  }
  if(generatorVersion>=5){yield;qcCaveLava(heights);yield;const treasureRooms=qcStructuresEnabled()?qcTreasureRooms(heights):[];qcSurfaceClay(heights,waterLevel);qcMossPools(heights,treasureRooms);qcAzaleas(heights);if(generatorVersion>=6)qcCaveBerryVines(heights);if(generatorVersion>=10)qcSulfurPools(heights,treasureRooms);qcGenerateHives(heights);qcCopperVeins(heights)}
  if(generatorVersion>=8)qcRockDeposits(heights);
  if(generatorVersion>=11)qcGenerateFoliage14(heights,waterLevel);
  if(generatorVersion>=11)qcFarmFruits(heights);
 }
}

// These sites are deterministic metadata, rebuilt before loading player edits.
const qcVillageSites=[],qcNativeVillageBeds=[],qcVillageGravelRoads=new Set();
function qcVillageRoadTile(x,y,z,tile){
 if(tile===64)qcVillageGravelRoads.add(idx(x,y,z));
 return tile;
}
function qcRepairVillageFootings(){
 for(const road of qcVillageGravelRoads){
  if(data[road]!==64||Object.hasOwn(edits,road))continue;
  const x=road%N,z=Math.floor(road/N)%N,y=qcIndexY(road)-1,support=idx(x,y,z);
  if(support<0||Object.hasOwn(edits,support))continue;
  const below=data[support];
  if(qcLoosePasses(below)||qcLooseFragile(x,y,z,below))data[support]=3;
 }
}
const qcVillageLots=[[-7,-7,'farmer'],[7,-7,'smith'],[-7,7,'librarian'],[7,7,'cartographer']];
const QC_TERRAIN_APRON=7,qcTerrainApronOffsets=[];
for(let dz=-QC_TERRAIN_APRON;dz<=QC_TERRAIN_APRON;dz++)for(let dx=-QC_TERRAIN_APRON;dx<=QC_TERRAIN_APRON;dx++){
 const d=Math.hypot(dx,dz);
 if(d>0&&d<=QC_TERRAIN_APRON)qcTerrainApronOffsets.push([dx,dz,d]);
}
qcTerrainApronOffsets.sort((a,b)=>a[2]-b[2]);
const qcTerrainNativeTop=new Set([1,2,3,5,55,64,106,229,235,QC_POWDER_SNOW]);
function qcLandscapedPad(x,z,level,heights,extentX,extentZ,isCore,coreTop,foundation){
 const apron=QC_TERRAIN_APRON;
 const width=2*(extentX+apron)+1,depth=2*(extentZ+apron)+1;
 const core=new Uint8Array(width*depth),left=extentX+apron,back=extentZ+apron,cutTrunks=[];
 const replace=(px,py,pz,value)=>{
  if(!inside(px,py,pz))return;
  const k=idx(px,py,pz),prior=data[k];
  if(prior!==value&&qcLeafTreeTrunks.has(prior))cutTrunks.push([px,py,pz,prior]);
  qcOverwriteNativeTreeCell(k);data[k]=value;
 };
 for(let dz=-extentZ;dz<=extentZ;dz++)for(let dx=-extentX;dx<=extentX;dx++)
  if(isCore(dx,dz))core[dx+left+(dz+back)*width]=1;
 const inCore=(a,b)=>a>=0&&a<width&&b>=0&&b<depth&&core[a+b*width];
 for(let row=0;row<depth;row++)for(let column=0;column<width;column++){
  const dx=column-left,dz=row-back,px=x+dx,pz=z+dz;
  if(px<1||px>=N-1||pz<1||pz>=N-1)continue;
  const ground=heights[px+pz*N],center=core[column+row*width];
  let top=level;
  const material=get(px,ground,pz),cover=get(px,ground+1,pz);
  if(!center){
   if(ground<qcOceanTopY()||ground>=H-1||!qcTerrainNativeTop.has(material)||isWater(cover)||isLava(cover)||cover===56)continue;
   if(ground===level)continue;
   const nearest=qcTerrainApronOffsets.find(([a,b])=>inCore(column+a,row+b));
   if(!nearest)continue;
   // A one-block rise per contour band; undisturbed terrain keeps its natural height.
   const tolerance=Math.max(1,Math.floor(nearest[2]));
   top=Math.min(level+tolerance,Math.max(level-tolerance,ground));
   if(top===ground)continue;
  }
  const natural=qcTerrainNativeTop.has(material)&&material!==QC_POWDER_SNOW?material:1;
  const surface=center?coreTop(dx,dz,natural):natural;
  // Keep stone foundations under buildings, natural soil on the exposed aprons.
  const under=center?foundation:surface===5?QC_SANDSTONE:surface===3||surface===64?3:2;
  for(let y=Math.min(top-1,ground);y<top;y++)replace(px,y,pz,under);
  replace(px,top,pz,surface);
  if(center){
   for(let y=top+1;y<H&&y<=Math.max(top+8,ground+9);y++)replace(px,y,pz,0);
  }else{
   for(let y=top+1;y<=ground;y++)replace(px,y,pz,0);
   for(let y=Math.max(top,ground)+1;y<H&&y<=ground+9;y++){
    const id=get(px,y,pz);
    if(PLANT.has(id)||isLeaf(id)||qcLeafTreeTrunks.has(id)||isSnowLayer(id))replace(px,y,pz,0);
   }
   if(isSnowLayer(cover)&&!get(px,top+1,pz))data[idx(px,top+1,pz)]=cover;
  }
 }
 if(generatorVersion<21)qcTrimStructureCanopy(cutTrunks);
}
function qcTrimStructureCanopy(cutTrunks){
 if(!cutTrunks.length)return;
 const candidates=new Map();
 for(const [x,y,z,trunk] of cutTrunks){
  for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++)for(let dy=-3;dy<=6;dy++){
   const a=x+dx,b=y+dy,c=z+dz;
   if(!inside(a,b,c))continue;
   const k=idx(a,b,c);
   if(!Object.hasOwn(edits,k)&&qcLeafSpecies.get(data[k])?.[1]===trunk)candidates.set(k,[a,b,c,trunk]);
  }
 }
 for(const [k,[x,y,z,trunk]] of candidates){
  let attached=false;
  for(let dx=-4;dx<=4&&!attached;dx++)for(let dz=-4;dz<=4&&!attached;dz++)for(let dy=-6;dy<=3;dy++){
   const a=x+dx,b=y+dy,c=z+dz;
   if(!inside(a,b,c))continue;
   const neighbor=idx(a,b,c);
   if((edits[neighbor]??data[neighbor])===trunk){attached=true;break}
  }
  if(!attached)data[k]=0;
 }
}
function qcVillageStyle(biome){
 if(generatorVersion>=18&&biome==='Desert')return [QC_SANDSTONE,QC_SMOOTH_SANDSTONE,58,QC_SANDSTONE,generatorVersion>=QC_VILLAGE_PATH_GENERATOR?QC_SMOOTH_SANDSTONE:QC_SANDSTONE];
 const road=generatorVersion>=QC_VILLAGE_PATH_GENERATOR?QC_DIRT_PATH:64;
 return ({
 Plains:[8,4,58,460,road],Desert:[8,QC_SANDSTONE,58,QC_SMOOTH_SANDSTONE,QC_SANDSTONE],
 Winter:[21,22,60,460,64],Taiga:[21,22,60,460,64],Jungle:[100,101,113,460,road]
})[biome]}
function qcVillageTerrain(x,z,heights){
 let low=Infinity,high=-Infinity,sum=0,count=0;
 for(let dz=-11;dz<=11;dz++)for(let dx=generatorVersion>=18?-12:-11;dx<=11;dx++){
  if(!qcVillageBaseCell(dx,dz))continue;
  const yy=heights[x+dx+(z+dz)*N];
  if(yy<qcOceanTopY()||yy>H-12||isWater(get(x+dx,yy,z+dz))||isWater(get(x+dx,yy+1,z+dz))||
     isLava(get(x+dx,yy,z+dz))||isLava(get(x+dx,yy+1,z+dz)))return null;
  low=Math.min(yy,low);high=Math.max(yy,high);if(high-low>9)return null;
  sum+=yy;count++;
 }
 const floor=Math.round(sum/count);
 for(const kind of ['end','sift']){
  const gate=qcGateLayouts[kind]?.site;
  if(gate&&Math.abs(gate[0]-x)<22&&Math.abs(gate[2]-z)<22&&gate[1]+7>=floor-5)return null;
 }
 return {x,z,floor,grade:high-low};
}
function qcVillageBaseCell(dx,dz){
 const x=Math.abs(dx),z=Math.abs(dz);
 if(generatorVersion>=18&&dx>=-12&&dx<=-8&&dz>=-3&&dz<=2)return true;
 return x<=1&&z<=10||z<=1&&x<=11||x>=3&&z>=3&&x<=11&&z<=11||x<=3&&z<=3||
   (x===7||x===8)&&z<=4||dx>=-11&&dx<=-9&&dz>=-3&&dz<=-2;
}
function qcVillageAnnexPad(x,z,floor,heights){
 // Keep the old brewer selection for saves made before randomized village layouts.
 if(generatorVersion<19&&qcCaveRandom(x,19303,z)>=.52)return null;
 const preferred=qcCaveRandom(x,19304,z)<.5?-1:1;
 for(const side of [preferred,-preferred]){
  const lotZ=z+side*16;
  if(lotZ<6||lotZ>=N-6)continue;
  const gateByHouse=['end','sift'].some(kind=>{
   const p=qcGateLayouts[kind]?.site;
   return p&&Math.abs(p[0]-x)<10&&Math.abs(p[2]-lotZ)<10&&p[1]+7>=floor-5;
  });
  if(gateByHouse)continue;
  let good=true;
  for(let dz=10;dz<=20&&good;dz++)for(let dx=-4;dx<=4;dx++){
   if(dz<12&&Math.abs(dx)>1)continue;
   const px=x+dx,pz=z+dz*side,py=heights[px+pz*N];
   if(Math.abs(py-floor)>4||py<qcOceanTopY()||[get(px,py,pz),get(px,py+1,pz)].some(v=>isWater(v)||isLava(v))){good=false;break}
  }
  if(good)return [0,side*16,'brewer'];
 }
 return null;
}
function qcVillageRandomLots(x,z,floor,heights){
 const requested=2+Math.floor(qcCaveRandom(x,19400,z)*4);
 const annex=requested===5?qcVillageAnnexPad(x,z,floor,heights):null;
 const roles=['farmer','smith','librarian','cartographer','mason','brewer']
  .map((role,i)=>({role,order:qcCaveRandom(x,19411+i,z)}))
  .sort((a,b)=>a.order-b.order).map(entry=>entry.role);
 const plots=[...qcVillageLots].sort(([ax,az],[bx,bz])=>
  qcCaveRandom(x+ax,19401,z+az)-qcCaveRandom(x+bx,19401,z+bz));
 if(annex)plots.push(annex);
 return plots.slice(0,requested).map(([dx,dz],i)=>[dx,dz,roles[i]]);
}
function qcVillageStairPair(roof){
 const result=[roof,roof];
 for(const [id,form] of qcStairs)if(form.block===roof&&!form.top){
  if(form.dir===3)result[0]=id;
  if(form.dir===1)result[1]=id;
 }
 return result;
}
function qcVillageHouse(centerX,centerZ,floor,offset,style,roofEdges,closeNewDoors){
 const [deltaX,deltaZ,role]=offset,[beam,wall,door,stone]=style;
 const x=centerX+deltaX,z=centerZ+deltaZ,entry=deltaZ<0?1:-1,level=floor+1;
 const put=(dx,dy,dz,id)=>{data[idx(x+dx,level+dy,z+dz)]=id};
 const windowBlock=generatorVersion>=19&&role==='smith'?QC_IRON_BARS:QC_CLEAR_PANE,wallBase=generatorVersion>=18&&wall===4?wall:stone,doorway={y:level,base:door,entry};
 for(let half=0;half<2;half++){
  const key=idx(x,level+half,z+entry*3);
  qcVillageDoorways.set(key,doorway);
  // Keep old seed-plus-edits baselines (including old clients); new worlds store closed doors as ordinary edits.
  if(closeNewDoors)edits[key]=door;
 }
 for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){
  put(dx,-1,dz,wall);
  if(Math.abs(dx)!==3&&Math.abs(dz)!==3)continue;
  for(let dy=0;dy<=2;dy++){
   const corner=Math.abs(dx)===3&&Math.abs(dz)===3;
   if(dx===0&&dz===entry*3&&dy<2){put(dx,dy,dz,DOOR_OPEN.get(door)||door);continue}
   const window=dy===1&&!corner&&(Math.abs(dx)===3&&dz===0||Math.abs(dz)===3&&Math.abs(dx)===2);
   put(dx,dy,dz,corner?beam:window?windowBlock:dy===0?wallBase:wall);
  }
 }
 for(let dx=-4;dx<=4;dx++){
  const ridge=4-Math.abs(dx),y=2+ridge;
  for(let dz=-4;dz<=4;dz++){
   put(dx,y,dz,dx===0?beam:roofEdges[dx<0?0:1]);
   if(generatorVersion>=18&&dx===0&&qcAxisBlocks.has(beam))qcNativeVillageAxes.set(idx(x,level+y,z+dz),3);
  }
  if(Math.abs(dx)<3)for(let dy=3;dy<y;dy++){put(dx,dy,-3,wall);put(dx,dy,3,wall)}
 }
 const workstation=role==='farmer'?(generatorVersion>=18?wall:QC_COMPOSTER):role==='smith'?QC15_BLAST_FURNACE:
  role==='librarian'?QC15_LECTERN:role==='brewer'?QC_BREWER:role==='mason'?QC_STONECUTTER:29;
 const bed=(dx,dz,extra=0)=>{
  put(dx,0,dz,48);put(dx,0,dz+1,116);
  if(generatorVersion>=18){
   const rank=role==='mason'?5:qcVillageLots.findIndex(lot=>lot[2]===role);
   const color=391+(Math.floor(qcCaveRandom(centerX,19305,centerZ)*14)+(rank<0?4:rank)+extra)%14;
   qcNativeVillageBeds.push([idx(x+dx,level,z+dz),idx(x+dx,level,z+dz+1),color]);
  }
 };
 bed(-2,-entry);
 put(2,0,-entry,workstation);
 const lampZ=-2*entry;
 put(2,0,lampZ,role==='librarian'?QC_BOOKSHELF:role==='smith'?stone:wall);put(2,1,lampZ,222);
 if(role==='smith'){
  const pedestal=idx(x+2,level,z+lampZ),lamp=idx(x+2,level+1,z+lampZ);
  // Older maps sometimes serialized the item's ID as terrain. Repair this exact
  // generated fixture only; removed or replaced pedestals stay as the player left them.
  if((generatorVersion<18&&!Object.hasOwn(edits,pedestal))||
     (edits[pedestal]===31&&(!Object.hasOwn(edits,lamp)||edits[lamp]===222)))edits[pedestal]=stone;
 }
 if(generatorVersion>=18){
  const mount=(dx,dy,dz,direction)=>{put(dx,dy,dz,35);qcNativeVillageAxes.set(idx(x+dx,level+dy,z+dz),direction);};
  mount(-2,1,-1,1);mount(2,1,1,2);
  mount(1,1,entry*4,entry>0?3:4);
 }
 put(0,-1,entry*4,stone);
 const home=[x-1,level,z-entry],work=[x+1,level,z-entry];
 const house={home,work,role};
 if(generatorVersion>=18){
  if(role==='farmer'||role==='librarian'){
   const mat=role==='farmer'?QC_WOOL_CARPETS[5]:QC_WOOL_CARPETS[11];
   put(0,0,-entry,mat);put(1,0,-entry,mat);
  }
  if(role==='brewer'){put(2,0,entry,QC_CAULDRON);house.job=[x+2,level,z-entry];}
  if(role==='mason'){put(-2,0,-2*entry,QC_CLAY);house.job=[x+2,level,z-entry];}
  if(role==='smith'&&generatorVersion>=19){
   put(-2,0,-2*entry,QC_GRINDSTONE);
   qcGeneratedChest('villageSmith',x-1,level,z-entry);
   house.job=[x+2,level,z-entry];
  }else if(role==='smith'){
   put(-2,0,-2*entry,QC_CLAY);put(-1,0,-2*entry,QC_STONECUTTER);
   bed(1,entry,5);
   house.mason={home:[x,level,z],work:[x-1,level,z-entry],job:[x-1,level,z-2*entry]};
  }
 }
 return house;
}
function qcGenerateVillages(closeNewDoors=false){
 qcVillageSites.length=0;qcVillageDoorways.clear();qcNativeVillageAxes.clear();qcNativeVillageBeds.length=0;qcVillageGravelRoads.clear();
 const heights=qcAzaleaSurfaceHeights;
 if(generatorVersion<15||qcDimName!=='overworld'||!heights||!qcStructuresEnabled()||worldConfig.type==='flat')return;
 const candidates=[];
 const startX=13+Math.floor(qcCaveRandom(0,19001,0)*6),startZ=13+Math.floor(qcCaveRandom(0,19002,0)*6);
 for(let x=startX;x<N-13;x+=6)for(let z=startZ;z<N-13;z+=6){
  const style=qcVillageStyle(getBiome(x,z));
  if(!style)continue;
  const plot=qcVillageTerrain(x,z,heights);
  if(plot)candidates.push({...plot,style,priority:plot.grade*.55+Math.hypot(x-N/2,z-N/2)*.035+qcCaveRandom(x,19003,z)*2});
 }
 candidates.sort((a,b)=>a.priority-b.priority||a.z-b.z||a.x-b.x);
 for(const {x,z,floor,style} of candidates){
  if(qcVillageSites.some(site=>Math.hypot(x-site.center[0],z-site.center[2])<43))continue;
  const [,roof,,stone,path]=style;
  let lots=qcVillageLots;
  if(generatorVersion>=19)lots=qcVillageRandomLots(x,z,floor,heights);
  else if(generatorVersion>=18){
   const oldBrewer=qcVillageAnnexPad(x,z,floor,heights);
   if(oldBrewer)lots=[...lots,oldBrewer];
  }
  const annex=lots.find(([,dz])=>Math.abs(dz)>11),farm=lots.some(([, ,role])=>role==='farmer');
  const annexRoad=(dx,dz)=>annex&&Math.sign(dz)===Math.sign(annex[1])&&Math.abs(dz)>=10&&Math.abs(dz)<12&&Math.abs(dx)<=1;
  const road=(dx,dz)=>Math.abs(dx)<=1&&Math.abs(dz)<=10||Math.abs(dz)<=1&&Math.abs(dx)<=11||
   lots.some(([a,b])=>Math.abs(a)===7&&(dx===a||dx===a+Math.sign(a))&&Math.sign(dz)===Math.sign(b)&&Math.abs(dz)<=4)||annexRoad(dx,dz);
  const pad=(dx,dz)=>{
   if(generatorVersion>=19){
    return Math.abs(dx)<=3&&Math.abs(dz)<=3||road(dx,dz)||lots.some(([a,b])=>Math.abs(dx-a)<=4&&Math.abs(dz-b)<=4)||
     farm&&dx>=-12&&dx<=-8&&dz>=-3&&dz<=2;
   }
   if(qcVillageBaseCell(dx,dz))return true;
   if(!annex||Math.sign(dz)!==Math.sign(annex[1]))return false;
   const zOffset=Math.abs(dz);
   return zOffset>=10&&zOffset<=20&&Math.abs(dx)<=(zOffset<12?1:4);
  };
  if(generatorVersion>=18)qcLandscapedPad(x,z,floor,heights,12,annex?20:11,pad,
   (dx,dz,natural)=>(generatorVersion>=19?road(dx,dz):Math.abs(dx)<=1||Math.abs(dz)<=1||(Math.abs(dx)===7||Math.abs(dx)===8)&&Math.abs(dz)<=4)?qcVillageRoadTile(x+dx,floor,z+dz,path):natural,stone);
  else for(let dz=-11;dz<=11;dz++)for(let dx=-11;dx<=11;dx++){
   if(!qcVillageBaseCell(dx,dz))continue;
   const px=x+dx,pz=z+dz,ground=heights[px+pz*N],street=Math.abs(dx)<=1||Math.abs(dz)<=1||(Math.abs(dx)===7||Math.abs(dx)===8)&&Math.abs(dz)<=4;
   for(let y=Math.min(floor-1,ground-1);y<=floor;y++)data[idx(px,y,pz)]=y===floor&&street?qcVillageRoadTile(px,y,pz,path):stone;
   for(let y=floor+1;y<=Math.max(floor+8,ground+9)&&y<H;y++)data[idx(px,y,pz)]=0;
  }
  for(const [dx,dz] of [[-2,-2],[-2,2],[2,-2],[2,2]]){
   for(let dy=1;dy<=2;dy++)data[idx(x+dx,floor+dy,z+dz)]=style[0];
   data[idx(x+dx,floor+3,z+dz)]=222;
  }
  // Paving anchors the crossing and joins the shorter side paths at each doorway.
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)data[idx(x+dx,floor,z+dz)]=qcVillageRoadTile(x+dx,floor,z+dz,path);
  if(generatorVersion<18)for(let dz=-3;dz<=-2;dz++)for(let dx=-11;dx<=-9;dx++){
   const channel=dx===-10&&dz===-3;
   data[idx(x+dx,floor,z+dz)]=channel?9:52;
   if(!channel)data[idx(x+dx,floor+1,z+dz)]=QC_WHEAT_START+1+Math.floor(qcCaveRandom(x+dx,19004,z+dz)*3);
  }
  const edges=qcVillageStairPair(roof);
  const houses=lots.map(lot=>qcVillageHouse(x,z,floor,lot,style,edges,closeNewDoors));
  const site={id:'village-'+x+'-'+z,center:[x,floor+1,z],houses};
  const brewer=lots.find(([, ,role])=>role==='brewer');
  if(brewer)site.brewer=[x+brewer[0],floor+1,z+brewer[1]];
  if(annex)site.annex=[x,floor+1,z+annex[1]];
  if(generatorVersion>=18){
   if(farm)site.farm=qcVillageBuildFarm(x,floor+1,z,path,stone);
   site.bell=qcVillageBuildWell(x,floor+1,z,style);
  }
  qcVillageSites.push(site);
  if(qcVillageSites.length>=2)break;
 }
 qcRepairVillageFootings();
}
/* Generator v16: one deterministic igloo on a safe snowy footprint. */
const QC_SNOW_BRICKS=15360,QC_SNOW_BRICKS_TILE=155,qcIglooVillagers=[],qcNativeIglooLadders=new Map();
T[QC_SNOW_BRICKS]=[QC_SNOW_BRICKS_TILE,QC_SNOW_BRICKS_TILE,QC_SNOW_BRICKS_TILE];
qcNameItem(QC_SNOW_BRICKS,['Snow Bricks','Снежные кирпичи','Снігові цеглини','Ladrillos de nieve']);
COL[QC_SNOW_BRICKS_TILE]='#e0ecf3';
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const localX=(x+((y>>2)&1)*4)%8,noise=(x*19+y*31+x*y*11)%13;
 cx.fillStyle=y%4===3||localX===7?'#b2c9d8':y%4===0?'#f5fcff':noise<4?'#d6e6ef':'#e8f3f9';
 cx.fillRect(QC_SNOW_BRICKS_TILE*16+x,y,1,1);
}
tex.needsUpdate=true;
function qcIglooSite(x,z,heights){
 const biome=getBiome(x,z);
 if(biome!=='Winter'&&!(biome==='Mountains'&&get(x,heights[x+z*N],z)===55))return null;
 if(qcVillageSites.some(site=>Math.abs(site.center[0]-x)<=17&&Math.abs(site.center[2]-z)<=19||
   site.annex&&Math.abs(site.annex[0]-x)<=10&&Math.abs(site.annex[2]-z)<=13))return null;
 const ground=heights[x+z*N],floor=ground-12;
 if(ground<19||ground>H-9)return null;
 let low=Infinity,high=-Infinity;
 for(let dz=-5;dz<=7;dz++)for(let dx=-5;dx<=5;dx++){
  const xx=x+dx,zz=z+dz,h=heights[xx+zz*N];
  if(h<18||isWater(get(xx,h+1,zz))||isLava(get(xx,h+1,zz))||Math.abs(h-ground)>4)return null;
  low=Math.min(low,h);high=Math.max(high,h);
 }
 if(high-low>6)return null;
 for(const kind of ['end','sift']){
  const p=qcGateLayouts[kind]?.site;
  if(p&&Math.abs(p[0]-x)<15&&Math.abs(p[2]-z)<15&&p[1]+7>floor&&p[1]-3<=ground)return null;
 }
 for(const k of qcGeneratedLoot.keys()){
  const [xx,yy,zz]=qcChestPos(k);
  if(Math.abs(xx-x)<=5&&Math.abs(zz-z)<=5&&yy>=floor-1&&yy<=ground+6)return null;
 }
 // Floor, tunnel and cell cannot become submerged through an adjacent cave.
 for(let y=floor;y<=ground;y++)for(let dz=-4;dz<=4;dz++)for(let dx=-5;dx<=5;dx++){
  const block=get(x+dx,y,z+dz);
  if(isWater(qcAquaticFluid(block))||isLava(block)||block===452||QC_PORTAL_BLOCKS.has(block))return null;
 }
 return {x,z,ground,floor,score:(high-low)*.5+qcCaveRandom(x,19101,z)*3};
}
function qcGenerateIgloos(){
 qcIglooVillagers.length=0;qcNativeIglooLadders.clear();
 const heights=qcAzaleaSurfaceHeights;
 if(generatorVersion<16||qcDimName!=='overworld'||!heights||!qcStructuresEnabled()||worldConfig.type==='flat')return;
 const candidates=[];
 for(let z=9;z<N-9;z+=5)for(let x=7;x<N-7;x+=5){
  const site=qcIglooSite(x,z,heights);if(site)candidates.push(site);
 }
 candidates.sort((a,b)=>a.score-b.score||a.z-b.z||a.x-b.x);
 if(!candidates.length)return;
 const {x,z,ground,floor}=candidates[0],brick=QC_SNOW_BRICKS,stone=460;
 const put=(dx,y,dz,block)=>{data[idx(x+dx,y,z+dz)]=block};
 if(generatorVersion>=18)qcLandscapedPad(x,z,ground,heights,5,7,
  (dx,dz)=>dx*dx+dz*dz<=18||Math.abs(dx)<=1&&dz>=3&&dz<=7,()=>55,3);
 else for(let dz=-5;dz<=7;dz++)for(let dx=-5;dx<=5;dx++){
  const h=heights[x+dx+(z+dz)*N];
  for(let y=Math.min(h,ground);y<=ground;y++)put(dx,y,dz,y===ground?55:3);
  for(let y=ground+1;y<=Math.min(H-1,Math.max(ground+6,h+9));y++)put(dx,y,dz,0);
 }
 const dome=[4,4,4,3,2,1];
 for(let dy=0;dy<dome.length;dy++)for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){
  const radius=dx*dx+dz*dz;
  if(radius>dome[dy]*dome[dy]+1)continue;
  if(dy===1&&radius<=10||dy===2&&radius<=10||dy===3&&radius<=4)continue;
  put(dx,ground+dy,dz,brick);
 }
 for(const side of [-1,1]){
  put(side*4,ground+2,0,56);
  put(side*3,ground+1,0,brick);
  put(side*3,ground+2,0,QC_REDSTONE_TORCH);
 }
 for(let dz=3;dz<=7;dz++){
  for(let dx=-1;dx<=1;dx++)put(dx,ground,dz,brick);
  for(const dx of [-1,1]){put(dx,ground+1,dz,brick);put(dx,ground+2,dz,brick)}
  put(0,ground+1,dz,0);put(0,ground+2,dz,0);
  for(let dx=-1;dx<=1;dx++)put(dx,ground+3,dz,brick);
 }
 // A concealed spruce hatch above a fully braced ladder shaft.
 for(let y=floor+1;y<=ground;y++){
  put(0,y,-2,y===ground?QC_HATCH_ITEMS[2]:8972);
  if(y<ground)qcNativeIglooLadders.set(idx(x,y,z-2),3);
  put(0,y,-3,stone);
  if(y>floor+3){put(-1,y,-2,stone);put(1,y,-2,stone);put(0,y,-1,stone)}
 }
 for(let dz=-3;dz<=3;dz++)for(let dx=-4;dx<=4;dx++)for(let y=floor;y<=floor+4;y++){
  if(dx===0&&dz===-2&&y>floor)continue;
  const outer=Math.abs(dx)===4||Math.abs(dz)===3||y===floor||y===floor+4;
  put(dx,y,dz,outer?(qcCaveRandom(x+dx,y+19102,z+dz)<.20?462:stone):0);
 }
 // Fence on the accessible front; side and back walls keep the resident below ground.
 for(let y=floor+1;y<=floor+3;y++){
  for(let dx=1;dx<=3;dx++){put(dx,y,-1,stone);put(dx,y,2,stone)}
  for(let dz=0;dz<=1;dz++)put(1,y,dz,111);
 }
 const iglooId='igloo-'+x+'-'+z;
 // The legacy eastern cell and resident ID are unchanged in old saves.
 qcIglooVillagers.push({id:iglooId,p:[x+2.5,floor+1,z+.5],surface:[x,ground+1,z]});
 if(generatorVersion<17){
  put(-3,floor+1,-1,stone);put(-3,floor+2,-1,QC_REDSTONE_TORCH);
  put(-2,floor+1,2,stone);put(-2,floor+2,2,QC_BREWER);
  qcGeneratedChest('igloo',x-3,floor+1,z+1);
  return;
 }
 // Mirror the east cell around the corridor. The ground-level torches
 // illuminate both residents and are well below the icy upstairs windows.
 for(let y=floor+1;y<=floor+3;y++){
  for(let dx=-3;dx<=-1;dx++){put(dx,y,-1,stone);put(dx,y,2,stone)}
  for(let dz=0;dz<=1;dz++)put(-1,y,dz,111);
 }
 for(const side of [-1,1])put(side*3,floor+1,1,35);
 put(0,floor+1,2,35);
 put(2,floor+1,-2,stone);put(2,floor+2,-2,QC_BREWER);
 qcGeneratedChest('igloo',x-3,floor+1,z-2);
 qcIglooVillagers.push({id:iglooId+'-villager',kind:'villager',p:[x-2.5,floor+1,z+.5]});
}
function qcBalanceDiamondOre(){
 if(generatorVersion<10||qcDimName!=='overworld')return;
 // A separate roll preserves all terrain and other ore deposits for the same seed.
 for(let y=1;y<12;y++)for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const k=idx(x,y,z);
  if(data[k]===88&&qcCaveRandom(x,y+2571,z)<.24)data[k]=3;
 }
}
function qcRockDeposits(heights){
 for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
  for(let y=3;y<heights[x+z*N];y++){
   if(get(x,y,z)!==3||qcCaveRandom(x,y+318,z)>.004)continue;
   const rock=QC_ROCKS[Math.floor(qcCaveRandom(x,y+319,z)*QC_ROCKS.length)][0];
   for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let d=-1;d<=1;d++){
    if(a*a+b*b+2*d*d>2+qcCaveRandom(x+a,y+d,z+b)*4)continue;
    const k=idx(x+a,y+d,z+b);
    if(data[k]===3)data[k]=rock;
   }
  }
 }
}
function qcSwampPlants(heights,waterLevel){
 // Separate seeded rolls keep the rest of the world's vegetation unchanged.
 for(let x=2;x<N-2;x++)for(let z=2;z<N-2;z++){
  const h=heights[x+N*z];
  if(h<waterLevel||h+5>=H||getBiome(x,z)!=='Swamp')continue;
  const soil=get(x,h,z),plant=get(x,h+1,z);
  if(soil===106&&(!plant||plant===43)){
   if(qcCaveRandom(x,612,z)<.018){
    let clear=true;
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let d=2;d<=5;d++)
     if(get(x+a,h+d,z+b))clear=false;
    if(clear){
     for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let d=3;d<=5;d++)
      if(Math.abs(a)+Math.abs(b)+(d===5?2:0)<4)data[idx(x+a,h+d,z+b)]=10;
     for(let d=1;d<=4;d++)data[idx(x,h+d,z)]=8;
     data[idx(x,h,z)]=2;
    }
   }
   if(get(x,h+1,z)!==8&&qcCaveRandom(x,613,z)<.105)
    data[idx(x,h+1,z)]=[44,45,91][Math.floor(qcCaveRandom(x,614,z)*3)];
  }
  if(get(x,h+1,z)!==8)continue;
  for(const [a,b] of [[2,0],[-2,0],[0,2],[0,-2],[2,1],[-2,-1],[1,-2],[-1,2]]){
   const px=x+a,pz=z+b,r=qcCaveRandom(px,h+615,pz);
   if(r>.55||get(px,h+3,pz)!==10)continue;
   for(let y=h+2;y>=h+(r<.3?1:2)&&!get(px,y,pz);y--)data[idx(px,y,pz)]=103;
  }
 }
}
const vines=new Set(),qcNetherVines=new Set();let vineTimer=0,vineCheck=0,qcNetherVineTime=0,qcVineDetaching=false;
const QC_CRIMSON_VINE=7991,QC_WARPED_VINE=7992;
const qcNetherVineDir=id=>id===QC_CRIMSON_VINE?-1:id===QC_WARPED_VINE?1:0;
for(const [id,tile,names,p] of [
 [QC_CRIMSON_VINE,472,['Crimson Weeping Vine','Багровая свисающая лоза','Багряна звисаюча лоза','Enredadera llorosa carmesí'],['#711b40','#b43855','#f77573']],
 [QC_WARPED_VINE,473,['Warped Twisting Vine','Искажённая вьющаяся лоза','Химерна витка лоза','Enredadera retorcida distorsionada'],['#07564e','#168d78','#68d8b3']]
]){
 T[id]=[tile,tile,tile];COL[tile]=p[1];PLANT.add(id);qcNameItem(id,names);
 qcPaintPlantTile(tile,(x,y)=>{
  const y0=id===QC_CRIMSON_VINE?y:15-y;
  const stem=8+Math.round(Math.sin(y0*Math.PI*.125)*2);
  const leaf=y0%6,side=y0<8?-1:1,reach=(x-stem)*side;
  if(reach>=1&&reach<=3&&leaf>=1&&leaf<=3&&reach<=4-Math.abs(leaf-2))return p[reach===2&&leaf===2?2:1];
  if(Math.abs(x-stem)<=1)return p[x===stem?1:0];
 });
}
function qcNetherVineSupported(x,y,z,id){
 const support=get(x,y-qcNetherVineDir(id),z);
 return support===id||isLeaf(support)||!soft(support)&&!SHAPED.has(support)&&support!==QC_BARRIER;
}
function qcNetherVineChange(x,y,z,k,id){
 if(qcNetherVineDir(id))qcNetherVines.add(k);else qcNetherVines.delete(k);
 if(qcVineDetaching)return;
 qcVineDetaching=true;
 try{
  for(const [dir,type] of [[1,QC_WARPED_VINE],[-1,QC_CRIMSON_VINE]])
   for(let yy=y+dir;inside(x,yy,z)&&get(x,yy,z)===type&&!qcNetherVineSupported(x,yy,z,type);yy+=dir){
    setBlock(x,yy,z,0,true);if(gameMode==='survival')spawnDrop(x+.5,yy+.28,z+.5,type);
   }
 }finally{qcVineDetaching=false}
}
function qcGrowNetherVineTip(x,y,z,id){
 const dir=qcNetherVineDir(id);
 if(!dir||get(x,y,z)!==id||!inside(x,y+dir,z)||get(x,y+dir,z)||!qcNetherVineSupported(x,y,z,id))return false;
 let length=1;while(length<9&&get(x,y-dir*length,z)===id)length++;
 if(length>=9)return false;
 setBlock(x,y+dir,z,id,true);return true;
}
function qcTickNetherVines(dt){
 qcNetherVineTime+=dt;if(qcNetherVineTime<26)return;qcNetherVineTime%=26;
 const tips=[];
 for(const k of qcNetherVines){
  const [x,y,z]=qcChestPos(k),id=data[k],dir=qcNetherVineDir(id);
  if(dir&&Math.hypot(x+.5-P.x,y+.5-P.y,z+.5-P.z)<24&&!get(x,y+dir,z))tips.push([x,y,z,id]);
 }
 if(tips.length)qcGrowNetherVineTip(...tips[Math.floor(Math.random()*tips.length)]);
}
function qcDecorateNetherTree(x,y,z,h,crimson,put){
 const type=crimson?QC_CRIMSON_VINE:QC_WARPED_VINE;
 for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2],[2,1],[-2,-1],[1,-2],[-1,2]]){
  const a=x+dx,b=z+dz,r=qcDimNumber(a,y+2701,b);if(r>.53)continue;
  if(crimson){
   const cap=y+h-2;
   if(get(a,cap,b)!==205)continue;
   for(let t=1;t<=1+Math.floor(r*8)&&inside(a,cap-t,b)&&!get(a,cap-t,b);t++)put(a,cap-t,b,type);
  }else{
   if(get(a,y-1,b)!==202)continue;
   for(let t=0;t<1+Math.floor(r*8)&&inside(a,y+t,b)&&!get(a,y+t,b);t++)put(a,y+t,b,type);
  }
 }
}
const vineWall=id=>!soft(id)&&!SHAPED.has(id);
function vineAnchored(x,y,z){
 const above=get(x,y+1,z);
 return above===103||vineWall(above)||[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>vineWall(get(x+a,y,z+b)));
}
function initializeVines(){
 vines.clear();qcNetherVines.clear();vineTimer=vineCheck=qcNetherVineTime=0;
 for(let y=H-1;y>=MIN_Y;y--)for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const k=idx(x,y,z);if(qcNetherVineDir(data[k])){qcNetherVines.add(k);continue}if(data[k]!==103)continue;
  if(vineAnchored(x,y,z))vines.add(k);
  else{data[k]=0;if(edits[k]===103)edits[k]=0}
 }
}
function updateVines(dt){
 vineTimer+=dt;vineCheck+=dt;
 const grow=vineTimer>=20;
 if(!grow&&vineCheck<1)return;
 vineCheck=0;if(grow)vineTimer%=20;
 const tips=[];
 for(const k of vines){
  const x=k%N,y=qcIndexY(k),z=(k/N|0)%N;
  if(get(x,y,z)!==103){vines.delete(k);continue}
  if(!vineAnchored(x,y,z)){
   setBlock(x,y,z,0,true);if(gameMode==='survival')spawnDrop(x+.5,y,z+.5,103);continue;
  }
  if(!grow||y<=1||get(x,y-1,z)||Math.hypot(x+.5-P.x,z+.5-P.z)>22)continue;
  let length=1;while(length<10&&get(x,y+length,z)===103)length++;
  if(length<10)tips.push([x,y-1,z]);
 }
 if(tips.length)setBlock(...tips[Math.random()*tips.length|0],103,true);
}

/* Three.js scene */
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.prepend(renderer.domElement);
const canvas=renderer.domElement,scene=new THREE.Scene();canvas.tabIndex=-1;canvas.id='qc-game-canvas';
scene.background=new THREE.Color('#8fc7f0');scene.fog=new THREE.Fog('#8fc7f0',24,56);
const camera=new THREE.PerspectiveCamera(cfg.fov,1,.08,220);camera.rotation.order='YXZ';
const mats=[new THREE.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.5}),
 new THREE.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,opacity:.65,depthWrite:false,side:THREE.FrontSide}),
 new THREE.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.5}),
 new THREE.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,opacity:.6,depthWrite:false}),
 new THREE.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,alphaTest:.012,depthWrite:false,side:THREE.DoubleSide}),
 new THREE.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,opacity:.76,alphaTest:.025,depthWrite:false})];
// Interpolate one artificial-light channel per opaque vertex. This blends
// with the live dimension/daylight color rather than baking a fullbright ring.
mats[0].onBeforeCompile=shader=>{
 shader.vertexShader='attribute float qcSource; varying float vQcSource;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQcSource=qcSource;');
 shader.fragmentShader='varying float vQcSource;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat ambient=max(max(diffuse.r,diffuse.g),max(diffuse.b,0.001));\nfloat added=max(0.0,vQcSource-ambient);\ndiffuseColor.rgb*=1.0+added*smoothstep(0.0,0.12,added)/ambient;');
};
mats[0].defaultAttributeValues={...(mats[0].defaultAttributeValues||{}),qcSource:[0]};
let torchLit=false;const torchSet=new Set(),furnaceGlow=new Map();
const QC_SOFT_TORCH_RADIUS=8.5,QC_SOFT_TORCH_VSCALE=.76,QC_SOFT_TORCH_MARGIN=10;
const qcSoftTorchBins=new Map(),qcSoftTorchBinKey=(x,z)=>(x>>3)+((z>>3)<<10);
function qcSoftTorchSet(k,x,y,z,on){
 const key=qcSoftTorchBinKey(x,z),bins=qcSoftTorchBins.get(key);
 if(on){
  if(bins)bins.set(k,[x,y,z]);else qcSoftTorchBins.set(key,new Map([[k,[x,y,z]]]));
 }else if(bins){bins.delete(k);if(!bins.size)qcSoftTorchBins.delete(key)}
}
function qcSoftTorchGroups(x,z){
 const key=qcSoftTorchBinKey(x,z),cache=qcMeshLighting?.torches;
 if(cache?.has(key))return cache.get(key);
 const groups=[],bx=x>>3,bz=z>>3,n=Math.ceil(QC_SOFT_TORCH_RADIUS/8);
 for(let a=Math.max(0,bx-n);a<=Math.min((N-1)>>3,bx+n);a++)
  for(let b=Math.max(0,bz-n);b<=Math.min((N-1)>>3,bz+n);b++){
   const bin=qcSoftTorchBins.get(a+(b<<10));if(bin)groups.push(bin);
  }
 cache?.set(key,groups);return groups;
}
function qcSoftTorchLight(x,y,z,best){
 const r2=QC_SOFT_TORCH_RADIUS**2;
 for(const bin of qcSoftTorchGroups(x,z))for(const [a,b,c] of bin.values()){
  const dy=(y-b)*QC_SOFT_TORCH_VSCALE,d2=(x-a)**2+dy*dy+(z-c)**2;
  if(d2>=r2)continue;
  const light=qcSourceRamp(1,QC_SOFT_TORCH_RADIUS,Math.sqrt(d2));
  if(light>best&&qcSourceVisible(x,y,z,a,b,c))best=light;
 }
 return best;
}
const QC_PEARL_BLOCK=7401,QC_PEARL_BLOCK_TILE=485;
T[QC_PEARL_BLOCK]=Array(3).fill(QC_PEARL_BLOCK_TILE);
qcNameItem(QC_PEARL_BLOCK,['Pearlescent Block','Перламутровый блок','Перламутровий блок','Bloque nacarado']);
{
 const pearl=['#524968','#7d7192','#8faeb0','#b3ded2','#ead4dc','#faf0e4','#a5a4cd'];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const edge=Math.min(x,15-x,y,15-y),wave=Math.sin((x+y)*.63)+.8*Math.cos(x*.54-y*.29);
  const tone=edge===0?0:edge===1?(y===1||x===1?5:1):edge===2?6:wave>.99?5:wave>.38?4:wave>-.35?3:wave>-.97?2:6;
  cx.fillStyle=pearl[tone];cx.fillRect(QC_PEARL_BLOCK_TILE*16+x,y,1,1);
 }
 COL[QC_PEARL_BLOCK_TILE]=pearl[3];tex.needsUpdate=true;
}
const QC14_LIT_ORE_TILE=429,QC14_NETHERITE_TILE=430,QC14_NETHERITE_BLOCK=7400;
T[QC14_NETHERITE_BLOCK]=[QC14_NETHERITE_TILE,QC14_NETHERITE_TILE,QC14_NETHERITE_TILE];
qcNameItem(QC14_NETHERITE_BLOCK,['Netherite Block','Незеритовый блок','Незеритовий блок','Bloque de netherita']);
{
 const ore=cx.getImageData(QF_ORE*16,0,16,16),d=ore.data;
 for(let i=0;i<d.length;i+=4){
  if(d[i]>d[i+1]*1.29&&d[i]>d[i+2]*1.14){
   d[i]=Math.min(255,d[i]*1.46+31);
   d[i+1]=Math.min(163,d[i+1]*1.15+13);
   d[i+2]=Math.min(150,d[i+2]*.98+6);
  }
 }
 cx.putImageData(ore,QC14_LIT_ORE_TILE*16,0);
 const palette=['#29232e','#423745','#514452','#645564','#7f697e','#99829a'];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const edge=Math.min(x,15-x,y,15-y),shard=(3*x+2*y+(x*y)%13)%19;
  const v=edge===0?0:edge===1?(x===1||y===1?5:1):edge===2?2:y===5&&x<12||x===5&&y<8?4:shard<4?2:shard>15?4:3;
  cx.fillStyle=palette[v];cx.fillRect(QC14_NETHERITE_TILE*16+x,y,1,1);
 }
 COL[QC14_NETHERITE_TILE]=palette[3];tex.needsUpdate=true;
}
const qc14OreGlow=new Map();
function qc14TouchOre(x,y,z){
 const k=idx(x,y,z),old=qc14OreGlow.get(k);
 if(!old){
  if(qc14OreGlow.size>=12){const [a,last]=qc14OreGlow.entries().next().value;qc14OreGlow.delete(a);markFurnaceArea(last.x,last.z)}
  markFurnaceArea(x,z);
 }else qc14OreGlow.delete(k);
 qc14OreGlow.set(k,{x,y,z,t:4.5});
 spawnParticles(x+.5,y+.72,z+.5,'#f05452',5);haptic();
}
function qc14StepOreGlow(dt){
 for(const [k,g] of qc14OreGlow){
  g.t-=dt;
  if(g.t<=0||!qcDeepRedOre(get(g.x,g.y,g.z))){qc14OreGlow.delete(k);markFurnaceArea(g.x,g.z)}
 }
}

function markFurnaceArea(x,z){
 const r=cfg.smoothLighting?5:4;
 for(let a=Math.max(0,(x-r)/C|0);a<=Math.min(CHUNKS-1,(x+r)/C|0);a++)
  for(let b=Math.max(0,(z-r)/C|0);b<=Math.min(CHUNKS-1,(z+r)/C|0);b++)dirtyChunks.add(a+b*CHUNKS);
}
function lightFurnace(pos){
 if(!pos||!qc15IsFurnace(get(...pos)))return;
 const [x,y,z]=pos,k=idx(x,y,z);if(!furnaceGlow.has(k)){markFurnaceArea(x,z);qcQueueThawArea(k)}
 furnaceGlow.set(k,{x,y,z,remain:4.5});
}
function stepFurnaces(dt){
 qc15KitchenUpdate(dt);
 for(const [k,f] of furnaceGlow){
  f.remain-=dt;
  if(f.remain<=0||!qc15IsFurnace(get(f.x,f.y,f.z))){furnaceGlow.delete(k);markFurnaceArea(f.x,f.z)}
 }
}
const qcNetherLights=new Map();
const qcCoralGlow=id=>{const v=QC_CORAL.get(id);return !!v?.form&&!v.dead};
const qcNetherLight=id=>qcCampfireLit(id)||qcRSLampLit(id)||id===QC_REDSTONE_BLOCK||id===QC_REDSTONE_TORCH||id===QC_ENCHANT_TABLE||qcEndRod(id)||qcIceCrystal(id)||qcAmethystCluster(id)||id===QC_BERRY_VINE||id===QC_MAGMA_BLOCK||qcIsFire(id)||id===467||id===468||qcFruitFacings.get(id)?.base===QC_JACK_O_LANTERN||qcCoralGlow(id);
function qcSetNetherLight(x,y,z,id){
 const k=(x/C|0)+(z/C|0)*CHUNKS,n=idx(x,y,z),a=qcNetherLights.get(k);
 if(qcNetherLight(id)){if(a)a.add(n);else qcNetherLights.set(k,new Set([n]))}
 else if(a){a.delete(n);if(!a.size)qcNetherLights.delete(k)}
}
function rebuildTorches(){
 qcResetBlockThaw();
 torchSet.clear();qcSoftTorchBins.clear();qcLanterns.clear();qcLanternIndex?.reset(N);qcNetherLights.clear();qcCampfireLitKeys.clear();
 for(let i=0;i<data.length;i++){
  const id=data[i];if(qcBlockMeltDelay(id)&&qcThawSeed.size<QC_THAW_QUEUE_MAX)qcThawSeed.add(i);if(qcIsTorch(id)){torchSet.add(i);qcSoftTorchSet(i,i%N,qcIndexY(i),(i/N|0)%N,true)}
  if(QC_LANTERNS.has(id))qcTrackLantern(i,true);
  if(qcCampfireLit(id))qcCampfireLitKeys.add(i);
  if(qcNetherLight(id))qcSetNetherLight(i%N,qcIndexY(i),(i/N|0)%N,id);
 }
}
function qcNearbyNetherLight(x,y,z,softSource=false){
 if(!qcNetherLights.size)return 0;
 let val=0;
 for(let cx=Math.max(0,(x-4)/C|0);cx<=Math.min(CHUNKS-1,(x+4)/C|0);cx++)
  for(let cz=Math.max(0,(z-4)/C|0);cz<=Math.min(CHUNKS-1,(z+4)/C|0);cz++){
   const list=qcNetherLights.get(cx+cz*CHUNKS);if(!list)continue;
   for(const k of list){
    const sx=k%N,sy=qcIndexY(k),sz=(k/N|0)%N;
    if(softSource){
     const distance2=(x-sx)**2+(y-sy)**2+(z-sz)**2;if(distance2>=25)continue;
     const kind=data[k],coral=qcCoralGlow(kind),amethyst=qcAmethystCluster(kind),radius=kind===QC_REDSTONE_BLOCK?2.3:amethyst?2.35:coral?2.4:kind===QC_SOUL_CAMPFIRE?4:kind===QC_REDSTONE_TORCH?2.75:kind===QC_ENCHANT_TABLE||kind===QC_MAGMA_BLOCK||qcIceCrystal(kind)?3:kind===QC_BERRY_VINE?4:5;
     const peak=kind===QC_REDSTONE_BLOCK?.41:amethyst?.55:coral?.57:kind===QC_SOUL_CAMPFIRE?.83:kind===QC_REDSTONE_TORCH?.54:kind===QC_ENCHANT_TABLE?.67:kind===QC_MAGMA_BLOCK?.68:qcIceCrystal(kind)?.93:kind===QC_BERRY_VINE?.87:1;
     const candidate=qcSourceRamp(peak,radius,Math.sqrt(distance2));
     if(candidate>val&&qcSourceVisible(x,y,z,sx,sy,sz))val=candidate;
     continue;
    }
    const d=Math.abs(x-sx)+Math.abs(z-sz)+Math.abs(y-sy);
    if(qcCoralGlow(data[k])||qcAmethystCluster(data[k])){if(d<=2){const amount=(qcAmethystCluster(data[k])?.55:.57)-d*.17;if(amount>val&&qcSourceVisible(x,y,z,sx,sy,sz))val=amount}}
    else if(data[k]===QC_REDSTONE_BLOCK){if(d<=2){const amount=.41-d*.13;if(amount>val&&qcSourceVisible(x,y,z,sx,sy,sz))val=amount}}
    else if(data[k]===QC_REDSTONE_TORCH){if(d<=2)val=Math.max(val,.54-d*.14)}
    else if(data[k]===QC_ENCHANT_TABLE){if(d<=2)val=Math.max(val,.67-d*.13)}
    else if(data[k]===QC_MAGMA_BLOCK){if(d<=2)val=Math.max(val,.68-d*.13)}
    else if(qcIceCrystal(data[k])){if(d<=2)val=Math.max(val,.93-d*.115)}
    else if(data[k]===QC_BERRY_VINE){if(d<=3)val=Math.max(val,.87-d*.085)}
    else if(data[k]===QC_SOUL_CAMPFIRE){if(d<=3)val=Math.max(val,.83-d*.095)}
    else if(d<=4)val=Math.max(val,1-d*.088);
   }
  }
 return val;
}

const FACES=[[[-1,0,0],.85,'01001 00000 01111 00110'],[[1,0,0],.85,'11101 10100 11011 10010'],
 [[0,-1,0],.7,'10110 00100 10011 00001'],[[0,1,0],1,'01111 11101 01010 11000'],
 [[0,0,-1],.8,'10000 00010 11001 01011'],[[0,0,1],.9,'00100 10110 01101 11111']];
const chunks=[],waterBlue=new THREE.Color('#397acb'),warmWaterGreen=new THREE.Color('#83c694'),swampBrown=new THREE.Color('#93734e');
let grassTint=new Map(),waterTint=new Map();
// The fluid remains ordinary water: only water touching sulfur is mineralized.
const qcSulfurRgb=[.35,.74,.112],qcSulfurStone=id=>id===215;
function qcSulfurWater(x,y,z,id=get(x,y,z)){
 return qcDimName==='overworld'&&(qcAquaticFluid(id)===9||id===QC_LILY_PAD)&&
  (qcSulfurStone(get(x,y-1,z))||horizontal.some(([a,b])=>qcSulfurStone(get(x+a,y,z+b))));
}
function qcWarmWaterWeight(x,z,weights=biomeWeights(x,z)){
 if(qcDimName!=='overworld')return 0;
 const inland=Math.min(1,Math.max(0,weights[1]*.82+weights[4]*.90))*.64;
 return Math.max(qcWarmOceanWeight(x,z),inland)*(1-Math.min(1,Math.max(0,weights[2])));
}
// Pearl water keeps the Sift gradient in every dimension. The Overworld
// adds a small mineral tint from the same smooth biome weights as ordinary water.
const qcPearlBiomeTones=[
 [.68,.77,.95],[.39,.98,.83],[.86,.75,.77],
 [.50,.82,1],[1,.78,.57],[.45,.77,1]
];
let qcPearlBiomeTints=new Map();
function qcPearlBiomeTone(x,z){
 const w=biomeWeights(x,z),tone=[0,0,0];
 for(let i=0;i<qcPearlBiomeTones.length;i++)for(let c=0;c<3;c++)tone[c]+=w[i]*qcPearlBiomeTones[i][c];
 const warmOcean=w[5]*qcWarmOceanWeight(x,z);
 for(let c=0;c<3;c++)tone[c]=mix(tone[c],[.47,.96,.82][c],warmOcean*.78);
 return tone;
}
function getPearlWaterTint(x,z){
 if(qcDimName!=='overworld')return qcDimensionWaterTint(x,z);
 const k=x+(N+1)*z;let rgb=qcPearlBiomeTints.get(k);
 if(!rgb){
  const base=qcDimensionWaterTint(x,z),tone=qcPearlBiomeTone(x,z);
  rgb=base.map((v,i)=>mix(v,tone[i],.18));qcPearlBiomeTints.set(k,rgb);
 }
 return rgb;
}
function getWaterTint(x,z){
 if(qcDimName==='sift')return qcDimensionWaterTint(x,z);

 const k=x+(N+1)*z;let rgb=waterTint.get(k);
 if(!rgb){
  const weights=biomeWeights(x,z),w=weights[2],t=qcWarmWaterWeight(x,z,weights);
  rgb=['r','g','b'].map(v=>mix(mix(waterBlue[v],warmWaterGreen[v],t),swampBrown[v],w));
  rgb.qcAlpha=mix(1,.65,t);waterTint.set(k,rgb);
 }
 return rgb;
}
function getGrassTint(x,z){
 const k=x+(N+1)*z;let rgb=grassTint.get(k);
 if(!rgb){const [,j,s]=biomeWeights(x,z);rgb=[1-.08*j-.32*s,1+.15*j-.34*s,1-.16*j-.42*s];grassTint.set(k,rgb)}
 return rgb;
}
let qcMeshLighting=null;
const qcOccludesSky=id=>id&&id!==56&&id!==QC_BARRIER&&!qcDoorOrHatch(id)&&!PLANT.has(id)&&!SHAPED.has(id)&&!QC_GLASS.has(id)&&!isWater(id)&&!isLeaf(id)&&!qcIsTorch(id);
// A leaf remains transparent to hard skylight; this index only records a soft tint.
const QC_CANOPY_RADIUS=2;
function qcSkyColumnTop(x,z){
 const key=x+N*z,sky=qcMeshLighting.sky;
 let top=sky.get(key);
 if(top!==undefined)return top;
 top=MIN_Y-2;
 let crown=MIN_Y-2;
 for(let yy=H-1;yy>=MIN_Y;yy--){
  const block=get(x,yy,z);
  if(qcOccludesSky(block)){top=yy;break}
  if(cfg.smoothLighting&&crown<MIN_Y&&isLeaf(block))crown=yy;
 }
 sky.set(key,top);
 if(crown>=MIN_Y)(qcMeshLighting.canopy??=new Map()).set(key,crown);
 return top;
}
function hasSky(x,y,z){
 if(qcMeshLighting&&x>=0&&x<N&&z>=0&&z<N)return y>=qcSkyColumnTop(x,z);
 for(let yy=y+1;yy<H;yy++)if(qcOccludesSky(get(x,yy,z)))return false;
 return true;
}
const qcCanopyTaps=[
 [0,0,4],[-1,0,2],[1,0,2],[0,-1,2],[0,1,2],
 [-1,-1,1],[-1,1,1],[1,-1,1],[1,1,1],[-QC_CANOPY_RADIUS,0,1],[QC_CANOPY_RADIUS,0,1],[0,-QC_CANOPY_RADIUS,1],[0,QC_CANOPY_RADIUS,1]
];
function qcCanopyAmbient(x,y,z){
 let coverage=0;
 for(const [dx,dz,weight] of qcCanopyTaps){
  const colX=x+dx,colZ=z+dz;
  if(colX<0||colX>=N||colZ<0||colZ>=N)continue;
  const roof=qcSkyColumnTop(colX,colZ),crown=qcMeshLighting.canopy?.get(colX+N*colZ);
  if(roof<=y&&crown>y)coverage+=weight;
 }
 // Fully shaded crowns take 30% off daylight, never dropping grass to the cave floor.
 return 1-coverage*.015;
}
// Separate high-density emitters from the ordinary point-light registry.
// Eight-block bins reject dark space; fixed-radius nearest-first probes handle
// dense rivers without visiting every lava voxel. Repeated faces reuse a build cache.
const QC_LAVA_LIGHT_RADIUS=4,QC_LAVA_LIGHT_FALLOFF=9;
const qcLavaLightBins=new Map(),qcLavaLightCache=new Map(),qcLavaLightOffsets=[];
let qcLavaLightWorld=null,qcLavaLightBuilding=false;
const qcFluidLightKey=(a,b,c)=>a+b*1024+c*1048576;
for(let d=0;d<=QC_LAVA_LIGHT_RADIUS;d++)for(let a=-d;a<=d;a++)for(let b=-d;b<=d;b++){
 const c=d-Math.abs(a)-Math.abs(b);if(c<0)continue;
 qcLavaLightOffsets.push([a,b,c,d]);if(c)qcLavaLightOffsets.push([a,b,-c,d]);
}
function qcChangeLavaLight(x,y,z,delta){
 if(qcLavaLightWorld!==data)return;
 const k=qcFluidLightKey(x>>3,y>>3,z>>3),n=(qcLavaLightBins.get(k)||0)+delta;
 if(n>0)qcLavaLightBins.set(k,n);else qcLavaLightBins.delete(k);
 if(delta>0)for(const [dx,dy,dz] of QC_LAVA_NEIGHBORS)qcLavaTrackThaw(x+dx,y+dy,z+dz,true);
}
// A bounded, sorted sphere: no flood fill and no per-frame terrain rebuild.
const qcSoftLavaOffsets=[];
for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)for(let c=-4;c<=4;c++){
 const d=Math.hypot(a,b,c);if(d<5)qcSoftLavaOffsets.push([a,b,c,qcSourceRamp(1,5,d)]);
}
qcSoftLavaOffsets.sort((a,b)=>b[3]-a[3]);
function qcSourceRamp(peak,radius,d){const t=Math.min(1,d/radius);return peak*(1-t*t*(3-2*t))}
// Walk center-to-center through voxel boundaries. At a shared edge, stop
// when all routes through the edge are obstructed, preventing wall leaks.
function qcSourceVisible(x,y,z,a,b,c){
 const dx=a-x,dy=b-y,dz=c-z,sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz);
 const ix=1/Math.abs(dx),iy=1/Math.abs(dy),iz=1/Math.abs(dz);
 let tx=ix*.5,ty=iy*.5,tz=iz*.5;
 while(x!==a||y!==b||z!==c){
  const next=Math.min(tx,ty,tz),xx=tx<=next+1e-8,yy=ty<=next+1e-8,zz=tz<=next+1e-8;
  if(xx+yy+zz>1&&(!xx||qcAmbientSolid(get(x+sx,y,z)))&&(!yy||qcAmbientSolid(get(x,y+sy,z)))&&(!zz||qcAmbientSolid(get(x,y,z+sz))))return false;
  if(xx){x+=sx;tx+=ix}if(yy){y+=sy;ty+=iy}if(zz){z+=sz;tz+=iz}
  if(x===a&&y===b&&z===c)return true;
  if(qcAmbientSolid(get(x,y,z)))return false;
 }
 return true;
}
function qcLavaLightBinNear(x,y,z,r){
 for(let a=(x-r)>>3;a<=(x+r)>>3;a++)for(let b=(y-r)>>3;b<=(y+r)>>3;b++)
  for(let c=(z-r)>>3;c<=(z+r)>>3;c++)if(qcLavaLightBins.has(qcFluidLightKey(a,b,c)))return true;
 return false;
}
function qcProbeLavaLight(x,y,z,softSource=false){
 if(!qcLavaLightBinNear(x,y,z,softSource?5:QC_LAVA_LIGHT_RADIUS))return 0;
 if(softSource){
  let best=0;
  for(const [a,b,c,weight] of qcSoftLavaOffsets){
   if(weight<=best)break;
   const xx=x+a,yy=y+b,zz=z+c,id=get(xx,yy,zz);
   let power=id===LAVA_SOURCE?1:id===LAVA_FLOW?.94:0;
   if(id===QC_CAULDRON){const f=qcCauldronState.get(idx(xx,yy,zz));if(f?.id===QC_LAVA_FLASK)power=.77+.07*f.n}
   const amount=power*weight;
   if(amount>best&&qcSourceVisible(x,y,z,xx,yy,zz))best=amount;
  }
  return Math.min(1,best);
 }
 let best=0;
 for(const [a,b,c,d] of qcLavaLightOffsets){
  const loss=d*QC_LAVA_LIGHT_FALLOFF;
  if(best>=100-loss)break;
  const xx=x+a,yy=y+b,zz=z+c,id=get(xx,yy,zz);
  if(id===LAVA_SOURCE)best=Math.max(best,100-loss);
  else if(id===LAVA_FLOW)best=Math.max(best,94-loss);
  else if(id===QC_CAULDRON){
   const f=qcCauldronState.get(idx(xx,yy,zz));
   if(f?.id===QC_LAVA_FLASK)best=Math.max(best,77+7*f.n-loss);
  }
 }
 return best/100;
}
function qcNearbyLavaLight(x,y,z){
 if(qcLavaLightWorld!==data||!qcLavaLightBins.size)return 0;
 if(!qcLavaLightBuilding||!inside(x,y,z))return qcProbeLavaLight(x,y,z);
 const k=idx(x,y,z);let val=qcLavaLightCache.get(k);
 if(val===undefined){val=qcProbeLavaLight(x,y,z);qcLavaLightCache.set(k,val)}
 return val;
}
function getLight(x,y,z,ambient=1,covered=.55){
 const cache=qcMeshLighting?.faces;
 if(!cache||ambient!==1||covered!==.55||!inside(x,y,z))return qcComputeLight(x,y,z,ambient,covered);
 const k=idx(x,y,z),memo=cache.get(k);
 if(memo!==undefined){torchLit=memo>1;return torchLit?memo-2:memo}
 const light=qcComputeLight(x,y,z,ambient,covered);
 cache.set(k,torchLit?light+2:light);
 return light;
}
function qcAmbientCellLight(x,y,z,ambient,covered){
 const cave=qcDimName==='overworld'&&covered===.55;
 let l=hasSky(x,y,z)?1:cave?.32:covered;
 if(l<1&&(get(x,y-1,z)===217||get(x,y,z)===217||get(x-1,y,z)===217||get(x+1,y,z)===217||get(x,y,z-1)===217||get(x,y,z+1)===217))l=.29;
 if(l<1&&(get(x,y-1,z)===212||get(x,y,z)===212))l=cave?.41:.66;
 // Dim only the End's terrain ambient contribution. The entity path uses
 // its own covered-light floor, and nearby lights below can still reach full.
 return l*ambient*(qcDimName==='end'&&covered===.55?.80:1);
}
function qcComputeLight(x,y,z,ambient,covered,onlySources=false,softSource=false,minCreativeLevel=1){
 if(qcIsTorch(get(x,y,z))){torchLit=true;return 1}
 torchLit=false;let l=onlySources?0:qcAmbientCellLight(x,y,z,ambient,covered);
 for(const f of furnaceGlow.values()){
  const d=Math.abs(f.x-x)+Math.abs(f.y-y)+Math.abs(f.z-z);if(softSource){
   const amount=qcSourceRamp(.95,4,Math.hypot(f.x-x,f.y-y,f.z-z));if(amount>l&&qcSourceVisible(x,y,z,f.x,f.y,f.z)){torchLit=true;l=amount}
  }else if(d<=3){torchLit=true;l=Math.max(l,.95-d*.095)}
 }
 l=qcLanternLight(x,y,z,l);
 const creativeLight=qcCreativeLightAt(x,y,z);
 if(creativeLight>=minCreativeLevel){l=Math.max(l,.50+creativeLight/30);torchLit=true}
 const newGlow=Math.max(qcNearbyNetherLight(x,y,z,softSource),softSource?qcLavaLightWorld===data&&qcLavaLightBins.size?qcProbeLavaLight(x,y,z,true):0:qcNearbyLavaLight(x,y,z));if(newGlow){l=Math.max(l,newGlow);torchLit=true}
 for(const p of qc14OreGlow.values()){
  const d=Math.abs(p.x-x)+Math.abs(p.y-y)+Math.abs(p.z-z);
  if(d<=2&&l<.73-.13*d){l=.73-.13*d;torchLit=true}
 }
 if(!torchSet.size)return l;
 if(softSource){const lit=qcSoftTorchLight(x,y,z,l);if(lit>l)torchLit=true;return lit}
 if(torchSet.size<80){for(const i of torchSet){const tx=i%N,tz=(i/N|0)%N,ty=qcIndexY(i);const d=Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(tz-z);if(d<6){torchLit=true;l=Math.max(l,1-d*.09)}}return l}
 for(let dx=-4;dx<=4;dx++)for(let dy=-3;dy<=3;dy++)for(let dz=-4;dz<=4;dz++){
  if(inside(x+dx,y+dy,z+dz)&&torchSet.has(idx(x+dx,y+dy,z+dz))){
   const d=Math.abs(dx)+Math.abs(dy)+Math.abs(dz);
   if(d<6){l=Math.max(l,1-d*.09);torchLit=true}
  }
 }
 return l;
}
function qc14SoilTile(x,z){
 if(qcDimension()!=='overworld')return QC_DIRT_TILE;
 const biome=getBiome(x,z);
 return biome==='Winter'?QC14_SOIL_WINTER:biome==='Taiga'?QC14_SOIL_TAIGA:biome==='Swamp'?QC14_SOIL_SWAMP:QC_DIRT_TILE;
}
const qcBedVisualCache=new Map();
function qcBedVisualParts(item,head,dir=0){
 const key=item*8+Number(head)*4+dir;
 if(qcBedVisualCache.has(key))return qcBedVisualCache.get(key);
 const info=QC_BEDS.get(item),quilting=(head?info?.headTile:info?.tile)??35;
 const wood=[4,4,4],linen=[27,27,27],quilt=[quilting,quilting,quilting];
 const near=head?0:1,far=head?15:16;
 const model=[[1,3,near,15,5,far,wood],[.5,5,near,15.5,8,far,linen]];
 const legZ=head?12:1;
 for(const x of [1,12])model.push([x,0,legZ,x+3,3,legZ+3,wood]);
 if(head){
  model.push([.5,8,0,15.5,9,6,quilt],[2,8,7,14,9,13,linen],[1,5,15,15,9,16,wood]);
 }else model.push([.5,8,1,15.5,9,16,quilt]);
 const rotate=(x,z)=>dir===1?[z,16-x]:dir===2?[16-x,16-z]:dir===3?[16-z,x]:[x,z];
 const shapes=model.map(([x,y,z,X,Y,Z,tile])=>{
  const [a,b]=rotate(x,z),[c,d]=rotate(X,Z);
  return [Math.min(a,c),y,Math.min(b,d),Math.max(a,c),Y,Math.max(b,d),tile];
 });
 qcBedVisualCache.set(key,shapes);return shapes;
}
function faceTile(id,x,y,z,n){
 if(id===QC_BARREL)return qcBarrelFace(x,y,z,n);
 const redstone=qcRSFace(id,n,x,y,z);if(redstone!==null)return redstone;
 if(typeof QC_DECOR_HEADS!=='undefined'&&QC_DECOR_HEADS.has(id))return T[id][n[2]>0?1:0];
 if(id===235&&n[1]<=0)return qc15PodzolTiles.get(qc14SoilTile(x,z))??150;
 if(id===2||id===QC_FARM_RECOVERY||n[1]<0&&(id===1||id===106||id===229))return qc14SoilTile(x,z);
 const fruitFace=qcFruitFacings.get(id);
 if(fruitFace&&!n[1]){const [dx,dz]=qcStairDirs[fruitFace.dir];if(dx===n[0]&&dz===n[2])return fruitFace.face;}
 if(id===52&&n[1]>0)return QC_FARM_TILE+(qcFarmPlots.get(idx(x,y,z))?.wet===true?1:0);
 if(id===1&&n[1]>=0&&qcDimension()==='overworld'&&getBiome(x,z)==='Winter')return n[1]>0?187:188;
 if((id===48||id===116)&&n[1]>0){
  const bed=QC_BEDS.get(qcBedColors.get(idx(x,y,z)));if(bed)return id===116?bed.headTile:bed.tile;
 }
 if(qc15IsFurnace(id)&&!n[1]&&furnaceGlow.has(idx(x,y,z)))return id===QC15_SMOKER?qc15SmokerArt[3]:id===QC15_BLAST_FURNACE?qc15BlastArt[3]:95;
 if(id===1&&generatorVersion<3&&getBiome(x,z)==='Jungle')return n[1]>0?55:n[1]<0?2:78;
 return T[id][n[1]>0?0:n[1]<0?2:1];
}
function qcGlassAt(p,color){
 const [x,y,z]=p.map(Math.floor),id=get(x,y,z),v=QC_GLASS.get(id);
 if(!v||v.i!==color)return false;
 if(!v.slim)return true;
 const a=(p[0]-x)*16,b=(p[1]-y)*16,c=(p[2]-z)*16;
 return qcPaneParts(x,y,z).some(box=>a>=box[0]&&a<=box[3]&&b>=box[1]&&b<=box[4]&&c>=box[2]&&c<=box[5]);
}
const qcGlassMove=(p,v,t)=>p.map((n,k)=>n+v[k]*t);
function qcEmitGlass(x,y,z,id,geo,quad){
 const info=QC_GLASS.get(id),eps=.001;
 const parts=info.slim?qcPaneParts(x,y,z):[[0,0,0,16,16,16]];
 for(const box of parts)for(const [n,shade,pattern] of FACES){
  const pts=pattern.split(' ').map(p=>[x+box[p[0]==='1'?3:0]/16,y+box[p[1]==='1'?4:1]/16,z+box[p[2]==='1'?5:2]/16,+p[3],+p[4]]);
  const center=[0,1,2].map(k=>(pts[0][k]+pts[3][k])/2),outer=qcGlassMove(center,n,eps);
  if(qcGlassAt(outer,info.i))continue;
  const outerId=get(...outer.map(Math.floor));
  if(outerId!==id&&outerId&&!soft(outerId)&&!SHAPED.has(outerId)&&!QC_GLASS.has(outerId))continue;
  const sh=shade*(.68+.32*getLight(x,y,z));
  quad(geo,pts,qcPackOverrideFace(id,n)??info.inside,sh);
  const axis=(a,b)=>Math.hypot(...[0,1,2].map(k=>pts[a][k]-pts[b][k]));
  const es=Math.min(.46,.054/axis(0,2)),et=Math.min(.46,.054/axis(0,1));
  const edges=[[0,1,0,0,es,1],[2,3,1-es,0,1,1],[0,2,0,0,1,et],[1,3,0,1-et,1,1]];
  const vertex=(s,t)=>[0,1,2].map(k=>mix(mix(pts[0][k],pts[2][k],s),mix(pts[1][k],pts[3][k],s),t)+n[k]*.00035).concat(s,t);
  for(const [a,b,s0,t0,s1,t1] of edges){
   const mid=center.map((_,k)=>(pts[a][k]+pts[b][k])/2);
   const along=mid.map((v,k)=>Math.sign(v-center[k]));
   const outsideEdge=qcGlassMove(mid,along,eps);
   const backing=qcGlassAt(qcGlassMove(outsideEdge,n,-eps),info.i);
   const surfaceClear=!qcGlassAt(qcGlassMove(outsideEdge,n,eps),info.i);
   if(backing&&surfaceClear)continue;
   quad(geo,[vertex(s0,t0),vertex(s0,t1),vertex(s1,t0),vertex(s1,t1)],info.edge,sh);
  }
 }
}
function qcOccludesVoxelFace(id,neighbor,shaped){
 return !shaped&&neighbor&&neighbor!==452&&!isLava(neighbor)&&!PLANT.has(neighbor)&&!SHAPED.has(neighbor)&&
  !((QC_GLASS.has(neighbor)||neighbor===9||neighbor===210||isLeaf(neighbor)||neighbor===56)&&neighbor!==id);
}
const qcSunflowerGeometry=(()=>{
 const lower=[],upper=[];
 const quads=(dst,min,max,colors,faces=[0,1,2,3,4,5],image=null)=>{
  for(const i of faces){
   const [,light,pattern]=FACES[i];
   const color=Array.isArray(colors)?colors[i]:colors,k=(color+.5)/16;
   const pts=pattern.split(' ').map(p=>{
    const q=[...p.slice(0,3)].map((v,a)=>v==='1'?max[a]:min[a]);
    if(image){
     const u=(2+(q[2]-image[0])/image[2])/16,v=1-(2+(image[1]-q[1])/image[2])/16;
     return [...q,u,v];
    }
    return [...q,k,.5/16];
   });
   dst.push([pts,image?QC_SUN_HEAD_TILE:QC_SUN_STALK_TILE,light,false]);
  }
 };
 const stem=[0,2,2,0,1,1],leaf=[0,2,2,0,1,1];
 quads(lower,[7/16,0,7/16],[9/16,.625,9/16],stem,[0,1,2,4,5]);
 quads(lower,[7/16,.625,7/16],[10/16,.6875,9/16],stem);
 quads(lower,[8/16,.6875,7/16],[10/16,1,9/16],stem,[0,1,4,5]);
 quads(upper,[8/16,0,7/16],[10/16,.5625,9/16],stem,[0,1,4,5]);
 // Staggered voxel leaves: no diagonal planes, even side-on.
 for(const [dst,x,y,z,which] of [[lower,8,4,7,-1],[lower,8,9,9,1],[upper,8,2,7,-1]]){
  for(let step=0;step<4;step++){
   const half=step===0||step===3?1:2,lift=step>>1,long=z+which*step;
   const lo=[x-half+1,y+lift,long],hi=[x+half+1,y+lift+1,long+1];
   quads(dst,lo.map(n=>n/16),hi.map(n=>n/16),leaf);
  }
 }
 const step=1/16,u0=2.5/16,top=15/16;
 const mask=(y,z,seed)=>{const p=QC_SUNFLOWER_PIXELS[y]?.[z];return !!p&&p!=='.'&&(!seed||p==='d'||p==='s')};
 const extrude=(a,b,seed)=>{
  for(let y=0;y<11;y++){
   for(let z=0;z<11;z++){
    if(!mask(y,z,seed))continue;
    const lo=[a,top-(y+1)*step,u0+z*step],hi=[b,top-y*step,u0+(z+1)*step];
    const side=[];
    if(!mask(y-1,z,seed))side.push(3);
    if(!mask(y+1,z,seed))side.push(2);
    if(!mask(y,z+1,seed))side.push(5);
    if(!mask(y,z-1,seed))side.push(4);
    if(side.length)quads(upper,lo,hi,seed?9:5,side);
    const first=z===0||!mask(y,z-1,seed);
    if(!first)continue;
    let end=z+1;while(end<11&&mask(y,end,seed))end++;
    const span=[b,hi[1],u0+end*step];
    // Flat pixel faces on an extruded rim, with a visibly raised center toward +X.
    if(!seed)quads(upper,lo,span,4,[0]);
    quads(upper,lo,span,6,[1],[u0,top,step]);
   }
  }
 };
 quads(upper,[.53,.36,.35],[.676,.70,.65],[0,1,2,0,1,1]);
 extrude(.61,.743,false);
 extrude(.744,.856,true);
 return [lower,upper];
})();
const qcMeshFaces=FACES.map(([n,l,pattern])=>[n,l,pattern.split(' ').map(p=>Array.from(p,Number))]);
// Sparse metadata for horizontal blocks, including branches on native tall oaks.
const qcBlockAxes=new Map();let qcNativeOakAxes=new Map(),qcBlockAxisData=null;
function qcSideAxis(p,hit){
 const a=p===hit.c?hit.prev:p,b=hit.c;
 if(!a||a[1]!==b[1])return 0;
 return a[0]>b[0]?1:a[0]<b[0]?2:a[2]>b[2]?3:a[2]<b[2]?4:0;
}
function qcRestoreBlockAxes(s){
 qcBlockAxes.clear();qcBlockAxisData=data;
 for(const [k,d] of qcNativeOakAxes)if(!Object.hasOwn(edits,k)&&data[k]===8)qcBlockAxes.set(k,d);
 for(const [k,d] of qcNativeVillageAxes)if(!Object.hasOwn(edits,k)&&(qcAxisBlocks.has(data[k])||data[k]===35))qcBlockAxes.set(k,d);
 for(const [k,d] of qcNativeIglooLadders)if(!Object.hasOwn(edits,k)&&data[k]===8972)qcBlockAxes.set(k,d);
 for(const row of Array.isArray(s?.qcBlockAxes)?s.qcBlockAxes.slice(0,data.length):[]){
  if(!Array.isArray(row))continue;
  const [k,d]=row;
  if(Number.isInteger(k)&&k>=0&&k<data.length&&(qcAxisBlocks.has(data[k])||data[k]===QC_BARREL||DOOR.has(data[k])||qcAnyTorch(data[k])||qcLadders.has(data[k])||qcRSAttachable(data[k])||data[k]===QC_VILLAGE_BELL||data[k]===QC_GRINDSTONE||QC_LANTERNS.has(data[k])||qcTrophyHead(data[k]))&&Number.isInteger(d)&&d>=1&&(data[k]===12709?qcDragonTrophyAxisValid(d):d<=(qcTrophyHead(data[k])?11:data[k]===QC_VILLAGE_BELL?7:data[k]===QC_GRINDSTONE||data[k]===QC_BARREL||qcRSAttachable(data[k])?5:4)))qcBlockAxes.set(k,d);
 }
}
// Rotate the canonical cube once per direction, retaining each face texture and its UVs.
const qcAxisMeshFaces=[null,...[
 ([x,y,z])=>[y,1-x,z],([x,y,z])=>[1-y,x,z],
 ([x,y,z])=>[x,1-z,y],([x,y,z])=>[x,z,1-y]
].map(turn=>{
 const faces=qcMeshFaces.map(([n,,corners])=>{
  const uv=new Map(corners.map(([x,y,z,u,v])=>[turn([x,y,z]).join(),[u,v]]));
  return {normal:n,uv};
 });
 return qcMeshFaces.map(([, ,corners])=>{
  const original=faces.find(({uv})=>corners.every(p=>uv.has(p.slice(0,3).join())));
  return [original.normal,corners.map(p=>original.uv.get(p.slice(0,3).join()))];
 });
})];
const qcMeshUnitBoxes=[[0,0,0,16,16,16]];
// Bake gentle corner shading from the eight adjacent cells in each face plane.
// Reuse one lazy solidity cache per chunk, including the one-cell border on
// every side: the same global voxel samples drive both sides of a chunk seam.
const qcAONormals=qcMeshFaces.map(([n,,corners])=>{
 const a=n[0]?1:0,b=n[2]?1:2;
 const offsets=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]].map(([u,v])=>{
  const p=[0,0,0];p[a]=u;p[b]=v;return p;
 });
 return [offsets,corners.map(p=>{
  const u=p[a]?0:1,v=p[b]?0:1;
  return [u,2+v,4+u+2*v];
 })];
});
const qcAOShade=[1,.92,.83,.73];
function qcAmbientSolid(id){
 // Ice already has its own blending pass; never classify it as an opaque AO solid.
 return id!==56&&id!==QC_BARRIER&&!qcDoorOrHatch(id)&&!soft(id)&&!SHAPED.has(id)&&!QC_GLASS.has(id)&&!isLeaf(id)&&!isWater(id);
}
function qcBakedAmbient(x,y,z){
 const k=inside(x,y,z)?idx(x,y,z):null,cache=qcMeshLighting.ambient;
 let value=k===null?undefined:cache.get(k);
 if(value===undefined){value=qcAmbientCellLight(x,y,z,1,.55);if(cfg.smoothLighting&&qcDimName==='overworld'&&value===1&&k!==null)value=qcCanopyAmbient(x,y,z);if(k!==null)cache.set(k,value)}
 return value;
}
function qcSoftSkyCorners(x,y,z,f,center){
 const [offsets,corners]=qcAONormals[f],neighbors=[];
 const sample=(i)=>{
  if(neighbors[i]!==undefined)return neighbors[i];
  const [dx,dy,dz]=offsets[i],xx=x+dx,yy=y+dy,zz=z+dz;
  const light=qcBakedAmbient(xx,yy,zz);
  return neighbors[i]=qcAmbientSolid(get(xx,yy,zz))?Math.min(light,.53):light;
 };
 return corners.map(([a,b,c])=>(center+sample(a)+sample(b)+sample(c))*.25);
}
// Foliage is a cutout, not an occluding cube. Bake a shallow self-shadow
// from all eight cells sharing a world-space corner so both chunks/sections
// agree without changing face visibility, skylight rules or alpha.
function qcLeafLightSampler(withSources){
 const cache=new Map(),stride=N+1;
 return (x,y,z)=>{
  const key=x+stride*(z+stride*(y-MIN_Y));
  let light=cache.get(key);
  if(light)return light;
  let ambient=0,density=0,emission=0,open=0;
  for(let dx=-1;dx<=0;dx++)for(let dy=-1;dy<=0;dy++)for(let dz=-1;dz<=0;dz++){
   const a=x+dx,b=y+dy,c=z+dz,id=get(a,b,c);
   const leaf=isLeaf(id),solid=!leaf&&qcAmbientSolid(id),sky=qcBakedAmbient(a,b,c);
   ambient+=solid?Math.min(sky,.53):sky;
   density+=leaf?1:solid?1.5:0;
   if(withSources&&!solid){emission+=qcSoftSourceCell(a,b,c);open++}
  }
  ambient*=.125;
  light=[ambient*(1-Math.min(.30,density*.027)),open?emission/open/Math.max(.01,ambient):0];
  cache.set(key,light);
  return light;
 };
}
function qcSoftSourceCell(x,y,z){
 if(!inside(x,y,z))return 0;
 const k=idx(x,y,z),cache=qcMeshLighting.soft;let val=cache.get(k);
 if(val===undefined){val=qcComputeLight(x,y,z,1,0,true,true);cache.set(k,val)}
 return val;
}
function qcSoftSourceCorners(f,x,y,z){
 const [offsets,corners]=qcAONormals[f],center=qcSoftSourceCell(x,y,z);
 return corners.map(([a,b,c])=>{
  let sum=center,n=1;
  const aa=offsets[a],bb=offsets[b],cc=offsets[c];
  const blockedA=qcAmbientSolid(get(x+aa[0],y+aa[1],z+aa[2])),blockedB=qcAmbientSolid(get(x+bb[0],y+bb[1],z+bb[2]));
  if(!blockedA){sum+=qcSoftSourceCell(x+aa[0],y+aa[1],z+aa[2]);n++}
  if(!blockedB){sum+=qcSoftSourceCell(x+bb[0],y+bb[1],z+bb[2]);n++}
  if(!blockedA&&!blockedB&&!qcAmbientSolid(get(x+cc[0],y+cc[1],z+cc[2]))){sum+=qcSoftSourceCell(x+cc[0],y+cc[1],z+cc[2]);n++}
  return sum/n;
 });
}
// Sample the air just beyond each rendered stair/slab vertex, not the
// placement voxel. Opposite sides of a chunk use the same world coordinates.
function qcPartialLightSampler(withSources){
 const stairs=new Map();
 const blocked=(x,y,z,sx,sy,sz)=>{
  const id=get(x,y,z),slab=SLAB_VARIANTS.get(id);
  if(slab)return slab.top?sy>=.5:sy<.5;
  const stair=qcStairs.get(id);
  if(!stair)return qcAmbientSolid(id);
  const k=idx(x,y,z);let pieces=stairs.get(k);
  if(!pieces){pieces=qcStairBoxes(stair,x,y,z);stairs.set(k,pieces)}
  const px=sx*16,py=sy*16,pz=sz*16;
  return pieces.some(([x0,y0,z0,x1,y1,z1])=>px>=x0&&px<x1&&py>=y0&&py<y1&&pz>=z0&&pz<z1);
 };
 return (pts,normal)=>{
  const ao=[],source=withSources?[]:null;
  const axis=normal[0]?0:normal[1]?1:2,u=(axis+1)%3,v=(axis+2)%3;
  const sample=[0,0,0];
  for(const point of pts){
   let sky=0,emission=0,occupied=0,open=0;
   sample[axis]=point[axis]+normal[axis]*.12;
   for(const first of [-.22,.22])for(const second of [-.22,.22]){
    sample[u]=point[u]+first;sample[v]=point[v]+second;
    const [px,py,pz]=sample,x=Math.floor(px),y=Math.floor(py),z=Math.floor(pz);
    const ambient=qcBakedAmbient(x,y,z);
    if(blocked(x,y,z,px-x,py-y,pz-z)){sky+=Math.min(ambient,.53);occupied++}
    else{sky+=ambient;open++;if(withSources)emission+=qcSoftSourceCell(x,y,z)}
   }
   const ambient=sky/4;
   ao.push(ambient*qcAOShade[Math.min(3,occupied)]);
   if(source)source.push(open?emission/open/Math.max(.01,ambient):0);
  }
  return [ao,source];
 };
}
function qcChunkCornerLighting(cxi,czi,minY=MIN_Y,maxY=H){
 const w=C+2,x0=cxi*C-1,z0=czi*C-1,lo=Math.max(MIN_Y,minY-1),hi=Math.min(H,maxY+1);
 const cells=new Uint8Array(w*w*(hi-lo));
 const nearby=new Uint8Array(8),shades=new Float32Array(4);
 const blocked=(x,y,z)=>{
  if(y<MIN_Y||y>=H||x<0||x>=N||z<0||z>=N)return 0;
  if(y<lo||y>=hi)return qcAmbientSolid(data[idx(x,y,z)])?1:0;
  const k=x-x0+w*(z-z0+w*(y-lo));
  let cell=cells[k];
  if(!cell){cell=qcAmbientSolid(data[idx(x,y,z)])?2:1;cells[k]=cell}
  return cell-1;
 };
 return (f,x,y,z)=>{
  const [offsets,corners]=qcAONormals[f];
  let any=0;
  for(let i=0;i<8;i++){
   const d=offsets[i],bit=blocked(x+d[0],y+d[1],z+d[2]);
   nearby[i]=bit;any|=bit;
  }
  if(!any)return null;
  for(let i=0;i<4;i++){
   const p=corners[i],a=nearby[p[0]],b=nearby[p[1]];
   shades[i]=qcAOShade[a&&b?3:a+b+nearby[p[2]]];
  }
  return shades;
 };
}
function build(cxi,czi,targetScene=scene,targetChunks=chunks,targetMats=mats){
 qcMeshLighting={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};qcLavaLightCache.clear();qcLavaLightBuilding=targetScene===scene;
 try{
  const rows=qcBuildMeshRows(cxi,czi,null,false,true,null,targetScene===scene);let result=rows.next();while(!result.done)result=rows.next();
  return qcInstallChunkMesh(cxi,czi,targetScene,targetChunks,targetMats,result.value);
 }
 finally{qcMeshLighting=null;qcLavaLightBuilding=false;qcLavaLightCache.clear()}
}
// Stonecutters share one blade animation uniform; no per-frame chunk rebuilds.
const qcStoneSawPose={value:new THREE.Vector2(1,0)};
const qcStoneSawMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
qcStoneSawMat.onBeforeCompile=shader=>{
 shader.uniforms.qcStoneSawPose=qcStoneSawPose;
 shader.vertexShader='attribute vec2 qcSawPivot;\nuniform vec2 qcStoneSawPose;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  vec2 d = position.xy - qcSawPivot;
  transformed.xy = qcSawPivot + vec2(d.x * qcStoneSawPose.x - d.y * qcStoneSawPose.y,
                                      d.x * qcStoneSawPose.y + d.y * qcStoneSawPose.x);
 `);
};
const qcStoneSawProfile=Array.from({length:40},(_,i)=>{
 const a=i*Math.PI*2/40;
 return [Math.cos(a),Math.sin(a),[.349,.385,.371,.345][i%4]];
});
function qcEmitStoneSaw(g,x,y,z){
 const hubX=x+.5,hubY=y+.602,hubZ=z+.5;
 const sh=getLight(x,y,z),start=g.p.length/3,n=qcStoneSawProfile.length;
 const add=(a,b,c,light)=>{
  g.p.push(hubX+a,hubY+b,hubZ+c);g.u.push(0,0);g.saw.push(hubX,hubY);
  g.c.push(light*.91*sh,light*.95*sh,Math.min(1,light*1.05)*sh);
 };
 // Bright teeth, a varied steel face, and a dark hub around the axle.
 for(const side of [-1,1]){
  for(const [i,[dx,dy,r]] of qcStoneSawProfile.entries()){
   add(dx*r,dy*r,side*.046,i%4===1?.94:.62);
   add(dx*.268,dy*.268,side*.046,.52+(i%7)*.042);
   add(dx*.077,dy*.077,side*.047,i%10<5?.28:.40);
  }
  const hub=g.p.length/3;add(0,0,side*.049,.70);
  const first=hub-n*3;
  for(let j=0;j<n;j++){
   const a=first+j*3,b=first+((j+1)%n)*3;
   g.i.push(a,b,a+1,b,b+1,a+1,a+1,b+1,a+2,b+1,b+2,a+2,a+2,b+2,hub);
  }
 }
 for(let j=0;j<n;j++){
  const a=start+j*3,b=start+((j+1)%n)*3,c=a+n*3+1,d=b+n*3+1;
  g.i.push(a,b,c,b,d,c);
 }
}
function qcTickStoneSaw(t){
 const a=reducedMotion.matches?0:t*.0032;
 qcStoneSawPose.value.set(Math.cos(a),Math.sin(a));
 qcStoneSawMat.color.copy(mats[0].color);
}

const qcTableBookTime={value:0};
const qcTableBookMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
qcTableBookMat.onBeforeCompile=shader=>{
 shader.uniforms.qcTableBookTime=qcTableBookTime;
 shader.vertexShader='attribute vec3 qcBookPivot;\nuniform float qcTableBookTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
  '#include <begin_vertex>',
  'vec3 d=position-qcBookPivot;',
  'float phase=qcTableBookTime+qcBookPivot.x*.71+qcBookPivot.z*.43;',
  'float wing=.22+.17*sin(phase*1.5)+.06*sin(phase*3.0+sign(d.x));',
  'float bend=abs(d.x)*sin(wing);',
  'd.x*=cos(wing);',
  'float yaw=.55+.31*sin(phase*.62);',
  'transformed=qcBookPivot+vec3(d.x*cos(yaw)-d.z*sin(yaw),d.y+bend+.055*sin(phase*1.7),d.x*sin(yaw)+d.z*cos(yaw));'
 ].join('\n'));
};
function qcEmitTableBook(g,x,y,z){
 const pivot=[x+.5,y+.95,z+.5],light=Math.max(.71,getLight(x,y,z));
 const box=(x0,y0,z0,x1,y1,z1,rgb)=>{
  for(const [,shade,corners] of qcMeshFaces){
   const k=g.p.length/3;
   for(const [a,b,c] of corners){
    g.p.push(pivot[0]+(a?x1:x0),pivot[1]+(b?y1:y0),pivot[2]+(c?z1:z0));
    g.u.push(0,0);g.book.push(...pivot);g.c.push(...rgb.map(q=>q*shade*light));
   }
   g.i.push(k,k+1,k+2,k+2,k+1,k+3);
  }
 };
 box(-.245,-.012,-.177,.245,.015,.177,[.48,.18,.32]);
 box(-.018,-.017,-.172,.018,.045,.172,[.53,.27,.39]);
 for(const side of [-1,1]){
  const wing=(a,b,y0,y1,z0,z1,rgb)=>box(Math.min(a*side,b*side),y0,z0,Math.max(a*side,b*side),y1,z1,rgb);
  wing(.019,.224,.015,.053,-.157,.157,[.85,.73,.52]);
  wing(.020,.222,.053,.056,-.155,.155,[1,.89,.69]);
  for(const [z0,len] of [[-.10,.130],[-.062,.15],[-.023,.116],[.017,.15],[.055,.126],[.096,.084]])
   wing(.041,.041+len,.056,.057,z0,z0+.008,[.57,.42,.35]);
 }
}
function qcTickTableBook(t){
 qcTableBookTime.value=reducedMotion.matches?0:t*.0018;
 qcTableBookMat.color.copy(mats[0].color);
}
// Sample the same four world columns at a vertex regardless of owning chunk
 // or face. RGB gets a soft water/rock contact gradient; alpha and tint don't.
 function qcChunkWaterLighting(cxi,czi,minY=MIN_Y,maxY=H){
  const x0=cxi*C,z0=czi*C,w=C+1,ew=C+2,lo=Math.max(MIN_Y,minY-2),hi=Math.min(H,maxY+2);
  const sample=new Uint8Array(w*w*(hi-lo+1)),cells=new Uint8Array(ew*ew*(hi-lo));
  const shades=new Float32Array(4);
  function kind(x,y,z){
   if(x<0||x>=N||y<MIN_Y||y>=H||z<0||z>=N)return 1;
   const k=y>=lo&&y<hi?x-x0+1+ew*(z-z0+1+ew*(y-lo)):-1;
   let v=cells[k];
   if(!v){const block=data[idx(x,y,z)];v=qcFlowableWater(qcAquaticFluid(block))?2:qcAmbientSolid(block)?3:1;if(k>=0)cells[k]=v}
   return v;
  }
  function at(x,y,z){
   const k=y>=lo&&y<=hi?x-x0+w*(z-z0+w*(y-lo)):-1;
   let v=sample[k];
   if(v)return v;
   v=100;
   for(let dz=-1;dz<=0;dz++)for(let dx=-1;dx<=0;dx++){
    const above=kind(x+dx,y,z+dz),below=kind(x+dx,y-1,z+dz);
    v-=(above===3?4:above===2?1:0)+(below===3?3:0);
   }
   if(k>=0)sample[k]=v;return v;
  }
  function sampleAt(x,y,z){
   const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),u=x-a,v=y-b,w=z-c;
   const l=at(a,b,c);
   if(!u&&!v&&!w)return l;
   const plane=h=>{
    const i=h===b?l:at(a,h,c),j=u?mix(i,at(a+1,h,c),u):i;
    return w?mix(j,u?mix(at(a,h,c+1),at(a+1,h,c+1),u):at(a,h,c+1),w):j;
   };
   const lower=plane(b);return v?mix(lower,plane(b+1),v):lower;
  }
  return (pts,strength,ao=null)=>{
   let changed=!!ao;
   for(let i=0;i<4;i++){
    const p=pts[i],n=sampleAt(p[0],p[1],p[2]);
    changed||=n!==100;shades[i]=(ao?ao[i]:1)*(1-strength*(100-n)/100);
   }
   return changed?shades:null;
  };
 }
function qcChorusInteriorFace(box,core,n,neighbor){
 const a=n[0]?0:n[1]?1:2,dir=n[a];
 // Each arm shares an entire 6x6 face with the central cube.
 if(core)return qcIsChorus(neighbor)||dir<0&&a===1&&qcEndSoil(neighbor);
 if(box[a]===11)return dir<0||neighbor===208;
 if(box[a+3]===5)return dir>0||neighbor===208||a===1&&qcEndSoil(neighbor);
 return false;
}
function* qcBuildMeshRows(cxi,czi,plan=null,sliced=true,inlineCull=true,columns=null,captureOwners=true,previewSimple=false,minY=MIN_Y,maxY=H){
 let facePlanIndex=0,sparseWork=0;
 // The CPU fallback (including warm-up and local edits) can reject buried ordinary
 // cubes without entering material, shape and lighting processing. Match the Worker mask.
 const opaque=!plan&&inlineCull&&typeof qc15OpaqueMeshFlags==='function'?qc15OpaqueMeshFlags():null;
 const profile=typeof qcQualityProfile!=='undefined'?qcQualityProfile?.name:null;
 const pauseMask=profile==='low'?3:profile==='high'?15:7;
 const geo=[0,1,2,3,4,5,6,7,8].map(type=>({p:[],u:[],c:[],i:[],saw:[],book:[],source:[],owners:captureOwners?[]:null,lastOwner:-1}));
 const minX=cxi*C,minZ=czi*C,height=H-MIN_Y;
 let owner=0;
 const cornerLight=!previewSimple&&cfg.smoothLighting?qcChunkCornerLighting(cxi,czi,minY,maxY):null;
 const hasSoftSources=!!(qcLavaLightBins.size||qcNetherLights.size||torchSet.size||furnaceGlow.size||qcLanterns.size||qc14OreGlow.size||qcLightRows.size);
 let partialLight=null,leafLight=null;
 let wetCache=null;
 const wetShade=cornerLight?(pts,strength,ao)=>((wetCache??=qcChunkWaterLighting(cxi,czi,minY,maxY))(pts,strength,ao)):null;
 // Keep sparse owner spans for every rendered batch, even dense cave chunks.
 const recordOwner=batch=>{
  if(batch.owners&&batch.lastOwner!==owner){
   batch.owners.push(owner,batch.i.length);
   batch.lastOwner=owner;
  }
 };
 const quad=(g,pts,tile,sh,both,grass,water,copper=null,fluidTint=null,ao=null,source=null)=>{
  const k=g.p.length/3;
  if(captureOwners)recordOwner(g);
  let j=0;
  for(const [a,b,c,u,v] of pts){
   const shade=ao?sh*ao[j]:sh;
   if(g===geo[0])g.source.push(source?.[j]??0);j++;
   g.p.push(a,b,c);g.u.push(qcAtlasTileU(tile,.01+u*.98),qcAtlasTileV(tile,v));
   const tint=water?((typeof fluidTint==='function'?fluidTint(a,c):fluidTint)||getWaterTint(a,c)):grass?getGrassTint(a,c):copper;
   if(tint)g.c.push(shade*tint[0],shade*tint[1],shade*tint[2]);else g.c.push(shade,shade,shade);
   // Three's basic material accepts RGBA vertex color. Keep the same water batch,
   // texture and depth order, and interpolate opacity across biome borders.
   if(g===geo[1])g.c.push(tint?.qcAlpha??1);
  }
  if(ao&&ao[0]+ao[3]>ao[1]+ao[2]){
   g.i.push(k,k+1,k+3,k,k+3,k+2);if(both)g.i.push(k+3,k+1,k,k+2,k+3,k);
  }else{
   g.i.push(k,k+1,k+2,k+2,k+1,k+3);if(both)g.i.push(k+2,k+1,k,k+3,k+1,k+2);
  }
 };
 for(let x=minX;x<minX+C;x++)for(let z=minZ;z<minZ+C;z++){
  const column=(x-minX)*C+z-minZ,onlyY=columns?.get(column);
  if(columns&&!onlyY)continue;
  for(let row=onlyY?0:minY,end=onlyY?onlyY.length:maxY;row<end;row++){
  const y=onlyY?onlyY[row]:row;
  owner=column*height+y-MIN_Y;
  let mask=plan?plan[facePlanIndex++]:63;
  if(sliced){
   // The Worker already classified masked rows: charge visible rows at the
   // previous cadence, but yield less often on cheap invisible-row visits.
   if(plan){sparseWork+=mask?32:1;if(sparseWork>=(pauseMask+1)*32){sparseWork=0;yield}}
   else if(((y-MIN_Y)&pauseMask)===0)yield;
  }
  if(!mask)continue;
  let id=get(x,y,z);if(!id)continue;
  if(opaque?.[id]){
   const cell=idx(x,y,z);
   mask=(!x||!opaque[data[cell-1]]?1:0)|
    (x===N-1||!opaque[data[cell+1]]?2:0)|
    (!opaque[data[idx(x,y-1,z)]]?4:0)|(!opaque[data[idx(x,y+1,z)]]?8:0)|
    (!z||!opaque[data[cell-N]]?16:0)|(z===N-1||!opaque[data[cell+N]]?32:0);
   if(!mask)continue;
  }
  if(id===QC_BARRIER||!T[id])continue;
  if(id===452){
   // Offset just inside the voxel: adjacent visible stone won't z-fight the cutout.
   for(const [n,l,cs] of FACES){
    const light=l*getLight(x,y,z),pts=cs.split(' ').map(q=>{
     const [a,b,c,u,v]=[...q].map(Number),e=.002;
     return[x+a*(1-2*e)+e,y+b*(1-2*e)+e,z+c*(1-2*e)+e,u,v];
    });
    quad(geo[0],pts,251,light,true);
   }
   continue;
  }
  if(QC_PORTAL_BLOCKS.has(id)){
   const isPlane=id===236||id===238;
   if(isPlane)quad(geo[5],[[x,y+.0625,z,0,0],[x,y+.0625,z+1,0,1],[x+1,y+.0625,z,1,0],[x+1,y+.0625,z+1,1,1]],T[id][1],1,true);
   else if(id===232)quad(geo[5],[[x+.5,y,z,0,0],[x+.5,y,z+1,1,0],[x+.5,y+1,z,0,1],[x+.5,y+1,z+1,1,1]],T[id][1],1,true);
   else quad(geo[5],[[x,y,z+.5,0,0],[x+1,y,z+.5,1,0],[x,y+1,z+.5,0,1],[x+1,y+1,z+.5,1,1]],T[id][1],1,true);
   continue;
  }
  if(id===QC_LILY_PAD){
   const t=y+1/16;
   const k=idx(x,y,z),d=qc14LilyDirs.get(k)??(generatorVersion>=11?Math.floor(qcCaveRandom(x,206,z)*4):0);
   const pts=[[0,0],[0,1],[1,0],[1,1]].map(([u,v])=>[x+u,t,z+v,...qc14LilyUV(u,v,d)]);
   quad(geo[0],pts,QC_LILY_TILE,getLight(x,y,z),true);
   continue;
  }
  if(id===QC_CAULDRON){
   const fill=qcCauldronState.get(idx(x,y,z));
   if(fill){
    const h=y+(6+2*fill.n)/16,a=x+.126,b=x+.874,c=z+.126,d=z+.874,lava=fill.id===QC_LAVA_FLASK;
    const tint=lava?null:new THREE.Color(qcCauldronFluidTint(fill.id,fill.d));
    quad(geo[lava?2:0],[[a,h,c,0,0],[a,h,d,0,1],[b,h,c,1,0],[b,h,d,1,1]],lava?60:91,lava?1:getLight(x,y,z),true,false,false,tint?[tint.r,tint.g,tint.b]:null);
   }
  }
  if(QC_GLASS.has(id)){qcEmitGlass(x,y,z,id,geo[4],quad);continue}
  if(qcAquaticPlant(id)){
   const plantTile=id===QC_KELP?QC_KELP_TILE:51,sh=getLight(x,y,z);
   for(const [a,b] of [[0,1],[1,0]]){
    const pts=[[x,y,z+a,0,0],[x+1,y,z+b,1,0],[x,y+1,z+a,0,1],[x+1,y+1,z+b,1,1]];
    quad(geo[0],pts,plantTile,sh,true,false,false,null,null,wetShade?.(pts,.72));
   }
   id=qcAquaticFluid(id);
  }
  const coral=QC_CORAL.get(id);
  if(coral?.form){
   const cellLight=getLight(x,y,z),light=coral.dead?cellLight:Math.max(cellLight,.60),g=geo[torchLit?2:0];
   for(const box of coral.shape)for(const [,shade,pattern] of FACES){
    const pts=pattern.split(" ").map(p=>[x+box[p[0]==="1"?3:0]/16,y+box[p[1]==="1"?4:1]/16,z+box[p[2]==="1"?5:2]/16,+p[3],+p[4]]);
    quad(g,pts,T[id][1],light*shade,false,false,false,coral.tint,null,coral.wet?wetShade?.(pts,.72):null);
   }
   if(!coral.wet)continue;id=coral.fluid||9;
  }
  if(qcIsPickle(id)){qcEmitPickles(geo,quad,id,x,y,z,wetShade);if(qcPickleWet(id))id=9;else continue}
  if(qcSunflower(id)){
   const sh=getLight(x,y,z),g=geo[torchLit?2:0];
   for(const [vertices,tile,shade,both] of qcSunflowerGeometry[+(id===QC_SUNFLOWER_TOP)]){
    quad(g,vertices.map(([a,b,c,u,v])=>[x+a,y+b,z+c,u,v]),tile,sh*shade,both);
   }
   continue;
  }
   if(qcSiftPlantArt.has(id)){qcEmitSiftPlant(geo[torchLit?2:0],quad,id,x,y,z);continue}
  if(id===QC_WITHER_ROSE&&qcWitherRosePackTile()===null){
   const g=geo[torchLit?2:0],light=.26+.74*getLight(x,y,z);
   for(const [face,shade] of qcWitherRoseFaces)quad(g,face.map(([a,b,c,u,v])=>[x+a,y+b,z+c,u,v]),QC_WITHER_ROSE_TILE,light*shade);
   continue;
  }
  if(PLANT.has(id)&&id!==208&&!qcLadders.has(id)){
   const sh=qcIsFire(id)?1:getLight(x,y,z),g=geo[torchLit?2:0];
   for(const [a,b] of [[0,1],[1,0]]){
    quad(g,[[x,y,z+a,0,0],[x+1,y,z+b,1,0],[x,y+1,z+a,0,1],[x+1,y+1,z+b,1,1]],id===QC_WITHER_ROSE?(qcWitherRosePackTile()??T[id][1]):qcIsBerryVine(id)?T[103][1]:T[id][1],sh,true);
    if(id===QC_BERRY_VINE){
     const d=.12,e=.88,v=a+(b-a)*d+.009,w=a+(b-a)*e+.009;
     quad(geo[2],[[x+d,y+.10,z+v,0,0],[x+e,y+.10,z+w,1,0],[x+d,y+.91,z+v,0,1],[x+e,y+.91,z+w,1,1]],QC_GLOW_BERRY_TILE,1,true);
    }
   }
   continue;
  }
  const swampOak=id===10&&qcDimension()==='overworld'&&getBiome(x,z)==='Swamp';
  const lava=isLava(id),slopeLava=lava&&qcDimName==='nether';
  const shaped=SHAPED.has(id)||lava||id===208;
  const water=qcFlowableWater(id),fluidTint=id===210?getPearlWaterTint:id===9&&qcSulfurWater(x,y,z,id)?qcSulfurRgb:null;
  const joined=qcJoinedChestId(id)?qcChestJoin(x,y,z,id):null;
  const panel=QC_PANEL_FORMS.get(id),texturedTorch=qcIsTorch(id),wallTorch=texturedTorch&&qcTorchMount(x,y,z)>0;
  let doorHalf=panel?.door?Number(panel.upper):-1;
  const legacyDoorFacing=DOOR.has(id)?qcLegacyDoorFacing(x,y,z,id):null;
  const villageDoor=DOOR.has(id)?qcVillageDoorway(x,y,z,id):null;
  if(DOOR.has(id))doorHalf=y-(villageDoor?.y??qcLegacyDoorBottom(x,y,z,id));
  const litOre=qcDeepRedOre(id)&&qc14OreGlow.has(idx(x,y,z));
  const bedCell=id===48||id===116,bedKey=bedCell?idx(x,y,z):0;
  const bedDir=bedCell?(qc15BedDirs.get(bedKey)||0):0;
  const bedItem=bedCell?(qcBedColors.get(bedKey)||48):0;
  const bedJoin=bedCell&&get(...qc15BedPair([x,y,z],id))===(id===48?116:48)?QC15_BED_DIRS[bedDir]:null;
  const banner=typeof qcBannerVisualParts==='function'?qcBannerVisualParts(id):null;
  const shapes=bedCell?qcBedVisualParts(bedItem,id===116,bedDir):id===QC_VILLAGE_BELL?qcVillageBellModel(x,y,z).frame:qcHopperVisual(id)||banner||qcDragonJawVisual(id,x,y,z)|| (id===QC_IRON_BARS?qcIronBarMesh(qcPaneParts(x,y,z)):shaped?boxes(x,y,z,id):qcMeshUnitBoxes);
  if(id===QC_STONECUTTER){recordOwner(geo[6]);qcEmitStoneSaw(geo[6],x,y,z)}
  if(id===QC_ENCHANT_TABLE){recordOwner(geo[7]);qcEmitTableBook(geo[7],x,y,z)}
  if(qcCampfireLit(id)){recordOwner(geo[2]);qcCampfireMeshFlame(geo[2],quad,id,x,y,z)}
  if(id===QC_VILLAGE_BELL){recordOwner(geo[8]);qcVillageEmitBell(geo[8],quad,x,y,z)}
  const trophy=qcTrophyHead(id),trophyFaces=trophy?qcTrophyMountAt(x,y,z).faceMap:null;
  const axisFaces=!shaped&&data===qcBlockAxisData&&qcAxisBlocks.has(id)?qcAxisMeshFaces[qcBlockAxes.get(idx(x,y,z))]:null;
  const cullChorus=id===208&&!qcPackTiles.has(T[id][1])&&!qcPackFaceTiles.has(id);
  const smoothSnow=!!cornerLight&&isSnowLayer(id);
  const smoothPartial=!!cornerLight&&(SLAB_VARIANTS.has(id)||qcStairs.has(id));
  const leaf=isLeaf(id),smoothLeaf=!!cornerLight&&leaf;
  const smooth=cornerLight&&!shaped&&qcAmbientSolid(id)&&!litOre&&id!==QC_MAGMA_BLOCK;
  let lavaCorners;
  for(const bx of id===QC_STONECUTTER?shapes.slice(0,2):shapes)for(let f=0;f<qcMeshFaces.length;f++){
   if(!(mask&(1<<f)))continue;
   const [n,l,cs]=qcMeshFaces[f],rotation=axisFaces?.[f];
   const ax=x+n[0],ay=y+n[1],az=z+n[2];let o=qcAquaticFluid(get(ax,ay,az));if(o===QC_BARRIER)o=0;
   if(cullChorus&&qcChorusInteriorFace(bx,bx===shapes[0],n,o))continue;
   if(joined&&n[0]===joined[0]&&n[2]===joined[1]&&n[1]===0&&
      (n[0]?(n[0]<0?bx[0]===0:bx[3]===16):(n[2]<0?bx[2]===0:bx[5]===16)))continue;
   if(bedJoin&&!n[1]&&(n[0]||n[2])===(id===48?1:-1)*(n[0]?bedJoin[0]:bedJoin[1])&&
     (n[0]?(n[0]<0?bx[0]===0:bx[3]===16):(n[2]<0?bx[2]===0:bx[5]===16)))continue;
   if(leaf&&isLeaf(o))continue;
   if(lava){
    if(isLava(o)&&(slopeLava||n[1]!==0||lavaHeight(ax,ay,az)>=bx[4]))continue;
    if(o&&!soft(o)&&!SHAPED.has(o)&&(n[1]<=0||bx[4]===16))continue;
   }
   if(isSnowLayer(id)&&n[1]===0&&isSnowLayer(o)&&snowDepth(o)>=snowDepth(id))continue;
   const shore=water&&o===id&&n[1]===0;
   if(shore?waterHeight(ax,ay,az)>=waterHeight(x,y,z):qcOccludesVoxelFace(id,o,shaped))continue;
   if((id===9||id===210)&&o===56)continue;
   const crystal=qcIceCrystal(id),amethyst=qcAmethystCluster(id);
   let sh=amethyst?.73+.13*l:qcEndRod(id)?.90+.1*l:id===QC_MAGMA_BLOCK?(.69+.12*l):litOre?(.64+.32*l):id===QC_REDSTONE_TORCH&&bx[6]===QF_TIP?.86+.14*l:crystal?.90+.10*l:isLava(id)?(.88+.12*l):QC_PORTAL_BLOCKS.has(id)?1:(smooth||smoothLeaf||smoothPartial||water&&cornerLight)?0:l*(shaped?getLight(x,y,z):getLight(ax,ay,az)),g=geo[crystal||amethyst||qcEndRod(id)||id===QC_MAGMA_BLOCK||isLava(id)||litOre?2:(id===9||id===210)?1:id==56?3:torchLit?2:0];
   let source=null;
   if(slopeLava&&n[1]>=0&&!lavaCorners)lavaCorners=bx[4]===16?[16,16,16,16]:
    [qcLavaMeshCorner(x,y,z),qcLavaMeshCorner(x+1,y,z),qcLavaMeshCorner(x,y,z+1),qcLavaMeshCorner(x+1,y,z+1)];
   const pts=cs.map((q,j)=>{const [a,b,c]=q,px=bx[a?3:0]/16,py=water?(b?waterHeight(x,y,z):shore?waterHeight(ax,ay,az):0)/16:b&&lavaCorners?lavaCorners[a+2*c]/16:bx[b?4:1]/16,pz=bx[c?5:2]/16;
    return[x+px,y+py,z+pz,texturedTorch?((6.75+2.5*q[3])/16):shaped?(n[1]&&(id===48||id===116)?qc15BedUV(x,y,z,px,pz)[0]:n[0]?pz:px):(rotation?.[1][j][0]??q[3]),texturedTorch?(.045+.90*Math.max(0,Math.min(1,(py*16-(wallTorch?3:0))/(wallTorch?11:10)))):shaped?(n[1]?(id===48||id===116?qc15BedUV(x,y,z,px,pz)[1]:pz):doorHalf>=0?(doorHalf+py)*.5:banner?qcBannerMeshV(bx,py):py):(rotation?.[1][j][1]??q[4])]});
   if(trophy)for(let j=0;j<pts.length;j++){pts[j][3]=trophyFaces[f][1][j][0];pts[j][4]=trophyFaces[f][1][j][1];}
   let doorFace;
   if(doorHalf>=0&&!n[1]){
    const longX=bx[3]-bx[0]>bx[5]-bx[2];
    const front=panel?QC_PANEL_AXES[panel.door&&panel.open?(panel.dir+1)%4:panel.dir]:legacyDoorFacing!==null?QC_PANEL_AXES[legacyDoorFacing]:villageDoor?(longX?[0,villageDoor.entry]:[villageDoor.entry,0]):longX?[0,1]:[1,0];
    if(n[0]===front[0]&&n[2]===front[1])doorFace='front';else if(n[0]===-front[0]&&n[2]===-front[1])doorFace='back';
   }
   const partTile=trophy?qcTrophyFace(bx,trophyFaces[f][0]):Array.isArray(bx[6])?bx[6][n[1]>0?0:n[1]<0?2:1]:bx[6];
   const tile=(id===QC15_LECTERN&&Array.isArray(bx[6])?null:qcPackOverrideFace(id,n,rotation?.[0]??n,doorFace))??partTile??(litOre&&!qcPackTiles.has(id===7906?334:QF_ORE)?(id===7906?QC_DEEP_LIT_REDSTONE:QC14_LIT_ORE_TILE):faceTile(id,x,y,z,rotation?.[0]??n));
   const soften=smooth||smoothSnow&&n[1]>=0,lightY=smoothSnow&&n[1]>0?y:ay;
   let ao=soften?cornerLight(f,ax,lightY,az):null;
   if(water&&cornerLight){
    // Adjacent water tiles sample the same world-space vertices: island and
    // roof shadows feather across the surface, without patchy cell borders.
    // Unlike opaque blocks, water bakes its nearby glow into RGB only.
    let emission;
    [ao,emission]=(partialLight??=qcPartialLightSampler(hasSoftSources))(pts,n);
    if(emission)ao=ao.map((ambient,i)=>Math.max(ambient,ambient*emission[i]));
    sh=l;
   }else if(smoothLeaf){
    const sample=leafLight??=qcLeafLightSampler(hasSoftSources),corners=pts.map(([x,y,z])=>sample(x,y,z));
    ao=corners.map(v=>v[0]);
    if(hasSoftSources)source=corners.map(v=>v[1]);
    g=geo[0];sh=l;
   }else if(smoothPartial){
    [ao,source]=(partialLight??=qcPartialLightSampler(hasSoftSources))(pts,n);g=geo[0];sh=l;
   }else if(soften){
    const ambient=qcBakedAmbient(ax,lightY,az);g=geo[0];sh=l;
    const sky=qcSoftSkyCorners(ax,lightY,az,f,ambient);
    ao=sky.map((v,i)=>v*(ao?.[i]??1));
    if(hasSoftSources)source=qcSoftSourceCorners(f,ax,lightY,az).map((v,i)=>v/sky[i]);
   }
   if(wetShade&&(water||(!litOre&&id!==QC_MAGMA_BLOCK&&!crystal&&!qcEndRod(id)&&qcFlowableWater(o))))ao=wetShade(pts,water?1:.61,ao);
    quad(g,pts,tile,sh,false,generatorVersion>=3&&(id===1&&n[1]>=0||tile===QC_DIRT_TILE),id===9||id===210,
     crystal?QC_ICE_CRYSTAL_TINT:swampOak?[.55,.68,.49]:id===106&&n[1]>=0||tile===QC14_SOIL_SWAMP?[.65,.72,.57]:tile===QC14_SOIL_WINTER?[1,1,1]:QC_CORAL.get(id)?.tint||qcCopperTint(id,x,y,z),fluidTint,ao,source);

  }
  }
 }
 return geo;
}
function qcMakeChunkMeshes(cxi,czi,targetScene,targetMats,geo,packed=false){
 return geo.flatMap((g,t)=>{
  if(!g||!g.i.length)return [];
  const b=new THREE.BufferGeometry();
  // Transparent water chunks must sort from their own centers, not the shared world origin.
  const wx=packed?g.origin[0]:t===1?(cxi+.5)*C:0,wz=packed?g.origin[2]:t===1?(czi+.5)*C:0;
  let wy=packed?g.origin[1]:0;
  if(!packed&&t===1){
   let lo=Infinity,hi=-Infinity;
   for(let i=1;i<g.p.length;i+=3){lo=Math.min(lo,g.p[i]);hi=Math.max(hi,g.p[i])}
   wy=(lo+hi)*.5;
   for(let i=0;i<g.p.length;i+=3){g.p[i]-=wx;g.p[i+1]-=wy;g.p[i+2]-=wz}
  }
  const attribute=(data,size)=>packed?new THREE.BufferAttribute(data,size):new THREE.Float32BufferAttribute(data,size);
  b.setAttribute('position',attribute(g.p,3));
  b.setAttribute('uv',attribute(g.u,2));
  b.setAttribute('color',attribute(g.c,t===1?4:3));
  if(t===0)b.setAttribute('qcSource',attribute(g.source,1));
  if(t===6)b.setAttribute('qcSawPivot',attribute(g.saw,2));
  if(t===7)b.setAttribute('qcBookPivot',attribute(g.book,3));
  if(packed){
   b.setIndex(new THREE.BufferAttribute(g.i,1));
   b.boundingSphere=new THREE.Sphere(new THREE.Vector3(g.sphere[0],g.sphere[1],g.sphere[2]),g.sphere[3]);
  }else{b.setIndex(g.i);b.computeBoundingSphere()}
  const mesh=new THREE.Mesh(b,t===8?qcVillageBellMat:t===7?qcTableBookMat:t===6?qcStoneSawMat:targetMats[t]);
  if(t===1)mesh.position.set(wx,wy,wz);
  mesh.userData.qcChunkBatch=t;
  if(g.owners)mesh.userData.qcChunkOwners=packed?g.owners:new Uint32Array(g.owners);
  targetScene.add(mesh);return [mesh];
 });
}
function qcInstallChunkMesh(cxi,czi,targetScene,targetChunks,targetMats,geo,packed=false){
 const k=cxi+czi*CHUNKS,previous=targetChunks[k]||[];
 targetChunks[k]=qcMakeChunkMeshes(cxi,czi,targetScene,targetMats,geo,packed);
 if(targetChunks===chunks&&typeof qc15ForgetMeshOverlay==='function')qc15ForgetMeshOverlay(k);
 for(const mesh of previous){targetScene.remove(mesh);mesh.geometry.dispose()}
}
const buildAll=()=>{for(let k=0;k<CHUNKS*CHUNKS;k++)dirtyChunks.add(k)};

/* Lava: bounded downhill flow recalculated from persistent source blocks. */
const lavaSources=new Set(),lavaLevels=new Map();
let lavaDirty=false,lavaTimer=0;
const horizontal=[[1,0],[-1,0],[0,1],[0,-1]];
const lavaHeight=(x,y,z)=>isLava(get(x,y+1,z))?16:get(x,y,z)===LAVA_SOURCE?14:Math.max(3,13-3*(lavaLevels.get(idx(x,y,z))?.level??3));
// Neighboring Nether lava tops share corners, including across chunk borders.
// This only changes the mesh: fluid levels, source rules and damage are unchanged.
function qcLavaMeshCorner(x,y,z){
 let sum=0,weight=0;
 for(let dz=-1;dz<=0;dz++)for(let dx=-1;dx<=0;dx++){
  const a=x+dx,c=z+dz,id=get(a,y,c);
  if(!isLava(id))continue;
  const h=lavaHeight(a,y,c);
  if(h===16)return 16;
  const w=id===LAVA_SOURCE?2:1;
  sum+=h*w;weight+=w;
 }
 return weight?sum/weight:0;
}
function markLavaMesh(x,z){markFurnaceArea(x,z)}
const OBSIDIAN_ID=197;
const waterTouches=(x,y,z)=>isWater(get(x,y+1,z))||horizontal.some(([a,b])=>isWater(get(x+a,y,z+b)));
function hardenLava(x,y,z,id){
 setBlock(x,y,z,id);
 if(playing&&Math.hypot(P.x-x,P.y-y,P.z-z)<12)sfx('hiss');
}
let qcLavaAge=0,qcLavaPending=true,qcLavaTarget=new Map(),qcLavaHarden=new Map();
const QC_LAVA_NEIGHBORS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const qcLavaCadence=()=>qcDimName==='nether'?.17:.92;
function qcPrimeNetherLava(){
 // Water in an imported Nether still resolves by normal contact reactions.
 if(qcDimName!=='nether'||qcLavaHarden.size)return;
 for(const [k,o] of qcLavaTarget){
  if(qcIsFire(data[k]))setBlock(o.x,o.y,o.z,0,true);
  if(data[k]!==0&&data[k]!==LAVA_FLOW)continue;
  if(data[k]!==LAVA_FLOW)qcChangeLavaLight(o.x,o.y,o.z,1);
  data[k]=LAVA_FLOW;lavaLevels.set(k,{...o,born:0});
 }
 // Run once before the first mesh build; there is no startup wave or geometry rebuild.
 const ignited=new Set();
 for(const {x,y,z} of lavaLevels.values())for(const [a,b,c] of QC_LAVA_NEIGHBORS){
  const nx=x+a,ny=y+b,nz=z+c;
  if(get(nx,ny,nz)===78){const k=idx(nx,ny,nz);if(!ignited.has(k)){ignited.add(k);ignite(nx,ny,nz,2.5)}}
 }
 qcLavaPending=false;lavaDirty=false;
}
 function refreshLava(){
  lavaDirty=false;
  const next=new Map(),queue=[],harden=new Map(),reach=qcDimName==='nether'?3:2;
  function solidify(x,y,z,id,from){
   const k=idx(x,y,z),old=harden.get(k);
   if(!old||old.from.distance>from.distance)harden.set(k,{x,y,z,id,from});
  }
  function spread(x,y,z,level,from){
   if(!inside(x,y,z)||y===MIN_Y)return false;
   const id=get(x,y,z);
   if(id!==0&&id!==LAVA_FLOW&&id!==LAVA_SOURCE&&!qcIsFire(id))return false;
   if(id===LAVA_SOURCE)return true;
   if(waterTouches(x,y,z)){solidify(x,y,z,23,from);return false}
   const k=idx(x,y,z),old=next.get(k),distance=from.distance+1;
   if(!old||old.level>level||old.level===level&&old.distance>distance){
    const cell={x,y,z,level,distance,parent:idx(from.x,from.y,from.z)};next.set(k,cell);queue.push(cell);
   }
   return true;
  }
  function advance(from){
   const {x,y,z,level}=from;
   if(isWater(get(x,y-1,z))){if(inside(x,y-1,z))solidify(x,y-1,z,3,from);return}
   if(spread(x,y-1,z,1,from))return;
   if(level<reach)for(const [dx,dz] of horizontal)spread(x+dx,y,z+dz,level+1,from);
  }
  for(const k of lavaSources){
   const x=k%N,y=qcIndexY(k),z=(k/N|0)%N;
   // Interior ocean cells have no reachable side or bottom and cannot start a flow.
   if(qcDimName==='nether'){
    let exposed=false;
    for(const [a,b,c] of QC_LAVA_NEIGHBORS){
     const v=get(x+a,y+b,z+c);
     if(isWater(v)||b!==1&&(v===0||v===LAVA_FLOW||qcIsFire(v))){exposed=true;break}
    }
    if(!exposed)continue;
   }
   const source={x,y,z,level:0,distance:0};
   if(waterTouches(x,y,z))solidify(x,y,z,OBSIDIAN_ID,source);
   else advance(source);
  }
  for(let i=0;i<queue.length;i++){const o=queue[i];if(next.get(idx(o.x,o.y,o.z))===o)advance(o)}
  qcLavaTarget=next;qcLavaHarden=harden;qcLavaPending=true;
 }
 function stepLava(dt){
  if(!lavaDirty&&!qcLavaPending)return;
  const cadence=qcLavaCadence();lavaTimer+=dt;if(lavaTimer<cadence)return;
  lavaTimer%=cadence;qcLavaAge++;
  if(lavaDirty)refreshLava();
  const born=[],retired=[];
  for(const [k,o] of lavaLevels){
   if(qcLavaTarget.has(k)&&data[k]===LAVA_FLOW)continue;
   if(data[k]===LAVA_FLOW){qcChangeLavaLight(o.x,o.y,o.z,-1);data[k]=0;qcFoleyInvalidate(o.x,o.y,o.z);markLavaMesh(o.x,o.z)}
   retired.push(k);
  }
  for(const k of retired)lavaLevels.delete(k);
  for(const [k,o] of qcLavaTarget){
   if(data[k]===LAVA_FLOW){
    const old=lavaLevels.get(k);
    if(!old||old.level!==o.level){lavaLevels.set(k,{...o,born:old?.born??qcLavaAge});markLavaMesh(o.x,o.z)}
    continue;
   }
   if(data[o.parent]===LAVA_SOURCE||data[o.parent]===LAVA_FLOW&&lavaLevels.get(o.parent)?.born<qcLavaAge){
    if(qcIsFire(data[k]))setBlock(o.x,o.y,o.z,0,true);
    if(data[k]===0)born.push([k,o]);
   }
  }
  for(const [k,o] of born){
   qcChangeLavaLight(o.x,o.y,o.z,1);data[k]=LAVA_FLOW;lavaLevels.set(k,{...o,born:qcLavaAge});qcFoleyInvalidate(o.x,o.y,o.z);markLavaMesh(o.x,o.z);
   for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])if(get(o.x+dx,o.y+dy,o.z+dz)===78)ignite(o.x+dx,o.y+dy,o.z+dz,2.5);
  }
  for(const [k,o] of qcLavaHarden){
   const f=o.from,from=get(f.x,f.y,f.z);
   if(from===LAVA_SOURCE||from===LAVA_FLOW&&lavaLevels.get(idx(f.x,f.y,f.z))?.born<qcLavaAge){
    if(data[k]!==o.id)hardenLava(o.x,o.y,o.z,o.id);qcLavaHarden.delete(k);lavaDirty=true;
   }
  }
  qcLavaPending=born.length>0&&(qcLavaHarden.size>0||lavaLevels.size<qcLavaTarget.size);
  if(!qcLavaPending&&!lavaDirty)lavaTimer=0;
 }

 /* Ordinary torch heat and sparse lava-adjacent thaw candidates. */
const qcLavaWarmCells=new Map();
function qcLavaMeltDelay(id){
 if(id===56)return 2.8;
 if(isSnowLayer(id))return .65+snowDepth(id)*.12;
 if(id===55||id===QC_POWDER_SNOW)return 1.75;
 return qcIceCrystal(id)?1.3:0;
}
function qcLavaTouches(x,y,z){
 for(const [dx,dy,dz] of QC_LAVA_NEIGHBORS)if(isLava(get(x+dx,y+dy,z+dz)))return true;
 return false;
}
function qcLavaTrackThaw(x,y,z,arriving=false){
 if(!inside(x,y,z))return;
 const k=idx(x,y,z),id=get(x,y,z);
 if(!qcLavaMeltDelay(id)||(typeof qc15Guest==='function'&&qc15Guest())){qcLavaWarmCells.delete(k);return}
 if(!arriving&&!qcLavaTouches(x,y,z))return;
 if(qcLavaWarmCells.get(k)?.id!==id)qcLavaWarmCells.set(k,{id,t:0});
}
function qcStepLavaThaw(dt){
 for(const [k,row] of qcLavaWarmCells){
  const x=k%N,y=qcIndexY(k),z=(k/N|0)%N,id=get(x,y,z),delay=qcLavaMeltDelay(id);
  if(row.id!==id||!delay||!qcLavaTouches(x,y,z)){qcLavaWarmCells.delete(k);continue}
  if((row.t+=dt)<delay)continue;
  qcLavaWarmCells.delete(k);
  setBlock(x,y,z,id===56&&qcDimension()!=='nether'?9:0);
  if(qcIceCrystal(id))qcDropIcicle(x,y,z,id);
  if(Math.hypot(P.x-x,P.y-y,P.z-z)<16){spawnParticles(x,y,z,'#bde8ff',4);sfx('hiss',{x:x+.5,y:y+.5,z:z+.5})}
 }
}
// Block light is integer emission minus path length. Only 11+ can thaw,
// independent of graphics mode, daylight, or an item someone is holding.
const QC_MELT_LIGHT=11,QC_THAW_REACH=15-QC_MELT_LIGHT,QC_THAW_QUEUE_MAX=32768;
const qcThawSeed=new Set(),qcThawAreas=new Set(),qcThawUrgent=new Set(),iceHeat=new Map();
let iceHeatTick=0,qcThawClock=0;
const QC_THAW_SIZE=QC_THAW_REACH*2+1,QC_THAW_PLANE=QC_THAW_SIZE**2;
const qcThawSeen=new Uint8Array(QC_THAW_SIZE**3),qcThawQueue=new Uint16Array(qcThawSeen.length);
const QC_THAW_CENTER=QC_THAW_REACH*(1+QC_THAW_SIZE+QC_THAW_PLANE);
const QC_THAW_STEPS=[-1,1,-QC_THAW_SIZE,QC_THAW_SIZE,-QC_THAW_PLANE,QC_THAW_PLANE];
const qcThawOffsets=[];
for(let dx=-QC_THAW_REACH;dx<=QC_THAW_REACH;dx++)for(let dy=-QC_THAW_REACH;dy<=QC_THAW_REACH;dy++)
 for(let dz=-QC_THAW_REACH;dz<=QC_THAW_REACH;dz++)if(Math.abs(dx)+Math.abs(dy)+Math.abs(dz)<=QC_THAW_REACH)qcThawOffsets.push([dx,dy,dz]);
function qcThermalEmitter(id,key=-1){
 if(isLava(id)||id===QC_FIRE||id===467||id===468||id===222||id===223||
    qcRSLampLit(id)||qcCampfireLit(id)&&id!==QC_SOUL_CAMPFIRE||
    qcFruitFacings.get(id)?.base===QC_JACK_O_LANTERN)return 15;
 if(id===35||id===QC_COPPER_TORCH||qcEndRod(id))return 14;
 if(key>=0&&furnaceGlow.has(key)&&qc15IsFurnace(id))return 13;
 if(qcCoralGlow(id))return 6;
 if(id===QC_SOUL_TORCH||id===224||id===225||id===QC_SOUL_CAMPFIRE||id===QC_SOUL_FIRE)return 10;
 if(id===QC_REDSTONE_TORCH)return 7;
 return 0;
}
function qcBlockMeltDelay(id){
 return id===56?8:isSnowLayer(id)?2.5:qcIceCrystal(id)?4:0;
}
function qcMeltLightAt(x,y,z){
 let head=0,tail=1,best=0;
 qcThawSeen.fill(255);qcThawSeen[QC_THAW_CENTER]=0;qcThawQueue[0]=QC_THAW_CENTER;
 while(head<tail){
  const n=qcThawQueue[head++],d=qcThawSeen[n],a=x+n%QC_THAW_SIZE-QC_THAW_REACH,
   b=y+Math.floor(n/QC_THAW_SIZE)%QC_THAW_SIZE-QC_THAW_REACH,c=z+Math.floor(n/QC_THAW_PLANE)-QC_THAW_REACH;
  if(!inside(a,b,c))continue;
  const k=idx(a,b,c),id=data[k],light=Math.max(qcThermalEmitter(id,k),qcLightRows.get(k)?.level||0)-d;
  if(light>best)best=light;
  // An opaque emitter can shine out of its own cell, but a different lamp
  // cannot shine through it. Ice, water, and non-full shapes pass light.
  if(d===QC_THAW_REACH||best>=14-d||d>0&&qcAmbientSolid(id))continue;
  for(const delta of QC_THAW_STEPS){
   const next=n+delta;if(qcThawSeen[next]!==255)continue;
   qcThawSeen[next]=d+1;qcThawQueue[tail++]=next;
  }
 }
 return best;
}
function qcQueueThawArea(key){if(qcThawAreas.size<QC_THAW_QUEUE_MAX)qcThawAreas.add(key)}
function qcResetBlockThaw(){
 qcThawSeed.clear();qcThawAreas.clear();qcThawUrgent.clear();iceHeat.clear();iceHeatTick=qcThawClock=0;
}
function qcChangedBlockHeat(x,y,z,k,was,id){
 if(was===id)return;
 if(qcBlockMeltDelay(was)){iceHeat.delete(k);qcThawSeed.delete(k);qcThawUrgent.delete(k)}
 if(qcBlockMeltDelay(id))qcThawUrgent.add(k);
 if(qcThermalEmitter(was)>=QC_MELT_LIGHT||qcThermalEmitter(id)>=QC_MELT_LIGHT||
    qcAmbientSolid(was)!==qcAmbientSolid(id))qcQueueThawArea(k);
}
function qcRefreshThawAreas(){
 let budget=48;
 for(const k of qcThawAreas){
  if(!budget--)break;qcThawAreas.delete(k);
  const x=k%N,y=qcIndexY(k),z=(k/N|0)%N;
  for(const [a,b,c] of qcThawOffsets){
   const xx=x+a,yy=y+b,zz=z+c;
   if(inside(xx,yy,zz)&&qcBlockMeltDelay(get(xx,yy,zz)))qcThawUrgent.add(idx(xx,yy,zz));
  }
 }
}
function qcCheckBlockThaw(k){
 qcThawUrgent.delete(k);qcThawSeed.delete(k);
 const id=data[k],delay=qcBlockMeltDelay(id),x=k%N,y=qcIndexY(k),z=(k/N|0)%N,previous=iceHeat.get(k);
 iceHeat.delete(k);
 if(!delay||id===56&&qcFrostWalkIce.has(k)||qcMeltLightAt(x,y,z)<QC_MELT_LIGHT)return;
 const start=previous?.id===id?previous.start:qcThawClock;
 if(qcThawClock-start<delay){iceHeat.set(k,{id,start});return}
 if(id===56&&qcDimension()!=='nether')qcPourWaterSource(x,y,z,9);
 else setBlock(x,y,z,0,true);
 if(qcIceCrystal(id))qcDropIcicle(x,y,z,id);
 if(Math.hypot(P.x-x,P.y-y,P.z-z)<16){
  spawnParticles(x,y,z,'#bde8ff',4);sfx('hiss',{x:x+.5,y:y+.5,z:z+.5});
 }
}
function stepIceHeat(dt){
 const rate=gamerules.randomTickSpeed;
 if(!rate||qc15Guest())return;
 if(!qcThawAreas.size&&!qcThawUrgent.size&&!qcThawSeed.size&&!iceHeat.size&&!qcLavaWarmCells.size){iceHeatTick=0;return}
 iceHeatTick+=dt*rate;if(iceHeatTick<.30)return;
 const elapsed=iceHeatTick;iceHeatTick=0;qcThawClock+=elapsed;
 if(qcLavaWarmCells.size)qcStepLavaThaw(elapsed);
 qcRefreshThawAreas();
 // Progress is by world time; each batch has a fixed work budget. Active
 // targets rotate to the end and local edits are checked before native seeds.
 for(const k of [...iceHeat.keys()].slice(0,128))qcCheckBlockThaw(k);
 let budget=128;
 for(const k of qcThawUrgent){if(!budget--)return;qcCheckBlockThaw(k)}
 for(const k of qcThawSeed){if(!budget--)return;qcCheckBlockThaw(k)}
}

/* Water flow physics */
const waterQueue=[],fallQueue=[];let wl=new Map(),waterTimer=0,fallTimer=0,chokeT=0,cactusT=0;
const qcFlowableWater=id=>id===9||id===210;
const qcWaterSourceAt=(x,y,z,fluid)=>inside(x,y,z)&&qcAquaticFluid(get(x,y,z))===fluid&&!(wl.get(idx(x,y,z))>0);
function qcSetWaterLevel(x,y,z,level){
 const key=idx(x,y,z);
 if((wl.get(key)||0)===level)return false;
 if(level)wl.set(key,level);else wl.delete(key);
 dirty=true;qcFoleyInvalidate(x,y,z);qc15Patch(x,y,z);
 qc15MarkMeshCell(x,z);qc15InvalidateOverlayBlock(x,y,z);
 return true;
}
function qcPourWaterSource(x,y,z,fluid){
 if(!inside(x,y,z))return false;
 if(get(x,y,z)!==fluid)setBlock(x,y,z,fluid);
 if(get(x,y,z)!==fluid)return false;
 if(qcSetWaterLevel(x,y,z,0))qc15QueueConfirmedMesh(x,y,z,false);
 scheduleWater(x,y,z);
 // Wake dormant sources at the shores of a sponge-sized basin.
 for(let dx=-5;dx<=5;dx++)for(let dz=-5;dz<=5;dz++)for(let dy=-1;dy<=1;dy++){
  if(!dx&&!dy&&!dz)continue;
  const a=x+dx,b=y+dy,c=z+dz;
  if(!qcWaterSourceAt(a,b,c,fluid))continue;
  if(qcWaterMayFill(a,b-1,c)||horizontal.some(([u,v])=>qcWaterMayFill(a+u,b,c+v)))waterQueue.push([a,b,c]);
 }
 return true;
}
function qcWaterCanRenew(x,y,z,fluid){
 const below=get(x,y-1,z);
 if(!(qcSolid(below)||qcWaterSourceAt(x,y-1,z,fluid)))return false;
 let neighbors=0;
 for(const [dx,dz] of horizontal)if(qcWaterSourceAt(x+dx,y,z+dz,fluid)&&++neighbors>=2)return true;
 return false;
}
const qcWaterUnderBlocks=new Map();
function qcRestoreCoveredWater(s){
 qcWaterUnderBlocks.clear();
 for(const row of Array.isArray(s?.coveredWater)?s.coveredWater.slice(0,data.length):[]){
  if(!Array.isArray(row))continue;
  const [k,id]=row;if(Number.isInteger(k)&&k>=0&&k<data.length&&qcFlowableWater(id)&&qcSolid(data[k]))qcWaterUnderBlocks.set(k,id);
 }
}
function waterHeight(x,y,z){
 const l=wl.get(idx(x,y,z));
 if(!l||isWater(get(x,y+1,z)))return 16;
 // Existing saves can contain depressions left by older block placements.
 if(l===1&&!qcWaterMayFill(x,y-1,z)){
  const fluid=get(x,y,z);let adjacent=0;
  if(qcFlowableWater(fluid))for(const [a,b] of horizontal)
   if(qcAquaticFluid(get(x+a,y,z+b))===fluid&&!wl.get(idx(x+a,y,z+b))&&++adjacent>=3)return 16;
 }
 return 16-2*l;
}
const qcWashableFlowers=new Set([44,45,91,242,456,457,556]);
qcWashableFlowers.add(QC_CACTUS_FLOWER);for(const [id] of QC_DYE_FLOWERS)qcWashableFlowers.add(id);
const qcWaterWashTarget=id=>qcRSWire(id)||id===QC_RS_TORCH_OFF||QC_CARPETS.has(id)||qcIsTorch(id)||id===QC_REDSTONE_TORCH||qcLadders.has(id)||qcNetherVineDir(id)!==0;
function qcWaterMayFill(x,y,z){
 if(!inside(x,y,z)||qcSiftWaterProtected(x,y,z))return false;
 const id=get(x,y,z);
 return !id||qcIsFire(id)||qcWashableFlowers.has(id)||qcWaterWashTarget(id);
}
let waterDirty=false;
// Trace only flowing cells, starting at their contacts with real sources.
function qcWaterSpreadsSideways(x,y,z,fluid,level){
 const below=qcAquaticFluid(get(x,y-1,z));
 // A submerged source can refill a gap beside it. Falling streams still go down first.
 if(qcFlowableWater(below))return !level&&below===fluid;
 return !qcWaterMayFill(x,y-1,z);
}
function reconnectWater(){
 waterDirty=false;
 const levels=new Map(),queue=[];
 function feed(x,y,z,fluid,level){
  if(get(x,y,z)!==fluid)return;
  const k=idx(x,y,z);
  if(!(wl.get(k)>0)||level>=(levels.get(k)??Infinity))return;
  levels.set(k,level);queue.push([x,y,z,fluid,level]);
 }
 for(const [k,l] of wl){
  const fluid=qcAquaticFluid(data[k]);
  if(!qcFlowableWater(fluid)){wl.delete(k);continue}
  if(!l)continue;
  const x=k%N,y=qcIndexY(k),z=(k/N|0)%N;
  if(qcAquaticFluid(get(x,y+1,z))===fluid&&!wl.get(idx(x,y+1,z)))feed(x,y,z,fluid,1);
  else for(const [a,b] of horizontal){
   if(qcAquaticFluid(get(x+a,y,z+b))===fluid&&!wl.get(idx(x+a,y,z+b))&&qcWaterSpreadsSideways(x+a,y,z+b,fluid,0)){
    feed(x,y,z,fluid,1);break;
   }
  }
 }
 for(let i=0;i<queue.length;i++){
  const [x,y,z,fluid,l]=queue[i];
  if(levels.get(idx(x,y,z))!==l)continue;
  feed(x,y-1,z,fluid,1);
  if(l<(fluid===210?4:6)&&qcWaterSpreadsSideways(x,y,z,fluid,l))
   for(const [a,b] of horizontal)feed(x+a,y,z+b,fluid,l+1);
 }
 for(const [k,l] of wl){
  if(!l||levels.get(k)===l)continue;
  const x=k%N,y=qcIndexY(k),z=(k/N|0)%N;
  if(!levels.has(k)){setBlock(x,y,z,0,true);scheduleWater(x,y,z)}
  else if(qcSetWaterLevel(x,y,z,levels.get(k)))waterQueue.push([x,y,z]);
 }
}
function scheduleWater(x,y,z){
 waterDirty=true;
 for(const [dx,dy,dz] of [[0,0,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]])
  if(qcFlowableWater(qcAquaticFluid(get(x+dx,y+dy,z+dz))))waterQueue.push([x+dx,y+dy,z+dz]);
}
function flow(x,y,z,l,fluid=9){
 const flower=get(x,y,z);
 if(qcWashableFlowers.has(flower))spawnDrop(x+.5,y+.15,z+.5,flower);
 setBlock(x,y,z,fluid,true);
 if(get(x,y,z)===fluid){qcSetWaterLevel(x,y,z,l);waterQueue.push([x,y,z]);}
}
const QC14_WATER_CADENCE=.52;
function stepWater(dt){
 if(!waterQueue.length&&!waterDirty){waterTimer=0;return}
 waterTimer+=dt;if(waterTimer<QC14_WATER_CADENCE)return;waterTimer%=QC14_WATER_CADENCE;
 if(waterDirty)reconnectWater();
 for(const [x,y,z] of waterQueue.splice(0,24)){
  const fluid=qcAquaticFluid(get(x,y,z));if(!qcFlowableWater(fluid))continue;
  for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,-1,0]]){
   const nx=x+a,ny=y+b,nz=z+c,n=get(nx,ny,nz);
   if(isLava(n))hardenLava(nx,ny,nz,n===LAVA_SOURCE?OBSIDIAN_ID:23);
  }
  let l=wl.get(idx(x,y,z))||0;
  if(l&&get(x,y,z)===fluid&&qcWaterCanRenew(x,y,z,fluid)){
   qcSetWaterLevel(x,y,z,0);scheduleWater(x,y,z);l=0;
  }
  if(qcWaterMayFill(x,y-1,z)){flow(x,y-1,z,1,fluid);continue}
  if(l>=(fluid===210?4:6)||!qcWaterSpreadsSideways(x,y,z,fluid,l))continue;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])
   if(qcWaterMayFill(x+dx,y,z+dz))flow(x+dx,y,z+dz,l+1,fluid);
 }
}
const qcGroundFires=new Map(),qcHotFuel=new Map();
let qcGroundFireTime=0,qcGroundFireCadence=0;
const qcFireNeighbors=[[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]];
const qcFireSpreadOffsets=[[0,1,0],...horizontal.flatMap(([x,z])=>[[x,0,z],[x,1,z],[x,-1,z]])];
const qcFlammableLogs=new Set([8,19,21,100,243]);
const qcFlammablePlanks=new Set([4,20,22,101,253,7600,7601]);
const qcFlammablePlants=new Set([43,44,45,75,76,77,91,102,103,117,158,237,242,255,455,456,457]);
function qcFireFuel(id){
 if(qcFlammableLogs.has(id)||qcWood14FireLogs.has(id)||id===QC_END_LOG)return 11;
 if(isLeaf(id)||id===244)return 4.5;
 if(qcHugeMushroomMaterial.has(id))return id===QC_HUGE_MUSHROOM_STEM?6:4;
 const material=(qcStairs.get(id)||SLAB_VARIANTS.get(id)||qcWalls.get(id))?.block??id;
 if(qcExtraFenceCatalog.includes(id)||QC_BAMBOO_GATE_FORMS.has(id)){
  const base=QC_BAMBOO_GATE_FORMS.get(id)?.base??id;
  const wood=qcExtraFences.find(([,f])=>base===f||base===f+1)?.[0];
  if(wood===251||wood===252)return 0;
  return 7.5;
 }
 if(qcFlammablePlanks.has(material)||material===QC_END_PLANKS||[54,71,112,114,7612,QC_END_FENCE].includes(id)||[QC_END_HATCH,QC_END_DOOR].includes(QC_PANEL_FORMS.get(id)?.base))return 7.5;
 if(material===39)return 5;
 if(qcFlammablePlants.has(id)||qcSaplingWood.has(id)||qcCrop(id)||qcReplaceableGrass(id)||
    qcWashableFlowers.has(id)||qcIsBerryVine(id)||qcAzaleaPlants.has(id)||id===QC_SIFT_GRASS_SPROUT||
    id===QC_SUNFLOWER||id===QC_SUNFLOWER_TOP)return 3.5;
 return 0;
}
const qcFireWet=(x,y,z)=>qcFireNeighbors.some(([a,b,c])=>isWater(get(x+a,y+b,z+c)));
function qcFireInRain(x,y,z){
 if(!isRaining||qcDimension()!=='overworld')return false;
 for(let n=y+1;n<H;n++)if(qcSolid(get(x,n,z)))return false;
 return true;
}
function qcTrackGroundFire(k,id){
 if(qcIsFire(id)){
  if(!qcGroundFires.has(k))qcGroundFires.set(k,{until:qcGroundFireTime+14+Math.random()*10,spread:qcGroundFireTime+2.2});
 }else if(qcGroundFires.delete(k)&&!qcGroundFires.size)qcHotFuel.clear();
 qcHotFuel.delete(k);
}
function qcFireBurnFuel(x,y,z,id){
 if(get(x,y,z)!==id)return false;
 setBlock(x,y,z,0);
 // Tall bamboo and cane collapse if their supporting stem is consumed.
 if(id===102||id===77)for(let h=1;h<=16&&get(x,y+h,z)===id;h++)setBlock(x,y+h,z,0,true);
 spawnParticles(x,y,z,'#66504a',3);return true;
}
function qcFireHeatFuel(x,y,z){
 if(!inside(x,y,z))return false;
 const id=get(x,y,z),seconds=qcFireFuel(id),k=idx(x,y,z);
 if(!seconds||qcFireWet(x,y,z)){qcHotFuel.delete(k);return false}
 const old=qcHotFuel.get(k),elapsed=old?.id===id?qcGroundFireTime-old.seen:Infinity;
 const heat=elapsed<16?old.heat+Math.min(elapsed,1.4):0;
 qcHotFuel.delete(k);
 if(heat>=seconds)return qcFireBurnFuel(x,y,z,id);
 if(qcHotFuel.size>=512)qcHotFuel.delete(qcHotFuel.keys().next().value);
 qcHotFuel.set(k,{id,heat,seen:qcGroundFireTime});return false;
}
function qcSpreadGroundFire(x,y,z){
 if(qcGroundFires.size>=384)return;
 const i=(Math.random()*qcFireSpreadOffsets.length)|0;
 for(let j=0;j<qcFireSpreadOffsets.length;j++){
  const [a,b,c]=qcFireSpreadOffsets[(i+j)%qcFireSpreadOffsets.length],nx=x+a,ny=y+b,nz=z+c;
  if(!inside(nx,ny,nz)||get(nx,ny,nz)||qcFireWet(nx,ny,nz)||qcFireInRain(nx,ny,nz))continue;
  const support=get(nx,ny-1,nz);
  if(!qcFireSupport(support)||!qcFireNeighbors.some(([dx,dy,dz])=>qcFireFuel(get(nx+dx,ny+dy,nz+dz))))continue;
  setBlock(nx,ny,nz,qcSoulGround(support)?QC_SOUL_FIRE:QC_FIRE,true);return;
 }
}
function qcStepGroundFire(dt){
 if(!gamerules.randomTickSpeed)return;
 if(!dt||!qcGroundFires.size||gamerules.doFireTick===false)return;
 qcGroundFireTime+=dt;qcGroundFireCadence+=dt;
 if(qcGroundFireCadence<.65)return;qcGroundFireCadence%=.65;
 const n=Math.min(24,qcGroundFires.size);let burns=0;
 for(let i=0;i<n&&qcGroundFires.size;i++){
  const [k,fire]=qcGroundFires.entries().next().value;
  qcGroundFires.delete(k);
  const x=k%N,z=Math.floor(k/N)%N,y=qcIndexY(k),id=get(x,y,z);
  if(!qcIsFire(id))continue;
  qcGroundFires.set(k,fire);
  if(Math.hypot(P.x-x,P.z-z)>36||Math.abs(P.y-y)>34){
   fire.until=Math.max(fire.until,qcGroundFireTime+10);fire.spread=Math.max(fire.spread,qcGroundFireTime+1.1);continue;
  }
  const support=get(x,y-1,z);
  if(!qcFireSupport(support)||qcFireWet(x,y,z)||qcFireInRain(x,y,z)){
   setBlock(x,y,z,0,true);continue;
  }
  if(qcGroundFireTime>=fire.spread){
   fire.spread=qcGroundFireTime+2.2+Math.random()*1.5;
   qcSpreadGroundFire(x,y,z);
  }
  const fuel=qcFireNeighbors.some(([a,b,c])=>qcFireFuel(get(x+a,y+b,z+c)));
  if(!fuel&&qcGroundFireTime>=fire.until&&support!==199&&!qcSoulGround(support)){
   setBlock(x,y,z,0,true);continue;
  }
  if(fuel&&burns<4)for(const [a,b,c] of qcFireNeighbors){
   if(!qcIsFire(get(x,y,z))||burns>=4)break;
   if(qcFireHeatFuel(x+a,y+b,z+c))burns++;
  }
 }
}

const qcFireSupport=id=>id>0&&!soft(id)&&!SHAPED.has(id)&&!QC_PORTAL_BLOCKS.has(id);
function qcCheckFire(x,y,z,id=get(x,y,z)){
 if(!qcIsFire(id))return;
 const base=get(x,y-1,z);
 if(!qcFireSupport(base)){setBlock(x,y,z,0,true);return}
 const expected=qcSoulGround(base)?QC_SOUL_FIRE:QC_FIRE;
 if(id!==expected)setBlock(x,y,z,expected,true);
}
function qcRestoreGroundFire(){
 qcGroundFires.clear();qcHotFuel.clear();qcGroundFireTime=qcGroundFireCadence=0;
 for(let k=0;k<data.length;k++)if(qcIsFire(data[k])){
  const support=data[qcBlockBelowKey(k)];
  if(!qcFireSupport(support))data[k]=0;
  else{data[k]=qcSoulGround(support)?QC_SOUL_FIRE:QC_FIRE;qcTrackGroundFire(k,data[k])}
 }
}
function qcLightGround(hit,wear=true){
 if(!hit?.c)return false;
 const [x,y,z]=hit.c,support=get(x,y,z),fy=y+1;
 if(!inside(x,fy,z)||get(x,fy,z)||!qcFireSupport(support))return false;
 setBlock(x,fy,z,qcSoulGround(support)?QC_SOUL_FIRE:QC_FIRE);
 if(wear){qcWearItem(79);haptic()}sfx('hiss');return true;
}
const fuses=[];
function ignite(x,y,z,t){
 if(get(x,y,z)!==78)return;
 if(fuses.some(f=>f.x===x&&f.y===y&&f.z===z))return;
 const m=new THREE.Mesh(new THREE.BoxGeometry(1.03,1.03,1.03),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6}));
 m.position.set(x+.5,y+.5,z+.5);scene.add(m);fuses.push({x,y,z,t,m});
}
function qcFlameArrowTnt(p,flame){
 if(!flame||typeof qc15Guest==='function'&&qc15Guest()||get(...p)!==78)return false;
 if(!fuses.some(f=>f.x===p[0]&&f.y===p[1]&&f.z===p[2])){ignite(...p,2.5);sfx('hiss')}
 return true;
}
function updateFuses(dt){
 for(const f of [...fuses]){
  f.t-=dt;f.m.visible=(f.t*6|0)%2===0;
  if(f.t>0)continue;
  fuses.splice(fuses.indexOf(f),1);scene.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();
  if(get(f.x,f.y,f.z)===78)explode(f.x,f.y,f.z);
 }
}
const QC_BLAST_SPECS={
 bed:{blocks:3.65,entities:6.5,mob:18,player:24,lift:6,color:'#ff9849',count:34},
 tnt:{blocks:Math.sqrt(10),entities:6,mob:14,player:16,lift:6,color:'#ffb347',count:30},
 creeper:{blocks:2.45,entities:4.25,mob:9,player:10,lift:4,color:'#adca77',count:22},
 charged:{blocks:3.85,entities:5.8,mob:16,player:17,lift:6,color:'#72defc',count:28},
 crystal:{blocks:2.60,entities:4.8,mob:12,player:13,lift:4.5,color:'#edb3ff',count:24},
};
function qcBlastProtected(id,p){
 return !id||id===11||id===OBSIDIAN_ID||id===QC_REINFORCED_DEEPSLATE||id===239||id===QC14_NETHERITE_BLOCK||id===QC_DEBRIS||
  qcProtectedPortalBlock(id)||qcLegacySiftFrame(p,id)||isWater(qcAquaticFluid(id))||isLava(id);
}
function qcBlastStartFires(x,y,z,cause){
 const candidates=[],bed=cause==='bed',area=bed?4:3,radius=bed?4.5:3.7;
 for(let a=Math.floor(x)-area;a<=Math.floor(x)+area;a++)for(let c=Math.floor(z)-area;c<=Math.floor(z)+area;c++){
  for(let b=Math.floor(y)+1;b>=Math.floor(y)-3;b--){
   if(!inside(a,b,c)||Math.hypot(a+.5-x,b+.25-y,c+.5-z)>radius||get(a,b,c))continue;
   const base=get(a,b-1,c);
   if(!qcFireSupport(base)||qcProtectedPortalBlock(base)||base===11||isLava(base)||isWater(base))continue;
   if(horizontal.some(([dx,dz])=>{const n=get(a+dx,b,c+dz);return isWater(qcAquaticFluid(n))||isLava(n)||qcProtectedPortalBlock(n)}))continue;
   candidates.push([a,b,c,base]);break;
  }
 }
 const count=Math.min(candidates.length,2+(Math.random()<.6?1:0));
 for(let i=0;i<count;i++){
  const [a,b,c,base]=candidates.splice(Math.floor(Math.random()*candidates.length),1)[0];
  setBlock(a,b,c,qcSoulGround(base)?QC_SOUL_FIRE:QC_FIRE);
 }
}
function qcBlastEraseOldDrops(x,y,z,radius){
 // Only items already present are swept away. Container loot and blocks
 // broken by this blast are ejected afterward and can survive this blast.
 const r2=radius*radius;
 for(let i=drops.length-1;i>=0;i--){
  const d=drops[i];
  if((d.x-x)**2+(d.y-y)**2+(d.z-z)**2>r2)continue;
  disposeMesh(d.m,true);drops.splice(i,1);
 }
}
function qcBlastDropBlock(id,x,y,z,add){
 if(id===567)return; // Only a Silk Touch axe can recover a nest intact.
 if(QC_CORAL.has(id))return;
 if(qcTurtleEggCount(id))return;
 if(id===56&&qcFrostWalkIce.has(idx(x,y,z)))return;
 if(qcCreativeOnly(id)||qcIsFire(id)||id===452||id===78||id===QC_COBWEB)return;
 if(qcCrop(id)){
  const {family:[seed,produce],stage}=qcCropInfo(id);
  if(seed!==produce||stage<3)add(seed,stage===3?2:1,x,y,z);
  if(produce&&stage===3)add(produce,seed===produce?2+Math.floor(Math.random()*3):1,x,y,z);
  return;
 }
 const slabs=qc15DoubleSlabs.get(idx(x,y,z));if(slabs){add(slabs,2,x,y,z);return}
 let drop=qcRSForm(id)?.kind==='head'?0:canonical(id),count=1;
 const ore=qcDeepOreById.get(id);
 if(qcRawOreDrops.has(id))drop=qcRawOreDrops.get(id);
 else if(ore)drop=ore[2];
 else if(id===88)drop=89;
 else if(id===24)drop=33;
 else if(id===QC_EMERALD_ORE)drop=QC_EMERALD;
 else if(id===QC_REDSTONE_ORE)drop=QC_REDSTONE_DUST;
 else if(id===QC_RS_QUARTZ_ORE)drop=QC_RS_QUARTZ;
 else if(id===QC_LAPIS_ORE)drop=QC_LAPIS;
 else if(id===QC_PEARL_ORE)drop=QC_PEARLESCENT;
 else if(id===467)drop=QC_GLOW_DUST;
 else if(id===1||id===106||id===52||id===QC_FARM_RECOVERY)drop=2;
 else if(id===3)drop=23;
 else if(id===QC_DEEPSLATE)drop=QC_COBBLED_DEEPSLATE;
 else if(qcAmethystCluster(id))drop=349;
 else if(id===QC_BOOKSHELF)drop=QC_TABLE_BOOK_REFERENCE;
 else if(id===QC_MELON)drop=QC_MELON_SLICE;
 else if(id===QC_CHORUS_FLOWER)drop=QC_CHORUS_FRUIT;
 else if(id===QC_UNRIPE_BUSH||id===214)drop=0;
 else if(id===56)drop=85;
 else if(isSnowLayer(id))drop=84;
 else if(isLeaf(id)||id===62)drop=57;
 else if(id===43||qcTallGrass(id))drop=Math.random()<.30?QC_WHEAT_SEEDS:0;
 else if(id===QC_DESERT_GRASS||qcTallFern(id))drop=0;
 else if(id===64&&Math.random()<.20)drop=95;
 else if(id===48||id===116)drop=qcBedColors.get(idx(x,y,z))||48;
 if(id===QC_LAPIS_ORE||id===7907)count=3+Math.floor(Math.random()*3);
 else if(id===467||id===QC_RS_QUARTZ_ORE||qcDeepRedOre(id))count=2+Math.floor(Math.random()*3);
 else if(id===QC_BOOKSHELF)count=Math.random()<.5?2:3;
 else if(id===QC_MELON)count=3+Math.floor(Math.random()*5);
 else if(id===QC_CHORUS_FLOWER)count=qcChorusfruitCount();
 add(drop,count,x,y,z);
}
function qcGameBlast(x,y,z,cause,owner=null,mobTriggered=false){
 const spec=QC_BLAST_SPECS[cause==='creeper'&&owner?.qcCharged?'charged':cause];
 const grief=cause==='tnt'||cause==='bed'?gamerules.tntGriefing!==false:!(cause==='creeper'||mobTriggered)||gamerules.mobGriefing!==false;
 qcBlastEraseOldDrops(x,y,z,spec.blocks);
 if(cause==='tnt'){const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);if(get(a,b,c)===78)setBlock(a,b,c,0)}
 // Stack common crater debris by item rather than creating hundreds of meshes.
 const loot=new Map(),add=(id,n,a,b,c)=>{
  if(!validItem(id)||qcCreativeOnly(id))return;
  const v=loot.get(id);if(v){v.n+=n;return}
  loot.set(id,{n,a,b,c});
 };
 if(grief)for(let a=Math.floor(x-spec.blocks);a<=Math.floor(x+spec.blocks);a++)
  for(let b=Math.floor(y-spec.blocks);b<=Math.floor(y+spec.blocks);b++)
   for(let c=Math.floor(z-spec.blocks);c<=Math.floor(z+spec.blocks);c++){
    if(!inside(a,b,c)||Math.hypot(a+.5-x,b+.5-y,c+.5-z)>spec.blocks)continue;
    const id=get(a,b,c);if(qcBlastProtected(id,[a,b,c]))continue;
    if(id===78){ignite(a,b,c,.3+Math.random()*.4);continue}
    qcBlastDropBlock(id,a,b,c,add);
    // Legacy beds and doors use two cells for one item; modern panels and
    // paired foliage already clear their mates through setBlock hooks.
    if(id===48&&get(a,b,c+1)===116)setBlock(a,b,c+1,0,true);
    if(id===116&&get(a,b,c-1)===48)setBlock(a,b,c-1,0,true);
    if(!QC_PANEL_FORMS.has(id)&&DOOR.has(id)){
     const mateY=qcLegacyDoorMateY(a,b,c,id);
     if(mateY!==null)setBlock(a,mateY,c,0,true);
    }
    if(id===56&&qcFrostWalkIce.has(idx(a,b,c)))qcThawWalkIce(a,b,c);else setBlock(a,b,c,0);if(qcLeafTreeTrunks.has(id))queueLeaves(a,b,c);
   }
 if(grief&&(cause==='crystal'||cause==='bed'))qcBlastStartFires(x,y,z,cause);
 for(const [id,{n,a,b,c}] of loot)spawnDrop(a+.5,b+.32,c+.5,id,(Math.random()-.5)*1.2,2.1,(Math.random()-.5)*1.2,.5,n);
 if(cause==='crystal')qcCrystalBurstFx(x,y,z);
 else{
  spawnParticles(x-.5,y-.5,z-.5,spec.color,spec.count);
  spawnParticles(x-.5,y-.5,z-.5,'#777777',cause==='tnt'?30:14);
  if(cause==='tnt'||cause==='bed'){qcTntBlastSound(x,y,z);if(typeof qc16NetworkTntBlast==='function')qc16NetworkTntBlast(x,y,z)}
  else breakSound(3);
 }
 haptic();
 const hit=(a,b,c)=>Math.max(0,1-Math.hypot(a-x,b-y,c-z)/spec.entities);
 const chargedCreeper=cause==='creeper'&&owner?.qcCharged===true;
 for(const m of mobs){
  if(m===owner||m.dead>0||m.hp<=0)continue;
  const k=hit(m.x,m.y+(cause==='tnt'?0:.55),m.z);if(!k)continue;
  m.hp-=qcMitigateDamage(m,k*spec.mob);qcMarkMobHurt(m);m.vy=Math.max(m.vy||0,spec.lift*Math.max(.45,k));
  if(m.hp<=0){m.dead=.45;if(chargedCreeper&&typeof qcDecorHeadFor==='function')m.qcDecorHead=qcDecorHeadFor(m)||0;}
 }
 const k=hit(P.x,P.y+.9,P.z);if(k)damagePlayer(Math.ceil(k*spec.player),false,{x,z,power:2.6+3*k},cause==='creeper'&&owner?.qcCharged?'charged':cause,owner);
 if(cause==='bed'&&typeof qc15BedBlastGuests==='function')qc15BedBlastGuests(x,y,z,spec);
 dirty=true;
}
function explode(x,y,z){
 qcGameBlast(x+.5,y+.5,z+.5,'tnt');
}
let growT=0;
function growSaplings(dt,only){
 if(only===undefined){growT+=dt;if(growT<2)return false;growT=0}
 for(const k in only===undefined?edits:{[only]:1}){
  const id=data[k],i=+k,x=i%N,z=Math.floor(i/N)%N,y=qcIndexY(i);
  if(qcFungusWood.has(id)){
   if(only!==undefined||Math.random()<1/180){
    const didGrow=qcGrowNetherFungus(x,y,z);
    if(only!==undefined)return didGrow;
   }
   continue;
  }
  if(id===QC_END_SAPLING){if(only!==undefined)return qcGrowEndTree(x,y,z);if(Math.random()<1/100)qcGrowEndTree(x,y,z);continue}
  if(!qcSaplingWood.has(id)||only===undefined&&Math.random()>1/30)continue;
  const wood=qcSaplingWood.get(id),spruce=wood===21,sl=qcCaveRandom(x,y,z),length=spruce?5+Math.floor(sl*3):wood===243?4+Math.floor(sl*2):4;
  const soils=wood===243?qcSiftSaplingSoils:[1,2,55,106,229,235,QC_ROOTED_DIRT,QC_COARSE_DIRT];
  if(y+length>=H||!inside(x,y-1,z)||!soils.includes(get(x,y-1,z)))continue;
  const biome=getBiome(x,z),frost=biome==='Winter'||spruce&&(biome==='Taiga'||biome==='Mountains')&&y>=32+qcOverworldReliefShift();
  if(wood===8&&Math.random()<.17&&qcGrowFancyOak(x,y,z,frost,false)){if(only!==undefined)return true;continue}
  const core=[],canopy=[];
  for(let d=0;d<length;d++)core.push([x,y+d,z,wood]);
  for(let d=spruce?1:2;d<=length;d++){
   const r=spruce?(d===length?0:d===length-1?1:d%2?2:1):2;
   for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
    const distance=Math.abs(a)+Math.abs(b);
    if(spruce?distance>r+1:distance+Math.max(0,d-3)*2>=4)continue;
    canopy.push([x+a,y+d,z+b,leavesForWood(wood,frost)]);
   }
  }
  const plan=qcPlanRoomyGrowth(core,canopy,false,true);
  if(!plan)continue;
  for(const [a,b,c,v] of plan)setBlock(a,b,c,v,true);
  if(only!==undefined)return true;
 }
 return false;
}
const loose=id=>id===5||id===64||qcConcreteByPowder.has(id);
const falling=[],leafQueue=[];
// Falling entities own their materials, so shading them never changes the atlas or static blocks.
function qcTrackFalling(f,lightOffset=0){
 f.lightOffset=lightOffset;f.lightParts=[];f.lightTick=0;f.light=NaN;
 f.m.traverse(node=>{if(node.material?.color)f.lightParts.push([node.material.color,node.material.color.clone()])});
 qcShadeFalling(f,0);falling.push(f);
}
function qcShadeFalling(f,dt){
 f.lightTick-=dt;if(f.lightTick>0)return;f.lightTick=.08;
 const {x,y,z}=f.m.position,light=qcItemWorldLight(x,y+f.lightOffset,z);
 if(light===f.light)return;f.light=light;
 for(const [color,base] of f.lightParts)color.copy(base).multiplyScalar(light);
}
function queueLeaves(x,y,z){
 for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=5;dy++)for(let dz=-4;dz<=4;dz++){
  const a=x+dx,b=y+dy,c=z+dz;
  if(isLeaf(get(a,b,c))&&!leafQueue.some(q=>q.x===a&&q.y===b&&q.z===c))leafQueue.push({x:a,y:b,z:c,t:.5+Math.random()*4});
 }
}
function decayLeaves(dt){
 if(!dt)return;
 for(let i=leafQueue.length-1;i>=0;i--){
  const q=leafQueue[i];q.t-=dt;if(q.t>0)continue;leafQueue.splice(i,1);
  const {x,y,z}=q,leaf=get(x,y,z);if(!isLeaf(leaf))continue;
  const expected=qcLeafSpecies.get(leaf)?.[1];let linked=false;
  for(let a=-3;a<=3&&!linked;a++)for(let b=-4;b<=3&&!linked;b++)for(let c=-3;c<=3;c++){
   const v=get(x+a,y+b,z+c);
   if(expected?v===expected||expected===QC_END_TREE_TRUNK&&[8931,8932,8933].includes(v):qcLeafTreeTrunks.has(v)){linked=true;break}
  }
  if(linked)continue;
  setBlock(x,y,z,0);qcDropOrdinaryLeafLoot(x,y,z,leaf,false,true);
 }
}
function qcFallingSpikeModel(id){
 const [base]=QC_SPIKES.get(id);
 const m=new THREE.Group();
 for(const [a,b,c,d,e,f] of qcSpikeBoxes(qcSpikeForm(id,true))){
  const part=new THREE.Mesh(new THREE.BoxGeometry((d-a)/16,(e-b)/16,(f-c)/16),
   new THREE.MeshBasicMaterial({color:base===219?(b===2?0xe0faff:b===7?0xadeaff:0x87c8ed):base===216?(b<6?0xf5d76a:0xb29442):(b===2?0xd6b894:b===7?0xad8e72:0x93775e)}));
  part.position.y=(b+e)/32;m.add(part);
 }
 return m;
}
function qcDropIcicle(x,y,z,id=219,recoverSpike=false){
 if(typeof qc15Guest==='function'&&qc15Guest())return;
 const m=qcFallingSpikeModel(id);
 m.position.set(x+.5,y,z+.5);scene.add(m);qcTrackFalling({id,x,y,z,v:0,m,recoverSpike},.46);
}
function qcFallIcicle(f,i,dt){
 const x=f.x+.5,z=f.z+.5,prev=f.y+.125;
 qcAdvanceFallingThroughWeb(f,dt,18,.125,.875);
 let tip=f.y+.125,hit=false;
 for(let y=Math.floor(prev);y>=Math.floor(tip);y--){
  if(y<=MIN_Y||!soft(get(f.x,y,f.z))){tip=y+1;hit=true;break}
 }
 if(gameMode==='survival'&&Math.abs(P.x-x)<.4&&Math.abs(P.z-z)<.4&&prev>P.y&&tip<=P.y+playerHeight()){
  damagePlayer(4,false,null,(QC_SPIKES.get(f.id)?.[0]||f.id)===219?'icicle':'spike');hit=true;
 }else for(const mob of mobs){
  if(mob.dead>0)continue;
  const {min,max}=qcMobTargetBounds(mob,qcBoundsScratch);
  if(x>=min.x&&x<=max.x&&z>=min.z&&z<=max.z&&prev>min.y&&tip<=max.y){
   mob.hp-=qcMitigateDamage(mob,4);qcMarkMobHurt(mob,.35);if(mob.hp<=0)mob.dead=.45;hit=true;break;
  }
 }
 if(!hit){f.m.position.y=f.y;return}
 if(Math.hypot(P.x-x,P.y-tip,P.z-z)<16){spawnParticles(f.x,tip,f.z,COL[T[f.id][1]],8);sfx('hit')}
 if(f.recoverSpike||qcIsPointedDripstone(f.id))spawnDrop(x,tip,z,qcSpikeFamily(f.id),0,.55,0,.25);
 disposeMesh(f.m);falling.splice(i,1);dirty=true;
}
function updateFalling(dt){
 for(let i=falling.length-1;i>=0;i--){
  const f=falling[i];
  if(QC_SPIKES.has(f.id))qcFallIcicle(f,i,dt);
  else if(f.id===QC_DRAGON_EGG)qcUpdateEggFall(f,i,dt);
  else qcLooseFalling(f,i,dt);
 }
}
function touchesCactus(px,py,pz){
 for(let x=Math.floor(px-.46);x<=Math.floor(px+.46);x++)
 for(let y=Math.floor(py-.05);y<=Math.floor(py+playerHeight()-.01);y++)
 for(let z=Math.floor(pz-.46);z<=Math.floor(pz+.46);z++)
  if(get(x,y,z)===61)return true;
 return false;
}
// A bubble column extends through consecutive ordinary source-water cells only.
const qcBubbleSource=(x,y,z)=>inside(x,y,z)&&qcAquaticFluid(get(x,y,z))===9&&!(wl.get(idx(x,y,z))>0);
function qcBubbleDirection(x,y,z){
 if(!qcBubbleSource(x,y,z))return 0;
 while(y>MIN_Y&&qcBubbleSource(x,y-1,z))y--;
 const base=get(x,y-1,z);
 return base===QC_MAGMA_BLOCK?-1:base===198?1:0;
}
// A source column only owns a narrow band at an unblocked surface; a roof,
// gap, or flowing-water layer cannot sustain a hovering body.
function qcBubbleBodyFlow(x,y,z,reach=.17){
 x=Math.floor(x);z=Math.floor(z);
 const cell=Math.floor(y),below=Math.floor(y-reach),start=qcBubbleSource(x,cell,z)?cell:below;
 if(start===cell&&!qcBubbleSource(x,cell,z))return null;
 const dir=qcBubbleDirection(x,start,z);if(!dir)return null;
 if(dir<0)return y<start+1?{dir,top:start+1,open:false}:null;
 let top=start+1;
 while(qcBubbleSource(x,top,z))top++;
 const above=get(x,top,z),open=top<H&&soft(above)&&!isWater(above)&&!isLava(above)&&!QC_PORTAL_BLOCKS.has(above);
 if(y>=top&&!open)return null;
 return {dir,top,open};
}
function qcBubbleSpeed(flow,y,float){
 return flow.dir<0?-4.8:!flow.open?4.6:Math.max(-1.9,Math.min(4.6,(flow.top+float-y)*12));
}
function qcBubbleProjectileMotion(q,p,dt,gravity){
 const flow=qcBubbleBodyFlow(p.x,p.y,p.z);
 q.qcBubbleHeld=false;
 if(!flow){q.qcBubbleTime=0;q.v.y-=gravity*dt;return false}
 q.qcBubbleTime=(q.qcBubbleTime||0)+dt;
 const drag=Math.exp(-7*dt);
 q.v.x*=drag;q.v.z*=drag;
 q.v.y=mix(q.v.y,qcBubbleSpeed(flow,p.y,.045+Math.sin(q.qcBubbleTime*5)*.028),1-Math.exp(-18*dt));
 q.qcBubbleHeld=flow.open&&Math.abs(p.y-flow.top)<.21&&Math.abs(q.v.y)<1.3&&Math.hypot(q.v.x,q.v.z)<.75;
 // Pausing in an open upward column also lets a projectile reach a very high
 // surface. Outside that column, or when it is covered, its original timer resumes.
 return flow.open;
}
function qcBubbleTouchedPlayer(p){
 const reached=(x,y,z)=>Math.abs(p.x-x)<.51&&Math.abs(p.z-z)<.51&&p.y>y-.10&&p.y<y+1.72;
 if(P.hp>0&&gameMode!=='spectator'&&reached(P.x,P.y,P.z))return true;
 const room=qc15Room;
 if(!room?.host||!room.ready)return false;
 for(const row of qc15Roster){
  if(row.id===room.id||!row.ready)continue;
  const a=room.accounts.get(row.id);
  if(a?.hp>0&&a.p&&qc15AccountMode(a,room)!=='spectator'&&reached(...a.p))return true;
 }
 return false;
}
const qcColumnSprites=[];
let qcColumnClock=0,qcColumnMaterial=null;
function qcClearBubbleColumns(){
 qcColumnClock=0;
 for(const {m} of qcColumnSprites)scene.remove(m);
 qcColumnSprites.length=0;
}
function qcColumnBubble(x,y,z,dir){
 if(!qcColumnMaterial){
  const art=document.createElement('canvas');art.width=art.height=16;
  const ctx=art.getContext('2d');ctx.beginPath();ctx.arc(8,8,5.8,0,2*Math.PI);
  ctx.fillStyle='rgba(122,207,238,0.19)';ctx.fill();ctx.strokeStyle='rgba(192,235,251,0.87)';ctx.lineWidth=1.7;ctx.stroke();
  ctx.beginPath();ctx.arc(6,5.5,1.6,0,2*Math.PI);ctx.fillStyle='#f4ffff';ctx.fill();
  qcColumnMaterial=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(art),transparent:true,opacity:.83,depthWrite:false});
 }
 const m=new THREE.Sprite(qcColumnMaterial);
 const ox=x+.17+Math.random()*.66,oz=z+.17+Math.random()*.66,size=.10+Math.random()*.12;
 m.position.set(ox,y+.09+Math.random()*.69,oz);m.scale.set(size,size,1);
 scene.add(m);qcColumnSprites.push({m,ox,oz,size,life:1.9+Math.random()*.7,age:0,phase:Math.random()*7,vy:dir>0?1.77:1.09});
}
function qcStepBubbleColumns(dt){
 for(let i=qcColumnSprites.length-1;i>=0;i--){
  const p=qcColumnSprites[i],v=p.m.position;
  p.age+=dt;v.y+=p.vy*dt;
  if(p.age>=p.life||!qcBubbleSource(Math.floor(v.x),Math.floor(v.y),Math.floor(v.z))){
   scene.remove(p.m);qcColumnSprites.splice(i,1);continue;
  }
  v.x=p.ox+.038*Math.sin(p.phase+p.age*4);v.z=p.oz+.038*Math.cos(p.phase+p.age*4);
  const s=p.size*Math.min(1,.47+p.age*2,(p.life-p.age)*4);p.m.scale.set(s,s,1);
 }
 qcColumnClock+=dt;
 if(qcColumnClock<.22||qcColumnSprites.length>=48)return;
 qcColumnClock=0;
 const px=Math.floor(P.x),py=Math.floor(P.y),pz=Math.floor(P.z),spots=[];
 for(let x=px-6;x<=px+6;x++)for(let z=pz-6;z<=pz+6;z++){
  if((x-px)**2+(z-pz)**2>42)continue;
  const lo=Math.max(MIN_Y+1,py-6),hi=Math.min(H-1,py+6);
  for(let y=lo;y<=hi;){
   if(!qcBubbleSource(x,y,z)){y++;continue}
   const dir=qcBubbleDirection(x,y,z);
   let top=y+1;while(top<=hi&&qcBubbleSource(x,top,z))top++;
   if(dir){
    for(let k=y;k<top;k+=2)spots.push([x,k,z,dir]);
   }
   y=top;
  }
 }
 const n=Math.min(5,spots.length,48-qcColumnSprites.length);
 for(let i=0;i<n;i++){
  const j=Math.floor(Math.random()*spots.length),spot=spots[j];
  spots[j]=spots.at(-1);spots.pop();qcColumnBubble(...spot);
 }
}

let qcSulfurFxTime=0;
function qcStepSulfur(dt){
 if(qcDimName!=='overworld'){qcSulfurFxTime=0;return}
 const x=Math.floor(P.x),z=Math.floor(P.z);
 const wet=[P.y+.09,P.y+.7].some(eye=>{
  const y=Math.floor(eye);
  return qcSulfurWater(x,y,z)&&eye<y+waterHeight(x,y,z)/16;
 });
 if(wet)qcApplyPoison(5);
 qcSulfurFxTime+=dt;
 if(qcSulfurFxTime<.3||particles.length>=110)return;
 qcSulfurFxTime=0;
 // Limit the search to nearby visible water; bubble sources are the sulfur faces.
 const centers=[];
 for(let y=Math.max(MIN_Y+1,Math.floor(P.y)-4);y<=Math.min(H-2,Math.floor(P.y)+4);y++){
  for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++){
   if(a*a+b*b>40||get(x+a,y,z+b)!==9||!qcSulfurWater(x+a,y,z+b,9))continue;
   centers.push([x+a,y,z+b]);
  }
 }
 for(let i=0;i<2&&centers.length;i++){
  const [a,y,b]=centers.splice(Math.floor(Math.random()*centers.length),1)[0];
  const contact=qcSulfurStone(get(a,y-1,b))?null:horizontal.find(([dx,dz])=>qcSulfurStone(get(a+dx,y,b+dz)));
  const surface=y+waterHeight(a,y,b)/16;
  qcParticleEffect(3,a+(contact?.[0]||0)*.43+.5+(Math.random()-.5)*.13,
   y+(contact?Math.min(.3,(surface-y)*.5):.035),
   b+(contact?.[1]||0)*.43+.5+(Math.random()-.5)*.13,'#8bdc58',.35,surface);
 }
}
let qcBurialChoke=0;
const qcBurialBlock=id=>!!T[id]&&qcAmbientSolid(id)&&id!==QC_POWDER_SNOW;
function stepFall(dt){
 qcStepSulfur(dt);qcStepBubbleColumns(dt);
 const fx=Math.floor(P.x),fy=Math.floor(P.y+playerHeight()-.18),fz=Math.floor(P.z),head=get(fx,fy,fz);
 chokeT+=dt;
 if(gameMode==='survival'&&P.hp>0&&qcBurialBlock(head)){
  if((qcBurialChoke+=dt)>=.5){qcBurialChoke%=.5;damagePlayer(2,true,null,'suffocation')}
 }else qcBurialChoke=0;
 cactusT+=dt;
 if(gameMode==='survival'&&touchesCactus(P.x,P.y,P.z)&&cactusT>=.65){
  cactusT=0;damagePlayer(2,false,null,'cactus');P.vy=Math.max(P.vy,3.2);
 }
 const wet=qcAquaticFluid(head)===9&&gameMode==='survival',breathing=wet&&qcBubbleDirection(fx,fy,fz);
 const air=wet&&!breathing?Math.max(0,P.air-dt/(1.5*qcUnderwaterBreath())):Math.min(10,P.air+dt*(breathing?7:4));
 if(air!==P.air){P.air=air;updateStatsUI()}
 if(wet&&!breathing&&!air&&chokeT>1){chokeT=0;damagePlayer(2,true,null,'drowning')}
 fallTimer+=dt;if(fallTimer<.055)return;fallTimer=0;
 for(const [x,y,z] of fallQueue.splice(0,8)){
  const id=get(x,y,z),u=get(x,y-1,z);
  if(y>MIN_Y+1&&id===QC_DRAGON_EGG&&!qcEggSupport(x,y,z)){setBlock(x,y,z,0);qcEggFall(x,y,z);continue}
  if(y<=MIN_Y+1||!loose(id))continue;
  if(qcConcreteByPowder.has(id)&&qcConcreteWet(x,y,z))qcSetFallingVoxel(x,y,z,qcConcreteByPowder.get(id));
  else if(qcLoosePasses(u)||qcLooseFragile(x,y-1,z,u)){
   qcSetFallingVoxel(x,y,z,0);qcLooseStartFall(x,y,z,id);
  }
 }
}

/* Mobs: passive (pig, sheep, cow, chicken, fish) + hostile (zombie, skeleton, creeper) */
const mobs=[];
function disposeMesh(m,shared=false,exclude=null){
 const owner=mobs.find(a=>a.mesh===m);if(owner)qcRestoreMobTint(owner);
 m.parent?.remove(m);
 const released=new Set();
 function release(resource){
  if(!resource||released.has(resource))return;
  released.add(resource);resource.dispose();
 }
 m.traverse(part=>{
  if(part.geometry&&!part.isSprite&&!shared&&!exclude?.geometries?.has(part.geometry))release(part.geometry);
  if(!part.material)return;
  const materials=Array.isArray(part.material)?part.material:[part.material];
  for(const mat of materials){
   if(exclude?.materials?.has(mat))continue;
   if(part.userData.qcNameLabel||mat.userData?.qcOwnTexture)release(mat.map);
   release(mat);
  }
 });
}
function makeMobMesh(tp){
 const g=new THREE.Group();
 const add=(geo,col,px,py,pz)=>{
  const mat=new THREE.MeshBasicMaterial({color:col});
  const m=new THREE.Mesh(geo,mat);m.position.set(px,py,pz);m.userData.base=new THREE.Color(col);g.add(m);
 };
 add(new THREE.BoxGeometry(tp.hostile?.55:.65,tp.hostile?.9:.55,tp.hostile?.4:.95),tp.body,0,tp.hostile?.85:.52,0);
 add(new THREE.BoxGeometry(.45,.45,.45),tp.head,0,tp.hostile?1.52:.72,tp.hostile?0:.58);
 const legPos=tp.hostile?[[-.15,0],[.15,0]]:[[-.2,-.3],[.2,-.3],[-.2,.3],[.2,.3]];
 for(const [lx,lz] of legPos)add(new THREE.BoxGeometry(.18,tp.hostile?.45:.32,.18),tp.leg,lx,tp.hostile?.22:.16,lz);
 if(tp.kind==='panda'){for(const x of [-.17,.17]){add(new THREE.BoxGeometry(.14,.14,.12),0x212121,x,.78,.79);add(new THREE.BoxGeometry(.18,.16,.16),0x212121,x,.99,.58)}}
 if(tp.kind==='zombie'||tp.kind==='skeleton'){
  const bones=tp.kind==='skeleton';
  g.userData.qcHumanoidLegs=g.children.slice(2,4).map(leg=>{
   const hip=new THREE.Group();hip.position.set(leg.position.x,.445,leg.position.z);g.add(hip);hip.add(leg);leg.position.set(0,-.225,0);return hip;
  });
  g.userData.qcHumanoidArms=[-1,1].map(side=>{
   const arm=new THREE.Group();arm.position.set(side*(bones?.34:.35),1.23,.01);
   arm.rotation.set(bones?-.15:-1.14,side*.04,side*(bones?.09:.11));g.add(arm);
   if(bones){
    qcPiece(arm,[.145,.125,.145],[0,-.055,0],tp.head);
    qcPiece(arm,[.105,.265,.11],[0,-.223,0],tp.body);
    qcPiece(arm,[.095,.22,.10],[0,-.443,.032],tp.head);
    qcPiece(arm,[.132,.104,.143],[0,-.585,.041],tp.leg);
   }else{
    qcPiece(arm,[.196,.32,.21],[0,-.16,0],new THREE.Color(tp.body).lerp(new THREE.Color(tp.leg),.36));
    qcPiece(arm,[.17,.24,.178],[0,-.414,.011],tp.head);
    qcPiece(arm,[.186,.122,.184],[0,-.567,.025],tp.head);
   }
   return arm;
  });
 }
 return g;
}
function qcUpdateHumanoidArms(m,dt,close){
 const arms=m.mesh.userData.qcHumanoidArms;if(!arms)return;
 const bones=m.kind==='skeleton',motion=!reducedMotion.matches;
 const speed=Math.min(1,Math.hypot(m.vx,m.vz)/2);
 m.qcArmPhase=(m.qcArmPhase||0)+dt*(2.5+5.5*speed);
 const wave=motion?Math.sin(m.qcArmPhase)*speed*(bones?.32:.093):0;
 m.qcIceGesture=Math.max(0,(m.qcIceGesture||0)-dt);
 const throwPose=motion?Math.sin(Math.PI*m.qcIceGesture/.34)*.92:0;
 const striking=close&&m.cd>.80,drawing=m.qcUndeadWindup>0;
 const progress=drawing?1-m.qcUndeadWindup/m.qcUndeadDrawTime:0;
 for(let i=0;i<arms.length;i++){
  const arm=arms[i],base=(bones?(striking?-.85:-.15):close?-1.46:-1.14)+(i===0?wave:-wave)-(i===1?throwPose:0);
  const target=drawing?(bones?(i===0?-1.46:-1.12-progress*.48):(i===0?-.88:-1.48-progress*.90)):base;
  arm.rotation.x+=(target-arm.rotation.x)*Math.min(1,dt*13);
 }
 for(const [i,leg] of (m.mesh.userData.qcHumanoidLegs||[]).entries()){
  const target=motion?(i?-1:1)*(m.qcSwimmer?Math.sin((m.phase||0)*8.5)*.26:Math.sin(m.qcArmPhase)*speed*.55):0;
  leg.rotation.x+=(target-leg.rotation.x)*Math.min(1,dt*13);
 }
}
function styleSheep(m){
 const fleece=m.mesh.children[0];if(!fleece)return;
 fleece.scale.set(m.sheared?.78:1,m.sheared?.78:1,m.sheared?.88:1);
 fleece.userData.base.set(m.sheared?0xc8a895:COL[T[m.drop][1]]);
 fleece.material.color.copy(fleece.userData.base);
 const unlit=m.qcHurtParts?.get(fleece)?.[1];if(unlit?.color)unlit.color.copy(fleece.userData.base);
}
function shearSheep(m){
 if(m.kind!=='sheep'||m.dead>0||m.sheared)return false;
 m.sheared=true;m.shearTime=0;styleSheep(m);
 const count=1+Math.floor(Math.random()*3);spawnDrop(m.x,m.y+.35,m.z,m.drop,0,1.6,0,.28,count);
 spawnParticles(m.x-.5,m.y+.5,m.z-.5,COL[T[m.drop][1]],6);
 sfx('brk');haptic();dirty=true;return true;
}
function regrowFleece(m,dt,ground){
 if(!m.sheared)return;
 m.shearTime=(m.shearTime||0)+dt;
 if(m.shearTime>=60||(m.shearTime>=8&&(ground===1||ground===106)&&Math.random()<dt*.45)){
  m.sheared=false;m.shearTime=0;styleSheep(m);
 }
}
const mobMaxHp=(kind,hostile)=>kind==='zombie'?22:kind==='skeleton'?18:hostile?10:kind==='fish'?3:6;
const QC_FISH_COATS=[
 [0xe99239,0xf7c36c,0xffe1a1,0x965044],
 [0x3695a0,0x80d9c9,0xd7eed4,0x27646c],
 [0x8758ae,0xbc86da,0xefd0e9,0x614477],
 [0x659acb,0x98c7df,0xe8edf0,0x465781]
];
function qcFishModel(coat){
 const [body,ridge,belt,fin]=QC_FISH_COATS[coat]||QC_FISH_COATS[0],g=new THREE.Group();
 const box=(s,p,c)=>qcPiece(g,s,p,c);
 box([.255,.216,.36],[0,.112,.028],body);
 box([.209,.167,.21],[0,.118,.213],ridge);
 box([.174,.103,.065],[0,.081,.333],body);
 box([.187,.038,.269],[0,.025,.058],belt);
 box([.032,.079,.177],[0,.246,-.044],fin).rotation.x=-.21;
 for(const sign of [-1,1]){
  box([.012,.19,.051],[.124*sign,.118,-.042],belt);
  box([.016,.055,.053],[.107*sign,.163,.239],0x222633);
  box([.006,.014,.015],[.116*sign,.176,.250],0xf2f2eb);
  box([.14,.027,.103],[.145*sign,.065,.109],fin).rotation.y=.33*sign;
 }
 const tail=new THREE.Group();tail.position.set(0,.113,-.146);g.add(tail);
 qcPiece(tail,[.109,.108,.125],[0,0,-.052],ridge);
 for(const dir of [-1,1])qcPiece(tail,[.038,.088,.135],[0,dir*.047,-.159],fin).rotation.x=dir*-.43;
 g.userData.qcFishTail=tail;
 return g;
}
function qcFishSwimLook(m,dt){
 const tail=m.mesh.userData.qcFishTail;if(!tail)return;
 m.qcFishPhase=((m.qcFishPhase||0)+dt*(m.stranded?16:10))%(Math.PI*2);
 tail.rotation.y=Math.sin(m.qcFishPhase)*.45;
}
// Do not pop a newly generated mob into a nearby player's space. Existing
// residents, breeding, manual eggs and block spawners are not natural spawns.
const QC_NATURAL_MOB_CLEARANCE=6;
function qcNaturalMobClear(x,y,z){
 const near=(px,py,pz)=>(x-px)**2+(y-py)**2+(z-pz)**2<QC_NATURAL_MOB_CLEARANCE**2;
 if(near(P.x,P.y,P.z))return false;
 const room=typeof qc15Room==='undefined'?null:qc15Room;
 if(room?.host)for(const peer of qc15Roster){
  if(!peer.ready||peer.id===room.id)continue;
  const position=room.accounts.get(peer.id)?.p;
  if(position&&near(position[0],position[1],position[2]))return false;
 }
 return true;
}
function findFishSpawn(){
 for(let i=0;i<144;i++){
  const x=2+Math.floor(Math.random()*(N-4)),z=2+Math.floor(Math.random()*(N-4));
  for(let y=H-2;y>=1;y--){
   const id=get(x,y,z);
   if(isWater(id)){if(qcNaturalMobClear(x+.5,y+.32,z+.5))return [x+.5,y+.32,z+.5];break}
   if(!soft(id))break;
  }
 }
 return null;
}
// Refill suitable waters during play rather than only when the world opens.
function qcReplenishOverworldFish(){
 const fish=mobs.filter(m=>m.fish&&!m.dead&&m.hp>0),wild=fish.filter(m=>!m.placedEgg&&!m.qcName&&!m.qcPortalSaved);
 if(wild.length>=16||fish.filter(m=>Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z)<25).length>=4)return false;
 const rotation=Math.random()*Math.PI*2,py=Math.floor(P.y),levels=[py];
 for(let i=1;i<=15;i++)levels.push(py-i,py+i);
 for(let i=0;i<46;i++){
  const a=rotation+i*2.39996,r=5+(i%18),x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);
  if(x<2||x>=N-2||z<2||z>=N-2)continue;
  for(const y of levels){
   if(!inside(x,y,z))continue;
   const fluid=qcAquaticFluid(get(x,y,z));
   if(!qcFlowableWater(fluid)||waterHeight(x,y,z)<13||
      horizontal.filter(([dx,dz])=>qcAquaticFluid(get(x+dx,y,z+dz))===fluid).length<2||
      fish.some(m=>Math.hypot(m.x-x-.5,m.y-y-.3,m.z-z-.5)<2.4))continue;
   if(spawnEggMob(EGG_ID.get('fish'),x+.5,y+.32,z+.5,null,true)){
    mobs.at(-1).placedEgg=0;dirty=true;return true;
   }
  }
 }
 return false;
}
function qcReplenishOverworldAxolotls(){
 const axos=mobs.filter(m=>m.qcType==='axolotl'&&!m.dead&&m.hp>0);
 if(axos.filter(m=>!m.placedEgg).length>=20||axos.filter(m=>Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z)<27).length>=3)return false;
 for(const [x,y,z] of qcAxolotlPools){
  const d=Math.hypot(P.x-x,P.y-y,P.z-z),a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);
  if(d<4||d>27||!inside(a,b,c)||get(a,b-1,c)!==QC_CLAY||qcCaveAt(a,b,c)!=='Moss'||
     !qcFlowableWater(qcAquaticFluid(get(a,b,c)))||waterHeight(a,b,c)<13||
     axos.some(m=>Math.hypot(m.x-x,m.y-y,m.z-z)<6))continue;
  if(qcAddMob('axolotl',[x,y,z],{naturalSpawn:true})){dirty=true;return true}
 }
 return false;
}
function spawnMobs(){
 mobs.forEach(m=>disposeMesh(m.mesh));mobs.length=0;
 const sheepCols=[38,40,41,42].map(w=>({b:COL[T[w][1]],w}));
 const passive=[
  {kind:'pig',body:0xf0a6b2,head:0xf5b8c2,leg:0xd88896,drop:17},
  {kind:'sheep',body:0xf2f2f2,head:0xd8c3b0,leg:0x8a7968,drop:38},
  {kind:'cow',body:0x5c3d28,head:0x4a301e,leg:0x362214,drop:17},
  {kind:'chicken',body:0xffffff,head:0xf5f5f5,leg:0xe6a825,drop:17},{kind:'panda',body:0xffffff,head:0xffffff,leg:0x222222,drop:18}
 ];
 for(let i=0;i<12;i++){
  let tp=Object.assign({},passive[i%5]);
  if(tp.kind==='sheep'){const sc=sheepCols[(i/4|0)%4];tp.body=sc.b;tp.drop=sc.w}
  let mx=4+Math.random()*(N-8),mz=4+Math.random()*(N-8),my=H-2;
  if(tp.kind==='panda'){for(let n=0;n<80&&getBiome(mx|0,mz|0)!=='Jungle';n++){mx=4+Math.random()*(N-8);mz=4+Math.random()*(N-8)}if(getBiome(mx|0,mz|0)!=='Jungle')continue}
  while(my>1&&!get(mx|0,my-1,mz|0))my--;
  if(get(mx|0,my-1,mz|0)==9)my+=1;
  if(!qcNaturalMobClear(mx,my,mz))continue;
  const g=makeMobMesh(tp);
  if(tp.kind==='chicken')g.scale.set(.65,.65,.65);
  g.position.set(mx,my,mz);scene.add(g);
  mobs.push({mesh:g,kind:tp.kind,tp,x:mx,y:my,z:mz,vx:0,vz:0,vy:0,yaw:Math.random()*6.28,timer:Math.random()*3,walk:true,hp:6,hostile:false,drop:tp.drop,cd:0});
  qcRestoreBreedState(mobs.at(-1),null,true);
 }
 // Spawn fish only in actual water, not at a hard-coded altitude.
 for(let i=0;i<5;i++){
  const spot=findFishSpawn();if(!spot)break;
  const [mx,my,mz]=spot,coat=Math.floor(Math.random()*QC_FISH_COATS.length),g=qcFishModel(coat);
  g.position.set(mx,my,mz);scene.add(g);
  mobs.push({mesh:g,kind:'fish',coat,x:mx,y:my,z:mz,vx:0,vz:0,vy:0,yaw:Math.random()*6.28,timer:Math.random()*2,walk:true,hp:3,hostile:false,fish:true,drop:17,cd:0});
  qcRestoreBreedState(mobs.at(-1),null,true);
 }

}

function qcCreeperCharge(m){
 if(!(m?.creeper||m?.kind==='creeper')||m.dead||m.hp<=0)return false;
 if(m.qcCharged)return true;
 m.qcCharged=true;
 const aura=new THREE.Group();
 // Narrow crooked arcs above each other, leaving the mob texture visible.
 for(let band=0;band<3;band++){
  const points=[],n=16;
  for(let j=0;j<=n;j++){
   const i=j%n,a=i/n*Math.PI*2+band*.9;
   const r=(band===1?.42:.36)+.045*Math.sin(i*2.37+band)+.025*Math.cos(i*4.2);
   points.push(new THREE.Vector3(Math.cos(a)*r,.4+band*.55+.13*Math.sin(a*2+band)+.05*Math.sin(i*3),Math.sin(a)*r));
  }
  const g=new THREE.BufferGeometry().setFromPoints(points);
  const mat=new THREE.LineBasicMaterial({color:band===1?0x9aefff:0x56b9fa,transparent:true,opacity:band===1?.64:.44,depthWrite:false,fog:true});
  const ring=new THREE.Line(g,mat);ring.userData.qcElectricAura=true;ring.renderOrder=2;aura.add(ring);
 }
 m.qcAura=aura;m.mesh.add(aura);dirty=true;return true;
}
function qcChargeCreepersAtStrike(x,y,z,direct=false){
 for(const m of mobs){
  if(!(m.creeper||m.kind==='creeper')||m.qcCharged||m.hp<=0||m.dead)continue;
  // A surface hit cannot charge a creeper one solid layer below it.
  if(Math.hypot(m.x-x,m.z-z)<=1.1&&y>=m.y-.25&&y<=m.y+1.9&&(direct||hasSky(Math.floor(m.x),Math.floor(m.y+1.35),Math.floor(m.z))))
   qcCreeperCharge(m);
 }
}
const QC_MANUAL_EGG_LIMIT=80,QC_SPECIAL_TOTAL_LIMIT=128;
const qcEggSpawnCount=()=>mobs.filter(m=>m.placedEgg&&!m.dead&&m.hp>0).length;
const qcIsAquaticEgg=kind=>kind==='fish'||kind==='axolotl'||qcIsSquid(kind)||!!kind?.startsWith('drowned:');
function spawnEggMob(id,x,y,z,saved=null,naturalSpawn=false,variant=null,blockSpawner=false){
 const egg=EGGS.get(id);
 if(!egg||!inside(Math.floor(x),Math.floor(y),Math.floor(z))||!naturalSpawn&&qcEggSpawnCount()>=QC_MANUAL_EGG_LIMIT)return false;
 if(naturalSpawn&&!blockSpawner&&!qcNaturalMobClear(x,y,z))return false;
 if(id===QC_VILLAGER_EGG||id===QC_ZOMBIE_VILLAGER_EGG)return qcVillageEgg(id,x,y,z,saved);
 if(egg[0]==='iron_golem')return (saved||qcGolemSpace(x,y,z))&&!!qcAddMob('iron_golem',[x,y,z],{...saved,egg:id,naturalSpawn,blockSpawner});
 if(egg[0]==='turtle'){
  const idAt=get(Math.floor(x),Math.floor(y),Math.floor(z));
  if(!saved&&(qcSolid(idAt)||isLava(idAt)))return false;
  return !!qcAddMob('turtle',[x,y,z],{...variant,...saved,egg:id,naturalSpawn,blockSpawner});
 }
 if(egg[0]==='bat')return !saved&&qcBatSpace(x,y,z)&&!!qcAddMob('bat',[x,y,z],{...variant,egg:id,naturalSpawn,blockSpawner});
 if(QC_TYPES[egg[0]]){
  const b=get(x|0,Math.floor(y),z|0),aquatic=egg[0]==='axolotl'||qcIsSquid(egg[0]);
  if(saved||isLava(b)||qcSolid(b)||(aquatic?naturalSpawn&&!isWater(b):qcSolid(get(x|0,Math.floor(y+1),z|0))||isWater(b)))return false;
  return !!qcAddMob(egg[0],[x,y,z],{...variant,egg:id,naturalSpawn,blockSpawner});
 }
 const [key,,,,body,spot,drop]=egg,kind=key.split(':').at(-1),hostile=['zombie','skeleton','creeper'].includes(kind),fish=kind==='fish';
 if(hostile&&qc15Peaceful())return false;
 const feet=get(Math.floor(x),Math.floor(y),Math.floor(z)),head=get(Math.floor(x),Math.floor(y+1),Math.floor(z));
 if(!saved&&(fish?qcSolid(feet)||isLava(feet)||naturalSpawn&&!isWater(feet):key.startsWith('drowned:')?qcSolid(feet)||qcSolid(head)||isLava(feet)||naturalSpawn&&!isWater(feet):!soft(feet)||!soft(head)||isWater(feet)||isLava(feet)))return false;
 const wool=kind==='sheep'?(QC_BED_WOOL.includes(variant?.wool)?variant.wool:saved?(QC_BED_WOOL.includes(saved.wool)?saved.wool:38):QC_BED_WOOL[Math.floor(Math.random()*QC_BED_WOOL.length)]):null;
 const tp={kind,body:wool?COL[T[wool][1]]:body,head:wool?0xd8c3b0:kind==='panda'?0xffffff:body,leg:spot,hostile,drop:wool||drop};
 const requestedCoat=saved?.coat??variant?.coat;
 const coat=fish?(Number.isInteger(requestedCoat)&&QC_FISH_COATS[requestedCoat]?requestedCoat:Math.floor(Math.random()*QC_FISH_COATS.length)):undefined;
 const mesh=fish?qcFishModel(coat):makeMobMesh(tp);
 if(kind==='chicken')mesh.scale.set(.65,.65,.65);
 mesh.position.set(x,y,z);scene.add(mesh);
 const hp=mobMaxHp(kind,hostile);
 mobs.push({mesh,tp,kind,x,y,z,vx:0,vy:0,vz:0,yaw:clamp(saved?.yaw,-1e9,1e9,Math.random()*6.28),timer:0,walk:true,hp:clamp(saved?.hp,1,hp,hp),hostile,fish,coat,creeper:kind==='creeper',drop:tp.drop,cd:0,placedEgg:id,sheared:kind==='sheep'&&saved?.sheared===true,shearTime:clamp(saved?.shearTime,0,60,0)});
 const mob=mobs.at(-1);
 if(id===QC_CHARGED_CREEPER_EGG||saved?.qcCharged===true)qcCreeperCharge(mob);
 mob.biomeVariant=qcHostileVariant(key);
 qcFrostEquip(mob,saved?.qcIceCarrier??variant?.qcIceCarrier??(mob.biomeVariant==='Winter'&&kind==='zombie'&&Math.random()<.25));
 qcUndeadLoadMobGear(mob,saved||variant,!!saved);
 qcUndeadEquip(mob);
 qcMountApplyGear(mob,saved);qcRestoreBreedState(mob,saved||variant,!saved);if(saved?.qcNaturalHostile===1||saved?.qcNaturalHostile===2){mob.qcNaturalHostile=saved.qcNaturalHostile;mob.placedEgg=0}
 mob.qcPortalSaved=saved?.portal===true;
 qcLoadElixirState(mobs.at(-1),saved?.elixirs,QC_MOB_ELIXIRS);
 if(kind==='sheep'&&saved?.sheared===true)styleSheep(mobs.at(-1));
 return true;
}

function qcNaturalHostileKey(x,y,z,kind,cave){
 if(kind==='creeper')return kind;
 const bm=getBiome(x,z),ice=cave&&qcCaveAt(x,y,z)==='Ice';
 return (ice||bm==='Winter'||!cave&&bm==='Mountains'&&(y>=39+qcOverworldReliefShift()||isSnowLayer(get(x,y,z)))?'snow:':bm==='Swamp'?'swamp:':bm==='Desert'?'desert:':'')+kind;
}
const QC_HOSTILE_SPAWN_POLICY={cave:{wait:3.2,cap:7,min:5.5,max:17},surface:{wait:4.2,cap:8,min:8,max:22}};
function qcHostileWalkable(x,y,z){
 if(!inside(x,y+1,z)||y<=MIN_Y)return false;
 const f=get(x,y-1,z),feet=get(x,y,z),head=get(x,y+1,z);
 if(!qcSolid(f)||isLeaf(f)||isLava(f)||qcIsFire(f)||!soft(feet)||!soft(head))return false;
 return ![feet,head].some(id=>isWater(id)||isLava(id)||qcIsFire(id));
}
function qcHostileSpawnSite(x,y,z,cave){
 const p=QC_HOSTILE_SPAWN_POLICY[cave?'cave':'surface'];
 const dist=Math.hypot(P.x-x-.5,P.y-y,P.z-z-.5);
 if(dist<p.min||dist>p.max||!qcNaturalMobClear(x+.5,y,z+.5)||!qcHostileWalkable(x,y,z)||cave===hasSky(x,y,z))return false;
 // Ignore render ambient; torches, lava and actual placed lights still suppress the spawn.
 return qcComputeLight(x,y,z,1,0,true)<=.53&&qcComputeLight(x,y+1,z,1,0,true)<=.53;
}
function qcCaveHostileSpots(rand){
 const ox=Math.floor(P.x),oy=Math.floor(P.y+.02),oz=Math.floor(P.z),queue=[],seen=new Set(),out=[];
 const add=(x,y,z)=>{
  if(Math.abs(x-ox)>15||Math.abs(z-oz)>15||Math.abs(y-oy)>8||
     !inside(x,y+1,z))return false;
  const k=idx(x,y,z);if(seen.has(k)||queue.length>=420)return false;seen.add(k);
  if(!qcHostileWalkable(x,y,z)||hasSky(x,y,z))return false;
  queue.push([x,y,z]);return true;
 };
 // Find the player's feet cell first, with a small adjustment for slabs/jumping.
 for(const dy of [0,1,-1,2,-2])if(add(ox,oy+dy,oz))break;
 if(!queue.length)for(const [dx,dz] of horizontal)for(const dy of [0,-1,1])if(add(ox+dx,oy+dy,oz+dz))break;
 for(let n=0;n<queue.length;n++){
  const [x,y,z]=queue[n];
  if(qcHostileSpawnSite(x,y,z,true))out.push([x,y,z]);
  for(const [dx,dz] of horizontal)for(const dy of [0,-1,1]){
   if(dy>0&&!soft(get(x,y+2,z))||dy<0&&!soft(get(x+dx,y+1,z+dz)))continue;
   add(x+dx,y+dy,z+dz);
  }
 }
 // Shuffle only the sample used for this wave, not all visited cells.
 for(let i=0;i<Math.min(28,out.length);i++){
  const k=i+Math.floor(rand()*(out.length-i));[out[i],out[k]]=[out[k],out[i]];
 }
 return out.slice(0,28);
}
function qcSurfaceHostileSpots(rand){
 const out=[],seen=new Set(),oy=Math.floor(P.y);
 for(let n=0;n<32;n++){
  const a=rand()*Math.PI*2,r=8.5+rand()*13,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);
  if(x<1||z<1||x>=N-1||z>=N-1)continue;
  const k=x+N*z;if(seen.has(k))continue;seen.add(k);
  // Check the actual sky-exposed column floor instead of an origin-relative ceiling.
  for(let yy=H-2;yy>=Math.max(MIN_Y+1,oy-18);yy--){
   if(qcHostileSpawnSite(x,yy,z,false)){out.push([x,yy,z]);break}
   if(qcOccludesSky(get(x,yy,z)))break;
  }
 }
 return out;
}
function qcSpawnNaturalHostile(cave,rand=Math.random,count=1){
 const alive=m=>m.hostile&&!m.dead&&m.hp>0,local=m=>Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z)<27;
 const natural=mobs.filter(m=>m.qcNaturalHostile&&alive(m)),near=mobs.filter(m=>alive(m)&&local(m));
 const difficulty=qc15Difficulty().spawn,flag=cave?1:2,cap=Math.round(QC_HOSTILE_SPAWN_POLICY[cave?'cave':'surface'].cap*difficulty);
 let budget=Math.min(count,cap-near.filter(m=>m.qcNaturalHostile===flag).length,Math.round(13*difficulty)-near.length,Math.round(18*difficulty)-natural.length);
 if(budget<=0)return false;
 const candidates=cave?qcCaveHostileSpots(rand):qcSurfaceHostileSpots(rand);
 const occupancy=mobs.filter(m=>!m.dead&&m.hp>0&&local(m));let spawned=0;
 for(const [x,y,z] of candidates){
  if(occupancy.some(m=>Math.hypot(m.x-x-.5,m.y-y,m.z-z-.5)<1.8))continue;
  const roll=rand(),kind=roll<.45?'zombie':roll<.86?'skeleton':'creeper';
  const id=kind==='zombie'&&rand()>=.94?QC_ZOMBIE_VILLAGER_EGG:EGG_ID.get(qcNaturalHostileKey(x,y,z,kind,cave));
  if(id&&spawnEggMob(id,x+.5,y,z+.5,null,true)){
   const m=mobs.at(-1);m.placedEgg=0;m.qcNaturalHostile=flag;occupancy.push(m);
   if(++spawned>=budget)break;
  }
 }
 return spawned>0;
}
function qcStepNaturalHostiles(dt){
 if(qcMobDim()!=='overworld'||gameMode!=='survival'||P.hp<=0||gamerules.doMobSpawning===false||qc15Peaceful()){nightSpawnT=caveHostileT=0;return}
 const underground=!hasSky(Math.floor(P.x),Math.floor(P.y+1),Math.floor(P.z));
 caveHostileT=underground?caveHostileT+dt:0;
 nightSpawnT=!underground&&isNight?nightSpawnT+dt:0;
 const rate=qc15Difficulty().spawn,cave=caveHostileT>=QC_HOSTILE_SPAWN_POLICY.cave.wait/rate,surface=nightSpawnT>=QC_HOSTILE_SPAWN_POLICY.surface.wait/rate;
 if(!cave&&!surface)return;
 for(let i=mobs.length-1;i>=0;i--){
  const m=mobs[i];
  if(m.qcNaturalHostile&&!m.qcName&&!m.qcCharged&&Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z)>42){disposeMesh(m.mesh);mobs.splice(i,1)}
 }
 if(cave){caveHostileT=0;qcSpawnNaturalHostile(true,Math.random,2)}
 if(surface){nightSpawnT=0;qcSpawnNaturalHostile(false,Math.random,2)}
}
const QC_ROD=340,QC_RAW_FISH=341,QC_COOKED_FISH=342;
let qcBobber=null;
const qcBobGeo=new THREE.BoxGeometry(.15,.18,.15),qcBobLineGeo=new THREE.BufferGeometry();
const qcBobLinePositions=new Float32Array(6);
qcBobLineGeo.setAttribute('position',new THREE.BufferAttribute(qcBobLinePositions,3));
const qcBobLine=new THREE.Line(qcBobLineGeo,new THREE.LineBasicMaterial({color:0x29262b,transparent:true,opacity:.75}));
qcBobLine.visible=false;qcBobLine.frustumCulled=false;scene.add(qcBobLine);
function qcFishSay(en,ru,uk,es){addChat(({en,ru,uk,es})[cfg.lang]||en)}
function qcClearFishing(){
 if(qcBobber){
  scene.remove(qcBobber.mesh);
  qcBobber.mesh.traverse(m=>{if(m.material)m.material.dispose()});
  qcBobber=null;
 }
 qcBobLine.visible=false;
}
function qcFishingReward(rand=Math.random){
 // Lure and Fortune each show up on about 0.9% of catches. Lure only changes waiting time.
 if(rand()>=.03)return QC_RAW_FISH;
 const specialty=rand(),pool=specialty<.30?QC_LURE_BOOKS:specialty<.60?QC_FORTUNE_BOOKS:QC_DUNGEON_BOOKS;
 return pool[Math.floor(rand()*pool.length)]||QC_RAW_FISH;
}
function qcFishingWait(lure,spread=4,rand=Math.random){
 const speed=[1,.78,.57,.39][Math.max(0,Math.min(3,lure|0))];
 return (2.5+rand()*spread)*speed;
}
function qcFishingTip(){return new THREE.Vector3(P.x+Math.cos(P.yaw)*.30,P.y+playerHeight()-.51,P.z-Math.sin(P.yaw)*.30)}
function qcFishingTooFar(f){return Math.hypot(P.x-f.pos.x,P.y+1-f.pos.y,P.z-f.pos.z)>18}
const qcRodHookBox=new THREE.Box3(),qcBobPrev=new THREE.Vector3();
function qcRodHitMob(pos){
 for(const mob of mobs){
  if(mob.dead||mob.hp<=0||Math.abs(mob.x-pos.x)>4||Math.abs(mob.z-pos.z)>4)continue;
  const bounds=qcMobTargetBounds(mob,qcRodHookBox).expandByScalar(.11);
  if(bounds.containsPoint(pos))return mob;
 }
 return null;
}
function qcRodPull(mob){
 if(mob.dead||mob.hp<=0||mob.qcVillageSleeping)return;
 const dx=P.x-mob.x,dz=P.z-mob.z,horizontalDistance=Math.hypot(dx,dz);
 const forward=Math.min(4.8,Math.max(0,horizontalDistance-.65));
 const lift=Math.min(2.3,Math.max(0,P.y-mob.y-.18)*.72);
 const distance=Math.hypot(forward,lift);if(distance<.05)return;
 const direction=Math.max(.001,horizontalDistance);
 mob.qcRodDrag={dx:dx/direction*forward/distance,dy:lift/distance,dz:dz/direction*forward/distance,left:distance,
  speed:Math.min(16,Math.max(7,Math.hypot(horizontalDistance,lift)*2.4))};
}
function qcRodDragStep(mob,dt){
 const pull=mob.qcRodDrag;if(!pull)return;
 const area=qcMobTargetBounds(mob,qcRodHookBox),distance=Math.min(pull.left,pull.speed*dt);
 const steps=Math.max(1,Math.ceil(distance/.12)),step=distance/steps;
 let moved=0;
 for(let i=1;i<=steps;i++){
  const x=pull.dx*step*i,y=pull.dy*step*i,z=pull.dz*step*i;
  let blocked=false;
  for(let bx=Math.floor(area.min.x+x+.001);!blocked&&bx<=Math.floor(area.max.x+x-.001);bx++)
   for(let bz=Math.floor(area.min.z+z+.001);!blocked&&bz<=Math.floor(area.max.z+z-.001);bz++)
    for(let by=Math.floor(mob.y+y+.025);by<=Math.floor(area.max.y+y-.001);by++){
     if(!inside(bx,by,bz)||qcSolid(get(bx,by,bz))||qcFenceStopsMob(bx+.5,mob.y+y,bz+.5)){blocked=true;break}
    }
  if(blocked)break;
  moved=step*i;
 }
 const dx=pull.dx*moved,dy=pull.dy*moved,dz=pull.dz*moved;
 mob.x+=dx;mob.y+=dy;mob.z+=dz;pull.left-=moved;
 if(moved>0){
  mob.mesh.position.x+=dx;mob.mesh.position.y+=dy;mob.mesh.position.z+=dz;
  if(dy>0){mob.vy=Math.max(0,mob.vy||0);mob.fallPeak=null;}
  dirty=true;
 }
 if(pull.left<.01||moved<distance-.001)mob.qcRodDrag=null;
}
function qcFishStartReturn(f){
 if(f.returning)return;
 f.returning={t:0,from:f.pos.clone()};f.bite=0;f.hooked=null;sfx('click');
}
function qcDrawFishingLine(f,tip){
 f.mesh.position.copy(f.pos);qcBobLinePositions.set([tip.x,tip.y,tip.z,f.pos.x,f.pos.y,f.pos.z]);qcBobLineGeo.attributes.position.needsUpdate=true;
}
function qcUseFishingRod(id){
 const reeled=qcBobber?.rodIndex===qcHeldStack(id)&&qcBobber?.off===qcOffUse&&!qcBobber.returning&&!qcFishingTooFar(qcBobber);
 handSwing=.24;qcCastOrReel();if(reeled)qcWearItem(id);return true;
}
function qcCastOrReel(){
 const off=qcOffUse,rodIndex=qcHeldStack(QC_ROD),lure=qcEnchantLevel(QC_ROD,'lure',rodIndex);
 if(qcBobber&&(qcBobber.rodIndex!==rodIndex||qcBobber.off!==off))qcClearFishing();
 if(qcBobber){
  if(qcBobber.returning||qcFishingTooFar(qcBobber)){qcFishStartReturn(qcBobber);return}
  if(qcBobber.hooked){qcRodPull(qcBobber.hooked);qcFishStartReturn(qcBobber);return}
  if(qcBobber.landed){qcFishStartReturn(qcBobber);return}
  if(qcBobber.bite>0&&qcFishWaterAt(qcBobber.pos.x,qcBobber.water-.5,qcBobber.pos.z)){
   const reward=qcFishingReward();giveToHotbar(reward,1);if(typeof qcDropXp==='function')qcDropXp(P.x,P.y+.2,P.z,1);
   if(reward===QC_RAW_FISH)qcFishSay('Caught a fish!','Рыба поймана!','Рибу спіймано!','¡Pescaste un pez!');
   else{
    showItemName(reward);
    qcFishSay('Caught an enchanted book!','Поймана зачарованная книга!','Спіймано зачаровану книгу!','¡Pescaste un libro encantado!');
   }
   sfx('craft');haptic();
  }else sfx('step');
  qcClearFishing();return;
 }
 const mesh=new THREE.Group(),bob=new THREE.Mesh(qcBobGeo,new THREE.MeshBasicMaterial({color:0xec493c}));
 const floater=new THREE.Mesh(qcBobGeo,new THREE.MeshBasicMaterial({color:0xf0f6f7}));
 floater.scale.set(.9,.43,.9);floater.position.y=-.095;mesh.add(bob,floater);scene.add(mesh);
 const dir=qcEyeDirection(),origin=qcEyeOrigin(),pos=origin.clone().addScaledVector(dir,.55);
 mesh.position.copy(pos);
 const target=aimMob(Math.min(9,ray()?.dist??9));
 const contact=target?new THREE.Ray(origin,dir).intersectBox(qcMobTargetBounds(target,qcRodHookBox),new THREE.Vector3()):null;
 // Aimed casts still travel and collide normally, but their starting arc
 // meets the visible hitbox instead of sailing over short mobs.
 const lift=contact?Math.min(6.3,.16+.65*Math.max(0,contact.distanceTo(origin)-.55)):2.6;
 const v=dir.multiplyScalar(10);v.y+=lift;
 qcBobber={mesh,pos,v,age:0,water:null,t:qcFishingWait(lure),bite:0,rodIndex,off,lure};
 qcBobLine.visible=true;sfx('click');
}
function qcFishWaterAt(x,y,z){
 return qcAquaticFluid(get(Math.floor(x),Math.floor(y),Math.floor(z)))===9;
}
function qcStepFishing(dt){
 const f=qcBobber;
 if(!f)return;
 if(qcHandItem(f.off)!==QC_ROD||f.rodIndex!==qcHandIndex(f.off,QC_ROD)){qcClearFishing();return}
 if(f.hooked){
  if(f.hooked.dead||f.hooked.hp<=0||!mobs.includes(f.hooked))qcFishStartReturn(f);
  else f.pos.set(f.hooked.x,f.hooked.y+f.hookY,f.hooked.z);
 }
 if(f.returning||qcFishingTooFar(f)){
  qcFishStartReturn(f);f.returning.t+=dt;
  const q=Math.min(1,f.returning.t/.46);
  if(q>=1){qcClearFishing();return}
  const tip=qcFishingTip();f.pos.lerpVectors(f.returning.from,tip,1-(1-q)*(1-q));f.pos.y+=Math.sin(q*Math.PI)*.9;
  qcDrawFishingLine(f,tip);return;
 }
 f.age+=dt;
 if(f.hooked||f.landed){qcDrawFishingLine(f,qcFishingTip());return}
 if(!f.water){
  const n=Math.max(1,Math.ceil(dt/.022)),d=dt/n;
  const prev=qcBobPrev;
  for(let i=0;i<n&&!f.water&&!f.hooked&&!f.landed;i++){
   prev.copy(f.pos);f.v.y-=13*d;f.pos.addScaledVector(f.v,d);
   const x=Math.floor(f.pos.x),y=Math.floor(f.pos.y-.04),z=Math.floor(f.pos.z);
   if(!inside(x,y,z)||f.age>3){qcClearFishing();return}
   if(!soft(get(x,y,z))&&!qcFishWaterAt(x,y,z)){
    f.pos.copy(prev);f.landed=true;sfx('step');break;
   }
   const hooked=qcRodHitMob(f.pos);
   if(hooked){f.hooked=hooked;f.hookY=f.pos.y-hooked.y;f.v.set(0,0,0);sfx('step');break}
   if(qcFishWaterAt(x,y,z)){
    let surface=y;while(qcFishWaterAt(x,surface+1,z))surface++;
    f.water=surface+.96;f.pos.y=f.water;
    spawnParticles(f.pos.x-.35,f.pos.y-.07,f.pos.z-.35,'#8ccfff',3);sfx('step');
   }
  }
 }else{
  const hooked=qcRodHitMob(f.pos);if(hooked){f.hooked=hooked;f.hookY=f.pos.y-hooked.y;f.bite=0;f.v.set(0,0,0);return;}
  if(!qcFishWaterAt(f.pos.x,f.water-.5,f.pos.z)){qcClearFishing();return}
  if(f.bite>0){
   f.bite=Math.max(0,f.bite-dt);
   if(!f.bite)f.t=qcFishingWait(f.lure,3);
  }else if((f.t-=dt)<=0){
   f.bite=1.9;spawnParticles(f.pos.x-.35,f.water-.08,f.pos.z-.35,'#c4f4ff',6);sfx('splash');haptic();
   qcFishSay('Bite! Reel in now.','Клюёт! Подсекай.','Клює! Підсікай.','¡Pica! Recoge el sedal.');
  }
  f.pos.y=f.water+Math.sin(f.age*(f.bite>0?19:3))*(f.bite>0?.12:.025)-(f.bite>0?.10:0);
 }
 qcDrawFishingLine(f,qcFishingTip());
}

// Share phase across item surfaces. Texture detail and alpha stay intact.
const qcGearGlintPhase={value:0};
const qcGearGlintMaterials=new WeakSet();
const qcIsGlintItem=(id,wear)=>QC_ENCHANT_BOOKS.has(id)||Object.keys(qcEnchantments(wear)).length>0;
function qcInstallGearGlint(mat,intensity,light,emission=qcGearNoEmission){
 if(qcGearGlintMaterials.has(mat))return;
 qcGearGlintMaterials.add(mat);
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.customProgramCacheKey=()=>key+'|qc-lit-enchanted-gear';
 mat.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);
  shader.uniforms.qcGearPhase=qcGearGlintPhase;
  shader.uniforms.qcGearGlint=intensity;
  shader.uniforms.qcGearLight=light;
  shader.uniforms.qcGearEmission=emission;
  shader.vertexShader='varying vec3 qcGearLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   qcGearLocal=position;
  `);
  shader.fragmentShader='varying vec3 qcGearLocal;\nuniform float qcGearPhase;\nuniform float qcGearGlint;\nuniform float qcGearLight;\nuniform float qcGearEmission;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(qcGearGlint > 0.0){
    float stripe = 0.5+0.5*cos(dot(qcGearLocal,vec3(23.1,32.0,-11.5))-qcGearPhase);
    float streak = pow(stripe,5.0);
    float luma=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
    vec3 silk=vec3(0.59,0.22,0.96)*(0.13+0.58*luma);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*0.82+silk,qcGearGlint*(0.16+0.51*streak));
   }
   float qcShine=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
   float qcGlow=qcGearEmission*(0.40+0.60*smoothstep(0.12,0.66,qcShine));
   diffuseColor.rgb*=max(qcGearLight,qcGlow);
  `);
 };
 mat.needsUpdate=true;
}
const qcGearUnitLight={value:1},qcGearAlwaysGlow={value:1},qcGearNoEmission={value:0};
function qcGearGlowTick(t){
 qcGearGlintPhase.value=reducedMotion.matches?1.3:(t*.0035)%(2*Math.PI);
}

/* 3D spinning item drops & pickup into hotbar */
const drops=[],qcDropModels=new Map(),qcDropNoGlint={value:0},QC_DROP_LIFE=600;
function giveToHotbar(id,cnt=1,wear,dropExtra=true){
 if(qcCBItem(id)&&!qcCBCanEdit()||qcCreativeOnly(id)&&gameMode!=='creative')return 0;
 if(!validItem(id)||!Number.isFinite(cnt)||cnt<=0)return 0;
 const requested=Math.min(100000,Math.floor(cnt));cnt=Math.min(requested,qcInventoryRoom(id));
 if(dropExtra&&gameMode==='survival'&&cnt<requested)spawnDrop(P.x,P.y+.27,P.z,id,0,1.1,0,.8,requested-cnt,wear?.slice(cnt));
 if(!cnt)return 0;
 dirty=true;
 qcGearPut(id,cnt,wear);P.inv[id]=(P.inv[id]||0)+cnt;
 qcSyncHotStacks();
 while(true){
  const index=qcUnusedStack(id);
  const emptyIdx=!($('inv').classList.contains('hide')&&$('qc-chest-panel').classList.contains('hide'))?qcNextInventorySlot():hotbar.slice(0,qcVisibleSlots()).indexOf(0);
  if(index<0||emptyIdx<0)break;
  qcSetHotStack(emptyIdx,id,index);
 }
 renderBar();return cnt;
}
function qcDropVisual(id){
 if(id===QC_TRIDENT||qc16IsArrow(id)){
  if(!qcDropModels.has(id)){const model=id===QC_TRIDENT?qcTridentModel():qcArrowModel(id);qcDropModels.set(id,model)}
  const model=qcDropModels.get(id).clone(true);model.scale.setScalar(.55);
  model.traverse(part=>{if(part.material)part.material=part.material.clone()});return model;
 }
 if(!T[id]||PLANT.has(id)&&(id!==QC_WITHER_ROSE||qcWitherRosePackTile()!==null)||qcAquaticPlant(id)){
  const mat=new THREE.MeshBasicMaterial({map:qcItemDropTexture(id),alphaTest:.35,side:THREE.DoubleSide});
  return new THREE.Mesh(qcDropIconGeo,mat);
 }
 if(!qcDropModels.has(id))qcDropModels.set(id,qcHeldVoxel(id,true));
 const m=qcDropModels.get(id).clone();
 m.rotation.set(0,0,0);
 m.traverse(part=>{if(part.material)part.material=part.material.clone()});
 return m;
}
function spawnDrop(x,y,z,id,vx=0,vy=2.5,vz=0,delay=0,count=1,wear,age=0){
 if(typeof qc15NoLocalDrop==='function'&&qc15NoLocalDrop())return;
 if(qcCreativeOnly(id))return;
 if(!validItem(id)||count<1)return;dirty=true;
 const m=qcDropVisual(id),light={value:qcItemWorldLight(x,y+.3,z)},d=qcCauldronDyes.get(qcArmorDye(id,wear?.[0]));
 const glow=qcIsGlintItem(id,wear?.[0])?qcGearAlwaysGlow:qcDropNoGlint;
 m.traverse(part=>{if(part.material){
  if(d)part.material.color.set(d.hex);
  qcInstallGearGlint(part.material,glow,light);
 }});
 m.position.set(x,y+.3,z);scene.add(m);
 drops.push({m,id,count,wear:qcGearClip(id,wear,count),x,y:y+.3,z,vx,vy,vz,t:Math.random()*6,delay,age,light,lightTick:0,lightTarget:light.value});
}
/* Egg-driven spawners and name tags. The atlas is shared with legacy worlds. */
const qcSpawnerBlocks=new Map();
let qcTagNames=[],qcSpawnerClock=0,qcAnvilDialog=null;
function qcPaintSpawnerTiles(){
 const c=atlas.getContext('2d');
 const p=(tile,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(tile*16+x,y,w,h)};
 c.clearRect(251*16,0,16,16);
 p(251,'#131522',0,0,16,2);p(251,'#131522',0,14,16,2);
 p(251,'#202437',0,0,2,16);p(251,'#202437',14,0,2,16);
 p(251,'#677081',0,0,16,1);p(251,'#40475a',0,14,16,1);
 for(const x of [4,8,12]){p(251,'#343a4d',x,1,2,14);p(251,'#747d8c',x,1,1,14)}
 p(251,'#404a61',0,7,16,2);p(251,'#6a7589',0,7,16,1);
 p(252,'#282f3a',0,0,16,1);p(252,'#747c8d',2,2,12,2);p(252,'#282f3a',0,15,16,1);
 p(253,'#232733',0,3,16,9);p(253,'#667182',0,1,16,3);
 p(253,'#4d5665',5,4,6,8);p(253,'#667182',2,12,12,3);
}
function qcPaintNameTag(c){
 c.fillStyle='#423035';c.beginPath();c.moveTo(1,20);c.lineTo(19,2);c.lineTo(30,2);c.lineTo(30,13);c.lineTo(12,31);c.closePath();c.fill();
 c.fillStyle='#d5b381';c.beginPath();c.moveTo(4,20);c.lineTo(20,4);c.lineTo(28,4);c.lineTo(28,12);c.lineTo(12,28);c.closePath();c.fill();
 c.fillStyle='#593e36';c.fillRect(23,7,3,3);c.fillRect(10,20,9,2);
}
function qcGeneratedSpawner(kind,x,y,z){
 if(inside(x,y,z)&&EGG_ID.has(kind))qcSpawnerBlocks.set(idx(x,y,z),{egg:EGG_ID.get(kind),x,y,z,left:3});
}
const qcCleanTag=v=>typeof v==='string'?[...v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim()].slice(0,28).join(''):'';
function qcTrimTagNames(){qcTagNames.length=Math.min(qcTagNames.length,Math.max(0,P.inv[481]||0))}
function qcSetMobName(m,name){
 name=qcCleanTag(name);if(!name)return;
 if(m.qcNameSprite){m.mesh.remove(m.qcNameSprite);m.qcNameSprite.material.map.dispose();m.qcNameSprite.material.dispose()}
 m.qcName=name;
 const c=document.createElement('canvas');c.width=512;c.height=64;
 const g=c.getContext('2d');g.font='bold 30px sans-serif';
 const w=Math.min(508,g.measureText(name).width+22);
 g.fillStyle='rgba(15,18,29,.8)';g.fillRect((512-w)/2,7,w,50);
 g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(name,256,33,488);
 const tex=new THREE.CanvasTexture(c);tex.minFilter=THREE.LinearFilter;
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:true,depthWrite:false}));
 sprite.userData.qcNameLabel=true;sprite.userData.qcTaggedName=name;sprite.scale.set(3.2,.4,1);
 const h=QC_TYPES[m.qcType]?.h??(m.hostile?1.8:m.fish?.4:m.kind==='chicken'?.8:1.25);
 sprite.position.set(0,h+.32,0);m.mesh.add(sprite);m.qcNameSprite=sprite;
}
function qcSpawnerSave(){
 qcTrimTagNames();
 return {qcTags:[...qcTagNames],
  qcSpawners:[...qcSpawnerBlocks.values()].map(({x,y,z,egg})=>[x,y,z,egg]),
  qcNamedMobs:mobs.filter(m=>m.qcName&&m.qcType!=='iron_golem'&&!qcFarmResident(m.kind)&&!m.dead&&m.hp>0).slice(0,96).map(m=>({p:[m.x,m.y,m.z],kind:m.qcType||m.kind,egg:pickedEgg(m),name:m.qcName,hp:m.hp,yaw:m.yaw,coat:m.coat,qcBaby:m.qcBaby,qcBabyUntil:m.qcBabyUntil,wool:m.kind==='sheep'?m.drop:undefined,sheared:m.sheared,shearTime:m.shearTime,qcHasTrident:m.qcHasTrident,qcUndeadLoadout:m.qcUndeadLoadout||undefined,qcIceCarrier:m.qcIceCarrier===true}))
 };
}
function qcSpawnerClear(){
 qcSpawnerBlocks.clear();qcSpawnerClock=0;qcTagNames=[];
 if(qcTableDialog){qcTableDialog.remove();qcTableDialog=null}
 if(qcAnvilDialog){qcAnvilDialog.remove();qcAnvilDialog=null}
}
function qcSpawnerRestore(s){
 qcTagNames=Array.isArray(s?.qcTags)?s.qcTags.slice(0,256).map(qcCleanTag).filter(Boolean):[];
 qcTrimTagNames();
 for(const [i,b] of qcSpawnerBlocks)if(get(b.x,b.y,b.z)!==452)qcSpawnerBlocks.delete(i);
 if(Array.isArray(s?.qcSpawners))for(const row of s.qcSpawners.slice(0,4096)){
  if(!Array.isArray(row))continue;const [x,y,z,egg]=row;
  if([x,y,z].every(Number.isInteger)&&inside(x,y,z)&&get(x,y,z)===452&&EGGS.has(egg))qcSpawnerBlocks.set(idx(x,y,z),{x,y,z,egg,left:3});
 }
 if(!Array.isArray(s?.qcNamedMobs))return;
 for(const v of s.qcNamedMobs.slice(0,96)){
  if(!v||typeof v.kind!=='string'||!Array.isArray(v.p)||v.p.length!==3||!v.p.every(Number.isFinite))continue;
  const [x,y,z]=v.p,name=qcCleanTag(v.name);
  if(!name||!inside(Math.floor(x),Math.min(H-1,Math.floor(y)),Math.floor(z))||y>H+30)continue;
  let m=mobs.find(m=>!m.qcName&&!m.dead&&(m.qcType||m.kind)===v.kind&&Math.hypot(m.x-x,m.y-y,m.z-z)<.18);
  if(!m&&Object.hasOwn(QC_TYPES,v.kind))m=qcAddMob(v.kind,[x,y,z],v);
  if(!m){
   const egg=EGGS.has(v.egg)?v.egg:EGG_ID.get(v.kind);
   if(egg&&spawnEggMob(egg,x,y,z,v))m=mobs.at(-1);
  }
  if(m){if(v.egg===QC_CHARGED_CREEPER_EGG)qcCreeperCharge(m);qcRestoreBreedState(m,v);qcSetMobName(m,name);}
 }
}
function qcSpawnerPlayers(){
 const players=[];
 if(P.hp>0&&gameMode!=='spectator')players.push([P.x,P.y,P.z,playerHeight()]);
 const room=qc15Room;
 if(room?.host)for(const peer of qc15Roster){
  const member=peer.ready&&peer.id!==room.id?room.accounts.get(peer.id):null;
  if(member?.hp>0&&qc15AccountMode(member,room)!=='spectator')players.push([...member.p.slice(0,3),member.bed ? .42 : STAND_HEIGHT]);
 }
 return players;
}
function qcSpawnerPlayerNear(players,x,y,z){return players.some(([px,py,pz])=>Math.hypot(px-x,py-y,pz-z)<=16)}
function qcSpawnerPosition(b,players=qcSpawnerPlayers()){
 const key=EGGS.get(b.egg)?.[0],fish=qcIsAquaticEgg(key),def=QC_TYPES[key];
 const h=Math.min(5,Math.ceil(def?.h||2)),flying=['blaze','ghast','dragon','wither','bat'].includes(key);
 for(let i=0;i<36;i++){
  const x=b.x+Math.floor(Math.random()*9)-4,z=b.z+Math.floor(Math.random()*9)-4,y=b.y+Math.floor(Math.random()*7)-3;
  if(!inside(x,y-1,z)||!inside(x,y+h,z))continue;
  const feet=y+(fish?.25:0),clearance=(def?.r??.3)+.28;
  // Unlike natural spawning, spawners only avoid intersecting player hitboxes.
  if(players.some(([px,py,pz,height])=>Math.abs(px-x-.5)<clearance&&Math.abs(pz-z-.5)<clearance&&feet<py+height&&feet+h>py)||
     mobs.some(m=>!m.dead&&Math.hypot(m.x-x-.5,m.y-y,m.z-z-.5)<.9))continue;
  if(fish){if(isWater(get(x,y,z)))return[x+.5,y+.25,z+.5];continue}
  if(!flying&&!qcSolid(get(x,y-1,z)))continue;
  let ok=true;
  for(let j=0;j<h;j++){const id=get(x,y+j,z);if(qcSolid(id)||isWater(id)||isLava(id)){ok=false;break}}
  if(ok)return[x+.5,y,z+.5];
 }
 return null;
}
function qcSpawnerHasTorch(b){
 for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++)for(let dz=-4;dz<=4;dz++){
  if(dx*dx+dy*dy+dz*dz>16)continue;
  const x=b.x+dx,y=b.y+dy,z=b.z+dz;
  if(inside(x,y,z)&&torchSet.has(idx(x,y,z))&&qcIsTorch(get(x,y,z)))return true;
 }
 return false;
}
function qcStepSpawners(dt){
 qcSpawnerClock+=dt;if(qcSpawnerClock<.5)return;
 const elapsed=qcSpawnerClock;qcSpawnerClock=0;
 if(qc15Guest()||!qcSpawnerBlocks.size)return;
 const players=qcSpawnerPlayers();if(!players.length)return;
 let emberBudget=12;
 for(const [i,b] of qcSpawnerBlocks){
  if(!qcSpawnerPlayerNear(players,b.x,b.y,b.z))continue;
  if(get(b.x,b.y,b.z)!==452){qcSpawnerBlocks.delete(i);continue}
  if(qcSpawnerHasTorch(b))continue;
  b.ember=(b.ember??(i%5)*.12)-elapsed;
  if(emberBudget>0&&b.ember<=0&&particles.length<115){
   b.ember=.76+Math.random()*.28;emberBudget-=2;
   spawnParticles(b.x,b.y+.12,b.z,'#ff9848',2);
  }
  if(qc15Peaceful()||(b.left-=elapsed*qc15Difficulty().spawn)>0)continue;
  b.left=4;
  const kind=EGGS.get(b.egg)?.[0].split(':').at(-1);if(!kind)continue;
  if(mobs.length>=110||mobs.filter(m=>!m.dead&&(m.qcSpawnerOrigin===i||m.kind===kind&&Math.hypot(m.x-b.x,m.y-b.y,m.z-b.z)<10)).length>=4)continue;
  const p=qcSpawnerPosition(b,players);
  if(p&&spawnEggMob(b.egg,...p,null,true,null,true)){
   const m=mobs.at(-1);m.placedEgg=0;m.qcSpawnerOrigin=i;
   b.left=8+Math.random()*6;
   spawnParticles(b.x,b.y+.45,b.z,'#f48c55',5);
  }
 }
}
function qcOpenAnvil(){
 if(typeof qc15Remote==='function'&&qc15Remote())return false;
 if(qcAnvilDialog)return;
 const L={en:['Anvil','Name your tag','Rename','Cancel','You need a blank name tag.'],
 ru:['Наковальня','Имя на бирке','Переименовать','Отменить','Нужна чистая бирка.'],
 uk:['Ковадло','Ім’я на бирці','Перейменувати','Скасувати','Потрібна чиста бирка.'],
 es:['Yunque','Nombre de la etiqueta','Renombrar','Cancelar','Necesitas una etiqueta sin nombre.']}[cfg.lang];
 resetControls();playing=false;qc14ReleaseMouse();
 const cover=document.createElement('div');cover.setAttribute('role','dialog');cover.setAttribute('aria-modal','true');cover.setAttribute('aria-label',L[0]);
 cover.style.cssText='position:fixed;inset:0;z-index:9999;background:#071324c7;display:grid;place-items:center;padding:20px;touch-action:auto';
 const form=document.createElement('form');
 form.style.cssText='display:grid;gap:10px;max-height:calc(100dvh - 40px);overflow:auto;background:#213049;border:1px solid #758ba8;border-radius:12px;padding:24px;width:min(330px,100%);color:#fff;box-sizing:border-box';
 const title=document.createElement('strong');title.textContent=L[0];
 const input=document.createElement('input');input.placeholder=L[1];input.setAttribute('aria-label',L[1]);input.maxLength=56;input.style.cssText='font:inherit;font-size:16px;padding:9px;min-width:0;user-select:text;touch-action:auto';input.required=true;
 const msg=document.createElement('div');msg.setAttribute('aria-live','polite');
 const done=document.createElement('button');done.type='submit';done.textContent=L[2];
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent=L[3];
 const close=()=>{cover.remove();qcAnvilDialog=null;resetControls();playing=true;lock()};
 cancel.onclick=close;
 form.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}});
 form.onsubmit=e=>{
  e.preventDefault();qcTrimTagNames();
  if(qcTagNames.length>=256||(P.inv[481]||0)<=qcTagNames.length){msg.textContent=L[4];return}
  const n=qcCleanTag(input.value);if(!n)return;
  qcTagNames.push(n);dirty=true;save();close()
 };
 form.append(title);qcAddAnvilRepair(form);form.append(input,msg,done);qcAddAnvilEnchanting(form,msg);form.append(cancel);cover.append(form);document.body.append(cover);qcAnvilDialog=cover;title.tabIndex=-1;title.focus({preventScroll:true});
}
function qcSpawnerInteract(id){
 const r=ray();
 if(id===481){
  qcTrimTagNames();
  const m=aimMob(Math.min(5,r?.dist??5));
  if(m){
   if(!qcTagNames.length){
    qcSay('Name this tag at an anvil first.','Сначала дай бирке имя на наковальне.','Спочатку дай бирці ім’я на ковадлі.','Primero ponle nombre a la etiqueta en un yunque.');return true;
   }
   qcSetMobName(m,qcTagNames.shift());
   qcTakeInvStack(481,qcHeldStack(481),1);
   dirty=true;renderBar();save();sfx('plc');return true
  }
 }
 if(!r)return false;
 const [x,y,z]=r.c,idAt=get(x,y,z);
 if(idAt===QC_ENCHANT_TABLE&&!sneakDown()){qcOpenEnchantingTable(x,y,z);return true}
 if(idAt===453){qcOpenAnvil();return true}
 if(idAt!==452||!EGGS.has(id))return false;
 qcSpawnerBlocks.set(idx(x,y,z),{x,y,z,egg:id,left:2});
 if(gameMode==='survival')qcTakeInvStack(id,qcHeldStack(id),1);
 dirty=true;renderBar();sfx('plc');save();return true;
}

function dropHeldItem(all=false){
 if(typeof qc15Action==='function'&&qc15Action('drop',{all}))return;
 if(!qcLiveInput()||gameMode==='spectator')return;
 const id=hotbar[activeSlot];
 if(!id||id===0)return;
 const have=P.inv[id]||0;if(have<=0)return;
 const index=qcHeldStack(id),count=all?qcStackList(id)[index]:1;if(!count)return;const wear=qcTakeInvStack(id,index,count);
 const dir=qcEyeDirection();
 const sx=P.x+dir.x*.7,sy=P.y+1.25+dir.y*.4,sz=P.z+dir.z*.7;
 spawnDrop(sx,sy,sz,id,dir.x*5.2,2.8+dir.y*2.2,dir.z*5.2,.65,count,wear);
 sfx('plc');haptic();renderBar();save();
}
function qcNetheriteDrop(id){return QC_NETHERITE_ARMOR.includes(id)||qcToolStats(id)?.tier===5||id===QC_NETHERITE_SCRAP||id===QC_NETHERITE_INGOT||id===QC14_NETHERITE_BLOCK||id===QC_DEBRIS}
function qcLavaAtDrop(x,y,z){
 const bx=Math.floor(x),by=Math.floor(y),bz=Math.floor(z);
 return isLava(get(bx,by,bz))&&y-by<lavaHeight(bx,by,bz)/16;
}
function qcBarterSinger(singer){
 singer.qcNextBarter=singer.phase+1;qcSingerSong(singer,true);
 const blocks=[209,250,220,221,211,212],prize=Math.random()<.04?QC_MENDING_BOOK:blocks[Math.floor(Math.random()*blocks.length)];
 spawnDrop(singer.x,singer.y+.5,singer.z,prize,(P.x-singer.x)*1.15,2.2,(P.z-singer.z)*1.15,.2,prize===QC_MENDING_BOOK?1:2+Math.floor(Math.random()*3));
}
function qcBarterDrop(d){
 if(d.id!==QC_PEARLESCENT||d.age<.22||qcMobDim()!=='sift')return false;
 const singer=mobs.find(m=>m.qcType==='singer'&&!m.dead&&(m.qcNextBarter||0)<=m.phase&&Math.hypot(m.x-d.x,m.y+.55-d.y,m.z-d.z)<1.65);
 if(!singer)return false;
 qcBarterSinger(singer);d.count=(d.count||1)-1;dirty=true;return true;
}
function qcCollectDrop(i){
 if(typeof qc15Guest==='function'&&qc15Guest())return false;
 const d=drops[i];
 if((!playing&&!(typeof qc15Remote==='function'&&qc15Remote()))||gameMode==='spectator'||P.hp<=0||d.delay>0||
    Math.hypot(P.x-d.x,P.y+.6-d.y,P.z-d.z)>=QC_DROP_PICKUP_RADIUS)return false;
 const amount=d.count||1,got=giveToHotbar(d.id,amount,d.wear,false);
 if(got){showItemName(d.id);sfx('click')}
 if(got===amount||gameMode==='creative'){drops.splice(i,1);disposeMesh(d.m,true);dirty=true;return true}
 if(got){d.count=amount-got;d.wear=d.wear?.slice(got);dirty=true}
 d.delay=.4;return false;
}
// Test the item's bounds along each axis of its actual movement, including
// contact before the solid-voxel collision code stops the drop at the cactus.
function qcCactusAtDrop(x,y,z,tx=x,ty=y,tz=z){
 const radius=.14;
 for(let ix=Math.floor(Math.min(x,tx)-radius);ix<=Math.floor(Math.max(x,tx)+radius);ix++)
 for(let iy=Math.floor(Math.min(y,ty)-radius);iy<=Math.floor(Math.max(y,ty)+radius);iy++)
 for(let iz=Math.floor(Math.min(z,tz)-radius);iz<=Math.floor(Math.max(z,tz)+radius);iz++)
  if(get(ix,iy,iz)===61)return true;
 return false;
}
function qcBreakCactusDrop(d,i){
 if(Math.hypot(P.x-d.x,P.y-d.y,P.z-d.z)<14){
  spawnParticles(d.x-.25,d.y,d.z-.25,'#68a747',3);sfx('brk');
 }
 disposeMesh(d.m,true);drops.splice(i,1);dirty=true;
}
function qcDropSurface(d){
 const x=Math.floor(d.x),z=Math.floor(d.z),low=Math.floor(d.y-.12);
 if(!qcFlowableWater(qcAquaticFluid(get(x,low,z)))||d.y-.12>low+waterHeight(x,low,z)/16)return null;
 let top=low;
 while(top+1<H&&qcFlowableWater(qcAquaticFluid(get(x,top+1,z))))top++;
 return Math.min(soft(get(x,top+1,z))?Infinity:top+.86,top+waterHeight(x,top,z)/16+.045);
}
function updateDrops(dt){
 for(let i=drops.length-1;i>=0;i--){
  const d=drops[i],fromX=d.x,fromY=d.y,fromZ=d.z;d.t+=dt;d.age+=dt;
  if(d.age>=QC_DROP_LIFE||d.y<MIN_Y){disposeMesh(d.m,true);drops.splice(i,1);dirty=true;continue}
  if(d.delay>0)d.delay=Math.max(0,d.delay-dt);
  if(!qcFluidContacts.has(d))qcFluidContact(d,0,-.12);
  const source=qcBubbleBodyFlow(d.x,d.y,d.z,.17),surface=source?null:qcDropSurface(d),floating=!!source||surface!==null;
  if(source){
   const drag=Math.exp(-6*dt);
   d.vx*=drag;d.vz*=drag;
   d.vy=mix(d.vy,qcBubbleSpeed(source,d.y,.052+Math.sin(d.t*4)*.026),1-Math.exp(-18*dt));
  }else if(floating){
   const lift=Math.max(-2,Math.min(3.8,(surface-d.y)*7));
   d.vy+=(lift-d.vy)*(1-Math.exp(-15*dt));
   d.vx*=Math.exp(-4*dt);d.vz*=Math.exp(-4*dt);
  }else d.vy=Math.max(-14,d.vy-18*dt);
  const nx=d.x+d.vx*dt,nz=d.z+d.vz*dt;
  if(qcCactusAtDrop(d.x,d.y,d.z,nx,d.y,d.z)){qcBreakCactusDrop(d,i);continue}
  if(inside(nx|0,Math.floor(d.y),d.z|0)&&soft(get(nx|0,Math.floor(d.y),d.z|0)))d.x=nx;else d.vx=0;
  if(qcCactusAtDrop(d.x,d.y,d.z,d.x,d.y,nz)){qcBreakCactusDrop(d,i);continue}
  if(inside(d.x|0,Math.floor(d.y),nz|0)&&soft(get(d.x|0,Math.floor(d.y),nz|0)))d.z=nz;else d.vz=0;
  const ny=d.y+d.vy*dt,gnd=get(d.x|0,Math.floor(ny-.14),d.z|0);
  if(qcCactusAtDrop(d.x,d.y,d.z,d.x,ny,d.z)){qcBreakCactusDrop(d,i);continue}
  if(d.vy>0&&!soft(get(Math.floor(d.x),Math.floor(ny+.14),Math.floor(d.z))))d.vy=0;
  else if(d.vy<=0&&!soft(gnd)){d.y=Math.floor(ny-.14)+1.14;d.vy=0;d.vx*=Math.pow(.05,dt);d.vz*=Math.pow(.05,dt)}
  else d.y=ny;
  qcFluidContact(d,Math.max(0,-d.vy),-.12);
  if(qcLavaAtDrop(d.x,d.y-.11,d.z)){
   if(!qcNetheriteDrop(d.id)){
    if(Math.hypot(P.x-d.x,P.y-d.y,P.z-d.z)<14){spawnParticles(d.x-.25,d.y,d.z-.25,'#5e525b',3);sfx('hiss')}
    disposeMesh(d.m,true);drops.splice(i,1);dirty=true;continue;
   }
   const x=Math.floor(d.x),y=Math.floor(d.y-.11),z=Math.floor(d.z);
   d.y=Math.max(d.y,y+lavaHeight(x,y,z)/16+.01);d.vy=Math.max(0,d.vy);d.vx*=Math.pow(.12,dt);d.vz*=Math.pow(.12,dt);
  }
  if((d.lightTick-=dt)<=0){d.lightTick=.13+.04*Math.sin(d.t);d.lightTarget=qcItemWorldLight(d.x,d.y,d.z)}
  d.light.value+=(d.lightTarget-d.light.value)*(1-Math.exp(-15*dt));
  d.m.rotation.y+=3.4*dt;d.m.rotation.x+=1.1*dt;
  d.m.position.set(d.x,d.y+Math.sin(d.t*3.5)*(floating?.035:.10),d.z);
  if(typeof qcTransportTakeDrop==="function"&&qcTransportTakeDrop(d,i,fromX,fromY,fromZ))continue;
  if(qcBarterDrop(d)){if(!d.count){disposeMesh(d.m,true);drops.splice(i,1)}continue}
  qcCollectDrop(i);
 }
}

const fallDamage=(peak,y)=>Math.max(0,Math.ceil((peak??y)-y-3-1e-6));
const isWater=id=>id===9||id===210||qcAquaticPlant(id)||qcCoralWet(id)||qcPickleWet(id);
let nightSpawnT=0,caveHostileT=0;
function inDirectSun(m){
 if(qcWorldIsNight(worldTime)||isRaining||(m.kind!=='zombie'&&m.kind!=='skeleton'))return false;
 const x=Math.floor(m.x),z=Math.floor(m.z);
 if(isWater(get(x,Math.floor(m.y+.2),z)))return false;
 for(let y=Math.floor(m.y+1.1);y<H;y++){const id=get(x,y,z);if(id&&id!==7&&!PLANT.has(id)&&!isSnowLayer(id))return false}
 return true;
}
function sunburnMob(m,dt){
 if(m.qcFireRes>0||!inDirectSun(m)){m.sunExposure=0;m.fireFx=0;return}
 m.sunExposure=(m.sunExposure||0)+dt;m.fireFx=(m.fireFx||0)+dt;
 if(m.fireFx>=.27){m.fireFx=0;if(Math.hypot(m.x-P.x,m.z-P.z)<24)spawnParticles(m.x-.25,m.y+.45,m.z-.25,'#ff9c26',2)}
 if(m.sunExposure>=.8){m.sunExposure-=.8;m.hp-=qcMitigateDamage(m,2);qcMarkMobHurt(m,.35);if(m.hp<=0)m.dead=.45}
}
// Entities use terrain light sources, but receive a darker ambient floor in
// caves and at night so MeshBasicMaterial does not make them appear emissive.
function qcEntityLight(x,y,z){
 const ambient=qcDimName==='overworld'?mix(.24,1,Math.min(1,Math.max(0,(mats[0].color.r-.4)/.6)))*(1-.10*wetView-.12*thunderView):mats[0].color.r;
 return Math.max(.065,getLight(Math.floor(x),Math.floor(y),Math.floor(z),ambient,.34));
}
function qcMarkMobHurt(m,seconds=.35){
 qcMobHurtSound(m);
 m.hurt=Math.max(m.hurt||0,seconds);
 m.qcHitFlash=.38;
}
// Apply the flash after multiplying the texture/vertex color. A red material
// multiplier alone cannot make green texels red, and has little effect on black ones.
function qcTintMobMaterial(mat){
 const clone=mat.clone(),strength={value:0},light={value:1},white={value:0};
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 clone.userData.qcDamageTint={strength,light,white};
 clone.customProgramCacheKey=()=>key+'|qc-mob-hit-2';
 clone.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);
  const at=shader.fragmentShader.includes('#include <color_fragment>')?'#include <color_fragment>':'#include <map_fragment>';
  if(!shader.fragmentShader.includes(at)){clone.userData.qcDamageTint.fallback=true;return}
  shader.uniforms.qcMobFlash=strength;
  shader.uniforms.qcMobLight=light;shader.uniforms.qcMobFuseWhite=white;
  shader.fragmentShader='uniform float qcMobFlash;\nuniform float qcMobLight;\nuniform float qcMobFuseWhite;\n'+shader.fragmentShader.replace(at,at+`
   float qcHitValue=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
   vec3 qcHitRed=vec3(0.86,0.132,0.15)*max(qcHitValue,0.115*qcMobLight);
   diffuseColor.rgb=mix(diffuseColor.rgb,qcHitRed,qcMobFlash);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0),qcMobFuseWhite);
  `);
 };
 return clone;
}
function qcRestoreMobTint(m){
 if(!m.qcHurtParts)return;
 for(const [node,original,applied,clones] of m.qcHurtParts.values()){
  if(node.material===applied)node.material=original;
  for(const mat of clones)mat?.dispose();
 }
 m.qcHurtParts=null;
}
function qcRenderMobTint(m){
 if(m.qcAura&&!reducedMotion.matches)m.qcAura.rotation.y=performance.now()*.00054;
 const ambient=qcEntityLight(m.x,m.y+.21,m.z);
 // Blazes emit light themselves, but still darken compared with full daylight.
 const light=m.qcType==='glow_squid'?Math.max(ambient,.78):m.qcType==='blaze'?Math.max(ambient,.46+.028*Math.sin((m.phase||0)*3.2)):ambient;
 const flash=Math.max(0,m.qcHitFlash??m.hurt??0),white=qcCreeperFlash(m);
 if(!flash&&!white&&light===1){qcRestoreMobTint(m);return}
 if(!m.qcHurtParts)m.qcHurtParts=new Map();
 const amount=.42*Math.min(1,flash/.18);
 m.mesh.traverse(node=>{
  if(!(node.isMesh||node.isSprite||node.isLine||node.isPoints)||node.userData.qcNameLabel||node.userData.qcElectricAura||!node.material)return;
  let record=m.qcHurtParts.get(node);
  if(record&&node.material!==record[2]){for(const mat of record[3])mat?.dispose();m.qcHurtParts.delete(node);record=null}
  if(!record){
   const original=node.material,list=Array.isArray(original)?original:[original];
   const clones=list.map(mat=>mat?.color?.isColor?qcTintMobMaterial(mat):null);
   if(!clones.some(Boolean))return;
   const applied=Array.isArray(original)?clones.map((clone,i)=>clone||list[i]):clones[0];
   node.material=applied;record=[node,original,applied,clones];m.qcHurtParts.set(node,record);
  }
  const source=Array.isArray(record[1])?record[1]:[record[1]];
  for(const [i,clone] of record[3].entries())if(clone){
   const base=Array.isArray(record[1])?source[i].color:node.userData.base||source[i].color;
   const partLight=Math.max(light,node.userData.qcGlowFloor||0);
   clone.color.copy(base).multiplyScalar(partLight);
   const tint=clone.userData.qcDamageTint;
   tint.strength.value=amount;tint.light.value=partLight;tint.white.value=white;
   if(tint.fallback&&amount){
    const strength=Math.max(clone.color.r,clone.color.g,clone.color.b,.115*partLight);
    clone.color.multiplyScalar(1-amount);
    clone.color.r+=.86*strength*amount;
    clone.color.g+=.132*strength*amount;
    clone.color.b+=.15*strength*amount;
   }
   if(tint.fallback&&white)clone.color.lerp(qcFusePureWhite,white);
  }
 });
}
const qcFusePureWhite=new THREE.Color(0xffffff);
const QC_CREEPER_FUSE_SECONDS=2.05,QC_CREEPER_ARM_RANGE=1.7,QC_CREEPER_CANCEL_RANGE=3.25;
function qcStepCreeperFuse(m,dt,distance){
 if(gameMode!=='survival'||P.hp<=0||m.hp<=0||m.dead
     ||distance>(m.qcFuse>0?QC_CREEPER_CANCEL_RANGE:QC_CREEPER_ARM_RANGE)){
  m.qcFuse=0;return false;
 }
 const body=new THREE.Vector3(m.x,m.y+.78,m.z),target=new THREE.Vector3(P.x,P.y+playerHeight()*.52,P.z);
 if(!qcSplashClear(body,target)){m.qcFuse=0;return false}
 if(!(m.qcFuse>0)){
  m.qcFuse=QC_CREEPER_FUSE_SECONDS;
  qcCaption('creeper-fuse',m);
  qcFoleyVoice([['n',2680,1340,.79],['n',1640,2870,.43,.17,.48]],.19*cfg.vol);
 }
 m.walk=false;
 m.qcFuse=Math.max(0,m.qcFuse-dt);
 return m.qcFuse<=0;
}
function qcCreeperFlash(m){
 if(m.dead||m.hp<=0||!(m.qcFuse>0))return 0;
 if(reducedMotion.matches)return .39;
 const elapsed=QC_CREEPER_FUSE_SECONDS-m.qcFuse;
 const wave=Math.cos(2*Math.PI*(2.25*elapsed+1.05*elapsed*elapsed));
 return wave>.1?.36+.56*Math.pow(wave,.85):0;
}

function qcMobIsAquatic(m){
 const k=m.qcType||m.kind;
 return m.fish||m.qcAquatic===true||m.drowned===true||m.biomeVariant==='Drowned'||['fish','turtle','axolotl','squid','glow_squid','drowned','drowned_skeleton'].includes(k);
}
function qcMobWaterEdge(x,y,z,depth=3){
 const a=Math.floor(x),b=Math.floor(y+.12),c=Math.floor(z);
 for(let q=b;q>=b-depth;q--){const id=get(a,q,c);if(isWater(qcAquaticFluid(id)))return true;if(!soft(id))return false}
 return false;
}
function qcMobShoreHeading(m,yaw,probe=.78){
 if(qcMobIsAquatic(m))return yaw;
 const depth=QC_TYPES[m.qcType]?.fly?0:3,wet=(x,z)=>qcMobWaterEdge(x,m.y,z,depth);
 if(wet(m.x,m.z)||!wet(m.x+Math.sin(yaw)*probe,m.z+Math.cos(yaw)*probe))return yaw;
 const side=m.qcWaterSide||1;
 for(const a of [side*.85,-side*.85,side*1.42,-side*1.42,side*2.12,-side*2.12,Math.PI]){
  const angle=yaw+a,x=m.x+Math.sin(angle)*probe,z=m.z+Math.cos(angle)*probe;
  if(inside(Math.floor(x),Math.floor(m.y),Math.floor(z))&&!wet(x,z)&&!qcSolid(get(Math.floor(x),Math.floor(m.y+.75),Math.floor(z)))){m.qcWaterSide=Math.sign(a);return angle}
 }
 return yaw;
}
function qcStepMobColumn(m,dt,beforeY){
 if(m.dead>0||qcMobIsAquatic(m)){m.qcColumnSpeed=0;return false}
 const x=Math.floor(m.x),z=Math.floor(m.z),probe=y=>qcBubbleDirection(x,Math.floor(y+.20),z)||qcBubbleDirection(x,Math.floor(y+.68),z);
 const dir=probe(beforeY)||probe(m.y);
 if(!dir){m.qcColumnSpeed=0;return false}
 const v=m.qcColumnSpeed=mix(m.qcColumnSpeed||0,dir<0?-4.8:4.6,1-Math.exp(-18*dt));
 const extent=(QC_TYPES[m.qcType]?.h??(m.hostile?1.77:1.05))*qcMobAgeScale(m);
 const target=beforeY+v*dt,feet=Math.floor(target+.025),head=Math.floor(target+extent-.035);
 let hit=false;
 if(target<MIN_Y||target>=H+6)hit=true;
 for(let y=feet;!hit&&y<=head;y++)if(qcSolid(get(x,y,z)))hit=true;
 const blocked=hit&&(v<0?feet+1:head-extent-.015);
 const y=hit?(Number.isFinite(blocked)&&Math.abs(blocked-beforeY)<.35?blocked:beforeY):target;
 m.mesh.position.y+=y-m.y;m.y=y;m.vy=hit?0:v;m.fallPeak=null;
 if('air' in m)m.air=6;
 return true;
}
function qc15CullHostiles(){
 for(let i=mobs.length-1;i>=0;i--){
  const m=mobs[i];if(!m.hostile||m.qcType==='bee')continue;
  qcRestoreMobTint(m);disposeMesh(m.mesh);mobs.splice(i,1);dirty=true;
 }
}
function updateMobs(dt){
 qcVillageDoorTick(dt);
 if(qc15Peaceful())qc15CullHostiles();
 qcStepMobs(dt);qcStepSpawners(dt);
 qcStepNaturalHostiles(dt);qcGolemNaturalTick(dt);
 for(let i=mobs.length-1;i>=0;i--){
  const m=mobs[i];if(m.cd>0)m.cd-=dt;if(m.hurt>0)m.hurt-=dt;if(m.qcHitFlash>0)m.qcHitFlash=Math.max(0,m.qcHitFlash-dt);
  if(!m.dead){qcStepBreedState(m,dt);qcStepChickenEgg(m,dt);if(m.kind==='zombie')qcZombieTrampleTurtleEggs(m,dt);}
  if(m.dead>0){
   m.dead-=dt;
   m.mesh.rotation.z=Math.min(Math.PI/2,((.45-m.dead)/.45)*(Math.PI/2));
   if(m.dead<=0){
    spawnParticles(m.x-.5,m.y+.3,m.z-.5,'#ddd',6);
    for(const [id,count,wear] of [...qcMobLoot(m),...(typeof qcDecorExtraLoot==='function'?qcDecorExtraLoot(m):[]),...(m.qcWitherKilled?[[QC_WITHER_ROSE,1]]:[])])spawnDrop(m.x,m.y,m.z,id,(Math.random()-.5)*1.3,2,0,.16,count,wear);
    qcMobDeath(m);qcRestoreMobTint(m);disposeMesh(m.mesh);mobs.splice(i,1);
   }
   continue;
  }
  const cartRide=qcTransportMobSeat(m);
  if(!cartRide&&!m.qcMountRider&&qcStepPortalMob(m,dt))continue;
  if(!cartRide)qcRodDragStep(m,dt);
  qcRemoveAgeScale(m);
  if(!qcFluidContacts.has(m))qcFluidContact(m);
  const entrySpeed=Math.max(0,-m.vy),beforeY=m.y,beforeX=m.x,beforeZ=m.z;
  try{
  qcPowderMobContact(m,dt);qcStepUndeadConversion(m,dt);qcStepMobElixirs(m,dt);if(m.dead>0)continue;
  qcBurningMob(m,dt);if(m.dead>0)continue;
  if(cartRide||qcLeadControlsAir(m)||qcBoatStepMob(m)||qcMountStepMob(m,dt))continue;
  if(m.qcType){qcUpdateMob(m,dt*(m.qcFrozen>0?.75:1));continue}
  if(qcMobDim()==='overworld')sunburnMob(m,dt);if(m.dead>0)continue;qcApplyKnock(m,dt);
  if(qcIsDrowned(m)&&qcDrownedSwim(m,dt))continue;
  if(m.fish){
   if(!isWater(get(m.x|0,Math.floor(m.y),m.z|0))){
    const ny=m.y+Math.max(-12,m.vy-20*dt)*dt,ground=Math.floor(ny-.12);
    if(!soft(get(m.x|0,ground,m.z|0))){m.y=ground+1.12;m.vy=0}
    else{m.y=ny;m.vy=Math.max(-12,m.vy-20*dt)}
    m.stranded=(m.stranded||0)+dt;if(m.stranded>=6){m.hp=0;m.dead=.45}
    m.mesh.position.set(m.x,m.y,m.z);qcFishSwimLook(m,dt);continue;
   }
   m.vy=0;m.stranded=0;
   m.timer-=dt;if(m.timer<=0){m.timer=1.5+Math.random()*2;m.yaw+=(Math.random()-.5)*2.5}
   const pace=1.6*dt*qcMobElixirSpeed(m),nx=m.x+Math.sin(m.yaw)*pace,nz=m.z+Math.cos(m.yaw)*pace;
   if(isWater(get(nx|0,Math.floor(m.y),nz|0))){m.x=nx;m.z=nz}else m.yaw+=Math.PI*.8;
   m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;qcFishSwimLook(m,dt);continue;
  }
  const dist=Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z);
  if(m.hostile&&gameMode==='survival'&&dist<(m.kind==='skeleton'||qcIsDrowned(m)?14:m.qcNightVision>0?14:10)){
   m.yaw=Math.atan2(P.x-m.x,P.z-m.z);
   const ranged=qcUndeadShot(m,dt,dist)||qcFrostThrow(m,dt,dist);m.walk=!ranged||dist>7;
   if(m.creeper||m.kind==='creeper'){
    if(qcStepCreeperFuse(m,dt,dist)){
     qcGameBlast(m.x,m.y+.55,m.z,'creeper',m);qcRestoreMobTint(m);disposeMesh(m.mesh);mobs.splice(i,1);continue;
    }
   }else if(m.kind!=='skeleton'&&!ranged&&dist<(m.qcBaby>0?1.17:1.40)&&m.cd<=0){
    m.cd=1.1+(m.qcFrozen>0?.7:0);damagePlayer(2+(2*qcEffectLevel(m,'strength')),false,m);
   }
  }else{
   if(m.qcFuse>0)m.qcFuse=0;
   qcCancelUndeadShot(m);
   m.timer-=dt;if(m.timer<=0){m.timer=1.5+Math.random()*3;m.walk=Math.random()<.7;m.yaw+=(Math.random()-.5)*2.4}
  }
  const underMob=get(m.x|0,Math.floor(m.y-.1),m.z|0);
  const mobOnIce=qcSlipperyIce(underMob);if(m.kind==='sheep')regrowFleece(m,dt,underMob);
  const spd=(m.hurt>0&&!m.hostile?2.8:m.hostile?2.1:1.3)*(m.qcBaby>0?(m.kind==='zombie'?1.2:.88):1)*qcMobElixirSpeed(m);
  if(m.walk)m.yaw=qcMobShoreHeading(m,m.yaw);
  const tvx=m.walk?Math.sin(m.yaw)*spd:0,tvz=m.walk?Math.cos(m.yaw)*spd:0;
  const pull=mobOnIce?2.2:14;
  m.vx+=(tvx-m.vx)*Math.min(1,pull*dt);
  m.vz+=(tvz-m.vz)*Math.min(1,pull*dt);
  const nx=m.x+m.vx*dt,nz=m.z+m.vz*dt;
  if(nx>1&&nx<N-1&&nz>1&&nz<N-1){
   const blk=get(nx|0,Math.floor(m.y),nz|0),above=get(nx|0,Math.floor(m.y+1),nz|0);
   const wetAt=(a,b)=>!qcMobIsAquatic(m)&&qcMobWaterEdge(a,m.y,b);
   if(qcFenceStopsMob(nx,m.y,nz)){m.yaw+=Math.PI*.7;m.vx*=-.5;m.vz*=-.5}
   else if(wetAt(nx,nz)&&!wetAt(m.x,m.z)){m.yaw+=Math.PI*.7;m.vx*=-.5;m.vz*=-.5}
   else if(soft(blk)){m.x=nx;m.z=nz}
   else if(!above&&(m.vy>0||qcJumpLedge(m,nx,nz,(m.hostile?1.77:1.05)*qcMobAgeScale(m),20,dt))){/* rising */}
   else{m.yaw+=Math.PI*.7;m.vx*=-.4;m.vz*=-.4}
  }else{m.yaw+=Math.PI;m.vx*=-.5;m.vz*=-.5}
  const inWater=isWater(get(m.x|0,Math.floor(m.y),m.z|0));
  if(inWater){
   m.vy=Math.min(1.45,Math.max(-1.45,m.vy+.95*dt));m.air=(m.air==null?6:m.air)-dt;
   if(m.air<=0){m.air=1;m.hp-=qcMitigateDamage(m,2);qcMarkMobHurt(m,.3);if(m.hp<=0)m.dead=.45}
  }else m.air=6;
  if(!m.fish&&!(m.qcFireRes>0)&&isLava(get(m.x|0,Math.floor(m.y),m.z|0))&&m.cd<=0){
   m.cd=.8;m.hp-=qcMitigateDamage(m,3);qcMarkMobHurt(m,.3);if(m.hp<=0)m.dead=.45;
  }
  m.vy=Math.max(qcPowderAt(m.x,m.y+Math.max(-.55,m.vy*dt)-.012,m.z)?-.72:-14,m.vy-20*dt);
  const ny=m.y+m.vy*dt,gnd=get(m.x|0,Math.floor(ny),m.z|0),wet=inWater||isWater(gnd);
  if(wet)m.fallPeak=null;
  else m.fallPeak=Math.max(m.fallPeak??m.y,m.y);
  if(!soft(gnd)){
   m.y=Math.floor(ny)+1;
   if(m.vy<0&&!wet&&!(m.dead>0)){
    const damage=fallDamage(m.fallPeak,m.y);
    if(damage){m.hp-=qcMitigateDamage(m,damage);qcMarkMobHurt(m,.35);if(m.hp<=0)m.dead=.45}
   }
   m.vy=0;m.fallPeak=null;
  }else m.y=ny;
  qcUpdateHumanoidArms(m,dt,gameMode==='survival'&&dist<10);
  m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
  // Sparse, frame-rate-independent ambient voices are scheduled centrally.
  }finally{if(mobs[i]===m){
   if(m.qcType&&!m.dead&&!qcMobIsAquatic(m)&&Math.hypot(m.x-beforeX,m.z-beforeZ)<.75&&Math.hypot(m.qcKnockX||0,m.qcKnockZ||0)<.6){
    const depth=QC_TYPES[m.qcType]?.fly?0:3;
    if(!qcMobWaterEdge(beforeX,beforeY,beforeZ,depth)&&qcMobWaterEdge(m.x,beforeY,m.z,depth)){
     m.x=beforeX;m.z=beforeZ;m.mesh.position.x=beforeX;m.mesh.position.z=beforeZ;m.wander=0;
    }
   }
   if(!m.dead&&!qcMobIsAquatic(m)&&Math.hypot(m.x-beforeX,m.z-beforeZ)<.8&&
      isWater(qcAquaticFluid(get(Math.floor(beforeX),Math.floor(beforeY+.18),Math.floor(beforeZ))))){
    const sx=(m.x-beforeX)*.47,sz=(m.z-beforeZ)*.47;
    m.x-=sx;m.z-=sz;m.mesh.position.x-=sx;m.mesh.position.z-=sz;
   }
   qcStepMobColumn(m,dt,beforeY);qcSizeBreedingMob(m);qcFluidContact(m,entrySpeed);
  }}
 }
}

/* Qubecraft 1.2: biome creatures, boss battles and experience */
const QC_SQUID_EGG=7960,QC_INK_SAC=7961,QC_GLOW_INK_SAC=7962,QC_GLOW_SQUID_EGG=7963;
const qcIsSquid=kind=>kind==='squid'||kind==='glow_squid';
ITEM_EMOJI[QC_INK_SAC]='◆';ITEM_EMOJI[QC_GLOW_INK_SAC]='◆';
for(const [l,names] of Object.entries({en:['Ink Sac','Glow Ink Sac'],ru:['Чернильный мешок','Светящийся чернильный мешок'],uk:['Чорнильний мішок','Сяйний чорнильний мішок'],es:['Saco de tinta','Saco de tinta brillante']})){
 I18N[l].items[QC_INK_SAC]=names[0];I18N[l].items[QC_GLOW_INK_SAC]=names[1];
}
const QC_SILVERFISH_EGG=9080,QC_ENDERMITE_EGG=9081;
const QC_SULFUR_CUBE_EGG=9090,QC_WITHER_SKELETON_EGG=9091;
const QC_TYPES={
 horse:{en:'Horse',ru:'Лошадь',uk:'Кінь',es:'Caballo',c:0xa66b45,hp:28,drop:0,xp:3,h:2.14,r:.47,s:2.7,hit:0},
 iron_golem:{en:"Iron Golem",ru:"Железный голем",uk:"Залізний голем",es:"Gólem de hierro",c:0xd4d0ba,hp:100,drop:0,xp:0,h:2.4,r:.77,s:2,hit:10},
 'zombie-villager':{en:'Zombie Villager',ru:'Зомби-житель',uk:'Зомбі-селянин',es:'Aldeano zombi',hp:20,drop:16,xp:5,h:1.78,r:.32,s:1.58,hit:3,c:0x739653,hostile:true},
 villager:{en:'Villager',ru:'Житель',uk:'Селянин',es:'Aldeano',hp:20,drop:0,xp:0,h:1.78,r:.32,s:1.35,hit:0,c:0xb88562},
 turtle:{en:'Turtle',ru:'Черепаха',uk:'Черепаха',es:'Tortuga',c:0x689342,hp:16,drop:0,xp:2,h:.62,r:.48,s:1.25,hit:0},
 sulfur_cube:{en:'Sulfur Cube',ru:'Серный куб',uk:'Сірчаний куб',es:'Cubo de azufre',c:0xe0ce59,hp:14,drop:0,xp:2,h:.87,r:.42,s:1.2},
 silverfish:{en:'Silverfish',ru:'Чешуйница',uk:'Лусківниця',es:'Pececillo de plata',c:0x8b929a,hp:9,drop:0,xp:3,h:.37,r:.22,s:3.15,hit:2,hostile:true},
 endermite:{en:'Endermite',ru:'Эндермит',uk:'Ендерміт',es:'Endermite',c:0x65446e,hp:8,drop:0,xp:3,h:.33,r:.21,s:2.83,hit:2,hostile:true},
 glow_squid:{en:'Glow Squid',ru:'Светящийся спрут',uk:'Сяйний спрут',es:'Calamar brillante',c:0x205265,hp:9,drop:QC_GLOW_INK_SAC,xp:2,h:1.06,r:.34,s:1.15,hit:0},
 squid:{en:'Squid',ru:'Спрут',uk:'Спрут',es:'Calamar',c:0x35486c,hp:9,drop:QC_INK_SAC,xp:2,h:1.06,r:.34,s:1.2,hit:0},
 goat:{en:'Goat',ru:'Горный козёл',uk:'Гірський козел',es:'Cabra montés',c:0xe5dacf,hp:10,drop:0,xp:3,h:1.28,r:.43,s:2.75,hit:4},
 bat:{en:'Bat',ru:'Летучая мышь',uk:'Кажан',es:'Murciélago',c:0x66524d,hp:3,drop:0,xp:1,h:.40,r:.21,s:3.3,hit:0,fly:true},
 axolotl:{en:'Axolotl',ru:'Аксолотль',uk:'Аксолотль',es:'Ajolote',c:0xe8a8ac,hp:10,drop:0,xp:1,h:.48,r:.35,s:1.3,hit:0},
 bee:{en:'Bee',ru:'Пчела',uk:'Бджола',es:'Abeja',c:0xe8af3c,hp:8,drop:0,xp:2,h:.49,r:.34,s:2.8,hit:3,hostile:true,neutral:true,fly:true},
 magma_cube:{en:'Magma Cube',ru:'Магмовый куб',uk:'Магмовий куб',es:'Cubo de magma',c:0x3f1917,hp:20,drop:1150,xp:5,h:.88,r:.53,s:2.55,hit:5,hostile:true},
 slime:{en:'Slime',ru:'Слизень',uk:'Слизень',es:'Slime',c:0x7fdc51,hp:14,drop:571,xp:4,h:.84,r:.50,s:2.25,hit:3,hostile:true},
 singer:{en:'Singer',ru:'Певун',uk:'Співун',es:'Cantor',c:0xd78aab,hp:12,drop:0,xp:2,h:1.19,r:.47,s:1.57,hit:0},
 ghast:{en:'Ghast',ru:'Гаст',uk:'Ґаст',es:'Ghast',c:0xe4e0dd,hp:22,drop:483,xp:12,h:3.25,r:1.43,s:2.5,hit:7,hostile:true,fly:true},
 hoglin:{en:'Hoglin',ru:'Хоглин',uk:'Хоґлін',es:'Hoglin',c:0xb7785b,hp:36,drop:17,xp:8,h:1.65,r:.79,s:2.65,hit:7,hostile:true},
 zoglin:{en:'Zombified Hoglin',ru:'Зомбифицированный хоглин',uk:'Зомбіфікований хоґлін',es:'Hoglin zombificado',c:0x738860,hp:38,drop:480,xp:8,h:1.65,r:.79,s:2.68,hit:7,hostile:true},
 fox:{en:'Fox',ru:'Лиса',uk:'Лисиця',es:'Zorro',c:0xd9873c,hp:9,drop:0,xp:2,h:.95,r:.43,s:3.1,hit:0},
 enderman:{en:'Enderman',ru:'Эндермен',uk:'Ендермен',es:'Enderman',c:0x21162e,hp:36,drop:300,xp:6,h:2.93,r:.44,s:2.6,hit:5,hostile:true,neutral:true},
 blaze:{en:'Blaze',ru:'Ифрит',uk:'Іфрит',es:'Blaze',c:0xf59e24,hp:24,drop:301,xp:9,h:1.55,r:.46,s:2.15,hit:4,hostile:true,fly:true},
 piglin:{en:'Piglin',ru:'Пиглин',uk:'Піґлін',es:'Piglin',c:0xb37754,hp:24,drop:32,xp:5,h:1.75,r:.46,s:2.05,hit:4,hostile:true,neutral:true},
 zombified_piglin:{en:'Zombified Piglin',ru:'Зомбифицированный пиглин',uk:'Зомбіфікований піґлін',es:'Piglin zombificado',c:0x73915d,hp:28,drop:305,xp:6,h:1.75,r:.46,s:1.9,hit:4,hostile:true,neutral:true},
 warden:{en:'Warden',ru:'Варден',uk:'Варден',es:'Warden',c:0x19464e,hp:100,drop:0,xp:35,h:2.67,r:.82,s:2.55,hit:8,hostile:true,boss:true,neutral:true},
 wither_skeleton:{en:'Wither Skeleton',ru:'Визер-скелет',uk:'Візер-скелет',es:'Esqueleto del Wither',c:0x49434d,hp:20,drop:33,xp:5,h:3,r:.36,s:2.35,hit:5,hostile:true},
 wither:{en:'Wither',ru:'Визер',uk:'Візер',es:'Wither',c:0x363440,hp:100,drop:0,xp:70,h:1.8,r:1.02,s:2.65,hit:6,hostile:true,boss:true,fly:true},
 dragon:{en:'Ender Dragon',ru:'Дракон Края',uk:'Дракон Краю',es:'Dragón del End',c:0x252034,hp:160,drop:0,xp:360,h:2.45,r:1.72,s:5.7,hit:8,hostile:true,boss:true,fly:true},
 rabbit:{en:'Rabbit',ru:'Кролик',uk:'Кролик',es:'Conejo',c:0xb68d62,hp:6,drop:17,xp:1,h:.72,r:.34,s:2.8,hit:0},
 blab:{en:'Blab',ru:'Блаб',uk:'Блаб',es:'Blab',c:0x30a8ef,hp:14,drop:0,xp:2,h:.84,r:.45,s:1.9,hit:0}
};
for(const [i,[type,v]] of Object.entries(QC_TYPES).entries()){
 if(type==='villager'||type==='zombie-villager')continue; // Explicit stable spawn-egg IDs below.
 const id=type==='horse'?QC_HORSE_EGG:type==='iron_golem'?QC_IRON_GOLEM_EGG:type==='turtle'?QC_TURTLE_SPAWN_EGG:type==='sulfur_cube'?QC_SULFUR_CUBE_EGG:type==='wither_skeleton'?QC_WITHER_SKELETON_EGG:type==='silverfish'?QC_SILVERFISH_EGG:type==='endermite'?QC_ENDERMITE_EGG:type==='glow_squid'?QC_GLOW_SQUID_EGG:type==='squid'?QC_SQUID_EGG:type==='goat'?6202:type==='bee'?574:type==='slime'?575:type==='magma_cube'?QC_MAGMA_EGG:type==='bat'?QC_BAT_EGG:type==='ghast'?491:type==='hoglin'?492:type==='zoglin'?493:type==='singer'?494:type==='axolotl'?495:type==='rabbit'?339:type==='fox'?343:330+['enderman','blaze','piglin','zombified_piglin','warden','wither','dragon','blab'].indexOf(type);EGGS.set(id,[type,v.en,v.ru,v.uk,v.c,type==='silverfish'?0xd6dce1:type==='endermite'?0xb47ac9:type==='blab'?0xa9f3ff:0x302844,v.drop]);EGG_ID.set(type,id);ITEM_EMOJI[id]='🥚';
 for(const l of ['en','ru','uk','es'])if(I18N[l])I18N[l].items[id]=({en:v.en+' Spawn Egg',ru:'Яйцо призыва: '+v.ru,uk:'Яйце виклику: '+v.uk,es:'Huevo generador: '+v.es})[l];
}
for(const [id,key,en,ru,uk,es,body,spot] of [
 [QC_VILLAGER_EGG,'villager','Villager','Житель','Селянин','Aldeano',0xb78657,0xe6ceb1],
 [QC_ZOMBIE_VILLAGER_EGG,'zombie-villager','Zombie Villager','Зомби-житель','Зомбі-селянин','Aldeano zombi',0x739653,0x514337]
]){
 EGGS.set(id,[key,en,ru,uk,body,spot,0]);EGG_ID.set(key,id);ITEM_EMOJI[id]='🥚';
 qcNameItem(id,[en+' Spawn Egg','Яйцо призыва: '+ru,'Яйце виклику: '+uk,'Huevo generador: '+es]);
}
const QC_DESERT_ZOMBIE_EGG=6200,QC_DESERT_SKELETON_EGG=6201,QC_GOAT_EGG=6202;
for(const [id,key,en,ru,uk,es,body,spot,drop] of [
 [QC_DESERT_ZOMBIE_EGG,'desert:zombie','Desert Zombie','Пустынный зомби','Пустельний зомбі','Zombi del desierto',0xa08c61,0x6e7952,16],
 [QC_DESERT_SKELETON_EGG,'desert:skeleton','Desert Skeleton','Пустынный скелет','Пустельний скелет','Esqueleto del desierto',0xd7b78c,0x987955,86]
]){
 EGGS.set(id,[key,en,ru,uk,body,spot,drop]);EGG_ID.set(key,id);ITEM_EMOJI[id]='🥚';
 for(const [lang,name] of Object.entries({en:en+' Spawn Egg',ru:'Яйцо призыва: '+ru,uk:'Яйце виклику: '+uk,es:'Huevo generador: '+es}))I18N[lang].items[id]=name;
}
// The base roster already contains pigs, cows, sheep and chickens.
const QC_DROWNED_EGG=7993,QC_DROWNED_SKELETON_EGG=7994,QC_NAUTILUS_SHELL=7995;
for(const [id,key,en,ru,uk,es,skin,cloth,drop] of [
 [QC_DROWNED_EGG,'drowned:zombie','Drowned Zombie','Утопленник','Потопельник','Ahogado',0x568e7d,0x274e56,16],
 [QC_DROWNED_SKELETON_EGG,'drowned:skeleton','Drowned Skeleton','Утопший скелет','Скелет-потопельник','Esqueleto ahogado',0x8fa999,0x3e6869,86]
]){
 EGGS.set(id,[key,en,ru,uk,skin,cloth,drop]);EGG_ID.set(key,id);ITEM_EMOJI[id]='◉';
 for(const [lang,name] of Object.entries({en:en+' Spawn Egg',ru:'Яйцо призыва: '+ru,uk:'Яйце виклику: '+uk,es:'Huevo generador: '+es}))I18N[lang].items[id]=name;
}
ITEM_EMOJI[QC_NAUTILUS_SHELL]='●';qcNameItem(QC_NAUTILUS_SHELL,['Nautilus Shell','Раковина наутилуса','Мушля наутилуса','Caparazón de nautilo']);
const qcIsDrowned=m=>m?.biomeVariant==='Drowned';
function qcPaintNautilus(c){
 c.fillStyle='#76513f';c.beginPath();c.ellipse(15.5,16,12.4,11.2,-.27,0,Math.PI*2);c.fill();
 c.fillStyle='#eed8ab';c.beginPath();c.ellipse(15.5,16,10.5,9.6,-.27,0,Math.PI*2);c.fill();
 c.strokeStyle='#b36e48';c.lineWidth=2.1;c.beginPath();
 for(let i=0;i<=48;i++){const t=i/48,a=t*10.2,r=8.5*(1-t)+.5,x=15.5+Math.cos(a)*r,y=16+Math.sin(a)*r*.89;i?c.lineTo(x,y):c.moveTo(x,y)}
 c.stroke();c.fillStyle='#e9aa6b';c.fillRect(22,15,6,6);c.fillStyle='#815747';c.fillRect(26,17,3,4);
}
function qcUndeadEquip(m){
 const row=m.qcUndeadLoadout?.weapon,hand=m.mesh.userData.qcHumanoidArms?.[1];
 if(m.qcUndeadLoadout)qcUndeadArmorVisual(m);else m.qcUndeadDefense=m.qcUndeadProtection=0;
 m.qcHasTrident=row?.[0]===QC_TRIDENT;
 if(!hand||!row)return;
 const bow=row[0]===92,gear=bow?qcHeldBow():qcUndeadTridentModel();
 if(bow){gear.position.set(.005,-.499,.16);gear.rotation.set(.10,.62,.27);gear.scale.setScalar(1.55)}
 else{gear.position.set(0,-.49,.18);gear.rotation.x=Math.PI*.31;gear.scale.setScalar(.80)}
 qcUndeadAddGlint(gear,row[1]);hand.add(gear);m.qcUndeadGear=gear;
}
function qcUndeadTridentModel(){
 if(typeof qcTridentModel==='function')return qcTridentModel();
 const g=new THREE.Group();
 qcPiece(g,[.036,.038,.83],[0,0,-.095],0x49687b);
 qcPiece(g,[.21,.04,.06],[0,0,.296],0x46cbb0);
 for(const dx of [-.09,0,.09])qcPiece(g,[.045,.037,dx?.145:.205],[dx,0,dx?.358:.388],0x9fe1d3);
 return g;
}
function qcUndeadChange(m,variant){
 const prefix=variant==='Drowned'?'drowned:':variant==='Winter'?'snow:':'',id=EGG_ID.get(prefix+m.kind),e=EGGS.get(id);if(!e)return false;
 const old=m.mesh,tp={...m.tp,body:e[4],head:e[4],leg:e[5],drop:e[6]},mesh=makeMobMesh(tp);
 if(m.qcNameSprite){old.remove(m.qcNameSprite);mesh.add(m.qcNameSprite)}
 mesh.position.set(m.x,m.y,m.z);mesh.rotation.y=m.yaw;scene.add(mesh);
 qcRestoreMobTint(m);disposeMesh(old);m.mesh=mesh;m.tp=tp;m.drop=e[6];m.qcVisualAgeScale=1;
 if(m.placedEgg)m.placedEgg=id;
 m.biomeVariant=variant;m.qcIceCarrier=false;m.qcIceClock=0;m.qcUndeadGear=null;m.qcHasTrident=false;
 qcFrostEquip(m,variant==='Winter'&&m.kind==='zombie'&&Math.random()<.25);
 // Conversion into a drowned variant cannot create a lootable weapon.
 m.qcUndeadLoadout=qcUndeadNormalize(m,m.qcUndeadLoadout,false);
 qcUndeadEquip(m);m.qcFrozen=0;dirty=true;
 spawnParticles(m.x-.5,m.y+.44,m.z-.5,variant==='Winter'?'#b9eaff':'#6c9f96',6);
 return true;
}
function qcStepUndeadConversion(m,dt){
 if(m.kind!=='zombie'&&m.kind!=='skeleton')return;
 const x=Math.floor(m.x),z=Math.floor(m.z),y=Math.floor(m.y+.04);
 const snow=qcPowderAt(m.x,m.y+.05,m.z),wet=!snow&&(isWater(get(x,y,z))||isWater(get(x,Math.floor(m.y-.13),z)));
 const mode=snow&&m.biomeVariant!=='Winter'?'snow':wet&&!qcIsDrowned(m)?'water':'';
 if(!mode){m.qcUndeadExposure=0;m.qcUndeadMode='';return}
 if(mode!==m.qcUndeadMode){m.qcUndeadExposure=0;m.qcUndeadMode=mode}
 m.qcUndeadExposure=(m.qcUndeadExposure||0)+dt;
 if(m.qcUndeadExposure<(snow?48:60))return;
 m.qcUndeadExposure=0;
 if(snow)qcUndeadChange(m,qcIsDrowned(m)?null:'Winter');
 else qcUndeadChange(m,m.biomeVariant==='Winter'?null:'Drowned');
}
function qcUndeadShot(m,dt,dist){
 const bow=m.kind==='skeleton',trident=qcIsDrowned(m)&&m.kind==='zombie'&&m.qcHasTrident;
 if(!(bow||trident)||gameMode!=='survival'||dist>=14||!qcMobVisible(m,(m.qcSwimmer?.63:1.1)*qcMobAgeScale(m))){qcCancelUndeadShot(m);return false}
 if(m.qcUndeadWindup>0){
  m.qcUndeadWindup=Math.max(0,m.qcUndeadWindup-dt);
  if(m.qcUndeadWindup>0)return true;
  // Give every skeleton more recovery between shots. The .58 s bow draw,
  // flight, damage and drowned zombies' trident cooldown are independent.
  m.qcVolley=bow?1.76+Math.random()*.67:1.95+Math.random()*.65;
  if(qcMobShots.length>=35)return true;
  const mesh=bow?qcArrowModel():qcUndeadTridentModel(),a=qcMobAgeScale(m);
  mesh.position.set(m.x,m.y+(m.qcSwimmer?.50:1.17)*a,m.z);
  const dy=Math.min(playerHeight()*.58,1),to=new THREE.Vector3(P.x,P.y+dy,P.z).sub(mesh.position);
  const speed=bow?16:13.5,g=bow?8:5.5,t= Math.hypot(to.x,to.z)/speed;
  to.y+=.5*g*t*t;const v=to.normalize().multiplyScalar(speed);
  mesh.position.addScaledVector(v,.018);qcOrientArrow(mesh,v);scene.add(mesh);
  const ench=QCMobGear.rangeEffect(m.qcUndeadLoadout),weaponWear=m.qcUndeadLoadout?.weapon?.[1];
  qcUndeadAddGlint(mesh,weaponWear);
  qcMobShots.push({mesh,v,dmg:(bow?3.5+ench.power:6+ench.sharp)+2*qcEffectLevel(m,'strength'),t:3.3,gravity:g,qcUndead:true,qcTrident:trident,owner:m,flame:bow&&ench.flame,loyalty:trident?ench.loyalty:0,enchanted:Object.keys(weaponWear?.e||{}).length>0});
  m.qcIceGesture=.34;qcMobAttackSound(m,bow?'bow':'trident');
 }else if((m.qcVolley=(m.qcVolley??.2)-dt)<=0){
  m.qcUndeadDrawTime=bow?.58:.76;m.qcUndeadWindup=m.qcUndeadDrawTime;
 }
 return true;
}
function qcCancelUndeadShot(m){
 if(m.qcUndeadWindup>0){m.qcUndeadWindup=0;m.qcVolley=Math.max(.32,m.qcVolley||0)}
}
let qcUndeadProjectilePrev=null,qcUndeadProjectileReturn=null;
function qcFinishUndeadProjectile(o){
 if(!o.loyalty||o.owner.dead||o.owner.hp<=0)return true;
 o.returning=true;o.t=3.5;return false;
}
function qcStepUndeadProjectile(o,dt){
 const p=o.mesh.position;
 if(o.returning){
  if(o.owner.dead||o.owner.hp<=0||(o.t-=dt)<=0)return true;
  const direction=(qcUndeadProjectileReturn??=new THREE.Vector3()).set(o.owner.x,o.owner.y+.95,o.owner.z).sub(p),length=direction.length();
  if(length<.36)return true;
  qcOrientArrow(o.mesh,direction);p.addScaledVector(direction,Math.min(length,(10+o.loyalty*4)*dt)/length);return false;
 }
 const steps=Math.max(1,Math.ceil(o.v.length()*dt/.16)),d=dt/steps;
 for(let i=0;i<steps;i++){
  const before=(qcUndeadProjectilePrev??=new THREE.Vector3()).copy(p);o.v.y-=o.gravity*d;p.addScaledVector(o.v,d);qcOrientArrow(o.mesh,o.v);
  const x=Math.floor(p.x),y=Math.floor(p.y),z=Math.floor(p.z),id=o.qcTrident?QC_TRIDENT:93;
  const impact=qcBoltImpact(id,before,p,o.v);
  if(impact){
   if(impact.crystal){qcBreakCrystal(impact.crystal,true,true,true);return qcFinishUndeadProjectile(o)}
   if(!o.qcTrident&&qcFlameArrowTnt(impact.cell,o.flame))return true;
   if(o.loyalty)return qcFinishUndeadProjectile(o);
   qcStickBolt(id,o.qcTrident?qcTridentModel():qcArrowModel(),impact,o.v,null,false,0,o.qcTrident?15:60);return true;
  }
  if(!inside(x,y,z))return qcFinishUndeadProjectile(o);
  if(!o.qcTrident&&(o.owner?.kind==='skeleton'||o.owner?.qcType==='wither_skeleton')){
   const creep=mobs.find(m=>(m.creeper||m.kind==='creeper')&&!m.dead&&m.hp>0&&Math.hypot(m.x-p.x,m.z-p.z)<.43&&p.y>=m.y&&p.y<m.y+1.55*qcMobAgeScale(m));
   if(creep){creep.hp-=qcMitigateDamage(creep,o.dmg);qcMarkMobHurt(creep,.35);if(creep.hp<=0){creep.qcDecorSkeletonShot=true;creep.dead=.45}return true}
  }
  if(gameMode==='survival'&&p.y>=P.y-.06&&p.y<=P.y+playerHeight()+.05&&Math.hypot(P.x-p.x,P.z-p.z)<.42){
   const impact={x:p.x,z:p.z,v:o.v,power:o.qcTrident?3.0:2.25},blocked=qcShieldFaces(impact,o.owner);
   if(!o.qcTrident&&!blocked)qcMarkPlayerArrow(p,o.v);
   damagePlayer(o.dmg,false,impact,o.qcTrident?'trident':'arrow',o.owner);
   if(o.flame&&!blocked&&P.hp>0&&!(P.qcFireRes>0)&&!isWater(get(Math.floor(P.x),Math.floor(P.y),Math.floor(P.z)))){
    P.qcFireTime=Math.max(P.qcFireTime||0,4);P.qcSoulBurn=false;dirty=true;
   }
   return qcFinishUndeadProjectile(o);
  }
 }
 return (o.t-=dt)<=0?qcFinishUndeadProjectile(o):false;
}
function qcDrownedSwim(m,dt){
 const water=(x,y,z)=>{
  const fx=Math.floor(x),fy=Math.floor(y),fz=Math.floor(z),id=qcAquaticFluid(get(fx,fy,fz));
  return inside(fx,fy,fz)&&isWater(id)&&y-fy<waterHeight(fx,fy,fz)/16;
 };
 if(!water(m.x,m.y+.24,m.z)&&!water(m.x,m.y+.04,m.z)){
  m.qcSwimmer=false;m.mesh.rotation.set(0,m.yaw,0);return false;
 }
 const d=Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z),hunt=gameMode==='survival'&&d<16,a=qcMobAgeScale(m);
 m.air=6;m.fallPeak=null;m.vy=0;m.qcSwimmer=true;
 m.timer=(m.timer||0)-dt;
 if(!m.qcSwimGoal||m.timer<=0){
  m.timer=1.75+Math.random()*2.45;
  const f=m.yaw+(Math.random()-.5)*2.8,r=1.2+Math.random()*2.8;
  m.qcSwimGoal=[m.x+Math.sin(f)*r,m.y+(Math.random()-.46)*2.5,m.z+Math.cos(f)*r];
 }
 const freshTarget=hunt?[P.x,P.y+playerHeight()*.33-.36*a,P.z]:m.qcSwimGoal;
 const dx=freshTarget[0]-m.x,dy=freshTarget[1]-m.y,dz=freshTarget[2]-m.z,h=Math.hypot(dx,dz);
 if(h>.06)m.yaw=Math.atan2(dx,dz);
 if(!hunt)qcCancelUndeadShot(m);
 const firing=hunt&&qcUndeadShot(m,dt,d);
 if(hunt&&!firing&&d<1.21&&m.cd<=0){m.cd=1.25;damagePlayer(2+2*qcEffectLevel(m,'strength'),false,m)}
 const speed=(firing&&d<3.0?.47:hunt?2.65:1.33)*qcMobElixirSpeed(m),pace=speed*dt;
 const pitch=Math.atan2(dy,Math.max(.18,h)),len=Math.max(.18,Math.hypot(dx,dy,dz));
 const x=dx/len*pace,y=dy/len*pace,z=dz/len*pace;
 const room=(u,v,w)=>water(u,v+.18,w)&&!qcSolid(get(Math.floor(u),Math.floor(v+.65*a),Math.floor(w)));
 // A nearby dry bank is a land route, not a wall for a swimmer chasing the player.
 if(hunt&&h>.12&&!water(P.x,P.y+.27,P.z)){
  const nx=m.x+dx/h*Math.max(.14,pace),nz=m.z+dz/h*Math.max(.14,pace),aX=Math.floor(nx),aZ=Math.floor(nz);
  const ledge=Math.ceil(m.y+.05),floor=get(aX,ledge-1,aZ),feet=get(aX,ledge,aZ),head=get(aX,ledge+1,aZ);
  if(ledge-m.y<=1&&inside(aX,ledge+1,aZ)&&qcSolid(floor)&&!qcSolid(feet)&&!qcSolid(head)&&!isLava(feet)&&!isLava(head)&&!water(nx,ledge+.04,nz)){
   m.x=nx;m.y=ledge;m.z=nz;m.walk=true;m.qcSwimmer=false;m.mesh.rotation.set(0,m.yaw,0);qcUpdateHumanoidArms(m,dt,hunt);
   m.mesh.position.set(m.x,m.y,m.z);return true;
  }
 }
 if(room(m.x+x,m.y+y,m.z+z)){m.x+=x;m.y+=y;m.z+=z}
 else{
  if(room(m.x,m.y+y,m.z))m.y+=y;
  if(room(m.x+x,m.y,m.z+z)){m.x+=x;m.z+=z}
  else if(room(m.x+x,m.y,m.z))m.x+=x;
  else if(room(m.x,m.y,m.z+z))m.z+=z;
  else if(room(m.x,m.y+pace,m.z))m.y+=pace;
  else if(room(m.x,m.y-pace,m.z))m.y-=pace;
  else if(!hunt)m.timer=0;
 }
 qcUpdateHumanoidArms(m,dt,hunt);
 const swing=Math.sin((m.phase||0)*8.5),arms=m.mesh.userData.qcHumanoidArms;
 if(arms&&!firing){arms[0].rotation.x=-1.25+.28*swing;arms[1].rotation.x=-1.25-.28*swing}
 m.mesh.rotation.order='YXZ';m.mesh.rotation.set(Math.PI*.48-pitch*.65,m.yaw,.07*swing);
 m.mesh.position.set(m.x,m.y+.33*a,m.z);return true;
}
function qcStepNativeDrowned(){
 if(gameMode!=='survival'||qcMobDim()!=='overworld'||worldConfig.type==='flat'||qc15Peaceful()||gamerules.doMobSpawning===false)return;
 const living=mobs.filter(m=>qcIsDrowned(m)&&!m.dead&&m.hp>0&&Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z)<34);
 const ruins=[];
 for(const [k,info] of qcGeneratedLoot)if(info.kind==='oceanRuins'){
  const p=qcChestPos(k);if(Math.hypot(p[0]+.5-P.x,p[1]+.5-P.y,p[2]+.5-P.z)<32)ruins.push(p);
 }
 const rate=qc15Difficulty().spawn;
 if(living.length>=Math.max(1,Math.round((ruins.length?3:2)*rate))||Math.random()>(ruins.length?.44:.28)*rate)return;
 for(let i=0;i<24;i++){
  const near=ruins.length&&i<16?ruins[Math.floor(Math.random()*ruins.length)]:null;
  const a=Math.random()*Math.PI*2,r=near?3+Math.random()*8:8+Math.random()*18;
  const x=Math.floor((near?near[0]+.5:P.x)+Math.cos(a)*r),z=Math.floor((near?near[2]+.5:P.z)+Math.sin(a)*r);
  if(!inside(x,2,z)||Math.hypot(P.x-x-.5,P.z-z-.5)<6||Math.hypot(P.x-x-.5,P.z-z-.5)>32||living.some(m=>Math.hypot(m.x-x,m.z-z)<4.5))continue;
  const top=Math.min(H-2,Math.ceil(near?near[1]+10:P.y+10)),bottom=Math.max(MIN_Y+2,Math.floor(near?near[1]-2:P.y-12));
  for(let y=top;y>=bottom;y--){
   if(!isWater(get(x,y,z))||!isWater(get(x,y+1,z))||!isWater(get(x,y+2,z)))continue;
   if(qcComputeLight(x,y,z,1,0,true)>.53)continue;
   if(spawnEggMob(Math.random()<.15?QC_DROWNED_SKELETON_EGG:QC_DROWNED_EGG,x+.5,y+.10,z+.5,null,true)){
    const m=mobs.at(-1);m.placedEgg=0;m.qcNaturalHostile=2;return;
   }
  }
 }
}

function qcHostileVariant(egg){
 return egg.startsWith('drowned:')?'Drowned':egg.startsWith('snow:')?'Winter':egg.startsWith('desert:')?'Desert':egg.startsWith('swamp:')?'Swamp':null;
}
function qcFrostEquip(m,carrier){
 if(m.kind!=='zombie'||m.biomeVariant!=='Winter'||!carrier)return;
 m.qcIceCarrier=true;m.qcIceClock=.65+Math.random()*.9;
 const hand=m.mesh.userData.qcHumanoidArms?.[1];
 if(hand){
  const shard=qcPiece(hand,[.13,.29,.125],[.006,-.588,.144],0x82d6ff);
  shard.rotation.z=-.33;
  qcPiece(hand,[.058,.19,.042],[.023,-.568,.211],0xc8f3ff).rotation.z=-.33;
 }
}
function qcFrostThrow(m,dt,dist){
 if(!m.qcIceCarrier||gameMode!=='survival')return false;
 m.qcIceClock-=dt;
 if(dist<2.4||dist>10||!qcMobVisible(m,1.1))return false;
 if(m.qcIceClock<=0&&qcMobShots.length<35){
  const mesh=new THREE.Mesh(qcShotGeo,new THREE.MeshBasicMaterial({color:0x9ee4ff}));
  mesh.scale.set(.72,1.4,.64);mesh.position.set(m.x,m.y+1.13,m.z);
  const v=new THREE.Vector3(P.x,P.y+playerHeight()*.55,P.z).sub(mesh.position).normalize().multiplyScalar(11.5);
  mesh.position.addScaledVector(v,.038);scene.add(mesh);
  qcMobShots.push({mesh,v,t:1.5,iceShard:true,dmg:3,owner:m});
  m.qcIceClock=2.6+Math.random()*1.2;m.qcIceGesture=.34;qcMobAttackSound(m,'ice');
 }
 return true;
}
function qcFrostShot(q,dt){
 const p=q.mesh.position,step=q.v.clone().multiplyScalar(dt);
 const n=Math.max(1,Math.ceil(step.length()/.18));step.multiplyScalar(1/n);q.t-=dt;
 for(let j=0;j<n;j++){
  p.add(step);
  const pos=[Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)];
  if(!inside(...pos)||qcSolid(get(...pos))||isWater(get(...pos))||qcCrystalProjectile(p,true))return true;
  if(gameMode==='survival'&&Math.hypot(P.x-p.x,P.z-p.z)<.50&&p.y>P.y+.05&&p.y<P.y+playerHeight()+.08){
   damagePlayer(q.dmg,false,{x:p.x,z:p.z,v:q.v,power:2.4},'ice',q.owner);return true;
  }
 }
 return q.t<=0;
}
const qcMobLang=(en,ru,uk,es)=>({en,ru,uk,es})[cfg.lang]||en;
const qcMobDim=()=>typeof qcDimension==='function'?qcDimension():'overworld';
const qcBossFlag={dragon:false,warden:false};
/* Qubecraft 1.3: Nether wildlife, barter, fire drops and Dark cave vibrations. */
const QC_ROTTEN_FLESH=480,QC_GHAST_TEAR=483;
QC_BREW_RECIPES.set(QC_GHAST_TEAR,[QC_AWKWARD,QC_REGEN_POTION]);
const QC_FIREBALL=1651;
const qcMob13Items=[
 [QC_FIREBALL,'🔥','Fire Charge','Огненный шар','Вогняна куля','Carga ígnea'],
 [QC_ROTTEN_FLESH,'🥩','Rotten Flesh','Гнилая плоть','Гнила плоть','Carne podrida'],
 [QC_GHAST_TEAR,'💧','Ghast Tear','Слеза гаста','Сльоза ґаста','Lágrima de ghast']
];
for(const [id,icon,en,ru,uk,es] of qcMob13Items){
 ITEM_EMOJI[id]=icon;
 for(const [l,name] of Object.entries({en,ru,uk,es}))if(I18N[l])I18N[l].items[id]=name;
}
FOOD_VAL[QC_ROTTEN_FLESH]=3;FOOD_VAL[QC_HONEY_BOTTLE]=5;
const qcGoldenSword=()=>QC_TOOL_IDS.sword[3],QC_COOKABLE_MOBS=new Set(['pig','cow','chicken','sheep','rabbit','hoglin']);
function qcBurningMob(m,dt){
 if(m.qcFireRes>0){m.qcBurn=0;m.qcEnchantBurn=0;m.qcEnchantBurnTick=0;return}
 const wet=isWater(get(m.x|0,Math.floor(m.y+.2),m.z|0)),hot=isLava(get(m.x|0,Math.floor(m.y+.2),m.z|0));
 if(wet){m.qcBurn=0;m.qcEnchantBurn=0;m.qcEnchantBurnTick=0;return}
 const enchantBurn=!hot&&m.qcEnchantBurn>0&&!['blaze','ghast','magma_cube','zombified_piglin','wither'].includes(m.qcType);
 m.qcBurn=hot?4:Math.max(0,(m.qcBurn||0)-dt);
 m.qcEnchantBurn=Math.max(0,(m.qcEnchantBurn||0)-dt);
 if(enchantBurn&&(m.qcEnchantBurnTick=(m.qcEnchantBurnTick||0)+dt)>=.65){
  m.qcEnchantBurnTick-=.65;m.hp-=qcMitigateDamage(m,1);qcMarkMobHurt(m,.3);if(m.hp<=0)m.dead=.45;
 }else if(!enchantBurn)m.qcEnchantBurnTick=0;
 if(hot&&m.qcType&&m.qcType!=='blaze'&&m.qcType!=='ghast'){
  m.qcLava=(m.qcLava||0)+dt;
  if(m.qcLava>=.55){m.qcLava-=.55;m.hp-=qcMitigateDamage(m,4);qcMarkMobHurt(m,.38);if(m.hp<=0)m.dead=.45}
 }else m.qcLava=0;
 if(m.qcBurn>0&&Math.hypot(m.x-P.x,m.z-P.z)<23){
  m.qcFireFx=(m.qcFireFx||0)+dt;
  if(m.qcFireFx>=.33){m.qcFireFx=0;spawnParticles(m.x-.35,m.y+.5,m.z-.35,'#ff8f20',2)}
 }
}
const QC_SPECIES_MEAT=new Map([['chicken',13230],['rabbit',13232],['cow',13234],['pig',13236]]);
function qcMobLoot(m,rand=Math.random){
 if(m.qcType==='iron_golem')return [[31,3+Math.floor(rand()*3)]];
 if(m.qcType==='wither_skeleton')return [[33,1+(rand()<.35?1:0)],...(rand()<.12?[[QC_TOOL_IDS.sword[1],1]]:[])];
 if(m.qcType==='silverfish'){const r=rand();return r<.20?[]:[[31,r>=.95?2:1]];}
 if(m.qcType==='endermite')return rand()<.25?[[QC_CHORUS_FRUIT,1]]:[];
 if(qcIsSquid(m.qcType))return [[QC_TYPES[m.qcType].drop,1+Math.floor(rand()*3)]];
 if(m.qcType==='slime')return [[571,1+(rand()<.55?1:0)]];
 const burned=m.qcBurn>0||m.sunExposure>0||m.fireTicks>0;
 const freshMeat=QC_SPECIES_MEAT.get(m.kind),speciesMeat=freshMeat===undefined?0:freshMeat+Number(burned);
 if(m.kind==='rabbit'){
  const out=validItem(speciesMeat)?[[speciesMeat,1]]:[];
  if(!(m.qcBaby>0)&&rand()<.20)out.push([QC_RABBIT_FOOT,1]);
  return out;
 }
 if(m.kind==='chicken'||m.kind==='cow'){
  const item=m.kind==='chicken'?94:QC_LEATHER,meat=speciesMeat;
  return [...(validItem(meat)?[[meat,1]]:[]),[item,1+(rand()<.52?1:0)]];
 }
 if(m.kind==='pig')return validItem(speciesMeat)?[[speciesMeat,1]]:[];
 if(m.kind==='zombie'){
  const out=[[QC_ROTTEN_FLESH,1+(rand()<.45?1:0)]];
  if(m.qcIceCarrier)out.push([85,1]);
  if(rand()<.045)out.push([QC_CARROT,1]);if(rand()<.035)out.push([31,1]);
  if(qcIsDrowned(m)){
   if(rand()<.12)out.push([QC_NAUTILUS_SHELL,1]);
  }
  out.push(...qcUndeadGearLoot(m,rand));return out;
 }
 if(m.kind==='skeleton')return [...(validItem(m.drop)?[[m.drop,1]]:[]),...qcUndeadGearLoot(m,rand)];
 if(m.qcType==='zoglin')return [[QC_ROTTEN_FLESH,1+(rand()<.45?1:0)]];
 if(m.qcType==='zombified_piglin'){
  const out=[[QC_ROTTEN_FLESH,1+(rand()<.45?1:0)]];
  if(rand()<.31)out.push([305,1]);else if(rand()<.24)out.push([32,1]);
  return out;
 }
 if(m.qcType==='piglin'){
  const out=rand()<.42?[[32,1]]:[];
  if(m.qcSword&&rand()<.26)out.push([qcGoldenSword(),1]);
  return out;
 }
 if(m.creeper||m.kind==='creeper')return [[98,1+(rand()<.4?1:0)]];
 if(m.qcType==='ghast')return [[QC_GHAST_TEAR,1],[98,1+(rand()<.4?1:0)]];
 if(m.fish)return [[burned?QC_COOKED_FISH:QC_RAW_FISH,1]];
 if(burned&&QC_COOKABLE_MOBS.has(m.kind)){
  const out=[[105,m.kind==='hoglin'?2:1]];
  if(m.kind==='sheep'&&!m.sheared&&validItem(m.drop))out.push([m.drop,1]);
  return out;
 }
 if(m.qcType==='hoglin')return [[17,2+(rand()<.45?1:0)]];
 if(m.kind==='sheep'&&m.sheared)return [[17,1]];
 if(validItem(m.drop))return [[m.drop,1]];
 return [];
}
let qcDarkNoise=0,qcWardenCooldown=0;
function qcNearSiftGate(x,y,z){
 if(!qcStructuresEnabled())return false;
 const [gx,gy,gz]=qcGateSite('sift');
 return Math.abs(gy-y)<=6&&Math.hypot(gx+.5-x,gz+.5-z)<=12;
}
function qcInDarkAt(x,y,z){
 return qcMobDim()==='overworld'&&qcNearSiftGate(x,y,z)&&typeof qcCaveAt==='function'&&inside(Math.floor(x),Math.floor(y),Math.floor(z))&&qcCaveAt(Math.floor(x),Math.floor(y),Math.floor(z))==='Dark';
}
function qcDarkVibration(volume){
 if(gameMode!=='survival'||P.hp<=0||qc15Peaceful())return;
 for(const m of mobs)if(m.qcType==='warden'&&!m.dead&&m.hp>0&&Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z)<=15){
  m.qcQuiet=0;m.anger=Math.max(8,m.anger||0);
 }
 if(qcInDarkAt(P.x,P.y,P.z))qcDarkNoise=Math.min(9,qcDarkNoise+volume);
}
function qcAdvanceDarkVibrations(dt){
 qcWardenCooldown=Math.max(0,qcWardenCooldown-dt);
 const speed=Math.hypot(P.vx||0,P.vz||0);
 for(let i=mobs.length-1;i>=0;i--){
  const m=mobs[i];if(m.qcType!=='warden'||m.dead||m.hp<=0)continue;
  const hearing=gameMode==='survival'&&P.hp>0&&P.ground&&playerHeight()>1.71&&speed>.45&&Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z)<=15;
  m.qcQuiet=hearing?0:(m.qcQuiet||0)+dt;
  if(m.qcQuiet<60)continue;
  spawnParticles(m.x-.5,m.y+.2,m.z-.5,'#315d6a',6);
  qcRestoreMobTint(m);disposeMesh(m.mesh);mobs.splice(i,1);dirty=true;
 }
 if(P.ground&&playerHeight()>1.71&&speed>.45)qcDarkVibration(Math.min(speed,8)*dt*.74);
 else qcDarkNoise=Math.max(0,qcDarkNoise-dt*.85);
 if(gameMode!=='survival'||P.hp<=0||qc15Peaceful()||gamerules.doMobSpawning===false||!qcInDarkAt(P.x,P.y,P.z)){qcDarkNoise=0;return}
 if(qcWardenCooldown||qcDarkNoise<4.5||mobs.some(m=>m.qcType==='warden'&&m.hp>0&&!(m.dead>0)))return;
 const [ox,oy,oz]=[P.x,P.y,P.z];
 for(let i=0;i<41;i++){
  const a=i*2.39996,r=4+(i%7)*.6,x=Math.floor(ox+Math.cos(a)*r),z=Math.floor(oz+Math.sin(a)*r);
  const y0=Math.floor(oy);let best=Infinity,spot;
  for(let y=Math.max(2,y0-6);y<=Math.min(H-4,y0+6);y++){
   if(Math.abs(y-y0)>=best||!qcInDarkAt(x,y,z)||!qcSolid(get(x,y-1,z)))continue;
   if(![0,1,2].every(h=>{const id=get(x,y+h,z);return !qcSolid(id)&&!isWater(id)&&!isLava(id)}))continue;
   best=Math.abs(y-y0);spot=[x+.5,y,z+.5];
  }
  if(spot&&qcNaturalMobClear(...spot)){
   const w=qcAddMob('warden',spot,{naturalSpawn:true});if(!w)break;
   w.anger=12;qcDarkNoise=0;qcWardenCooldown=26;
   spawnParticles(w.x-.5,w.y+.45,w.z-.5,'#315d6a',8);sfx('hiss');
   addChat(qcMobLang('The Warden heard you.','Варден тебя услышал.','Варден тебе почув.','El Warden te oyó.'));
   return;
  }
 }
 // A narrow tunnel may have no legal spawn. Try again on the next louder action.
 qcDarkNoise=3.6;qcWardenCooldown=1.5;
}
function qcPiglinGold(m){
 let best=10,b=null;
 for(const d of drops){
  if(d.id!==32||d.count<=0||Math.abs(d.y-m.y-.45)>2.5)continue;
  const dd=Math.hypot(d.x-m.x,d.z-m.z);if(dd<best){best=dd;b=d}
 }
 return b;
}
const QC_GOLD_ARMOR=[484,485,486,487],QC_GOLD_ARMOR_COST=[5,8,7,4];
const qcArmorSlot=id=>QC_GEAR_ARMOR.get(id)?.slot??-1;
for(const [i,id] of QC_GOLD_ARMOR.entries()){
 const labels=[
  ['🪖','Golden Helmet','Золотой шлем','Золотий шолом','Casco de oro'],
  ['👕','Golden Chestplate','Золотой нагрудник','Золотий нагрудник','Peto de oro'],
  ['👖','Golden Leggings','Золотые поножи','Золоті поножі','Grebas de oro'],
  ['🥾','Golden Boots','Золотые ботинки','Золоті чоботи','Botas de oro']
 ][i];
 const [ico,en,ru,uk,es]=labels;ITEM_EMOJI[id]=ico;
 for(const [l,name] of Object.entries({en,ru,uk,es}))if(I18N[l])I18N[l].items[id]=name;
}
function qcPiglinHasGold(){return QC_GOLD_ARMOR.some(id=>Boolean(P.armor?.[id]))}
function qcEquipArmor(id){if(typeof qc15Action==='function'&&qc15Action('equip',{id}))return false;if(!qcArmorEquip(id))return false;sfx('craft');return true;}
function qcMobProvoke(m,seconds=16,player){
 if(m?.qcType==='iron_golem'){qcGolemProvoke(m,seconds,player);return;}
 if(m?.qcType==='goat'){
  if(!m.dead&&m.hp>0&&m.qcBaby<=0&&gameMode==='survival'&&!m.qcRamTime&&!m.qcRamWind&&!m.qcRamCooldown){
   m.qcRamWind=.64;sfx('mob',m);
  }
  return;
 }
 if(m?.qcType==='bee')qcAngerBees([m.x-.5,m.y-.5,m.z-.5],6);
 if(!m?.qcType||m.qcType==='enderman')return;
 m.anger=Math.max(m.anger||0,seconds);
 if(m.qcType==='warden')m.qcQuiet=0;
 if(m.qcType==='piglin'||m.qcType==='zombified_piglin'){
  for(const o of mobs)if(o.qcType===m.qcType&&Math.hypot(o.x-m.x,o.y-m.y,o.z-m.z)<9){
   o.anger=Math.max(o.anger||0,seconds*.82);o.qcProvoked=Math.max(o.qcProvoked||0,seconds*.75);
  }
 }
}
function qcNativeNether(type,pos,radius=13,siteY){
 const [ox,oy,oz]=pos;let spot;
 for(let n=0;n<35;n++){
  const a=(Math.random()+n)*2.39996,r=Math.random()*radius,x=ox+Math.cos(a)*r,z=oz+Math.sin(a)*r;
  if(type==='hoglin'&&qcDimensionBiome(x|0,z|0)!=='Crimson Forest')continue;
  spot=qcMobSpot(x,z,Math.ceil(QC_TYPES[type].h),siteY??oy,4);if(!spot)continue;
  if(type==='hoglin'&&qcDimensionBiome(spot[0]|0,spot[2]|0)!=='Crimson Forest'||
     type==='magma_cube'&&qcDimensionBiome(spot[0]|0,spot[2]|0)!=='Basalt Deltas'){spot=null;continue}
  if(type==='ghast'){
   const [px,py,pz]=spot,up=Math.min(H-7,py+6);
   if(up<=py+2||[-1,0,1].some(dx=>[-1,0,1].some(dz=>[0,1,2].some(dy=>qcSolid(get((px+dx)|0,up+dy,(pz+dz)|0)))))){spot=null;continue}
   spot=[px,up,pz];
  }
  if(!mobs.some(m=>m.qcType===type&&Math.hypot(m.x-spot[0],m.y-spot[1],m.z-spot[2])<2)){
   const mob=qcAddMob(type,spot,{naturalSpawn:true});if(mob)return mob;
  }
 }
 return null;
}
const QC_WITHER_SKELETON_BIOMES=new Set(['Soul Sand Valley','Nether Wastes']);
function qcSpawnWitherSkeleton(fortress,rand=Math.random){
 if(qcMobDim()!=='nether'||qc15Peaceful()||gamerules.doMobSpawning===false)return null;
 if(fortress&&!qcStructuresEnabled())return null;
 const [cx,y,cz]=fortress?qcDimensionSpawn('blaze'):[P.x,P.y,P.z];
 for(let i=0;i<16;i++){
  const a=rand()*Math.PI*2,r=fortress?rand()*6:7+rand()*15;
  const x=Math.floor(cx+Math.cos(a)*r)+.5,z=Math.floor(cz+Math.sin(a)*r)+.5;
  if(x<2||z<2||x>N-2||z>N-2)continue;
  const p=fortress?[x,y,z]:qcMobSpot(x,z,3,y,4);
  if(!p||!qcNaturalMobClear(...p)||!qcTallMobSpace('wither_skeleton',...p))continue;
  if(fortress?get(Math.floor(p[0]),p[1]-1,Math.floor(p[2]))!==245:!QC_WITHER_SKELETON_BIOMES.has(qcDimensionBiome(Math.floor(p[0]),Math.floor(p[2]))))continue;
  const m=qcAddMob('wither_skeleton',p,{naturalSpawn:true});if(m)return m;
 }
 return null;
}
function qcExtraNetherSpawn(){
 const find=t=>typeof qcDimensionSpawn==='function'?qcDimensionSpawn(t):[N/2,23,N/2];
 const bastion=find('piglin'),fort=find('blaze'),center=find('nether');
 if(mobs.filter(m=>m.qcType==='wither_skeleton'&&!m.dead).length<3)qcSpawnWitherSkeleton(true);
 if(!qcBastionMazeEnabled())for(let i=0;i<5;i++)qcNativeNether('piglin',bastion,6,bastion[1]);
 for(let i=0;i<8;i++)qcNativeNether('zombified_piglin',i<5?fort:center,i<5?9:20);
 for(let i=0;i<3;i++)qcNativeNether('ghast',center,31);
 for(let i=0;i<4;i++)qcNativeNether('hoglin',[N*.89,23,N*(.2+i*.2)],14);
 for(let i=0;i<2;i++)qcNativeNether('zoglin',[N*.37,21,N*(.42+i*.23)],13);
 for(let i=0;i<4;i++)qcNativeNether('magma_cube',[N*.50,21,N*(.22+i*.18)],9);
}

const QC_SINGER_SCORES=[[0,4,7,9,4],[2,5,9,7,2],[0,2,4,7,12],[7,4,9,7,4]];
function qcSingerSong(m,force=false){
 const distance=Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z);
 if(!force&&distance>12)return false;
 m.qcSongAt=m.phase+7+Math.random()*8;m.qcSings=.95;
 if(cfg.snd&&cfg.vol&&typeof qcChime==='function'){
  if(typeof qcStartSound==='function')qcStartSound();
  const seq=QC_SINGER_SCORES[Math.random()*QC_SINGER_SCORES.length|0],root=246.9417,
   vol=.033*cfg.vol*Math.max(.24,1-distance/16);
  for(let i=0;i<seq.length;i++){
   const hz=root*2**(seq[i]/12),offset=[0,.13,.29,.49,.68][i];
   qcChime(hz,.19+(.035*i),vol,offset,'sine');
   if(i===1||i===3)qcChime(hz*1.5,.15,vol*.20,offset+.02,'triangle');
  }
 }
 spawnParticles(m.x-.4,m.y+.8,m.z-.4,'#f5ce81',4);
 return true;
}

// Existing coat indices are retained so old axolotl saves still look the same.
const QC_AXOLOTL_COATS=[
 [0xeeb6bc,0xe58eae],[0xf1e6d4,0xfbac8c],[0xad7763,0xb56b77],[0xeccb71,0xef9e70],[0x9db3ef,0xeea5ca],
 [0x44364e,0xfbaf65,0xb46b85],[0xc8eafa,0x9e7fdf,0xefacd0]
];
function qcRollAxolotlCoat(roll=Math.random()){
 if(roll<.005)return 6; // opal, 0.5%
 if(roll<.020)return 5; // twilight, 1.5%
 if(roll<.060)return 4; // blue
 return Math.min(3,Math.floor((roll-.060)*4/.940));
}
function qcSpawnPoolAxolotls(){
 if(qcMobDim()!=='overworld'||typeof qcAxolotlPools==='undefined'||!Array.isArray(qcAxolotlPools))return;
 let n=0;
 for(const p of qcAxolotlPools){
  if(n>=12)break;
  if(!Array.isArray(p)||p.length<3||!p.slice(0,3).every(Number.isFinite))continue;
  const [x,y,z]=p,ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);
  if(!inside(ix,iy,iz)||!isWater(get(ix,iy,iz))||get(ix,iy-1,iz)!==466||typeof qcCaveAt!=='function'||qcCaveAt(ix,iy,iz)!=='Moss')continue;
  if(mobs.some(m=>m.qcType==='axolotl'&&Math.hypot(m.x-x,m.y-y,m.z-z)<6))continue;
  if(qcAddMob('axolotl',[x,y,z],{coat:qcRollAxolotlCoat(qcCaveRandom(ix,iy+4631,iz)),naturalSpawn:true}))n++;
 }
}
function qcSquidWet(x,y,z){return isWater(get(Math.floor(x),Math.floor(y),Math.floor(z)))}
function qcSquidVolume(x,y,z){
 return qcSquidWet(x,y+.17,z)&&qcSquidWet(x,y+.87,z)&&
  qcSquidWet(x-.24,y+.54,z)&&qcSquidWet(x+.24,y+.54,z)&&
  qcSquidWet(x,y+.54,z-.24)&&qcSquidWet(x,y+.54,z+.24);
}
function qcStepOceanSquids(){
 const natural=mobs.filter(m=>m.qcType==='squid'&&!m.placedEgg&&!m.qcName&&!m.qcPortalSaved);
 let count=0;
 for(const m of natural){
  if(Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z)<=48){if(!m.dead)count++;continue}
  qcRestoreMobTint(m);disposeMesh(m.mesh);mobs.splice(mobs.indexOf(m),1);
 }
 if(gameMode==='spectator'||worldConfig.type==='flat'||count>=4)return;
 const turn=Math.random()*Math.PI*2;
 for(let i=0;i<22;i++){
  const angle=turn+i*2.39996,dist=5+i*1.08;
  const x=Math.floor(P.x+Math.sin(angle)*dist),z=Math.floor(P.z+Math.cos(angle)*dist);
  if(x<1||x>=N-1||z<1||z>=N-1||!qcIsOceanBiome(getBiome(x,z)))continue;
  // Require a real water column open to the surface, not a flooded cave.
  const top=17.9;if(!qcSquidWet(x+.5,17.75,z+.5))continue;
  for(let y=top-.95;y>=top-7;y-=1){
   if(!qcSquidWet(x+.5,y+.7,z+.5))break;
   const p=[x+.5,y,z+.5];
   if(Math.abs(P.y-y)>29||!qcSquidVolume(...p)||!qcSquidWet(x+.5,y-.45,z+.5))continue;
   if(mobs.some(m=>m.qcType==='squid'&&!m.dead&&Math.hypot(m.x-p[0],m.y-p[1],m.z-p[2])<3))continue;
   if(qcAddMob('squid',p,{naturalSpawn:true}))return;
  }
 }
}
function qcStepLushSquids(){
 if(gameMode==='spectator'||worldConfig.type==='flat'||qcMobDim()!=='overworld')return;
 const natural=mobs.filter(m=>m.qcType==='glow_squid'&&!m.placedEgg&&!m.qcName&&!m.qcPortalSaved);
 let count=0;
 for(const m of natural){
  if(Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z)<=36){if(!m.dead)count++;continue}
  qcRestoreMobTint(m);disposeMesh(m.mesh);mobs.splice(mobs.indexOf(m),1);
 }
 if(count>=3)return;
 for(const [sx,sy,sz] of qcAxolotlPools){
  const x=Math.floor(sx),y=Math.floor(sy),z=Math.floor(sz);
  const dist=Math.hypot(P.x-sx,P.y-(y+.05),P.z-sz);
  if(dist<2||dist>27||get(x,y-1,z)!==QC_CLAY||qcCaveAt(x,y,z)!=='Moss'||!qcSquidVolume(sx,y+.05,sz))continue;
  if(mobs.some(m=>!m.dead&&(m.qcType==='glow_squid'&&Math.hypot(m.x-sx,m.y-y,m.z-sz)<6||Math.hypot(m.x-sx,m.y-y,m.z-sz)<.64)))continue;
  if(qcAddMob('glow_squid',[sx,y+.05,sz],{naturalSpawn:true}))return;
 }
}
function qcSwimSquid(m,dt){
 const wet=qcSquidWet(m.x,m.y+.47,m.z);
 if(wet){
  m.qcDry=0;m.vy=0;
  if(m.wander<=0){
   m.wander=1.1+Math.random()*2.6;m.qcSquidTurning=false;
   const u=Math.hypot(m.x-m.home[0],m.z-m.home[2]);
   m.qcSquidHeading=u>11?Math.atan2(m.home[0]-m.x,m.home[2]-m.z):(m.yaw+(Math.random()-.5)*3.2);
   m.qcSquidDive=(Math.random()-.5)*.54;
  }
  const angle=(m.qcSquidHeading??m.yaw)-m.yaw;
  m.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*3.9);
  const speed=QC_TYPES[m.qcType].s*(.78+.22*Math.sin(m.phase*5.6));
  const x=m.x+Math.sin(m.yaw)*speed*dt,z=m.z+Math.cos(m.yaw)*speed*dt;
  const y=m.y+(m.qcSquidDive||0)*dt;
  const safe=(a,b,c)=>qcSquidVolume(a,b,c)||
    (!qcSquidVolume(m.x,m.y,m.z)&&qcSquidWet(a,b+.47,c)&&!qcSolid(get(Math.floor(a),Math.floor(b+.94),Math.floor(c))));
  if(safe(x,m.y,z)){m.x=x;m.z=z;m.qcSquidTurning=false}
  else if(!m.qcSquidTurning){m.qcSquidHeading=m.yaw+Math.PI*.81;m.wander=.85;m.qcSquidTurning=true}
  else if(m.wander<=.05)m.wander=0;
  if(safe(m.x,y,m.z))m.y=y;
  else m.qcSquidDive=-(m.qcSquidDive||0);
 }else{
  m.qcDry=(m.qcDry||0)+dt;m.vy=Math.max(-8,m.vy-15*dt);
  const ny=m.y+m.vy*dt,ground=Math.floor(ny-.013);
  if(qcSolid(get(Math.floor(m.x),ground,Math.floor(m.z)))){m.vy=0;m.y=ground+1}
  else m.y=ny;
  if(m.qcDry>=3){m.qcDry-=1;m.hp-=qcMitigateDamage(m,2);qcMarkMobHurt(m,.24);if(m.placedEgg||m.qcName||m.qcPortalSaved)dirty=true}
  if(m.hp<=0||m.y<MIN_Y+1){m.hp=0;m.dead=.45}
 }
 m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
 m.mesh.rotation.x=wet?Math.sin(m.phase*2.8)*.075:.12;
 for(const pivot of m.mesh.children){
  const arm=pivot.children[0],i=arm?.userData.qcSquidArm;if(i===undefined)continue;
  arm.rotation.x=-.42-Math.sin(m.phase*(wet?5.6:8)+i*.48)*(wet?.31:.46);
 }
}

function qcSwimAxolotl(m,dt){
 const wet=(x,y,z)=>isWater(get(Math.floor(x),Math.floor(y),Math.floor(z)));
 if(wet(m.x,m.y,m.z)){
  m.vy=0;m.qcDry=0;
  if(m.wander<=0){m.wander=1.25+Math.random()*1.8;m.yaw+=(Math.random()-.52)*2.65}
  const sx=Math.sin(m.yaw)*.89*dt,sz=Math.cos(m.yaw)*.89*dt;
  if(wet(m.x+sx,m.y,m.z+sz)){m.x+=sx;m.z+=sz}
  else{m.wander=0;m.yaw+=Math.PI*.73}
  const ny=m.y+Math.sin(m.phase*3)*dt*.11;if(wet(m.x,ny,m.z))m.y=ny;
 }else{
  m.qcDry=(m.qcDry||0)+dt;m.vy=Math.max(-8,m.vy-dt*15);
  const ny=m.y+m.vy*dt,ground=Math.floor(ny-.09);
  if(qcSolid(get(m.x|0,ground,m.z|0))){m.vy=0;m.y=ground+1.09}else m.y=ny;
  if(m.qcDry>20||m.y<MIN_Y+1){m.dead=.45;m.hp=0}
 }
 for(const t of m.mesh.children)if(t.userData.qcFin)t.rotation.y=Math.sin(m.phase*(m.qcDry?7:11))*.42;
 m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;m.mesh.rotation.z=0;
}

const qcXpOrbs=[],qcMobShots=[],qcSkulls=[],qcCrystals=[];
let qcMobXp=0,qcMobTimer=0,qcWaterRespawnDelay=0;
const qcXpGeo=new THREE.OctahedronGeometry(.10),qcXpMat=new THREE.MeshBasicMaterial({color:0x9eff37}),qcShotGeo=new THREE.SphereGeometry(.14,6,4);
function qcPiece(g,s,p,color){
 const m=new THREE.Mesh(new THREE.BoxGeometry(...s),new THREE.MeshBasicMaterial({color}));
 m.position.set(...p);m.userData.base=new THREE.Color(color);g.add(m);return m;
}
const QC_RABBIT_COATS=[0x976747,0xd1a775,0xf1f3ec,0x3c3736,0xc8b6a7,0x23232c],QC_RABBIT_BLUE_EYES=5;
function qcMakeMob(type,coat=0){
 if(type==='horse')return qcHorseModel(coat);
 if(type==='turtle')return qcTurtleModel(coat);
 if(type==='iron_golem')return qcGolemModel();
 if(type==='sulfur_cube')return qcSulfurCubeMesh();
 if(type==='bee'||type==='slime')return qcApiaryModel(type,coat);
 const d=QC_TYPES[type],g=new THREE.Group(),a=(s,p,c)=>qcPiece(g,s,p,c??d.c);
 if(type==='silverfish'||type==='endermite'){
  const silver=type==='silverfish',shell=silver?[0xb0b7be,0x757e88,0x9ca4ad]:[0x855590,0x453050,0x6b4776];
  const count=silver?4:3;
  for(let i=0;i<count;i++){
   const z=.14-i*.128,y=.14-(i===count-1?.035:0),w=(silver?.31:.32)-i*.046;
   const segment=a([w,.20-(i*.021),.143],[0,y,z],shell[i%3]);
   segment.userData.qcBugSegment=i;
   a([w*.79,.038,.11],[0,y+.097-i*.01,z],shell[0]).userData.qcBugSegment=i;
   for(const side of [-1,1]){
    const leg=a([.146,.035,.046],[side*(w*.42+.05),.082,z],shell[1]);
    leg.userData.qcBugLeg=[side,i];leg.rotation.z=side*-.42;
   }
  }
  const face=a([.255,.159,.135],[0,.177,.245],shell[1]);
  for(const side of [-1,1]){
   a([.049,.031,.015],[side*.075,.204,.319],silver?0x201c25:0xd88aff);
   a([.023,.029,.103],[side*.084,.175,.345],shell[0]).rotation.y=side*.26;
  }
  return g;
 }
 if(qcIsSquid(type)){
  const glow=type==='glow_squid';
  a([.56,.53,.55],[0,.775,0]);
  a([.57,.14,.57],[0,.61,0],glow?0x1c8b8a:0x293756);
  a([.46,.08,.45],[0,1.02,0],glow?0x42c9ad:0x425c82);
  if(glow)for(const sign of [-1,1]){
   for(const [x,y,size] of [[-.18,.89,.046],[.085,.96,.035],[.205,.81,.05],[-.06,.68,.046]]){
    a([size,size,.014],[x,y,sign*.277],0xaaffca);
    a([.014,size,size],[sign*.283,y,x],0x6eeac8);
   }
  }
  for(const side of [-1,1]){
   a([.132,.122,.022],[side*.157,.75,.28],0xc6dbe8);
   a([.059,.069,.023],[side*.137,.735,.293],0x202638);
  }
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4,pivot=new THREE.Group(),arm=new THREE.Group();
   pivot.position.set(Math.sin(angle)*.192,.59,Math.cos(angle)*.192);pivot.rotation.y=angle;
   arm.userData.qcSquidArm=i;pivot.add(arm);g.add(pivot);
   qcPiece(arm,[.084,.32,.091],[0,-.14,0],glow?(i%2?0x259496:0x2ab3a0):(i%2?0x3f537a:0x35456a));
   qcPiece(arm,[.071,.246,.076],[0,-.397,.012],glow?(i%2?0x7ceaab:0x42bbaf):(i%2?0x58729a:0x4a608a));
  }
  return g;
 }else if(type==='goat'){
  a([.62,.56,.91],[0,.72,-.065],0xe7ded1);
  a([.46,.55,.43],[0,.91,.43],0xeae2d6);
  a([.33,.24,.34],[0,.86,.71],0xcbbdaf);
  a([.14,.18,.14],[0,.63,.66],0xddd2c3);
  a([.20,.13,.19],[0,1,-.54],0xd6cec0).rotation.x=-.5;
  for(const n of [-1,1]){
   a([.15,.43,.16],[n*.195,.275,.21],0xd4cabd);
   a([.15,.43,.16],[n*.195,.275,-.32],0xd4cabd);
   for(const z of [-.32,.21])a([.154,.13,.17],[n*.195,.071,z],0x4f4a46);
   a([.22,.12,.14],[n*.23,1.055,.43],0xc4ad9f).rotation.z=n*.34;
   a([.074,.26,.086],[n*.135,1.245,.37],0x7e7065).rotation.x=-.36;
   a([.055,.11,.065],[n*.135,1.38,.316],0xa89a86).rotation.x=-.55;
   a([.055,.044,.02],[n*.16,1.013,.655],0x322923);
  }
  return g;
 }else if(type==='bat'){
  a([.26,.22,.30],[0,.158,-.035],0x67524a);
  a([.25,.214,.16],[0,.236,.15],0x8d6e60);
  for(const n of [-1,1]){
   a([.062,.108,.06],[n*.082,.361,.154],0x847063);
   a([.041,.035,.022],[n*.07,.25,.232],0x302626);
   const wing=new THREE.Group();g.add(wing);
   wing.position.set(n*.107,.218,.01);wing.userData.qcBatWing=n;
   qcPiece(wing,[.22,.038,.264],[n*.105,0,-.052],0x504045);
   qcPiece(wing,[.14,.032,.19],[n*.269,0,-.073],0x665258);
   qcPiece(wing,[.062,.028,.10],[n*.359,0,-.042],0x55454e);
  }
  return g;
 }else if(type==='magma_cube'){
  a([.86,.61,.86],[0,.35,0],0x351619);
  for(const [i,y] of [.13,.26,.40,.54,.68].entries()){
   const w=.92-(i%2)*.06;
   a([w,.10,w],[0,y,0],i%2===0?0x4e2220:0x2a171b).userData.qcMagmaFin=i+1;
   for(const z of [-1,1])a([.25,.032,.025],[(i%3-1)*.17,y+.045,z*w*.51],i%2?0xb44420:0xf06c30).userData.qcGlowFloor=i%2?.62:.78;
  }
  for(const x of [-.20,.20]){
   a([.15,.10,.04],[x,.44,.48],0xff7828).userData.qcGlowFloor=.8;
   a([.082,.05,.04],[x,.44,.505],0xffdf4c).userData.qcGlowFloor=.95;
  }
  return g;
 }
 if(type==='axolotl'){
  const [body,gill,spot]=QC_AXOLOTL_COATS[coat]||QC_AXOLOTL_COATS[0];
  a([.35,.20,.59],[0,.22,-.05],body);a([.42,.24,.32],[0,.26,.31],body);
  a([.18,.18,.44],[0,.24,-.48],body).userData.qcFin=1;
  a([.05,.28,.40],[0,.31,-.57],gill).userData.qcFin=1;
  for(const d of [-1,1]){
   a([.09,.09,.18],[d*.21,.15,.05],body);a([.09,.09,.18],[d*.21,.15,-.22],body);
   a([.05,.047,.026],[d*.127,.295,.481],0x302731);
   if(spot){a([.055,.012,.045],[d*.098,.325,.07],spot);a([.035,.012,.035],[d*.059,.325,-.16],spot)}
   for(const [i,angle] of [[0,-.29],[1,.38],[2,.88]])a([.18,.071,.069],[d*.294,.265+i*.063,.22-i*.053],gill).rotation.z=d*angle;
  }
 }else if(type==='singer'){
  a([.65,.45,.56],[0,.42,-.06],0xc47fa9);a([.50,.45,.44],[0,.72,.22],0xe3a8c0);
  a([.21,.12,.24],[0,.70,.46],0xf5c671);
  a([.14,.28,.13],[0,.99,.18],0xf0ce7c);
  for(const i of [-1,1]){
   a([.14,.29,.45],[i*.35,.52,-.06],0x9c67b6).rotation.z=i*.28;
   a([.10,.19,.26],[i*.14,.13,.13],0xd6ae65);
   a([.078,.082,.027],[i*.13,.77,.448],0x38293b);
   a([.135,.51,.11],[i*.20,.54,-.44],0xe4b184).rotation.z=i*.48;
  }
  a([.14,.66,.12],[0,.63,-.47],0xf6d78d);
 }else if(type==='ghast'){
  a([2.48,2.16,2.36],[0,1.82,0],0xe8e3df);
  a([.69,.18,.035],[0,1.55,1.19],0x53515a);
  for(const n of [-1,1]){
   a([.43,.19,.04],[n*.61,1.99,1.19],0x50474c);
   a([.10,.10,.045],[n*.61,1.99,1.218],0xce6164);
   a([.16,.38,.02],[n*.85,1.69,1.193],0xb0a8ad);
  }
  for(let i=0;i<9;i++){
   const x=(i%3-1)*.73,z=(Math.floor(i/3)-1)*.73,grow=.76+(i*17%5)*.15;
   const t=a([.21,grow,.22],[x,.69-grow*.19,z],i%3?0xd2cfca:0xe5e0d9);t.userData.qcTentacle=i;
  }
 }else if(type==='hoglin'||type==='zoglin'){
  const rotten=type==='zoglin',fur=rotten?0x798963:0xb4775c;
  a([1.15,.91,1.56],[0,.94,-.16],fur);a([.95,.72,.69],[0,1.04,.87],rotten?0x9aa279:0xba7b63);
  a([.48,.31,.32],[0,.94,1.27],rotten?0xb29279:0xc79172);
  a([.19,.24,1.14],[0,1.45,-.31],rotten?0x404c31:0x613a32);
  for(const n of [-1,1]){
   a([.16,.26,.21],[n*.54,1.35,.76],fur);
   a([.12,.44,.16],[n*.42,.86,1.22],0xe5ce9e).rotation.x=.36;
   a([.11,.077,.025],[n*.30,1.16,1.23],rotten?0xd1a441:0x291c19);
   for(const z of [-.62,.38])a([.25,.48,.25],[n*.40,.38,z],rotten?0x4f6348:0x794a37);
   if(rotten)a([.05,.36,.28],[n*.59,.99,-.32],0x9c806e);
  }
 }else if(type==='dragon'){
  a([1,1,2.4],[0,1.12,0]);a([.85,.65,1.05],[0,1.48,1.48]);a([.34,.27,1.7],[0,.99,-1.64],0x131122);
  for(const n of [-1,1]){
   a([.20,.10,.03],[n*.24,1.56,2.01],0xee68fe);
   const w=new THREE.Group();w.position.set(n*.46,1.48,-.13);g.add(w);w.userData.wing=n;
   qcPiece(w,[2.1,.08,1.26],[n*1.02,0,-.14],0x36314c);qcPiece(w,[1.45,.07,1.02],[n*1.76,0,-.79],0x262236);
  }
 }else if(type==='wither_skeleton'){
  a([.52,.51,.49],[0,2.69,0],0x504956);
  a([.43,.13,.43],[0,2.41,.035],0x39343f);
  a([.13,.97,.19],[0,1.78,0],0x514953);
  a([.37,.15,.21],[0,1.31,0],0x4a4149);
  for(const y of [1.66,1.89,2.12])a([.49,.105,.24],[0,y,.025],0x59515b);
  for(const side of [-1,1]){
   a([.16,1.26,.18],[side*.135,.66,0],d.c);
   a([.13,1.04,.16],[side*.32,1.80,.05],0x4a424e);
   a([.11,.084,.028],[side*.126,2.72,.253],0x191622);
  }
  const sword=new THREE.Group();g.add(sword);sword.position.set(.35,1.27,.13);sword.rotation.z=-.60;
  qcPiece(sword,[.078,.24,.087],[0,.08,0],0x5c4231);
  qcPiece(sword,[.32,.099,.11],[0,.25,0],0x57515c);
  qcPiece(sword,[.13,.63,.088],[0,.57,0],0x89848a);
  qcPiece(sword,[.048,.55,.03],[.04,.57,.044],0xb3abb1);
  g.userData.qcSword=sword;
 }else if(type==='wither'){
  a([.55,.76,.42],[0,.65,0]);a([1.68,.16,.30],[0,1.04,0]);
  for(const [x,y,s] of [[0,1.37,.57],[-.75,1.18,.44],[.75,1.18,.44]]){
   a([s,s,s],[x,y,.07]);for(const n of [-1,1])a([.09,.067,.03],[x+n*s*.2,y,.08+s*.5],0xf2ebff);
  }
 }else if(type==='blaze'){
  a([.50,.47,.48],[0,1.05,0],0xffc95a);a([.31,.66,.33],[0,.61,0]);
  for(let i=0;i<6;i++){const t=i*Math.PI/3;a([.105,.43,.10],[Math.cos(t)*.43,.55+(i%2)*.24,Math.sin(t)*.43],i%2?0xffbd42:0xe77422).userData.rod=t}
  for(const n of [-1,1])a([.09,.06,.02],[n*.12,1.09,.25],0x673716);
 }else if(type==='warden'||type==='enderman'){
  const w=type==='warden';
  a([w?.81:.37,w?1.10:.81,w?.53:.27],[0,w?1.26:1.58,0]);a([w?.55:.42,.46,.45],[0,2.23,0]);
  for(const n of [-1,1]){
   a([w?.30:.09,1.01,w?.27:.09],[n*(w?.61:.28),1.35,0]);a([w?.31:.09,w?.65:1.09,w?.32:.09],[n*(w?.23:.13),w?.41:.59,0]);
   if(w)a([.28,.12,.14],[n*.41,2.40,0],0x78c3bc);else a([.12,.05,.023],[n*.12,2.24,.24],0xde5cff).userData.qcEndermanEye=true;
  }if(w)a([.23,.45,.02],[0,1.35,.273],0x77dec8);
 }else if(type==='fox'){
  const pale=coat===4,fur=pale?0xf0ecdf:0xd9873c,dark=pale?0x88969b:0x4f352b;
  a([.42,.34,.65],[0,.38,-.08],fur);a([.36,.32,.35],[0,.50,.31],fur);
  a([.23,.14,.21],[0,.43,.53],0xf2e5cf);a([.09,.065,.013],[0,.445,.64],0x292425);
  a([.23,.23,.44],[0,.53,-.46],fur).rotation.x=-.46;
  a([.23,.24,.20],[0,.62,-.68],0xf4ece4).rotation.x=-.42;
  for(const n of [-1,1]){
   a([.10,.20,.10],[n*.13,.72,.27],fur);a([.065,.12,.022],[n*.13,.735,.325],0x92606a);
   a([.095,.042,.025],[n*.12,.54,.49],0x222433);
   for(const z of [-.26,.14])a([.115,.27,.13],[n*.137,.14,z],dark);
  }
 }else if(type==='rabbit'){
  const blue=coat===QC_RABBIT_BLUE_EYES,fur=QC_RABBIT_COATS[coat%QC_RABBIT_COATS.length],belly=blue?0x3a3b47:coat===2?0xd2dade:coat===3?0x645a57:0xe1c3a1;
  a([.37,.27,.49],[0,.23,-.06],fur);a([.27,.27,.25],[0,.36,.22],fur);a([.14,.13,.11],[0,.22,-.36],belly);
  for(const n of [-1,1]){
   a([.078,.25,.08],[n*.078,.59,.20],fur);a([.030,.175,.014],[n*.078,.61,.245],0xd89799);
   a([.067,.058,.026],[n*.096,.39,.35],blue?0x52b9ff:0x202126);
   if(blue){a([.026,.042,.01],[n*.096,.388,.366],0x152b4f);a([.012,.014,.01],[n*.088,.405,.371],0xb9eaff)}
   a([.11,.11,.18],[n*.13,.11,-.16],fur);
  }
 }else if(type==='blab'){
  a([.66,.40,.50],[0,.37,0]);a([.58,.43,.46],[0,.56,.2],0x59d0fa);
  for(const n of [-1,1]){a([.14,.25,.13],[n*.24,.79,.1]);a([.15,.18,.24],[n*.23,.12,0],0x236dcc);a([.076,.073,.025],[n*.135,.59,.433],0x142e5b)}
 }else{
  const q=makeMobMesh({kind:type,hostile:true,body:d.c,head:type==='piglin'?0xdb9b78:0xc3a58d,leg:0x554331});
  qcPiece(q,[.26,.13,.13],[0,1.48,.29],type==='piglin'?0xd38a73:0x8f935c);
  for(const n of [-1,1])qcPiece(q,[.10,.22,.15],[n*.27,1.63,0],d.c);
  if(type==='piglin'){
   const sword=new THREE.Group();q.add(sword);sword.position.set(.42,.61,.26);sword.rotation.z=-.62;
   qcPiece(sword,[.10,.24,.10],[0,.11,0],0x78562d);
   qcPiece(sword,[.35,.075,.11],[0,.25,0],0xb88231);
   qcPiece(sword,[.13,.55,.07],[0,.55,0],0xf6cd54);
   qcPiece(sword,[.055,.45,.018],[.035,.56,.04],0xffff9f);
   q.userData.qcSword=sword;
  }
  return q;
 }
 return g;
}
const QC_SULFUR_SCALE=1.32;
function qcSulfurCubeMesh(){
 const g=new THREE.Group(),gel=new THREE.Group();g.scale.setScalar(QC_SULFUR_SCALE);g.add(gel);g.userData.qcSulfurGel=gel;
 const shell=new THREE.Mesh(new THREE.BoxGeometry(.63,.63,.63),new THREE.MeshBasicMaterial({color:0xcad848,transparent:true,opacity:.27,depthWrite:false,side:THREE.FrontSide}));
 shell.position.y=.335;shell.renderOrder=2;gel.add(shell);
 const a=(s,p,c)=>qcPiece(gel,s,p,c);
 for(const y of [.024,.646])for(const d of [-.311,.311]){a([.65,.043,.042],[0,y,d],0xbb9c33);a([.042,.043,.65],[d,y,0],0xd3b945)}
 for(const x of [-.311,.311])for(const z of [-.311,.311])a([.043,.66,.043],[x,.334,z],0xd8ba3e);
 for(const x of [-.103,.103]){a([.049,.079,.018],[x,.359,.329],0x343225);a([.014,.023,.008],[x-.009,.379,.341],0xfdf3c0)}
 a([.048,.019,.018],[0,.285,.329],0x684b2c);return g;
}
function qcSulfurCargoOkay(id){return Number.isInteger(id)&&id>0&&placeable(id)&&qcSolid(id)&&!qcCreativeOnly(id)}
function qcSulfurCargoProfile(id){
 const material=(SLAB_VARIANTS.get(id)||qcStairs.get(id)||qcWalls.get(id))?.block??id;
 if(!id)return {speed:1.18,turn:7,grav:13,hop:2.25,fluid:2.8,bounce:0};
 if(qcSlipperyIce(material))return {speed:1.75,turn:1.25,grav:13,hop:1.7,fluid:.9,bounce:.16};
 if(material===QC_SLIME_BLOCK)return {speed:1.45,turn:6,grav:12,hop:3.65,fluid:.6,bounce:.79};
 if(qcHoneyMaterial(material))return {speed:.63,turn:15,grav:8,hop:.92,fluid:-.65,bounce:0};
 if(material===36||material===QC_WET_SPONGE||qcWood14FireLogs.has(material)||QC_WOOD14_VARIANTS.some(([log,planks])=>log===material||planks===material)||qcFireFuel(material)>=7)
  return {speed:1.25,turn:7,grav:10,hop:2.35,fluid:2.5,bounce:.06};
 if(loose(material))return {speed:.86,turn:9,grav:17,hop:1.38,fluid:-2.8,bounce:0};
 return {speed:.90,turn:9,grav:15,hop:1.45,fluid:-2.2,bounce:0};
}
function qcSetSulfurCargo(m,id,copy=false){
 if(m.qcCargoMesh){qcRestoreMobTint(m);m.qcCargoMesh.removeFromParent();disposeMesh(m.qcCargoMesh);m.qcCargoMesh=null}
 m.qcCargo=id;m.qcCargoCopy=!!id&&copy;m.qcCargoProfile=qcSulfurCargoProfile(id);
 if(id){
  const v=qcHeldVoxel(id,true);v.traverse(part=>{if(qcItemAtlasMaterials.has(part.material))part.material=part.material.clone()});v.scale.setScalar(1.55);v.position.y=.333;v.rotation.set(0,.23,0);
  m.mesh.userData.qcSulfurGel.add(v);m.qcCargoMesh=v;
 }
}
function qcInitSulfurCube(m,s){
 let hp=m.hp;
 Object.defineProperty(m,'hp',{enumerable:true,configurable:true,get:()=>hp,set:value=>{if(!m.qcCargo||value>=hp)hp=value}});
 qcSetSulfurCargo(m,qcSulfurCargoOkay(s.cargo)?s.cargo:0,s.cargoCopy===true);
}
function qcSulfurInteract(id){
 if(gameMode==='spectator')return false;
 if(id&&!qcSulfurCargoOkay(id))return false;
 const m=aimMob(Math.min(4,ray()?.dist??4));
 if(m?.qcType!=='sulfur_cube'||m.dead||m.hp<=0)return false;
 if(m.qcCargo){
  const old=m.qcCargo,copy=m.qcCargoCopy;qcSetSulfurCargo(m,0);
  if(!copy)giveToHotbar(old,1);
 }else if(id){
  if(gameMode==='survival'&&!(P.inv[id]>0))return true;
  qcMobConsume(id);qcSetSulfurCargo(m,id,gameMode==='creative');
 }else return true;
 dirty=true;save();sfx('plc');haptic();return true;
}
function qcSulfurCubeSpace(x,y,z,age=1){
 const r=.327*QC_SULFUR_SCALE*age,h=.655*QC_SULFUR_SCALE*age;
 if(x-r<0||z-r<0||x+r>=N||z+r>=N||y<MIN_Y+.02||y>H+12)return false;
 for(let a=Math.floor(x-r);a<=Math.floor(x+r);a++)for(let b=Math.floor(y);b<=Math.floor(y+h);b++)for(let c=Math.floor(z-r);c<=Math.floor(z+r);c++){
  const block=get(a,b,c);if(!qcSolid(block)&&block!==QC_CHORUS_FLOWER)continue;
  if(boxes(a,b,c,block).some(q=>x+r>a+q[0]/16&&x-r<a+q[3]/16&&y+h>b+q[1]/16&&y<b+q[4]/16&&z+r>c+q[2]/16&&z-r<c+q[5]/16))return false;
 }
 return true;
}
function qcStepSulfurCube(m,dt){
 const p=m.qcCargoProfile,age=qcMobAgeScale(m),ground=!qcSulfurCubeSpace(m.x,m.y-.065,m.z,age);
 const x=Math.floor(m.x),z=Math.floor(m.z),y=Math.floor(m.y+.29*QC_SULFUR_SCALE*age);
 const wet=isWater(get(x,y,z)),surface=wet?y+waterHeight(x,y,z)/16:0;
 m.qcSwimHop=Math.max(0,(m.qcSwimHop||0)-dt);m.qcSwimLaunch=Math.max(0,(m.qcSwimLaunch||0)-dt);
 if(wet&&p.fluid>0&&!m.qcSwimHop&&!isWater(get(x,y+1,z))&&m.y>=surface-.61&&qcSulfurCubeSpace(m.x,m.y+.43,m.z,age)){
  const bank=[[0,1],[1,0],[0,-1],[-1,0]].map(([a,b])=>{
   const nx=m.x+a*.90,nz=m.z+b*.90;
   if(isWater(get(Math.floor(nx),y,Math.floor(nz)))||qcSulfurCubeSpace(nx,m.y,nz,age)||!qcSulfurCubeSpace(nx,surface+.08,nz,age))return null;
   return Math.atan2(a,b);
  }).find(a=>a!==null);
  if(bank!==undefined){m.yaw=bank;m.wander=Math.max(m.wander,1.65);m.qcSwimLaunch=.72;m.vx=Math.sin(bank)*2.7;m.vz=Math.cos(bank)*2.7}
  m.vy=Math.max(m.vy,bank!==undefined?5.2:4.1);m.qcSwimHop=bank!==undefined?1.45:2.2;
 }
 if(m.wander<=0){
  m.wander=1.55+Math.random()*2.3;m.yaw+=Math.random()*2.9-1.45;
  if(ground&&!wet)m.vy=Math.max(m.vy,p.hop);
 }
 const leaping=m.qcSwimLaunch>0,steer=leaping||m.wander>1?1:0,rate=1-Math.exp(-p.turn*dt),speed=leaping?2.7:p.speed;
 m.vx+=(Math.sin(m.yaw)*speed*steer-m.vx)*rate;m.vz+=(Math.cos(m.yaw)*speed*steer-m.vz)*rate;
 if(!wet&&ground&&p.bounce>.65&&m.vy<-.4)m.vy=Math.min(6,-m.vy*p.bounce);
 if(wet)m.vy+=(p.fluid-m.vy)*(1-Math.exp(-7*dt));else m.vy=Math.max(-12,m.vy-p.grav*dt);
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(m.vx),Math.abs(m.vz),Math.abs(m.vy))*dt/.15));
 for(let n=0;n<steps;n++){
  const dd=dt/steps,nx=m.x+m.vx*dd,nz=m.z+m.vz*dd,ny=m.y+m.vy*dd;
  if(qcSulfurCubeSpace(nx,m.y,m.z,age))m.x=nx;else if(!leaping){m.vx*=p.turn<2?-.57:0;m.wander=Math.min(m.wander,.25)}
  if(qcSulfurCubeSpace(m.x,m.y,nz,age))m.z=nz;else if(!leaping){m.vz*=p.turn<2?-.57:0;m.wander=Math.min(m.wander,.25)}
  if(qcSulfurCubeSpace(m.x,ny,m.z,age))m.y=ny;
  else if(m.vy<-.85&&p.bounce>.65)m.vy=Math.min(6,-m.vy*p.bounce);else m.vy=0;
 }
 m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
 const gel=m.mesh.userData.qcSulfurGel;
 const stretch=reducedMotion.matches?0:clamp(m.vy*.022,-.13,.16,0);
 gel.scale.set(1-stretch*.36,1+stretch,1-stretch*.36);
}
function qcSulfurCubeSpawnSite(x,y,z){
 if(qcCaveAt(x,y,z)!=='Sulfur'||hasSky(x,y,z)||!qcSolid(get(x,y-1,z)))return false;
 const id=get(x,y,z);if(isWater(id)||isLava(id)||qcIsFire(id))return false;
 return qcSulfurCubeSpace(x+.5,y,z+.5);
}
function qcStepSulfurCubes(rand=Math.random){
 if(qcMobDim()!=='overworld'||worldConfig.type==='flat')return;
 const row=mobs.filter(m=>m.qcType==='sulfur_cube'&&!m.dead);
 for(const m of row)if(!m.placedEgg&&!m.qcPortalSaved&&!m.qcName&&!m.qcCargo&&!qcLeads.has(m)&&Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z)>42){
  disposeMesh(m.mesh);mobs.splice(mobs.indexOf(m),1);
 }
 if(row.filter(m=>Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z)<25).length>=3||mobs.filter(m=>m.qcType==='sulfur_cube').length>=12)return;
 if(hasSky(Math.floor(P.x),Math.floor(P.y+1),Math.floor(P.z)))return;
 for(let i=0;i<14;i++){
  const angle=rand()*2*Math.PI,r=5+rand()*15,x=Math.floor(P.x+Math.cos(angle)*r),z=Math.floor(P.z+Math.sin(angle)*r);
  if(x<1||z<1||x>=N-1||z>=N-1)continue;
  for(let j=0;j<15;j++){
   const y=Math.floor(P.y)+(j%2?1:-1)*Math.ceil(j/2);
   if(y<=MIN_Y||y>=H-1||!qcSulfurCubeSpawnSite(x,y,z)||row.some(m=>Math.hypot(m.x-x-.5,m.y-y,m.z-z-.5)<4))continue;
   if(qcAddMob('sulfur_cube',[x+.5,y,z+.5],{naturalSpawn:true}))return true;
  }
 }
}
function qcAddMob(type,p,s={}){
 const def=QC_TYPES[type];if(!def||def.hostile&&type!=='bee'&&qc15Peaceful()||!Array.isArray(p)||p.length<3||!p.slice(0,3).every(Number.isFinite))return null;
 const [x,y,z]=p;
 if(s.naturalSpawn&&!s.blockSpawner&&!qcNaturalMobClear(x,y,z))return null;
 if(type==='wither_skeleton'&&!qcTallMobSpace(type,x,y,z))return null;
 if(x<.35||x>N-.35||z<.35||z>N-.35||y<MIN_Y||y>H+30)return null;
 const live=mobs.filter(m=>m.qcType&&!m.dead&&m.hp>0),manual=!s.naturalSpawn&&(s.egg||s.placedEgg||s.portal||s.hp!==undefined);
 if(live.length>=QC_SPECIAL_TOTAL_LIMIT||!manual&&live.filter(m=>!m.placedEgg&&!m.qcName&&!m.qcPortalSaved).length>=48)return null;
 const maxCoat=(type==='axolotl'?QC_AXOLOTL_COATS.length:type==='rabbit'?QC_RABBIT_COATS.length:5)-1;
 const coat=Number.isInteger(s.coat)?Math.max(0,Math.min(maxCoat,s.coat)):
  type==='axolotl'?qcRollAxolotlCoat():Math.random()*(maxCoat+1)|0;
 const mesh=qcMakeMob(type,coat);mesh.position.set(x,y,z);scene.add(mesh);
 const m={mesh,kind:type,qcType:type,x,y,z,vx:0,vy:0,vz:0,yaw:clamp(s.yaw,-1e9,1e9,Math.random()*6.28),hp:clamp(s.hp,1,def.hp,def.hp),coat,qcSword:mesh.userData.qcSword||null,hostile:!!def.hostile,drop:def.drop,cd:0,phase:0,wander:0,anger:0,home:[x,y,z],tame:s.tame===true,qcSitting:type==='blab'&&s.tame===true&&s.sitting===true,placedEgg:s.egg||0,qcPortalSaved:s.portal===true,qcBastionGuard:type==='piglin'&&s.bastionGuard===true,pet:0};
 qcMountApplyGear(m,s);
 if(type==='iron_golem')m.qcGolemHome=qcGolemHome(s.qcGolemHome);
 if(type==='warden')m.qcQuiet=clamp(s.qcQuiet,0,59.999,0);
 if(type==='sulfur_cube')qcInitSulfurCube(m,s);
 qcLoadElixirState(m,s?.elixirs,QC_MOB_ELIXIRS);mobs.push(m);if(type==='bat')qcRenderMobTint(m);qcRestoreBreedState(m,s,type!=='iron_golem'&&(!QC_SCRIPTED_ADULT.has(type)||!!s.egg)&&s.hp===undefined);if(type==='blab')qcPoseBlab(m);if((type==='iron_golem'||type==='horse')&&qcCleanTag(s.name))qcSetMobName(m,s.name);return m;
}
const qcSolid=id=>!soft(id)&&!OPEN_GATE.has(id);
function qcMobSpot(x,z,h=2,yHint,range=10){
 for(let i=0;i<36;i++){
  const t=i*2.39,r=i?rFor(i,range):0,xx=Math.floor(x+Math.cos(t)*r),zz=Math.floor(z+Math.sin(t)*r);
  if(xx<2||zz<2||xx>N-3||zz>N-3)continue;
  const lo=Math.max(MIN_Y+2,yHint===undefined?MIN_Y+2:Math.floor(yHint-9)),hi=Math.min(H-h-2,yHint===undefined?H-h-2:Math.floor(yHint+9));
  const ys=Array.from({length:Math.max(0,hi-lo+1)},(_,i)=>hi-i);
  if(yHint!==undefined)ys.sort((a,b)=>Math.abs(a-yHint)-Math.abs(b-yHint));
  for(const y of ys){
   const below=get(xx,y-1,zz);if(!qcSolid(below)||below===11)continue;
   let ok=true;for(let k=0;k<h;k++){const b=get(xx,y+k,zz);if(qcSolid(b)||isWater(b)||isLava(b)){ok=false;break}}
   if(ok)return[xx+.5,y,zz+.5];
  }
 }
 return null;
}
const rFor=(i,range)=>1+(i/35)*range;
function qcRegional(type,x,z,r=10,y){const spot=qcMobSpot(x,z,Math.ceil(QC_TYPES[type].h),y,r);return spot?qcAddMob(type,spot,{naturalSpawn:true}):null}
function qcXPUI(){
 const e=$('qc-xp');if(!e)return;e.textContent=qcMobLang('XP','Опыт','Досвід','EXP')+' '+qcMobXp+' · '+qcMobLang('Lvl','Ур.','Рів.','Nv.')+' '+Math.floor(Math.sqrt(qcMobXp/7));
 e.classList.toggle('hide',gameMode!=='survival');
}
function qcDropXp(x,y,z,count,shared=false){
 const n=Math.max(1,Math.min(18,Math.ceil(count/4)));let extra=count%n;
 for(let i=0;i<n&&qcXpOrbs.length<150;i++){
  const mesh=new THREE.Mesh(qcXpGeo,qcXpMat);scene.add(mesh);mesh.position.set(x+(Math.random()-.5)*1.4,y+.55,z+(Math.random()-.5)*1.4);
  qcXpOrbs.push({mesh,count:Math.floor(count/n)+(extra-->0?1:0),vy:1+Math.random()*2,age:0,shared});
 }
}
function qcStepXp(dt){
 for(let i=qcXpOrbs.length-1;i>=0;i--){
  const o=qcXpOrbs[i],p=o.mesh.position;o.age+=dt;
  let dx=P.x-p.x,dy=P.y+.6-p.y,dz=P.z-p.z,d=gameMode==='survival'&&P.hp>0?Math.hypot(dx,dy,dz):Infinity,guest=null,guestId=null;
  if(o.shared&&qc15Room?.host&&qc15Room.ready&&qc15Room.dim===qcDimName&&o.age>.26){
   for(const {id,ready} of qc15Roster){
    const a=ready&&qc15Room.accounts.get(id),mode=a&&qc15AccountMode(a);
    if(!a?.p||a.hp<=0||a.bed||mode!=='survival'&&mode!=='adventure')continue;
    const [x,y,z]=a.p,q=Math.hypot(x-p.x,y+.6-p.y,z-p.z);
    if(q<Math.min(3,d)){guest=a;guestId=id;dx=x-p.x;dy=y+.6-p.y;dz=z-p.z;d=q}
   }
  }
  const pickup=d<.64&&o.age>.26;
  if(pickup||o.age>160||p.y<MIN_Y){
   if(pickup){
    if(guest){qc15WithPlayer(guest,()=>qcAwardXP(o.count));qc15SendInventory(guestId,guest)}
    else{qcAwardXP(o.count);sfx('click')}
   }
   scene.remove(o.mesh);qcXpOrbs.splice(i,1);continue;
  }
  if(d<3&&o.age>.3){const k=Math.min(.4,dt*6);p.x+=dx*k;p.y+=dy*k;p.z+=dz*k}
  else{o.vy=Math.max(-5,o.vy-dt*10);const ny=p.y+o.vy*dt;if(o.vy<0&&qcSolid(get(p.x|0,Math.floor(ny-.14),p.z|0))){p.y=Math.floor(ny-.14)+1.14;o.vy=0}else p.y=ny}
  o.mesh.rotation.y+=dt*3;
 }
}
function qcMobSave(){return {qcVillagers:qcVillageSave(),qcMountsVersion:1,qcGolemCooldowns:qcGolemCooldowns.map(row=>({p:row.p.slice(),t:row.t})),qcBastionGarrison:qcMobDim()==='nether'&&qcBastionMazeEnabled()?true:undefined,qcXp:qcMobXp,qcBossFlags:{...qcBossFlag},qcSpecialMobs:mobs.filter(m=>m.qcType&&m.qcType!=='villager'&&m.qcType!=='zombie-villager'&&!m.dead&&m.hp>0&&!qcBreedFood(m.kind)&&(m.kind==='horse'||m.qcBaby>0||m.tame||m.placedEgg||qcLeads.has(m)||qcTransportMobSeat(m)||m.qcPortalSaved||m.qcBastionGuard||m.qcType==='wither'||m.qcType==='dragon'||m.qcType==='warden'||m.qcType==='axolotl'||m.qcType==='iron_golem'||m.qcType==='sulfur_cube'&&m.qcCargo)).map(m=>({type:m.qcType,p:[m.x,m.y,m.z],hp:m.hp,yaw:m.yaw,tame:m.tame,...qcMountGearState(m),...(m.kind==='horse'?{qcCourt:m.qcCourt,qcBreedDelay:m.qcBreedDelay,name:m.qcName}:{}),sitting:m.qcType==='blab'&&m.tame===true&&m.qcSitting===true||undefined,coat:m.coat,egg:m.placedEgg,portal:m.qcPortalSaved===true,bastionGuard:m.qcBastionGuard===true,qcQuiet:m.qcType==='warden'?m.qcQuiet:undefined,...(m.qcType==='iron_golem'?{qcGolemHome:m.qcGolemHome||undefined,name:m.qcName||undefined}:{}),qcBaby:m.qcBaby,qcBabyUntil:m.qcBabyUntil,cargo:m.qcCargo||undefined,cargoCopy:m.qcCargoCopy||undefined,elixirs:qcElixirState(m,QC_MOB_ELIXIRS)})),qcPendingSkulls:qcSkulls.map(x=>x.p),qcCrystalsVersion:1,qcPendingCrystals:qcCrystals.map(x=>x.p),qcTurtleEggs:[...qcTurtleEggs]}}
function qcSpawnSiftAxolotls(count=1){
 if(qcDimName!=='sift')return 0;
 const wild=mobs.filter(m=>m.qcType==='axolotl'&&!m.placedEgg&&!m.dead&&m.hp>0);
 const px=Math.floor(P.x),py=Math.floor(P.y),pz=Math.floor(P.z);
 const near=wild.filter(m=>Math.hypot(m.x-px,m.z-pz)<25);
 if(wild.length>=8||near.length>=2)return 0;
 const phase=Math.random()*Math.PI*2,ys=[py];
 for(let j=1;j<=8;j++)ys.push(py-j,py+j);
 for(let y=5;y>=2;y--)if(!ys.includes(y))ys.push(y);
 let made=0;
 for(let i=0;i<78&&made<count&&near.length<2&&wild.length<8;i++){
  const a=phase+i*2.399963,r=5+i%19,x=Math.round(px+Math.cos(a)*r),z=Math.round(pz+Math.sin(a)*r);
  if(x<2||z<2||x>=N-2||z>=N-2||near.some(m=>Math.hypot(m.x-x,m.z-z)<4.5))continue;
  for(const y of ys){
   if(!inside(x,y,z)||qcSiftWaterProtected(x,y,z)||qcAquaticFluid(get(x,y,z))!==210||waterHeight(x,y,z)<13)continue;
   if(horizontal.filter(([a,b])=>qcAquaticFluid(get(x+a,y,z+b))===210).length<2)continue;
   const m=qcAddMob('axolotl',[x+.5,y+.26,z+.5],{naturalSpawn:true});
   if(m){near.push(m);wild.push(m);made++}break;
  }
 }
 return made;
}
function qcSpawnSiftFish(count=1){
 if(qcDimName!=='sift')return 0;
 const wild=mobs.filter(m=>m.fish&&!m.placedEgg&&!m.dead&&m.hp>0);
 const px=Math.floor(P.x),pz=Math.floor(P.z),py=Math.floor(P.y);
 const near=wild.filter(m=>Math.hypot(m.x-px,m.z-pz)<23);
 let made=0;
 const coatStart=Math.floor(Math.random()*QC_FISH_COATS.length),phase=Math.random()*Math.PI*2;
 const ys=[py];
 for(let step=1;step<=9;step++)ys.push(py-step,py+step);
 for(let by=5;by>=2;by--)if(!ys.includes(by))ys.push(by);
 for(let i=0;i<80&&made<count&&near.length<5&&wild.length<18;i++){
  const a=phase+i*2.399963,r=4+(i%20);
  const x=Math.round(px+Math.cos(a)*r),z=Math.round(pz+Math.sin(a)*r);
  if(x<2||z<2||x>=N-2||z>=N-2||near.some(m=>Math.hypot(m.x-x,m.z-z)<2.8))continue;
  for(const y of ys){
   if(qcAquaticFluid(get(x,y,z))!==210||waterHeight(x,y,z)<9||
      ![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>qcAquaticFluid(get(x+dx,y,z+dz))===210))continue;
   const coat=(coatStart+made)%QC_FISH_COATS.length;
   if(spawnEggMob(EGG_ID.get('fish'),x+.5,y+.31,z+.5,{coat},true)){
    const m=mobs.at(-1);m.placedEgg=0;near.push(m);wild.push(m);made++;
   }
   break;
  }
 }
 return made;
}
function qcSpawnDimensionMobs(s){
 qcRidingMount=null;
 qcGolemRestore(s);
 for(const o of qcXpOrbs)scene.remove(o.mesh);qcXpOrbs.length=0;
 for(const o of qcMobShots)qcDisposeMobShot(o);qcMobShots.length=0;
 for(const o of [...qcSkulls,...qcCrystals])disposeMesh(o.mesh);qcSkulls.length=0;qcCrystals.length=0;qcClearCrystalBeam();
 qcMobTimer=0;qcWaterRespawnDelay=0;qcDarkNoise=0;qcWardenCooldown=0;qcMobXp=Math.floor(clamp(s?.qcXp,0,1e8,0));
 qcBossFlag.dragon=s?.qcBossFlags?.dragon===true;qcBossFlag.warden=s?.qcBossFlags?.warden===true;
 qcClearPearls();
 const dim=qcMobDim(),saved=Array.isArray(s?.qcSpecialMobs)?s.qcSpecialMobs.slice(0,QC_SPECIAL_TOTAL_LIMIT):[];
 const herd=Array.isArray(s?.qcFarmMobs)?s.qcFarmMobs.slice(0,72):null;
 if(dim==='overworld'&&herd){
  for(let i=mobs.length-1;i>=0;i--)if(qcBreedFood(mobs[i].kind)||herd.some(v=>v?.kind===mobs[i].kind&&qcFarmResident(v.kind))){
   disposeMesh(mobs[i].mesh);mobs.splice(i,1);
  }
 }
 if(dim!=='overworld'){mobs.forEach(m=>disposeMesh(m.mesh));mobs.length=0}
 for(const p of saved)if(p&&Object.hasOwn(QC_TYPES,p.type))qcAddMob(p.type,p.p,p);
 if(herd)for(const v of herd){
  if(!v||!Array.isArray(v.p)||!v.p.slice(0,3).every(Number.isFinite)||v.p.length!==3||!qcFarmResident(v.kind))continue;
  const [x,y,z]=v.p;let m;
  if(v.kind==='turtle')m=qcAddMob('turtle',v.p,v);
  else if(v.kind==='goat')m=qcAddMob('goat',v.p,v);
  else if(spawnEggMob(EGG_ID.get(v.kind),x,y,z,v.kind==='fish'?{...v,coat:v.qcFishCoat??v.coat}:v))m=mobs.at(-1);
  if(!m)continue;
  m.placedEgg=EGGS.has(v.placedEgg)?v.placedEgg:0;
  if(qcCleanTag(v.name))qcSetMobName(m,v.name);
 }
 if(dim==='overworld'&&!herd)qcSpawnMountainGoats();
 if(dim==='overworld'&&!s?.qcMountsVersion)qcSpawnNativeHorses();
 if(dim==='overworld')for(let i=0;i<8;i++){
  const a=i*2.39,r=6+(i%4)*5,x=N/2+Math.cos(a)*r,z=N/2+Math.sin(a)*r,p=qcMobSpot(x,z,1,undefined,7);
  if(p){
   const x=p[0]|0,z=p[2]|0,biome=getBiome(x,z),snowy=biome==='Winter'||biome==='Mountains';
   const coat=qcDimNumber(x,8937,z)<(snowy?.06:.16)?QC_RABBIT_BLUE_EYES:snowy?(i%2?2:4):i%5;
   qcAddMob('rabbit',p,{coat,naturalSpawn:true});
  }
 }
 if(dim==='overworld'&&worldConfig.type!=='flat'){
  let foxCount=0;
  for(let i=0;i<100&&foxCount<4;i++){
   const x=Math.floor(4+((i*73+seed%97)%(N-8))),z=Math.floor(4+((i*37+(seed>>>7)%79)%(N-8)));
   if(getBiome(x,z)!=='Taiga')continue;
   const p=qcMobSpot(x,z,1,undefined,5);
   if(p&&getBiome(p[0]|0,p[2]|0)==='Taiga'&&!mobs.some(m=>m.qcType==='fox'&&Math.hypot(p[0]-m.x,p[2]-m.z)<4)){
    if(qcAddMob('fox',p,{coat:foxCount===3?4:foxCount,naturalSpawn:true}))foxCount++;
   }
  }
 } 
 // Overworld endermen arrive only once the night spawning loop has started.
 if(dim==='nether'){
  for(const [type,x,z,n] of [['blaze',.70,.30,3],['enderman',.49,.52,3]]){
   const p=typeof qcDimensionSpawn==='function'?qcDimensionSpawn(type==='zombified_piglin'?'blaze':type==='enderman'?'nether':type):null;
   for(let i=0;i<n;i++)qcRegional(type,(p?.[0]??N*x)+i*1.5,(p?.[2]??N*z)+i,9,p?.[1]??Math.min(H/3,20));
  }
  qcSpawnBastionGuards(s);qcExtraNetherSpawn();
 }else if(dim==='end'){
  if(!qcBossFlag.dragon&&!mobs.some(m=>m.qcType==='dragon'))qcAddMob('dragon',[N/2+.5,Math.min(H-5,33),N/2+.5]);
  for(let i=0;i<5;i++){const t=i*1.25;qcRegional('enderman',N/2+Math.cos(t)*12,N/2+Math.sin(t)*12,8)}
 }else if(dim==='sift'){
  for(let i=0;i<6;i++){const t=i*2.39;qcRegional('blab',N/2+Math.cos(t)*8,N/2+Math.sin(t)*8,12)}
  for(let i=0;i<3;i++){const t=.38+i*2.38;const m=qcRegional('singer',N/2+Math.cos(t)*12,N/2+Math.sin(t)*12,14);if(m)m.qcSongAt=3+i*2.4}
  qcSpawnSiftFish(4);qcSpawnSiftAxolotls(2);
 }
 for(const p of (Array.isArray(s?.qcPendingSkulls)?s.qcPendingSkulls.slice(0,18):[]))if(Array.isArray(p)&&inside(...p))qcMarker(p,false);
 for(const p of (Array.isArray(s?.qcPendingCrystals)?s.qcPendingCrystals.slice(0,128):[])){
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isInteger))continue;
  if(!s?.qcCrystalsVersion&&!qcCrystalStand(...p)&&qcCrystalStand(p[0],p[1]+1,p[2]))p[1]++;
  if(qcCrystalStand(...p)&&!qcCrystalAt(p))qcMarker(p,true);
 }
 if(dim==='end'&&!s?.qcCrystalsVersion&&!qcBossFlag.dragon)qcSpawnTowerCrystals();
 qcRestoreApiary(s);qcRestoreTurtleEggs(s);qcSpawnPoolAxolotls();qcXPUI();qcBossUI();
}
/* Local nests, nectar, and cave/swamp slimes. */
const qcHives=new Map(),qcGeneratedHives=new Map(),qcGeneratedHiveSupports=new Map(),QC_HIVE_CAP=34;
const QC_HIVE_NEIGHBORS=[[1,0],[-1,0],[0,1],[0,-1]];
let qcApiaryTimer=0,qcSlimeTimer=0,qcHiveQuietBreak=-1;
function qcPaintHoneyItem(c,id){
 const p=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 if(id===570){for(const [x,y] of [[5,4],[17,4],[11,13],[5,22],[17,22]]){p('#7f4b1e',x,y,9,8);p('#f5b52a',x+1,y+1,7,6);p('#ffe47c',x+2,y+2,4,2)}}
 else if(id===571){p('#386541',6,7,21,18);p('#386541',9,4,15,24);p('#80c953',8,9,17,14);p('#80c953',11,6,11,20);p('#c7f57b',10,9,9,5)}
 else if(id===QC_HONEY_BOTTLE){p('#634534',12,3,8,4);p('#8b5d37',13,3,6,2);p('#a4b2b4',13,7,6,5);p('#8badaf',10,11,12,3);p('#607679',8,14,16,13);p('#647d82',10,27,12,2);p('#ffc469',10,15,12,3);p('#d88725',10,18,12,8);p('#ffe69a',10,14,2,9);p('#b16422',19,23,3,3)}
 else return false;
 return true;
}
function qcGenerateHives(heights){
 if(qcMobDim()!=='overworld'||worldConfig.type!=='normal'||generatorVersion<5)return;
 const options=[];
 for(let x=3;x<N-3;x++)for(let z=3;z<N-3;z++){
  const y=heights[x+N*z]+2,id=get(x,y,z);
  if(![8,19,100].includes(id)||get(x,y+1,z)!==id||get(x,y-1,z)!==id)continue;
  const rank=qcCaveRandom(x,101,z);
  const dir=QC_HIVE_NEIGHBORS[(rank*4)|0],a=x+dir[0],b=z+dir[1];
  if(get(a,y,b)!==0||get(a,y-1,b)!==0||get(a+dir[0],y,b+dir[1])!==0)continue;
  options.push({a,y,b,rank,support:idx(x,y,z),id});
 }
 options.sort((a,b)=>a.rank-b.rank);
 const sites=[];
 for(const {a,y,b,rank,support,id} of options){
  if(sites.length>=10||sites.length>2&&rank>.20)break;
  if(sites.some(q=>Math.hypot(a-q[0],b-q[2])<9))continue;
  const k=idx(a,y,b);if(get(a,y,b)!==0)continue;
  data[k]=567;sites.push([a,y,b]);qcGeneratedHives.set(k,[a,y,b]);
  qcGeneratedHiveSupports.set(k,{support,id,tree:qcNativeTreeCells.get(support)});
 }
}
function qcHiveP(k){return [k%N,qcIndexY(k),Math.floor(k/N)%N]}
function qcSpawnHiveBee(k,p){
 if(qcMobDim()!=='overworld'||mobs.filter(m=>m.qcType==='bee'&&!m.dead).length>=16)return null;
 const [x,y,z]=p;if(get(x,y,z)!==567)return null;
 const exit=QC_HIVE_NEIGHBORS.find(([a,b])=>get(x+a,y,z+b)===0&&get(x+a,y-1,z+b)===0);
 if(!exit)return null;
 const m=qcAddMob('bee',[x+exit[0]+.5,y+.14,z+exit[1]+.5]);
 if(m)m.hive=k;return m;
}
function qcRestoreApiary(s){
 qcHives.clear();qcApiaryTimer=qcSlimeTimer=0;
 for(const [k,p] of qcGeneratedHives)if(get(...p)===567)qcHives.set(k,16+(k%30));
 for(const [raw,value] of Object.entries(s?.qcHives||{}).slice(0,QC_HIVE_CAP*2)){
  const k=Number(raw);if(!Number.isInteger(k)||k<0||k>=qcDataLength()||!Number.isFinite(value))continue;
  if(get(...qcHiveP(k))===567)qcHives.set(k,Math.max(0,Math.min(48,value)));
 }
 for(const raw of Object.keys(edits).filter(k=>edits[k]===567).slice(0,QC_HIVE_CAP)){
  const k=Number(raw);if(get(...qcHiveP(k))===567&&!qcHives.has(k)&&qcHives.size<QC_HIVE_CAP)qcHives.set(k,0);
 }
 if(qcMobDim()!=='overworld')return;
 const sorted=[...qcGeneratedHives].sort((a,b)=>Math.hypot(a[1][0]-P.x,a[1][2]-P.z)-Math.hypot(b[1][0]-P.x,b[1][2]-P.z));
 for(const [k,p] of sorted.slice(0,7))if(qcHives.has(k))qcSpawnHiveBee(k,p);
 if(worldConfig.type!=='flat'){qcSpawnNaturalSlime(false);qcSpawnNaturalSlime(true)}
}
function qcChangedHive(k,p,was,id){
 if(was===567){qcHives.delete(k);if(gameMode==='survival'&&qcHiveQuietBreak!==k)qcAngerBees(p,6)}
 if(id===567&&qcHives.size<QC_HIVE_CAP)qcHives.set(k,0);
}
function qcAngerBees(p,dist){
 for(const m of mobs)if(m.qcType==='bee'&&!m.dead&&Math.hypot(m.x-p[0]-.5,m.y-p[1]-.5,m.z-p[2]-.5)<dist)m.anger=13;
}
function qcHiveSmoked([x,y,z]){
 // Campfire smoke has a straight, short path and cannot pass through water or a ceiling.
 if(typeof qcCampfireLit!=='function')return false;
 for(let below=y-1;below>=Math.max(MIN_Y,y-5);below--){
  const id=get(x,below,z);
  if(qcCampfireLit(id))return true;
  if(isWater(qcAquaticFluid(id))||isLava(id)||qcSolid(id))return false;
 }
 return false;
}
function qcBreakHive(pos,held,silk){
 const [x,y,z]=pos,collect=gameMode==='survival'&&silk&&qcToolType(held,'axe');
 const previous=qcHiveQuietBreak;
 if(collect)qcHiveQuietBreak=idx(x,y,z);
 try{setBlock(x,y,z,0)}finally{qcHiveQuietBreak=previous}
 if(get(x,y,z)===567)return false;
 // The block is fresh on the next placement: ready honey is not a separate or duplicated drop.
 if(collect)spawnDrop(x+.5,y+.35,z+.5,567,0,1.8,0,.15,1);
 spawnParticles(x,y,z,COL[T[567][1]]||'#bd8c45',8);
 breakSound(567,pos);haptic();return true;
}
function qcHarvestHive(id){
 if(id!==37&&id!==QC_BOTTLE)return false;
 const h=ray();if(!h||get(...h.c)!==567)return false;
 const k=idx(...h.c),p=h.c;
 if((qcHives.get(k)||0)<48){
  showItemToast(qcMobLang('Not enough honey yet','Мёд ещё не готов','Мед іще не готовий','Todavía no hay suficiente miel'));return true;
 }
 if(id===QC_BOTTLE&&gameMode==='creative'&&!(P.inv[QC_HONEY_BOTTLE]>0)&&!qcInventoryRoom(QC_HONEY_BOTTLE)){qcInventoryFull();return true}
 qcHives.set(k,0);dirty=true;
 if(gameMode==='survival'&&(id===QC_BOTTLE||!qcHiveSmoked(p)))qcAngerBees(p,7);
 if(id===QC_BOTTLE){qcExchangeBottle(id,QC_HONEY_BOTTLE);return true}
 qcWearItem(id);spawnDrop(p[0]+.5,p[1]+.25,p[2]+.5,QC_HONEYCOMB,0,2,0,.3,3);
 sfx('plc');return true;
}
function qcApiaryModel(type,coat){
 const g=new THREE.Group(),a=(s,p,c)=>qcPiece(g,s,p,c);
 if(type==='bee'){
  a([.38,.34,.58],[0,.27,0],0xe8af3c);a([.391,.35,.085],[0,.27,-.14],0x372918);a([.39,.35,.085],[0,.27,.03],0x372918);
  a([.035,.04,.15],[0,.24,-.33],0x473218);
  for(const d of [-1,1]){
   a([.076,.10,.028],[d*.10,.32,.30],0x2c2526);a([.028,.13,.032],[d*.11,.47,.25],0x473218);
   const w=a([.25,.03,.24],[d*.22,.44,-.026],0xd9edf3);w.userData.qcBeeWing=d;
  }
 }else{
  const shell=a([.83,.80,.83],[0,.42,0],coat===4?0x9fe25a:0x69ca52);
  shell.material.transparent=true;shell.material.opacity=.55;shell.material.depthWrite=false;shell.renderOrder=1;
  a([.61,.58,.61],[0,.37,0],0x477e34);
  for(const d of [-1,1])a([.115,.12,.03],[d*.155,.49,.33],0x254b35);
  a([.095,.065,.035],[.055,.31,.34],0x29402e);
 }
 return g;
}
function qcSlimeSky(x,y,z){for(let i=y+1;i<H;i++)if(qcSolid(get(x,i,z)))return false;return true}
function qcNativeSlimeAt(x,y,z,swamp){
 if(!inside(x,y+1,z)||get(x,y,z)!==0||get(x,y+1,z)!==0||!qcSolid(get(x,y-1,z)))return false;
 if(swamp)return getBiome(x,z)==='Swamp'&&[1,2,106].includes(get(x,y-1,z))&&qcSlimeSky(x,y,z);
 const biome=qcCaveAt(x,y,z);
 return y<27&&(biome==='Cave'||biome==='Moss'||biome==='Dripstone')&&!qcSlimeSky(x,y,z);
}
function qcSpawnNaturalSlime(swamp){
 if(qcMobDim()!=='overworld'||worldConfig.type==='flat'||mobs.filter(m=>m.qcType==='slime'&&!m.dead).length>=6)return null;
 for(let j=0;j<160;j++){
  const ring=5+Math.random()*26,a=Math.random()*Math.PI*2;
  const x=j<110?Math.floor(P.x+Math.cos(a)*ring):2+(Math.random()*(N-4)|0),z=j<110?Math.floor(P.z+Math.sin(a)*ring):2+(Math.random()*(N-4)|0);
  if(x<2||z<2||x>N-3||z>N-3||(swamp&&getBiome(x,z)!=='Swamp'))continue;
  const top=swamp?Math.min(H-3,35):26,low=swamp?12:4;
  for(let y=top;y>=low;y--)if(qcNativeSlimeAt(x,y,z,swamp)){
   if(mobs.some(m=>m.qcType==='slime'&&Math.hypot(m.x-x,m.y-y,m.z-z)<8))break;
   const slime=qcAddMob('slime',[x+.5,y,z+.5],{naturalSpawn:true});if(slime)return slime;
  }
 }
 return null;
}
function qcStepApiary(dt){
 if(qcMobDim()!=='overworld')return;
 qcApiaryTimer+=dt;qcSlimeTimer+=dt;
 if(qcApiaryTimer>=2){
  qcApiaryTimer=0;
  for(const k of qcHives.keys()){
   const p=qcHiveP(k);if(get(...p)!==567){qcHives.delete(k);continue}
   if(Math.hypot(P.x-p[0],P.z-p[2])>29||Math.abs(P.y-p[1])>16)continue;
   const bee=mobs.find(m=>m.qcType==='bee'&&!m.dead&&m.hive===k);
   if(!bee&&!(isRaining||isNight))qcSpawnHiveBee(k,p);
  }
 }
 if(qcSlimeTimer>=23){qcSlimeTimer=0;qcSpawnNaturalSlime(isNight&&Math.random()<.65)}
}

const QC_BEE_FLOWERS=new Set([44,45,91,237,QC_SUNFLOWER_TOP,QC_CACTUS_FLOWER,...QC_DYE_FLOWERS.map(d=>d[0])]);
const QC_BEE_STEPS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
function qcBeeSpace(x,y,z){
 if(x<.4||z<.4||x>N-.4||z>N-.4||y<MIN_Y+1||y>H-1)return false;
 for(let a=Math.floor(x-.27);a<=Math.floor(x+.27);a++)for(let b=Math.floor(y+.06);b<=Math.floor(y+.52);b++)for(let c=Math.floor(z-.32);c<=Math.floor(z+.32);c++){
  const id=get(a,b,c);if(qcSolid(id)||isWater(id)||isLava(id))return false;
 }
 return true;
}
const qcBeeDist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function qcBeeLine(a,b){
 const n=Math.ceil(qcBeeDist(a,b)/.24);
 for(let i=1;i<=n;i++){const q=i/n;if(!qcBeeSpace(a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q))return false}
 return true;
}
function qcBeeRoute(from,to){
 if(!qcBeeSpace(...to))return null;
 if(qcBeeLine(from,to))return [to];
 const start=from.map(Math.floor),origin=[start[0]+.5,start[1]+.13,start[2]+.5];
 if(!qcBeeSpace(...origin)||!qcBeeLine(from,origin))return null;
 const todo=[{v:start,p:origin,g:0,f:0,prev:null}],seen=new Map([[start.join(','),0]]);
 for(let tries=0;todo.length&&tries<320;tries++){
  let best=0;for(let i=1;i<todo.length;i++)if(todo[i].f<todo[best].f)best=i;
  const q=todo.splice(best,1)[0],d=qcBeeDist(q.p,to);
  if(d<2.5&&qcBeeLine(q.p,to)){
   const route=[to];for(let t=q;t;t=t.prev)route.push(t.p);return route.reverse();
  }
  for(const [dx,dy,dz] of QC_BEE_STEPS){
   const v=[q.v[0]+dx,q.v[1]+dy,q.v[2]+dz],key=v.join(','),g=q.g+1;
   if(g>=24||(seen.get(key)??Infinity)<=g)continue;
   const p=[v[0]+.5,v[1]+.13,v[2]+.5];if(!qcBeeSpace(...p)||!qcBeeLine(q.p,p))continue;
   seen.set(key,g);todo.push({v,p,g,f:g+1.35*qcBeeDist(p,to),prev:q});
  }
 }
 return null;
}
function qcBeeNectar(m,from){
 const [x,y,z]=(m.hive===undefined?m.home:qcHiveP(m.hive)).map(Math.floor), candidates=[];
 for(let dx=-7;dx<=7;dx++)for(let dz=-7;dz<=7;dz++)for(let dy=-5;dy<=4;dy++){
  const cell=[x+dx,y+dy,z+dz];
  if(!QC_BEE_FLOWERS.has(get(...cell)))continue;
  const p=[cell[0]+.5,cell[1]+.62,cell[2]+.5];
  if(qcBeeSpace(...p))candidates.push({cell,p,d:qcBeeDist(from,p)+Math.random()*.7});
 }
 candidates.sort((a,b)=>a.d-b.d);
 for(const f of candidates.slice(0,7)){const route=qcBeeRoute(from,f.p);if(route)return {...f,route}}
 return null;
}
function qcBeeRoam(m,from){
 for(let i=0;i<10;i++){
  const a=Math.random()*Math.PI*2,d=1.1+Math.random()*4;
  const p=[m.home[0]+Math.cos(a)*d,m.home[1]+(Math.random()-.4)*3,m.home[2]+Math.sin(a)*d];
  if(qcBeeSpace(...p)&&qcBeeLine(from,p))return [p];
 }
 return [];
}
function qcFlyBee(m,dt,dist){
 const active=gameMode==='survival'&&m.anger>0&&dist<16,shelter=isNight||isRaining;
 if(m.hive!==undefined&&get(...qcHiveP(m.hive))!==567){m.hive=undefined;m.qcNectar=false}
 if(m.hive!==m.qcBeeSmokeHive||(m.qcBeeSmokeTime=(m.qcBeeSmokeTime||0)-dt)<=0){
  m.qcBeeSmokeHive=m.hive;m.qcBeeSmokeTime=.4;
  m.qcBeeSmoked=m.hive!==undefined&&qcHiveSmoked(qcHiveP(m.hive));
 }
 const from=[m.x,m.y,m.z],mode=active?'defend':shelter?'shelter':m.qcNectar?'deliver':'forage';
 if(mode!==m.qcBeeMode){m.qcBeeMode=mode;m.qcBeeFlower=null;m.qcBeePath=[];m.qcBeeWait=0;m.qcPollinating=0}
 m.qcBeeWait=Math.max(0,(m.qcBeeWait||0)-dt);
 m.qcBeePath??=[];
 if(mode==='forage'&&m.qcBeeFlower&&!QC_BEE_FLOWERS.has(get(...m.qcBeeFlower.cell))){
  m.qcBeeFlower=null;m.qcPollinating=0;m.qcBeeWait=0;m.qcBeePath=[];
 }
 if(!m.qcBeePath.length&&m.qcBeeWait<=0){
  if(mode==='forage'&&!m.qcBeeFlower){
   m.qcBeeFlower=qcBeeNectar(m,from);
   m.qcBeePath=m.qcBeeFlower?.route||qcBeeRoam(m,from);m.qcBeeWait=2.2;
  }else if(mode==='defend'){
   m.qcBeePath=qcBeeRoute(from,[P.x,P.y+playerHeight()*.55,P.z])||[];m.qcBeeWait=.4;
  }else if(mode!=='forage'){
   m.qcBeePath=qcBeeRoute(from,m.home)||qcBeeRoam(m,from);m.qcBeeWait=1.2;
  }
 }
 let target=m.qcBeePath[0];
 while(target&&qcBeeDist(from,target)<.12){m.qcBeePath.shift();target=m.qcBeePath[0]}
 if(target){
  const [dx,dy,dz]=target.map((v,i)=>v-from[i]),d=Math.hypot(dx,dy,dz),speed=(active?3.1:m.qcBeeSmoked&&!shelter?2.5:2.05)*qcMobElixirSpeed(m);
  const step=Math.min(1,speed*dt/d),next=[m.x+dx*step,m.y+dy*step,m.z+dz*step];
  if(qcBeeSpace(...next)){
   [m.x,m.y,m.z]=next;if(Math.hypot(dx,dz)>.03)m.yaw=Math.atan2(dx,dz);
  }else{m.qcBeePath=[];m.qcBeeFlower=null;m.qcPollinating=0;m.qcBeeWait=0}
 }else if(mode==='forage'&&m.qcBeeFlower&&qcBeeDist(from,m.qcBeeFlower.p)<.32){
  m.qcPollinating=(m.qcPollinating||0)+dt;m.yaw+=dt*2;
  if(m.qcPollinating>=(m.qcBeeSmoked?1.08:1.6)){
   if(m.hive!==undefined)m.qcNectar=true;else{m.qcBeeFlower=null;m.qcPollinating=0;m.qcBeeWait=1.1;m.qcBeePath=qcBeeRoam(m,from)}
   spawnParticles(m.x,m.y+.14,m.z,'#f4cc67',4);
  }
 }else if(mode==='deliver'&&qcBeeDist(from,m.home)<.32){
  if(qcHives.has(m.hive)){const value=qcHives.get(m.hive);if(value<48){qcHives.set(m.hive,Math.min(48,value+12));dirty=true}}
  m.qcNectar=false;
 }
 if(active&&dist<1.45&&m.cd<=0){m.cd=1.8;damagePlayer(3,true,m);m.anger=0}
 const hover=target?0:.055*Math.sin(m.phase*10);
 m.mesh.position.set(m.x,m.y+hover,m.z);m.mesh.rotation.y=m.yaw;
 for(const f of m.mesh.children)if(f.userData.qcBeeWing)f.rotation.z=f.userData.qcBeeWing*Math.sin(m.phase*67)*.64;
}
function qcHopSlime(m,dt,dist){
 const magma=m.qcType==='magma_cube',feet=get(m.x|0,Math.floor(m.y+.1),m.z|0);
 const g=Math.floor(m.y-.07),ground=qcSolid(get(m.x|0,g,m.z|0)),wet=isWater(feet)||(magma&&isLava(feet)),active=gameMode==='survival'&&dist<15;
 if(magma&&isLava(feet))m.vy=Math.max(m.vy,1.2);
 if(m.wander<=0){
  m.wander=active?.78+Math.random()*.32:1.4+Math.random()*1.1;
  const a=Math.random()*6.28;m.target=[m.x+Math.cos(a)*5,m.z+Math.sin(a)*5];
  if(ground||wet){const kick=active?4.35:3.45;m.vy=wet?kick:qcMobGroundJump(m,kick,15)}
 }
 if(!ground||m.vy>0||wet)qcMoveMob(m,...(active?[P.x,P.z]:m.target||[m.x,m.z]),active?2.75:1.47,dt);
 m.vy=Math.max(qcPowderAt(m.x,m.y+Math.max(-.55,m.vy*dt)-.012,m.z)?-.72:-12,m.vy-(wet?6:15)*dt);
 const ny=m.y+m.vy*dt;
 if(m.vy<0&&qcSolid(get(m.x|0,Math.floor(ny-.035),m.z|0))){m.y=Math.floor(ny-.035)+1;m.vy=0}
 else if(m.vy>0&&qcSolid(get(m.x|0,Math.floor(ny+.83),m.z|0)))m.vy=0;
 else m.y=ny;
 if(m.y<MIN_Y+1){m.dead=.45;m.hp=0}
 if(active&&Math.hypot(m.x-P.x,m.y-P.y,m.z-P.z)<1.15&&m.cd<=0){m.cd=1.25;damagePlayer(QC_TYPES[m.qcType].hit,true,m)}
 const h=m.vy===0?.87:1.01+Math.min(.18,Math.abs(m.vy)*.032);
 m.mesh.scale.set(1.09-(h-1),h,1.09-(h-1));m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
}

function qcBatSpace(x,y,z){
 const {r,h}=QC_TYPES.bat;
 if(!inside(Math.floor(x-r),Math.floor(y),Math.floor(z-r))||
    !inside(Math.floor(x+r),Math.floor(y+h),Math.floor(z+r)))return false;
 for(let a=Math.floor(x-r);a<=Math.floor(x+r);a++)
 for(let b=Math.floor(y);b<=Math.floor(y+h);b++)
 for(let c=Math.floor(z-r);c<=Math.floor(z+r);c++){
  const id=get(a,b,c);
  if(qcSolid(id)||isWater(id)||isLava(id)||qcIsFire(id))return false;
 }
 return true;
}
function qcBatCave(x,y,z){
 if(worldConfig.type==='flat'||y<MIN_Y+2||hasSky(x,y,z)||getLight(x,y,z)>.56)return false;
 // A layer of natural roof rock keeps ordinary dark surface locations from counting as caves.
 let cover=0;
 for(let a=y+1;a<H&&cover<3;a++){
  const id=get(x,a,z),k=idx(x,a,z);
  if(id&&qcSolid(id)&&!isLeaf(id)&&!QC_GLASS.has(id)&&!isSnowLayer(id)&&!Object.hasOwn(edits,k))cover++;
 }
 return cover>=3;
}
function qcStepCaveBats(){
 const bats=mobs.filter(m=>m.qcType==='bat'&&!m.placedEgg&&!m.qcName&&!m.qcPortalSaved);
 for(const bat of bats){
  if(Math.hypot(P.x-bat.x,P.y-bat.y,P.z-bat.z)<38)continue;
  disposeMesh(bat.mesh);mobs.splice(mobs.indexOf(bat),1);
 }
 if(gameMode==='spectator'||worldConfig.type==='flat')return;
 const px=Math.floor(P.x),py=Math.floor(P.y+.7),pz=Math.floor(P.z);
 const nearby=bats.filter(m=>!m.dead&&Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z)<38);
 if(nearby.length>=2||Math.random()>.28||!qcBatCave(px,py,pz))return;
 const turn=Math.random()*Math.PI*2;
 for(let i=0;i<22;i++){
  const angle=turn+i*2.39996,dist=4+i*.43;
  const x=Math.floor(P.x+Math.sin(angle)*dist),z=Math.floor(P.z+Math.cos(angle)*dist);
  for(const up of [1,2,0,3,-1]){
   const y=py+up,p=[x+.5,y+.27,z+.5];
   if(!qcBatSpace(...p)||!qcBatCave(x,y,z)||nearby.some(m=>Math.hypot(m.x-p[0],m.y-p[1],m.z-p[2])<7))continue;
   if(qcAddMob('bat',p,{naturalSpawn:true}))return;
  }
 }
}
function qcFlyBat(m,dt,dist){
 const [hx,hy,hz]=m.home;
 if(m.wander<=0||!m.qcBatTarget){
  m.wander=.50+Math.random()*.95;m.qcBatTarget=null;
  const flee=dist<2.8;
  const desired=flee?Math.atan2(m.x-P.x,m.z-P.z):Math.hypot(m.x-hx,m.y-hy,m.z-hz)>4?Math.atan2(hx-m.x,hz-m.z):m.yaw+(Math.random()-.5)*2;
  for(let i=0;i<12;i++){
   const a=desired+(i%2?1:-1)*Math.ceil(i/2)*.62,d=1.25+Math.random()*.85;
   const x=m.x+Math.sin(a)*d,z=m.z+Math.cos(a)*d;
   const y=clamp(m.y+(Math.random()-.47)*1.8,Math.max(MIN_Y+1,hy-3),Math.min(H-.6,hy+3),m.y);
   if(Math.hypot(x-hx,z-hz)>6||!qcBatSpace(x,y,z))continue;
   m.qcBatTarget=[x,y,z];break;
  }
 }
 if(m.qcBatTarget){
  const [x,y,z]=m.qcBatTarget,dx=x-m.x,dy=y-m.y,dz=z-m.z,l=Math.hypot(dx,dy,dz);
  if(l<.11)m.wander=0;
  else{
   const step=Math.min(.17,dt*(dist<2.8?4.35:QC_TYPES.bat.s),l)/l;
   const nx=m.x+dx*step,ny=m.y+dy*step,nz=m.z+dz*step;
   if(qcBatSpace(nx,ny,nz)){m.x=nx;m.y=ny;m.z=nz;m.yaw=Math.atan2(dx,dz)}
   else m.wander=0;
  }
 }
 for(const arm of m.mesh.children)if(arm.userData.qcBatWing)
  arm.rotation.z=arm.userData.qcBatWing*(.22+.75*Math.sin(m.phase*24));
 m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
}

function qcMobDeath(m){
 if(qcMountable(m)){
  if(gameMode==='survival')for(const id of [m.qcSaddle?QC_SADDLE:0,m.qcHorseArmor])if(id)spawnDrop(m.x,m.y+.45,m.z,id,0,1.5,0,.15,1);
  qcClearMount(m);
 }
 if(m.qcType==='iron_golem')qcGolemDeath(m);
 if(m.qcType==='villager')qcVillagerVocal(m,'death');
 if(gameMode==='survival'){
  const count=QC_TYPES[m.qcType]?.xp??(m.hostile?4:2);
  if(m.qcType==='dragon')qcDropXp(P.x,P.y+.15,P.z,count);else qcDropXp(m.x,m.y,m.z,count);
 }
 if(m.qcType==='warden'&&!m.placedEgg&&qcMobDim()==='overworld'){qcBossFlag.warden=true;dirty=true}
 if(m.qcType==='dragon'&&qcMobDim()==='end'){
  qcBossFlag.dragon=true;dirty=true;if(typeof qcDragonDefeated==='function')qcDragonDefeated();
  addChat(qcMobLang('The dragon is defeated. Return through the exit portal.','Дракон повержен. Возвращайся через выходной портал.','Дракона переможено. Повертайся через вихідний портал.','Has vencido al dragón. Regresa por el portal de salida.'));
 }
}
function qcMobVisible(m,eye=.8){
 const p=qcEyeOrigin(),dx=m.x-p.x,dy=m.y+eye-p.y,dz=m.z-p.z,d=Math.hypot(dx,dy,dz);
 for(let t=.3;t<d-.5;t+=.39){
  const v=get(Math.floor(p.x+dx*t/d),Math.floor(p.y+dy*t/d),Math.floor(p.z+dz*t/d));if(qcSolid(v)&&v!==7)return false;
 }
 return true;
}
// Jump from the current cell. Move onto the ledge only after the feet clear it.
function qcFenceStopsMob(x,y,z){
 const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);
 const here=get(a,b,c),below=get(a,b-1,c);
 return FENCE.has(here)||GATE.has(here)||(y<b+.5&&(FENCE.has(below)||GATE.has(below)));
}
function qcMobGroundJump(m,kick,gravity,x=m.x,z=m.z){
 const level=qcEffectLevel(m,'jump_boost');if(!level)return kick;
 const h=(QC_TYPES[m.qcType]?.h??(m.hostile?1.72:1))*qcMobAgeScale(m),boosted=kick+.63*level;
 const origin=m.y+h,maxY=origin+boosted*boosted/(2*gravity),cells=[[Math.floor(m.x),Math.floor(m.z)],[Math.floor(x),Math.floor(z)]];
 let cap=boosted;
 for(let iy=Math.ceil(origin);iy<=Math.floor(maxY);iy++)if(cells.some(([ix,iz])=>qcSolid(get(ix,iy,iz)))){cap=Math.sqrt(2*gravity*Math.max(0,iy-origin-.06));break}
 return Math.max(kick,Math.min(boosted,cap));
}
function qcJumpLedge(m,x,z,height,gravity,dt){
 if(qcFenceStopsMob(x,m.y,z))return false;
 const y=Math.floor(m.y+.001);
 if(m.vy>0||Math.abs(m.y-y)>.01||!qcSolid(get(m.x|0,y-1,m.z|0)))return false;
 for(let j=1;j<=Math.ceil(height+1.22)-1;j++){
  if(qcSolid(get(m.x|0,y+j,m.z|0))||qcSolid(get(x|0,y+j,z|0)))return false;
 }
 m.vy=qcMobGroundJump(m,Math.sqrt(2*gravity*1.22),gravity,x,z)+gravity*dt*.5;
 return true;
}
function qcMoveMob(m,tx,tz,s,dt){
 s*=qcMobElixirSpeed(m);
 const d=QC_TYPES[m.qcType],dx=tx-m.x,dz=tz-m.z,l=Math.hypot(dx,dz);if(l<.10)return;
 const desired=Math.atan2(dx,dz),yaw=qcMobShoreHeading(m,desired),x=m.x+Math.sin(yaw)*s*dt,z=m.z+Math.cos(yaw)*s*dt,y=Math.floor(m.y);m.yaw=yaw;
 if(x<1||z<1||x>N-1||z>N-1)return;
 const shy=m.qcType==='blab'&&!m.tame&&!qcPortalAt(m.x,m.y,m.z,d.h);
 const depth=d.fly?0:3,wet=!qcMobIsAquatic(m)&&qcMobWaterEdge(m.x,m.y,m.z,depth);
 const avoid=(a,b,c)=>!qcMobIsAquatic(m)&&!wet&&qcMobWaterEdge(a,b,c,depth);
 const blocked=(a,b,c)=>avoid(a,b,c)||(shy&&!!qcPortalAt(a,b,c,d.h))||(!d.fly&&qcFenceStopsMob(a,m.y,c))||(['enderman','wither_skeleton'].includes(m.qcType)?!qcTallMobSpace(m.qcType,a,b,c):Array.from({length:Math.ceil(d.h)},(_,i)=>i).some(i=>qcSolid(get(a|0,b+i,c|0))));
 if(!blocked(x,y,z)){m.x=x;m.z=z}
 else if(m.qcType==='wither_skeleton'&&m.vy<=0&&!blocked(x,y+1,z)&&
   !qcFenceStopsMob(x,m.y,z)&&qcTallMobSpace(m.qcType,m.x,y+1,m.z)){
  // The tall hitbox reaches a ledge before the center enters the block.
  qcJumpLedge(m,x,z,d.h,17,dt);
 }
 else if(!d.fly&&!qcFenceStopsMob(x,m.y,z)&&!blocked(x,y+1,z)&&qcSolid(get(x|0,y,z|0))){
  if(m.qcType==='slime'||m.qcType==='magma_cube'){
   if(m.vy>0&&m.y-y<.05&&qcSolid(get(m.x|0,y-1,m.z|0)))m.vy=Math.max(m.vy,6.4);
  }else if(m.vy<=0)qcJumpLedge(m,x,z,d.h,17,dt);
 }
 else if(!blocked(x,y,m.z))m.x=x;else if(!blocked(m.x,y,z))m.z=z;else m.wander=0;
}
// Generic elemental shots share qcShotGeo; arrows and tridents own geometry.
function qcDisposeMobShot(shot){disposeMesh(shot.mesh,shot.mesh.geometry===qcShotGeo)}
function qcFireMob(m,color,dmg,target=P){
 if(qcMobShots.length>=35)return;
 const skull=m.qcType==='wither',mesh=skull?new THREE.Group():new THREE.Mesh(qcShotGeo,new THREE.MeshBasicMaterial({color}));
 if(skull){
  qcPiece(mesh,[.31,.26,.28],[0,0,0],0x44374d);
  qcPiece(mesh,[.23,.073,.21],[0,-.143,.03],0x302638);
  for(const x of [-.079,.079])qcPiece(mesh,[.067,.049,.024],[x,.03,.144],0xc0a8cd);
 }
 mesh.position.set(m.x,m.y+1.2,m.z);scene.add(mesh);
 const v=new THREE.Vector3(target.x,target.y+(target===P?.83:(QC_TYPES[target.qcType]?.h??(target.hostile?1.65:.9))*qcMobAgeScale(target)*.55),target.z).sub(mesh.position).normalize().multiplyScalar(9);
 if(m.qcType==='ghast'){disposeMesh(mesh,true);qcLaunchFireball(mesh.position,v.normalize(),m);return}
 if(skull)mesh.lookAt(mesh.position.clone().add(v));
 qcMobShots.push({mesh,v,dmg:dmg+(2*qcEffectLevel(m,'strength')),t:4,blast:false,owner:m});qcMobAttackSound(m,'projectile');
}
function qcPiglinBarter(m,gold=qcPiglinGold(m)){
 if((m.trade||0)>0||(m.qcProvoked||0)>0||!gold||Math.hypot(m.x-gold.x,m.y+.48-gold.y,m.z-gold.z)>2.05)return false;
 const i=drops.indexOf(gold);if(i<0)return false;
 if(--gold.count<1){disposeMesh(gold.m,true);drops.splice(i,1)}
 const choices=[[300,2],[197,2],[198,4],[33,3],[96,3],[27,2],[98,2]],r=choices[Math.random()*choices.length|0];
 const dx=P.x-m.x,dz=P.z-m.z,a=Math.max(1,Math.hypot(dx,dz));
 spawnDrop(m.x,m.y+.45,m.z,r[0],dx/a*2.6,2.7,dz/a*2.6,.32,r[1]);
 m.anger=0;m.trade=3;m.tradeGrace=7;sfx('click');return true;
}
function qcMeleeKnockback(wear){
 const level=qcEnchantments(wear).knockback||0;
 return 5.35+Math.min(4,level)*1.65+Math.log2(Math.max(1,level-3))*1.65;
}
function qcKnockMob(m,power=4.8){
 const dx=m.x-P.x,dz=m.z-P.z,len=Math.hypot(dx,dz);
 const x=len>.02?dx/len:-Math.sin(P.yaw||0),z=len>.02?dz/len:-Math.cos(P.yaw||0);
 m.qcKnockX=x*power;m.qcKnockZ=z*power;
}
function qcApplyKnock(m,dt){
 if(Math.hypot(m.qcKnockX||0,m.qcKnockZ||0)<.025)return;
 const dx=m.qcKnockX*dt,dz=m.qcKnockZ*dt,body=QC_TYPES[m.qcType]?.h??(m.hostile?1.55:.8);
 const open=(x,z)=>x>1&&z>1&&x<N-1&&z<N-1&&(['enderman','wither_skeleton'].includes(m.qcType)?qcTallMobSpace(m.qcType,x,m.y,z):m.qcType==='bat'?qcBatSpace(x,m.y,z):!qcSolid(get(x|0,Math.floor(m.y+.08),z|0))&&!qcSolid(get(x|0,Math.floor(m.y+body*.8),z|0)));
 if(open(m.x+dx,m.z))m.x+=dx;
 if(open(m.x,m.z+dz))m.z+=dz;
 const loss=Math.exp(-5.4*dt);m.qcKnockX*=loss;m.qcKnockZ*=loss;
}
function qcTallMobSpace(type,x,y,z){
 const {r,h}=QC_TYPES[type];
 for(let a=Math.floor(x-r);a<=Math.floor(x+r);a++)for(let b=Math.floor(z-r);b<=Math.floor(z+r);b++){
  for(let q=Math.floor(y+.001);q<=Math.floor(y+h-.001);q++){
   const id=get(a,q,b);if(qcSolid(id)||isWater(id))return false;
  }
 }
 return true;
}
const qcEyeBoxes=[-.12,.12].map(x=>new THREE.Box3(new THREE.Vector3(x-.065,2.207,.226),new THREE.Vector3(x+.065,2.272,.256)));
const qcEyeForward=new THREE.Vector3(0,1,0);
function qcEndermanGaze(m){
 const o=qcEyeOrigin(),d=qcEyeDirection(),scale=qcMobAgeScale(m),p=o.clone().sub(new THREE.Vector3(m.x,m.y,m.z));
 p.applyAxisAngle(qcEyeForward,-m.yaw).multiplyScalar(1/scale);d.applyAxisAngle(qcEyeForward,-m.yaw);
 if(p.z<=.24||d.z>=0)return false;
 const ray=new THREE.Ray(p,d),hit=new THREE.Vector3();
 for(const box of qcEyeBoxes){
  if(!ray.intersectBox(box,hit))continue;
  const target=o.clone().addScaledVector(qcEyeDirection(),hit.distanceTo(p)*scale),delta=target.sub(o),length=delta.length();
  delta.normalize();let visible=true;
  for(let t=.09;t<length-.045;t+=.09){
   const x=Math.floor(o.x+delta.x*t),y=Math.floor(o.y+delta.y*t),z=Math.floor(o.z+delta.z*t);
   if(qcSolid(get(x,y,z))){visible=false;break}
  }
  if(visible)return true;
 }
 return false;
}
function qcGoatRam(m,dt,dist){
 m.qcRamCooldown=Math.max(0,(m.qcRamCooldown||0)-dt);
 if(gameMode!=='survival'||dist>16){m.qcRamWind=0;m.qcRamTime=0;return false}
 const dx=P.x-m.x,dz=P.z-m.z;
 if(m.qcRamWind>0){
  m.yaw=Math.atan2(dx,dz);m.qcRamWind=Math.max(0,m.qcRamWind-dt);
  if(!m.qcRamWind){
   m.qcRamYaw=m.yaw;m.qcRamTime=.92;m.qcRamHit=false;
   spawnParticles(m.x-.5,m.y-.15,m.z-.5,'#cbbcaf',4);
  }
  return true;
 }
 if(!(m.qcRamTime>0))return false;
 m.qcRamTime=Math.max(0,m.qcRamTime-dt);
 const a=m.qcRamYaw,x=m.x,z=m.z;
 qcMoveMob(m,x+Math.sin(a)*4,z+Math.cos(a)*4,7.2,dt);
 if(!m.qcRamHit&&Math.hypot(P.x-m.x,P.z-m.z)<.86&&Math.abs(P.y-m.y)<1.15){
  m.qcRamHit=true;m.qcRamTime=0;
  damagePlayer(5,false,{x:P.x-Math.sin(a),z:P.z-Math.cos(a),power:5.2,lift:3.2},'ram',m);
 }
 if(!m.qcRamTime)m.qcRamCooldown=3;
 return true;
}
function qcSpawnMountainGoats(){
 if(worldConfig.type==='flat')return;
 let count=0;
 for(let i=0;i<225&&count<5;i++){
  const x=4+((i*73+(seed>>>0)%97)%(N-8)),z=4+((i*137+(seed>>>8)%103)%(N-8));
  if(getBiome(x,z)!=='Mountains')continue;
  let y=H-3;while(y>2&&(soft(get(x,y-1,z))||PLANT.has(get(x,y-1,z))))y--;
  const p=qcMobSpot(x,z,2,y,3);
  if(!p||Math.abs(p[1]-y)>5||getBiome(p[0]|0,p[2]|0)!=='Mountains'||mobs.some(m=>m.qcType==='goat'&&Math.hypot(p[0]-m.x,p[2]-m.z)<5))continue;
  const goat=qcAddMob('goat',p,{naturalSpawn:true});
  if(goat){goat.qcNaturalGoat=true;count++}
 }
}
function qcUpdateMob(m,dt){
 if(m.qcType==='iron_golem'){qcGolemUpdate(m,dt);return;}
 if(m.qcType==='villager'){qcUpdateVillager(m,dt);return}
 if(m.qcType==='zombie-villager'&&qcStepZombieVillageCure(m,dt))return;
 qcApplyKnock(m,dt);
 const v=QC_TYPES[m.qcType],k=m.qcType,dx=P.x-m.x,dz=P.z-m.z,d=Math.hypot(dx,dz),dist=Math.hypot(dx,P.y-m.y,dz);
 m.phase+=dt;m.wander-=dt;m.pet=Math.max(0,m.pet-dt);m.anger=Math.max(0,m.anger-dt);m.trade=(m.trade||0)-dt;
 if(k==='turtle'){qcSwimTurtle(m,dt);return}
 if(k==='bat'){qcFlyBat(m,dt,dist);return}
 if(k==='bee'){qcFlyBee(m,dt,dist);return}
 if(k==='sulfur_cube'){qcStepSulfurCube(m,dt);return}
 if(k==='slime'||k==='magma_cube'){qcHopSlime(m,dt,dist);return}
 if(k==='axolotl'){qcSwimAxolotl(m,dt);return}
 if(qcIsSquid(k)){qcSwimSquid(m,dt);return}
 m.qcProvoked=Math.max(0,(m.qcProvoked||0)-dt);m.tradeGrace=Math.max(0,(m.tradeGrace||0)-dt);
 let gold=null;
 if(k==='piglin'){
  if(m.qcSword)m.qcSword.rotation.z=(m.cd>.94?-1.25:-.62)+Math.sin(m.phase*5)*.10;
  gold=m.qcProvoked?null:qcPiglinGold(m);
  if(gold){qcPiglinBarter(m,gold);if(drops.includes(gold)&&m.trade<=0)qcMoveMob(m,gold.x,gold.z,v.s,dt)}
  if(gameMode==='survival'&&d<13&&Math.abs(P.y-m.y)<6&&!qcPiglinHasGold()&&!gold&&!m.tradeGrace)m.anger=Math.max(m.anger,2.5);
  if(qcPiglinHasGold())m.anger=0;
 }
 if(k==='enderman'&&gameMode==='survival'&&!P.armor?.[QC_CARVED_PUMPKIN]&&dist<12&&qcEndermanGaze(m))m.anger=16;
 if(k==='enderman'){
  const wet=[.08,1.3,2.7].some(y=>isWater(get(m.x|0,Math.floor(m.y+y),m.z|0)));
  m.qcWaterTick=wet?(m.qcWaterTick||0)+dt:0;
  if(m.qcWaterTick>=.35){m.qcWaterTick=0;m.hp-=qcMitigateDamage(m,4);qcMarkMobHurt(m,.28);if(m.hp<=0){m.dead=.45;return}}
  m.shift=(m.shift||0)-dt;
  if(!wet&&m.shift<0&&m.hurt>.13&&Math.random()<.22){
   const p=qcMobSpot(m.x+(Math.random()-.5)*7,m.z+(Math.random()-.5)*7,3,m.y,5);
   if(p){spawnParticles(m.x-.4,m.y+.45,m.z-.4,'#b15bff',4);[m.x,m.y,m.z]=p;m.shift=1.3}
  }
 }
 // Wardens reacquire targets on vibration rather than quiet proximity.
 const active=gameMode==='survival'&&v.hostile&&(!v.neutral||m.anger>0)&&(k!=='piglin'||!qcPiglinHasGold()&&!gold&&!m.tradeGrace);
 if(k==='dragon'){
  const c=typeof qcEndExitCenter==='function'?qcEndExitCenter():null,[cx,cy,cz]=c||[N/2,18,N/2],a=m.phase*.41,dive=m.phase%14>9.5;
  const tx=dive?clamp(P.x,4,N-4,cx):cx+Math.cos(a)*14,tz=dive?clamp(P.z,4,N-4,cz):cz+Math.sin(a)*14;
  const xa=tx-m.x,za=tz-m.z,len=Math.max(1,Math.hypot(xa,za));m.x+=xa/len*v.s*dt;m.z+=za/len*v.s*dt;
  const ty=dive?Math.max(cy+.7,P.y+.8):cy+8+Math.sin(a*2)*2;m.y+=(ty-m.y)*Math.min(1,dt*1.6);
  if(len>1)m.yaw=Math.atan2(xa,za);
  for(const f of m.mesh.children)if(f.userData.wing)f.rotation.z=Math.sin(m.phase*6)*f.userData.wing*.48;
  if(active&&d<20&&m.cd<=0){m.cd=3.1;qcDragonLaunch(m)}
 }else if(k==='ghast'){
  const a=m.phase*.36,hx=m.home[0]+Math.cos(a)*7,hz=m.home[2]+Math.sin(a)*7;
  if(active&&d<24)qcMoveMob(m,m.x+(d<9?-dx:dx),m.z+(d<9?-dz:dz),v.s,dt);
  else qcMoveMob(m,hx,hz,v.s*.7,dt);
  const above=m.home[1]+Math.sin(m.phase*1.8)*1.0,ny=m.y+(above-m.y)*Math.min(1,dt*.7);
  if(!qcSolid(get(m.x|0,Math.floor(ny+2.65),m.z|0))&&!qcSolid(get(m.x|0,Math.floor(ny),m.z|0)))m.y=ny;
  for(const a of m.mesh.children)if(a.userData.qcTentacle!==undefined)a.rotation.x=Math.sin(m.phase*3+a.userData.qcTentacle)*.18;
  if(active&&dist<(m.qcNightVision>0?35:29)&&m.cd<=0&&qcMobVisible(m,1.8)){m.cd=3.4;qcFireMob(m,0xf7662e,7)}
 }else if(v.fly){
  if(active&&d<23)qcMoveMob(m,m.x+(d<4?-dx:dx),m.z+(d<4?-dz:dz),v.s,dt);
  else qcMoveMob(m,m.home[0],m.home[2],v.s*.6,dt);
  const y=active&&d<20?clamp(P.y+2.4,MIN_Y+2,H-4,m.home[1]+1):m.home[1]+1.1+Math.sin(m.phase*2)*.4;
  const ny=m.y+(y-m.y)*Math.min(1,dt*1.1);
  if(!qcSolid(get(m.x|0,Math.floor(ny+.27),m.z|0))&&!qcSolid(get(m.x|0,Math.floor(ny+1.3),m.z|0)))m.y=ny;
  for(const f of m.mesh.children)if(f.userData.rod!==undefined){const a=f.userData.rod+m.phase*2.8;f.position.x=Math.cos(a)*.43;f.position.z=Math.sin(a)*.43}
  if(active&&dist<(m.qcNightVision>0?25:18)&&m.cd<=0&&qcMobVisible(m)){m.cd=k==='wither'?1.8:2.5;qcFireMob(m,k==='wither'?0x514879:0xff902c,v.hit)}
  else if(k==='wither'&&m.cd<=0){
   const o=new THREE.Vector3(m.x,m.y+1.2,m.z);let victim=null,best=16;
   for(const other of mobs){
    if(other===m||other.hp<=0||other.dead||other.kind==='zombie'||other.kind==='skeleton'||['wither_skeleton','zombified_piglin'].includes(other.qcType))continue;
    const range=Math.hypot(other.x-m.x,other.y-m.y,other.z-m.z);
    if(range<best&&qcSplashClear(o,new THREE.Vector3(other.x,other.y+(QC_TYPES[other.qcType]?.h??(other.hostile?1.65:.9))*qcMobAgeScale(other)*.55,other.z))){best=range;victim=other}
   }
   m.cd=victim?1.8:.35;if(victim)qcFireMob(m,0x514879,v.hit,victim);
  }
 }else{
  if(m.tame&&!m.qcSitting&&d>22){const p=qcMobSpot(P.x+2,P.z,1,P.y,5);if(p)[m.x,m.y,m.z]=p}
  if(k==='goat'&&qcGoatRam(m,dt,dist)){/* wind up, then charge on a fixed bearing */}
  else if(k==='piglin'&&gold&&m.trade<=0){/* pursuing offered gold */}
  else if(active&&dist<(m.qcNightVision>0?31:23)&&dist>1.0)qcMoveMob(m,P.x,P.z,v.s,dt);
  else if(m.tame&&!m.qcSitting&&d>2.3)qcMoveMob(m,P.x,P.z,v.s,dt);
  else if((k==='rabbit'||k==='fox')&&(d<(k==='fox'?3.8:2.8)||m.anger>0)){
   qcMoveMob(m,m.x-dx,m.z-dz,v.s*(.62+.55*Math.max(0,Math.sin(m.phase*13))),dt);
  }
  else if(!m.tame){
   if(m.wander<=0){m.wander=2+Math.random()*3;const a=Math.random()*6.28;m.target=[m.home[0]+Math.cos(a)*5,m.home[2]+Math.sin(a)*5]}
   if(m.target)qcMoveMob(m,...m.target,k==='rabbit'?v.s*(.2+.55*Math.max(0,Math.sin(m.phase*11))):v.s*.45,dt);
  }
  const feet=get(m.x|0,Math.floor(m.y+.12),m.z|0);
  m.vy=Math.max(qcPowderAt(m.x,m.y+Math.max(-.55,m.vy*dt)-.012,m.z)?-.72:-10,m.vy-17*dt);
  if(isWater(feet)&&k==='blab')m.vy=Math.max(m.vy,.76);
  const ny=m.y+m.vy*dt,gy=Math.floor(ny);
  if(m.vy<=0&&qcSolid(get(m.x|0,gy,m.z|0))){m.y=gy+1;m.vy=0}
  else{m.y=ny;
   if(m.y<MIN_Y+1){if(m.tame)[m.x,m.y,m.z]=m.home;else {m.dead=.45;m.hp=0}}}
  if(k==='warden'&&active&&dist<13&&dist>3.2&&m.cd<=0){m.cd=4.8;spawnParticles(P.x-.5,P.y+.7,P.z-.5,'#76d0d2',6);damagePlayer(5,true,{x:m.x,z:m.z,power:3.8},'sonic',m)}
 }
 const bug=k==='silverfish'||k==='endermite';
 if(k==='wither_skeleton'&&m.qcSword)m.qcSword.rotation.z=m.cd>1?-.99:-.60+.08*Math.sin(m.phase*6);
 if(active&&dist<v.r+.95&&m.cd<=0&&(!bug||Math.abs(m.y-P.y)<.57&&qcMobVisible(m,.2))&&(k!=='wither_skeleton'||qcMobVisible(m,1.4))){
  m.cd=(bug?.95:1.35)+(m.qcFrozen>0?.65:0);
  const blocked=damagePlayer(v.hit+(2*qcEffectLevel(m,'strength')),k!=='wither_skeleton',m);
  if(k==='wither_skeleton'&&!blocked&&P.hp>0)qcApplyEffect(P,'wither',1,7);
 }
 if(bug)for(const part of m.mesh.children){
  if(part.userData.qcBugLeg){const [side,i]=part.userData.qcBugLeg;part.rotation.y=Math.sin(m.phase*24+i*1.25)*.23*side}
  else if(part.userData.qcBugSegment!==undefined)part.position.x=Math.sin(m.phase*17-part.userData.qcBugSegment*.8)*.019;
 }
 if(k==='singer'){
  m.qcSings=Math.max(0,(m.qcSings||0)-dt);
  if(m.phase>(m.qcSongAt??3)&&d<12)qcSingerSong(m);
 }
 if(k==='blab'&&d<10&&m.phase>(m.qcBlabAt??(3+(m.x+m.z)%7))){m.qcBlabAt=m.phase+7+Math.random()*12;if(performance.now()>=qcBlabIdleAt){qcBlabIdleAt=performance.now()+2100;sfx('blab',m)}}
 if(k==='rabbit'&&d<12&&m.phase>(m.hopSound||0)){m.hopSound=m.phase+1.8+Math.random()*3.5;sfx(Math.random()<.65?'rabbit-hop':'rabbit',m)}
 m.mesh.position.set(m.x,m.y+(k==='rabbit'?Math.max(0,Math.sin(m.phase*11))*.18:0),m.z);m.mesh.rotation.y=m.yaw;m.mesh.rotation.z=m.pet>0?Math.sin(m.pet*19)*.17:k==='singer'&&m.qcSings>0?Math.sin(m.phase*11)*.105:0;
}
const qcBossRows=new Map(),qcBossVisible=new Set();
function qcBossUI(show=true){
 const container=$('qc-boss');if(!container)return;
 const visible=qcBossVisible;visible.clear();
 const guest=typeof qc15Guest==='function'&&qc15Guest();
 if(show)for(const mob of mobs){
  const type=mob.qcType,def=QC_TYPES[type];if(!def?.boss||mob.dead||!(mob.hp>0)||guest&&!mob.qc15Egg)continue;
  const dx=P.x-mob.x,dy=P.y-mob.y,dz=P.z-mob.z,range=type==='dragon'?60:28;
  if(dx*dx+dy*dy+dz*dz>=range*range)continue;
  visible.add(mob);
  let row=qcBossRows.get(mob);
  if(!row){
   const el=document.createElement('div'),name=document.createElement('span'),bar=document.createElement('progress');
   el.className='qc-boss-row';el.dataset.boss=type;bar.max=1;el.append(name,bar);
   container.append(el);row={el,name,bar};qcBossRows.set(mob,row);
  }
  const label=mob.qcName||def[cfg.lang]||def.en,value=Math.max(0,Math.min(1,mob.hp/def.hp));
  if(row.name.textContent!==label){row.name.textContent=label;row.bar.setAttribute('aria-label',label)}
  if(row.bar.value!==value)row.bar.value=value;
  if(visible.size>=5)break; // Bound the HUD height on small screens and crowded creative worlds.
 }
 for(const [mob,row] of qcBossRows)if(!visible.has(mob)){row.el.remove();qcBossRows.delete(mob)}
 container.classList.toggle('hide',!visible.size);
}
function qcLaunchFireball(o,dir,owner=null){
 if(qcMobShots.length>=35)return false;
 const mesh=new THREE.Mesh(qcShotGeo,new THREE.MeshBasicMaterial({color:0xff8b29}));mesh.scale.setScalar(1.55);
 mesh.position.copy(o).addScaledVector(dir,owner?.qcType==='ghast'?1.48:.44);scene.add(mesh);
 qcMobShots.push({mesh,v:dir.clone().multiplyScalar(owner?8.2:15),dmg:owner?7+(2*qcEffectLevel(owner,'strength')):6,t:6,fireball:true,blast:true,owner});
 if(owner)qcMobAttackSound(owner,'projectile');else sfx('throw');return true;
}
function qcTryReflectFireball(){
 const o=qcEyeOrigin(),d=qcEyeDirection(),max=Math.min(4.5,ray()?.dist??4.5);
 let best=null,t0=max;
 for(const q of qcMobShots){
  if(!q.fireball||!q.owner||q.reflected)continue;
  const rel=q.mesh.position.clone().sub(o),t=rel.dot(d);
  if(t>.1&&t<t0&&rel.addScaledVector(d,-t).lengthSq()<.82*.82){best=q;t0=t}
 }
 if(!best)return false;
 best.v.copy(d).multiplyScalar(18);best.reflected=true;best.t=5;
 best.mesh.material.color.setHex(0xffbc54);sfx('hit');haptic();return true;
}
function qcHitFireballBlock(c,previous){
 const id=get(...c);
 if(id===197&&['overworld','nether'].includes(qcDimension())&&qcTryNetherFrame(...c))return;
 if(id===78){ignite(...c,1.4);return}
 if(previous&&inside(...previous)&&!get(...previous)){
  const [x,y,z]=previous,b=get(x,y-1,z);
  if(qcFireSupport(b)){setBlock(x,y,z,qcSoulGround(b)?QC_SOUL_FIRE:QC_FIRE);return}
 }
 qcLightGround({c},false);
}
function qcStepFireball(q,dt){
 const p=q.mesh.position,step=q.v.clone().multiplyScalar(dt),n=Math.max(1,Math.ceil(step.length()/.19));
 step.multiplyScalar(1/n);q.t-=dt;
 for(let j=0;j<n;j++){
  const prev=[Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)];p.add(step);
  const c=[Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)],bid=get(...c);
  if(!inside(...c)||isWater(bid))return true;
  if(qcSolid(bid)){
   if(!q.owner||q.reflected)qcHitFireballBlock(c,prev);
   if(q.owner&&!q.reflected&&gameMode==='survival'&&Math.hypot(P.x-p.x,P.y+.8-p.y,P.z-p.z)<2.3)damagePlayer(4,true,{x:p.x,z:p.z,v:q.v,power:3.6},'fireball',q.owner);
   return true;
  }
  if(q.owner&&!q.reflected&&gameMode==='survival'&&Math.hypot(P.x-p.x,P.y+.8-p.y,P.z-p.z)<.74){damagePlayer(q.dmg,true,{x:p.x,z:p.z,v:q.v,power:3.8},'fireball',q.owner);return true}
  if(qcCrystalProjectile(p,!!q.owner&&!q.reflected))return true;
  if(!q.owner||q.reflected){
   const m=mobs.find(m=>{
    if(m.dead>0||m.hp<=0)return false;
    const d=QC_TYPES[m.qcType];
    return Math.hypot(m.x-p.x,m.z-p.z)<(d?.r??.42)+.25&&p.y>m.y-.1&&p.y<m.y+(d?.h??1.45)+.15;
   });
   if(m){
    m.hp-=qcMitigateDamage(m,q.reflected&&m.qcType==='ghast'?Math.max(24,m.hp):q.dmg);
    qcMarkMobHurt(m,.35);if(typeof qcEnchantBurn==='function')qcEnchantBurn(m,4);else m.qcBurn=Math.max(m.qcBurn||0,4);qcKnockMob(m,3.7);
    if(m.qcType)qcMobProvoke(m,16);
    if(m.hp<=0)m.dead=.45;
    sfx('hit');return true;
   }
  }
 }
 if(Math.random()<Math.min(1,dt*18))spawnParticles(p.x-.5,p.y-.5,p.z-.5,'#ff9d35',1);
 return q.t<=0;
}
function qcStepMobs(dt){
 qcStepPearls(dt);qcStepXp(dt);
 for(let i=qcMobShots.length-1;i>=0;i--){
  const o=qcMobShots[i],p=o.mesh.position;
  if(o.qcUndead){if(qcStepUndeadProjectile(o,dt)){disposeMesh(o.mesh);qcMobShots.splice(i,1)}continue;}
  if(o.iceShard){
   if(qcFrostShot(o,dt)){spawnParticles(p.x-.5,p.y-.25,p.z-.5,'#a9e7ff',5);qcDisposeMobShot(o);qcMobShots.splice(i,1)}
   continue;
  }
  if(o.fireball){
   if(qcStepFireball(o,dt)){spawnParticles(p.x-.5,p.y-.2,p.z-.5,'#ff8e3b',8);qcDisposeMobShot(o);qcMobShots.splice(i,1)}
   continue;
  }
  const witherShot=o.owner?.qcType==='wither',steps=(qcCrystals.length||witherShot)?Math.max(1,Math.ceil(o.v.length()*dt/.22)):1;
  let shattered=false,blocked=false,hit=false,victim=null,guestHit=false;
  for(let j=0;j<steps;j++){
   p.addScaledVector(o.v,dt/steps);
   blocked=qcSolid(get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)));
   if(blocked||(shattered=qcCrystalProjectile(p,true)))break;
   hit=gameMode==='survival'&&P.hp>0&&Math.hypot(P.x-p.x,P.y+.8-p.y,P.z-p.z)<.67;
   if(witherShot&&!hit)victim=mobs.find(m=>{
    if(m===o.owner||m.hp<=0||m.dead)return false;
    const def=QC_TYPES[m.qcType],age=qcMobAgeScale(m);
    return Math.hypot(m.x-p.x,m.z-p.z)<(def?.r??.42)*age+.16&&p.y>=m.y-.1&&p.y<=m.y+(def?.h??(m.hostile?1.65:.9))*age+.1;
   });
   if(witherShot&&!hit&&!victim&&typeof qc15WitherProjectileHit==='function')guestHit=qc15WitherProjectileHit(p,o);
   if(hit||victim||guestHit)break;
  }
  o.t-=dt;
  if(victim){
   victim.hp-=qcMitigateDamage(victim,o.dmg);qcMarkMobHurt(victim);
   if(victim.hp<=0){victim.dead=.45;victim.qcWitherKilled=true;}
   else if(qcApplyEffect(victim,'wither',1,8))victim.qcWitherBoss=true;
  }
  if(shattered||victim||guestHit){qcDisposeMobShot(o);qcMobShots.splice(i,1);continue}
  const impact=blocked;
  if(hit||o.t<=0||impact){
   if(hit){const guarded=damagePlayer(o.dmg,true,{x:p.x,z:p.z,v:o.v,power:2.8},o.owner?.kind==='skeleton'?'arrow':'projectile',o.owner);
    if(witherShot&&!guarded&&P.hp>0)qcApplyEffect(P,'wither',1,8);
   }
   else if(impact&&o.blast&&gameMode==='survival'&&Math.hypot(P.x-p.x,P.y+.8-p.y,P.z-p.z)<2.7)damagePlayer(4,true,{x:p.x,z:p.z,v:o.v,power:3.3},'projectile',o.owner);
   if(o.blast)spawnParticles(p.x-.5,p.y-.2,p.z-.5,'#ff8e3b',8);
   qcDisposeMobShot(o);qcMobShots.splice(i,1)
  }
 }
 for(const c of qcCrystals){c.mesh.userData.crystal.rotation.y+=dt*2;c.mesh.userData.crystal.position.y=.61+Math.sin(performance.now()*.003)*.09}
 qcCrystalStep(dt);qcStepApiary(dt);qcStepTurtleEggs(dt);qcAdvanceDarkVibrations(dt);
 qcMobTimer+=dt;if(qcMobTimer<4)return;qcMobTimer=0;
 const dim=qcMobDim(),has=k=>mobs.some(m=>m.qcType===k&&!m.dead);
 if(dim==='overworld'){
  qcStepCaveBats();qcStepOceanSquids();qcStepNativeTurtles();qcStepNativeDrowned();qcStepLushSquids();qcStepSulfurCubes();
  if(gameMode!=='spectator'&&++qcWaterRespawnDelay>=4){
   qcWaterRespawnDelay=0;qcReplenishOverworldFish();qcReplenishOverworldAxolotls();
  }
 }
 if(dim==='sift'){qcSpawnSiftFish();if(Math.random()<.45)qcSpawnSiftAxolotls();}
 const rate=gamerules.doMobSpawning===false?0:qc15Difficulty().spawn;
 if(dim==='nether'&&rate){
  const nearFort=qcDimensionSpawn('blaze'),cap=n=>Math.max(1,Math.round(n*rate));
  if(mobs.filter(m=>m.qcType==='zombified_piglin'&&m.hp>0).length<cap(8)&&Math.random()<.63*rate)qcNativeNether('zombified_piglin',nearFort,13);
  if(mobs.filter(m=>m.qcType==='ghast'&&m.hp>0).length<cap(3)&&Math.random()<.46*rate)qcNativeNether('ghast',qcDimensionSpawn('nether'),32);
  if(mobs.filter(m=>m.qcType==='magma_cube'&&!m.dead).length<cap(5)&&Math.random()<.52*rate)
   qcNativeNether('magma_cube',[P.x,P.y,P.z],21);
  const fortDistance=Math.hypot(P.x-nearFort[0],P.z-nearFort[2]);
  if(mobs.filter(m=>m.qcType==='wither_skeleton'&&!m.dead).length<cap(4)&&Math.random()<.42*rate){
   if(fortDistance<25&&Math.random()<.66)qcSpawnWitherSkeleton(true);else qcSpawnWitherSkeleton(false);
  }
  const blazeCount=mobs.filter(m=>m.qcType==='blaze'&&!m.dead).length;
  if(blazeCount<cap(3)&&Math.hypot(P.x-nearFort[0],P.z-nearFort[2])<28&&Math.random()<.56*rate)
   qcRegional('blaze',nearFort[0]+(Math.random()-.5)*9,nearFort[2]+(Math.random()-.5)*5,8,nearFort[1]);
 }
 if(rate&&(dim==='overworld'||dim==='nether')&&!has('enderman')&&(isNight||dim==='nether')&&Math.random()<.75*rate)qcRegional('enderman',P.x+10,P.z+4,9,dim==='nether'?P.y:undefined);
}
let qcCrystalBeam=null;
function qcClearCrystalBeam(){
 if(!qcCrystalBeam)return;
 disposeMesh(qcCrystalBeam);qcCrystalBeam=null;
}
function qcCrystalStand(x,y,z){
 return inside(x,y+1,z)&&[OBSIDIAN_ID,11].includes(get(x,y-1,z))&&!get(x,y,z)&&!get(x,y+1,z);
}
const qcCrystalAt=p=>qcCrystals.find(c=>c.p.every((v,i)=>v===p[i]));
function qcTowerCrystalSites(){
 if(!qcStructuresEnabled())return [];
 const c=N/2;return Array.from({length:7},(_,i)=>{
  const a=i*Math.PI*2/7;return [Math.floor(c+Math.cos(a)*21),28+(i*5)%14,Math.floor(c+Math.sin(a)*21)];
 });
}
function qcSpawnTowerCrystals(){
 for(const p of qcTowerCrystalSites())if(qcCrystalStand(...p)&&!qcCrystalAt(p))qcMarker(p,true);
}
function qcTryCrystalRevive(){
 if(qcMobDim()!=='end'||!qcBossFlag.dragon||mobs.some(m=>m.qcType==='dragon'&&!m.dead))return;
 const pads=qcEndCrystalSites().map(qcCrystalAt);
 if(pads.length!==4||pads.some(c=>!c||!qcCrystalStand(...c.p)))return;
 for(const c of pads)qcBreakCrystal(c,false,false);
 qcBossFlag.dragon=false;
 if(typeof qcDragonRevived==='function')qcDragonRevived();
 qcSpawnTowerCrystals();
 qcAddMob('dragon',[N/2+.5,Math.min(H-5,33),N/2+.5]);sfx('thunder');
}
function qcCrystalBurstFx(x,y,z){
 spawnParticles(x-.5,y-.5,z-.5,'#edb3ff',26);
 spawnParticles(x-.5,y-.3,z-.5,'#fff1ff',14);
 spawnParticles(x-.5,y-.4,z-.5,'#725594',12);
 qcCrystalBlastSound(x,y,z);
}
const qcCrystalShotRay=new THREE.Ray(),qcCrystalShotBox=new THREE.Box3(),qcCrystalShotPoint=new THREE.Vector3();
function qcCrystalBoltTrace(from,to,blockPoint){
 if(!qcCrystals.length)return null;
 const max=blockPoint?from.distanceTo(blockPoint):from.distanceTo(to)+1e-5;
 if(max<1e-5)return null;
 qcCrystalShotRay.origin.copy(from);qcCrystalShotRay.direction.copy(to).sub(from).normalize();
 let nearest=max,hit=null;
 for(const c of qcCrystals){
  const [x,y,z]=c.p;
  qcCrystalShotBox.min.set(x-.12,y-.15,z-.12);qcCrystalShotBox.max.set(x+1.12,y+1.45,z+1.12);
  const p=qcCrystalShotBox.containsPoint(from)?from:qcCrystalShotRay.intersectBox(qcCrystalShotBox,qcCrystalShotPoint);if(!p)continue;
  const distance=from.distanceTo(p);if(distance>=nearest)continue;
  nearest=distance;hit={crystal:c,p:p.clone()};
 }
 return hit;
}
function qcBreakCrystal(c,burst,write=true,mobTriggered=false){
 const i=qcCrystals.indexOf(c);if(i<0)return;
 qcCrystals.splice(i,1);disposeMesh(c.mesh);dirty=true;
 if(burst){const [x,y,z]=c.p;qcGameBlast(x+.5,y+.65,z+.5,'crystal',null,mobTriggered)}
 if(typeof qc16NetworkCrystalEvent==='function')qc16NetworkCrystalEvent(c.p,burst?'burst':'remove');
 if(write)save();
}
const QC_CRYSTAL_MELEE_HALF=.49,QC_CRYSTAL_MELEE_MIN_Y=-.02,QC_CRYSTAL_MELEE_MAX_Y=1.32;
function qcCrystalContains(c,x,y,z,r=0){
 const [a,b,d]=c.p;return Math.abs(x-a-.5)<QC_CRYSTAL_MELEE_HALF+r&&Math.abs(z-d-.5)<QC_CRYSTAL_MELEE_HALF+r&&y>b+QC_CRYSTAL_MELEE_MIN_Y-r&&y<b+QC_CRYSTAL_MELEE_MAX_Y+r;
}
function qcCrystalMelee(){
 if(!qcCrystals.length)return false;
 const max=Math.min(4,ray()?.dist??4),o=qcEyeOrigin(),d=qcEyeDirection();
 for(let t=0;t<max;t+=.06){
  const c=qcCrystals.find(c=>qcCrystalContains(c,o.x+t*d.x,o.y+t*d.y,o.z+t*d.z));
  if(c){qcBreakCrystal(c,true);return true}
 }
 return false;
}
function qcCrystalStep(dt){
 for(const c of qcCrystals.slice())if(!qcCrystalStand(...c.p))qcBreakCrystal(c,false);
 let source=null;
 const dragon=qcMobDim()==='end'&&mobs.find(m=>m.qcType==='dragon'&&!m.dead&&m.hp>0);
 if(dragon){
  let near=32;
  for(const p of qcTowerCrystalSites()){
   const c=qcCrystalAt(p);if(!c)continue;
   const [x,y,z]=p,d=Math.hypot(dragon.x-x-.5,dragon.y-y-.7,dragon.z-z-.5);
   if(d<near){near=d;source=c}
  }
 }
 if(!source){if(qcCrystalBeam)qcCrystalBeam.visible=false;return}
 if(!qcCrystalBeam){
  qcCrystalBeam=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3)),
    new THREE.LineBasicMaterial({color:0xeab7ff,transparent:true,opacity:.75}));
  qcCrystalBeam.frustumCulled=false;scene.add(qcCrystalBeam);
 }
 const [x,y,z]=source.p,attr=qcCrystalBeam.geometry.attributes.position;
 attr.setXYZ(0,x+.5,y+.84,z+.5);attr.setXYZ(1,dragon.x,dragon.y+1,dragon.z);attr.needsUpdate=true;
 qcCrystalBeam.visible=true;
 if(dragon.hp<QC_TYPES.dragon.hp){dragon.hp=Math.min(QC_TYPES.dragon.hp,dragon.hp+dt*2.5);dirty=true}
}

function qcCrystalProjectile(p,mobTriggered=false){
 const c=qcCrystals.find(c=>qcCrystalContains(c,p.x,p.y,p.z,.14));
 if(!c)return false;
 qcBreakCrystal(c,true,true,mobTriggered);return true;
}

function qcMarker(p,crystal){
 if(!inside(...p))return null;
 const g=new THREE.Group();g.position.set(p[0]+.5,p[1]+.18,p[2]+.5);scene.add(g);
 if(crystal){
  const shape=new THREE.Mesh(new THREE.OctahedronGeometry(.56),new THREE.MeshBasicMaterial({color:0xdd8aff,transparent:true,opacity:.86}));
  shape.position.y=.68;g.add(shape);g.userData.crystal=shape;qcPiece(g,[.42,.14,.42],[0,0,0],0x2d273c);
 }else{
  qcPiece(g,[.45,.46,.46],[0,.12,0],0x3f3a49);
  for(const n of [-1,1])qcPiece(g,[.09,.08,.03],[n*.10,.18,.24],0xc8c5d1);
 }
 const m={p,mesh:g};(crystal?qcCrystals:qcSkulls).push(m);
 if(crystal&&typeof qc16NetworkCrystalEvent==='function')qc16NetworkCrystalEvent(p,'place');
 return m;
}
function qcMobConsume(id){if(gameMode==='survival'){qcTakeInvStack(id,qcHeldStack(id),1);renderBar()}dirty=true}
function qcWitherMatch(p){
 const [x,y,z]=p;if(mobs.some(m=>m.qcType==='wither'&&!m.dead))return false;
 for(const [u,v] of [[1,0],[0,1]])for(let i=-1;i<=1;i++){
  const tx=x+i*u,tz=z+i*v,row=[-1,0,1].map(k=>[tx+k*u,y,tz+k*v]);
  if(get(tx,y-2,tz)!==198||!row.every(q=>get(q[0],q[1]-1,q[2])===198))continue;
  const heads=row.map(q=>qcSkulls.find(m=>m.p.every((v,k)=>v===q[k])));if(!heads.every(Boolean))continue;
  for(const q of row)setBlock(q[0],q[1]-1,q[2],0);setBlock(tx,y-2,tz,0);
  for(const h of heads){disposeMesh(h.mesh);qcSkulls.splice(qcSkulls.indexOf(h),1)}
  qcAddMob('wither',[tx+.5,y,tz+.5]);sfx('thunder');return true;
 }
 return false;
}
function qcEndCrystalSites(){
 const c=typeof qcEndExitCenter==='function'?qcEndExitCenter():[N/2,18,N/2];if(!c)return [];
 const [x,y,z]=c.map(Math.floor);return[[x-2,y+1,z],[x+2,y+1,z],[x,y+1,z-2],[x,y+1,z+2]];
}
const qcTurtleEggs=new Map();let qcTurtleEggClock=0;
function qcPaintTurtleItem(c,id){
 if(![QC_TURTLE_HELMET,QC_TURTLE_SCUTE,QC_TURTLE_EGG].includes(id))return false;
 const colors=id===QC_TURTLE_EGG?['#8d9a72','#f1e9c6','#d9dec1','#9eb782']:['#273d26','#476736','#6e9548','#a4b969'];
 const mask=id===QC_TURTLE_HELMET?['..00000..','.0322230.','033222330','032222230','022000220','021...120','.00...00.']:id===QC_TURTLE_SCUTE?['...000...','..03220..','.0332220.','032322210','022222210','.0222110.','..00000..']:['...000...','..01110..','.0112110.','.0121130.','011132110','011211210','.0121110.','..00000..'];
 for(const [y,row] of mask.entries())for(const [x,n] of [...row].entries())if(n!=='.'){c.fillStyle=colors[n];c.fillRect(3+x*3,4+y*3,3,3)}
 return true;
}
function qcTurtleModel(coat){
 const g=new THREE.Group(),colors=[0x578342,0x75954e,0x587853,0x648f56,0x3c754e],base=colors[coat%colors.length];
 const a=(size,pos,color)=>qcPiece(g,size,pos,color);
 a([.70,.18,.84],[0,.14,0],0xb5b788);a([.77,.18,.88],[0,.29,-.03],0x355a3c);a([.64,.17,.75],[0,.43,-.03],base);
 for(const x of [-.18,.18])for(const z of [-.23,.05,.28])a([.29,.025,.19],[x,.525,z],z===.05?0x87a654:base);
 a([.28,.22,.32],[0,.22,.55],base);a([.15,.085,.09],[0,.15,.73],0xb1ae76);
 for(const k of [-1,1]){
  a([.034,.045,.053],[k*.135,.245,.656],0x212e26);
  a([.029,.027,.03],[k*.15,.258,.671],0xe5efe0);
  for(const z of [-.27,.25]){
   const flipper=a([z>0?.29:.21,.067,.23],[k*.43,.12,z],base);flipper.userData.qcTurtleFlipper=[k,z];flipper.rotation.y=k*(z>0?.42:-.39);
  }
 }
 a([.14,.10,.18],[0,.14,-.49],base);
 return g;
}
function qcTurtleNest(x,y,z,r){let p=null,d=Infinity;const a=Math.floor(x),b=Math.floor(z),h=Math.floor(y);
 for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
  const xx=a+dx,zz=b+dz;
  for(let dy=-3;dy<=6;dy++){
   const yy=h+dy,dist=dx*dx+dz*dz+dy*dy;
   if(dist>r*r||dist>=d||!inside(xx,yy+1,zz)||get(xx,yy-1,zz)!==5||get(xx,yy,zz)||get(xx,yy+1,zz))continue;
   p=[xx,yy,zz];d=dist;
  }
 }
 return p;
}
function qcStepNativeTurtles(){
 if(qcMobDim()!=='overworld'||worldConfig.type==='flat'||gameMode==='spectator')return;
 const sea=qcOceanTopY(),living=mobs.filter(m=>m.qcType==='turtle'&&!m.dead);
 if(living.length>=7)return;
 for(let i=0;i<15;i++){
  const a=i*2.4+P.x*.04,r=7+i*1.65,x=Math.floor(P.x+Math.sin(a)*r),z=Math.floor(P.z+Math.cos(a)*r);
  if(!inside(x,sea,z)||!qcIsOceanBiome(getBiome(x,z))||get(x,sea,z)!==9||Math.abs(P.y-sea)>27||living.some(m=>Math.hypot(m.x-x,m.z-z)<10))continue;
  const shore=i<10?qcTurtleNest(x,sea,z,5):null;
  const at=shore?[shore[0]+.5,shore[1]+.08,shore[2]+.5]:[x+.5,sea-.65,z+.5];
  if(!shore&&!qcSquidWet(...at))continue;
  const m=qcAddMob('turtle',at);
  if(m){const nx=at[0]+1,b=get(Math.floor(nx),Math.floor(at[1]),Math.floor(at[2]));
   if(inside(Math.floor(nx),Math.floor(at[1]),Math.floor(at[2]))&&!qcSolid(b)&&!isLava(b)&&(isWater(b)||get(Math.floor(nx),Math.floor(at[1])-1,Math.floor(at[2]))===5))qcAddMob('turtle',[nx,at[1],at[2]]);return;}
 }
}
function qcSwimTurtle(m,dt){
 const wet=qcSquidWet(m.x,m.y+.19,m.z),speed=(wet?1.55:.78)*(m.qcBaby>0?.76:1);
 if(m.wander<=0||!m.qcTurtleGoal){
  m.wander=3+Math.random()*5;
  for(let i=0;i<12;i++){
   const a=Math.random()*Math.PI*2,r=1+Math.random()*4,x=m.x+Math.sin(a)*r,z=m.z+Math.cos(a)*r;
   const y=m.y+(wet?(Math.random()-.48)*2.6:0),xx=Math.floor(x),yy=Math.floor(y+.18),zz=Math.floor(z);
   if(inside(xx,yy,zz)&&!qcSolid(get(xx,yy,zz))&&!isLava(get(xx,yy,zz))){m.qcTurtleGoal=[x,y,z];break}
  }
 }
 const target=m.qcTurtleGoal||[m.x,m.y,m.z];
 qcMoveMob(m,target[0],target[2],speed,dt);
 if(wet){
  const dy=Math.max(-.75,Math.min(.75,(target[1]-m.y)*1.7))*dt;
  const y=m.y+dy;
  if(y>MIN_Y+.8&&!qcSolid(get(Math.floor(m.x),Math.floor(y+.08),Math.floor(m.z)))&&!isLava(get(Math.floor(m.x),Math.floor(y+.15),Math.floor(m.z))))m.y=y;
  m.vy=0;
 }else{
  m.vy=Math.max(-10,(m.vy||0)-14*dt);
  const y=m.y+m.vy*dt,ground=Math.floor(y-.065);
  if(qcSolid(get(Math.floor(m.x),ground,Math.floor(m.z)))){m.y=ground+1;m.vy=0}else m.y=y;
  if(m.y<MIN_Y+.5){m.hp=0;m.dead=.45}
 }
 const sway=Math.sin(m.phase*(wet?7:5))*(wet?.49:.23);
 for(const part of m.mesh.children){const f=part.userData.qcTurtleFlipper;if(f){part.rotation.y=f[0]*(f[1]>0?.42:-.39)+f[0]*sway*(f[1]>0?1:-1);part.rotation.z=wet?f[0]*sway*.65:0}}
 m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
}
function qcRestoreTurtleEggs(save){
 qcTurtleEggs.clear();qcTurtleEggClock=0;
 for(const row of Array.isArray(save?.qcTurtleEggs)?save.qcTurtleEggs.slice(0,256):[]){
  if(!Array.isArray(row))continue;const [k,time]=row;
  if(Number.isInteger(k)&&k>=0&&k<data.length&&qcTurtleEggCount(data[k]))qcTurtleEggs.set(k,clamp(time,0,95,80));
 }
 for(const k of Object.keys(edits))if(qcTurtleEggCount(edits[k])&&qcTurtleEggCount(data[k])&&qcTurtleEggs.size<256&&!qcTurtleEggs.has(+k))qcTurtleEggs.set(+k,80);
}
function qcZombieTrampleTurtleEggs(m,dt){
 if(gamerules.mobGriefing===false)return;
 m.qcEggTrample=Math.max(0,(m.qcEggTrample||0)-dt);if(m.qcEggTrample>0)return;
 const p=[Math.floor(m.x),Math.floor(m.y-.05),Math.floor(m.z)];
 if(!qcTurtleEggCount(get(...p)))p[1]++;
 const n=qcTurtleEggCount(get(...p));if(!n)return;
 m.qcEggTrample=.72;setBlock(...p,n===1?0:QC_TURTLE_EGG_FORMS[n-2]);spawnParticles(...p,'#dad6ac',5);
}
function qcStepTurtleEggs(dt){
 if(!gamerules.randomTickSpeed)return;
 if(!qcTurtleEggs.size)return;
 qcTurtleEggClock+=dt;if(qcTurtleEggClock<1)return;
 const elapsed=qcTurtleEggClock;qcTurtleEggClock=0;
 for(const [k,time] of qcTurtleEggs){
  const p=[k%N,qcIndexY(k),Math.floor(k/N)%N],n=qcTurtleEggCount(get(...p));if(!n){qcTurtleEggs.delete(k);continue}
  const [x,y,z]=p;
  if(get(x,y-1,z)!==5){setBlock(...p,0);continue}
  if(get(x,y+1,z))continue;
  if(time>elapsed){qcTurtleEggs.set(k,time-elapsed);continue}
  let hatched=0;
  for(let j=0;j<n;j++){const m=qcAddMob('turtle',[x+.33+(j%2)*.33,y+.05,z+.33+Math.floor(j/2)*.33],{qcBaby:600});if(!m)break;hatched++}
  if(!hatched)continue;
  setBlock(...p,hatched===n?0:QC_TURTLE_EGG_FORMS[n-hatched-1]);spawnParticles(x,y,z,'#e9ebc7',6);
 }
}
function qcBreedFood(kind){
 return kind==='turtle'?81:kind==='pig'?5504:kind==='goat'?5506:kind==='chicken'?QC_WHEAT_SEEDS:kind==='sheep'||kind==='cow'?QC_WHEAT:0;
}
const QC_BABY_SECONDS=600,QC_SCRIPTED_ADULT=new Set(['dragon','wither','warden','iron_golem']);
function qcMobAgeScale(m){
 const t=m.qcBaby||0;
 return t>0?1-(m.kind==='zombie'?.44:.42)*Math.min(1,t/55):1;
}
function qcRemoveAgeScale(m){
 if(m.qcVisualAgeScale&&m.qcVisualAgeScale!==1)m.mesh.scale.multiplyScalar(1/m.qcVisualAgeScale);
 m.qcVisualAgeScale=1;
}
function qcSizeBreedingMob(m){
 const n=qcMobAgeScale(m),old=m.qcVisualAgeScale||1;
 if(Math.abs(n-old)>1e-7)m.mesh.scale.multiplyScalar(n/old);
 m.qcVisualAgeScale=n;
 if(m.kind==='zombie'){
  const head=m.mesh.children[1];if(head)head.scale.setScalar(1+.24*(1-n)/.44);
 }
}
function qcRestoreBreedState(m,s,allowChance=false){
 const now=Date.now();
 let until=0;
  if(qcTickFrozen&&Number.isFinite(s?.qcBaby))until=s.qcBaby>0?now+Math.min(s.qcBaby,QC_BABY_SECONDS)*1000:0;
 else if(Number.isFinite(s?.qcBabyUntil))until=Math.min(s.qcBabyUntil,now+QC_BABY_SECONDS*1000);
 else if(s?.qcBaby>0)until=now+QC_BABY_SECONDS*1000;
 else if(allowChance&&s?.qcBaby!==0&&Math.random()<(m.kind==='zombie'?.10:.08))until=now+QC_BABY_SECONDS*1000;
 m.qcBabyUntil=Math.max(0,until);
 m.qcBaby=Math.max(0,(m.qcBabyUntil-now)/1000);
 if(qcBreedFood(m.kind)||m.kind==='horse'){
  m.qcCourt=clamp(s?.qcCourt,0,20,0);
  if(m.kind==='chicken'&&Number.isFinite(s?.qcEggDelay))m.qcEggDelay=clamp(s.qcEggDelay,0,150,60);
  m.qcBreedDelay=clamp(s?.qcBreedDelay,0,60,0);
 }
 qcSizeBreedingMob(m);
}
function qcStepBreedState(m,dt){
 if(m.qcBaby>0){
  m.qcBaby=Math.max(0,m.qcBaby-dt);
  if(m.qcBaby)m.qcBabyUntil=Date.now()+m.qcBaby*1000;
  if(!m.qcBaby){m.qcBabyUntil=0;dirty=true}
  qcSizeBreedingMob(m);
 }
 if(!qcBreedFood(m.kind)&&m.kind!=='horse')return;
 if(m.qcBreedDelay>0)m.qcBreedDelay=Math.max(0,m.qcBreedDelay-dt);
 if(m.qcCourt>0)m.qcCourt=Math.max(0,m.qcCourt-dt);
}
function qcFarmResident(kind){return !!qcBreedFood(kind)||kind==='panda'||kind==='fish'}
function qcSaveFarmMobs(){
 return mobs.filter(m=>qcFarmResident(m.kind)&&!m.dead&&m.hp>0).sort((a,b)=>Number(!!b.qcSaddle)-Number(!!a.qcSaddle)).slice(0,72).map(m=>({
  kind:m.kind,...qcMountGearState(m),p:[m.x,m.y,m.z],hp:m.hp,yaw:m.yaw,name:m.qcName,placedEgg:m.placedEgg,coat:m.kind==='turtle'?m.coat:undefined,portal:m.kind==='turtle'&&m.qcPortalSaved===true,
  wool:m.kind==='sheep'?m.drop:undefined,sheared:m.sheared,shearTime:m.shearTime,
  qcEggDelay:m.qcEggDelay,qcFishCoat:m.kind==='fish'?m.coat:undefined,qcBaby:m.qcBaby||0,qcBabyUntil:m.qcBabyUntil,qcCourt:m.qcCourt||0,qcBreedDelay:m.qcBreedDelay||0,
  elixirs:typeof qcElixirState==='function'?qcElixirState(m,QC_MOB_ELIXIRS):undefined
 }));
}
function qcTryBreed(id){
 const seed=[QC_WHEAT_SEEDS,QC_BEET_SEEDS,QC_MELON_SEEDS,QC_PUMPKIN_SEEDS].includes(id);
 if(!seed&&![81,QC_CARROT,QC_CABBAGE,QC_WHEAT].includes(id))return false;
 const m=aimMob(Math.min(3.5,ray()?.dist??3.5));
 if(!m||(m.kind==='chicken'?!seed:qcBreedFood(m.kind)!==id))return false;
 return qcFeedBreeding(m,id);
}
function qcFeedBreeding(m,id){
 if(m.qcBaby>0||m.qcCourt>0||m.qcBreedDelay>0||m.hp<=0||m.qcRamWind||m.qcRamTime)return true;
 if(gameMode==='survival'&&!(P.inv[id]>0))return true;
 qcMobConsume(id);m.qcCourt=20;
 const hearts=m=>spawnParticles(m.x-.5,m.y+.5,m.z-.5,'#ff5577',7);
 hearts(m);sfx('eat');haptic();
 const mate=mobs.find(o=>o!==m&&o.kind===m.kind&&!o.dead&&o.hp>0&&!o.qcBaby&&!o.qcMountRider&&(m.kind!=='horse'||o.tame)&&o.qcCourt>0&&Math.hypot(o.x-m.x,o.y-m.y,o.z-m.z)<7);
 if(!mate||mobs.filter(o=>(qcBreedFood(o.kind)||o.kind==='horse')&&!o.dead).length>=64)return true;
 if(m.kind==='turtle'){
  const p=qcTurtleNest((m.x+mate.x)/2,(m.y+mate.y)/2,(m.z+mate.z)/2,10);
  if(!p)return true;
  setBlock(...p,QC_TURTLE_EGG_FORMS[Math.floor(Math.random()*4)]);if(!qcTurtleEggCount(get(...p)))return true;
  mate.qcCourt=m.qcCourt=0;mate.qcBreedDelay=m.qcBreedDelay=45;
  if(gameMode==='survival')spawnDrop(p[0]+.5,p[1]+.4,p[2]+.5,QC_TURTLE_SCUTE,0,1.6,0,.3);
  return true;
 }
 const point=qcMobSpot((m.x+mate.x)/2,(m.z+mate.z)/2,2,(m.y+mate.y)/2,3);
 if(!point)return true;
 let baby;
 if(m.kind==='horse')baby=qcAddMob('horse',point,{qcBaby:QC_BABY_SECONDS,coat:Math.random()<.5?m.coat:mate.coat});
 else if(m.kind==='goat')baby=qcAddMob('goat',point,{qcBaby:600});
 else if(spawnEggMob(EGG_ID.get(m.kind),...point,{qcBaby:600,wool:m.drop}))baby=mobs.at(-1);
 if(!baby)return true;
 baby.placedEgg=0;mate.qcCourt=m.qcCourt=0;mate.qcBreedDelay=m.qcBreedDelay=35;
 hearts(baby);return true;
}
function qcPoseBlab(m){
 const scale=m.qcSitting?.72:1;
 m.mesh.scale.y*=scale/(m.qcSitPose||1);m.qcSitPose=scale;
}
function qcInteractBlab(id){
 const berry=id===18||id===QC_GLOW_BERRY,stay=sneakDown();
 if(!stay&&id!==0&&!berry)return false;
 const m=aimMob(Math.min(4,ray()?.dist??4));
 if(m?.qcType!=='blab'||m.dead||m.hp<=0)return false;
 if(m.tame===true&&stay){
  m.qcSitting=!m.qcSitting;m.qcGateTicks=0;m.vx=m.vz=0;qcPoseBlab(m);
  if(m.qcSitting)qcSay('Blab will stay here.','Блаб останется здесь.','Блаб залишиться тут.','Blab se quedará aquí.');
  else qcSay('Blab will follow you.','Блаб пойдёт за тобой.','Блаб піде за тобою.','Blab te seguirá.');
  dirty=true;save();haptic();return true;
 }
 if(!berry&&id!==0)return false;
 if(berry){
  if(gameMode==='survival'&&!(P.inv[id]>0))return true;
  qcMobConsume(id);
  if(!m.tame){m.tame=true;addChat(qcMobLang('Blab is now your friend.','Блаб теперь твой друг.','Блаб тепер твій друг.','Blab es tu amigo.'))}
 }
 if(m.tame===true){
  m.pet=1.15;m.hp=Math.min(QC_TYPES.blab.hp,m.hp+2);
  spawnParticles(m.x-.4,m.y+.55,m.z-.4,'#e589dc',6);
  if(performance.now()>=(m.qcBlabPetAt||0)){m.qcBlabPetAt=performance.now()+650;sfx('blab-pet',m)}
  dirty=true;if(berry)save();
 }
 return true;
}
function qcTryMobSpecial(put,id){
 if(!put)return false;
 if(id!==305&&id!==304&&id!==18&&id!==QC_GLOW_BERRY&&id!==0)return false;
 const h=ray();
 if(id===305&&h&&get(...h.c)===198){
  const p=[h.c[0],h.c[1]+1,h.c[2]];
  if(!inside(...p)||get(...p)||qcSkulls.length>=18||qcSkulls.some(m=>m.p.every((v,i)=>v===p[i])))return true;
  qcMarker(p,false);qcMobConsume(id);qcWitherMatch(p);return true;
 }
 if(id===304){
  if(!h||![OBSIDIAN_ID,11].includes(get(...h.c)))return true;
  const [x,y,z]=h.c,p=[x,y+1,z];
  if(!qcCrystalStand(...p)||qcCrystalAt(p)||qcCrystals.length>=128||
     mobs.some(m=>!m.dead&&Math.hypot(m.x-x-.5,m.z-z-.5)<.75&&m.y<y+2.2&&m.y+(QC_TYPES[m.qcType]?.h??1)>y+1)||
     Math.abs(P.x-x-.5)<.72&&Math.abs(P.z-z-.5)<.72&&P.y<y+2.2&&P.y+playerHeight()>y+1)return true;
  qcMarker(p,true);qcMobConsume(id);qcTryCrystalRevive();save();return true;
 }
 if(id===QC_PEARLESCENT&&qcMobDim()==='sift'){
   const singer=aimMob(Math.min(4,h?.dist??4));if(singer?.qcType==='singer'){
    if((singer.qcNextBarter||0)>singer.phase)return true;
    if(gameMode==='survival'&&!(P.inv[id]>0))return true;
    qcMobConsume(id);qcBarterSinger(singer);
    return true;
   }
 }
 if(id===0){
  const m=aimMob(Math.min(4,h?.dist??4));
  if(m?.qcType==='singer'){if(m.phase>(m.qcInteractSong||0)){m.qcInteractSong=m.phase+3;qcSingerSong(m,true)}return true}
 }
 return false;
}
