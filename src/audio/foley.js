'use strict';
// Qubecraft audio: foley. Ordered compatibility script for the existing gameplay bindings.

// Separate impact and texture layers keep the block family audible on both actions.
const QC_BLOCK_TONES={
 wood:    {filter:'bandpass',hz:690,q:.8,noise:.24,grain:.085,pitch:[218,448],ring:.084,type:'triangle',tone:.16},
 stone:   {filter:'bandpass',hz:1780,q:.78,noise:.33,grain:.063,pitch:[148,910],ring:.062,type:'triangle',tone:.10},
 soil:    {filter:'lowpass',hz:780,q:.4,noise:.33,grain:.12,pitch:[87],ring:.046,type:'sine',tone:.13},
 sand:    {filter:'bandpass',hz:2200,q:.60,noise:.27,grain:.17,pitch:[130],ring:.031,type:'sine',tone:.056},
 gravel:  {filter:'bandpass',hz:1260,q:.78,noise:.37,grain:.09,pitch:[110,287],ring:.051,type:'triangle',tone:.082},
 glass:   {filter:'highpass',hz:4380,q:.52,noise:.30,grain:.16,pitch:[1640,2670,3720],ring:.16,type:'sine',tone:.12},
 ice:     {filter:'bandpass',hz:3600,q:.87,noise:.28,grain:.115,pitch:[760,1640],ring:.13,type:'sine',tone:.10},
 foliage: {filter:'bandpass',hz:3300,q:.53,noise:.28,grain:.16,pitch:[270],ring:.043,type:'sine',tone:.040},
 cloth:   {filter:'lowpass',hz:970,q:.25,noise:.18,grain:.10,pitch:[119],ring:.062,type:'sine',tone:.10},
 snow:    {filter:'bandpass',hz:1530,q:.68,noise:.24,grain:.14,pitch:[76,151],ring:.058,type:'sine',tone:.07},
 crystal: {filter:'bandpass',hz:4650,q:1.45,noise:.14,grain:.13,pitch:[1094,1640,2460,3690],ring:.26,type:'sine',tone:.13},
 metal:   {filter:'bandpass',hz:2800,q:1.8,noise:.20,grain:.052,pitch:[485,1078,1864],ring:.19,type:'sine',tone:.16}
};
const QC_BLOCK_WOOD_SOUND=new Set([4,8,19,20,21,22,27,29,49,53,54,57,58,59,60,75,76,77,100,101,102,104,203,204,220,221,243,251,252,253,450,567]);
const QC_BLOCK_SOIL_SOUND=new Set([1,2,39,52,106,229,235,466,7980,7983,7984,7985]);
const QC_BLOCK_METAL_SOUND=new Set([222,223,224,225,453,454,479,489,589,7400]);
function qcBlockMaterial(id){
 const raw=id,shape=SLAB_VARIANTS.get(id)||qcStairs.get(id)||qcWalls.get(id);
 if(shape)id=shape.block;
 const panel=QC_PANEL_FORMS.get(raw);
 if(panel)return panel.metal>=0?'metal':'wood';
 if(typeof qcTurtleEggCount==='function'&&qcTurtleEggCount(id))return 'glass';
 if(QC_BED_WOOL.includes(id)||QC_BEDS.has(raw)||QC_CARPETS.has(raw)||[36,48,116].includes(id)||id===QC_WET_SPONGE)return 'cloth';
 if(qcAmethystCluster(id)||id===227)return 'crystal';
 if(QC_GLASS.has(id)||id===7)return 'glass';
 if(qcSlipperyIce(id)||QC_SPIKES.get(raw)?.[0]===219)return 'ice';
 if(isSnowLayer(raw)||id===55||id===QC_POWDER_SNOW)return 'snow';
 if(id>=470&&id<=477||QC_BLOCK_METAL_SOUND.has(id)||[155,668,8230].includes(id))return 'metal';
 if(id===5||id===198||qcConcreteByPowder.has(id))return 'sand';
 if(id===64)return 'gravel';
 if(QC_BLOCK_SOIL_SOUND.has(id)||id===QC_FARM_RECOVERY||id===QC_SOUL_SOIL)return 'soil';
 if(isLeaf(id)||PLANT.has(raw)||qcAquaticPlant(raw)||qcIsPickle(raw)||QC_CORAL.get(raw)?.form)return 'foliage';
 if(QC_BLOCK_WOOD_SOUND.has(id)||QC_SIGN_FORMS.has(raw)||qcLeafTreeTrunks.has(id)||QC_COMPOST_WOODS.has(id)||QC_BAMBOO_GATE_FORMS.has(raw)||id===QC_BAMBOO_BLOCK||DOOR.has(raw)||GATE.has(raw)||OPEN_GATE.has(raw)||FENCE.has(raw)||qcCompostBlock(raw))return 'wood';
 return 'stone';
}
function qcBlockFoley(ctx,buf,material,placing,level,rand=Math.random,bus=ctx.destination){
 const p=QC_BLOCK_TONES[material]||QC_BLOCK_TONES.stone,t=ctx.currentTime;
 const pitch=.93+.14*rand(),density=placing?.69:1,vol=level*(placing?.68:1);
 const grain=(delay,strength,length,hz)=>{
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),at=t+delay;
  src.buffer=buf;f.type=p.filter;f.frequency.value=hz;f.Q.value=p.q;
  g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(Math.max(.00015,p.noise*vol*strength),at+.003);
  g.gain.exponentialRampToValueAtTime(.0001,at+length);
  src.connect(f).connect(g).connect(bus);
  src.onended=()=>{src.disconnect();f.disconnect();g.disconnect()};
  src.start(at,Math.max(0,buf.duration-length-.005)*rand());src.stop(at+length+.002);
 };
 grain(0,1,p.grain*density,p.hz*pitch*(placing?.76:1));
 if(!placing){
  const brittle=['glass','ice','gravel','stone','crystal'].includes(material);
  grain(brittle?.025:.043,brittle?.59:.32,p.grain*.62,p.hz*pitch*1.22);
  if(brittle)grain(.057,.32,p.grain*.52,p.hz*pitch*.92);
 }
 for(const [i,hz] of p.pitch.entries()){
  const o=ctx.createOscillator(),g=ctx.createGain(),at=t+i*(placing?.005:.014),dur=p.ring*density*(1+i*.13);
  o.type=p.type;o.frequency.setValueAtTime(hz*pitch*(placing?.81:1),at);
  o.frequency.exponentialRampToValueAtTime(hz*pitch*(material==='crystal'?(placing?.80:.98):placing?.62:.85),at+dur);
  g.gain.setValueAtTime(Math.max(.00015,p.tone*vol/(1+i*.8)),at);g.gain.exponentialRampToValueAtTime(.0001,at+dur);
  o.connect(g).connect(bus);o.onended=()=>{o.disconnect();g.disconnect()};o.start(at);o.stop(at+dur+.002);
 }
}
function qcBlockSound(id,placing,pos){
 if(!qcWorldAudioLive())return;
 const point=Array.isArray(pos)?{x:pos[0]+.5,y:pos[1]+.5,z:pos[2]+.5}:null;
 qcCaption(placing?'plc':'brk',point);
 if(!cfg.snd||!cfg.vol)return;
 safe(()=>{
  qcStartSound();if(!audio||audio.state!=='running')return;
  const material=qcBlockMaterial(id);
  if(qcPackFx([(placing?'place-':'break-')+material,placing?'plc':'brk'],cfg.vol))return;
  qcBlockFoley(audio,qcNoiseBuffer(),material,placing,cfg.vol,Math.random,qcAudio.worldFxGain);
 });
}
function breakSound(id,pos){qcBlockSound(id,false,pos)}
function placeSound(id,pos){qcBlockSound(id,true,pos)}

// Filter frequency, contact duration, low resonance and noise gain.
const qcFootSounds={
 grass:[3100,.14,108,.16],wood:[810,.105,184,.17],sand:[1950,.17,85,.13],
 gravel:[3900,.115,128,.23],snow:[1350,.21,94,.19],ice:[5100,.115,610,.11],
 metal:[3200,.18,435,.14],water:[1050,.22,260,.2],soft:[530,.12,81,.12],stone:[2080,.085,145,.19]
};
function qcFootMaterial(id){
 id=SLAB_VARIANTS.get(id)?.block??id;
 if(isWater(id))return 'water';
 if(isSnowLayer(id)||id===55)return 'snow';
 if(id===56||id===214||id===7||QC_GLASS.has(id))return 'ice';
 if([1,106,209,211,212,229,235].includes(id)||isLeaf(id))return 'grass';
 if([4,8,19,20,21,22,29,49,53,54,58,59,60,243,251,252,253].includes(id))return 'wood';
 if(id===5||id===230)return 'sand';
 if(id===64)return 'gravel';
 if(id>=470&&id<=477||id===479||id===454||id===QC_IRON_BLOCK||id===QC_PEARL_BLOCK)return 'metal';
 if(id===2||id===39||id===7985||QC_CARPETS.has(id)||QC_BED_WOOL.includes(id))return 'soft';
 return 'stone';
}
// A short filtered splash followed by rising bubbles. Volume falls off with distance.
function qcFluidSound(id,source,entry=true,impact=0){
 if(!qcWorldAudioLive())return;
 const lava=isLava(id),pearl=id===210;
 const dist=Math.hypot(P.x-source.x,P.y-source.y,P.z-source.z);
 if(dist>=12)return;
 const strength=(entry?cfg.vol:cfg.amb*.38)*(1-dist/12)**2*(1+Math.min(1,impact/14));
 if(entry||dist<5)qcCaption(lava?'fluid-lava':pearl?'fluid-pearl':entry?'step-water':'fluid-water',source);
 if(!cfg.snd||!strength)return;
 if(qcPackFx(lava?'fluid-lava':pearl?'fluid-pearl':'fluid-water',strength))return;
 startAmbient();
 safe(()=>{
  if(audio.state!=='running')return;
  const t=audio.currentTime,duration=lava?.44:.23;
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  src.buffer=qcNoiseBuffer();filter.type='bandpass';
  filter.frequency.setValueAtTime(lava?470:pearl?2700:1750,t);
  filter.frequency.exponentialRampToValueAtTime(lava?115:420,t+duration);
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(.29*strength,t+.014);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.connect(filter).connect(gain).connect(qcAudio.worldFxGain);src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect()};src.start(t);src.stop(t+duration);
  for(let j=0;j<(entry?5:2);j++){
   const at=t+.045+j*(lava?.12:.058)+Math.random()*.045;
   const f=(lava?85:pearl?460:210)*(.72+Math.random()*.8);
   const o=audio.createOscillator(),g=audio.createGain(),end=at+(lava?.17:.09);
   o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*1.9,end);
   g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(.052*strength,at+.009);
   g.gain.exponentialRampToValueAtTime(.0001,end);
   o.connect(g).connect(qcAudio.worldFxGain);o.onended=()=>{o.disconnect();g.disconnect()};o.start(at);o.stop(end);
  }
  if(pearl)qcChime(988,.38,.036*strength,.11);
 });
}

const qcFluidContacts=new WeakMap();
let qcFluidTimer=0;
function qcFluidContact(entity,impact=0,offset=.04){
 const x=Math.floor(entity.x),y=Math.floor(entity.y+offset),z=Math.floor(entity.z);
 const id=qcAquaticFluid(get(x,y,z)),depth=entity.y+offset-y;
 const kind=qcFlowableWater(id)&&depth<waterHeight(x,y,z)/16?id:
  isLava(id)&&depth<lavaHeight(x,y,z)/16?LAVA_SOURCE:0;
 const state=qcFluidContacts.get(entity);
 if(!state){qcFluidContacts.set(entity,{kind,at:-Infinity});return}
 if(kind&&kind!==state.kind&&!(qcFlowableWater(kind)&&qcFlowableWater(state.kind))){
  const now=performance.now();
  if(now-state.at>450){state.at=now;qcFluidSound(kind,entity,true,impact)}
 }
 state.kind=kind;
}
// A voice is a short bundle of original pitch sweeps: shape, start/end Hz,
// seconds and optional delay. Noise supplies breath, bubbles and rattling.
const QC_MOB_VOICES={
 villager:[['triangle',215,158,.22],['triangle',424,325,.16,.019,.34],['triangle',163,184,.12,.162,.71]],
 turtle:[['n',490,260,.18,0,.44],['sine',138,104,.22,.04,.65]],
 rabbit:[['n',1780,1110,.077,0,.51],['sine',710,518,.094,.051,.53]],
 sulfur_cube:[['sine',266,358,.11],['triangle',210,115,.19,.08,.51]],
 silverfish:[['n',2340,1520,.049],['n',2850,1160,.074,.063],['triangle',685,330,.052,.09,.32]],
 endermite:[['triangle',388,685,.072],['sine',1180,720,.091,.059,.52],['n',1940,1130,.061,.108,.47]],
 pig:[['triangle',157,217,.17],['square',173,119,.11,.075,.32]],
 cow:[['triangle',134,81,.60],['sine',270,166,.49,.052,.30]],
 horse:[['n',1020,410,.17,0,.39],['triangle',297,429,.18,.044,.61],['sine',621,848,.20,.061,.23],['triangle',428,299,.19,.21,.55],['triangle',316,174,.25,.37,.44],['n',870,303,.19,.40,.27]],
 sheep:[['triangle',330,250,.23],['triangle',311,208,.20,.16]],
 chicken:[['triangle',614,293,.072],['sine',735,427,.083,.10],['triangle',560,287,.078,.196]],
 panda:[['n',550,290,.23],['triangle',128,93,.32,.05]],
 fish:[['sine',426,203,.09],['sine',685,295,.10,.10,.56]],
 zombie:[['triangle',103,69,.42],['n',395,220,.34,.065,.66]],
 skeleton:[['n',1340,850,.067],['n',1680,1060,.049,.081],['triangle',287,120,.066,.16,.67]],
 creeper:[['n',2660,1070,.38]],
 squid:[['sine',265,119,.13],['sine',390,194,.15,.14],['n',486,299,.19,.065,.34]],
 glow_squid:[['sine',440,655,.17],['sine',655,830,.21,.16,.58],['n',800,370,.18,.025,.48]],
 axolotl:[['sine',780,510,.11],['triangle',644,896,.16,.11,.37],['sine',528,299,.09,.26,.82]],
 goat:[['triangle',375,290,.23],['square',373,226,.25,.09,.30],['triangle',292,170,.19,.29]],
 bat:[['sine',2260,1490,.048],['sine',2060,1270,.057,.086]],
 bee:[['sawtooth',222,194,.25,0,.36],['triangle',336,307,.31,.045,.45]],
 magma_cube:[['n',374,142,.23],['triangle',98,62,.19,.045,.66]],
 slime:[['sine',288,99,.11],['triangle',388,150,.10,.096,.71]],
 ghast:[['sine',435,680,.42],['triangle',665,227,.49,.22,.64]],
 hoglin:[['sawtooth',127,106,.24,0,.49],['n',356,121,.31,.08,.55]],
 zoglin:[['triangle',73,126,.30],['sawtooth',151,58,.23,.23,.60]],
 fox:[['triangle',895,327,.16],['sine',561,297,.11,.17,.61]],
 enderman:[['triangle',159,270,.33],['sine',339,126,.38,.14,.55]],
 blaze:[['n',1120,396,.46],['sine',302,160,.25,.08,.52]],
 piglin:[['square',142,227,.12,0,.38],['triangle',255,133,.19,.13],['n',402,202,.15,.21,.42]],
 zombified_piglin:[['triangle',183,123,.30],['n',500,263,.21,.145,.47],['sawtooth',124,77,.20,.23,.34]],
 warden:[['sine',48,34,.64],['n',138,64,.60,.03,.59]],
 wither:[['triangle',211,91,.44],['sine',202,53,.48,.135,.69],['n',530,148,.49,.08,.46]],
 dragon:[['sawtooth',88,48,.71,0,.46],['n',331,114,.58,.12,.82],['sine',128,53,.68,.10,.77]]
};
const QC_EXTRA_FOLEY_CAPTIONS={
 horse:['Horse whinnies','Лошадь ржёт','Кінь ірже','Relincha el caballo'],
 'horse-hurt':['Horse cries out','Лошадь вскрикивает','Кінь скрикує','El caballo se queja'],
 'horse-hooves':['Horse hooves','Стук копыт','Стукіт копит','Cascos de caballo'],
 'mob-hurt':['Creature takes damage','Существо получает урон','Істота зазнає шкоди','Una criatura recibe daño'],
 'tnt-blast':['TNT detonates','Взрывается динамит','Вибухає динаміт','Explota la dinamita'],
 villager:['Villager murmurs','Житель бормочет','Житель бурмоче','Murmura el aldeano'],
 'villager-greet':['Villager responds','Житель откликается','Житель відгукується','Responde el aldeano'],
 'villager-hurt':['Villager cries out','Житель вскрикивает','Житель скрикує','El aldeano se queja'],
 'villager-death':['Villager dies','Житель погибает','Житель гине','Muere el aldeano'],
 silverfish:['Silverfish skitters','Шорох чешуйницы','Шурхіт лусківниці','Corretea el pececillo de plata'],
 endermite:['Endermite chirps','Писк эндермита','Писк ендерміта','Chirría el endermite'],
 'fire-crackle':['Fire crackles','Потрескивает огонь','Потріскує вогонь','Crepita el fuego'],
 'fire-soul':['Soul fire crackles','Потрескивает огонь душ','Потріскує вогонь душ','Crepita el fuego de almas'],
 fish:['Fish splashes','Рыба плещется','Риба хлюпає','Chapotea un pez'],
 squid:['Squid bubbles','Бульканье спрута','Булькання спрута','Burbujea el calamar'],
 glow_squid:['Glow squid trills','Переливы светящегося спрута','Передзвін сяйного спрута','Gorjea el calamar brillante'],
 axolotl:['Axolotl chirps','Аксолотль пищит','Аксолотль пищить','Gorjea el ajolote'],
 goat:['Goat bleats','Горный козёл блеет','Гірський козел мекає','Bala la cabra montés'],
 bat:['Bat squeaks','Летучая мышь пищит','Кажан пищить','Chilla el murciélago'],
 bee:['Bee buzzes','Пчела жужжит','Бджола дзижчить','Zumba la abeja'],
 magma_cube:['Magma cube pops','Магмовый куб потрескивает','Магмовий куб потріскує','Chisporrotea el cubo de magma'],
 slime:['Slime squishes','Слизень хлюпает','Слизень хлюпає','Chapotea el slime'],
 ghast:['Ghast wails','Гаст воет','Ґаст виє','Gime el ghast'],
 hoglin:['Hoglin grunts','Хоглин хрюкает','Хоґлін рохкає','Gruñe el hoglin'],
 zoglin:['Zoglin snarls','Зоглин рычит','Зоґлін гарчить','Gruñe el zoglin'],
 fox:['Fox yips','Лиса тявкает','Лисиця гавкає','Ladra el zorro'],
 enderman:['Enderman murmurs','Эндермен ворчит','Ендермен бурчить','Murmura el enderman'],
 blaze:['Blaze breathes','Шипение ифрита','Шипіння іфрита','Resopla el blaze'],
 piglin:['Piglin snorts','Пиглин фыркает','Піґлін пирхає','Resopla el piglin'],
 zombified_piglin:['Zombified piglin groans','Зомбифицированный пиглин стонет','Зомбіфікований піґлін стогне','Gime el piglin zombificado'],
 wither:['Wither rasps','Визер хрипит','Візер хрипить','Jadea el Wither'],
 dragon:['Dragon roars','Дракон рычит','Дракон гарчить','Ruge el dragón']
};
// Fictional arcade blast: short crunch, rounded bass sweep, and falling rattle.
const QC_TNT_BLAST_VOICE=[
 ['n',2700,540,.14,0,.88],['triangle',129,43,.47,0,.94],
 ['sine',81,34,.58,.018,.63],['n',610,165,.39,.058,.45],
 ['n',1030,310,.13,.21,.23]
];
const QC_CRYSTAL_BLAST_VOICE=[['n',3300,466,.29,0,.85],['triangle',157,53,.44,0,1],['sine',718,363,.27,.07,.49],['sine',1090,588,.26,.1,.40]];
function qcCrystalBlastSound(x,y,z){
 if(![x,y,z].every(Number.isFinite)||!qcWorldAudioLive()||(!cfg.snd&&!cfg.captions))return;
 const dist=Math.hypot(P.x-x,P.y+.8-y,P.z-z);if(dist>=39)return;
 qcCaption('crystal-blast',{x,y,z});const vol=cfg.vol*(1-dist/39)**1.5;
 if(!qcPackFx('crystal-blast',vol))qcFoleyVoice(QC_CRYSTAL_BLAST_VOICE,.38*vol);
}
function qcTntBlastSound(x,y,z){
 if(![x,y,z].every(Number.isFinite)||!qcWorldAudioLive()||(!cfg.snd&&!cfg.captions))return;
 const range=38,dist=Math.hypot(P.x-x,P.y+.8-y,P.z-z);if(dist>=range)return;
 qcCaption('tnt-blast',{x,y,z});
 const vol=cfg.vol*(1-dist/range)**1.5;
 if(!qcPackFx('tnt-blast',vol))qcFoleyVoice(QC_TNT_BLAST_VOICE,.34*vol);
}
function qcFoleyVoice(voice,level,ui=false){
 if(ui?document.hidden:!qcWorldAudioLive())return;
 if(!cfg.snd||level<=0)return;
 if(!audio)qcStartSound();
 if(!audio||audio.state!=='running')return;
 const wobble=.95+Math.random()*.10;
 for(const [shape,a,b,span,delay=0,weight=1] of voice)safe(()=>{
  const noisy=shape==='n',o=noisy?audio.createBufferSource():audio.createOscillator(),g=audio.createGain();
  const t=audio.currentTime+delay,end=t+span;
  let route=o;
  if(noisy){
   o.buffer=qcNoiseBuffer();o.loop=true;
   const h=audio.createBiquadFilter();h.type='bandpass';h.Q.value=.88;
   h.frequency.setValueAtTime(a,t);h.frequency.exponentialRampToValueAtTime(b,end);o.connect(h);route=h;
  }else{
   o.type=shape;o.frequency.setValueAtTime(a*wobble,t);o.frequency.exponentialRampToValueAtTime(b*wobble,end);
  }
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(.00011,level*weight),t+Math.min(.035,span*.27));g.gain.exponentialRampToValueAtTime(.0001,end);
  route.connect(g).connect(ui?audio.destination:qcAudio.worldFxGain);
  o.onended=()=>{o.disconnect();if(route!==o)route.disconnect();g.disconnect()};
  if(noisy)o.start(t,Math.random()*.25);else o.start(t);
  o.stop(end+.012);
 });
}
let qcFoleyFireNext=0,qcFoleyFireCaption=0,qcFoleyMobNext=0,qcFoleyVillagerNext=0,qcFoleyVoiceGlobal=0;
const qcFoleyMobLast=new WeakMap();
const qcFoleyMobKey=m=>(m?.qcType||m?.kind||'').split(':').at(-1);
function qcCanPlayMobVoice(m){return Object.hasOwn(QC_MOB_VOICES,qcFoleyMobKey(m))}
function qcFoleyAwake(m){return qcFoleyMobKey(m)!=='villager'||!m.qcVillageSleeping}
const qcFoleyRange=k=>['dragon','ghast','warden','wither'].includes(k)?19:k==='bat'?8:k==='villager'?11:13;
function qcMobVoice(m){
 if(!qcCanPlayMobVoice(m))return false;
 if(!qcFoleyAwake(m))return true;
 const key=qcFoleyMobKey(m),dist=Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z),range=qcFoleyRange(key),now=performance.now();
 const resident=key==='villager';
 if(!qcWorldAudioLive()||dist>=range||!resident&&now<qcFoleyVoiceGlobal||now<(qcFoleyMobLast.get(m)||0))return true;
 if(!resident)qcFoleyVoiceGlobal=now+430;
 qcFoleyMobLast.set(m,now+(resident?7200+Math.random()*4400:3400+Math.random()*4100));
 qcCaption(key,m);
 const volume=cfg.vol*(1-dist/range)**(resident?.82:1.35);
 if(!qcPackFx(resident?'mob-villager':['mob-'+key,'mob'],volume))qcFoleyVoice(QC_MOB_VOICES[key],(resident?.093:.07)*volume);
 return true;
}
// Short original artificial syllables and a two-tone trade confirmation.
const QC_VILLAGER_CUES={
 greet:[['triangle',250,186,.145],['triangle',470,392,.115,.032,.32],['triangle',196,230,.145,.13,.72]],
 hurt:[['triangle',266,175,.15],['sine',491,308,.09,.015,.43]],
 death:[['triangle',186,96,.29],['sine',292,137,.24,.06,.34],['triangle',140,101,.13,.14,.26]],
 trade:[['sine',523,527,.115],['triangle',786,784,.16,.092,.65]]
};
const qcVillagerHurtAt=new WeakMap(),qcVillagerGreetAt=new WeakMap();
function qcVillagerVocal(m,event,tradePanel=false){
 const ui=tradePanel&&event==='greet'&&!!qcVillageTradePanel;
 if(m?.qcType!=='villager'||(ui?document.hidden:!qcWorldAudioLive()))return;
 const range=11,dist=Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z),now=performance.now();
 if(dist>=range||event==='hurt'&&(!(m.hp>0)||now<(qcVillagerHurtAt.get(m)||0)))return;
 if(event==='greet'){
  if(m.qcVillageSleeping||now<(qcVillagerGreetAt.get(m)||0))return;
  qcVillagerGreetAt.set(m,now+900);qcFoleyVillagerNext=Math.max(qcFoleyVillagerNext,2.2);
 }
 if(event==='hurt')qcVillagerHurtAt.set(m,now+380);
 qcFoleyMobLast.set(m,now+5200);
 const key='villager-'+event,vol=cfg.vol*(1-dist/range)**1.3;
 qcCaption(key,m);
 if(!qcPackFx(key,vol,ui))qcFoleyVoice(QC_VILLAGER_CUES[event],(event==='greet'?.126:.090)*vol,ui);
}
function qcVillagerTradeSound(){
 if(document.hidden||!cfg.snd||!cfg.vol)return;
 if(!qcPackFx('villager-trade',cfg.vol,true))qcFoleyVoice(QC_VILLAGER_CUES.trade,.063*cfg.vol,true);
}
// Some creatures have material/bespoke reactions; other species use
// a short, higher-energy articulation of their own original voice.
const QC_MOB_HURT_EXTRAS={
 horse:[['triangle',434,582,.09],['sine',762,454,.12,.04,.30],['triangle',580,224,.23,.082,.65],['n',1650,530,.15,.08,.41]],
 iron_golem:[['triangle',641,188,.12],['sine',1429,829,.20,.02,.47],['n',2104,562,.10,.012,.32]],
 snow_golem:[['n',1940,890,.10],['sine',470,320,.13,.01,.60]],
 'zombie-villager':[['triangle',195,111,.22],['n',850,310,.13,.035,.57]],
 turtle:[['n',540,303,.15],['triangle',191,112,.12,.03,.70]],
 sulfur_cube:[['triangle',390,193,.11],['n',1100,280,.16,.034,.60]],
 singer:[['triangle',830,391,.18],['sine',1046,587,.14,.03,.46]],
 rabbit:[['sine',1140,660,.10],['triangle',920,414,.10,.036,.58]],
 blab:[['triangle',781,362,.14],['sine',600,488,.12,.047,.84]]
};
const qcMobHurtAt=new WeakMap();
function qcMobHurtSound(m){
 const kind=qcFoleyMobKey(m);
 if(kind==='villager'){qcVillagerVocal(m,'hurt');return;}
 if(!qcWorldAudioLive()||(!cfg.snd&&!cfg.captions))return;
 const range=['dragon','wither','warden','ghast'].includes(kind)?21:13,dist=Math.hypot(P.x-m.x,P.y+.45-m.y,P.z-m.z);
 const now=performance.now();
 if(dist>=range||now<(qcMobHurtAt.get(m)||0))return;
 qcMobHurtAt.set(m,now+270+Math.random()*160);
 qcFoleyMobLast.set(m,Math.max(qcFoleyMobLast.get(m)||0,now+1900));
 const key='mob-'+kind+'-hurt',v=cfg.vol*(1-dist/range)**.9;
 qcCaption(kind==='horse'?'horse-hurt':'mob-hurt',m);
 if(qcPackFx([key,'mob-hurt'],v))return;
 const custom=QC_MOB_HURT_EXTRAS[kind],idle=QC_MOB_VOICES[kind];
 const wave=custom||(idle?idle.slice(0,3).map(([shape,a,b,span,delay=0,w=1])=>[shape,a*1.34,b*.94,Math.max(.052,span*.63),delay*.64,w]):[['triangle',238,106,.12],['n',667,224,.10,.018,.48]]);
 qcFoleyVoice(wave,.13*v);
}
const QC_ATTACK_FOLEY={
 bow:[['n',2250,680,.105],['triangle',272,138,.095,0,.62],['n',3610,2120,.095,.026,.43]],
 trident:[['n',780,2240,.18],['triangle',210,106,.13,.015,.49],['n',3300,1430,.14,.045,.50]],
 ice:[['n',3060,1690,.105],['sine',1190,803,.14,0,.57]],
 projectile:[['n',1350,255,.23],['triangle',186,74,.18,0,.51]],
 sonic:[['sine',57,42,.39],['triangle',163,76,.22,.045,.37]],
 melee:[['n',920,330,.125],['triangle',157,87,.113,.028,.49]]
};
function qcMobAttackSound(m,action='melee'){
 if(!m||(!m.kind&&!m.qcType)||!playing||!worldLoaded||(!cfg.snd&&!cfg.captions))return;
 const key=qcFoleyMobKey(m),dist=Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z),range=action==='projectile'?36:action==='sonic'?18:Math.max(16,qcFoleyRange(key));
 if(dist>=range)return;
 const volume=cfg.vol*(1-dist/range)**.9;
 qcCaption(action==='bow'?'bow':action==='trident'||action==='ice'?'throw':qcCanPlayMobVoice(m)?key:'hit',m);
 if(qcPackFx(['mob-'+key+'-attack-'+action,'mob-'+key+'-attack','mob-attack'],volume))return;
 const voice=QC_MOB_VOICES[key];
 if(voice)qcFoleyVoice(voice.map(([type,a,b,span,delay=0,w=1])=>[type,a*1.12,b*.87,span*.58,delay*.55,w]),.105*volume);
 qcFoleyVoice(QC_ATTACK_FOLEY[action]||QC_ATTACK_FOLEY.melee,.095*volume);
}
let qcHorseHoofClock=0,qcHorseHoofRows=new WeakMap();
function qcHorseHooves(dt){
 if((qcHorseHoofClock-=dt)>0)return;
 qcHorseHoofClock=.065;
 const now=performance.now(),near=[];
 for(const m of mobs){
  if(m.kind!=='horse'||m.dead||m.hp<=0)continue;
  const dist=Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z);
  if(dist>=13)continue;
  const under=get(Math.floor(m.x),Math.floor(m.y-.09),Math.floor(m.z));
  const grounded=qcSolid(under)&&!isWater(get(Math.floor(m.x),Math.floor(m.y+.04),Math.floor(m.z)));
  const previous=qcHorseHoofRows.get(m);
  const step=previous?Math.hypot(m.x-previous.x,m.z-previous.z):0;
  const elapsed=previous?(now-previous.at)/1000:0;
  const recent=elapsed>0&&elapsed<.30&&step<1.9;
  const land=grounded&&recent&&!previous.grounded&&m.y<previous.y-.06;
  const speed=recent?step/elapsed:0,threshold=speed>3.6?1.35:.73;
  const moved=grounded&&recent&&previous.grounded&&step>.013;
  const stride=moved?previous.stride+step:0;
  const due=land||stride>=threshold;
  qcHorseHoofRows.set(m,{x:m.x,y:m.y,z:m.z,at:now,grounded,stride:due?0:stride,caption:previous?.caption||0});
  if(due)near.push({m,dist,land,material:qcFootMaterial(under)});
 }
 near.sort((a,b)=>a.dist-b.dist);
 for(const {m,dist,land,material} of near.slice(0,2)){
  const v=(1-dist/13)**1.25*cfg.vol,row=qcHorseHoofRows.get(m);
  if(cfg.captions&&now>=row.caption){qcCaption('horse-hooves',m);row.caption=now+1700}
  if(qcPackFx(['mob-horse-hoof-'+material,'mob-horse-hoof'],v))continue;
  const [freq]=qcFootSounds[material]||qcFootSounds.stone;
  qcFoleyVoice([['sine',land?145:194,76,.075,0,.75],['n',freq*.74,freq*.39,.080,.004,.76],
   ['triangle',219,92,.05,land?.065:.09,.46],['n',freq*.89,freq*.45,.06,land?.075:.10,.45]],(land?.17:.105)*v);
 }
}
function qcMobFoley(dt,inMenu){
 if(inMenu||!qcWorldAudioLive()||(!cfg.snd&&!cfg.captions)){if(qcHorseHoofClock){qcHorseHoofClock=0;qcHorseHoofRows=new WeakMap()}qcFoleyMobNext=qcFoleyVillagerNext=0;return}
 qcHorseHooves(dt);
 const creatureDue=(qcFoleyMobNext-=dt)<=0,residentDue=(qcFoleyVillagerNext-=dt)<=0;
 if(!creatureDue&&!residentDue)return;
 if(creatureDue)qcFoleyMobNext=1.3+Math.random()*2.5;
 if(residentDue)qcFoleyVillagerNext=.70;
 const now=performance.now();
 let selected=null,score=Infinity,resident=null,near=Infinity;
 for(const m of mobs){
  if(m.dead||m.hp<=0||m.qcFuse>0||now<(qcFoleyMobLast.get(m)||0))continue;
  const k=qcFoleyMobKey(m);
  if(k==='villager'){
   if(!residentDue||!qcFoleyAwake(m))continue;
   const d=Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z);
   if(d<qcFoleyRange(k)&&d<near){resident=m;near=d}
   continue;
  }
  if(!creatureDue||!qcCanPlayMobVoice(m))continue;
  const d=Math.hypot(P.x-m.x,P.y-m.y,P.z-m.z),range=qcFoleyRange(k),rank=d/range+Math.random()*.65;
  if(d<range&&rank<score){selected=m;score=rank}
 }
 if(resident){qcFoleyVillagerNext=4.1+Math.random()*2.4;qcMobVoice(resident)}
 if(selected)qcMobVoice(selected);
}
// Bounded nearby-cell cache. Rebuilds never run during a block mutation.
let qcFoleySpatial=null;
if(location.protocol==='http:'||location.protocol==='https:')import(new URL('src/audio/spatial.mjs',document.baseURI).href)
 .then(({FoleySpatialCache})=>{qcFoleySpatial=new FoleySpatialCache(qcFoleyClassify)})
 .catch(()=>{});
function qcFoleyClassify(x,y,z){
 const block=get(x,y,z);
 if(qcIsFire(block)||qcCampfireLit(block))return block;
 const fluid=qcAquaticFluid(block);
 if(!qcFlowableWater(fluid)&&!isLava(fluid))return 0;
 if(get(x,y+1,z)&&!wl.get(idx(x,y,z))&&fluid!==LAVA_FLOW)return 0;
 return isLava(fluid)?LAVA_SOURCE:fluid;
}
function qcFoleyInvalidate(x,y,z){if(qcFoleySpatial)qcFoleySpatial.invalidate(x,y,z)}
function qcStepFoleyIndex(inMenu){
 if(!qcFoleySpatial||inMenu||(!cfg.captions&&(!cfg.snd||!cfg.amb)))return;
 qcFoleySpatial.prepare(data,P.x,P.y+.7,P.z);
 qcFoleySpatial.drain();
}
let qcFoleyFallbackOffsets;
function qcVisitFoleySources(visit,fire){
 if(qcFoleySpatial){qcFoleySpatial.visit(visit);return}
 const px=Math.floor(P.x),py=Math.floor(P.y+(fire?.8:.6)),pz=Math.floor(P.z);
 // Restrict old browser/file fallbacks to one reusable spherical offset list.
 if(!qcFoleyFallbackOffsets){
  const rows=[];
  for(let dy=-4;dy<=4;dy++)for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++)
   if(dx*dx+dy*dy+dz*dz<=56)rows.push(dx,dy,dz);
  qcFoleyFallbackOffsets=new Int8Array(rows);
 }
 for(let i=0;i<qcFoleyFallbackOffsets.length;i+=3){
  const x=px+qcFoleyFallbackOffsets[i],y=py+qcFoleyFallbackOffsets[i+1],z=pz+qcFoleyFallbackOffsets[i+2];
  const type=qcFoleyClassify(x,y,z);if(type)visit(x,y,z,type)
 }
}
function qcFireFoley(dt,inMenu){
 if(inMenu||(!cfg.captions&&(!cfg.snd||!cfg.amb||!cfg.vol))){qcFoleyFireNext=0;return}
 if((qcFoleyFireNext-=dt)>0)return;
 qcFoleyFireNext=.55+Math.random()*.45;
 let nearest=null,best=6.8**2;
 qcVisitFoleySources((x,y,z,block)=>{
  if(!qcIsFire(block)&&!qcCampfireLit(block))return;
  const ds=(P.x-x-.5)**2+(P.y+.8-y-.4)**2+(P.z-z-.5)**2;
  if(ds>=best||get(x,y,z)!==block)return;
  best=ds;nearest={x:x+.5,y:y+.4,z:z+.5,soul:block===QC_SOUL_FIRE||qcCampfireSoul(block)};
 },true);
 if(!nearest)return;
 const now=performance.now(),soul=nearest.soul;
 if(cfg.captions&&now>=qcFoleyFireCaption){qcFoleyFireCaption=now+2800;qcCaption(soul?'fire-soul':'fire-crackle',nearest)}
 const p=soul?610:1340,v=.074*cfg.vol*cfg.amb*(1-Math.sqrt(best)/6.8);
 if(qcPackFx(soul?'fire-soul':'fire-crackle',v/.074))return;
 qcFoleyVoice([['n',p*.62,p*.37,.22,0,.53],['n',p*2.4,p*.7,.045,.09],['n',p*1.85,p*.52,.066,.23,.84]],v);
}

function qcFluidAmbience(dt){
 qcFluidTimer-=dt;if(qcFluidTimer>0)return;
 qcFluidTimer=1.5+Math.random()*2.1;
 if(document.hidden||!cfg.snd||!cfg.amb)return;
 const nearby=new Map(),px=Math.floor(P.x),py=Math.floor(P.y+.6),pz=Math.floor(P.z);
 qcVisitFoleySources((x,y,z,id)=>{
  if(!qcFlowableWater(id)&&id!==LAVA_SOURCE)return;
  const d=(x-px)**2+(y-py)**2+(z-pz)**2;
  if(d>46||Math.abs(y-py)>4||qcFoleyClassify(x,y,z)!==id)return;
  if(!nearby.has(id)||d<nearby.get(id).d)nearby.set(id,{x:x+.5,y:y+.6,z:z+.5,d});
 },false);
 for(const [id,p] of nearby)qcFluidSound(id,p,false);
}
function qcSoundStep(impact=0,splash=false){
 if(!qcWorldAudioLive())return;
 const x=Math.floor(P.x),z=Math.floor(P.z);
 const kind=splash||isWater(get(x,Math.floor(P.y+.12),z))?'water':qcFootMaterial(get(x,Math.floor(P.y-.04),z));
 const event=impact&&kind!=='water'?'land':'step-'+kind;
 qcCaption(event);
 if(!cfg.snd||!cfg.vol||qcPackFx([event,'step-'+kind,'step'],cfg.vol))return;
 startAmbient();
 safe(()=>{
  const [freq,duration,tone,volume]=qcFootSounds[kind],t=audio.currentTime;
  const pitch=.91+Math.random()*.18,power=impact?1+Math.min(1.6,impact/10):1;
  qcNoiseBuffer();
  function pulse(source,start,length,gain,filter){
   const env=audio.createGain();
   env.gain.setValueAtTime(.0001,start);
   env.gain.linearRampToValueAtTime(gain*power*cfg.vol,start+.004);
   env.gain.exponentialRampToValueAtTime(.0001,start+length);
   (filter?source.connect(filter):source).connect(env).connect(qcAudio.worldFxGain);
   source.start(start);source.stop(start+length+.01);
  }
  const grains=kind==='gravel'?5:kind==='grass'||kind==='water'||kind==='snow'?3:1;
  for(let j=0;j<grains;j++){
   const src=audio.createBufferSource(),filter=audio.createBiquadFilter();
   src.buffer=noise;src.playbackRate.value=.85+Math.random()*.3;
   filter.type='bandpass';filter.frequency.value=freq*pitch*(.8+Math.random()*.4);
   pulse(src,t+j*duration*.55/grains,duration*(j?.48:1),volume*(j?.55:1),filter);
  }
  function thump(hz,end,length,gain){
   const o=audio.createOscillator();
   o.frequency.setValueAtTime(hz*pitch,t);o.frequency.exponentialRampToValueAtTime(end*pitch,t+length);
   pulse(o,t,length,gain);
  }
  const ring=kind==='ice'||kind==='metal';
  thump(tone,kind==='water'?460:ring?tone*.95:tone*.45,duration,ring?.026:.052);
  if(impact)thump(125,42,.22,.075);
 });
}

// Separate, filtered water ambience and local bubble column sound.
let qcWaterAudio=null,qcWaterPulse=0;
function qcWaterEnvironmentAudio(dt,live,t){
 let submerged=false,pearl=false,dir=0,speed=0;
 if(live){
  const x=Math.floor(P.x),z=Math.floor(P.z),eye=P.y+eyeOffset,y=Math.floor(eye),id=qcAquaticFluid(get(x,y,z));
  submerged=qcFlowableWater(id)&&eye-y<waterHeight(x,y,z)/16;
  pearl=submerged&&id===210;
  if(!P.fly&&!qcRidingBoat&&gameMode!=='spectator')dir=qcBubbleDirection(x,Math.floor(P.y+.24),z);
  speed=Math.min(1,Math.hypot(P.vx,P.vy*.45,P.vz)/4.5);
 }
 if(!qcWaterAudio&&(submerged&&cfg.amb>0||dir&&cfg.vol>0)){
  const node=(kind,hz,q)=>{
   const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
   src.buffer=qcNoiseBuffer();src.loop=true;filter.type=kind;filter.frequency.value=hz;filter.Q.value=q;gain.gain.value=0;
   src.connect(filter).connect(gain).connect(qcAudio.worldOutput);src.start();return {filter,gain};
  };
  qcWaterAudio={bed:node('lowpass',340,.55),current:node('bandpass',550,1.65)};
 }
 if(!qcWaterAudio)return submerged;
 const {bed,current}=qcWaterAudio;
 bed.gain.gain.setTargetAtTime(submerged?cfg.amb*((pearl?.082:.105)+.09*speed):0,t,.16);
 bed.filter.frequency.setTargetAtTime((pearl?405:245)+speed*185,t,.19);
 current.gain.gain.setTargetAtTime(dir?cfg.vol*(dir<0?.22:.17):0,t,.08);
 current.filter.frequency.setTargetAtTime(dir<0?270:690,t,.11);
 qcWaterPulse-=dt;
 if(dir&&cfg.vol&&qcWaterPulse<=0){
  qcWaterPulse=.16+Math.random()*.17;
  const f=dir<0?95:370;
  qcChime(f*(.85+Math.random()*.55),.14,.039*cfg.vol);
 }else if(pearl&&cfg.amb&&qcWaterPulse<=0){
  qcWaterPulse=.89+Math.random()*1.18-speed*.27;
  const f=[392,440,523.25,587.33][Math.floor(Math.random()*4)];
  qcChime(f,.18,.018*cfg.amb);
  qcChime(f*1.5,.24,.013*cfg.amb,.10);
  if(Math.random()<.55)qcChime(f*2,.27,.009*cfg.amb,.22);
 }else if(submerged&&speed>.27&&cfg.amb&&qcWaterPulse<=0){
  qcWaterPulse=.37+Math.random()*.4;qcChime(167+Math.random()*62,.16,.017*cfg.amb*speed);
 }
 return submerged;
}

