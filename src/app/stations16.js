/* Qubecraft 1.6 workstations and bounded, inventory-backed survey maps. */
const QC16_SMITH=12600,QC16_FLETCH=12601,QC16_CARTO=12602,QC16_TEMPLATE=12603,QC16_EMPTY_MAP=12604,QC16_MAP=12605;
const QC_GRINDSTONE=13240;
const QC16_MAP_COLORS=['#cdbc86','#497aaf','#65944b','#92938a','#aa895a','#e8edf0','#633d48','#936cb1','#315978','#b65225','#93ab87','#494b48','#7fa65a','#2c613d','#718cb0','#d4aa68'];
const QC16_STATION_LABELS=[
 [QC_GRINDSTONE,['Grindstone','Точило','Точило','Afiladora']],
 [QC16_SMITH,['Smithing Table','Кузнечный стол','Ковальський стіл','Mesa de herrería']],
 [QC16_FLETCH,['Fletching Table','Стол лучника','Стіл лучника','Mesa de flechas']],
 [QC16_CARTO,['Cartography Table','Стол картографа','Стіл картографа','Mesa de cartografía']],
 [QC16_TEMPLATE,['Netherite Upgrade Template','Незеритовый шаблон','Незеритовий шаблон','Plantilla de netherita']],
 [QC16_EMPTY_MAP,['Blank Map','Пустая карта','Порожня карта','Mapa en blanco']],
 [QC16_MAP,['Survey Map','Карта местности','Карта місцевості','Mapa topográfico']]
];
const qc16Stations=new Set([QC16_SMITH,QC16_FLETCH,QC16_CARTO,QC_GRINDSTONE]);
function qc16StationInit(){
 for(const [i,id] of [...qc16Stations].entries()){
  if(id===QC_GRINDSTONE)continue;
  const top=2*TILES+24+i*2,side=top+1;T[id]=[top,side,T[4][2]];
  for(const tile of [top,side]){
   qcAtlasClaim(tile,'stations16/'+id);
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const edge=x<2||x>13||y<2||y>13,noise=(x*19+y*31+x*y*5)%19;
    const base=i===0?['#272c37','#39404c','#505b68','#25282f']:i===1?['#9c744b','#b38a54','#c2965f','#785331']:['#68462f','#846043','#996d46','#563924'];
    let color=edge?base[3]:base[noise>15?2:noise<3?0:1];
    if(tile===top&&i===0&&x>=4&&x<=11&&y>=5&&y<=10)color=y===5||x===4?'#b2b9c1':y===10||x===11?'#5a626e':'#777f8b';
    if(tile===top&&i===1&&y===x&&x>=4&&x<=11)color=x===4||x===11?'#e7ddc4':'#623d2b';
    if(tile===top&&i===2&&x>=3&&x<=12&&y>=3&&y<=12)color=x===3||y===12?'#b69359':(x+2*y)%9>4?'#c9bd81':'#ddd0a1';
    if(tile===side&&y>4&&y<12&&x>3&&x<12)color=x===4||x===11||y===5||y===11?base[0]:((i===0&&y===8)||(i===1&&y===9)||(i===2&&x>=7&&x<=8))?'#c9b174':base[2];
    cx.fillStyle=color;cx.fillRect(qcAtlasTileX(tile)+x,qcAtlasPixelY(tile)+y,1,1);
   }
  }
 }
 const stone=T[3][1],wood=T[4][1];T[QC_GRINDSTONE]=[stone,stone,wood];SHAPED.add(QC_GRINDSTONE);QC_PICK_BLOCKS.add(QC_GRINDSTONE);
 qcForgeParts.set(QC_GRINDSTONE,[
  [1.5,0,5,4.5,11,11,wood],[11.5,0,5,14.5,11,11,wood],
  [3.5,8.2,6.6,5,11.2,9.4,QF_ANVIL_SIDE],[11,8.2,6.6,12.5,11.2,9.4,QF_ANVIL_SIDE],
  [5,4,6,11,5.4,10,stone],[5,5.4,4.2,11,7.4,11.8,stone],[5,7.4,3.3,11,12.4,12.7,stone],
  [5,12.4,4.2,11,14.2,11.8,stone],[5,14.2,6,11,15.6,10,stone]
 ]);
 qcGrindstoneInitMounts(wood);
 tex.needsUpdate=true;
 for(const [id,names] of QC16_STATION_LABELS){
  if(!qc16Stations.has(id))ITEM_EMOJI[id]=id===QC16_TEMPLATE?'◆':'▧';
  qcNameItem(id,names);
 }
}
function qc16PaintStationItem(c,id){
 if(id!==QC16_TEMPLATE&&id!==QC16_EMPTY_MAP&&id!==QC16_MAP)return false;
 const p=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 p(4,6,23,21,'#523a2c');p(6,4,20,21,id===QC16_TEMPLATE?'#473348':'#b89259');p(7,6,17,17,id===QC16_TEMPLATE?'#82709b':'#f0d99e');
 if(id===QC16_TEMPLATE){p(12,8,7,12,'#30283e');p(10,11,11,6,'#30283e');p(13,12,5,4,'#c3a6d5');}
 if(id===QC16_MAP){p(9,10,12,9,'#8ca754');p(10,12,9,3,'#5892ae');p(12,10,2,8,'#beaa73');}
 return true;
}
const qcGrindstoneSupportOffsets=[[0,-1,0],[-1,0,0],[1,0,0],[0,0,-1],[0,0,1],[0,1,0]];
const qcGrindstoneModels=[];
function qcGrindstoneInitMounts(wood){
 const floor=qcForgeParts.get(QC_GRINDSTONE);qcGrindstoneModels[0]=floor;
 // Wall brackets bolt the two axle supports to the supporting face.
 const wall=[[1.5,7,0,4.5,13,2,wood],[11.5,7,0,14.5,13,2,wood],
  [1.5,8.2,2,4.5,11.2,10,wood],[11.5,8.2,2,14.5,11.2,10,wood],...floor.slice(2)];
 for(let mount=1;mount<=4;mount++){
  const turn=[0,3,1,0,2][mount];
  qcGrindstoneModels[mount]=wall.map(([x,y,z,X,Y,Z,tile])=>{
   for(let i=0;i<turn;i++)[x,z,X,Z]=[16-Z,x,16-z,X];
   return [x,y,z,X,Y,Z,tile];
  });
 }
 qcGrindstoneModels[5]=floor.map(([x,y,z,X,Y,Z,tile])=>[x,16-Y,z,X,16-y,Z,tile]);
}
function qcGrindstoneSupport(id){return !!id&&!soft(id)&&!SHAPED.has(id)&&!isLeaf(id)}
function qcGrindstonePlacement(pos,hit){
 if(!qcGrindstoneSupport(get(...hit.c)))return -1;
 return qcGrindstoneSupportOffsets.findIndex(offset=>offset.every((value,i)=>value===hit.c[i]-pos[i]));
}
function qcGrindstoneSupportChanged(x,y,z,was,id){
 if(!qcGrindstoneSupport(was)||qcGrindstoneSupport(id)||qc15Guest())return;
 for(let mount=0;mount<qcGrindstoneSupportOffsets.length;mount++){
  const [dx,dy,dz]=qcGrindstoneSupportOffsets[mount],a=x-dx,b=y-dy,c=z-dz;
  if(get(a,b,c)!==QC_GRINDSTONE||qcTorchMount(a,b,c)!==mount)continue;
  setBlock(a,b,c,0,true);
  if(gameMode==='survival')spawnDrop(a+.5,b+.3,c+.5,QC_GRINDSTONE);
 }
}
function qc16StationRecipes(){
 return [[QC_GRINDSTONE,[[57,2],[9013,1],[4,2]]],[QC16_SMITH,[[4,4],[31,2]]],[QC16_FLETCH,[[4,4],[98,2]]],[QC16_CARTO,[[4,4],[QC_PAPER,2]]],
  [QC16_TEMPLATE,[[QC16_TEMPLATE,1],[89,7],[199,1]],2],[QC16_EMPTY_MAP,[[QC_PAPER,8],[QC_COMPASS,1]]]].map(([out,req,n])=>({out,req,n:n??1}));
}
function qc16TemplateLoot(info,slots,key){
 if(!['bastion','fortress'].includes(info.kind))return;
 const free=slots.findIndex(v=>!v);
 if(free<0)return;
 const [x,y,z]=qcChestPos(key);
 if(info.kind==='bastion'||qcCaveRandom(x,y+971,z)<.25)slots[free]=[QC16_TEMPLATE,1];
}
function qc16UpgradeResult(id){
 const armor=QC_DIAMOND_ARMOR.indexOf(id);
 if(armor>=0)return QC_NETHERITE_ARMOR[armor];
 for(const ids of Object.values(QC_TOOL_IDS))if(ids[4]===id)return ids[5];
 return 0;
}
function qc16MapNormalize(item){
 const a=item?.qcMap;
 if(!a||!Number.isInteger(a.x)||!Number.isInteger(a.z)||!Number.isInteger(a.w)||!Number.isInteger(a.h)||a.x<0||a.z<0||a.x>4096||a.z>4096||a.w<16||a.w>128||a.h<16||a.h>128||
   !['overworld','nether','end','sift'].includes(a.dim)||!Number.isSafeInteger(a.seed)||typeof a.cells!=='string'||!(/^[0-9a-f]{256}$/).test(a.cells))return null;
 return {qcMap:{x:a.x,z:a.z,w:a.w,h:a.h,dim:a.dim,seed:a.seed,cells:a.cells}};
}
function qc16MapWear(raw,n){
 const out=Array.isArray(raw)?raw.slice(0,n).map(qc16MapNormalize):[];
 while(out.length&&out.at(-1)===null)out.pop();
 return out;
}
function qc16MapPixel(id,rise,depth){
 if(isWater(id))return id===210?14:depth>=5?8:1;
 if(isLava(id))return 9;
 if(id===5||id===QC_SANDSTONE||id===QC_SMOOTH_SANDSTONE)return 15;
 if(id===56||id===QC_POWDER_SNOW||id===55||isSnowLayer(id))return 5;
 if(LEAF_SET.has(id))return 13;
 if(qcDimName==='sift'){
  if(id===209)return rise<0?6:7;
  if(id===230||id===250)return rise<0?7:10;
 }
 if(id===1||id===106)return rise<0?2:12;
 if(id===2||id===4||id===8)return 4;
 if(qcDimName==='nether')return rise<0?11:6;
 if(id===207)return 15;
 if(id===31||id===3||id===23)return rise<0?11:3;
 return 11;
}
function qc16MapColumn(x,z){
 let y=H-1; // H is the exclusive top Y, not the height measured from MIN_Y.
 // In the Nether, survey the interior below the roof rather than the roof itself.
 if(qcDimName==='nether'){
  while(y>MIN_Y&&get(x,y,z)===0)y--;
  while(y>MIN_Y&&get(x,y,z)!==0)y--;
 }
 for(;y>=MIN_Y;y--){
  const id=get(x,y,z);
  if(!id||qcIsTorch(id)||PLANT.has(id)&&!LEAF_SET.has(id))continue;
  let depth=0;
  if(isWater(id))while(depth<5&&y-depth>=MIN_Y&&isWater(get(x,y-depth,z)))depth++;
  return {id,y,depth};
 }
 return {id:0,y:MIN_Y,depth:0};
}
function qc16CaptureMap(){
 const w=Math.min(N,32),h=w,x=Math.max(0,Math.min(N-w,Math.floor(P.x/w)*w)),z=Math.max(0,Math.min(N-h,Math.floor(P.z/h)*h));
 const sample=(u,v)=>qc16MapColumn(Math.max(0,Math.min(N-1,x+Math.floor((u+.5)*w/16))),Math.max(0,Math.min(N-1,z+Math.floor((v+.5)*h/16))));
 let cells='';
 const previous=Array.from({length:16},(_,u)=>sample(u,-1).y);
 for(let v=0;v<16;v++)for(let u=0;u<16;u++){
  const {id,y,depth}=sample(u,v);
  cells+=(id?qc16MapPixel(id,y-previous[u],depth):0).toString(16);
  previous[u]=y;
 }
 return {qcMap:{x,z,w,h,dim:qcDimName,seed,cells}};
}
function qc16SurveyStack(index){
 if(!qcStackList(QC16_MAP)[index])return null;
 const known=qcInvWear[QC16_MAP]?.[index];
 if(known?.qcMap)return known;
 // Older Creative inventory entries could contain an unsurveyed map.
 // Only the player simulator can persist its first survey.
 if(typeof qc15Guest==='function'&&qc15Guest()&&!(typeof qc15Remote==='function'&&qc15Remote()))return null;
 const map=qc16CaptureMap(),rows=qcInvWear[QC16_MAP]||=[];
 while(rows.length<index)rows.push(null);
 rows[index]=map;dirty=true;return map;
}
function qc16MergeMaps(left,right){
 const a=qc16MapNormalize(left)?.qcMap,b=qc16MapNormalize(right)?.qcMap;
 if(!a||!b||a.dim!==b.dim||a.seed!==b.seed)return null;
 const x=Math.min(a.x,b.x),z=Math.min(a.z,b.z),w=Math.max(a.x+a.w,b.x+b.w)-x,h=Math.max(a.z+a.h,b.z+b.h)-z;
 if(w>128||h>128||a.x>b.x+b.w||b.x>a.x+a.w||a.z>b.z+b.h||b.z>a.z+a.h)return null;
 const sample=(q,px,pz)=>px>=q.x&&px<q.x+q.w&&pz>=q.z&&pz<q.z+q.h?q.cells[Math.floor((pz-q.z)*16/q.h)*16+Math.floor((px-q.x)*16/q.w)]:null;
 let cells='';
 for(let v=0;v<16;v++)for(let u=0;u<16;u++)cells+=sample(a,x+(u+.5)*w/16,z+(v+.5)*h/16)??sample(b,x+(u+.5)*w/16,z+(v+.5)*h/16)??'0';
 return {qcMap:{x,z,w,h,dim:a.dim,seed:a.seed,cells}};
}
function qc16MapCanvas(raw){
 const q=qc16MapNormalize(raw)?.qcMap;if(!q)return null;
 const c=document.createElement('canvas');c.width=c.height=36;
 const ctx=c.getContext('2d');ctx.fillStyle='#623f27';ctx.fillRect(0,0,36,36);ctx.fillStyle='#dcc893';ctx.fillRect(1,1,34,34);
 for(let v=0;v<16;v++)for(let u=0;u<16;u++){
  ctx.fillStyle=QC16_MAP_COLORS[parseInt(q.cells[v*16+u],16)];ctx.fillRect(2+u*2,2+v*2,2,2);
 }
 return c;
}
function qc16MapTexture(raw){
 const canvas=qc16MapCanvas(raw);if(!canvas)return null;
 const t=new THREE.CanvasTexture(canvas);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;
 return t;
}
function qc16StationSpend(id,count){
 while(count>0){const n=Math.min(count,qcStackList(id)[0]??0);if(!n)return false;qcTakeInvStack(id,0,n);count-=n;}
 return true;
}
function qcGrindstonePlan(d){
 const {first:id,index,other}=d;
 if(!Number.isInteger(id)||!Number.isInteger(index)||index<0||!qcStackList(id)[index])return null;
 const max=qcGearMax(id),row=qcInvWear[id]?.[qcStackOffset(id,index)];
 if(other==null){
  if(QC_ENCHANT_BOOKS.has(id))return {out:QC_PLAIN_BOOK,wear:[]};
  if(!max||!Object.keys(qcStoredEnchantments(row)).length)return null;
  return {out:id,wear:[qcDyedWear(id,row,qcWearValue(id,row),{})]};
 }
 if(!max||!Number.isInteger(other)||other<0||other===index||!qcStackList(id)[other])return null;
 const a=qcWearValue(id,row),b=qcWearValue(id,qcInvWear[id]?.[qcStackOffset(id,other)]);
 if(a>=max||b>=max)return null;
 const n=Math.min(max,a+b+Math.floor(max*.05));
 return {out:id,wear:[qcDyedWear(id,row,n,{})]};
}
function qc16StationCommit(station,d){
 if(!qc16Stations.has(station)||!d||gameMode==='spectator'||qcAdventure)return false;
 if(station===QC16_SMITH){
  const id=d.first,index=d.index,out=qc16UpgradeResult(id);
  if(!out||!Number.isInteger(index)||index<0||!qcStackList(id)[index]||!(P.inv[QC16_TEMPLATE]>0)||!(P.inv[QC_NETHERITE_INGOT]>0))return false;
  const [wear]=qcTakeInvStack(id,index,1);
  qc16StationSpend(QC16_TEMPLATE,1);qc16StationSpend(QC_NETHERITE_INGOT,1);
  const remaining=Math.max(1,qcGearMax(out)-(qcGearMax(id)-qcWearValue(id,wear)));
  giveToHotbar(out,1,[qcDyedWear(out,wear,remaining,qcStoredEnchantments(wear))]);
 }else if(station===QC16_CARTO){
  const {index,other}=d;
  if(!Number.isInteger(index)||!Number.isInteger(other)||index<0||other<0||index===other||!qcStackList(QC16_MAP)[index]||!qcStackList(QC16_MAP)[other])return false;
  const merged=qc16MergeMaps(qcInvWear[QC16_MAP]?.[index],qcInvWear[QC16_MAP]?.[other]);if(!merged)return false;
  qcTakeInvStack(QC16_MAP,Math.max(index,other),1);qcTakeInvStack(QC16_MAP,Math.min(index,other),1);
  giveToHotbar(QC16_MAP,1,[merged]);
 }else if(station===QC_GRINDSTONE){
  const plan=qcGrindstonePlan(d);if(!plan)return false;
  if(d.other==null)qcTakeInvStack(d.first,d.index,1);
  else{qcTakeInvStack(d.first,Math.max(d.index,d.other),1);qcTakeInvStack(d.first,Math.min(d.index,d.other),1);}
  giveToHotbar(plan.out,1,plan.wear);
 }else{
  const recipe=qc16StationFletchRecipes().find(r=>r.out===d.first);
  if(!recipe||recipe.req.some(([id,n])=>(P.inv[id]||0)<n))return false;
  for(const [id,n] of recipe.req)qc16StationSpend(id,n);
  giveToHotbar(recipe.out,recipe.n);if(recipe.returns)giveToHotbar(...recipe.returns);
 }
 dirty=true;renderBar();sfx('plc');if(!(typeof qc15Remote==='function'&&qc15Remote()))save();return true;
}
function qc16StationFletchRecipes(){return typeof qc16FletchingRecipes==='function'?qc16FletchingRecipes():[]}
function qc16StationInteract(station,held){
 if(qc16Stations.has(station)&&!sneakDown()){
  if(!(typeof qc15Remote==='function'&&qc15Remote()))qc16StationScreen(station);
  return true;
 }
 if(held===QC16_EMPTY_MAP&&P.inv[held]>0){
  if(gameMode!=='creative'&&gameMode!=='survival')return true;
  const wear=qc16CaptureMap();
  if(gameMode==='survival')qcTakeInvStack(held,qcHeldStack(held),1);
  giveToHotbar(QC16_MAP,1,[wear]);dirty=true;sfx('plc');return true;
 }
 if(held===QC16_MAP&&P.inv[held]>0){
  const map=qc16MapNormalize(qc16SurveyStack(qcHeldStack(held)));
  if(map&&!(typeof qc15Remote==='function'&&qc15Remote()))qc16StationScreen(QC16_MAP,map);
  return true;
 }
 return false;
}
function qc16StationScreen(station,map=null){
 if(qcTableDialog)return;
 const lang=(en,ru,uk,es)=>qc13Text(en,ru,uk,es),name=id=>tr().items[id]??String(id);
 const cover=document.createElement('div');cover.id='qc16-station';cover.setAttribute('role','dialog');cover.setAttribute('aria-modal','true');cover.setAttribute('aria-label',name(station));
 cover.style.cssText='position:fixed;inset:0;z-index:9999;background:#10131fcd;display:grid;place-items:center;box-sizing:border-box;padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));touch-action:auto';
 const pane=document.createElement('div');pane.style.cssText='display:grid;gap:10px;width:min(420px,100%);box-sizing:border-box;max-height:calc(100dvh - 30px);overflow:auto;touch-action:pan-y;background:#222638;border:1px solid #8493ae;border-radius:14px;padding:18px;color:white';
 const title=document.createElement('strong');title.textContent=name(station);pane.append(title);
 const option=(select,value,label)=>select.add(new Option(label,value));
 const select=document.createElement('select'),other=document.createElement('select'),commit=document.createElement('button'),status=document.createElement('small'),close=document.createElement('button');
 select.style.cssText=other.style.cssText='min-width:0;padding:8px;touch-action:auto';status.setAttribute('role','status');
 close.textContent=lang('Close','Закрыть','Закрити','Cerrar');close.onclick=()=>{cover.remove();qcTableDialog=null;resetControls();playing=true;lock()};
 const rows=qcStackInventoryRows();let refreshGrind=null;
 if(map){
  const c=qc16MapCanvas(map);if(c){c.style.cssText='width:min(270px,100%);margin:auto;image-rendering:pixelated';pane.append(c)}
  const {x,z,w,h,dim}=map.qcMap;status.textContent=dim+' · '+x+', '+z+' · '+w+' × '+h;
 }else{
  if(station===QC16_SMITH){
   select.setAttribute('aria-label',lang('Diamond gear','Алмазное снаряжение','Алмазне спорядження','Equipo de diamante'));
   for(const [id,i] of rows.filter(([id])=>qc16UpgradeResult(id)))option(select,id+':'+i,name(id)+' #'+(i+1));
   status.textContent=name(QC16_TEMPLATE)+' ×1 + '+name(QC_NETHERITE_INGOT)+' ×1';
  }else if(station===QC16_CARTO){
   select.setAttribute('aria-label',lang('First map','Первая карта','Перша мапа','Primer mapa'));
   other.setAttribute('aria-label',lang('Second map','Вторая карта','Друга мапа','Segundo mapa'));
   for(const [,i] of rows.filter(([id])=>id===QC16_MAP)){
    const q=qcInvWear[QC16_MAP]?.[i]?.qcMap;if(!q)continue;const label='#'+(i+1)+' · '+q.x+', '+q.z+' · '+q.w+' × '+q.h;
    option(select,i,label);option(other,i,label);
   }
   if(other.options.length>1)other.selectedIndex=1;
   status.textContent=lang('Combine nearby maps from the same world and dimension.','Объедини соседние карты одного мира и измерения.','Об’єднай сусідні карти одного світу та виміру.','Une mapas cercanos del mismo mundo y dimensión.');
  }else if(station===QC_GRINDSTONE){
   select.setAttribute('aria-label',lang('First item','Первый предмет','Перший предмет','Primer objeto'));
   other.setAttribute('aria-label',lang('Identical damaged item','Такой же повреждённый предмет','Такий самий пошкоджений предмет','Objeto dañado idéntico'));
   const label=(id,i)=>name(id)+' #'+(i+1)+(qcGearMax(id)?' \u00b7 '+qcWearValue(id,qcInvWear[id]?.[qcStackOffset(id,i)])+'/'+qcGearMax(id):'');
   for(const [id,i] of rows.filter(([id])=>qcGearMax(id)||QC_ENCHANT_BOOKS.has(id)))option(select,id+':'+i,label(id,i));
   const preview=()=>{
    const [first,index]=select.value.split(':').map(Number),plan=qcGrindstonePlan({first,index,other:other.value===''?null:Number(other.value)});
    commit.disabled=!plan;
    status.textContent=plan?name(plan.out)+(qcGearMax(plan.out)?' \u00b7 '+qcWearValue(plan.out,plan.wear[0])+'/'+qcGearMax(plan.out):''):lang('Select enchanted gear or two identical damaged items.','Выбери зачарованный предмет или два одинаковых повреждённых.','Вибери зачарований предмет або два однакові пошкоджені.','Selecciona un objeto encantado o dos objetos dañados idénticos.');
   };
   refreshGrind=()=>{
    const [first,index]=select.value.split(':').map(Number);other.replaceChildren();
    option(other,'',lang('Remove enchantments only','Только снять чары','Лише зняти чари','Solo quitar encantamientos'));
    for(const [id,i] of rows)if(id===first&&i!==index&&qcGrindstonePlan({first,index,other:i}))option(other,i,label(id,i));
    preview();
   };
   select.onchange=refreshGrind;other.onchange=preview;
  }else{
   select.setAttribute('aria-label',lang('Tipped arrow recipe','Рецепт стрел','Рецепт стріл','Receta de flechas'));
   for(const r of qc16StationFletchRecipes())option(select,r.out,name(r.out)+' ×'+r.n);
   const refresh=()=>{const r=qc16StationFletchRecipes().find(q=>q.out===Number(select.value));status.textContent=r?r.req.map(([id,n])=>name(id)+' ×'+n).join(' + '):'';};
   select.onchange=refresh;refresh();
  }
  pane.append(select);if(station===QC16_CARTO||station===QC_GRINDSTONE)pane.append(other);
  commit.textContent=station===QC_GRINDSTONE?lang('Grind','Обработать','Обробити','Afilar'):station===QC16_SMITH?lang('Upgrade','Улучшить','Поліпшити','Mejorar'):station===QC16_CARTO?lang('Combine','Объединить','Об’єднати','Combinar'):lang('Craft','Создать','Створити','Fabricar');
  commit.disabled=!select.options.length||(station===QC16_CARTO&&other.options.length<2);refreshGrind?.();
  commit.onclick=()=>{
   const [first,index]=select.value.split(':').map(Number);
   const d={station,first,index:station===QC16_CARTO?first:index,other:station===QC_GRINDSTONE&&other.value===''?null:Number(other.value)};
   if(typeof qc15Action==='function'&&qc15Action('craft',d)){close.onclick();return}
   if(qc16StationCommit(station,d)){close.onclick();return}
   status.textContent=lang('Missing materials or incompatible maps.','Нет материалов или карты несовместимы.','Немає матеріалів або карти несумісні.','Faltan materiales o los mapas no son compatibles.');
  };
  pane.append(commit);
 }
 pane.append(status,close);cover.append(pane);document.body.append(cover);qcTableDialog=cover;
 cover.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close.onclick()}});
 resetControls();playing=false;qc14ReleaseMouse();(select.isConnected&&select.options.length?select:close).focus();
}
