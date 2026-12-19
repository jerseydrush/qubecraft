'use strict';
// Qubecraft audio: captions. Ordered compatibility script for the existing gameplay bindings.

const QC_CAPTIONS={
 ...QC_EXTRA_FOLEY_CAPTIONS,
 'crystal-blast':['End Crystal explodes','Кристалл Края взрывается','Кристал Енду вибухає','Explota un cristal del End'],
 'village-bell':['Village bell rings','Звонит колокол','Дзвонить дзвін','Suena la campana'],
 'portal-nether':['Nether portal hums','Гул портала в Незер','Гул порталу Незеру','Zumbido del portal del Nether'],
 'portal-end':['End portal pulses','Пульсация портала в Энд','Пульсація порталу Енду','Pulso del portal del End'],
 'portal-sift':['Sift portal sings','Пение портала в Сифт','Спів порталу Сіфту','Canto del portal de Sift'],
 'step-grass':["Grass rustles","Шаги по траве","Кроки по траві","Pasos sobre hierba"],
 'step-wood':["Footsteps on wood","Шаги по дереву","Кроки по дереву","Pasos sobre madera"],
 'step-sand':["Footsteps on sand","Шаги по песку","Кроки по піску","Pasos sobre arena"],
 'step-gravel':["Gravel crunches","Хруст гравия","Хрускіт гравію","Cruje la grava"],
 'step-snow':["Snow crunches","Хруст снега","Хрускіт снігу","Cruje la nieve"],
 'step-ice':["Footsteps on ice","Шаги по льду","Кроки по льоду","Pasos sobre hielo"],
 'step-metal':["Metal clanks","Шаги по металлу","Кроки по металу","Pasos sobre metal"],
 'land':["Landing","Приземление","Приземлення","Aterrizaje"],
 brk:['Block breaks','Блок ломается','Блок ламається','Se rompe un bloque'],
 plc:['Block placed','Блок поставлен','Блок поставлено','Se coloca un bloque'],
 'wood-open':['Wooden panel opens','Деревянная створка открывается','Дерев’яна стулка відчиняється','Se abre una hoja de madera'],
 'wood-close':['Wooden panel closes','Деревянная створка закрывается','Дерев’яна стулка зачиняється','Se cierra una hoja de madera'],
 'iron-open':['Iron panel opens','Железная створка открывается','Залізна стулка відчиняється','Se abre una hoja de hierro'],
 'iron-close':['Iron panel closes','Железная створка закрывается','Залізна стулка зачиняється','Se cierra una hoja de hierro'],
 step:['Footsteps','Шаги','Кроки','Pasos'],
 'step-soft':['Soft footsteps','Тихие шаги','Тихі кроки','Pasos suaves'],
 'step-stone':['Footsteps on stone','Шаги по камню','Кроки по каменю','Pasos sobre piedra'],
 'fluid-water':['Water bubbles','Бульканье воды','Булькання води','Burbujeo de agua'],
 'fluid-pearl':['Pearlescent water chimes','Переливы перламутровой воды','Передзвін перламутрової води','Tintineo de agua nacarada'],
 'fluid-lava':['Lava bubbles','Бульканье лавы','Булькання лави','Burbujeo de lava'],
 'step-water':['Water splashes','Всплески воды','Сплески води','Salpicaduras de agua'],
 jump:['Jump','Прыжок','Стрибок','Salto'],
 hurt:['Player hurt','Игрок ранен','Гравець поранений','Jugador herido'],
 eat:['Eating','Звуки еды','Звуки їжі','Comiendo'],
 hit:['Hit lands','Удар попал','Удар влучив','Golpe acertado'],
 hiss:['Hissing','Шипение','Шипіння','Siseo'],
 'warden-echo':['Muffled Warden rumble','Приглушённый гул вардена','Приглушений гуркіт вардена','Retumbo lejano del Warden'],
 craft:['Crafting','Создание предмета','Створення предмета','Fabricación'],
 mob:['Creature sound','Звук существа','Звук істоти','Sonido de criatura'],
 sheep:['Sheep bleats','Блеяние овцы','Мекання вівці','Balido de oveja'],
 pig:['Pig oinks','Хрюканье свиньи','Рохкання свині','Gruñido de cerdo'],
 cow:['Cow moos','Мычание коровы','Мукання корови','Mugido de vaca'],
 chicken:['Chicken clucks','Кудахтанье курицы','Кудкудакання курки','Cacareo de gallina'],
 panda:['Panda snuffles','Сопение панды','Сопіння панди','Resoplido de panda'],
 warden:['Warden rumbles','Варден рычит','Варден гарчить','Rugido del guardián'],
 zombie:['Zombie groans','Стон зомби','Стогін зомбі','Gemido de zombi'],
 skeleton:['Skeleton rattles','Гремят кости скелета','Гримлять кістки скелета','Traqueteo de esqueleto'],
 creeper:['Creeper hisses','Шипит крипер','Шипить кріпер','Siseo de creeper'],
 'creeper-fuse':['Creeper fuse hisses','Шипит запал крипера','Шипить ґніт кріпера','Sisea la mecha del creeper'],
 blab:['Blab squeaks','Блаб пищит','Блаб пищить','El Blab gorjea'],
 'blab-pet':['Blab trills happily','Блаб радостно пищит','Блаб радісно пищить','El Blab gorjea feliz'],
 rabbit:['Rabbit chirps','Звук кролика','Звук кролика','Chirrido de conejo'],
 'rabbit-hop':['Rabbit hops','Кролик прыгает','Кролик стрибає','Saltos de conejo'],
 thunder:['Thunder rumbles','Гремит гром','Гримить грім','Retumba un trueno'],
 rain:['Rain patters','Шум дождя','Шум дощу','Repiqueteo de lluvia'],
 'snow-wind':['Snowy wind','Ветер со снегом','Вітер зі снігом','Viento con nieve'],
 'sand-wind':['Sandstorm','Песчаная буря','Піщана буря','Tormenta de arena'],
 bow:['Arrow fired','Выпущена стрела','Випущено стрілу','Flecha disparada'],
 throw:['Item thrown','Предмет брошен','Предмет кинуто','Objeto lanzado'],
 note:['Note block plays','Играет нотный блок','Грає нотний блок','Suena un bloque musical'],
 record:['Record plays','Играет пластинка','Грає платівка','Suena un disco']
};
const qcCaptionQueue=new Map();
const qcSoundCaptionHud=$('qc-sound-captions');
let qcCaptionMark='',qcWeatherCaptionAt=0;
const QC_CAPTION_PRIORITY={hurt:5,hit:4,thunder:4,bow:3,rabbit:3,'rabbit-hop':3,rain:0,'snow-wind':0,'sand-wind':0,step:1,'step-soft':1,'step-stone':1,'step-water':1};
for(const key of Object.keys(QC_CAPTIONS))if(key.startsWith('step-'))QC_CAPTION_PRIORITY[key]=1;
function qcCaption(type,src){
 if(!cfg.captions||!playing||!worldLoaded)return;
 let key=type;
 if(type==='mob'&&src?.kind&&Object.hasOwn(QC_CAPTIONS,src.kind))key=src.kind;
 const text=QC_CAPTIONS[key];
 if(!text)return;
 // Ground surface changes should update the same footstep entry.
 const group=key==='step'||key.startsWith('step-')?'footsteps':key.startsWith('fire-')?'fire':['rain','snow-wind','sand-wind'].includes(key)?'weather':key;
 const at=performance.now(),old=qcCaptionQueue.get(group);
 let side='';
 if(src&&Number.isFinite(src.x)&&Number.isFinite(src.z)){
  const turn=(src.x-P.x)*Math.cos(P.yaw)-(src.z-P.z)*Math.sin(P.yaw);
  if(Math.abs(turn)>1.3)side=turn<0?'‹ ':' ›';
 }
 qcCaptionQueue.set(group,{group,key,side,at:old?.key===key?old.at:at,until:at+(QC_CAPTION_PRIORITY[key]===0?2350:1750)});
}
function qcWeatherCaption(level){
 if(!cfg.captions||!playing||level<.18)return;
 const now=performance.now();
 if(now<qcWeatherCaptionAt)return;
 qcWeatherCaptionAt=now+1250;
 qcCaption(sandView>.52?'sand-wind':snowView>.52?'snow-wind':'rain');
}
function qcTickCaptions(inMenu,now=performance.now()){
 if(inMenu||!cfg.captions||!playing||!worldLoaded){
  qcCaptionQueue.clear();qcWeatherCaptionAt=0;
 }
 for(const [id,v] of qcCaptionQueue)if(v.until<=now)qcCaptionQueue.delete(id);
 const list=[...qcCaptionQueue.values()].sort((a,b)=>(QC_CAPTION_PRIORITY[b.key]??2)-(QC_CAPTION_PRIORITY[a.key]??2)||b.at-a.at).slice(0,3);
 const mark=cfg.lang+'|'+list.map(v=>v.key+v.side).join('|');
 if(mark===qcCaptionMark)return;
 qcCaptionMark=mark;
 const l={en:0,ru:1,uk:2,es:3}[cfg.lang]??0;
 qcSoundCaptionHud.replaceChildren(...list.map(v=>{
  const row=document.createElement('span'),text=QC_CAPTIONS[v.key][l];
  row.textContent=v.side.trim()==='‹'?v.side+text:text+v.side;return row;
 }));
 qcSoundCaptionHud.classList.toggle('hide',!list.length);
}

