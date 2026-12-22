'use strict';
/* Procedural 16x16 texture atlas */
// Stable IDs for natural stone, polished blocks and their building variants.
const {rocks:QC_ROCKS,stoneBases:QC_STONE_BASES,extraMobTiles:QC_EXTRA_MOB_TILES}=QCAtlas;
const QC_DIRT_TILE=QC_EXTRA_MOB_TILES+2;
 const QC_LILY_TILE=QC_DIRT_TILE+1;
 const QC_WOOD_END_TILE=QC_LILY_TILE+1;
 const QC_FORGE_TILE=QC_WOOD_END_TILE+6;
 const QC_MAGMA_TILE=QC_FORGE_TILE+8;
 const QC_FROST_TILE=QC_MAGMA_TILE+1;
 const QC_FARM_TILE=QC_FROST_TILE+2;
 const QC_PANEL_TILE=QC_FARM_TILE+8;
 const QC_FARM14_TILE=360;
 const TILES=512;
const atlas=document.createElement('canvas');atlas.width=TILES*16;atlas.height=16;
const cx=atlas.getContext('2d');
const qcAtlasBase=window.QCPreparedAtlas;
let qcAtlasBasePalette;
if(QCAtlas.accepts(qcAtlasBase,atlas.width,atlas.height)){
 cx.putImageData(new ImageData(new Uint8ClampedArray(qcAtlasBase.pixels),atlas.width,atlas.height),0,0);
 qcAtlasBasePalette=qcAtlasBase.palette;delete window.QCPreparedAtlas;
}else qcAtlasBasePalette=QCAtlas.drawBase(cx,atlas);
const {colors:COL,glassPalette:QC_GLASS_PALETTE}=qcAtlasBasePalette;
// Keep the fixed 512-column base atlas schema and its 16px Worker cache.
// Row two is for resource-pack overrides; row three is for extra built-in art.
{const qcAtlasInitialPixels=cx.getImageData(0,0,atlas.width,16);
atlas.height=48;cx.putImageData(qcAtlasInitialPixels,0,0);cx.imageSmoothingEnabled=false;}
const qcAtlasTileX=tile=>(tile%TILES)*16,qcAtlasPixelY=tile=>Math.floor(tile/TILES)*16;
const qcAtlasTileU=(tile,u)=>((tile%TILES)+u)/TILES;
const qcAtlasTileV=(tile,v)=>(atlas.height-qcAtlasPixelY(tile)-16+.0064+v*15.9872)/atlas.height;
const tex=new THREE.CanvasTexture(atlas);
tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;

/* Block definitions */
const T=QCBlocks.createBaseTiles();
// Track special procedural faces individually: they do not always appear in T[id].
const qcAtlasTileRegistry=QCAtlas.createTileRegistry(3*TILES);
function qcAtlasClaim(tile,owner,requireBlank=false){
 let occupied=false;
 if(requireBlank&&Number.isInteger(tile)&&tile>=0&&tile<TILES){
  occupied=!!COL[tile]||Object.values(T).some(faces=>faces.includes(tile));
  if(!occupied){
   const bytes=cx.getImageData(tile*16,0,16,16).data;
   for(let i=3;i<bytes.length;i+=4)if(bytes[i]){occupied=true;break}
  }
 }
 const ok=qcAtlasTileRegistry.claim(tile,owner,occupied);
 if(!ok)console.warn("Qubecraft atlas slot conflict",tile,owner);
 return ok;
}
function qcAtlasDiagnostics(){
 return qcAtlasTileRegistry.inspect(T,[...qcFruitFacings].map(([id,face])=>[id,face.face]));
}
for(const [l,a,b] of [['en','Snowy leaves','Gravel'],['uk','Засніжене листя','Гравій'],['ru','Заснеженная листва','Гравий']])if(I18N[l])Object.assign(I18N[l].items,{63:a,64:b});
T[100]=[82,53,82];T[101]=[54,54,54];T[102]=[50,50,50];T[103]=[56,56,56];
const EGG_DATA=[
 ['pig','Pig','Свинья','Свиня',0xf0a6b2,0xc47681,17],
 ['sheep','Sheep','Овца','Вівця',0xf2f2ee,0xa5a6ae,38],
 ['cow','Cow','Корова','Корова',0x8a5041,0xe1cdb6,17],
 ['chicken','Chicken','Курица','Курка',0xf6ebd5,0xe7833d,17],
 ['panda','Panda','Панда','Панда',0xf7f6ec,0x2e3238,18],
 ['fish','Fish','Рыба','Риба',0xefa448,0xbf553c,17],
 ['zombie','Zombie','Зомби','Зомбі',0x517c64,0x344976,16],
 ['skeleton','Skeleton','Скелет','Скелет',0xe4ded1,0xa49c90,86],
 ['creeper','Creeper','Крипер','Кріпер',0x75ab43,0x2d592c,33],
 ['swamp:zombie','Swamp Zombie','Болотный зомби','Болотний зомбі',0x526f50,0x34422e,16],
 ['swamp:skeleton','Swamp Skeleton','Болотный скелет','Болотний скелет',0x9aab78,0x596f4b,86],
 ['snow:zombie','Snow Zombie','Снежный зомби','Сніговий зомбі',0x9cb9d2,0x5b7490,16],
 ['snow:skeleton','Snow Skeleton','Снежный скелет','Сніговий скелет',0xd7e6ee,0x82a9c8,86]
];
const EGGS=new Map(EGG_DATA.map((v,i)=>[184+i,v])),EGG_ID=new Map([...EGGS].map(([id,v])=>[v[0],id]));
function drawEgg(ctx,id,size=32){
 const egg=EGGS.get(id),hex=n=>'#'+n.toString(16).padStart(6,'0');
 if(!egg)return;
 ctx.save();ctx.scale(size/32,size/32);
 ctx.beginPath();ctx.moveTo(16,3);ctx.bezierCurveTo(22,3,27,13,27,20);ctx.bezierCurveTo(27,32,5,32,5,20);ctx.bezierCurveTo(5,13,10,3,16,3);
 ctx.fillStyle=hex(egg[4]);ctx.fill();ctx.strokeStyle='#392b27';ctx.lineWidth=1.4;ctx.stroke();ctx.clip();
 ctx.fillStyle=hex(egg[5]);for(const [x,y,r] of [[13,10,2.7],[21,16,3.1],[10,21,3],[17,24,2.5]]){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
 ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(12,6,4,2);
 ctx.restore();
}
const QC_CHARGED_CREEPER_EGG=8457;
EGGS.set(QC_CHARGED_CREEPER_EGG,['charged:creeper','Charged Creeper','Заряженный крипер','Заряджений кріпер',0x6b9d47,0x64dbf5,33]);
EGG_ID.set('charged:creeper',QC_CHARGED_CREEPER_EGG);
const ITEM_EMOJI={0:'',12:'⛏️',13:'🪓',14:'🗡️',15:'🍎',16:'🍞',17:'🍖',18:'🍓',31:'🥈',32:'🥇',33:'🪨',37:'✂️',46:'🔴',47:'🟡',51:'🌾',57:'🪵'};
ITEM_EMOJI[105]='🍗';
const QC_FISH_LABELS={
 340:['🎣','Fishing Rod','Удочка','Вудка','Caña de pescar'],
 341:['🐟','Raw Fish','Сырая рыба','Сира риба','Pescado crudo'],
 342:['🐟','Cooked Fish','Жареная рыба','Смажена риба','Pescado cocinado']
};
for(const [id,[icon,en,ru,uk,es]] of Object.entries(QC_FISH_LABELS)){
 ITEM_EMOJI[id]=icon;I18N.en.items[id]=en;I18N.ru.items[id]=ru;I18N.uk.items[id]=uk;if(I18N.es)I18N.es.items[id]=es;
}
const QC_BOWL=344,QC_STEW=345,QC_SOUP=346;
const QC_MAGENTA_WOOL=12700,QC_MAGENTA_BED=12715;
const QC_BED_WOOL=[38,40,41,42,120,121,122,123,124,125,126,127,128,129,130];
const QC_BEDS=new Map(QC_BED_WOOL.map((w,i)=>[390+i,{wool:w,tile:156+i,headTile:172+i}]));
QC_BEDS.set(QC_MAGENTA_BED,{wool:QC_MAGENTA_WOOL,tile:1460,headTile:1461,
 names:['Magenta Bed','Пурпурная кровать','Пурпурове ліжко','Cama magenta']});
const qcBedColors=new Map(),qc15BedDirs=new Map(),qc15DoubleSlabs=new Map(),qc15Lecterns=new Map();
const QC15_BED_DIRS=[[0,1],[1,0],[0,-1],[-1,0]];
const QC15_SLEEP_SECONDS=3;
let qc15Sleeping=null;
function qc15BedComplete(foot){
 if(!Array.isArray(foot)||get(...foot)!==48)return false;
 const head=qc15BedPair(foot,48);
 return get(...head)===116&&qc15BedPair(head,116).every((v,i)=>v===foot[i]);
}
function qc15BedUV(x,y,z,u,v){switch(qc15BedDirs.get(idx(x,y,z))){case 1:return [1-v,u];case 2:return [1-u,1-v];case 3:return [v,1-u];default:return [u,v]}}
function qc15BedPair(p,id=get(...p)){
 const k=idx(...p),d=qc15BedDirs.get(k)||0,[dx,dz]=QC15_BED_DIRS[d],sign=id===48?1:-1;
 return [p[0]+sign*dx,p[1],p[2]+sign*dz];
}
function qc15RestoreBlocks(s){
 qc15Sleeping=null;qc15BedDirs.clear();qc15DoubleSlabs.clear();qc15Lecterns.clear();qc15Furnaces.clear();
 for(const [key,d] of qc15SaveRows(s?.qc15BedDirs))if(Number.isInteger(d)&&d>=0&&d<4&&[48,116].includes(data[key]))qc15BedDirs.set(key,d);
 for(const [key,id] of qc15SaveRows(s?.qc15DoubleSlabs)){const r=SLAB_VARIANTS.get(id);if(r?.lower===id&&data[key]===r.block)qc15DoubleSlabs.set(key,id);}
 for(const [key,r] of qc15SaveRows(s?.qc15Lecterns))if(data[key]===QC15_LECTERN&&qcBookIs(r?.id))qc15Lecterns.set(key,{id:r.id,wear:qcBookMeta(r.wear,r.id)});
 for(const [key,r] of qc15SaveRows(s?.qc15Furnaces))if(qc15IsFurnace(data[key])&&Number.isInteger(r?.fuel)&&r.fuel>=0&&r.fuel<=100){
  const recipe=RECIPES.find(q=>q.furnace&&q.req[0][0]===r.job?.input&&q.out===r.job?.out&&q.n===r.job?.count);
  const job=recipe&&Number.isFinite(r.job.time)?{input:recipe.req[0][0],out:recipe.out,count:recipe.n,spent:r.job.spent?.length?qc15KitchenInputs(recipe):[],time:Math.max(.01,Math.min(5,r.job.time))}:null;
  if(r.fuel||job)qc15Furnaces.set(key,{fuel:r.fuel,job});
 }
}
function qc15SaveRows(rows){return Array.isArray(rows)?rows.slice(0,data.length).filter(r=>Array.isArray(r)&&Number.isInteger(r[0])&&r[0]>=0&&r[0]<data.length):[];}
function qc15FinishSleep(){
 if(qcDimName==='overworld'){
  worldTime=1000*QC_DAY_TIME/QC_DAY_TICKS;isNight=false;
  if(isRaining||isThunder){isRaining=false;isThunder=false;weatherTimer=45;}
  weatherVisualReady=false;
 }
 dirty=true;save();
 if(qc15Sleeping){qc15Sleeping.network=false;qc15Sleeping.waking=true;qc15Sleeping.t=.65}
}
function qc15CancelSleep(){qc15Sleeping=null}
function qc15SetBedSpawn(foot){
 P.spawn=[foot[0]+.5,foot[1]+1,foot[2]+.5];
 P.qcSiftSpawn=qcDimName==='sift'?P.spawn.slice():null;
 qcCommandPlayerSpawn=null;dirty=true;save();
}
function qc15BedDayMessage(){addChat(qc13Text('Spawn point set. You can only sleep at night.','Точка возрождения установлена. Спать можно только ночью.','Точку відродження встановлено. Спати можна лише вночі.','Punto de reaparición fijado. Solo puedes dormir por la noche.'));}
function qc15StartSleep(foot,network){
 const head=qc15BedPair(foot,48);const yaw=Math.atan2(head[0]-foot[0],head[2]-foot[2]);
 qc15Sleeping={foot:foot.slice(),x:(head[0]+foot[0]+1)*.5,y:foot[1]+.58,z:(head[2]+foot[2]+1)*.5,yaw,elapsed:0,network,waking:false,t:0};
}
const qc15ValidSiftSpawn=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<1024);
function qc15BedExplodes(){return qcDimName==='nether'||qcDimName==='end'}
function qc15CanSleep(){return qcDimName==='sift'||qcDimName==='overworld'&&isNight}
function qc15ExplodeBed(foot){
 if(!qc15BedComplete(foot))return false;
 const head=qc15BedPair(foot,48);
 setBlock(...head,0);setBlock(...foot,0);
 qcGameBlast(head[0]+.5,head[1]+.5,head[2]+.5,'bed');
 dirty=true;save();return true;
}
function qc15UseBed(p,id){
 const mate=qc15BedPair(p,id);if(get(...mate)!==(id===48?116:48))return;
 const foot=id===48?p:mate;
 if(qc15Sleeping||!qc15BedComplete(foot))return;
 if(qc15Guest()){window.qc15NetworkSleep?.({x:foot[0],y:foot[1],z:foot[2]});return}
 if(qc15BedExplodes()){qc15ExplodeBed(foot);return}
 qc15SetBedSpawn(foot);
 if(!qc15CanSleep()){qc15BedDayMessage();return}
 if(typeof qcVillageReleaseBedForPlayer==='function')qcVillageReleaseBedForPlayer(foot);
 qc15StartSleep(foot,false);
 if(qc15Room){if(window.qc15NetworkSleep?.({x:foot[0],y:foot[1],z:foot[2]}))qc15Sleeping.network=qcDimName==='overworld';else qc15CancelSleep()}
}
const qcFoodNames={
 344:['🥣','Bowl','Миска','Миска','Cuenco'],
 345:['🍲','Mushroom Stew','Грибное рагу','Грибне рагу','Estofado de setas'],
 346:['🍜','Fish Soup','Рыбный суп','Рибний суп','Sopa de pescado']
};
for(const [id,[icon,en,ru,uk,es]] of Object.entries(qcFoodNames)){
 ITEM_EMOJI[id]=icon;I18N.en.items[id]=en;I18N.ru.items[id]=ru;I18N.uk.items[id]=uk;if(I18N.es)I18N.es.items[id]=es;
}
function qc15RegisterBedNames(){
const spanish=['blanca','roja','amarilla','azul','negra','gris','naranja','verde','morada','rosa','marrón','índigo','celeste','gris oscura','lima'];
for(const [id,{wool,names}] of QC_BEDS){
 ITEM_EMOJI[id]='🛏️';
 for(const [l,word] of [['en','Bed'],['ru','Кровать'],['uk','Ліжко'],['es','Cama']]){
  if(I18N[l]){
    if(names){I18N[l].items[id]=names[['en','ru','uk','es'].indexOf(l)];continue;}
    const n=I18N[l].items[wool]||I18N.en.items[wool]||String(wool);
    const color=n.replace(/(?:\s*[-·]\s*|\s+)(wool|шерсть|вовна)$/iu,'');
    I18N[l].items[id]=l==='es'?word+' '+spanish[id-390]:l==='en'?color.replace(/\b[a-z]/g,c=>c.toUpperCase())+' '+word:color+' '+word.toLowerCase();
   }
 }
}
}
function qcRestoreBedColors(s){
 qcBedColors.clear();
 // Seeded colors only decorate original generated pairs. Saved colors below
 // win, and even a player-replaced plain bed remains plain.
 for(const [foot,head,color] of qcNativeVillageBeds){
  if(!Object.hasOwn(edits,foot)&&!Object.hasOwn(edits,head)&&data[foot]===48&&data[head]===116){
   qcBedColors.set(foot,color);qcBedColors.set(head,color);
  }
 }
 if(!s?.bedColors||typeof s.bedColors!=='object')return;
 for(const [k,v] of Object.entries(s.bedColors)){
  const i=+k;if(Number.isInteger(i)&&i>=0&&i<data.length&&(data[i]===48||data[i]===116)&&QC_BEDS.has(v))qcBedColors.set(i,v);
 }
}
const QC_SPYGLASS=516;
ITEM_EMOJI[QC_SPYGLASS]='◇';
for(const [l,name] of Object.entries({en:'Spyglass',ru:'Подзорная труба',uk:'Підзорна труба',es:'Catalejo'}))I18N[l].items[QC_SPYGLASS]=name;
const QC14_GOLD_NUGGET=6800,QC14_GOLD_CARROT=6801;
const FOOD_VAL={6801:10,15:4,16:6,17:3,18:2,105:8,341:3,342:7,345:7,346:9};

for(const [i,t] of [[65,0],[66,0],[67,0],[68,0],[71,13],[72,4],[73,13],[74,15]])if(t)T[i]=[t,t,t];
Object.assign(ITEM_EMOJI,{65:'🪖',66:'👕',67:'👖',68:'🥾'});
for(const [l,n] of [
 ['en',['Iron Helmet','Iron Chestplate','Iron Leggings','Iron Boots']],
 ['ru',['Железный шлем','Железный нагрудник','Железные поножи','Железные ботинки']],
 ['uk',['Залізний шолом','Залізний нагрудник','Залізні поножі','Залізні чоботи']]
])n.forEach((v,i)=>I18N[l].items[65+i]=v);
for(const l of ['en','uk','ru']){const it=I18N[l].items;it[71]=it[54];for(let i=72;i<75;i++)it[i]=it[i-14]}
T[75]=[42,42,42];T[76]=[43,43,43];
for(const [l,a,b] of [['en','Oak sapling','Birch sapling'],['uk','Саджанець дуба','Саджанець берези'],['ru','Саженец дуба','Саженец берёзы']])Object.assign(I18N[l].items,{75:a,76:b,87:'Lava',88:{en:'Diamond Ore',ru:'Алмазная руда',uk:'Діамантова руда'}[l],89:{en:'Diamond',ru:'Алмаз',uk:'Діамант'}[l],90:'Iron Pickaxe',91:{en:'Blue Flower',ru:'Синий цветок',uk:'Синя квітка'}[l],92:{en:'Bow',ru:'Лук',uk:'Лук'}[l],93:{en:'Arrow',ru:'Стрела',uk:'Стріла'}[l],94:'Feather',95:{en:'Flint',ru:'Кремень',uk:'Кремінь'}[l],96:'String',98:'Gunpowder',99:{en:'Bone Block',ru:'Костный блок',uk:'Кістковий блок'}[l]});
Object.assign(T,{29:[44,45,4],30:[47,94,47],77:[50,50,50],78:[49,48,49]});ITEM_EMOJI[79]='🔥';
for(const [l,a,b,c] of [['en','Sugar cane','TNT','Flint and steel'],['uk','Цукрова тростина','Динаміт','Запальничка'],['ru','Сахарный тростник','Динамит','Зажигалка']])Object.assign(I18N[l].items,{77:a,78:b,79:c});
Object.assign(T,{80:[52,52,52],81:[51,51,51],83:[36,36,36]});Object.assign(ITEM_EMOJI,{82:'✨',84:'⚪',85:'🧊',86:'🦴'});
for(const [l,n] of [['en','Shovel,Seaweed,Bone meal,Snow layer,Snowball,Ice shard,Bone'],['uk','Лопата,Водорості,Кісткове борошно,Сніговий покрив,Сніжка,Крижинка,Кістка'],['ru','Лопата,Водоросли,Костная мука,Снежный покров,Снежок,Ледышка,Кость']])n.split(',').forEach((v,i)=>I18N[l].items[80+i]=v);
for(const [l,n] of [['en','Jungle Log,Jungle Planks,Bamboo,Vines,Panda,Cooked Meat,Swamp Grass,Swamp Water,Swamp Zombie,Swamp Skeleton,Snow Zombie'],['uk','Деревина джунглів,Дошки джунглів,Бамбук,Ліани,Панда,Смажене мʼясо,Болотна трава,Болотна вода,Болотний зомбі,Болотний скелет,Сніговий зомбі'],['ru','Тропическое бревно,Тропические доски,Бамбук,Лианы,Панда,Жареное мясо,Болотная трава,Болотная вода,Болотный зомби,Болотный скелет,Снежный зомби']])n.split(',').forEach((v,i)=>I18N[l].items[100+i]=v);
Object.assign(T,{87:[60,60,60],91:[33,33,33],106:[58,59,2],111:[54,54,54],112:[54,54,54],113:[54,54,54],114:[54,54,54],115:[54,54,54],116:[35,4,4],117:[42,42,42]});
Object.assign(ITEM_EMOJI,{80:'🪏',89:'💎',90:'⛏️',92:'🏹',93:'➶',94:'🪶',95:'🪨',96:'🧵',98:'💥'});
delete T[80];delete T[34]; // legacy seaweed/water ID is migrated on load
const colorNames=[
 ['Black','Чёрный','Чорний'],['Gray','Серый','Сірий'],['Orange','Оранжевый','Помаранчевий'],['Green','Зелёный','Зелений'],['Purple','Фиолетовый','Фіолетовий'],['Pink','Розовый','Рожевий'],['Brown','Коричневый','Коричневий'],['Indigo','Индиго','Індиго'],['Light blue','Голубой','Блакитний'],['Dark gray','Тёмно-серый','Темно-сірий'],['Lime','Лаймовый','Лаймовий']];
const colorTiles=[62,63,64,65,66,67,68,69,70,71,74];
const dyeRecipes=[];
for(let i=0;i<colorNames.length;i++){
 const wool=120+i,dye=140+i,tile=colorTiles[i];T[wool]=[tile,tile,tile];ITEM_EMOJI[dye]='◆';
 ['en','ru','uk'].forEach((l,j)=>{I18N[l].items[wool]=colorNames[i][j]+({en:' wool',ru:' — шерсть',uk:' — вовна'}[l]);I18N[l].items[dye]=colorNames[i][j]+({en:' dye',ru:' — краситель',uk:' — барвник'}[l])});
 dyeRecipes.push({out:wool,n:1,req:[[38,1],[dye,1]]});
}
qc15RegisterBedNames();
for(const [l,n] of [['en','Jungle Fence,Jungle Gate,Jungle Door,Open Jungle Gate,Open Jungle Door'],['ru','Тропический забор,Тропическая калитка,Тропическая дверь,Открытая тропическая калитка,Открытая тропическая дверь'],['uk','Тропічний паркан,Тропічна хвіртка,Тропічні двері,Відкрита тропічна хвіртка,Відкриті тропічні двері']])n.split(',').forEach((v,i)=>I18N[l].items[111+i]=v);
for(const [l,raw] of [['en','Raw Meat'],['uk','Сире м’ясо'],['ru','Сырое мясо']])I18N[l].items[17]=raw;
for(const [l,a,b] of [['en','Bed head','Jungle sapling'],['ru','Изголовье кровати','Тропический саженец'],['uk','Узголів’я ліжка','Тропічний саджанець']])Object.assign(I18N[l].items,{116:a,117:b});
const QC_SPRUCE_SAPLING=591;
T[QC_SPRUCE_SAPLING]=[267,267,267];
for(const [lang,name] of Object.entries({en:'Spruce sapling',ru:'Саженец ели',uk:'Саджанець ялини',es:'Brote de abeto'}))I18N[lang].items[QC_SPRUCE_SAPLING]=name;
const qcSaplingWood=new Map([[75,8],[76,19],[117,100],[QC_SPRUCE_SAPLING,21]]);
const LEAF_IDS=[10,63,168,169,170,171,172,173],LEAF_SET=new Set(LEAF_IDS);
const isLeaf=id=>LEAF_SET.has(id);
const leavesForWood=(wood,frost)=>wood===243?244:wood===19?(frost?171:168):wood===21?(frost?172:169):wood===100?(frost?173:170):(frost?63:10);
for(let i=0;i<6;i++){const tile=85+i;T[168+i]=[tile,tile,tile]}
for(const [lang,names] of Object.entries({
 en:['Oak Leaves','Snowy Oak Leaves','Birch Leaves','Spruce Leaves','Jungle Leaves','Snowy Birch Leaves','Snowy Spruce Leaves','Snowy Jungle Leaves'],
 ru:['Листва дуба','Заснеженная листва дуба','Листва берёзы','Хвоя ели','Тропическая листва','Заснеженная листва берёзы','Заснеженная хвоя ели','Заснеженная тропическая листва'],
 uk:['Дубове листя','Засніжене дубове листя','Березове листя','Хвоя ялини','Тропічне листя','Засніжене березове листя','Засніжена хвоя ялини','Засніжене тропічне листя']
}))LEAF_IDS.forEach((id,i)=>I18N[lang].items[id]=names[i]);
const LAVA_SOURCE=87,LAVA_FLOW=167,isLava=id=>id===LAVA_SOURCE||id===LAVA_FLOW;
T[LAVA_FLOW]=T[LAVA_SOURCE];
const SLABS=[
 [50,174,3,'Stone Slab','Каменная плита','Кам’яна плита'],
 [175,176,4,'Oak Slab','Дубовая плита','Дубова плита'],
 [177,178,20,'Birch Slab','Берёзовая плита','Березова плита'],
 [179,180,22,'Spruce Slab','Еловая плита','Ялинова плита'],
 [181,182,101,'Jungle Slab','Тропическая плита','Тропічна плита']
];
const SLAB_VARIANTS=new Map();
for(const [lower,upper,block,en,ru,uk] of SLABS){
 SLAB_VARIANTS.set(lower,{lower,upper,block,top:false});
 SLAB_VARIANTS.set(upper,{lower,upper,block,top:true});
 for(const id of [lower,upper]){T[id]=T[block];I18N.en.items[id]=en;I18N.ru.items[id]=ru;I18N.uk.items[id]=uk}
}
const QC_NETHER_GOLD=660,QC_CHORUS_FLOWER=661,QC_CHORUS_FRUIT=662,QC_MAGMA_EGG=663,QC_BAT_EGG=664;
const QC_REINFORCED_DEEPSLATE=12090,QC_REINFORCED_DEEPSLATE_TILE=1490;
if(qcAtlasClaim(QC_REINFORCED_DEEPSLATE_TILE,'reinforced-deepslate')){
 const sx=qcAtlasTileX(QC_REINFORCED_DEEPSLATE_TILE),sy=qcAtlasPixelY(QC_REINFORCED_DEEPSLATE_TILE);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const grain=((Math.imul(x+3,71)^Math.imul(y+5,113))>>>2)&3;
  const corner=(x<4||x>11)&&(y<4||y>11),outer=x===0||y===0||x===15||y===15;
  const rail=x===2||x===13||y===2||y===13;
  const rivet=(x===2||x===13)&&(y===2||y===13);
  cx.fillStyle=rivet?'#a5aaa3':outer?'#14191c':corner?'#49504f':rail?'#68706b':y===6||y===11?'#252c32':['#333b40','#3c4448','#394046','#404950'][grain];
  cx.fillRect(sx+x,sy+y,1,1);
 }
 COL[QC_REINFORCED_DEEPSLATE_TILE]='#424b4b';
}
const QC_DIM_BLOCKS=[
 [QC_REINFORCED_DEEPSLATE,QC_REINFORCED_DEEPSLATE_TILE,'Reinforced Deepslate','Укреплённый глубинный сланец','Укріплений глибинний сланець','Pizarra profunda reforzada'],
 [QC_NETHER_GOLD,QC_EXTRA_MOB_TILES,'Nether Gold Ore','Незерская золотая руда','Незерська золота руда','Mena de oro del Nether'],
 [QC_CHORUS_FLOWER,QC_EXTRA_MOB_TILES+1,'Chorus Flower','Цветок хоруса','Квітка хоруса','Flor de chorus'],
 [467,171,'Glowstone','Светокамень','Світлокамінь','Piedra luminosa'],
 [468,189,'Shroomlight','Грибосвет','Грибосвіт','Luz de hongo'],
 [197,96,'Obsidian','Обсидиан','Обсидіан','Obsidiana'],
 [198,97,'Soul Sand','Песок душ','Пісок душ','Arena de almas'],
 [199,98,'Netherrack','Незерак','Незерак','Netherrack'],
 [200,99,'Basalt','Базальт','Базальт','Basalto'],
 [201,100,'Crimson Nylium','Багровый нилий','Багряний нілій','Nilio carmesí'],
 [202,101,'Warped Nylium','Искажённый нилий','Спотворений нілій','Nilio distorsionado'],
 [203,102,'Crimson Stem','Багровый стебель','Багряне стебло','Tallo carmesí'],
 [204,103,'Warped Stem','Искажённый стебель','Спотворене стебло','Tallo distorsionado'],
 [205,104,'Crimson Wart Block','Блок багрового нароста','Блок багряного наросту','Bloque de verrugas carmesí'],
 [206,105,'Warped Wart Block','Блок искажённого нароста','Блок спотвореного наросту','Bloque de verrugas distorsionadas'],
 [207,106,'End Stone','Эндерняк','Камінь Енду','Piedra del End'],
 [208,107,'Chorus Plant','Хорус','Хорус','Planta de chorus'],
 [209,127,'Red Sift Grass','Красная трава Сифта','Червона трава Сіфту','Hierba roja de Sift'],
 [210,128,'Pearlescent Water','Перламутровая вода','Перламутрова вода','Agua nacarada'],
 [230,129,'Pearl Sand','Жемчужный песок','Перлинний пісок','Arena perlada'],
 [231,130,'Nether Portal','Портал в Незер','Портал до Незеру','Portal del Nether'],
 [232,130,'Nether Portal','Портал в Незер','Портал до Незеру','Portal del Nether'],
 [233,131,'End Portal Frame','Рама портала Края','Рама порталу Енду','Marco del portal del End'],
 [234,132,'Filled End Portal Frame','Рама с оком Края','Рама з оком Енду','Marco con ojo del End'],
 [236,133,'End Portal','Портал в Край','Портал до Енду','Portal del End'],
 [238,133,'Return Portal','Обратный портал','Зворотний портал','Portal de regreso'],
 [239,134,'Sift Portal','Портал в Сифт','Портал до Сіфту','Portal de Sift'],
 [240,135,'Crimson Fungus','Багровый гриб','Багряний гриб','Hongo carmesí'],
 [241,136,'Warped Fungus','Искажённый гриб','Спотворений гриб','Hongo distorsionado'],
 [242,137,'Sift Coral Bloom','Коралловый цветок Сифта','Коралова квітка Сіфту','Flor coral de Sift'],
 [243,138,'Turquoise Sift Log','Бирюзовое бревно Сифта','Бірюзова колода Сіфту','Tronco turquesa de Sift'],
 [244,139,'Turquoise Sift Leaves','Бирюзовая листва Сифта','Бірюзове листя Сіфту','Hojas turquesas de Sift'],
 [245,140,'Nether Bricks','Незерские кирпичи','Незерська цегла','Ladrillos del Nether'],
 [246,141,'Blackstone','Чернит','Чорнокамінь','Piedra negra'],
 [247,142,'Dark Vault Bricks','Кирпичи тёмного святилища','Цегла темного святилища','Ladrillos de la cripta oscura'],
 [248,143,'Purpur','Пурпур','Пурпур','Púrpura'],
 [455,136,'Sift Azure Fern','Лазурный папоротник Сифта','Лазурова папороть Сіфту','Helecho azul de Sift'],
 [456,137,'Sift Pearly Bell','Жемчужный колокольчик','Перлинний дзвоник','Campana perlada'],
 [457,135,'Sift Crimson Bloom','Алый цветок Сифта','Червона квітка Сіфту','Flor escarlata de Sift'],
 [465,254,'Pearlescent Ore','Перламутровая руда','Перламутрова руда','Mena nacarada'],
 [250,144,'Sift Stone','Камень Сифта','Камінь Сіфту','Piedra de Sift'],
 [251,145,'Crimson Planks','Багровые доски','Багряні дошки','Tablones carmesí'],
 [252,146,'Warped Planks','Искажённые доски','Спотворені дошки','Tablones distorsionados'],
 [253,147,'Turquoise Sift Planks','Бирюзовые доски Сифта','Бірюзові дошки Сіфту','Tablones turquesa de Sift'],
 [454,242,'Gold Block','Блок золота','Блок золота','Bloque de oro'],
 [254,148,'Ancient Debris','Древние обломки','Стародавні уламки','Escombros ancestrales'],
];
const QC_DIM_ITEMS=[
 [QC_CHORUS_FRUIT,'🟣','Chorus Fruit','Плод хоруса','Плід хоруса','Fruta de chorus'],
 [300,'🟢','Ender Pearl','Эндер-жемчуг','Перлина Ендеру','Perla de Ender'],
 [301,'🟠','Blaze Rod','Стержень ифрита','Стрижень іфрита','Vara de blaze'],
 [302,'✨','Blaze Powder','Огненный порошок','Вогняний порошок','Polvo de blaze'],
 [303,'🔮','Eye of Ender','Око Края','Око Енду','Ojo de Ender'],
 [304,'💠','End Crystal','Кристалл Края','Кристал Енду','Cristal del End'],
 [305,'💀','Wither Skeleton Skull','Череп визер-скелета','Череп візер-скелета','Cráneo de wither'],
 [306,'⛏️','Diamond Pickaxe','Алмазная кирка','Діамантове кайло','Pico de diamante'],
];
const QC_BOAT=1650;
const QC_WET_SPONGE=9050,QC_POPPED_CHORUS=9051,QC_END_ROD=9052,QC_CHEESE=9058,QC_CHEESE_BLOCK=9059;
const qcEndRod=id=>id>=QC_END_ROD&&id<QC_END_ROD+6;
const QC_ROD_NORMALS=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
const qcEndRodBlock=(p,anchor)=>{
 const dir=QC_ROD_NORMALS.findIndex(n=>n.every((v,i)=>p[i]-anchor[i]===v));
 return QC_END_ROD+Math.max(0,dir);
};
 const qcNameItem=(id,names)=>['en','ru','uk','es'].forEach((l,i)=>{if(I18N[l])I18N[l].items[id]=names[i]});
const I_MAGMA_CREAM=1150, QC_WART=1151,QC_WART_RIPE=1152,QC_BREWER=1153,
 QC_BOTTLE=1154,QC_WATER_FLASK=1155,QC_PEARL_FLASK=1156,QC_DRAGON_FLASK=1157,
 QC_SUGAR=1158,QC_AWKWARD=1159,QC_HEAL_POTION=1160,QC_SWIFT_POTION=1161,QC_FIRE_POTION=1162,
 QC_NIGHT_POTION=1163,QC_POWER_POTION=1164,QC_POISON_POTION=1165;
const QC_FREEZE_POTION=6400,QC_REGEN_POTION=6408,QC_ABSORB_POTION=6409,QC_RESIST_POTION=6410;
const QC_RABBIT_FOOT=6428,QC_LEAP_POTION=6429,QC_LEAP_SPLASH=6430,QC_LEAP_STRONG=6431,QC_LEAP_STRONG_SPLASH=6432;
const QC_WEAKNESS_POTION=6433,QC_WEAKNESS_SPLASH=6434;
const QC_WITHER_ROSE=9092,QC_WITHER_POTION=6435,QC_WITHER_SPLASH=6436;
const QC_XP_BOTTLE=13420;
const QC_SPLASH_POTIONS=new Map([
 [QC_WITHER_SPLASH,[QC_WITHER_POTION,0x66536f,'Splash Potion of Wither','Взрывное зелье иссушения','Вибухове зілля висушення','Poción arrojadiza de marchitamiento']],
 [QC_WEAKNESS_SPLASH,[QC_WEAKNESS_POTION,0x9690a7,'Splash Potion of Weakness','Взрывное зелье слабости','Вибухове зілля слабкості','Poción arrojadiza de debilidad']],
 [QC_LEAP_SPLASH,[QC_LEAP_POTION,0x8be971,'Splash Potion of Leaping','Взрывное зелье прыгучести','Вибухове зілля стрибучості','Poción arrojadiza de salto']],
 [6401,[QC_HEAL_POTION,0xff779c,'Splash Potion of Healing','Взрывное зелье лечения','Вибухове зілля зцілення','Poción arrojadiza de curación']],
 [6402,[QC_SWIFT_POTION,0x60f1ee,'Splash Potion of Swiftness','Взрывное зелье скорости','Вибухове зілля швидкості','Poción arrojadiza de rapidez']],
 [6403,[QC_FIRE_POTION,0xffc166,'Splash Potion of Fire Resistance','Взрывное зелье огнестойкости','Вибухове зілля вогнестійкості','Poción arrojadiza de resistencia al fuego']],
 [6404,[QC_NIGHT_POTION,0x95abff,'Splash Potion of Night Vision','Взрывное зелье ночного зрения','Вибухове зілля нічного бачення','Poción arrojadiza de visión nocturna']],
 [6405,[QC_POWER_POTION,0xff7956,'Splash Potion of Strength','Взрывное зелье силы','Вибухове зілля сили','Poción arrojadiza de fuerza']],
 [6406,[QC_POISON_POTION,0xa4ee58,'Splash Potion of Poison','Взрывное зелье отравления','Вибухове зілля отруєння','Poción arrojadiza de veneno']],
 [6407,[QC_FREEZE_POTION,0x9af3ff,'Splash Potion of Freezing','Взрывное зелье замерзания','Вибухове зілля замерзання','Poción arrojadiza de congelación']],
 [6411,[QC_REGEN_POTION,0xf68dbf,'Splash Potion of Regeneration','Взрывное зелье регенерации','Вибухове зілля регенерації','Poción arrojadiza de regeneración']],
 [6412,[QC_ABSORB_POTION,0xf9cf61,'Splash Potion of Absorption','Взрывное зелье поглощения','Вибухове зілля поглинання','Poción arrojadiza de absorción']],
 [6413,[QC_RESIST_POTION,0xa7acdc,'Splash Potion of Resistance','Взрывное зелье сопротивления','Вибухове зілля опору','Poción arrojadiza de resistencia']]
]);
const QC_STRONG_POTIONS=new Map([
 [QC_LEAP_STRONG,[QC_LEAP_POTION,QC_LEAP_STRONG_SPLASH,0x65de58,38]],
 [6414,[QC_HEAL_POTION,6421,0xff536f,0]],[6415,[QC_SWIFT_POTION,6422,0x31f4fa,38]],
 [6416,[QC_POWER_POTION,6423,0xff573e,33]],[6417,[QC_POISON_POTION,6424,0x6ed541,12]],
 [6418,[QC_REGEN_POTION,6425,0xff55a8,14]],[6419,[QC_ABSORB_POTION,6426,0xffbe46,42]],
 [6420,[QC_RESIST_POTION,6427,0x7178d9,38]]
]);
const QC_STRONG_BY_BASE=new Map([...QC_STRONG_POTIONS].map(([strong,[base]])=>[base,strong]));
for(const [strong,[base,splash,color]] of QC_STRONG_POTIONS){
 const def=[...QC_SPLASH_POTIONS.values()].find(x=>x[0]===base);
 QC_SPLASH_POTIONS.set(splash,[strong,color,...def.slice(2).map(t=>t+' II')]);
}
const QC_SPLASH_BY_BASE=new Map([...QC_SPLASH_POTIONS].map(([id,[base]])=>[base,id]));
const QC_MOB_ELIXIRS=['qcJumpBoost','qcFireRes','qcSwift','qcStrength','qcNightVision','qcPotionPoison','qcFrozen','qcResistance','qcRegen','qcGoldenTime','qcWeakness','qcWitherTime'];
const QC_SELF_ELIXIRS=['qcJumpBoost','qcFireRes','qcSwift','qcStrength','qcNightVision','qcFrozen','qcResistance','qcWeakness','qcWitherTime'];
const QC_EFFECT_LIMIT=3600;
const qcSplashShots=[];
function qcElixirState(target,keys){
 const state={};
 for(const k of keys)if(target[k]>0)state[k]=target[k];
 if(state.qcPotionPoison)state.poisonBeat=target.qcPotionPoisonBeat||0;
 if(state.qcFrozen)state.frozenBeat=target.qcFrozenBeat||0;
 if(state.qcWitherTime){state.witherBeat=target.qcWitherBeat||0;if(target.qcWitherBoss)state.witherBoss=true;}
 if(state.qcGoldenTime&&target.qcAbsorb>0)state.qcAbsorb=target.qcAbsorb;
 if(state.qcRegen)state.regenBeat=target.qcRegenBeat||0;
 const fx={};for(const [key,m] of Object.entries(target.qcEffectsMeta||{}))if(qcEffectTime(target,key)>0)fx[key]=m;
 if(Object.keys(fx).length)state.effects=fx;
 return Object.keys(state).length?state:undefined;
}
function qcLoadElixirState(target,state,keys){
 for(const k of keys)target[k]=clamp(state?.[k],0,QC_EFFECT_LIMIT,0);
 target.qcFrozenBeat=target.qcFrozen?clamp(state?.frozenBeat,0,2,0):0;
 target.qcWitherBeat=target.qcWitherTime?clamp(state?.witherBeat,0,1,0):0;target.qcWitherBoss=!!target.qcWitherTime&&state?.witherBoss===true;
 if(keys.includes('qcPotionPoison'))target.qcPotionPoisonBeat=target.qcPotionPoison?clamp(state?.poisonBeat,0,1.6,0):0;
 if(keys.includes('qcGoldenTime'))target.qcAbsorb=target.qcGoldenTime?clamp(state?.qcAbsorb,0,16,0):0;
 if(keys.includes('qcRegen'))target.qcRegenBeat=target.qcRegen?clamp(state?.regenBeat,0,1,0):0;
 target.qcEffectsMeta=Object.create(null);
 for(const [key,m] of Object.entries(state?.effects||{})){
  if(!Object.hasOwn(QC_EFFECTS,key)||!Number.isInteger(m?.level)||m.level<1||m.level>QC_EFFECTS[key].max)continue;
  target.qcEffectsMeta[key]={level:m.level,hidden:m.hidden===true};
 }
}
