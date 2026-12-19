'use strict';
// New quartz shapes keep direction in their stable block IDs, like other stone sets.
const QC_QUARTZ_BLOCK=13250,QC_POLISHED_QUARTZ=13262;
const qcQuartzFamilies=[
 [QC_QUARTZ_BLOCK,1533,['Quartz Block','Кварцевый блок','Кварцовий блок','Bloque de cuarzo'],['Quartz Slab','Кварцевая плита','Кварцова плита','Losa de cuarzo'],['Quartz Stairs','Кварцевые ступени','Кварцові сходи','Escaleras de cuarzo'],['Quartz Wall','Кварцевая стена','Кварцова стіна','Muro de cuarzo']],
 [QC_POLISHED_QUARTZ,1535,['Polished Quartz','Полированный кварц','Полірований кварц','Cuarzo pulido'],['Polished Quartz Slab','Плита из полированного кварца','Плита з полірованого кварцу','Losa de cuarzo pulido'],['Polished Quartz Stairs','Ступени из полированного кварца','Сходи з полірованого кварцу','Escaleras de cuarzo pulido'],['Polished Quartz Wall','Стена из полированного кварца','Стіна з полірованого кварцу','Muro de cuarzo pulido']]
];
function qcQuartzPaintTile(tile,owner,colorAt){
 if(!qcAtlasClaim(tile,owner))return;
 const tx=qcAtlasTileX(tile),ty=qcAtlasPixelY(tile);
 cx.clearRect(tx,ty,16,16);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const color=colorAt(x,y);
  if(color){cx.fillStyle=color;cx.fillRect(tx+x,ty+y,1,1);}
 }
}
function qcPaintQuartz(c,id){
 if(id!==QC_RS_QUARTZ)return false;
 const crystal=['.........11.....','........1221....','.......12331....','......122321....','.....1223321....','....12233321....','...12233321.....','..112333211.....','..1233321221....','..1233212321....','..1232123321....','...12123321.....','....112321......','.....1121.......','......11........'];
 const palette=['#756978','#c1afb1','#fff4e6'];
 c.save();c.scale(c.canvas.width/16,c.canvas.height/16);
 for(let y=0;y<crystal.length;y++)for(let x=0;x<crystal[y].length;x++){
  const color=palette[+crystal[y][x]-1];if(color){c.fillStyle=color;c.fillRect(x,y+1,1,1);}
 }
 c.restore();return true;
}
function qcRegisterQuartz(){
 for(const [base,tile,blockName,slabName,stairsName,wallName] of qcQuartzFamilies){
  const smooth=base===QC_POLISHED_QUARTZ,lower=base+1,upper=base+2,stairs=base+3,wall=base+11;
  const light=smooth?['#e1d8d1','#e9e0d9','#ede5dd','#f0e9e2']:['#cfc1b9','#e0d5cd','#e9ded6','#f1e8de'];
  for(const side of smooth?[0]:[0,1]){
   COL[tile+side]=light[2];
   qcQuartzPaintTile(tile+side,'quartz/'+base+'/'+side,(x,y)=>{
    const noise=(x*13+y*29+(x*y)%11)%27;
    if(smooth)return light[noise<2?0:noise>22?3:(side?1:2)];
    const vein=(x+Math.floor(y/2)*3+Math.floor(y/5)*2)%16;
    return light[vein<2&&noise<16?0:noise<7?1:noise>19?3:2];
   });
  }
  T[base]=[tile,smooth?tile:tile+1,tile];qcNameItem(base,blockName);QC_PICK_BLOCKS.add(base);
  SLABS.push([lower,upper,base,...slabName]);
  for(const id of [lower,upper]){T[id]=T[base];SHAPED.add(id);QC_PICK_BLOCKS.add(id);SLAB_VARIANTS.set(id,{lower,upper,block:base,top:id===upper});qcNameItem(id,slabName);}
  for(let i=0;i<8;i++){
   const id=stairs+i;T[id]=T[base];SHAPED.add(id);QC_PICK_BLOCKS.add(id);
   qcStairs.set(id,{block:base,stairs,dir:i%4,top:i>=4});qcNameItem(id,stairsName);
  }
  T[wall]=T[base];SHAPED.add(wall);QC_PICK_BLOCKS.add(wall);qcWalls.set(wall,{block:base});qcNameItem(wall,wallName);
  qcStoneCatalog.push(base,lower,stairs,wall);
  qcStoneRecipes.push({out:stairs,n:4,req:[[base,6]]},{out:wall,n:6,req:[[base,6]]});
 }
 tex.needsUpdate=true;
}
function qcQuartzRecipes(){
 return [{out:QC_QUARTZ_BLOCK,n:1,req:[[QC_RS_QUARTZ,4]]},{out:QC_POLISHED_QUARTZ,n:1,req:[[QC_QUARTZ_BLOCK,1],[33,1]],furnace:true}];
}
