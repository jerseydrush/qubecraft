'use strict';
/* Redstone block state lives in the ordinary voxel IDs, so chunks, saves and
   host-to-guest patches use the existing protocol. Only timers are transient. */
const QC_RS_DIR=[[0,0,1],[-1,0,0],[0,0,-1],[1,0,0],[0,1,0],[0,-1,0]];
const QC_RS_WIRE=12100,QC_RS_TARGET=12116,QC_RS_LAMP=12132,QC_RS_REPEATER=12134,
 QC_RS_COMPARATOR=12166,QC_RS_OBSERVER=12182,QC_RS_DROPPER=12194,QC_RS_DISPENSER=12200,
 QC_RS_PISTON=12206,QC_RS_STICKY=12218,QC_RS_TORCH_OFF=12230,QC_RS_HEAD=12231,
 QC_RS_LEVER=12237,QC_RS_BUTTON=12239,QC_RS_WOOD_PLATE=12241,QC_RS_STONE_PLATE=12243,
 QC_RS_QUARTZ=12249,QC_RS_IRON_DOOR=12250,QC_RS_IRON_HATCH=12266,QC_RS_QUARTZ_ORE=12282;
const qcRSForms=new Map(),qcRSDevices=new Map(),qcRSDirty=new Set(),qcRSPlates=new Set();
const qcRSDelayed=new Map(),qcRSPulses=new Map(),qcRSPowered=new Set(),qcRSDirectKeys=new Set(),qcRSObserve=new Map(),qcRSLecternPage=new Map();
const QC_RS_TILE=1124,QC_RS_BUDGET=192,QC_RS_WIRE_BUDGET=1024,QC_RS_ARM_LIMIT=4096;
let qcRSData=null,qcRSTime=0,qcRSAccumulator=0,qcRSInternal=false;
const qcRSVec=(p,d,s=1)=>[p[0]+d[0]*s,p[1]+d[1]*s,p[2]+d[2]*s];
const qcRSKey=p=>inside(...p)?idx(...p):-1;
const qcRSPos=k=>[k%N,qcIndexY(k),Math.floor(k/N)%N];
const qcRSSame=(a,b)=>a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2];
const qcRSForm=id=>qcRSForms.get(id);
const qcRSIron=id=>id>=QC_RS_IRON_DOOR&&id<QC_RS_IRON_HATCH+16;
const qcRSWoodPanel=id=>DOOR.has(id)||QC_PANEL_FORMS.get(id)?.metal===-1;
const qcRSDetect=id=>id===QC_TRAPPED_CHEST||qcRSIron(id)||qcRSWoodPanel(id)||id===12709||id===QC_REDSTONE_BLOCK||id===QC_REDSTONE_TORCH||id===QC15_LECTERN||id===78||id===220||qcRSForms.has(id);
const qcRSContainer=id=>qcRSForm(id)?.kind==='dropper'||qcRSForm(id)?.kind==='dispenser';
const qcRSQuasiDevice=id=>qcRSForm(id)?.kind==='piston'||qcRSContainer(id);
const qcRSWire=id=>id>=QC_RS_WIRE&&id<QC_RS_WIRE+16;
const qcRSTarget=id=>id>=QC_RS_TARGET&&id<QC_RS_TARGET+16;
const qcRSLampLit=id=>id===QC_RS_LAMP+1;
const qcRSCanonical=id=>qcRSForm(id)?.item??id;
const qcRSPlaceable=id=>!qcRSForm(id)||qcRSCanonical(id)===id;
const QC_RS_BUTTON_WOODS=13100,QC_RS_BLACK_BUTTON=13118,QC_RS_GOLD_PLATE=13120,QC_RS_IRON_PLATE=13136,QC_RS_WOOD_OTHER=13152;
const qcRSExtraButtons=Array.from({length:10},(_,i)=>QC_RS_BUTTON_WOODS+2*i);
const qcRSExtraPlates=Array.from({length:8},(_,i)=>QC_RS_WOOD_OTHER+2*i);
const qcRSPlate=id=>id>=QC_RS_WOOD_PLATE&&id<QC_RS_STONE_PLATE+2||id>=QC_RS_GOLD_PLATE&&id<QC_RS_WOOD_OTHER+16;
const qcRSAttachable=id=>['button','lever'].includes(qcRSForm(id)?.kind);
function qcRSNonBlocking(id){
 const kind=qcRSForm(id)?.kind;
 return kind==='button'||kind==='lever'||kind==='repeater'||kind==='comparator';
}
function qcRSMount(p,hit){return p[1]<hit.c[1]?5:qcSideAxis(p,hit)}
function qcRSAttachmentOK(p,axis){return axis===5?qcRSConductive(get(p[0],p[1]+1,p[2])):axis?qcTorchSupported(...p,axis):qcRSSupport(p)}
function qcRSAttachedBoxes(p,a){
 const axis=qcTorchMount(...p);if(!axis)return a;
 if(axis===5)return a.map(([x,y,z,X,Y,Z,...art])=>[x,16-Y,z,X,16-y,Z,...art]);
 for(let turn=0;turn<a.length;turn++){
  const [x,y,z,X,Y,Z,...art]=a[turn];
  a[turn]=axis===1?[y,x,z,Y,X,Z,...art]:axis===2?[16-Y,x,z,16-y,X,Z,...art]:axis===3?[x,z,y,X,Z,Y,...art]:[x,z,16-Y,X,Z,16-y,...art];
 }
 return a;
}
const qcRSTile=(slot)=>QC_RS_TILE+slot;
function qcRSInstall(){
 const art=[
  ['#46121d','#8e2937','dust'],['#951b28','#ff5345','dust'],['#a97048','#d94b41','target'],
  ['#d7a151','#ff6450','target'],['#53412a','#8b5e36','lamp'],['#d69a42','#ffe399','lamp'],
  ['#665f67','#afa39a','stone'],['#7a6260','#bf4247','device'],['#7a5a63','#e76564','device'],
  ['#625963','#d44f45','observer'],['#6f6665','#bab1a5','observerFace'],['#686363','#958985','outlet'],
  ['#646064','#a9a29d','dispenser'],['#44372f','#bf8d54','pistonWood'],['#42623e','#81c653','pistonSticky'],
  ['#584334','#482633','torch'],['#485056','#aaafb0','pistonSide'],
  ['#625c53','#908880','stone'],['#677783','#c6d4db','ironDoor'],['#63727d','#b6c5cd','ironTrapdoor'],['#703e43','#f0dedb','ore'],['#665e59','#a2998e','leverBase'],['#6d4126','#d69958','leverWood'],['#444951','#9b9d9f','pistonSocket'],['#414a52','#a4a9ab','pistonBack'],['#65646d','#8d4b49','repeaterTrack'],['#626573','#98635c','comparatorTrack'],['#2f2228','#7f383d','signalDark'],['#8b272d','#ff6944','signalHot'],['#655963','#ef5c50','observerLive']
 ];
 for(const [[base,accent,kind],slot] of art.map((a,i)=>[a,i])){
  const tile=qcRSTile(slot),X=qcAtlasTileX(tile),Y=qcAtlasPixelY(tile);
  qcAtlasClaim(tile,'redstone/'+slot);COL[tile]=accent;
  const fill=(ink,x,y,w,h)=>{cx.fillStyle=ink;cx.fillRect(X+x,Y+y,w,h)};
  if(kind==='ore'){
   const rock=98;
   cx.drawImage(atlas,qcAtlasTileX(rock),qcAtlasPixelY(rock),16,16,X,Y,16,16);
   for(const [x,y] of [[2,5],[8,2],[12,8],[5,12],[11,13]]){
    fill('#7e4649',x-1,y+1,3,2);
    fill('#bd999b',x,y+1,3,1);
    fill(accent,x+1,y,2,1);
    fill('#fff2e6',x,y,1,2);
   }
   continue;
  }
  fill(base,0,0,16,16);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(((x*71+y*67+x*y*13+slot*23)&15)<4)fill('#ffffff16',x,y,1,1);
  if(kind==='dust'){
   // Fine crushed grains across the whole tile: shaped dust can crop any arm or slope.
   const [shade,grain,spark]=slot===0?['#59202b','#ae3a45','#d05f5d']:['#bd2933','#ff7557','#ffab80'];
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const n=(x*73+y*109+x*y*17+(x^y)*31)&31;
    const red=x>=6&&x<=9||y>=6&&y<=9;
    const ink=n<3?spark:n<11?grain:n<24&&red||n<17?accent:shade;
    fill(ink,x,y,1,1);
   }
  }
  if(kind==='target'){fill('#f8d9a2',1,1,14,14);for(let i=0;i<3;i++){const o=2+i*2;fill(i&1?'#f8d9a2':accent,o,o,16-2*o,16-2*o)}}
  if(kind==='ironDoor'){
   fill('#394650',0,0,16,16);fill('#a6b8c3',1,1,14,14);fill('#718794',2,2,12,12);
   fill('#c6d4db',2,2,1,12);fill('#566972',13,2,1,12);
   fill('#3e515e',4,2,8,5);fill('#91a7b4',5,2,6,1);
   for(const x of [5,8,11])fill('#bbcad1',x,3,1,3);
   fill('#506572',4,9,8,5);fill('#94a9b4',5,9,6,1);fill('#8199a7',5,10,6,2);
   fill('#313e45',11,7,2,2);fill('#dbe9ef',11,7,2,1);
   for(const y of [3,12]){fill('#c5d4dc',1,y,2,1);fill('#34434d',1,y+1,2,1)}
  }
  if(kind==='ironTrapdoor'){
   fill('#38434e',0,0,16,16);fill('#adbec8',1,1,14,14);fill('#788d9a',2,2,12,12);
   fill('#cbd8dd',3,3,10,1);fill('#465962',3,12,10,1);
   for(const y of [4,9])for(const x of [4,9]){
    fill('#3c4e5b',x,y,3,3);fill('#7395a3',x,y,2,1);fill('#26333f',x+1,y+1,2,2);
   }
   for(const x of [2,12])for(const y of [2,12])fill('#dce6eb',x,y,2,1);
   fill('#334453',6,13,4,1);
  }
  if(kind==='lamp'){
   const live=slot===5;
   fill(live?'#97532a':'#30272a',1,1,14,14);
   for(const y of [2,8])for(const x of [2,8]){
    fill(live?'#d58a43':'#6e543f',x,y,6,6);fill(accent,x+1,y,4,5);
    fill(live?'#fff3be':'#a27a52',x+1,y+1,2,2);
    fill(live?'#f7b852':'#573f32',x+3,y+3,2,2);
   }
   for(const x of [1,13])for(const y of [1,13])fill(live?'#d59a66':'#937e6f',x,y,2,2);
  }
  if(kind==='leverBase'){
   const cobbles=['#847b72','#968d83','#6e6561','#9d9488'];
   for(let y=0;y<16;y+=4)for(let x=-3;x<16;x+=5){
    const left=Math.max(0,x+(y%8?2:0)),right=Math.min(16,x+(y%8?2:0)+4);
    if(right>left)fill(cobbles[(x+y+17)%4],left,y,right-left,3);
   }
  }
  if(kind==='leverWood'){
   // Model pieces sample the center of this tile in the world mesh.
   for(let x=0;x<16;x+=4){fill('#925a34',x,0,2,16);fill(accent,x+2,0,1,16);fill('#50321f',x+3,0,1,16)}
   fill('#e4aa70',7,2,1,9);fill('#814b29',9,7,1,6);
  }
  if(kind==='device'){fill(accent,2,3,12,10);fill(base,6,2,4,12);fill('#f6b9b5',7,5,2,2)}
  if(kind==='observer'||kind==='observerLive'){
   fill('#403842',1,1,14,14);fill('#766d74',3,3,10,10);
   fill('#34313a',5,5,6,6);fill(accent,6,6,4,4);fill(kind==='observerLive'?'#ffba94':'#a06467',7,6,2,2);
  }
  if(kind==='observerFace'){
   fill('#40444c',1,1,14,14);fill(accent,2,3,12,10);fill('#343741',3,4,10,7);
   for(const x of [4,9]){fill('#171c24',x,5,3,4);fill('#a7c6c8',x,5,2,1);fill('#536d73',x+1,7,1,1)}
   fill('#a69b8f',7,11,2,1);
  }
  if(kind==='outlet'||kind==='dispenser'){
   fill('#343843',1,1,14,14);fill(accent,2,2,12,12);fill('#5a5e67',3,3,10,10);
   fill('#2b2d35',4,5,8,7);
   if(kind==='dispenser'){fill('#1b1b21',6,5,4,4);fill('#171a20',4,9,8,2);fill('#b4babe',6,3,4,2)}
   else{fill('#17191e',5,6,6,4);fill('#ac9d89',5,10,6,1);fill('#c2b39e',7,12,2,1);}
   for(const x of [2,12])for(const y of [2,12])fill('#b9bec2',x,y,2,1);
  }
  if(kind==='repeaterTrack'||kind==='comparatorTrack'){
   fill('#3c3b46',0,0,16,16);fill('#99939a',1,1,14,14);fill(base,2,2,12,12);
   fill(accent,7,2,2,12);
   if(kind==='comparatorTrack'){fill(accent,4,9,8,2);fill(accent,4,9,2,4);fill(accent,10,9,2,4);}
   else for(const y of [4,7,10]){fill('#aaa1a4',5,y,2,1);fill('#aaa1a4',9,y,2,1);}
  }
  if(kind==='signalDark'||kind==='signalHot')fill(accent,4,4,8,8);
  if(kind==='pistonWood'||kind==='pistonSticky'){
   fill('#242930',0,0,16,1);fill('#242930',0,15,16,1);fill('#61676a',1,1,14,14);
   fill('#303437',2,2,12,12);fill(accent,3,3,10,10);
   if(kind==='pistonSticky'){
    fill('#427739',3,3,10,1);fill('#427739',3,12,10,1);fill('#4a903e',3,4,1,8);
    fill('#b6eb76',5,4,6,1);fill('#a9e674',4,5,2,3);fill('#4a903e',10,8,2,4);
    fill('#6cac47',8,10,2,2);fill('#a2dd66',7,6,2,1);fill('#b6eb76',5,9,1,2);
   }else{
    fill('#855e3b',3,6,10,1);fill('#855e3b',3,10,10,1);
    fill('#e2b278',4,4,6,1);fill('#d6a16c',6,8,6,1);fill('#987043',4,11,5,1);
   }
   for(const x of [1,13])for(const y of [1,13]){fill('#292e32',x,y,2,2);fill('#b9c0c1',x,y,1,1)}
  }
  if(kind==='pistonSide'||kind==='pistonBack'||kind==='pistonSocket'){
   fill('#292d34',0,0,16,2);fill(accent,0,2,16,1);fill('#2e3439',0,13,16,3);
   fill('#767e82',2,4,12,8);fill('#535b60',3,5,10,6);
   if(kind==='pistonSide'){fill('#9a744e',3,6,10,4);fill('#c6a474',4,6,8,1);fill('#373c40',4,9,8,1)}
   else if(kind==='pistonSocket'){fill('#262c32',4,4,8,8);fill('#11191f',5,5,6,6);fill('#828b8f',6,6,4,4)}
   else {fill('#30363b',4,6,8,4);fill('#a0a4a5',5,7,6,1);fill('#626a6d',5,9,6,1)}
   for(const x of [1,13])for(const y of [3,11])fill('#bac2c5',x,y,2,1);
  }
  if(kind==='torch')fill(accent,4,0,8,6);
 }
 const items={
  [QC_RS_WIRE]:['Redstone Dust','Редстоуновая пыль','Редстоуновий пил','Polvo de redstone'],
  [QC_RS_TARGET]:['Target','Мишень','Мішень','Diana'],
  [QC_RS_LAMP]:['Redstone Lamp','Редстоуновая лампа','Редстоунова лампа','Lámpara de redstone'],
  [QC_RS_REPEATER]:['Redstone Repeater','Редстоуновый повторитель','Редстоуновий повторювач','Repetidor de redstone'],
  [QC_RS_COMPARATOR]:['Redstone Comparator','Редстоуновый компаратор','Редстоуновий компаратор','Comparador de redstone'],
  [QC_RS_OBSERVER]:['Observer','Наблюдатель','Спостерігач','Observador'],
  [QC_RS_DROPPER]:['Dropper','Выбрасыватель','Викидач','Soltador'],
  [QC_RS_DISPENSER]:['Dispenser','Раздатчик','Роздавач','Dispensador'],
  [QC_RS_PISTON]:['Piston','Поршень','Поршень','Pistón'],
  [QC_RS_LEVER]:['Lever','Рычаг','Важіль','Palanca'],
  [QC_RS_BUTTON]:['Stone Button','Каменная кнопка','Кам’яна кнопка','Botón de piedra'],
  [QC_RS_WOOD_PLATE]:['Wooden Pressure Plate','Деревянная нажимная плита','Дерев’яна натискна плита','Placa de presión de madera'],
  [QC_RS_STONE_PLATE]:['Stone Pressure Plate','Каменная нажимная плита','Кам’яна натискна плита','Placa de presión de piedra'],
  [QC_RS_STICKY]:['Sticky Piston','Липкий поршень','Липкий поршень','Pistón pegajoso'],
 };
 const reg=(id,base,kind,faces,attrs={})=>{
  const item=base===QC_RS_WIRE?QC_REDSTONE_DUST:base;
  qcRSForms.set(id,{kind,item,base,...attrs});
  T[id]=faces.map(qcRSTile);qcNameItem(id,items[base]??['Redstone mechanism','Редстоуновый механизм','Редстоуновий механізм','Mecanismo de redstone']);
  if(['wire','repeater','comparator','torchOff','head','lever','button','woodPlate','stonePlate','goldPlate','ironPlate'].includes(kind))SHAPED.add(id);
 };
 for(let n=0;n<16;n++){
  reg(QC_RS_WIRE+n,QC_RS_WIRE,'wire',Array(3).fill(n?1:0),{signal:n});
  reg(QC_RS_TARGET+n,QC_RS_TARGET,'target',Array(3).fill(n?3:2),{signal:n});
 }
 for(let n=0;n<2;n++)reg(QC_RS_LAMP+n,QC_RS_LAMP,'lamp',Array(3).fill(4+n),{on:!!n});
 for(let dir=0;dir<4;dir++){
  for(let delay=0;delay<4;delay++)for(let on=0;on<2;on++)reg(QC_RS_REPEATER+dir+delay*4+on*16,QC_RS_REPEATER,'repeater',[25,6,6],{dir,delay,on:!!on});
  for(let mode=0;mode<2;mode++)for(let on=0;on<2;on++)reg(QC_RS_COMPARATOR+dir+mode*4+on*8,QC_RS_COMPARATOR,'comparator',[26,6,6],{dir,mode,on:!!on});
 }
 for(let dir=0;dir<6;dir++){
  for(let on=0;on<2;on++)reg(QC_RS_OBSERVER+dir+on*6,QC_RS_OBSERVER,'observer',[6,9,6],{dir,on:!!on});
  reg(QC_RS_DROPPER+dir,QC_RS_DROPPER,'dropper',[6,11,6],{dir});
  reg(QC_RS_DISPENSER+dir,QC_RS_DISPENSER,'dispenser',[6,12,6],{dir});
  for(let on=0;on<2;on++){
   reg(QC_RS_PISTON+dir+on*6,QC_RS_PISTON,'piston',[6,13,6],{dir,on:!!on});
   reg(QC_RS_STICKY+dir+on*6,QC_RS_STICKY,'piston',[6,14,6],{dir,on:!!on,sticky:true});
  }
  reg(QC_RS_HEAD+dir,QC_RS_PISTON,'head',[6,13,6],{dir});
 }
 reg(QC_RS_TORCH_OFF,QC_REDSTONE_TORCH,'torchOff',[15,15,15]);
 for(const [base,kind] of [[QC_RS_LEVER,'lever'],[QC_RS_BUTTON,'button'],[QC_RS_WOOD_PLATE,'woodPlate'],[QC_RS_STONE_PLATE,'stonePlate']]){
  for(let on=0;on<2;on++)reg(base+on,base,kind,Array(3).fill(on?8:kind==='woodPlate'?13:6),{on:!!on});
 }
 const labels=[
  ['Oak','Дубовая','Дубова','Roble'],['Birch','Берёзовая','Березова','Abedul'],
  ['Spruce','Еловая','Ялинова','Abeto'],['Jungle','Тропическая','Тропічна','Jungla'],
  ['Crimson','Багровая','Багряна','Carmesí'],['Warped','Искажённая','Спотворена','Distorsionada'],
  ['Sift','Сифтовая','Сифтова','Sift'],['Bamboo','Бамбуковая','Бамбукова','Bambú'],
  ['End','Краевая','Краєва','End'],['Blackstone','Чернитовая','Чорнокамінна','Piedra negra']
 ];
 for(const [i,base] of qcRSExtraButtons.entries()){
  const [en,ru,uk,es]=labels[i],wood=i<9;
  items[base]=[en+' Button',ru+' кнопка',uk+' кнопка','Botón de '+es];
  for(let on=0;on<2;on++){
   reg(base+on,base,'button',Array(3).fill(on?8:wood?13:6),{on:!!on,seconds:wood?1.5:1});
   T[base+on]=Array(3).fill(T[wood?qc15Planks[i]:246][1]);
  }
 }
 for(const [i,base] of qcRSExtraPlates.entries()){
  const [en,ru,uk,es]=labels[i+1];items[base]=[en+' Pressure Plate',ru+' нажимная плита',uk+' натискна плита','Placa de presión de '+es];
  for(let on=0;on<2;on++){reg(base+on,base,'woodPlate',[13,13,13],{on:!!on});T[base+on]=Array(3).fill(T[qc15Planks[i+1]][1]);}
 }
 for(const [base,kind,metal,en,ru,uk,es] of [[QC_RS_GOLD_PLATE,'goldPlate',null,'Light Weighted Pressure Plate','Лёгкая весовая плита','Легка вагова плита','Placa de presión ligera'],
  [QC_RS_IRON_PLATE,'ironPlate',QC_IRON_BLOCK,'Heavy Weighted Pressure Plate','Тяжёлая весовая плита','Важка вагова плита','Placa de presión pesada']]){
  items[base]=[en,ru,uk,es];
  for(let signal=0;signal<16;signal++){
   reg(base+signal,base,kind,[6,6,6],{signal,on:signal>0});
   T[base+signal]=Array(3).fill(base===QC_RS_GOLD_PLATE?qcRSTile(signal?5:4):T[metal]?.[1]??qcRSTile(19));
  }
 }
 qcPanelRegister(QC_RS_IRON_DOOR,['Iron Door','Железная дверь','Залізні двері','Puerta de hierro'],qcRSTile(18),-2,true);
 qcPanelRegister(QC_RS_IRON_HATCH,['Iron Trapdoor','Железный люк','Залізний люк','Trampilla de hierro'],qcRSTile(19),-2,false);
 for(let i=0;i<16;i++)for(const base of [QC_RS_IRON_DOOR,QC_RS_IRON_HATCH]){QC_AXE_BLOCKS.delete(base+i);QC_PICK_BLOCKS.add(base+i)}
 T[QC_RS_QUARTZ_ORE]=Array(3).fill(qcRSTile(20));QC_PICK_BLOCKS.add(QC_RS_QUARTZ_ORE);
 qcNameItem(QC_RS_QUARTZ_ORE,['Nether Quartz Ore','Незерская кварцевая руда','Незерська кварцова руда','Mena de cuarzo del Nether']);
 ITEM_EMOJI[QC_RS_QUARTZ]='◆';qcNameItem(QC_RS_QUARTZ,['Nether Quartz','Кварц Незера','Кварц Незеру','Cuarzo del Nether']);
 tex.needsUpdate=true;
}
function qcRSRecipes(){
 const s=23,d=QC_REDSTONE_DUST,t=QC_REDSTONE_TORCH,p=4;
 return [
  {out:QC_RS_TARGET,n:1,req:[[39,1],[d,4]]},
  {out:QC_RS_LAMP,n:1,req:[[467,1],[d,4]]},
  {out:QC_RS_REPEATER,n:1,req:[[s,3],[t,2],[d,1]]},
  {out:QC_RS_COMPARATOR,n:1,req:[[s,3],[t,3],[QC_RS_QUARTZ,1]]},
  {out:QC_RS_OBSERVER,n:1,req:[[s,6],[d,2],[QC_RS_QUARTZ,1]]},
  {out:QC_RS_DROPPER,n:1,req:[[s,7],[d,1]]},
  {out:QC_RS_DISPENSER,n:1,req:[[s,7],[92,1],[d,1]]},
  {out:QC_RS_PISTON,n:1,req:[[p,3],[s,4],[31,1],[d,1]]},
  {out:QC_RS_STICKY,n:1,req:[[QC_RS_PISTON,1],[571,1]]},
  {out:QC_RS_LEVER,n:1,req:[[s,1],[57,1]]},
  {out:QC_RS_BUTTON,n:1,req:[[3,1]]},
  ...qcRSExtraButtons.map((id,i)=>({out:id,n:1,req:[[qc15Planks[i]??246,1]]})),
  {out:QC_RS_GOLD_PLATE,n:1,req:[[32,2]]},
  {out:QC_RS_IRON_PLATE,n:1,req:[[31,2]]},
  {out:QC_RS_WOOD_PLATE,n:1,req:[[4,2]]},
  ...qcRSExtraPlates.map((id,i)=>({out:id,n:1,req:[[qc15Planks[i+1],2]]})),
  {out:QC_RS_STONE_PLATE,n:1,req:[[3,2]]},
  {out:QC_RS_IRON_DOOR,n:3,req:[[31,6]]},
  {out:QC_RS_IRON_HATCH,n:1,req:[[31,4]]},
 ];
}
function qcRSFace(id,normal,x,y,z){
 const f=qcRSForm(id);
 if(!f||f.dir==null)return null;
 const out=QC_RS_DIR[f.dir],front=qcRSSame(normal,out);
 if(f.kind==='commandBlock')return front?f.commandFront:f.commandSide;
 if(f.kind==='observer')return qcRSTile(front?10:qcRSSame(normal,out.map(v=>-v))?(f.on?29:9):6);
 if(f.kind==='dropper'||f.kind==='dispenser')return qcRSTile(front?(f.kind==='dropper'?11:12):6);
 if(f.kind==='piston')return qcRSTile(front?(f.on?23:f.sticky?14:13):qcRSSame(normal,out.map(v=>-v))?24:16);
 if(f.kind==='head'){
  const owner=Number.isInteger(x)?qcRSForm(get(x-out[0],y-out[1],z-out[2])):null;
  return qcRSTile(front?(owner?.sticky&&owner.dir===f.dir&&owner.on?14:13):16);
 }
 if((f.kind==='repeater'||f.kind==='comparator')&&normal[1]===1)return qcRSTile(f.kind==='repeater'?25:26);
 return null;
}
function qcRSConductive(id){return qcSolid(id)&&!SHAPED.has(id)&&!QC_GLASS.has(id)&&!isLeaf(id)&&!qcRSForm(id)}
function qcRSSupport(p){const below=get(p[0],p[1]-1,p[2]);return qcRSConductive(below)||!!SLAB_VARIANTS.get(below)?.top||below===QC_REDSTONE_BLOCK}
function qcRSWireNeighbors(p){
 const result=[];
 for(let i=0;i<4;i++){
  const q=qcRSVec(p,QC_RS_DIR[i]),other=get(...q);
  if(qcRSWire(other)){result.push([q,i,0]);continue}
  if(qcRSConductive(other)||other===QC_REDSTONE_BLOCK){
   if(!qcSolid(get(p[0],p[1]+1,p[2]))&&qcRSWire(get(q[0],q[1]+1,q[2])))result.push([[q[0],q[1]+1,q[2]],i,1]);
  }else if(!qcSolid(other)&&qcRSWire(get(q[0],q[1]-1,q[2])))result.push([[q[0],q[1]-1,q[2]],i,-1]);
 }
 return result;
}
// Canonical floor-mounted model; placed controls rotate it to their support face.
function qcRSControlParts(id){
 const form=qcRSForm(id);
 if(form?.kind==='lever'){
  const stone=qcRSTile(21),wood=qcRSTile(22),parts=[[4,0,5,12,2,11,stone],[6.3,2,6.3,9.7,3.4,9.7,stone]];
  for(let step=0;step<4;step++){
   const shift=(form.on?1:-1)*(.5+step*.9),bottom=3.4+step*1.55;
   const width=step===3?1.65:1.25;
   parts.push([8+shift-width,bottom,8-width,8+shift+width,bottom+1.55,8+width,wood]);
  }
  return parts;
 }
 if(form?.kind==='button'){
  const material=form.base===QC_RS_BUTTON?T[3][1]:T[id][1];
  return [[4,0,5,12,.66,11,material],[4.7,.66,5.65,11.3,form.on?1:2.1,10.35,material]];
 }
 return null;
}
function qcRSGateParts(id){
 const f=qcRSForm(id),repeater=f?.kind==='repeater';
 if(!repeater&&f?.kind!=='comparator')return null;
 const stem=qcRSTile(22),cap=live=>qcRSTile(live?28:27);
 const parts=[[0,0,0,16,2,16,[qcRSTile(repeater?25:26),qcRSTile(6),qcRSTile(6)]]];
 const post=(x,z,live)=>{
  parts.push([x-.8,2,z-.8,x+.8,4.8,z+.8,stem],[x-1.2,4.8,z-1.2,x+1.2,6,z+1.2,cap(live)]);
 };
 post(8,12,repeater?f.on:!!f.mode);
 if(repeater)post(8,7-(f.delay??0),f.on);
 else {post(5,5,f.on);post(11,5,f.on);}
 for(let i=0;i<(f.dir??0);i++)for(let j=1;j<parts.length;j++){
  const [x,y,z,X,Y,Z,tile]=parts[j];parts[j]=[16-Z,y,x,16-z,Y,X,tile];
 }
 return parts;
}
const qcRSFacePreview=id=>['piston','observer','dropper','dispenser','commandBlock'].includes(qcRSForm(id)?.kind);
function qcRSBoxes(x,y,z,id){
 const f=qcRSForm(id);if(!f)return null;
 if(f.kind==='wire'){
  const lines=new Map(qcRSWireNeighbors([x,y,z]).map(([,dir,dy])=>[dir,dy]));
  for(let i=0;i<4;i++)if(qcRSDetect(get(...qcRSVec([x,y,z],QC_RS_DIR[i]))))if(!lines.has(i))lines.set(i,0);
  if(lines.size===1){const i=[...lines.keys()][0];lines.set((i+2)%4,0)}
  const a=[[5,.04,5,11,.44,11]];
  for(const [dir,dy] of lines){
   a.push([[6,.03,10,10,.42,16],[0,.03,6,6,.42,10],[6,.03,0,10,.42,6],[10,.03,6,16,.42,10]][dir]);
   if(dy>0)a.push([[6,0,15.8,10,16,16],[0,0,6,.2,16,10],[6,0,0,10,16,.2],[15.8,0,6,16,16,10]][dir]);
  }
  return a;
 }
 if(f.kind==='repeater'||f.kind==='comparator')return qcRSGateParts(id);
 if(f.kind==='torchOff')return qcTorchMount(x,y,z)?qcTorchWallBoxes(id,qcTorchMount(x,y,z)):[[7,0,7,9,8,9],[6,8,6,10,11,10]];
 if(qcRSAttachable(id))return qcRSAttachedBoxes([x,y,z],qcRSControlParts(id));
 if(qcRSPlate(id))return [[1,0,1,15,f.on?.5:1.2,15]];
 if(f.kind==='head')return [[[0,0,12,16,16,16],[6,6,0,10,10,12]],[[0,0,0,4,16,16],[4,6,6,16,10,10]],[[0,0,0,16,16,4],[6,6,4,10,10,16]],[[12,0,0,16,16,16],[0,6,6,12,10,10]],[[0,12,0,16,16,16],[6,0,6,10,12,10]],[[0,0,0,16,4,16],[6,4,6,10,16,10]]][f.dir];
 return null;
}
function qcRSQueue(p){const k=qcRSKey(p);if(k>=0&&qcRSDirty.size<QC_RS_ARM_LIMIT*3)qcRSDirty.add(k)}
function qcRSNotify(x,y,z,was,id){
 if(!qcRSDevices.size&&!qcRSDetect(was)&&!qcRSDetect(id))return;
 const p=[x,y,z],k=qcRSKey(p);if(k<0||qcRSData!==data)return;
 const before=qcRSForm(was),after=qcRSForm(id);
 if(!qcRSInternal&&before?.kind==='piston'&&before.on&&after?.kind!=='piston'){
  const head=qcRSVec(p,QC_RS_DIR[before.dir]);if(get(...head)===QC_RS_HEAD+before.dir)qcRSChange(head,0);
 }
 if(qcRSPlate(id))qcRSPlates.add(k);else if(qcRSPlate(was))qcRSPlates.delete(k);
 if(qcRSDetect(id))qcRSDevices.set(k,true);
 else if(qcRSDetect(was)){qcRSDevices.delete(k);qcRSDelayed.delete(k);qcRSPulses.delete(k);qcRSPowered.delete(k);qcRSDirectKeys.delete(k);qcRSLecternPage.delete(k);qcRSObserve.delete(k)}
 if((qcRSWoodPanel(was)||qcRSWoodPanel(id))&&canonical(was)!==canonical(id))qcRSPowered.delete(k);
 if(qcRSDetect(was)||qcRSDetect(id))qcRSQueue(p);
 for(const dir of QC_RS_DIR){
  const q=qcRSVec(p,dir),f=qcRSForm(get(...q));
  if(qcRSDetect(get(...q))){qcRSQueue(q);if(f?.kind==='observer'&&qcRSSame(qcRSVec(q,QC_RS_DIR[f.dir]),p)){
   const key=qcRSKey(q);if(!qcRSPulses.has(key))qcRSPulses.set(key,{from:qcRSTime+.1,until:qcRSTime+.2,signal:15});
  }}
  else if(qcRSConductive(get(...q)))for(const d of QC_RS_DIR){
   const n=qcRSVec(q,d),id2=get(...n);
   if(!qcRSDetect(id2))continue;
   // Two-hop conductor notifications are not physical neighbor updates for
   // quasi-connectivity. Still propagate a true direct-power rise or fall.
   if(qcRSQuasiDevice(id2)&&!qcRSDirectKeys.has(qcRSKey(n))&&!qcRSDirect(n,id2))continue;
   qcRSQueue(n);
  }
 }
 // Include sloped wires even when the same-height cell is solid.
 for(const d of QC_RS_DIR.slice(0,4))for(const a of [-1,1]){
  const q=qcRSVec([x,y+a,z],d);if(qcRSWire(get(...q)))qcRSQueue(q);
 }
}
const qcRSTrappedSignals=new Map();
function qcRSReset(){
 qcRSTrappedSignals.clear();
 qcRSData=data;qcRSDevices.clear();qcRSPlates.clear();qcRSDirty.clear();qcRSDelayed.clear();qcRSPulses.clear();qcRSPowered.clear();qcRSDirectKeys.clear();qcRSObserve.clear();qcRSLecternPage.clear();qcRSTime=qcRSAccumulator=0;
 // Redstone components are only placed by the player except naturally generated torches.
 for(const key of Object.keys(edits)){
  const k=+key;if(!Number.isSafeInteger(k)||k<0||k>=data.length||!qcRSDetect(data[k]))continue;
  qcRSDevices.set(k,true);if(qcRSPlate(data[k]))qcRSPlates.add(k);qcRSQueue(qcRSPos(k));
 }
}
function qcRSOutput(p,to,wire=true){
 const id=get(...p),f=qcRSForm(id);
 const rail=typeof qcRailRedstoneOutput==='function'?qcRailRedstoneOutput(p,to,id):0;if(rail)return rail;
 if(id===QC_REDSTONE_BLOCK)return 15;
 if(id===QC_TRAPPED_CHEST)return qcRSTrappedSignals.get(qcRSKey(p))||0;
 if(id===QC_REDSTONE_TORCH){return qcRSSame(to,qcTorchBase(...p,qcTorchMount(...p)))?0:15}
 if(id===QC15_LECTERN){
  const k=qcRSKey(p),book=qc15Lecterns.get(k);if(!book)return 0;
  const total=book.wear?.book?.pages?.length||1,page=qcRSLecternPage.get(k)||0;
  return total<=1?15:1+Math.floor(Math.min(total-1,page)*14/(total-1));
 }
 if(!f)return 0;
 if(f.kind==='wire')return wire&&to[1]>=p[1]-1?f.signal:0;
 if(f.kind==='target')return f.signal;
 if(f.kind==='lever'||f.kind==='button'||qcRSPlate(id))return f.signal??(f.on?15:0);
 if(f.kind==='observer')return f.on&&qcRSSame(qcRSVec(p,QC_RS_DIR[f.dir],-1),to)?15:0;
 if(f.kind==='repeater'||f.kind==='comparator'){
  if(!qcRSSame(qcRSVec(p,QC_RS_DIR[f.dir]),to))return 0;
  return f.kind==='repeater'?(f.on?15:0):qcRSObserve.get(qcRSKey(p))||0;
 }
 return 0;
}
function qcRSInputFrom(p,q,wire=true,conduct=true){
 let level=qcRSOutput(q,p,wire);
 if(!level&&conduct&&qcRSConductive(get(...q)))for(const dir of QC_RS_DIR){
  const source=qcRSVec(q,dir);if(!qcRSSame(source,p))level=Math.max(level,qcRSOutput(source,q,wire));
 }
 return level;
}
function qcRSJukeboxLevel(p){
 const disc=qcRecords.get(idx(...p))?.id;
 if(disc===320)return 1;if(disc===321)return 2;if(disc===322)return 3;
 return typeof QC_GHAST_DISC!=='undefined'&&disc===QC_GHAST_DISC?4:0;
}
function qcRSJukeboxChanged(p){
 if(qcRSData!==data||!qcRSDevices.size)return;
 for(const d of QC_RS_DIR.slice(0,4)){
  const neighbor=qcRSVec(p,d),id=get(...neighbor);
  const target=qcRSConductive(id)?qcRSVec(neighbor,d):neighbor;
  if(qcRSForm(get(...target))?.kind==='comparator')qcRSQueue(target);
 }
}
function qcRSComparatorBack(p,behind){
 const id=get(...behind);
 if(id===221)return qcRSJukeboxLevel(behind);
 if(qcRSConductive(id)){
  const far=behind.map((v,i)=>2*v-p[i]);
  if(get(...far)===221)return qcRSJukeboxLevel(far);
 }
 if(!qcOrdinaryChest(behind)&&!qcHopperId(id))return qcRSInputFrom(p,behind);
 const keys=qcChestSingle(id)?[idx(...behind)]:qcChestPair(idx(...behind));
 let slots=0,filled=0;
 for(const k of keys)for(const row of qcChestAt(k)){slots++;if(row)filled+=row[1]/qcStackLimit(row[0]);}
 return filled?1+Math.floor(14*filled/Math.max(1,slots)):0;
}
function qcRSInput(p,wire=true,exclude=null){let level=0;for(const d of QC_RS_DIR){const q=qcRSVec(p,d);if(exclude&&qcRSSame(q,exclude))continue;
 level=Math.max(level,qcRSInputFrom(p,q,wire));if(level===15)return 15;
 }return level;}
function qcRSDirect(p,id){
 const f=qcRSForm(id),exclude=f?.kind==='piston'?qcRSVec(p,QC_RS_DIR[f.dir]):null;
 return qcRSInput(p,true,exclude)>0;
}
function qcRSQuasiPower(p){
 const upper=[p[0],p[1]+1,p[2]];if(!inside(...upper))return false;
 for(const dir of QC_RS_DIR)if(dir[1]!==-1){
  const source=qcRSVec(upper,dir);
  if(qcRSOutput(source,upper,true)>0)return true;
 }
 return false;
}
function qcRSChange(p,id,axis=0){const old=get(...p);if(old===id)return false;qcRSInternal=true;try{setBlock(...p,id,true,axis)}finally{qcRSInternal=false}return get(...p)===id}
function qcRSSolveWire(start,visited,limit){
 const initial=qcRSKey(start),list=[start],cells=new Map([[initial,{p:start,level:0}]]);visited.add(initial);
 for(let i=0;i<list.length&&list.length<limit;i++){
  const p=list[i];
  for(const [q] of qcRSWireNeighbors(p)){
   const key=qcRSKey(q);if(visited.has(key))continue;
   cells.set(key,{p:q,level:0});visited.add(key);list.push(q);if(list.length>=limit)break;
  }
 }
 const groups=Array.from({length:16},()=>[]);
 for(const [k,row] of cells){
  if(!qcRSSupport(row.p)){
   qcRSChange(row.p,0);spawnDrop(row.p[0]+.5,row.p[1]+.2,row.p[2]+.5,QC_REDSTONE_DUST);continue;
  }
  row.level=qcRSInput(row.p,false);
  if(row.level)groups[row.level].push(row);else if(list.length===limit)
   for(const [q] of qcRSWireNeighbors(row.p))if(!cells.has(qcRSKey(q)))row.level=Math.max(row.level,(qcRSForm(get(...q))?.signal||0)-1);
  if(row.level&&!groups[row.level].includes(row))groups[row.level].push(row);
 }
 for(let level=15;level>1;level--)for(const row of groups[level]){
  if(row.level!==level)continue;
  for(const [q] of qcRSWireNeighbors(row.p)){
   const next=cells.get(qcRSKey(q));if(next&&next.level<level-1){next.level=level-1;groups[level-1].push(next)}
  }
 }
 for(const row of cells.values())if(qcRSWire(get(...row.p)))qcRSChange(row.p,QC_RS_WIRE+row.level);
 return cells.size;
}
function qcRSDelay(k,desired,existing,seconds){
 if(desired===existing){qcRSDelayed.delete(k);return existing}
 const pending=qcRSDelayed.get(k);
 if(!pending||pending.value!==desired){qcRSDelayed.set(k,{at:qcRSTime+seconds,value:desired});return existing}
 if(qcRSTime<pending.at)return existing;
 qcRSDelayed.delete(k);return desired;
}
function qcRSProjectile(p,point){
 if(!qcRSTarget(get(...p))||qcRSData!==data||typeof qc15Guest==='function'&&qc15Guest())return false;
 const k=qcRSKey(p);
 const distances=[Math.abs(point.x-p[0]-.5),Math.abs(point.y-p[1]-.5),Math.abs(point.z-p[2]-.5)].sort((a,b)=>a-b);
 const strength=Math.max(1,Math.ceil(15*(1-2*distances[1])));
 qcRSPulses.set(k,{from:qcRSTime,until:qcRSTime+1,signal:strength});
 qcRSChange(p,QC_RS_TARGET+strength);qcRSQueue(p);return true;
}
function qcRSAdhesive(id){return id===QC_SLIME_BLOCK||id===QC_HONEY_BLOCK}
function qcRSAdheres(a,b){return a===b||!qcRSAdhesive(b)}
function qcRSMovable(p,id){
 if(!inside(...p)||p[1]<=MIN_Y||!id||isLava(id)||isWater(id))return false;
 if(id===11||id===OBSIDIAN_ID||id===QC_REINFORCED_DEEPSLATE||id===239||qcLegacySiftFrame(p,id)||qcProtectedPortalBlock(id))return false;
 const key=idx(...p);
 if(SHAPED.has(id)&&!SLAB_VARIANTS.has(id)||qcRSForm(id)||qcOrdinaryChest(p)||id===451||id===479||id===452||id===221||id===QC_BREWER||
   typeof qcHopperId==='function'&&qcHopperId(id)||qc15IsFurnace(id)||id===QC15_LECTERN||QC_PORTAL_BLOCKS.has(id)||
   qcWorldChests.has(key)||qcBedColors.has(key)||qc15DoubleSlabs.has(key)||qcWaterUnderBlocks.has(key)||
   qcNotePitches.has(key)||qcHives.has(key)||id===78&&fuses.some(f=>f.x===p[0]&&f.y===p[1]&&f.z===p[2]))return false;
 for(let face=0;face<6;face++)if(qcFrames.has(key*6+face))return false;
 return qcSolid(id);
}
function qcRSBreakHead(p,id){
 const dir=qcRSForm(id).dir,base=qcRSVec(p,QC_RS_DIR[dir],-1),owner=qcRSForm(get(...base));
 qcRSChange(p,0);
 if(owner?.kind==='piston'&&owner.dir===dir&&owner.on&&qcRSChange(base,0)&&gameMode==='survival')spawnDrop(base[0]+.5,base[1]+.2,base[2]+.5,owner.item);
}
function qcRSPistonPlan(base,start,d,vanishingHead=null){
 const moves=[],visited=new Set();
 const add=(p,mandatory=true)=>{
  if(!inside(...p)||qcRSSame(p,base))return !mandatory;
  if(vanishingHead&&qcRSSame(p,vanishingHead))return true;
  const id=get(...p),key=idx(...p);if(!id||visited.has(key))return true;
  if(!qcRSMovable(p,id))return !mandatory;
  if(moves.length>=12)return false;
  visited.add(key);moves.push({p,id,axis:qcBlockAxes.get(key)||0,to:qcRSVec(p,d)});return true;
 };
 if(!add(start))return null;
 for(let i=0;i<moves.length;i++){
  const {p,id,to}=moves[i];
  if(!inside(...to)||qcRSPosOccupied(to)||!add(to))return null;
  if(!qcRSAdhesive(id))continue;
  for(const side of QC_RS_DIR){
   if(qcRSSame(side,d))continue;
   const neighbor=qcRSVec(p,side),other=get(...neighbor);
   // Adhesion can slide past stationary blocks and the other sticky material;
   // directly pushing against any immovable block still blocks the whole move.
   if(other&&qcRSAdheres(id,other)&&!add(neighbor,false))return null;
  }
 }
 return moves;
}
function qcRSApplyMotion(plan){
 // Source IDs, orientations, destination clearance and the total move budget
 // are resolved before touching any voxel. Clear all sources before filling
 // destinations so overlapping branches never overwrite or duplicate blocks.
 for(const {p} of plan)qcRSChange(p,0);
 for(const {to,id,axis} of plan)qcRSChange(to,id,axis);
}
function qcRSPiston(p,f,want){
 const d=QC_RS_DIR[f.dir],head=qcRSVec(p,d);
 if(want&&f.on&&get(...head)!==QC_RS_HEAD+f.dir){qcRSChange(p,f.base+f.dir);return}
 if(want&&!f.on){
  if(!inside(...head)||qcRSPosOccupied(head))return;
  const plan=qcRSPistonPlan(p,head,d);if(!plan)return;
  qcRSApplyMotion(plan);
  qcRSChange(head,QC_RS_HEAD+f.dir);
  qcRSChange(p,f.base+f.dir+6);
 }else if(!want&&f.on){
  const headId=get(...head),retracts=headId===QC_RS_HEAD+f.dir;
  const plan=f.sticky&&(!headId||retracts)&&!qcRSPosOccupied(head)?
   qcRSPistonPlan(p,qcRSVec(head,d),d.map(v=>-v),retracts?head:null):null;
  if(retracts)qcRSChange(head,0);
  if(plan)qcRSApplyMotion(plan);
  qcRSChange(p,f.base+f.dir);
 }
}
function qcRSPosOccupied(p){
 const insideBody=(x,y,z,r=.28,h=1.65)=>x+r>p[0]&&x-r<p[0]+1&&z+r>p[2]&&z-r<p[2]+1&&y<p[1]+1&&y+h>p[1];
 if(P.hp>0&&gameMode!=='spectator'&&insideBody(P.x,P.y,P.z))return true;
 if(typeof qc15Room!=='undefined'&&qc15Room?.host)
  for(const a of qc15Room.accounts.values())if(a.hp>0&&a.p&&qc15AccountMode(a,qc15Room)!=='spectator'&&insideBody(a.p[0],a.p[1],a.p[2]))return true;
 return mobs.some(m=>!m.dead&&m.hp>0&&insideBody(m.x,m.y,m.z,QC_TYPES[m.qcType]?.r??.35,QC_TYPES[m.qcType]?.h??1.55));
}

function qcRSEject(p,f){
 const slots=qcChestAt(idx(...p)),slot=slots.findIndex(Boolean);if(slot<0)return;
 const row=slots[slot],[id,count,wear]=row,d=QC_RS_DIR[f.dir],dest=qcRSVec(p,d),target=get(...dest);
 if(!inside(...dest)||qcSolid(target))return;
 const original=slots[slot];
 const take=()=>{if(slots[slot]!==original)return false;slots[slot]=count===1?null:wear?[id,count-1,wear.slice(1)]:[id,count-1];return true};
 const give=(item)=>{const i=slots.findIndex(q=>q?.[0]===item&&q[1]<qcStackLimit(item));if(i>=0)slots[i][1]++;
  else {const j=slots.indexOf(null);if(j>=0)slots[j]=[item,1];else spawnDrop(p[0]+.5,p[1]+1.02,p[2]+.5,item);}};

 const pos=new THREE.Vector3(p[0]+.5+d[0]*.62,p[1]+.5+d[1]*.62,p[2]+.5+d[2]*.62);
 if(f.kind==='dispenser'&&qc16IsArrow(id)&&shots.length<128){
  if(!take())return;
  const m=qcArrowModel(id);m.position.copy(pos);scene.add(m);
  shots.push({kind:'arrow',arrowId:id,m,v:new THREE.Vector3(d[0]*17,d[1]*17+.1,d[2]*17),t:3.5,recover:true,dmg:3});
 }else if(f.kind==='dispenser'&&(id===QC_XP_BOTTLE||QC_SPLASH_POTIONS.has(id)||QC16_LINGERING.has(id))&&qcSplashShots.length<10){
  if(!take())return;
  const mesh=new THREE.Sprite(new THREE.SpriteMaterial({map:qcItemDropTexture(id),transparent:true,depthWrite:false,rotation:.4}));
  mesh.scale.set(.37,.37,1);mesh.position.copy(pos);scene.add(mesh);
  qcSplashShots.push({id,mesh,v:new THREE.Vector3(d[0]*11,d[1]*11+.1,d[2]*11),time:4,owner:null});
 }else if(f.kind==='dispenser'&&EGGS.has(id)&&spawnEggMob(id,dest[0]+.5,dest[1],dest[2]+.5)){
  if(!take())return;
 }else if(f.kind==='dispenser'&&target===0&&[QC_WATER_BUCKET,QC_PEARL_BUCKET,QC_LAVA_BUCKET].includes(id)){
  if(!take())return;
  if(id===QC_LAVA_BUCKET)setBlock(...dest,LAVA_SOURCE);
  else if(qcDimName!=='nether')qcPourWaterSource(...dest,id===QC_WATER_BUCKET?9:210);
  give(QC_BUCKET);
 }else if(f.kind==='dispenser'&&id===QC_BUCKET&&((target===9||target===210)&&qcWaterSourceAt(...dest,target)||target===LAVA_SOURCE)){
  if(!take())return;
  setBlock(...dest,0);give(target===9?QC_WATER_BUCKET:target===210?QC_PEARL_BUCKET:QC_LAVA_BUCKET);
 }else{
  if(!take())return;
  spawnDrop(pos.x,pos.y,pos.z,id,d[0]*2,1.2+d[1]*2,d[2]*2,.2,1,wear?.slice(0,1));
 }
 qcRSNotify(...p,get(...p),get(...p));if(qcChestOpen?.keys.includes(idx(...p)))qcRenderChest();dirty=true;
}
function qcRSPanelPlay(p,iron,open){
 const [x,y,z]=p;
 if((P.x-x-.5)**2+(P.y-y-.65)**2+(P.z-z-.5)**2<=18**2)
  sfx((iron?'iron':'wood')+(open?'-open':'-close'),{x:x+.5,y:y+.65,z:z+.5});
}
function qcRSPanelSound(p,iron,open){
 // The first solver passes reconcile persisted power without replaying old actions.
 if(qcRSTime<=.10)return;
 qcRSPanelPlay(p,iron,open);
 const room=qc15Room;
 if(room?.host)for(const row of qc15Roster)if(row.ready&&row.id!==room.id)
  qc15Send({type:'notice',to:row.id,data:{panelSound:[...p,iron,open,qcDimName]}},room);
}
function qcRSWoodPanelTick(p,id){
 const [x,y,z]=p,form=QC_PANEL_FORMS.get(id);
 let positions=[p],closed=[form?form.base+(form.variant&~8):canonical(id)],opened=[form?form.base+(form.variant|8):DOOR_OPEN.get(closed[0])];
 if(form?.door){
  const mateY=y+(form.upper?-1:1),mate=QC_PANEL_FORMS.get(get(x,mateY,z));
  if(mate?.door&&mate.upper!==form.upper&&mate.base===form.base&&mate.dir===form.dir){
   positions.push([x,mateY,z]);closed.push(mate.base+(mate.variant&~8));opened.push(mate.base+(mate.variant|8));
  }
 }else if(!form){
  const mateY=qcLegacyDoorMateY(x,y,z,id);
  if(mateY!==null&&inside(x,mateY,z)){
   positions.push([x,mateY,z]);closed.push(closed[0]);opened.push(opened[0]);
  }
 }
 const want=positions.some(q=>qcRSInput(q)>0),keys=positions.map(qcRSKey);
 const powered=key=>qcRSPowered.has(key);
 if(want?keys.every(powered):!keys.some(powered))return; // Unpowered manual doors stay where the player left them.
 for(const key of keys)if(want)qcRSPowered.add(key);else qcRSPowered.delete(key);
 const state=want?opened:closed;
 let changed=false;
 for(const [i,pos] of positions.entries())if(state[i]&&get(...pos)!==state[i]){
  setBlock(...pos,state[i],true);qc15QueueConfirmedMesh(...pos,false);changed=true;
 }
 if(changed)qcRSPanelSound(positions.at(-1)[1]<y?positions.at(-1):p,false,want);
}
function qcRSRunOne(k,p){
 const id=get(...p),f=qcRSForm(id);
 if(id===12709){qcDragonJawChanged(p,qcRSInput(p)>0);return;}
 if(id===220){
  if(qcRSInput(p)>0){
   if(!qcRSPowered.has(k)){qcRSPowered.add(k);qcPlayNoteBlock(p)}
  }else qcRSPowered.delete(k);
  return;
 }
 if(id===78){
  if(qcRSInput(p)>0&&!fuses.some(f=>f.x===p[0]&&f.y===p[1]&&f.z===p[2])){ignite(...p,4);sfx('hiss',{x:p[0]+.5,y:p[1]+.5,z:p[2]+.5});}
  return;
 }
 if(id===QC_REDSTONE_TORCH||id===QC_RS_TORCH_OFF){
  const axis=qcTorchMount(...p),base=qcTorchBase(...p,axis),on=id===QC_REDSTONE_TORCH;
  if(!qcTorchSupported(...p,axis)){if(qcRSChange(p,0))spawnDrop(p[0]+.5,p[1]+.2,p[2]+.5,QC_REDSTONE_TORCH);return}
  let powered=false;
  for(const d of QC_RS_DIR){const q=qcRSVec(base,d);if(!qcRSSame(q,p)&&qcRSInputFrom(base,q,true,false)>0){powered=true;break}}
  const value=qcRSDelay(k,!powered,on,.1);if(value!==on)qcRSChange(p,value?QC_REDSTONE_TORCH:QC_RS_TORCH_OFF,axis);
  return;
 }
 if(qcRSIron(id)){
  const panel=QC_PANEL_FORMS.get(id),mate=panel.door?[p[0],p[1]+(panel.upper?-1:1),p[2]]:null;
  const want=qcRSInput(p)>0||!!mate&&qcRSInput(mate)>0;
  if(want!==panel.open){
   qcPanelChange(p,panel,panel.base+(panel.variant^8));
   qcRSPanelSound(panel.upper&&mate?mate:p,true,want);
  }
  return;
 }
 if(qcRSWoodPanel(id)){qcRSWoodPanelTick(p,id);return}
 if(!f)return;
 if(f.kind==='lever'||f.kind==='button'||qcRSPlate(id)){
  const axis=qcRSAttachable(id)?qcTorchMount(...p):0;
  if(!qcRSAttachmentOK(p,axis)){qcRSChange(p,0);spawnDrop(p[0]+.5,p[1]+.2,p[2]+.5,f.item);return}
  if(f.kind==='button'){
   const pulse=qcRSPulses.get(k);if(pulse&&qcRSTime>=pulse.until)qcRSPulses.delete(k);
   qcRSChange(p,f.base+(qcRSPulses.has(k)?1:0),axis);
  }else if(qcRSPlate(id)){
   const overlap=e=>qcRSPlateEntity(p,e),weighted=f.kind==='goldPlate'||f.kind==='ironPlate';
   let n=+qcRSPlateEntity(p,P,gameMode==='spectator'?.13:.32);
   for(const m of mobs)if(!m.dead&&m.hp>0&&overlap(m))n++;
   if(typeof qc15Room!=='undefined'&&qc15Room?.host)for(const a of qc15Room.accounts.values())if(a.hp>0&&a.p&&qcRSPlateEntity(p,{x:a.p[0],y:a.p[1],z:a.p[2]},qc15AccountMode(a,qc15Room)==='spectator'?.13:.32))n++;
   if(weighted||f.kind==='woodPlate')for(const q of drops)if(overlap(q))n++;
   const strength=weighted?Math.min(15,Math.ceil(n/(f.kind==='ironPlate'?10:1))):n?1:0;
   qcRSChange(p,f.base+strength);
  }
  return;
 }
 if(f.kind==='target'||f.kind==='observer'){
  const pulse=qcRSPulses.get(k),power=pulse&&qcRSTime>=pulse.from&&qcRSTime<pulse.until?pulse.signal:0;
  if(pulse&&qcRSTime>=pulse.until)qcRSPulses.delete(k);
  qcRSChange(p,f.kind==='target'?QC_RS_TARGET+power:f.base+f.dir+(power?6:0));return;
 }
 if(f.kind==='head'){
  const base=qcRSForm(get(...qcRSVec(p,QC_RS_DIR[f.dir],-1)));
  if(base?.kind!=='piston'||base.dir!==f.dir||!base.on)qcRSChange(p,0);return;
 }
 if(f.kind==='repeater'||f.kind==='comparator'){
  if(!qcRSSupport(p)){qcRSChange(p,0);spawnDrop(p[0]+.5,p[1]+.2,p[2]+.5,f.item);return}
  const d=QC_RS_DIR[f.dir],behind=qcRSVec(p,d,-1),back=f.kind==='comparator'?qcRSComparatorBack(p,behind):qcRSInputFrom(p,behind),sideA=qcRSVec(p,QC_RS_DIR[(f.dir+1)%4]),sideB=qcRSVec(p,QC_RS_DIR[(f.dir+3)%4]);
  if(f.kind==='repeater'){
   const emitted=q=>['repeater','comparator'].includes(qcRSForm(get(...q))?.kind)&&qcRSOutput(q,p)>0;
   if(emitted(sideA)||emitted(sideB)){qcRSDelayed.delete(k);return}
   const value=qcRSDelay(k,!!back,f.on,.1*(1+f.delay));
   qcRSChange(p,f.base+f.dir+f.delay*4+(value?16:0));
  }else{
   const side=Math.max(qcRSInputFrom(p,sideA),qcRSInputFrom(p,sideB)),want=f.mode?Math.max(0,back-side):back>=side?back:0;
   const current=qcRSObserve.get(k)||0,value=qcRSDelay(k,want,current,.1);
   if(value!==current){
    qcRSObserve.set(k,value);qcRSChange(p,f.base+f.dir+f.mode*4+(value?8:0));
    for(const d of QC_RS_DIR)qcRSQueue(qcRSVec(p,d));
   }
  }
  return;
 }
 const ordinary=qcRSDirect(p,id),quasi=qcRSQuasiDevice(id);
 if(quasi){if(ordinary)qcRSDirectKeys.add(k);else qcRSDirectKeys.delete(k);}
 const power=ordinary||quasi&&qcRSQuasiPower(p);
 if(f.kind==='lamp'){
  const value=power||qcRSDelay(k,false,f.on,.2);if(power)qcRSDelayed.delete(k);
  qcRSChange(p,f.base+(value?1:0));
 }else if(f.kind==='piston'){qcRSPiston(p,f,power)}
 else if(qcRSContainer(id)){
  if(power&&!qcRSPowered.has(k)){qcRSPowered.add(k);qcRSEject(p,f)}
  else if(!power)qcRSPowered.delete(k);
 }
}
function qcRSPlateEntity(p,e,height=.32){return e.x>p[0]+.02&&e.x<p[0]+.98&&e.z>p[2]+.02&&e.z<p[2]+.98&&e.y>=p[1]-.12&&e.y<=p[1]+height}
function qcRSTrappedUpdate(){
 const local=qcChestOpen?.id===QC_TRAPPED_CHEST&&P.hp>0?qcChestOpen.keys[0]:null;
 const room=qc15Room;
 if(local===null&&!qcRSTrappedSignals.size&&!room?.host)return;
 const next=new Map();
 if(local!==null&&data[local]===QC_TRAPPED_CHEST&&qcChestLidFree(local)){
  const p=qcChestPos(local);
  if(Math.hypot(P.x-p[0]-.5,P.y-p[1]-.5,P.z-p[2]-.5)<=6.5)next.set(local,1);
 }
 if(room?.host){
  const ready=new Set(qc15Roster.filter(row=>row.ready&&row.id!==room.id).map(row=>row.id));
  for(const [id,a] of room.accounts){
   if(!a.chest||get(...a.chest)!==QC_TRAPPED_CHEST)continue;
   if(!ready.has(id)){a.chest=null;a.chestVersion=null;continue;}
   if(a.hp<=0||a.bed||qc15AccountMode(a,room)==='spectator')continue;
   const open=qc15CheckChest(a);if(!open)continue;
   const key=open.keys[0];next.set(key,Math.min(15,1+(next.get(key)||0)));
  }
 }
 const keys=new Set([...qcRSTrappedSignals.keys(),...next.keys()]);
 for(const key of keys){
  const old=qcRSTrappedSignals.get(key)||0,level=next.get(key)||0;
  if(old===level)continue;
  if(level)qcRSTrappedSignals.set(key,level);else qcRSTrappedSignals.delete(key);
  const p=qcChestPos(key);if(inside(...p))qcRSNotify(...p,QC_TRAPPED_CHEST,get(...p));
 }
}
function qcRedstoneTick(dt){
 if(data!==qcRSData)qcRSReset();
 qcRSAccumulator+=dt;if(qcRSAccumulator<.05)return;
 qcRSTime+=qcRSAccumulator;qcRSAccumulator=0;qcRSTrappedUpdate();
 for(const [k,t] of qcRSDelayed)if(qcRSTime>=t.at)qcRSDirty.add(k);
 for(const k of qcRSPulses.keys())qcRSDirty.add(k);
 for(const k of qcRSPlates)if(qcRSDirty.size<QC_RS_ARM_LIMIT*3)qcRSDirty.add(k);
 if(!qcRSDirty.size){qcCBTick();return}
 const keys=[...qcRSDirty].slice(0,QC_RS_BUDGET),seen=new Set();
 let wireBudget=QC_RS_WIRE_BUDGET;
 for(const k of keys){
  const p=qcRSPos(k);
  if(qcRSWire(get(...p))){
   if(!seen.has(k)&&wireBudget<=0)continue;
   qcRSDirty.delete(k);if(!seen.has(k))wireBudget-=qcRSSolveWire(p,seen,wireBudget);
  }else{qcRSDirty.delete(k);qcRSRunOne(k,p)}
 }
 qcCBTick();
}
function qcRSLecternChanged(p,page){
 const k=qcRSKey(p);if(k<0)return;
 if(Number.isInteger(page))qcRSLecternPage.set(k,page);else qcRSLecternPage.delete(k);
 qcRSNotify(...p,QC15_LECTERN,QC15_LECTERN);
}
function qcRSSpectatorUse(hit){
 if(!hit)return false;const p=hit.c,id=get(...p),f=qcRSForm(id);
 if(f?.kind==='lever'||f?.kind==='button')return qcRSUse(p,id);
 if(qcRSIron(id))return false;
 if(QC_PANEL_FORMS.has(id))return qcPanelToggle(p,id);
 if(!DOOR.has(id))return false;
 const next=DOOR_OPEN.get(id)||canonical(id),mate=qcLegacyDoorMateY(...p,id);
 if(mate!==null)setBlock(p[0],mate,p[2],next);setBlock(...p,next);sfx('plc');haptic();return true;
}
function qcRSSpectatorClick(){
 if(P.hp<=0)return false;
 const hit=ray(),storage=qcStoragePeekTarget(hit);
 if(storage){
  if(qc15Guest()){
   if(qc15Room?.ready)qc15Send({type:'pose',p:[P.x,P.y,P.z,P.yaw,P.pitch],held:hotbar[activeSlot]},qc15Room);
   return qc15Action('use',{spectatorStorage:true});
  }
  return qcOpenStoragePeek(qcStoragePeekSnapshot(storage));
 }
 if(!hit)return false;
 const id=get(...hit.c),kind=qcRSForm(id)?.kind;
 if(kind!=='lever'&&kind!=='button'&&(qcRSIron(id)||!DOOR.has(id)&&!QC_PANEL_FORMS.has(id)))return false;
 if(typeof qc15Action==='function'&&qc15Action('use',{redstoneSpectator:true}))return true;
 return qcRSSpectatorUse(hit);
}
function qcRSUse(p,id){
 const f=qcRSForm(id);if(!f||sneakDown())return false;
 if(qcRSContainer(id))return qcOpenChest(p);
 if(f.kind==='lever'){qcRSChange(p,f.base+(f.on?0:1),qcTorchMount(...p));sfx('click');return true}
 if(f.kind==='button'){const k=qcRSKey(p);if(k>=0){qcRSPulses.set(k,{from:qcRSTime,until:qcRSTime+(f.seconds||1),signal:15});qcRSChange(p,f.base+1,qcTorchMount(...p));sfx('click')}return true}
 if(f.kind==='repeater'){qcRSChange(p,f.base+f.dir+((f.delay+1)%4)*4+(f.on?16:0));sfx('click');return true}
 if(f.kind==='comparator'){qcRSChange(p,f.base+f.dir+(1-f.mode)*4+(f.on?8:0));sfx('click');return true}
 return false;
}
function qcRSPlacement(id,p,h,replaceSnow=false){
 const f=qcRSForm(id),occupied=!replaceSnow&&get(...p);
 if(id===QC_REDSTONE_DUST)return qcRSSupport(p)&&!occupied?QC_RS_WIRE:-1;
 if(!f)return id;
 if(f.dir==null)return (qcRSAttachable(id)||qcRSPlate(id))&&(!qcRSAttachmentOK(p,qcRSAttachable(id)?qcRSMount(p,h):0)||occupied)?-1:id;
 if((f.kind==='repeater'||f.kind==='comparator')&&!qcRSSupport(p))return -1;
 let dir=((Math.round(P.yaw/(Math.PI/2))%4)+4)%4;
 const forward=['repeater','comparator','observer','commandBlock'].includes(f.kind);
 if(forward)dir=(dir+2)%4;
 if(!['repeater','comparator'].includes(f.kind)&&Math.abs(P.pitch)>.92)dir=(P.pitch<0)===forward?5:4;
 return f.base+dir;
}
