/* Vanilla canvas and OffscreenCanvas share the same deterministic painter. */
'use strict';
(function(scope){
const VERSION='qc-atlas-base-4', WIDTH=512*16, HEIGHT=16;
const QC_ROCKS=[
 [600,'Granite','Гранит','Граніт','Granito','#aa6c58','#754339','#edb397'],
 [601,'Andesite','Андезит','Андезит','Andesita','#777d80','#51565d','#a6aba7'],
 [602,'Diorite','Диорит','Діорит','Diorita','#cbcbd0','#747781','#f6f4ed']
];
const QC_STONE_BASES=[600,601,602,226,3,23,200,246,207,250,199,215,197,227];
const QC_EXTRA_MOB_TILES=271+QC_STONE_BASES.length;

function seededGrain(){let state=0x776f726c;return()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}}
function drawBase(cx,atlas){
const random=seededGrain();
const COL=['#62b044','#8a5f3c','#8a5f3c','#888c91','#b9894f','#f3e3ae','#a84c3a','#cdefff','#3575d6','#6b4a2b','#3d8a35','#303338',
 '#edeae1','#d9c79e','#4a3320','#6b4c30','#7a7e85','#888c91','#888c91','#e6c235','#6d4f32','#c93b3b','#9c6b3b','#555961','#2c7a4b','#ffaa22',
 '#e5d448','#f0f0f0','#d4b84a','#c93b3b','#e6c235','#3b6ec9','#4ea83b','#e03b3b','#f0d43a','#c93b3b','#f4f8ff','#b5e0ff','#3c8a35','#7a5c38','#3d8a35','#a9a39d','#3d8a35','#7fbf4d','#b9894f','#b9894f','#7a7e85','#888c91','#c93b3b','#c93b3b','#8fd16a','#2f9e62','#b9c2cc','#4f9b35','#39852d','#72bd45','#b5d96b','#d4bd83','#8b6a42','#9ba66b','#536b45','#e8e1c8','#d5dce5','#a7c5e8'];
Object.assign(COL,{53:'#745033',54:'#b77f4c',55:'#71c84a',56:'#477d34',57:'#bb9360',58:'#738a42',59:'#556e45',60:'#ed6738',61:'#49a9a6',62:'#252a32',63:'#a7a7a7',64:'#eb8d36',65:'#72bb45',66:'#865ab4',67:'#d975ad',68:'#79563c',69:'#4c5a94',70:'#9cd8ef',71:'#363e40',72:'#d9d3bc',73:'#378c63',74:'#b0d74a',75:'#f0a8d4',76:'#f3f8ff',77:'#dce8e9',78:'#6ccd54'});
const logEnds=[[79,'#c29b68','#94633e','#6b4a2b'],[80,'#e1c99c','#bb976d','#edeae1'],[81,'#9d7047','#634326','#4a3320'],[82,'#c2966b','#916745','#745033']];
for(const [i,wood] of logEnds)COL[i]=wood;
COL[83]='#d5ac48';COL[84]='#e0ba58';
const leafPalettes=[['#527a31','#79a646','#a1c459'],['#245f45','#347a58','#548966'],['#236728','#369336','#61ba42'],['#e2edf4','#fafcfe','#c5d8e2'],['#d3e3ec','#edf5fa','#b5cad9'],['#dbe8ec','#f5fbfa','#c2d6d9']];
leafPalettes.forEach((colors,i)=>COL[85+i]=colors[1]);Object.assign(COL,{91:'#f3f3f3',92:'#cdefff',93:'#cdefff',94:'#777c80',95:'#7b8085'});
const qcCaveColors=[['#496348','#718748','#344e38'],['#668a41','#8da653','#487342'],['#9b795d','#cf9f78','#6e5241'],['#83b3ce','#b7e4ef','#56849f'],['#7a6b42','#b99946','#544a3a'],['#dab945','#f3dc69','#a88429'],['#173539','#2e6c6d','#0c2329'],['#9b795d','#cf9f78','#6e5241'],['#91cadf','#c6f4ff','#5f99bf']];
for(let i=0;i<qcCaveColors.length;i++)COL[108+i]=qcCaveColors[i][0];
Object.assign(COL,{124:'#e6dfd1',125:'#7854a6',126:'#a77bd5'});
Object.assign(COL,{149:'#456332',150:'#775336',151:'#436d36',152:'#c62c28',153:'#704b32',154:'#6e533b'});
Object.assign(COL,{117:"#a66544",118:"#936240",119:"#9e7045",120:"#9f8053",121:"#ffc051",122:"#74e1ff",123:"#576674"});
const QC_DIM_PIXELS={
96:['#241b35','#131222'],97:['#685047','#866658'],98:['#6f3035','#99383d'],99:['#44454b','#696c72'],100:['#912b3d','#c54550'],101:['#125f62','#228e82'],102:['#663247','#a53d59'],103:['#1b6368','#2fa093'],104:['#8d2336','#c64048'],105:['#11806e','#239e8c'],106:['#ddd7a2','#a9a26c'],107:['#82468f','#c88eca'],127:['#a93b54','#da5969'],128:['#f6f3fb','#ddd8eb'],129:['#e6c3c7','#bea1b7'],130:['#6a22a9','#c866ed'],131:['#507564','#b2a472'],132:['#507564','#e6c76c'],133:['#120e2c','#7450bd'],134:['#663c9b','#b7a7ed'],135:['#ee4840','#ffb551'],136:['#40c6b4','#d7a677'],137:['#f26c8b','#ffbe8e'],138:['#315e69','#3c9a9e'],139:['#208b8d','#65e4d4'],140:['#55242f','#8a4446'],141:['#302f37','#51545c'],142:['#263942','#496167'],143:['#9a70b1','#ba96cc'],144:['#573f62','#795785'],145:['#794456','#b55d71'],146:['#2d7771','#57a899'],147:['#4a8994','#61afb9'],148:['#5d3c33','#9c7964'],238:['#771b2d','#ec4f6b'],239:['#086567','#5eeec7'],240:['#d63946','#f8ae67'],241:['#079d8e','#5af8da'],242:['#c38219','#ffe376'],254:['#654670','#f5b9e3']
};
for(const [i,pair] of Object.entries(QC_DIM_PIXELS))COL[i]=pair[0];
const QC_BED_SWATCHES=[27,30,29,31,62,63,64,65,66,67,68,69,70,71,74];
QC_BED_SWATCHES.forEach((t,i)=>{COL[156+i]=COL[t];COL[172+i]=COL[t]});
COL[72]='#e89d36';COL[73]='#7cb34e';COL[171]='#e3a23f';COL[189]='#ec8441';COL[187]='#e6edf4';COL[188]='#957967';
const QC_GLASS_PALETTE=[
 [38,405,'#e7edf4','White','Белый','Білий','Blanco'],
 [40,46,'#bc4544','Red','Красный','Червоний','Rojo'],
 [41,47,'#d4b63e','Yellow','Жёлтый','Жовтий','Amarillo'],
 [42,406,'#447dc7','Blue','Синий','Синій','Azul'],
 [120,140,'#343844','Black','Чёрный','Чорний','Negro'],
 [121,141,'#abadb0','Gray','Серый','Сірий','Gris'],
 [122,142,'#dd8646','Orange','Оранжевый','Помаранчевий','Naranja'],
 [123,143,'#66a04f','Green','Зелёный','Зелений','Verde'],
 [124,144,'#8259a3','Purple','Фиолетовый','Фіолетовий','Morado'],
 [125,145,'#cc79a6','Pink','Розовый','Рожевий','Rosa'],
 [126,146,'#825b49','Brown','Коричневый','Коричневий','Marrón'],
 [127,147,'#4a578c','Indigo','Индиго','Індиго','Índigo'],
 [128,148,'#8ac4e8','Light blue','Голубой','Блакитний','Celeste'],
 [129,149,'#565867','Dark gray','Тёмно-серый','Темно-сірий','Gris oscuro'],
 [130,150,'#9ec458','Lime','Лаймовый','Лаймовий','Verde lima'],
 [7,0,'#afd6ed','Clear','Прозрачный','Прозорий','Transparente']
];
for(const [i,[,,c]] of QC_GLASS_PALETTE.entries())for(let t=0;t<3;t++)COL[190+i*3+t]=c;
Object.assign(COL,{243:"#827d78",244:"#657256",245:"#696566",246:"#527842",255:"#8793a9"});
COL[251]="#28303e";COL[252]="#525969";COL[253]="#313746";
Object.assign(COL,{247:"#a26739",248:"#a3683a",249:"#343345",250:"#354746"});
COL[75]='#8b8d93';COL[256]='#4aa477';COL[257]='#56b8e9';
Object.assign(COL,{258:"#514035",259:"#ff7226",260:"#62dfff"});
// Bulk RGBA removes two Canvas draw calls and CSS color parsing per base pixel.
const basePixels=cx.createImageData(atlas.width,atlas.height),bytes=basePixels.data,codes=new Map();
function writeBase(tile,x,y,color,grainAlpha=0,grainValue=0){
 let rgba=codes.get(color);
 if(rgba===undefined){
  const raw=color.slice(1),hex=raw.length===3?Array.from(raw,n=>n+n).join('')+'ff':raw.length===6?raw+'ff':raw;
  rgba=parseInt(hex,16)>>>0;codes.set(color,rgba);
 }
 const baseAlpha=(rgba&255)/255,alpha=grainAlpha+baseAlpha*(1-grainAlpha),offset=(y*atlas.width+tile*16+x)*4;
 if(!alpha)return;
 const background=baseAlpha*(1-grainAlpha)/alpha,grain=grainValue*grainAlpha/alpha;
 bytes[offset]=(rgba>>>24)*background+grain;bytes[offset+1]=((rgba>>>16)&255)*background+grain;
 bytes[offset+2]=((rgba>>>8)&255)*background+grain;bytes[offset+3]=alpha*255;
}
COL.forEach((c,i)=>{for(let x=0;x<16;x++)for(let y=0;y<16;y++){
 let col=c;
 if(i===256||i===257){
  const copper=i===256;
  col=y<=1?(copper?'#b7ffd3':'#c6f5ff'):y<=4?
   (x%3===0?(copper?'#258956':'#2385c0'):(copper?'#68e699':'#5acdfa')):
   (x%2?(copper?'#ba704c':'#74574b'):(copper?'#90472f':'#543d36'));
 }
 if(i===246){
  const crown=((x-7.5)/7)**2+((y-8)/5)**2<1,stem=y>=9&&y<=15&&(x===7||x===8);
  const n=(x*19+y*13+x*y)%23;
  if(!stem&&(!crown||n<3))continue;
  col=stem&&!crown?'#79634a':n<7?'#345a39':n>16?'#7b9b52':c;
  for(const [a,b] of [[4,7],[8,4],[11,8],[8,10]]){
   const d=Math.abs(x-a)+Math.abs(y-b);
   if(d<2)col=d===0?'#fff0b6':x<a||y<b?'#e48cc0':'#b8549a';
  }
 }
 if(i===255){
  const s=(x*21+y*11+(x*y)%19)%23;
  col=s<4?'#69778e':s<10?'#a3aaba':s>19?'#bac0cc':c;
 }
 if(i>=243&&i<=245){
  const joint=y%5===0||(x+(y/5|0)*4)%8===0,grain=(x*17+y*11+x*y*3)%27;
  col=joint?'#4d4948':i===244&&grain<12?'#536a42':grain>22?'#a29b8d':grain<4?'#66615f':c;
  if(i===245&&(x===y-1&&y<8||x===y-2&&y>=8))col='#474345';
 }
 if(i===258){
  const wav=(x*9+y*13+(x*y)%27)%31,strand=(x+y*2)%9===0;
  col=strand?'#7b5c45':wav<6?'#302720':wav>22?'#665040':c;
 }
 if(i===259||i===260){
  const blue=i===260,edge=7+(y%5===0?1:0),depth=15-y;
  const neck=(x<5?4:x<9?9:13)+((x*5+y*7)%5);
  if(Math.abs(x-edge)>Math.min(7,2+Math.floor(y*.48))||depth>neck)continue;
  const inner=depth<6&&x>=4&&x<=11;
  col=blue?(inner?'#b5f6ff':depth>10?'#3484e9':'#45bbea'):(inner?'#ffe782':depth>10?'#c04421':'#ff7825');
 }
 if(i>=190&&i<238){
  const p=Math.floor((i-190)/3),kind=(i-190)%3,clear=p===QC_GLASS_PALETTE.length-1;
  const gleam=x>2&&x<13&&y>2&&y<13&&(x+y===10||x+y===13&&x<7);
  const border=x===0||y===0||x===15||y===15;
  if(kind===0&&clear&&!gleam)continue;
  if(kind===2&&clear&&!gleam&&!border)continue;
  const edgeTone=clear?'#d2effb':c;
  const alpha=kind===1||kind===2&&border?'db':gleam?(clear?'80':'8e'):(p===4||p===13?'66':'46');
  writeBase(i,x,y,(kind===1||kind===2&&border?edgeTone:gleam?'#f1faff':c)+alpha);continue;
 }
  if(i===35||i>=156&&i<=186){
   const seam=x===1||x===14||y===2||y===13,join=x===7||x===8;
   const tuck=i>=172&&y>=2&&y<=4;
   const stitch=seam&&(x+y)%3!==0,quilt=(x+2*y)%13===0&&!join;
   const tint=stitch?.69:tuck?1.24:quilt?1.13:join?.95:1;
   if(tint!==1){
    const hex=Number.parseInt(c.slice(1),16),channel=shift=>Math.round(Math.min(255,((hex>>shift)&255)*tint+(tuck?7:0)));
    col='#'+((channel(16)<<16)|(channel(8)<<8)|channel(0)).toString(16).padStart(6,'0');
   }
  }
 if(i>=149&&i<=154){
  const noise=(x*29+y*17+(x*y)%31)%19;
  if(i===149)col=noise<5?'#618043':noise>14?'#344d27':c;
  if(i===150)col=noise<5?'#96704c':noise>14?'#543724':c;
  if(i===154)col=y<4+(x*7%3)?(noise<7?'#536e37':'#405e2f'):(noise<5?'#977252':'#6f4d34');
  if(i===151){if(y<4||x<1||x>14||(x*7+y*3+x*y)%11<2)continue;col=([6,9,12,14].includes(y)&&noise<7)?'#bc2f42':noise<7?'#659247':'#426432'}
  if(i===152||i===153){
   const canopy=y>=4&&y<=8&&Math.abs(x-7.5)<=y-1.75,stem=y>=9&&y<=14&&x>=6&&x<=9;
   if(!canopy&&!stem)continue;
   col=stem?'#c4ad8e':i===152&&noise<5?'#f3e5bd':noise>14?(i===152?'#a02b29':'#513523'):c;
  }
 }
 if(i>=124&&i<=126){
  const facet=(x*11+y*7+(x*y)%17)%21;
  if(i===124)col=facet<6?'#bfb6aa':facet<11?'#f6efe6':c;
  else if(i===125)col=facet<5?'#49355f':facet>15?'#ac86ca':c;
  else if(facet<5||((x+y)%13===0))col=i===126&&facet===0?'#f5ddff':'#dec3f7';
  else if(facet>16)col='#694391';
 }
 if(i>=108&&i<=116){
  const grain=(x*29+y*71+x*y*11+(x>>2)*13+(y>>2)*7)%31,vein=(x*3+y*7+((x*y)>>1))%23<3;
  col=qcCaveColors[i-108][i===114?(grain<3?1:grain<12?2:0):vein||grain<6?1:grain>21?2:0];
  if((i===111||i===116)&&((x+y+((x>>2)&1)*3)%10===0))col=qcCaveColors[i-108][1];
 }
 if(i==1&&y<4+(x*7%3))col=COL[0];
 if((i==4||i==13||i==15)&&(y%4==3||(x+(y>>2)*5)%16==0))col=i==13?'#bfa87a':i==15?'#4c341e':'#7b5630';
 if(i==6&&(y%4==3||(x+(y>>2)%2*4)%8==0))col='#d6c9bb';
 if((i==9||i==14)&&x%4==0)col=i==14?'#362314':'#4b321c';
 if(i==11&&(x+y)%3==0)col='#1c1e22';
 if(i==12&&(y%4==1&&((x+(y>>2)*5)%9<3)))col='#3a3a3a';
 if(i==16&&((x+y)%4==0||x%5==0))col='#5c6066';
 if(i==17&&((x-5)**2+(y-5)**2<5||(x-11)**2+(y-11)**2<5))col='#222';

 if(i==20&&y>2&&y<13&&(x%3==0))col=x%6==0?'#c94a4a':'#4a8ac9';
 if(i==21&&y>5&&y<10)col='#eee';
 if(i==22&&(x%4==0||y%4==0))col='#5c3d22';
 if(i==23&&y>6&&y<13&&x>4&&x<11)col='#e86a24';
 if(i==25){if(x<6||x>9)continue;col=y<5?'#ffdf35':y<7?'#ff9b16':'#6b4a2b'}
 if(i==26&&(x+y)%4==0)col='#b5a324';
 if(i==28&&y%5==0)col='#b03028';
 if(i==35&&x>11)col='#eee';
  if(i===72){
   const p=(x*13+y*17+x*y)%27;
   col=x===1||y===1?'#ffd783':x===14||y===14?'#bb5529':p<5?'#f7ba52':p<13?'#df8d31':'#eea33c';
  }
  if(i===73){
   const p=(x*11+y*3+x*y)%22;
   col=x===1||y===1?'#baf18b':x===14||y===14?'#53873b':p<6?'#a6d873':p<14?'#83be52':'#93cf5d';
  }
  if(i===171){
   const vein=(x*19+y*11+(x*y)%15)%23;
   col=vein<4?'#74472c':vein<10?'#c78535':vein<18?'#f0bc59':'#ffeea0';
  }
  if(i===189){
   const pore=(x*7+y*17+(x*y)%11)%19;
   col=pore<5?'#a9402d':pore<12?'#ef7740':pore<17?'#ff9f49':'#ffcb74';
  }
  if(i===187)col=['#f5f8fc','#e3ecf4','#d4e1ed'][(x*3+y*7+x*y)%3];
  if(i===188)col=y<4+(x*7%4)?(y<3?'#eaf2f9':'#ccdde8'):(x+y)%4?'#96745d':'#876750';
  if(i===7&&!(x>1&&x<14&&y>1&&y<14&&(x+y===9||x+y===11)))continue;
  if(i===92&&!(x<2||x>13||y<2||y>13||x+y===9||x+y===11))continue;
  if(i===94||i===95){
   if(x===0||x===15||y===0||y===15)col='#55585b';
   if(x>3&&x<12&&y>3&&y<7)col='#3b3d40';
   if(x>3&&x<12&&y>8&&y<14)col=i===95?(y===13||(x*3+y)%7<2?'#ffd45b':'#ee7824'):'#25262a';
  }
 if(i==40&&y<4+(x*5%3))col='#f4f8ff';
 if(i==41&&(x*7+y*13)%5<2)col=(x+y)%2?'#98928d':'#bbb5ae';
 if((i==32||i==39)&&!(i==32?x%3!=1&&y>3+x*7%7:(x==7&&y>6)||(y>3&&y<14&&Math.abs(Math.abs(x-7.5)-(13-y)*.7)<.8)))continue;
 if(i==33||i==34){if((x-7.5)**2+(y-4)**2>9){if(x!=7||y<7)continue;col='#4ea83b'}}
 if((i===42||i===43)&&(x-7.5)**2+(y-6)**2*1.3>26+(x*3+y*5)%7){if((x!=7&&x!=8)||y<8)continue;col=i==43?'#edeae1':'#6b4a2b'}
 const edge=x<2||x>13||y<2||y>13;
 if(i==37&&((x+y)%11==0||(x-y+16)%13==0&&x>3&&x<12))col='#f0fbff';
 if(i==38){if(x%4==1)col='#2c6b28';if(x%4==3&&(y+x)%4==0)col='#f1edc4'}
 if(i==44){if(x==6||x==10||y==6||y==10)col='#6b4a2b';if(edge)col='#4c3019'}
 if(i==45){if(y<3||x%15==0)col='#4c3019';if(x>1&&x<7&&y>5&&y<9||x>8&&x<14&&y>4&&y<8)col='#c9ced4';if(x>10&&x<13&&y>7&&y<14||x>2&&x<5&&y>8&&y<12)col='#3b2412'}
 if(i==46){if(edge)col='#55595f';if(x>3&&x<12&&y>2&&y<6)col='#33363b';if(x>2&&x<13&&y>7&&y<14)col=y>10&&(x+y)%3?'#ff9a22':'#141414'}
 if(i==47&&(x==2||x==13||y==2||y==13))col='#55595f';
 if(i==48){if(x%4==0)col='#9e2a2a';if(y>3&&y<12)col='#f2eee4';if(y>5&&y<11&&((y==6&&(x>0&&x<4||x>11&&x<15))||x==2||x==13||x==6||x==9||x-6==y-7&&x<10))col='#222'}
 if(i==49){const d=(x-7.5)**2+(y-7.5)**2;if(d<20)col='#e8dcc0';if(d<3)col='#333'}
 if(i==50){if(![2,3,4,7,8,9,12,13,14].includes(x))continue;col=(y+(x/5|0))%5===0?'#b9dd78':x%5===2?'#5b963e':'#91c956'}
 if(i==10||i==40&&y>4){if((x*7+y*13+(x*y)%5)%9<2)continue;col=['#2f7a2b','#3d8a35','#52a343'][(x*3+y*5+(x*y)%7)%3]}
 if(i==51&&(x+((y>>2)&1))%5!=2)continue;
 if(i===53&&x%4===0)col='#4b3526';
 if(i===54&&(y%4===3||(x+(y>>2)*5)%16===0))col='#815737';
 if(i===56){if((x+Math.floor(y/3))%5>1)continue;col=(x+y)%4?'#477d34':'#77ab4e'}
 if(i>=79&&i<=82){
   const [,wood,ring,bark]=logEnds[i-79],r=Math.hypot((x-7.3)*1.04,(y-7.8)*.98)+.28*Math.sin((x-y)*.8);
   col=edge?bark:r<.85||r%2.55<.68?ring:wood;
  }
 if(i===59&&y<4+(x*7%3))col='#738a42';else if(i===59)col='#806348';
 if(i===60){
   const wave=Math.sin(x*Math.PI/8+Math.cos(y*Math.PI/8))*Math.cos(y*Math.PI/8-x*Math.PI/8);
   col=wave>.40?'#ffcf42':wave>.02?'#ff9823':wave<-.44?'#ca3414':'#f06014';
  }
  if(QC_DIM_PIXELS[i]){
  const pair=QC_DIM_PIXELS[i],n=(x*19+y*13+(x*y)%31)%29;
  if(i===240){
   const stalk=y>=8&&x>=7&&x<=8,cap=y>=3&&y<=8&&Math.pow((x-7.5)/6,2)+Math.pow((y-7)/4,2)<1.1;
   if(!stalk&&!cap)continue;
   if(stalk&&!cap){writeBase(i,x,y,'#633548');continue}
  }
  if(i===241){
   const stem=y>5&&x>=7&&x<=8,fork=y>=2&&y<=11&&(Math.abs(x-(7-(11-y)*.6))<1||Math.abs(x-(8+(11-y)*.68))<1&&y>4);
   if(!stem&&!fork)continue;
  }
  if([107,135,136,137].includes(i)&&((y>=6&&(x<6||x>9))||(y<6&&Math.abs(x-7.5)>4-y/5)))continue;
  if((i===139&&n<4)||([104,105].includes(i)&&n===0))continue;
  const band=i===130||i===134||i===133?Math.sin((x+y)*.7)+Math.cos((x-y)*.35)>.35:
    [102,103,138].includes(i)?(x+(y>>3))%5<2:[140,142,145,146,147].includes(i)?y%4===0||(x+((y>>2)%2)*3)%7===0:
    i===131||i===132?x>2&&x<13&&y>3&&y<13:n>18;
  col=band?pair[1]:pair[0];
 }
 if(i>=85&&i<=90){
   const t=(i-85)%3,k=(x*17+y*13+(x*y)%17+t*5)%19;
   if(k<(t===0?5:t===1?4:3)||(t===1&&(x+2*y)%13===0))continue;
   col=leafPalettes[i-85][(k+(t===1?y>>2:x>>2))%3];
  }
  if(i===91)col=['#f7f7f7','#ededed','#e2e2e2'][(x*3+y*5+(x*y)%7)%3];
  if(i===83||i===84){
   const straw=['#b38a31','#d4aa43','#ebc764','#f3d47a','#c59a36'];
   const n=i===83?x:y;
   col=straw[(n*7+((i===83?y:x)+(n%3)*3)/5|0)%5];
   if(i===83&&(y===4||y===11))col=(x%3===0?'#a65a36':'#89482c');
   if(i===84&&(x===4||x===11))col=(y%3===0?'#a65a36':'#89482c');
  }
 if(i===55&&((x+y)%7===0))col='#58a737';
 if(i===76){col=['#fbfdff','#eaf2fa','#dce8f3'][(x*3+y*5+(x*y)%7)%3]}
 if(i===77){if((x*7+y*13+(x*y)%5)%9<2)continue;col=['#e8f0f3','#c5d4d9','#f6fafc','#acbec3'][(x*3+y*5+(x*y)%7)%4]}
 if(i===78){col=y<4+(x*7%3)?'#71c84a':'#8a5f3c';}

 if(i==52){if(y>9&&x>3&&x<12&&!(y==15&&(x==4||x==11)))col='#b9c2cc';else if((x==7||x==8)&&y<=9)col='#8a5f3c';else continue}
 if(i===117||i===118||i===119||i===120){
  const rim=x===0||x===15||y===0||y===15,band=(y%3===0);
  if(rim)col='#50301f';else if(band)col='#825136';
  if(i===118&&x>=3&&x<=12&&y>=3&&y<=12)col=(x+y)%2?'#3d3038':'#4d3a42';
  if(i===118&&x>6&&x<9&&y>6&&y<9)col='#dfac52';
  if(i===120&&x>=2&&x<=13&&y>=2&&y<=13)col=((x-7.5)**2+(y-7.5)**2)<32?'#252438':'#836350';
  if(i===120&&x>=7&&x<=8&&y>=7&&y<=8)col='#ffe293';
 }
 if(i===121||i===122){
  const edge=x===4||x===11||y%10===0||y%10===9;
  col=edge?'#404a59':i===121?(x%2?'#ffe583':'#ffab38'):(x%2?'#a9f8fa':'#58c7f7');
 }
 if(i===123)col=(x===4||x===11||y===4||y===11)?'#2c3340':'#687982';

 if(i>=247&&i<=250){
  const ender=i>=249,side=i%2===0;
  const grain=side?(y%5===0||(x+y*2)%21===0):(x%6===2||(x*3+y)%19===0);
  if(ender)col=grain?'#485b64':side?'#353448':'#4b445c';
  else col=grain?'#986636':side?'#b78246':'#c69353';
 }
 if(i===75){
  const rim=x<=1||x>=14||y<=1||y>=14,pitch=(x*31+y*19+(x*y)%23)%17;
  const rivet=(x===2||x===13)&&(y===2||y===13);
  col=rivet?'#c7cbcf':rim?'#666970':pitch<3?'#93969d':pitch>14?'#aeb1b8':c;
 }
 const grain=random()<.5?0:255;
 writeBase(i,x,y,col,random()*(i==5?.05:.13),grain);
}});
cx.putImageData(basePixels,0,0);
// Each ore keeps the same stone grain, with independently placed mineral facets.
const qcOreTiles=[
 [18,['#68727e','#aebdc9','#dce5ea','#ffffff'],[[1,2],[8,1],[5,6],[11,8],[2,11],[8,12]]],
 [19,['#985606','#e99d05','#ffdb13','#fff792'],[[3,1],[10,3],[1,7],[7,7],[5,12],[12,11]]],
 [261,['#134692','#097adb','#27cff9','#acffff'],[[2,2],[7,4],[12,1],[1,9],[6,12],[11,9]]],
 [263,['#00513e','#008754','#0bdd79','#95ffbf'],[[2,1],[10,2],[6,6],[1,9],[10,10],[5,12]]],
 [262,['#882f20','#d14822','#ff772e','#ffb16a'],[[1,4],[5,1],[11,2],[8,7],[3,10],[11,12]]]
];
for(const [tile,palette,clusters] of qcOreTiles){
 COL[tile]=COL[3];
 cx.drawImage(atlas,3*16,0,16,16,tile*16,0,16,16);
 clusters.forEach(([a,b],j)=>{
  const mask=['.32.','3221','.110'];
  mask.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(v==='.'||j%2&&x===3)return;
   cx.fillStyle=palette[v];cx.fillRect(tile*16+a+x,b+y,1,1);
  }));
 });
}
COL[264]='#10bc70';
for(let x=0;x<16;x++)for(let y=0;y<16;y++){
 const rim=Math.min(x,y,15-x,15-y);
 cx.fillStyle=rim===0?'#075b48':rim===1?(x===1||y===1?'#86ffc4':'#008054'):
  rim===2?'#0a995d':x+y<12?'#43ec99':x+y<15?'#20d886':x+y<20?'#10bc70':'#0baa68';
 cx.fillRect(264*16+x,y,1,1);
}
// Brushed iron and faceted diamond storage blocks.
for(const [tile,p] of [
 [265,['#77828e','#a7b2bd','#c6cfd5','#d9e0e4','#eef3f6','#ffffff']],
 [266,['#10568c','#117eaf','#16afd8','#33dcf2','#83f5ff','#e0ffff']],
 [242,['#784109','#af710c','#d79713','#f5c534','#ffe477','#fff6bf']]
]){
 COL[tile]=p[3];
 for(let x=0;x<16;x++)for(let y=0;y<16;y++){
  const edge=Math.min(x,y,15-x,15-y),sum=x+y;
  const shade=edge===0?0:edge===1?(x===1||y===1?5:1):
   tile===265?((y===5||y===10)?2:(x*7+y*3)%17<3?4:3):
   edge===2?2:sum<10?4:sum<13?5:sum<18?3:sum===18?4:2;
  cx.fillStyle=p[shade];cx.fillRect(tile*16+x,y,1,1);
 }
}
COL[267]='#266449';
for(let y=1;y<16;y++)for(let x=1;x<15;x++){
 const d=Math.abs(x-7.5),r=y<5?y*.72:y<9?(y-3)*.83:y<13?(y-6)*.89:0;
 if(d>r&&d>1)continue;
 cx.fillStyle=y>=12?(x===7?'#a67640':'#614128'):d>r-.9?'#173f38':(x+y)%4?'#276749':'#69a472';
 cx.fillRect(267*16+x,y,1,1);
}
for(const [i,rock] of QC_ROCKS.entries()){
 const tile=268+i;COL[tile]=rock[5];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const n=(x*17+y*43+x*y*13+(x>>1)*29+(y>>1)*37+i*19)%53;
  cx.fillStyle=rock[n<9?6:n>42?7:5];cx.fillRect(tile*16+x,y,1,1);
 }
}
// Netherrack, not Overworld stone, under the gold flecks.
COL[QC_EXTRA_MOB_TILES]='#893836';
cx.drawImage(atlas,98*16,0,16,16,QC_EXTRA_MOB_TILES*16,0,16,16);
for(const [a,b] of [[2,5],[9,2],[11,10],[6,12],[4,8],[13,5]]){
 for(const [dx,dy,col] of [[0,0,'#ffca4c'],[1,0,'#ffd867'],[1,1,'#b5761e'],[0,-1,'#82531d']]){
  cx.fillStyle=col;cx.fillRect(QC_EXTRA_MOB_TILES*16+a+dx,b+dy,1,1);
 }
}
COL[QC_EXTRA_MOB_TILES+1]='#b66fac';
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 const d=Math.hypot((x-7.5)*.86,y-5.8),stem=y>=8&&Math.abs(x-7.5)<1.5;
 if(d>4.8&&!stem)continue;
 cx.fillStyle=d<2.4?'#f1b2dd':stem?'#78417f':d>3.8?'#824680':'#c776b6';
 cx.fillRect((QC_EXTRA_MOB_TILES+1)*16+x,y,1,1);
}

return {colors:COL,glassPalette:QC_GLASS_PALETTE};
}
function paintWoodEnd(cx,tile,colors,plank,phase=null){
 const x0=tile*16;
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const seam=plank&&(y===3||y===8||y===12);
  const dx=x-7.2,dy=y-7.7;
  const r=Math.hypot(dx*1.02,dy*.94)+.25*Math.sin(dx*.83+dy*.49);
  const ring=(Math.floor(r*1.27)&1)===0,edge=x===0||y===0||x===15||y===15;
  let c=seam?0:edge&&!plank?0:r<1.35?4:ring?3:2;
  if(!seam&&plank&&(y===4||y===9||y===13)&&((x+y)%3))c=Math.min(4,c+1);
  if(!seam&&!edge&&phase!==null&&ring&&r<7.6){
   const glow=Math.sin(dx*.49-dy*.27-phase)+.29*Math.cos(r*1.44+phase*.63);
   if(glow>1.04)c=Math.min(5,c+1);
  }
  cx.fillStyle=colors[c];cx.fillRect(x0+x,y,1,1);
 }
}

function accepts(data,width=WIDTH,height=HEIGHT){
return !!(data&&data.version===VERSION&&data.width===width&&data.height===height&&data.pixels instanceof ArrayBuffer&&data.pixels.byteLength===width*height*4&&Array.isArray(data.palette?.colors)&&data.palette.colors.length>=QC_EXTRA_MOB_TILES+2&&Array.isArray(data.palette.glassPalette)&&data.palette.glassPalette.length===16);
}
function createTileRegistry(maxTiles){
 const owners=new Map(),issues=[];
 const valid=tile=>Number.isInteger(tile)&&tile>=0&&tile<maxTiles;
 function claim(tile,owner,occupied=false){
  const previous=owners.get(tile);
  if(!valid(tile)||occupied||previous&&previous!==owner){
   issues.push({tile,owner,previous:previous??null,reason:!valid(tile)?"invalid-tile":occupied?"already-painted":"duplicate-owner"});
   return false;
  }
  owners.set(tile,owner);return true;
 }
 function inspect(blocks,extra=[]){
  const invalid=[];
  for(const [id,faces] of Object.entries(blocks)){
   if(!Array.isArray(faces)||faces.length!==3)invalid.push({id,faces});
   else for(const [face,tile] of faces.entries())if(!valid(tile))invalid.push({id,face,tile});
  }
  for(const [id,tile] of extra)if(!valid(tile))invalid.push({id,face:"front",tile});
  return {claims:[...owners],collisions:issues.slice(),invalid};
 }
 return Object.freeze({claim,inspect});
}
scope.QCAtlas=Object.freeze({version:VERSION,createTileRegistry,width:WIDTH,height:HEIGHT,rocks:QC_ROCKS,stoneBases:QC_STONE_BASES,extraMobTiles:QC_EXTRA_MOB_TILES,drawBase,paintWoodEnd,accepts});
})(globalThis);
