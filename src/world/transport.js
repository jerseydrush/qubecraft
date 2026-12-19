'use strict';
/* Qubecraft 1.6 transport: all inventories and impulses are host-owned. */
const QC_HOPPER=13010;
const QC_MINECART=13020,QC_HOPPER_CART=13021,QC_TNT_CART=13022;
const QC_SPAWNER_CART=13281,QC_CHEST_CART=13282;
const QC_COMMAND_CART=13478;
const QC_CART_TYPES=new Set([QC_MINECART,QC_HOPPER_CART,QC_TNT_CART,QC_SPAWNER_CART,QC_CHEST_CART,QC_COMMAND_CART]);
const QC_HOPPER_DIRS=[[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
const QC_TRACK_DIRS=[[0,0,-1],[0,0,1],[1,0,0],[-1,0,0]];
const qcTransportHoppers=new Map(),qcTransportCarts=new Map(),qcTransportDetectors=new Set(),qcTransportCollectors=new Map();
let qcTransportSerial=0,qcTransportRiding=null,qcTransportClock=0;
const qcHopperId=id=>id>=QC_HOPPER&&id<QC_HOPPER+5;
const qcTransportAdd=(p,d)=>p.map((v,i)=>v+d[i]);
const qcTransportDist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
const qcTransportPower=p=>typeof qcRSInput==='function'?qcRSInput(p)>0:false;
function qcTransportCrafts(){return [
 {out:QC_RAIL,n:16,req:[[31,6],[57,1]]},
 {out:QC_POWERED_RAIL,n:6,req:[[32,6],[57,1],[QC_REDSTONE_DUST,1]]},
 {out:QC_DETECTOR_RAIL,n:6,req:[[31,6],[3,2],[QC_REDSTONE_DUST,1]]},
 {out:QC_HOPPER,n:1,req:[[31,5],[QC_CHEST,1]]},
 {out:QC_MINECART,n:1,req:[[31,5]]},
 {out:QC_HOPPER_CART,n:1,req:[[QC_MINECART,1],[QC_HOPPER,1]]},
 {out:QC_TNT_CART,n:1,req:[[QC_MINECART,1],[78,1]]},
 {out:QC_CHEST_CART,n:1,req:[[QC_MINECART,1],[QC_CHEST,1]]}
];}
function qcTransportRegister(){
 const names=[
 [QC_RAIL,'Rail','Рельсы','Рейки','Raíl'],[QC_POWERED_RAIL,'Powered Rail','Энергетические рельсы','Енергетичні рейки','Raíl propulsor'],
 [QC_DETECTOR_RAIL,'Detector Rail','Нажимные рельсы','Натискні рейки','Raíl detector'],[QC_HOPPER,'Hopper','Воронка','Лійка','Tolva'],
 [QC_MINECART,'Minecart','Вагонетка','Вагонетка','Vagoneta'],[QC_HOPPER_CART,'Hopper Minecart','Вагонетка с воронкой','Вагонетка з лійкою','Vagoneta con tolva'],
 [QC_TNT_CART,'TNT Minecart','Вагонетка с ТНТ','Вагонетка з ТНТ','Vagoneta con TNT'],
 [QC_SPAWNER_CART,'Spawner Minecart','Вагонетка со спавнером','Вагонетка зі спавнером','Vagoneta con generador'],
 [QC_CHEST_CART,'Chest Minecart','Вагонетка с сундуком','Вагонетка зі скринею','Vagoneta con cofre'],
 [QC_COMMAND_CART,'Command Block Minecart','Вагонетка с командным блоком','Вагонетка з командним блоком','Vagoneta con bloque de comandos']
 ];
 names.forEach(([id,...name],i)=>{
  qcNameItem(id,name);
  const tile=1491+i;
  if(QC_CART_TYPES.has(id)){ITEM_EMOJI[id]='';return;}
  T[id]=[tile,tile,tile];SHAPED.add(id);
  if(!qcAtlasClaim(tile,'transport-'+id))return;
  const X=qcAtlasTileX(tile),Y=qcAtlasPixelY(tile);
  COL[tile]=i===3?'#42474d':'#987754';
  if(i<3){
   const stripe=i===1?'#edb948':i===2?'#c5534a':'#afb8bf';
   for(let z=0;z<16;z++){
    if(z%5<2){cx.fillStyle='#785330';cx.fillRect(X+1,Y+z,14,1);}
    cx.fillStyle='#42464b';cx.fillRect(X+3,Y+z,3,1);cx.fillRect(X+10,Y+z,3,1);
    cx.fillStyle=stripe;cx.fillRect(X+4,Y+z,1,1);cx.fillRect(X+11,Y+z,1,1);
   }
  }else{
   cx.fillStyle='#353a40';cx.fillRect(X,Y,16,16);
   cx.fillStyle='#6b757d';cx.fillRect(X+1,Y+1,14,14);
   cx.fillStyle='#24272d';cx.fillRect(X+3,Y+3,10,10);
   cx.fillStyle='#484d55';cx.fillRect(X+4,Y+4,8,8);
   cx.fillStyle='#22252b';cx.fillRect(X+6,Y+6,4,4);
  }
 });
 qcHopperArt();
 for(let i=1;i<5;i++){T[QC_HOPPER+i]=T[QC_HOPPER];SHAPED.add(QC_HOPPER+i);qcNameItem(QC_HOPPER+i,names[3].slice(1));}
 RECIPES.push(...qcTransportCrafts());
 tex.needsUpdate=true;
}
const QC_HOPPER_TILES=[1494,1503,1504,1505];
function qcHopperArt(){
 const [rim,inside,steel,nozzle]=QC_HOPPER_TILES;
 for(const [tile,name,base] of [[rim,'rim','#677d89'],[inside,'inside','#27333c'],[steel,'body','#535f69'],[nozzle,'nozzle','#38434d']]){
  if(tile!==rim&&!qcAtlasClaim(tile,'hopper-'+name))continue;
  const X=qcAtlasTileX(tile),Y=qcAtlasPixelY(tile),fill=(x,y,w,h,c)=>{cx.fillStyle=c;cx.fillRect(X+x,Y+y,w,h)};
  COL[tile]=base;fill(0,0,16,16,base);
  if(tile===rim){fill(1,1,14,1,'#bfcfd6');fill(1,2,1,12,'#94a9b3');fill(14,2,1,13,'#3b4852');fill(2,14,12,1,'#3b4852')}
  if(tile===inside){fill(3,3,10,10,'#33424e');fill(5,5,6,6,'#1f2933');fill(7,7,2,2,'#151d24')}
  if(tile===steel){fill(0,2,16,1,'#93a0a7');fill(0,10,16,2,'#37424a');fill(3,6,2,2,'#aab8bf');fill(11,6,2,2,'#aab8bf')}
  if(tile===nozzle){fill(1,1,14,14,'#6e8390');fill(4,4,8,8,'#25333e');fill(6,6,4,4,'#171f25')}
 }
}
function qcHopperVisual(id){
 if(!qcHopperId(id))return null;
 const [rim,inside,steel,nozzle]=QC_HOPPER_TILES;
 const art=(tile)=>[tile,tile,tile];
 const parts=[[1,10,1,15,12,15,art(inside)],[1,12,1,3,16,15,art(rim)],[13,12,1,15,16,15,art(rim)],
  [3,12,1,13,16,3,art(rim)],[3,12,13,13,16,15,art(rim)],
  [2.5,7.5,2.5,13.5,10,13.5,art(steel)],[4,5,4,12,7.5,12,art(steel)]];
 const outlets=[[6,0,6,10,5,10],[11,5,6,16,9,10],[0,5,6,5,9,10],[6,5,11,10,9,16],[6,5,0,10,9,5]];
 parts.push([...outlets[id-QC_HOPPER],art(nozzle)]);
 return parts;
}
const qcRailJunctionTiles=new Map();
function qcRailFlatParts(mask,tile,turned){
 const n=mask&1,s=mask&2,e=mask&4,w=mask&8;
 const out=[];
 if(!mask||n||s)out.push([1,0,n||!mask?0:4,15,1,s||!mask?16:12,[tile,tile,tile]]);
 if(e||w)out.push([w?0:4,0,1,e?16:12,1,15,[turned,turned,turned]]);
 return out;
}
function qcRailDisjoint(parts,junction){
 // Both flat arms and the horizontal tops of uphill steps may share a plane.
 // Split rectangle intersections once instead of stacking coplanar quads.
 const out=[];
 for(const part of parts){
  let pieces=[part];
  for(const other of out){
   if(part[1]!==other[1]||part[4]!==other[4])continue;
   pieces=pieces.flatMap(p=>{
    const [x,y,z,xx,yy,zz,t]=p,a=Math.max(x,other[0]),b=Math.max(z,other[2]),c=Math.min(xx,other[3]),d=Math.min(zz,other[5]);
    if(a>=c||b>=d)return [p];
    return [[x,y,z,a,yy,zz,t],[c,y,z,xx,yy,zz,t],[a,y,z,c,yy,b,t],[a,y,d,c,yy,zz,t]]
     .filter(q=>q[0]<q[3]&&q[2]<q[5]);
   });
  }
  out.push(...pieces);
 }
 if(junction!==undefined)for(const p of out)p[6]=[junction,junction,junction];
 return out;
}
function qcTransportBoxes(x,y,z,id){
 if(qcHopperId(id))return [[1,10,1,15,16,15],[3,5,3,13,10,13],[6,0,6,10,5,10]];
 if(!QC_RAIL_TYPES.has(id))return null;
 const p=[x,y,z],linked=qcRailLinks(p);
 let mask=0;
 for(const q of linked)mask|=q[2]<z?1:q[2]>z?2:q[0]>x?4:8;
 const tile=T[id][0],turned=id-QC_RAIL+1500,rails=qcRailFlatParts(mask,tile,turned);
 for(const q of linked.filter(q=>q[1]>y)){
  const dx=q[0]-x,dz=q[2]-z,surface=dx?turned:tile;
  for(let step=1;step<=4;step++){
   const a=8+(step-1)*2,b=a+2,hi=step*2;
   const span=dx<0||dz<0?[16-b,16-a]:[a,b];
   rails.push(dx?[span[0],hi,1,span[1],hi+1,15,[surface,surface,surface]]:[1,hi,span[0],15,hi+1,span[1],[surface,surface,surface]]);
  }
 }
 return (mask&3)&&(mask&12)?qcRailDisjoint(rails,qcRailJunctionTiles.get(id*16+mask)):rails;
}
function qcRailLinks(p){
 const out=[];
 for(const d of QC_TRACK_DIRS)for(const dy of [0,1,-1]){
  const q=[p[0]+d[0],p[1]+dy,p[2]+d[2]];
  if(!inside(...q)||!QC_RAIL_TYPES.has(get(...q)))continue;
  if(dy>0&&get(p[0],p[1]+1,p[2]))continue;
  out.push(q);break;
 }
 return out;
}
function qcTransportAddSlot(slots,row,cap=slots.length){
 if(!row||!validItem(row[0])||!Number.isInteger(row[1])||row[1]<=0)return false;
 const [id,n,metadata]=row,limit=qcStackLimit(id),wear=qcGearClip(id,metadata,n);
 for(let i=0;i<Math.min(cap,slots.length);i++){
  const s=slots[i];if(!s||s[0]!==id||s[1]+n>limit||s[2]?.length||wear.length)continue;
  s[1]+=n;return true;
 }
 const i=slots.findIndex((s,j)=>j<cap&&!s);if(i<0||n>limit)return false;
 slots[i]=wear.length?[id,n,wear]:[id,n];return true;
}
function qcTransportHopperSlots(k){
 let h=qcTransportHoppers.get(k);
 if(!h&&qcHopperId(data[k])&&qcTransportHoppers.size<512){
  h={p:qcChestPos(k),slots:Array(5).fill(null)};qcTransportHoppers.set(k,h);
 }
 return h?.slots||null;
}
function qcTransportSink(p,source=null){
 if(!inside(...p))return null;
 const target=get(...p);
 if(target===QC_ENDER_CHEST)return null;
 if(qcOrdinaryChest(p))return qcChestAt(idx(...p));
 if(QC_RAIL_TYPES.has(target))for(const cart of qcTransportCarts.values())
  if(cart.id===QC_CHEST_CART&&cart.slots!==source&&qcTransportDist(cart.p,p)<.1)return cart.slots;
 if(qcHopperId(target)){
  const slots=qcTransportHopperSlots(idx(...p));return slots!==source?slots:null;
 }
 return null;
}
function qcTransportInventoryChanged(p){
 const id=get(...p);qcRSNotify(...p,id,id);
}
function qcTransportDrain(slots,p,from=null){
 const sink=qcTransportSink(p,slots);if(!sink)return false;
 for(let i=0;i<slots.length;i++){
  const row=slots[i];if(!row)continue;
  const item=[row[0],1,row[2]?.slice(0,1)];
  if(!qcTransportAddSlot(sink,item,sink.length))continue;
  if(--row[1]<=0)slots[i]=null;else if(row[2])row[2].shift();
  qcTransportInventoryChanged(p);if(from)qcTransportInventoryChanged(from);
  dirty=true;return true;
 }
 return false;
}
function qcTransportSpill(slots,p){
 for(const slot of slots)if(slot)spawnDrop(p[0],p[1],p[2],slot[0],0,1,0,.3,slot[1],slot[2]);
}
function qcTransportChange(x,y,z,old,id){
 if(!qcHopperId(old)&&!qcHopperId(id)&&!QC_RAIL_TYPES.has(old)&&!QC_RAIL_TYPES.has(id))return;
 const k=idx(x,y,z);
 if(qcHopperId(old)&&!qcHopperId(id)){
  const h=qcTransportHoppers.get(k);
  if(h)qcTransportSpill(h.slots,[x+.5,y+.4,z+.5]);
  qcTransportHoppers.delete(k);
  if(qcChestOpen?.keys.includes(k)&&qcHopperId(qcChestOpen.id))qcCloseChest();
 }
 if(qcHopperId(id)&&!qcTransportHoppers.has(k)&&qcTransportHoppers.size<512)qcTransportHoppers.set(k,{p:[x,y,z],slots:Array(5).fill(null)});
}
function qcPaintCartItem(c,id){
 if(!QC_CART_TYPES.has(id))return false;
 const fill=(color,points)=>{c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();c.fill()};
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 rect('#252e38',6,24,6,4);rect('#252e38',21,24,6,4);
 rect('#657079',8,25,2,2);rect('#657079',23,25,2,2);
 fill('#212c37',[[2,14],[11,8],[29,12],[31,16],[28,25],[7,27],[3,23]]);
 fill('#a9b8c2',[[3,14],[12,9],[29,13],[23,19],[7,20]]);
 fill('#405364',[[6,14],[12,11],[25,14],[22,17],[9,18]]);
 fill('#617585',[[4,17],[8,20],[23,19],[23,25],[8,26],[5,23]]);
 fill('#748b9b',[[8,20],[23,19],[23,22],[8,23]]);
 fill('#4e616f',[[23,19],[29,14],[27,22],[23,25]]);
 rect('#c1cbd1',9,21,2,2);rect('#c1cbd1',20,20,2,2);
 if(id===QC_HOPPER_CART){
  fill('#26313a',[[8,9],[17,5],[25,8],[24,13],[19,16],[18,19],[14,19],[13,15],[9,13]]);
  fill('#85959d',[[8,9],[17,5],[25,8],[19,12],[14,13]]);
  fill('#344550',[[11,9],[17,7],[22,8],[17,11],[14,11]]);
  fill('#526772',[[12,13],[17,12],[22,11],[19,15],[17,18],[14,17]]);
 }else if(id===QC_TNT_CART){
  fill('#68292c',[[10,6],[18,3],[25,6],[25,15],[19,20],[10,18]]);
  fill('#ef6964',[[10,6],[18,3],[25,6],[18,10]]);
  fill('#cc3d39',[[10,6],[18,10],[18,20],[10,17]]);
  fill('#a72d31',[[18,10],[25,6],[25,15],[18,20]]);
  fill('#e4dcc0',[[10,10],[18,13],[25,9],[25,12],[18,16],[10,13]]);
  rect('#322829',17,4,2,2);rect('#8a5a40',18,3,2,1);
 }else if(id===QC_SPAWNER_CART){
  fill('#303551',[[9,7],[17,3],[25,7],[25,15],[18,20],[9,17]]);
  rect('#e8954e',15,10,5,5);rect('#ffd78e',17,10,2,2);
  fill('#798fb5',[[9,7],[17,3],[25,7],[17,11]]);
  for(const xx of [10,14,18,22])rect('#566583',xx,9,2,9);
  fill('#9bafcc',[[9,15],[18,18],[25,14],[25,16],[18,20],[9,17]]);
 }else if(id===QC_COMMAND_CART){
  fill('#5c3245',[[9,7],[17,3],[25,7],[25,16],[18,20],[9,17]]);
  fill('#f4ab5c',[[9,7],[17,3],[25,7],[18,11]]);
  fill('#bd6a4a',[[9,7],[18,11],[18,20],[9,17]]);
  rect('#ecd6ab',12,11,5,4);rect('#844765',13,12,2,2);rect('#d9d7b1',19,12,4,4);rect('#bb5d64',20,13,2,2);
 }else if(id===QC_CHEST_CART){
  fill('#8c4e27',[[9,8],[17,4],[25,7],[25,16],[18,20],[9,17]]);
  fill('#d89448',[[9,8],[17,4],[25,7],[18,11]]);
  fill('#b67136',[[9,8],[18,11],[18,20],[9,17]]);
  fill('#664025',[[9,12],[18,15],[25,11],[25,13],[18,17],[9,14]]);rect('#f2d07d',13,12,3,4);
 }
 return true;
}
function qcTransportCartMesh(id){
 const mesh=new THREE.Group(),part=(w,h,d,x,y,z,color,flash=false)=>{
  const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color}));o.position.set(x,y,z);o.userData.qcCartColor=o.material.color.clone();o.userData.qcTntPayload=flash;mesh.add(o);
 };
 part(.86,.12,1,0,.17,0,0x555e69);
 for(const side of [-1,1]){
  part(.10,.30,1,side*.39,.34,0,0x89949e);part(.83,.30,.09,0,.34,side*.45,0x737e90);
  for(const wheel of [-1,1])part(.11,.19,.20,side*.39,.10,wheel*.31,0x2f353d);
 }
 if(id===QC_HOPPER_CART)part(.50,.23,.53,0,.39,0,0x343a40);
 if(id===QC_TNT_CART){part(.56,.48,.56,0,.42,0,0xcf3933,true);part(.565,.115,.565,0,.47,0,0xe5d9bf,true);}
 if(id===QC_COMMAND_CART){
  part(.57,.56,.57,0,.63,0,0xcc8053);
  part(.573,.07,.573,0,.88,0,0xf0b573);
  for(const side of [-1,1]){
   part(.30,.23,.014,0,.665,side*.289,0xe4c494);
   part(.09,.09,.016,0,.66,side*.299,0xa95c83);
   part(.014,.23,.30,side*.289,.665,0,0xe4c494);
   part(.016,.09,.09,side*.299,.66,0,0xa95c83);
  }
 }
 if(id===QC_CHEST_CART){
  part(.61,.35,.60,0,.50,0,0xa16237);part(.63,.16,.62,0,.747,0,0xc98b4f);
  part(.62,.033,.61,0,.669,0,0x634228);part(.13,.16,.06,0,.664,.33,0xd7b569);
 }
 if(id===QC_SPAWNER_CART){
  part(.55,.06,.55,0,.61,0,0x566687);part(.55,.06,.55,0,.99,0,0x7b90b0);
  for(const x of [-.24,0,.24])for(const z of [-.24,0,.24])if(x||z)part(.065,.38,.065,x,.80,z,0x3a4662);
  part(.18,.18,.18,0,.79,0,0xf0a562);
 }
 return mesh;
}
function qcTransportCartLight(cart,now=performance.now()){
 if(now<(cart.lightAt||0))return;
 const [x,y,z]=cart.pos,light=qcItemWorldLight(x,y+.4,z);
 cart.lightAt=now+165+(cart.key%11)*7;
 if(Math.abs(light-(cart.light??-1))<.012)return;
 cart.light=light;
 for(const part of cart.mesh.children){
  if(part.userData.qcTntPayload&&cart.flash)part.material.color.setHex(0xfff5ee);
  else part.material.color.copy(part.userData.qcCartColor).multiplyScalar(light);
 }
}
function qcTransportCartFlashes(now){
 for(const cart of qcTransportCarts.values()){
  if(cart.id!==QC_TNT_CART)continue;
  const flash=cart.fuse!==null&&Math.floor(now/125)%2===0;
  if(flash===!!cart.flash)continue;
  cart.flash=flash;
  for(const part of cart.mesh.children)if(part.userData.qcTntPayload){
   if(flash)part.material.color.setHex(0xfff5ee);
   else part.material.color.copy(part.userData.qcCartColor).multiplyScalar(cart.light??1);
  }
 }
}
function qcTransportNewCart(id,p,key=++qcTransportSerial){
 if(!QC_CART_TYPES.has(id)||qcTransportCarts.size>=64||qcTransportCarts.has(key))return null;
 const mesh=qcTransportCartMesh(id);scene.add(mesh);
 const c={id,key,p:p.slice(),pos:[p[0]+.5,p[1]+.05,p[2]+.5],yaw:0,speed:0,progress:0,from:null,to:null,slots:Array(id===QC_CHEST_CART?QC_CHEST_SIZE:5).fill(null),rider:null,fuse:null,mesh,tick:0};
 if(id===QC_SPAWNER_CART){c.spawnerEgg=0;c.spawnerLeft=2+(key%7)*.17;}
 if(id===QC_COMMAND_CART){c.command='';c.cbOutput='';c.cbSuccess=false;c.cbRail=null;}
 mesh.position.fromArray(c.pos);qcTransportCarts.set(key,c);qcTransportSerial=Math.max(key,qcTransportSerial);qcTransportCartLight(c);return c;
}
function qcTransportNewLootCart(pos,slots){
 if(qc15Guest()||!Array.isArray(pos)||pos.length!==3||!pos.every(Number.isInteger)||!inside(...pos)||!QC_RAIL_TYPES.has(get(...pos)))return null;
 if([...qcTransportCarts.values()].some(cart=>qcTransportDist(cart.p,pos)<.1))return null;
 const cart=qcTransportNewCart(QC_CHEST_CART,pos);if(!cart)return null;
 cart.slots=qcChestArray(Array.isArray(slots)?slots.slice(0,QC_CHEST_SIZE):null);dirty=true;return cart;
}
const qcCartMobSeats=new WeakMap();
function qcTransportMobSeat(m){return qcCartMobSeats.get(m)??null}
function qcCartMobDetach(c,leave=false){
 const m=c.mob;if(!m)return;
 qcCartMobSeats.delete(m);c.mob=null;
 if(!leave||m.dead||m.hp<=0)return;
 const type=QC_TYPES[m.qcType],scale=qcMobAgeScale(m),r=(type?.r??.43)*scale,h=(type?.h??1.1)*scale;
 const [x,y,z]=c.pos;
 for(const [dx,dz] of [[0,0],[0,1],[1,0],[0,-1],[-1,0]]){
  const nx=x+dx,nz=z+dz,fy=Math.floor(y+.01);
  if(!qcMobPushSpace(nx,fy+.01,nz,r,h)||!qcSolid(get(Math.floor(nx),fy-1,Math.floor(nz))))continue;
  m.x=nx;m.y=fy+.01;m.z=nz;m.vy=0;m.fallPeak=null;m.mesh.position.set(m.x,m.y,m.z);break;
 }
}
function qcCartMobTick(c){
 if(c.id!==QC_MINECART)return;
 if(c.mob&&(c.mob.dead||c.mob.hp<=0||!mobs.includes(c.mob)||c.rider))qcCartMobDetach(c,!!c.rider);
 const [x,y,z]=c.pos;
 if(!c.mob&&!c.rider){
  for(const m of mobs){
   if(Math.abs(m.x-x)>.67||Math.abs(m.z-z)>.67||m.y<y-.36||m.y>y+.6||
     m.dead||m.hp<=0||m.qcMountRider||m.qcVillageSleeping||m.qcSitting||m.fish||qcTransportMobSeat(m))continue;
   const type=QC_TYPES[m.qcType];
   if(type?.boss||type?.fly||type?.r>.68||qcBoatForRider(m)||qcLeads.has(m)||Math.hypot(m.x-x,m.z-z)>.67)continue;
   const h=(type?.h??1.05)*qcMobAgeScale(m);
   if(!qcMobPushSpace(x,y+.23,z,(type?.r??.40)*qcMobAgeScale(m),h))continue;
   c.mob=m;qcCartMobSeats.set(m,c);dirty=true;break;
  }
 }
 if(c.mob){
  const m=c.mob;m.x=x;m.y=y+.23;m.z=z;m.yaw=c.yaw;m.vy=0;m.fallPeak=null;
  m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=m.yaw;
 }
}
function qcTransportDropCart(c,drop){
 qcCartMobDetach(c,true);
 if(qcChestOpen?.cartKey===c.key)qcCloseChest();
 if(qcTransportRiding===c.key)qcTransportRiding=null;
 if(drop){if(c.id!==QC_COMMAND_CART)spawnDrop(...c.pos,c.id);qcTransportSpill(c.slots,c.pos);}
 disposeMesh(c.mesh);qcTransportCarts.delete(c.key);dirty=true;
}
function qcTransportClear(){
 for(const c of qcTransportCarts.values()){qcCartMobDetach(c);disposeMesh(c.mesh);}
 qcTransportCarts.clear();qcTransportHoppers.clear();qcTransportDetectors.clear();qcTransportCollectors.clear();qcTransportRiding=null;qcTransportSerial=0;qcTransportClock=0;
}
function qcTransportState(){return{h:[...qcTransportHoppers.entries()].map(([k,h])=>[k,h.slots]),c:[...qcTransportCarts.values()].map(c=>{
 const row=[c.key,c.id,c.p,c.slots,c.fuse];
 if(c.id===QC_SPAWNER_CART)row.push(c.spawnerEgg);
 if(c.id===QC_COMMAND_CART)row.push(c.command);
 return row;
})};}
function qcTransportRestore(s){
 qcTransportClear();
 const state=s?.qcTransport;
 for(const [raw,id] of Object.entries(edits)){
  const k=Number(raw);if(!qcHopperId(id)||!Number.isSafeInteger(k)||k<0||k>=data.length||qcTransportHoppers.size>=512)continue;
  const p=qcChestPos(k);if(qcHopperId(get(...p)))qcTransportHoppers.set(k,{p,slots:Array(5).fill(null)});
 }
 if(Array.isArray(state?.h))for(const row of state.h.slice(0,512)){
  if(!Array.isArray(row)||!Array.isArray(row[1]))continue;const h=qcTransportHoppers.get(row[0]);
  if(h)h.slots=qcChestArray(row[1],5);
 }
 if(Array.isArray(state?.c))for(const row of state.c.slice(0,64)){
  if(!Array.isArray(row))continue;
  const [key,id,p,slots,fuse,spawnerEgg]=row;if(!Number.isSafeInteger(key)||key<=0||key>1e8||!Array.isArray(p)||p.length!==3||!p.every(Number.isSafeInteger)||!inside(...p))continue;
  const c=qcTransportNewCart(id,p,key);if(!c)continue;
  if(Array.isArray(slots))c.slots=qcChestArray(slots,id===QC_CHEST_CART?QC_CHEST_SIZE:5);
  if(id===QC_SPAWNER_CART&&EGGS.has(spawnerEgg))c.spawnerEgg=spawnerEgg;
  if(id===QC_COMMAND_CART&&typeof qcCBClean==='function')c.command=qcCBClean(spawnerEgg)||'';
  if(id===QC_TNT_CART&&Number.isFinite(fuse))c.fuse=clamp(fuse,0,4,4);
 }
}
function qcTransportFrame(){return [...qcTransportCarts.values()].map(c=>[c.key,c.id,c.pos,c.yaw,c.fuse!==null]);}
function qcTransportGuestFrame(rows){
 const seen=new Set(),now=performance.now();
 for(const row of Array.isArray(rows)?rows.slice(0,64):[]){
  if(!Array.isArray(row))continue;
  const [key,id,pos,yaw,lit]=row;
  if(!Number.isSafeInteger(key)||key<=0||key>1e8||!QC_CART_TYPES.has(id)||!Array.isArray(pos)||pos.length!==3||!pos.every(Number.isFinite)||!Number.isFinite(yaw))continue;
  const p=pos.map(Math.floor);if(!inside(...p))continue;seen.add(key);
  let c=qcTransportCarts.get(key);
  if(c&&c.id!==id){qcTransportDropCart(c,false);c=null;}
  c??=qcTransportNewCart(id,p,key);
  if(c){c.pos=pos;c.p=p;c.yaw=yaw;c.mesh.position.fromArray(pos);c.mesh.rotation.y=yaw;c.fuse=lit?1:null;qcTransportCartLight(c,now);}
 }
 for(const c of qcTransportCarts.values())if(!seen.has(c.key))qcTransportDropCart(c,false);
}
function qcRailRedstoneOutput(p,to,id){
 return id===QC_DETECTOR_RAIL&&qcTransportDetectors.has(idx(...p))?15:0;
}
function qcTransportToggleDetectors(current){
 if(typeof qcRSNotify==='function'){
  for(const [k,p] of current)if(!qcTransportDetectors.has(k))qcRSNotify(...p,QC_DETECTOR_RAIL,QC_DETECTOR_RAIL);
  for(const k of qcTransportDetectors)if(!current.has(k)){const p=qcChestPos(k);qcRSNotify(...p,QC_DETECTOR_RAIL,QC_DETECTOR_RAIL);}
 }
 qcTransportDetectors.clear();for(const k of current.keys())qcTransportDetectors.add(k);
}
function qcTransportAbsorbDrop(slots,d,i){
 const limit=qcStackLimit(d.id),wear=Array.isArray(d.wear)?d.wear:null;
 const fit=slots.reduce((max,s)=>Math.max(max,!s?limit:s[0]===d.id&&!s[2]?.length&&!wear?.length?limit-s[1]:0),0);
 const n=Math.min(d.count,fit);
 if(n<=0||!qcTransportAddSlot(slots,[d.id,n,wear?.slice(0,n)]))return false;
 d.count-=n;if(wear?.length)d.wear=wear.slice(n);
 if(!d.count){disposeMesh(d.m,true);drops.splice(i,1);}
 dirty=true;return true;
}
const qcTransportCollectorKey=(x,z)=>x+z*256;
function qcTransportIndexCollector(cart,previous){
 cart.intakeFrom=previous;
 const [x,,z]=cart.pos,[oldX,,oldZ]=previous,radius=.49;
 const x0=Math.floor((Math.min(x,oldX)-radius)/2),x1=Math.floor((Math.max(x,oldX)+radius)/2);
 const z0=Math.floor((Math.min(z,oldZ)-radius)/2),z1=Math.floor((Math.max(z,oldZ)+radius)/2);
 for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){
  const key=qcTransportCollectorKey(ix,iz),list=qcTransportCollectors.get(key);
  if(list)list.push(cart);else qcTransportCollectors.set(key,[cart]);
 }
}
function qcTransportIntakeHit(cart,drop,fromX,fromY,fromZ){
 const old=cart.intakeFrom??cart.pos;
 // Sweep the drop relative to the moving opening, not either endpoint alone.
 let enter=0,exit=1;
 for(let axis=0;axis<3;axis++){
  const from=(axis===0?fromX:axis===1?fromY:fromZ)-old[axis];
  const to=(axis===0?drop.x:axis===1?drop.y:drop.z)-cart.pos[axis],delta=to-from;
  const lo=axis===1?.12:-.49,hi=axis===1?1.18:.49;
  if(Math.abs(delta)<1e-8){if(from<lo||from>hi)return false;continue;}
  const t0=(lo-from)/delta,t1=(hi-from)/delta;
  enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));
  if(enter>exit)return false;
 }
 return true;
}
function qcTransportUnloadMovingCart(cart,dt){
 cart.unloadLeft=Math.max(0,(cart.unloadLeft??0)-dt);
 if(cart.unloadLeft>0||!cart.slots.some(Boolean))return;
 const x=Math.floor(cart.pos[0]),z=Math.floor(cart.pos[2]);
 // Slopes straddle two rail heights. Use only the rail in the cart's actual column.
 const rail=cart.to?.[0]===x&&cart.to?.[2]===z?cart.to:cart.p;
 if(rail[0]!==x||rail[2]!==z)return;
 const below=[x,rail[1]-1,z];
 if(qcTransportDrain(cart.slots,below))cart.unloadLeft=.28;
}
function qcTransportTakeDrop(d,i,fromX=d.x,fromY=d.y,fromZ=d.z){
 if(gameMode==='spectator'&&typeof qc15Guest==='function'&&qc15Guest())return false;
 const x=Math.floor(d.x),z=Math.floor(d.z);
 for(const y of [Math.floor(d.y),Math.floor(d.y-.25),Math.floor(d.y)-1]){
  if(!qcHopperId(get(x,y,z)))continue;
  const h=qcTransportHoppers.get(idx(x,y,z));if(!h||d.y>y+1.3||d.y<y+.32||qcTransportPower(h.p))continue;
  if(qcTransportAbsorbDrop(h.slots,d,i)){qcTransportInventoryChanged(h.p);return true;}
 }
 if(qcTransportCollectors.size){
  const x0=Math.floor(Math.min(d.x,fromX)/2),x1=Math.floor(Math.max(d.x,fromX)/2);
  const z0=Math.floor(Math.min(d.z,fromZ)/2),z1=Math.floor(Math.max(d.z,fromZ)/2);
  for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){
   const carts=qcTransportCollectors.get(qcTransportCollectorKey(ix,iz));if(!carts)continue;
   for(const c of carts)if(qcTransportCarts.has(c.key)&&qcTransportIntakeHit(c,d,fromX,fromY,fromZ)&&qcTransportAbsorbDrop(c.slots,d,i))return true;
  }
 }
 return false;
}
function qcTransportSpawnTick(cart,dt){
 if(!cart.spawnerEgg||qc15Guest()||qc15Peaceful())return;
 if((cart.spawnerLeft-=dt*qc15Difficulty().spawn)>0)return;
 cart.spawnerLeft=2+(cart.key%7)*.17;
 if(mobs.length>=110)return;
 const [x,y,z]=cart.p,players=qcSpawnerPlayers();
 if(!qcSpawnerPlayerNear(players,x,y,z))return;
 const egg=cart.spawnerEgg,kind=EGGS.get(egg)?.[0].split(':').at(-1),origin='cart:'+cart.key;
 if(!kind||qcSpawnerHasTorch({x,y,z}))return;
 let nearby=0;
 for(const mob of mobs)if(!mob.dead&&(mob.qcSpawnerOrigin===origin||(mob.qcType||mob.kind)===kind&&Math.hypot(mob.x-x,mob.y-y,mob.z-z)<10))
  if(++nearby>=4)return;
 const pos=qcSpawnerPosition({egg,x,y,z},players);
 if(!pos)return;
 if(spawnEggMob(egg,...pos,null,true,null,true)){
  const mob=mobs.at(-1);mob.placedEgg=0;mob.qcSpawnerOrigin=origin;
  cart.spawnerLeft=8+Math.random()*6;spawnParticles(x,y+.55,z,'#f48c55',5);
 }
}
function qcTransportBodyPush(x0,y0,z0,x,y,z){
 const dx=x-x0,dz=z-z0,dist=Math.hypot(dx,dz);
 if(dist<.004||!qcTransportCarts.size)return;
 const ux=dx/dist,uz=dz/dist;
 for(const cart of qcTransportCarts.values()){
  if(cart.rider||cart.speed>2.4)continue;
  const [cx,cy,cz]=cart.pos,ax=cx-x0,az=cz-z0,approach=ax*ux+az*uz;
  if(approach<-.08||approach>dist+.77)continue;
  const t=Math.max(0,Math.min(1,approach/dist));
  const feet=y0+(y-y0)*t;
  if(feet<cy-.72||feet>cy+.50||Math.hypot(ax-dx*t,az-dz*t)>.77)continue;
  const choices=cart.to?[cart.to]:qcRailLinks(cart.p);
  let route=null,best=.20;
  for(const next of choices){
   const rx=next[0]-cart.p[0],rz=next[2]-cart.p[2],alignment=rx*ux+rz*uz;
   if(alignment>best){best=alignment;route=next;}
  }
  if(!route)continue;
  cart.to=route;cart.speed=2.45;dirty=true;
 }
}
function qcTransportPlayerPush(x0,y0,z0){
 if(!qc15Guest()&&P.hp>0&&gameMode!=='spectator'&&!P.fly&&qcTransportRiding===null&&!qcRidingBoat)
  qcTransportBodyPush(x0,y0,z0,P.x,P.y,P.z);
}
function qcTransportGuestPush(account,pose,mode){
 if(account.hp<=0||account.bed||mode==='spectator'||qcBoatForRider(account)||!qcTransportCarts.size)return;
 for(const cart of qcTransportCarts.values())if(cart.rider===account.netId)return;
 qcTransportBodyPush(...account.p.slice(0,3),...pose.slice(0,3));
}
// Body contact is a small displacement, not an attack or a knockback impulse.
function qcMobPushSpace(x,y,z,r,h){
 if(x-r<0||z-r<0||x+r>=N||z+r>=N)return false;
 for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++)
 for(let k=Math.floor(z-r);k<=Math.floor(z+r);k++)
 for(let j=Math.floor(y)-1;j<=Math.floor(y+h);j++){
  const id=get(i,j,k);
  if(soft(id)||OPEN_GATE.has(id)||qcRSNonBlocking(id)||qcLadders.has(id)||QC_SIGN_FORMS.has(id)||QC_BANNERS.has(id))continue;
  const tall=FENCE.has(id)||GATE.has(id);
  for(const b of boxes(i,j,k,id))
   if(x+r>i+b[0]/16&&x-r<i+b[3]/16&&y+h>j+b[1]/16&&y<j+(tall?1.5:b[4]/16)&&z+r>k+b[2]/16&&z-r<k+b[5]/16)return false;
 }
 return true;
}
function qcMobBodyPush(x0,y0,z0,x,y,z,height){
 const dx=x-x0,dz=z-z0,length=Math.hypot(dx,dz);
 if(!mobs.length||length<.004)return;
 const ux=dx/length,uz=dz/length;
 for(const m of mobs){
  if(m.dead||m.hp<=0||m.qcMountRider||m.qcVillageSleeping||m.qcSitting||qcTransportMobSeat(m)||
     Math.abs(m.x-x)>1.85||Math.abs(m.z-z)>1.85 ||
     Math.hypot(m.qcKnockX||0,m.qcKnockZ||0)>.45)continue;
  const type=QC_TYPES[m.qcType];
  if(type?.boss||qcBoatForRider(m))continue;
  const scale=qcMobAgeScale(m);
  const r=(type?.r??(m.fish?.32:m.hostile?.32:.46))*scale,h=(type?.h??(m.fish?.38:m.hostile?1.77:m.kind==='chicken'?.65:1.05))*scale;
  const ax=m.x-x0,az=m.z-z0,at=ax*ux+az*uz;
  if(at<-.07||at>length+r+.30)continue;
  const t=Math.max(0,Math.min(1,at/length)),feet=y0+(y-y0)*t;
  if(feet+height<=m.y+.03||feet>=m.y+h-.03||Math.hypot(ax-dx*t,az-dz*t)>r+.30)continue;
  // Move only along the player's real motion, and do not shove mobs off ledges
  // or into lava/into water if they were on dry ground.
  const step=Math.min(.17,length*.82),nx=m.x+ux*step,nz=m.z+uz*step;
  const layer=Math.floor(m.y-.01),mx=Math.floor(m.x),mz=Math.floor(m.z),ix=Math.floor(nx),iz=Math.floor(nz);
  if(!type?.fly&&qcSolid(get(mx,layer,mz))&&!qcSolid(get(ix,layer,iz)))continue;
  const fy=Math.floor(m.y+.16);
  if(isLava(get(ix,fy,iz))&&!isLava(get(mx,fy,mz)))continue;
  if(!qcMobIsAquatic(m)&&!qcMobWaterEdge(m.x,m.y,m.z,1)&&qcMobWaterEdge(nx,m.y,nz,1))continue;
  if(!qcMobPushSpace(nx,m.y+.002,nz,r,Math.max(.05,h-.004)))continue;
  m.mesh.position.x+=nx-m.x;m.mesh.position.z+=nz-m.z;m.x=nx;m.z=nz;dirty=true;
 }
}
function qcMobLocalBodyPush(x0,y0,z0){
 if(!qc15Guest()&&P.hp>0&&gameMode!=='spectator'&&!P.fly&&qcTransportRiding===null&&!qcRidingBoat&&
    !(typeof qcRidingMount!=='undefined'&&qcRidingMount))
  qcMobBodyPush(x0,y0,z0,P.x,P.y,P.z,playerHeight());
}
function qcMobGuestBodyPush(account,pose,mode){
 if(account.hp<=0||account.bed||account.qcRidingMount||mode==='spectator'||qcBoatForRider(account)||!mobs.length)return;
 for(const cart of qcTransportCarts.values())if(cart.rider===account.netId)return;
 qcMobBodyPush(...account.p.slice(0,3),...pose.slice(0,3),STAND_HEIGHT);
}
function qcCommandCartTick(c){
 if(typeof qcCBExecute!=='function')return;
 const x=Math.floor(c.pos[0]),z=Math.floor(c.pos[2]);
 const p=c.to?.[0]===x&&c.to?.[2]===z?c.to:c.p;
 const powered=get(...p)===QC_POWERED_RAIL&&qcTransportPower(p);
 const key=powered?idx(...p):null;
 if(key!==null&&key!==c.cbRail&&c.command){
  const res=qcCBExecute(c.command,c.pos.slice());
  c.cbOutput=res?.output||'';c.cbSuccess=res?.ok===true;
 }
 c.cbRail=key;
}
function qcCommandCartEdit(c){
 if(typeof qcCBCanEdit!=='function'||!qcCBCanEdit()||typeof qcCBEditor!=='function')return;
 const current=()=>qcTransportCarts.get(c.key)===c&&qcCBCanEdit()&&Math.hypot(P.x-c.pos[0],P.y-c.pos[1],P.z-c.pos[2])<=6;
 qcCBEditor({command:c.command,output:c.cbOutput,always:false,conditional:false},row=>{
  if(!current())return;
  const command=qcCBClean(row.command);
  if(command==null)return;
  c.command=command;c.cbOutput='';c.cbSuccess=false;dirty=true;
 },current,qc13Text('Command Block Minecart','Вагонетка с командным блоком','Вагонетка з командним блоком','Vagoneta con bloque de comandos'),{modes:false});
}
function qcTransportStep(dt){
 const detectors=new Map(),now=performance.now();qcTransportCollectors.clear();
 for(const c of qcTransportCarts.values()){
  c.tick+=dt;
  const rail=get(...c.p);
  if(!QC_RAIL_TYPES.has(rail)){qcTransportDropCart(c,true);continue;}
  if(c.id===QC_TNT_CART){
   if(c.fuse===null&&qcTransportPower(c.p))c.fuse=4;
   if(c.fuse!==null&&(c.fuse-=dt)<=0){const p=c.pos.slice();qcTransportDropCart(c,false);qcGameBlast(p[0],p[1]+.25,p[2],'tnt');continue;}
  }
  if(rail===QC_POWERED_RAIL){
   if(qcTransportPower(c.p))c.speed=Math.min(8,c.speed+5.8*dt);
   else c.speed=Math.max(0,c.speed-5.5*dt);
  }else c.speed=Math.max(0,c.speed-.25*dt);
  if(c.speed>.02){
   if(!c.to){
    const choices=qcRailLinks(c.p),before=c.from;
    c.to=(c.qcRouteHint&&choices.find(q=>qcTransportDist(q,c.qcRouteHint)<.1))||choices.find(q=>!before||qcTransportDist(q,before)>.1)||null;
    c.qcRouteHint=null;
    if(!c.to){c.speed=0;c.from=null;}
   }
   if(c.to){
    if(!QC_RAIL_TYPES.has(get(...c.to))){c.to=null;c.progress=0;c.speed=0;}
    else{
     c.progress+=c.speed*dt/Math.max(1,qcTransportDist(c.p,c.to));
     if(c.progress>=1){c.from=c.p;c.p=c.to;c.to=null;c.progress=0;dirty=true;}
     c.yaw=Math.atan2((c.to||c.p)[0]-(c.to?c.p:c.from)[0],(c.to||c.p)[2]-(c.to?c.p:c.from)[2]);
    }
   }
  }
  const to=c.to||c.p,w=Math.min(c.progress,1),previous=c.pos;
  c.pos=[c.p[0]+(to[0]-c.p[0])*w+.5,c.p[1]+(to[1]-c.p[1])*w+.05,c.p[2]+(to[2]-c.p[2])*w+.5];
  c.mesh.position.fromArray(c.pos);c.mesh.rotation.y=c.yaw;qcTransportCartLight(c,now);
  if(c.rider&&c.rider!=='local'){
   const a=qc15Room?.accounts.get(c.rider);
   if(!a||a.hp<=0)c.rider=null;
   else if(c.tick>.12){a.p=[c.pos[0],c.pos[1]+.27,c.pos[2],a.p[3],a.p[4]];qc15Send({type:'move',to:c.rider,data:a.p});c.tick=0;}
  }
  if(c.id===QC_COMMAND_CART)qcCommandCartTick(c);
  qcCartMobTick(c);
  if(c.id===QC_HOPPER_CART){
   qcTransportIndexCollector(c,previous);
   qcTransportUnloadMovingCart(c,dt);
  }
  if(c.id===QC_SPAWNER_CART)qcTransportSpawnTick(c,dt);
  if(get(...c.p)===QC_DETECTOR_RAIL)detectors.set(idx(...c.p),c.p);
 }
 qcTransportToggleDetectors(detectors);
 qcTransportClock+=dt;if(qcTransportClock<.28)return;qcTransportClock%=.28;
 for(const h of qcTransportHoppers.values()){
  const id=get(...h.p);if(!qcHopperId(id)||qcTransportPower(h.p))continue;
  qcTransportDrain(h.slots,qcTransportAdd(h.p,QC_HOPPER_DIRS[id-QC_HOPPER]),h.p);
 }
 for(const c of qcTransportCarts.values())if(c.id===QC_CHEST_CART&&c.progress<.25){
  const below=[c.p[0],c.p[1]-1,c.p[2]];
  if(qcHopperId(get(...below))&&!qcTransportPower(below))qcTransportDrain(c.slots,below,c.p);
 }
}
const QC_CART_TARGET_HEIGHT=.28,QC_CART_TARGET_RADIUS=.49;
function qcTransportAim(limit=Math.min(5,ray()?.dist??5),hit=null){
 const o=qcEyeOrigin(),d=qcEyeDirection();let nearest=limit,best=null;
 for(const c of qcTransportCarts.values()){
  const [a,b,z]=c.pos,x=a-o.x,y=b+QC_CART_TARGET_HEIGHT-o.y,tz=z-o.z,t=x*d.x+y*d.y+tz*d.z;
  if(t>.12&&t<nearest&&(x-t*d.x)**2+(y-t*d.y)**2+(tz-t*d.z)**2<QC_CART_TARGET_RADIUS**2){best=c;nearest=t;}
 }
 if(hit&&best)hit.dist=nearest;
 return best;
}
function qcTransportUse(put,item,done=false){
 const remote=typeof qc15Remote==='function'&&qc15Remote()?qc15Acting?.netId:null;
 if(put&&remote){for(const c of qcTransportCarts.values())if(c.rider===remote){c.rider=null;dirty=true;return true;}}
 if(put&&!remote&&qcTransportRiding!==null){const c=qcTransportCarts.get(qcTransportRiding);if(c)c.rider=null;qcTransportRiding=null;return true;}
 const cart=qcTransportAim();
 if(cart){
  if(!put){const dropsCart=gameMode!=='creative'&&(typeof QC_COMMAND_CART==='undefined'||cart.id!==QC_COMMAND_CART);if(qcVehicleBreakHit(cart,item,done))qcTransportDropCart(cart,dropsCart);return true;}
  if(cart.id===QC_CHEST_CART&&!sneakDown()){
   if(remote)qc15ChestAction(qc15Acting,remote,'chest-open',{});else qcOpenCartChest(cart);
   return true;
  }
  if(cart.id===QC_COMMAND_CART&&!sneakDown()){qcCommandCartEdit(cart);return true;}
  if(cart.id===QC_SPAWNER_CART&&EGGS.has(item)){
   if(item!==cart.spawnerEgg){cart.spawnerEgg=item;cart.spawnerLeft=2+(cart.key%7)*.17;qcTransportConsume(item);dirty=true;}
   return true;
  }
  if(cart.id===QC_TNT_CART&&item===453){if(cart.fuse===null){cart.fuse=4;qcWearItem(item);sfx('hiss');}return true;}
  if(cart.id===QC_MINECART&&!cart.rider&&!cart.mob&&!collides(cart.pos[0],cart.pos[1]+.27,cart.pos[2],STAND_HEIGHT)){
   cart.rider=remote||'local';
   if(!remote){qcTransportRiding=cart.key;P.fly=false;P.fallPeak=null;}
  }
  cart.speed=Math.max(cart.speed,2.5);dirty=true;return true;
 }
 if(!put||!QC_CART_TYPES.has(item)&&!QC_RAIL_TYPES.has(item)&&item!==QC_HOPPER)return false;
 const h=ray(true);if(!h)return true;
 if(QC_CART_TYPES.has(item)){
  if(item===QC_COMMAND_CART&&(typeof qcCBCanEdit!=='function'||!qcCBCanEdit()))return true;
  if(!QC_RAIL_TYPES.has(get(...h.c))||qcTransportCarts.size>=64||[...qcTransportCarts.values()].some(c=>qcTransportDist(c.p,h.c)<.1))return true;
  if(qcTransportNewCart(item,h.c)){qcTransportConsume(item);dirty=true;}return true;
 }
 const p=qcSnowReplaceable(get(...h.c))?h.c:h.placePrev||h.prev;
 if(!p||!inside(...p)||get(...p)&&!qcSnowReplaceable(get(...p)))return true;
 if(QC_RAIL_TYPES.has(item)){if(p[1]<=MIN_Y||!qcSolid(get(p[0],p[1]-1,p[2])))return true;}
 if(item===QC_HOPPER){
  if(qcTransportHoppers.size>=512)return true;
  const i=QC_HOPPER_DIRS.findIndex((d,j)=>j>0&&d.some((n,i)=>n!==0)&&d.every((n,i)=>h.c[i]-p[i]===n));
  setBlock(...p,QC_HOPPER+Math.max(0,i));
 }else setBlock(...p,item);
 if(QC_RAIL_TYPES.has(get(...p))||qcHopperId(get(...p)))qcTransportConsume(item);
 return true;
}
function qcTransportConsume(id){if(gameMode==='survival'){qcTakeInvStack(id,qcHeldStack(id),1);renderBar();}sfx('plc');}
function qcTransportRide(f){
 if(qcTransportRiding===null)return false;
 const c=qcTransportCarts.get(qcTransportRiding);
 if(!c||P.hp<=0||gameMode==='spectator'||sneakDown()){
  if(c)c.rider=null;qcTransportRiding=null;return false;
 }
 if(f>.15)c.speed=Math.max(c.speed,2.5);
 if(f<-.15)c.speed=Math.max(0,c.speed-.2);
 Object.assign(P,{x:c.pos[0],y:c.pos[1]+.27,z:c.pos[2],vx:0,vy:0,vz:0,fallPeak:null});
 bodyHeight=STAND_HEIGHT;return true;
}
qcTransportRegister();
for(const id of QC_RAIL_TYPES){
 const tile=id-QC_RAIL+1500,src=T[id][0];if(!qcAtlasClaim(tile,'transport-side-'+id))continue;
 COL[tile]=COL[src];const x=qcAtlasTileX(tile),y=qcAtlasPixelY(tile);
 cx.save();cx.translate(x+8,y+8);cx.rotate(Math.PI/2);cx.drawImage(atlas,qcAtlasTileX(src),qcAtlasPixelY(src),16,16,-8,-8,16,16);cx.restore();
}
{
 const occupied=new Set(qcAtlasTileRegistry.inspect(T).claims.map(([tile])=>tile));
 for(const tiles of Object.values(T))for(const tile of tiles)occupied.add(tile);
 let dest=3*TILES-1;
 for(const id of QC_RAIL_TYPES)for(let mask=1;mask<16;mask++){
  if(!(mask&3)||!(mask&12))continue;
  while(dest>=2*TILES&&occupied.has(dest))dest--;
  if(dest<2*TILES)break;
  const tile=dest--,x=qcAtlasTileX(tile),y=qcAtlasPixelY(tile),base=T[id][0];
  if(!qcAtlasClaim(tile,'transport-junction/'+id+'/'+mask))continue;
  qcRailJunctionTiles.set(id*16+mask,tile);COL[tile]=COL[base];
  // Bake the clipped directional textures into one tile. Rendering the two
  // independently let the GPU choose a different winner depending on view.
  for(const [a,,b,c,,d,[src]] of qcRailFlatParts(mask,base,id-QC_RAIL+1500)){
   cx.save();cx.beginPath();cx.rect(x+a,y+16-d,c-a,d-b);cx.clip();
   cx.drawImage(atlas,qcAtlasTileX(src),qcAtlasPixelY(src),16,16,x,y,16,16);cx.restore();
  }
 }
 tex.needsUpdate=true;
}
