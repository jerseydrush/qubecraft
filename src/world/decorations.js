'use strict';
// Qubecraft 1.6 decorative additions. Existing colour, item and block IDs stay unchanged.
const QC_MAGENTA_DYE=12701,QC_MAGENTA_POWDER=12702,QC_MAGENTA_CONCRETE=12703,QC_LOOM=12704,QC_GHAST_DISC=12705;
const QC_DECOR_HEADS=new Map([
 [12706,['Zombie Head','Голова зомби','Голова зомбі','Cabeza de zombi','#6e9a52','#335242']],
 [12707,['Skeleton Skull','Череп скелета','Череп скелета','Cráneo de esqueleto','#d4cfb3','#49443b']],
 [12708,['Piglin Head','Голова пиглина','Голова піґліна','Cabeza de piglin','#ce8e6e','#7a4337']],
 [12709,['Dragon Head','Голова дракона','Голова дракона','Cabeza de dragón','#363042','#ad6af0']],
 [12710,['Creeper Head','Голова крипера','Голова кріпера','Cabeza de creeper','#70a644','#263e22']]
]);
const QC_BANNER_MOTIFS=[
 [null,'','','',''],
 [12711,'Flower','Цветок','Квітка','Flor',QC_DYE_FLOWERS[0][0]],
 [12712,'Creeper','Крипер','Кріпер','Creeper',12710],
 [12713,'Skull','Череп','Череп','Cráneo',305],
 [12714,'Thing','Эмблема','Емблема','Emblema',QC_ENCHANTED_APPLE]
];
const QC_BANNER_PALETTE=[...QC_GLASS_PALETTE.filter(([,dye])=>dye),
 [QC_MAGENTA_WOOL,QC_MAGENTA_DYE,'#be4fc4','Magenta','Пурпурный','Пурпуровий','Magenta']];
const QC_BANNERS=new Map(),QC_BANNER_CATALOG=[],QC_DECOR_LOOM_RECIPES=[];
const QC_DECOR_GHAST_SONG={beat:.54,key:207.65,seq:[0,7,null,10,15,null,12,7,3,10,15,17,null,15,7,null],bass:[0,3,5,0],voice:'triangle'};
QC_SONGS[QC_GHAST_DISC]=QC_DECOR_GHAST_SONG;
function qcDecorRect(ctx,x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)}
function qcDecorTile(tile,owner,fill,paint){
 if(!qcAtlasClaim(tile,'decoration/'+owner))throw new Error('Duplicate decoration tile '+tile);
 COL[tile]=fill;cx.save();cx.translate(qcAtlasTileX(tile),qcAtlasPixelY(tile));
 try{qcDecorRect(cx,0,0,16,16,fill);paint?.(cx)}finally{cx.restore()}
 return tile;
}
function qcDecorGrain(c,kind){
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const v=(x*31+y*23+x*y*13)%41;
  if(v<7||v>37)qcDecorRect(c,x,y,1,1,v<7?(kind==='concrete'?'#0000000f':'#00000025'):'#ffffff24');
 }
}
for(const [i,[id,en,ru,uk,es]] of [
 [QC_MAGENTA_WOOL,'Magenta Wool','Пурпурная шерсть','Пурпурова вовна','Lana magenta'],
 [QC_MAGENTA_DYE,'Magenta Dye','Пурпурный краситель','Пурпуровий барвник','Tinte magenta'],
 [QC_MAGENTA_POWDER,'Magenta Concrete Powder','Пурпурный сухой бетон','Пурпуровий сухий бетон','Hormigón en polvo magenta'],
 [QC_MAGENTA_CONCRETE,'Magenta Concrete','Пурпурный бетон','Пурпуровий бетон','Hormigón magenta']
].entries()){
 qcNameItem(id,[en,ru,uk,es]);
 if(id===QC_MAGENTA_DYE){ITEM_EMOJI[id]='◆';continue}
 const tile=qcDecorTile(1300+i,'magenta-'+id,'#be4fc4',c=>qcDecorGrain(c,i===3?'concrete':'cloth'));
 T[id]=[tile,tile,tile];
}
QC_BED_WOOL.push(QC_MAGENTA_WOOL);
const qcMagentaBed=QC_BEDS.get(QC_MAGENTA_BED);
for(const [tile,head] of [[qcMagentaBed.tile,false],[qcMagentaBed.headTile,true]]){
 qcDecorTile(tile,head?'magenta-bed-head':'magenta-bed-foot','#be4fc4',c=>{
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const seam=x===1||x===14||y===2||y===13,join=x===7||x===8,tuck=head&&y>=2&&y<=4;
   const tint=seam&&(x+y)%3!==0?.69:tuck?1.24:(x+2*y)%13===0&&!join?1.13:join?.95:1;
   if(tint===1)continue;
   const rgb=[190,79,196].map(ch=>Math.round(Math.min(255,ch*tint+(tuck?7:0))));
   qcDecorRect(c,x,y,1,1,'rgb('+rgb.join(',')+')');
  }
 });
}
qcConcreteByPowder.set(QC_MAGENTA_POWDER,QC_MAGENTA_CONCRETE);
qcConcreteBlocks.add(QC_MAGENTA_CONCRETE);
QC_SIGN_DYES.set(QC_MAGENTA_DYE,'#be4fc4');
qcNameItem(QC_LOOM,['Loom','Ткацкий станок','Ткацький верстат','Telar']);
const loomTop=qcDecorTile(1304,'loom-top','#b98b56',c=>{
 for(let y=2;y<15;y+=3)qcDecorRect(c,0,y,16,1,'#734b32');
 qcDecorRect(c,3,3,10,10,'#74492e');for(let x=4;x<13;x+=2)qcDecorRect(c,x,3,1,10,'#dfc8aa');
});
const loomSide=qcDecorTile(1305,'loom-side','#9e7046',c=>{
 qcDecorRect(c,2,3,12,10,'#513224');qcDecorRect(c,3,3,10,2,'#c49b6b');
 for(let x=4;x<13;x+=2)qcDecorRect(c,x,5,1,7,'#e2d6bf');qcDecorRect(c,2,12,12,2,'#c49b6b');
});
T[QC_LOOM]=[loomTop,loomSide,4];QC_AXE_BLOCKS.add(QC_LOOM);
qcNameItem(QC_GHAST_DISC,['White Disc · Floating Ash','Белая пластинка «Пепел в воздухе»','Біла платівка «Попіл у повітрі»','Disco blanco «Ceniza flotante»']);
ITEM_EMOJI[QC_GHAST_DISC]='💿';
function qcBannerMark(c,index,x,y,w,h,tint){
 if(!index)return;
 const fill=(a,b,d,e)=>qcDecorRect(c,x+a*w/16,y+b*h/16,d*w/16,e*h/16,tint);
 if(index===1){fill(6,3,4,10);fill(3,6,10,4);fill(4,4,2,2);fill(10,4,2,2);fill(4,10,2,2);fill(10,10,2,2)}
 else if(index===2){fill(3,4,4,4);fill(9,4,4,4);fill(7,8,2,5);fill(5,11,2,3);fill(9,11,2,3)}
 else if(index===3){fill(4,3,8,3);fill(3,6,3,4);fill(10,6,3,4);fill(6,8,4,3);fill(5,11,6,3);fill(7,5,2,3)}
 else {fill(7,2,2,12);fill(2,7,12,2);fill(4,4,3,3);fill(9,9,3,3)}
}
for(const [pattern,[patternId,en,ru,uk,es,ingredient]] of QC_BANNER_MOTIFS.entries()){
 if(pattern){
  ITEM_EMOJI[patternId]='▧';qcNameItem(patternId,[en+' Banner Pattern','Узор флага: '+ru,'Візерунок прапора: '+uk,'Estampado: '+es]);
  RECIPES.push({out:patternId,n:1,req:[[QC_PAPER,1],[ingredient,1]]});
 }
 for(const [color,[wool,,hex,name,rr,uu,ss]] of QC_BANNER_PALETTE.entries()){
  const id=12730+16*pattern+color,bright=parseInt(hex.slice(1,3),16)+parseInt(hex.slice(3,5),16)+parseInt(hex.slice(5,7),16)>448,
   mark=bright?'#382c46':'#f0dcab',tile=qcDecorTile(1320+16*pattern+color,'banner-'+id,hex,c=>{
    qcDecorGrain(c,'cloth');qcBannerMark(c,pattern,0,0,16,16,mark);
    qcDecorRect(c,0,0,1,16,'#37243732');qcDecorRect(c,15,0,1,16,'#ffffff30');
   });
  QC_BANNERS.set(id,{color,pattern,hex,mark,tile});
  if(!pattern)QC_BANNER_CATALOG.push(id);
  T[id]=[tile,tile,tile];SHAPED.add(id);
  qcNameItem(id,[name+' Banner'+(pattern?' · '+en:''),rr+' флаг'+(pattern?' · '+ru:''),uu+' прапор'+(pattern?' · '+uk:''),'Estandarte '+ss.toLowerCase()+(pattern?' · '+es:'')]);
  const recipe=pattern?{out:id,n:1,loom:true,req:[[12730+color,1]],patternId}:{out:id,n:1,req:[[wool,6],[57,1]]};
  RECIPES.push(recipe);if(pattern)QC_DECOR_LOOM_RECIPES.push(recipe);
  const shield={out:QC_SHIELD,n:1,loom:true,req:[[QC_SHIELD,1],[id,1]],shieldBanner:id};
  RECIPES.push(shield);QC_DECOR_LOOM_RECIPES.push(shield);
 }
}
for(const [i,[id,[en,ru,uk,es,base,mark]]] of [...QC_DECOR_HEADS.entries()].entries()){
 const side=qcDecorTile(1410+2*i,'head-side-'+id,base,c=>qcDecorGrain(c,'concrete'));
 const face=qcDecorTile(side+1,'head-face-'+id,base,c=>{
  qcDecorGrain(c,'concrete');
  if(id!==12708){qcDecorRect(c,4,6,3,2,mark);qcDecorRect(c,9,6,3,2,mark)}
  if(id===12708){qcDecorRect(c,3,5,3,2,'#8b6054');qcDecorRect(c,10,5,3,2,'#8b6054');qcDecorRect(c,4,7,2,1,'#3d2b30');qcDecorRect(c,10,7,2,1,'#3d2b30');qcDecorRect(c,3,9,2,2,'#be806f');qcDecorRect(c,11,9,2,2,'#be806f')}
  else if(id===12710)qcBannerMark(c,2,3,2,10,13,mark);
  else if(id===12707){qcDecorRect(c,6,10,4,1,mark);qcDecorRect(c,7,9,2,1,mark)}
  else qcDecorRect(c,6,10,4,1,mark);
 });
 T[id]=[side,face,side];SHAPED.add(id);qcNameItem(id,[en,ru,uk,es]);
}
RECIPES.push(
 {out:QC_MAGENTA_DYE,n:2,req:[[144,1],[145,1]]},
 {out:QC_MAGENTA_WOOL,n:1,req:[[38,1],[QC_MAGENTA_DYE,1]]},
 {out:QC_MAGENTA_POWDER,n:1,req:[[QC_CLAY,1],[QC_MAGENTA_DYE,1]]},
 {out:QC_LOOM,n:1,req:[[4,2],[QC_STRING,2]]}
);
tex.needsUpdate=true;
const QC_DRAGON_TROPHY=12709,QC_DRAGON_JAW_FLAG=16;
const qcTrophyModels=new Map();
const qcTrophyRows=[
 [12706,'#759a52','#354e36','#969a70',[[[4.1,6.5,4,11.9,8.2,12.1],2],[[5.4,1.2,11.7,10.6,2.6,12.5],0]]],
 [12707,'#d4cfb3','#5a544b','#f1e7c2',[[[4.7,.15,4.9,11.3,1.8,12.5],2],[[4.15,2.1,10.8,5.9,4.2,12.5],0],[[10.1,2.1,10.8,11.85,4.2,12.5],0]]],
 [12708,'#ce8e6e','#9a5b52','#e7aa91',[[[1.8,3.5,6.7,4.5,7.5,9.3],0],[[11.5,3.5,6.7,14.2,7.5,9.3],0],[[1.9,4,9.2,3.65,6.8,9.45],1],[[12.35,4,9.2,14.1,6.8,9.45],1],[[5.65,1.85,11.5,10.35,4.1,14],2],[[6.35,2.5,13.92,7.2,3.2,14.1],1],[[8.8,2.5,13.92,9.65,3.2,14.1],1]]],
 [12709,'#393047','#242031','#655474',[[[4.25,5.4,4.3,5.9,9.85,6.05],2],[[10.1,5.4,4.3,11.75,9.85,6.05],2],[[4.9,1.65,11.15,11.1,4.7,15.5],0],[[5.15,1.3,11.1,10.85,2.02,15.2],1],[[5.55,1.15,13.4,6.4,2,14.25],2],[[9.6,1.15,13.4,10.45,2,14.25],2]]],
 [12710,'#70a54b','#3d632e','#83b55b',[[[4.1,2.25,11.7,5.2,5.1,12.25],2],[[10.8,2.25,11.7,11.9,5.1,12.25],2],[[6.5,.2,11.7,9.5,1.1,12.3],1]]],
 [305,'#5a596b','#30313e','#817a8b',[[[4.85,.15,4.3,11.15,1.65,12.7],0],[[4.1,4.7,11.5,7.4,6.1,12.65],1],[[8.6,4.7,11.5,11.9,6.1,12.65],1],[[6.1,1.65,11.7,7.15,2.35,12.3],2],[[8.85,1.65,11.7,9.9,2.35,12.3],2]]]
];
for(const [index,[id,base,dark,bright,details]] of qcTrophyRows.entries()){
 const skull=id===305,side=skull?qcDecorTile(1458,'wither-skull-side',base,c=>qcDecorGrain(c,'concrete')):1410+index*2;
 const face=skull?qcDecorTile(1459,'wither-skull-face',base,c=>{
  qcDecorGrain(c,'concrete');qcDecorRect(c,3,6,4,3,'#181724');qcDecorRect(c,9,6,4,3,'#181724');qcDecorRect(c,7,9,2,2,'#2e2837');qcDecorRect(c,5,12,6,1,'#2d2838');
 }):side+1;
 T[id]=[side,face,side];SHAPED.add(id);
 QC_GEAR_ARMOR.set(id,{slot:0,points:0,max:0,cosmetic:true});
 const tiles=[base,dark,bright].map((color,i)=>qcDecorTile(1440+index*3+i,'trophy-detail-'+id+'-'+i,color,c=>qcDecorGrain(c,'concrete')));
 qcTrophyModels.set(id,[[4,0,4,12,8,12,[side,side,side,face]],...details.map(([box,tone])=>[...box,Array(3).fill(tiles[tone])])]);
}
const qcTrophyHead=id=>qcTrophyModels.has(+id);
function qcTrophyFace(part,normal){
 return part[6][normal[1]>0?0:normal[1]<0?2:normal[2]>0&&part[6].length===4?3:1];
}
tex.needsUpdate=true;
const qcBannerAnchorBox=[[1,8,6.5,15,15,9.5]];
const qcTrophySupport=[[0,-1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,1,0]];
function qcTrophyTurn(turn,inverted,[x,y,z],size=16){
 for(let i=0;i<turn;i++)[x,z]=[size-z,x];
 return [x,inverted?size-y:y,z];
}
const qcTrophyMounts=Array.from({length:12},(_,mount)=>{
 const inverted=mount>=8,wall=mount>=4&&mount<8,turn=mount%4;
 const faces=qcMeshFaces.map(([normal,,corners])=>({
  normal,
  uv:new Map(corners.map(([x,y,z,u,v])=>[qcTrophyTurn(turn,inverted,[x,y,z],1).join(),[u,v]]))
 }));
 return {turn,inverted,wall,support:qcTrophySupport[inverted?5:wall?1+(turn+3)%4:0],faceMap:qcMeshFaces.map(([, ,corners])=>{
  const source=faces.find(({uv})=>corners.every(point=>uv.has(point.slice(0,3).join())));
  return [source.normal,corners.map(point=>source.uv.get(point.slice(0,3).join()))];
 })};
});
function qcTrophyWorldParts(parts){return qcTrophyMounts.map(({wall,turn,inverted})=>parts.map(([x,y,z,X,Y,Z,material])=>{
 const a=qcTrophyTurn(turn,inverted,[x,wall?y+3:y,wall?z-4:z]),b=qcTrophyTurn(turn,inverted,[X,wall?Y+3:Y,wall?Z-4:Z]);
 return [...a.map((v,i)=>Math.min(v,b[i])),...a.map((v,i)=>Math.max(v,b[i])),material];
}))}
const qcTrophyWorldModels=new Map([...qcTrophyModels].map(([id,parts])=>[id,qcTrophyWorldParts(parts)]));
function qcDragonJawModels(amount){return qcTrophyWorldParts(qcTrophyModels.get(QC_DRAGON_TROPHY).flatMap(part=>{
 if(part[0]!==5.15||part[2]!==11.1)return [part]; // Lower jaw only, not the upper teeth.
 const [x,,,X,,,material]=part;
 const step=(lo,z,hi,Z)=>[x,mix(1.3,lo,amount),z,X,mix(2.02,hi,amount),Z,material];
 return [step(.76,11.1,1.58,12.5),step(.44,12.5,1.22,14),step(.14,14,.97,15.2)];
}))}
const qcDragonOpenModels=qcDragonJawModels(1);
const qcDragonVisualModels=[qcTrophyWorldModels.get(QC_DRAGON_TROPHY),qcDragonJawModels(1/3),qcDragonJawModels(2/3),qcDragonOpenModels];
function qcDragonTrophyAxisValid(axis){return axis>=0&&(axis&15)<12&&(axis&~31)===0}
const qcDragonJawTransitions=new Map();
let qcDragonJawWorld=null;
function qcDragonJawReset(){
 if(qcDragonJawWorld!==data){qcDragonJawTransitions.clear();qcDragonJawWorld=data;}
}
function qcDragonJawBegin(x,y,z,previous,next,now=performance.now()){
 if((previous&15)!==(next&15)||!((previous^next)&QC_DRAGON_JAW_FLAG))return;
 qcDragonJawReset();
 const owner=idx(x,y,z),running=qcDragonJawTransitions.get(owner);
 if(reducedMotion.matches||Math.abs(P.x-x)>12||Math.abs(P.y-y)>12||Math.abs(P.z-z)>12){
  qcDragonJawTransitions.delete(owner);return;
 }
 if(!running&&qcDragonJawTransitions.size>=16)return;
 const from=running?.stage??(previous&QC_DRAGON_JAW_FLAG?3:0),to=next&QC_DRAGON_JAW_FLAG?3:0;
 if(from===to){qcDragonJawTransitions.delete(owner);return;}
 qcDragonJawTransitions.set(owner,{x,y,z,from,to,stage:from,start:now});
}
function qcDragonJawVisual(id,x,y,z){
 if(id!==QC_DRAGON_TROPHY||qcDragonJawWorld!==data||!qcDragonJawTransitions.size)return null;
 const phase=qcDragonJawTransitions.get(idx(x,y,z));
 return phase?qcDragonVisualModels[phase.stage][qcTorchMount(x,y,z)&15]:null;
}
function qcDragonJawTick(now){
 qcDragonJawReset();
 let work=0;
 for(const [owner,transition] of qcDragonJawTransitions){
  const {x,y,z,from,to,start}=transition;
  if(get(x,y,z)!==QC_DRAGON_TROPHY){qcDragonJawTransitions.delete(owner);continue;}
  const distance=Math.abs(to-from),passed=Math.min(distance,Math.max(0,Math.floor((now-start)/60)));
  const stage=reducedMotion.matches?to:from+Math.sign(to-from)*passed;
  if(stage===transition.stage)continue;
  transition.stage=stage;
  if(stage===to)qcDragonJawTransitions.delete(owner);
  qc15MarkMeshCell(x,z,0);qc15QueueConfirmedMesh(x,y,z,false);
  if(++work>=4)break;
 }
}
function qcDragonJawChanged(p,open){
 const [x,y,z]=p,k=idx(x,y,z),old=qcTorchMount(x,y,z),next=(old&15)|(open?QC_DRAGON_JAW_FLAG:0);
 if(old===next)return;
 qcDragonJawBegin(x,y,z,old,next);
 if(next)qcBlockAxes.set(k,next);else qcBlockAxes.delete(k);
 dirty=true;qc15Patch(x,y,z);qc15MarkMeshCell(x,z);qc15QueueConfirmedMesh(x,y,z,false);
}
function qcTrophyMountAt(x,y,z){return qcTrophyMounts[qcTorchMount(x,y,z)&15]||qcTrophyMounts[0]}
function qcDecorShape(id,x,y,z){if(QC_BANNERS.has(id))return qcBannerAnchorBox;
 const model=qcTrophyWorldModels.get(id);if(!model)return null;
 const axis=qcTorchMount(x,y,z);
 return (id===QC_DRAGON_TROPHY&&(axis&QC_DRAGON_JAW_FLAG)?qcDragonOpenModels:model)[axis&15]||model[0];}
function qcTrophyPlacement(pos,hit){
 const [dx,dy,dz]=pos.map((coord,i)=>hit.c[i]-coord);
 if(Math.abs(dx)+Math.abs(dy)+Math.abs(dz)!==1||!qcVillageBellSupportBlock(get(...hit.c)))return -1;
 const turn=(4-(Math.round(P.yaw/(Math.PI/2))%4))%4;
 if(dy)return (dy>0?8:0)+turn;
 return dx>0?5:dz>0?6:dx<0?7:4;
}
function qcTrophySupportChanged(x,y,z,was,id){
 if(!qcVillageBellSupportBlock(was)||qcVillageBellSupportBlock(id)||qc15Guest())return;
 for(const [dx,dy,dz] of qcTrophySupport){
  const a=x-dx,b=y-dy,c=z-dz,head=get(a,b,c);
  if(!qcTrophyHead(head))continue;
  const support=qcTrophyMountAt(a,b,c).support;
  if(support[0]!==dx||support[1]!==dy||support[2]!==dz)continue;
  setBlock(a,b,c,0,true);
  if(gameMode==='survival')spawnDrop(a+.5,b+.3,c+.5,head);
 }
}
function qcBannerVisualParts(id){
 const row=QC_BANNERS.get(id);if(!row)return null;
 return [[1,12,7,15,14,10,4],[2,-15,8,14,12,9,row.tile]];
}
function qcBannerMeshV(part,py){return part[1]<0?(py*16-part[1])/(part[4]-part[1]):py}
function qcDecorHeadFor(m){
 return ({zombie:12706,'zombie-villager':12706,skeleton:12707,piglin:12708,wither_skeleton:305,dragon:12709,creeper:12710})[m.qcType]||
 ({zombie:12706,skeleton:12707,creeper:12710})[m.kind]||(m.creeper?12710:0);
}
function qcDecorExtraLoot(m,rand=Math.random){
 if(m.qcDecorHead)return [[m.qcDecorHead,1]];
 if(m.qcType==='wither_skeleton'&&m.qcPlayerLooting!==undefined&&rand()<.025+Math.min(3,m.qcPlayerLooting)*.01)return [[305,1]];
 if(m.qcType==='ghast'&&rand()<.12)return [[QC_GHAST_DISC,1]];
 if(m.qcDecorSkeletonShot&&rand()<.72)return [[320+Math.floor(rand()*3),1]];
 return [];
}
function qcDecorPaint(c,id,size=32){
 const banner=QC_BANNERS.get(id),head=QC_DECOR_HEADS.get(id);
 if(!banner&&!head&&!QC_BANNER_MOTIFS.some(v=>v[0]===id&&v[0]))return false;
 c.save();c.scale(size/32,size/32);
 const r=(x,y,w,h,color)=>qcDecorRect(c,x,y,w,h,color);
 if(banner){
  r(6,5,20,3,'#8b603c');r(8,8,16,20,banner.hex);r(8,8,1,20,'#2b1e384c');
  qcBannerMark(c,banner.pattern,8,8,16,20,banner.mark);
 }else if(head){
  r(7,7,18,18,head[4]);r(10,12,4,4,head[5]);r(18,12,4,4,head[5]);r(14,18,4,2,head[5]);
 }else{
  r(7,4,18,24,'#d4b990');r(8,5,16,21,'#f2dfb8');qcBannerMark(c,QC_BANNER_MOTIFS.findIndex(v=>v[0]===id),8,6,16,19,'#6e544e');
 }
 c.restore();return true;
}
function qcShieldBanner(id,row){return +id===QC_SHIELD&&QC_BANNERS.has(row?.banner)?row.banner:0}
function qcShieldBannerPaint(c,value){
 const banner=QC_BANNERS.get(value);if(!banner)return;
 qcDecorRect(c,9,7,14,14,banner.hex);qcDecorRect(c,11,21,10,2,banner.hex);qcDecorRect(c,13,23,6,2,banner.hex);
 qcBannerMark(c,banner.pattern,9,7,14,16,banner.mark);
}
let qcLoomPos=null;
function qcLoomInteract(h){
 if(!h||get(...h.c)!==QC_LOOM||sneakDown())return false;
 openInv(true,'loom',h.c);return true;
}
function qcLoomRecipe(r){
 if(!r?.loom||gameMode==='spectator')return false;
 const surv=gameMode==='survival';
 if(surv&&((r.patternId&&!(P.inv[r.patternId]>0))||r.req.some(([id,n])=>(P.inv[id]||0)<n)))return false;
 const old=r.shieldBanner?qcInvWear[QC_SHIELD]?.[0]:null;
 const wear=r.shieldBanner?[{r:qcWearValue(QC_SHIELD,old),e:qcStoredEnchantments(old),banner:r.shieldBanner}]:undefined;
 if(surv)for(const [id,n] of r.req)qcTakeInvStack(id,0,n);
 giveToHotbar(r.out,r.n,wear);dirty=true;sfx('craft');save();
 return true;
}
function qcRenderLoom(){
 const g=$('craft-grid'),names=tr().items,surv=gameMode==='survival';
 g.classList.add('qc-craft-recipes');
 const h=document.createElement('p');h.textContent=qc13Text('Loom: decorate a banner or shield','Ткацкий станок: узоры флагов и щитов','Ткацький верстат: візерунки прапорів і щитів','Telar: decora un estandarte o escudo');g.append(h);
 const recipes=QC_DECOR_LOOM_RECIPES.filter(r=>!surv||r.req.every(([id,n])=>(P.inv[id]||0)>=n));
 if(!recipes.length){
  const empty=document.createElement('p');empty.textContent=qc13Text('Bring a banner and a pattern, or a banner and a shield.','Нужен флаг и узор или флаг и щит.','Потрібні прапор і візерунок або прапор і щит.','Lleva un estandarte y un estampado, o un escudo.');g.append(empty);
 }
 for(const r of recipes){
  const available=!surv||!r.patternId||P.inv[r.patternId]>0;
  const b=document.createElement('button'),c=qcCloneIcon(r.out),label=document.createElement('span');
  b.className='craft-btn';b.disabled=!available;b.style.cssText='display:flex;align-items:center;gap:.65rem;text-align:left';
  c.style.cssText='width:32px;height:32px;flex:none';
  if(r.shieldBanner)qcShieldBannerPaint(c.getContext('2d'),r.shieldBanner);
  label.textContent=names[r.out]+' · '+(r.patternId?names[r.patternId]:names[r.shieldBanner]);b.append(c,label);
  b.onclick=()=>{if(!qcLoomPos||get(...qcLoomPos)!==QC_LOOM)return;if(typeof qc15Action==='function'&&qc15Action('craft',{recipe:RECIPES.indexOf(r)}))return;
   if(qcLoomRecipe(r))openInv(true);
  };g.append(b);
 }
}

