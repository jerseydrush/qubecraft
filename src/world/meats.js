'use strict';
const QC_RAW_CHICKEN=13230,QC_COOKED_CHICKEN=13231,QC_RAW_RABBIT=13232,QC_COOKED_RABBIT=13233,
 QC_RAW_BEEF=13234,QC_COOKED_BEEF=13235,QC_RAW_PORK=13236,QC_COOKED_PORK=13237;
const QC_MEAT_FOODS=[
 [QC_RAW_CHICKEN,2,1.2,'Raw Chicken','Сырая курятина','Сира курятина','Pollo crudo'],
 [QC_COOKED_CHICKEN,6,7.2,'Cooked Chicken','Жареная курятина','Смажена курятина','Pollo cocido'],
 [QC_RAW_RABBIT,3,1.8,'Raw Rabbit','Сырая крольчатина','Сира кролятина','Conejo crudo'],
 [QC_COOKED_RABBIT,5,6,'Cooked Rabbit','Жареная крольчатина','Смажена кролятина','Conejo cocido'],
 [QC_RAW_BEEF,3,1.8,'Raw Beef','Телятина','Телятина','Ternera cruda'],
 [QC_COOKED_BEEF,8,12.8,'Steak','Стейк','Стейк','Bistec'],
 [QC_RAW_PORK,3,1.8,'Raw Porkchop','Сырая свинина','Сира свинина','Chuleta de cerdo cruda'],
 [QC_COOKED_PORK,8,12.8,'Cooked Porkchop','Жареная свинина','Смажена свинина','Chuleta de cerdo cocida']
];
const qcFoodSaturation=new Map(QC_MEAT_FOODS.map(([id,,saturation])=>[id,saturation]));
const qcMeatTiles=new Map(QC_MEAT_FOODS.map(([id],i)=>[id,1524+i]));
const qcMeatCooked=new Map([[QC_RAW_CHICKEN,QC_COOKED_CHICKEN],[QC_RAW_RABBIT,QC_COOKED_RABBIT],[QC_RAW_BEEF,QC_COOKED_BEEF],[QC_RAW_PORK,QC_COOKED_PORK]]);
function qcMeatRecipes(){return [...qcMeatCooked].map(([id,out])=>({out,n:1,req:[[id,1],[33,1]],furnace:true}));}
function qcFoodSat(value,hunger=20){return typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(20,hunger,value)):0;}
function qcEatFoodNutrition(player,id){
 player.hg=Math.min(20,player.hg+FOOD_VAL[id]);
 player.qcSat=qcFoodSat(qcFoodSat(player.qcSat,player.hg)+(qcFoodSaturation.get(id)||0),player.hg);
}
function qcSpendFood(player,amount){
 const reserve=qcFoodSat(player.qcSat,player.hg),take=Math.min(amount,reserve);
 player.qcSat=reserve-take;player.hg=Math.max(0,player.hg-(amount-take));
}
const qcMeatColors=[
 ['#6c3446','#cf797a','#eaa4a0','#ffe0cb','#fff1df'],
 ['#653320','#ad602f','#d88c49','#ffc379','#f9e4a9'],
 ['#803d4c','#bc6270','#ea9395','#ffc3af','#fff1dd'],
 ['#573023','#985032','#c77545','#eba467','#f5d1a5'],
 ['#682032','#a73545','#df5a61','#f38d88','#ffbcb1'],
 ['#4a291f','#7a3b2a','#ae5939','#d78150','#e8b37c'],
 ['#843b59','#cf6a84','#ee8ca0','#f7b2b8','#ffe0d5'],
 ['#703824','#b56543','#dd8c61','#edaf7b','#fae2bc']
];
const qcMeatBody=(species,x,y)=>{
 if(species===0)return ((x-6.2)/4.8)**2+((y-6.5)/4.6)**2<=1;
 if(species===1)return ((x-6.2)/4.5)**2+((y-6.5)/3.0)**2<=1||((x-8.4)/3.2)**2+((y-8.4)/3.8)**2<=1;
 if(species===2)return x>=1&&x<=14&&y>=3&&y<=12&&((x-7.1)/6.2)**2+((y-7.3)/5.3)**2<1&&x+.7*y<19.7;
 return ((x-7.7)/6.4)**2+((y-7.5)/4.4)**2<1&&x+.46*y>4.9;
};
const qcMeatBone=(species,x,y)=>{
 if(species===0)return x>=8&&y>=8&&x<=14&&y<=14&&Math.abs(x-y)<=1||x>=11&&y>=11&&x<=14&&y<=14&&x+y>=23&&x+y<=26;
 if(species===1)return x>=9&&x<=13&&y>=9&&y<=13&&Math.abs(x-y+1)<=1||x===13&&y===12;
 if(species===3)return x>=2&&x<=4&&y>=6&&y<=9&&Math.abs(x-3)+Math.abs(y-7)<3;
 return false;
};
function qcRegisterMeats(){
 for(const [i,[id,nutrition,,...names]] of QC_MEAT_FOODS.entries()){
  FOOD_VAL[id]=nutrition;ITEM_EMOJI[id]='◈';qcNameItem(id,names);
  const tile=qcMeatTiles.get(id),species=i>>1,palette=qcMeatColors[i];
  if(!qcAtlasClaim(tile,'meat/'+id))continue;
  const tx=qcAtlasTileX(tile),ty=qcAtlasPixelY(tile);
  cx.clearRect(tx,ty,16,16);
  for(let y=1;y<15;y++)for(let x=1;x<15;x++){
   const meat=qcMeatBody(species,x,y),bone=qcMeatBone(species,x,y);if(!meat&&!bone)continue;
   const edge=![[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>qcMeatBody(species,x+a,y+b)||qcMeatBone(species,x+a,y+b));
   const fiber=(x+2*y)%7===0||species===2&&x>4&&x<11&&Math.abs(y-(6+Math.floor((x-4)/2)))<1;
   const n=(x*17+y*29+x*y*3)%23;
   const tone=bone&&!meat?(n<7?3:4):edge?0:fiber?3:y>9||n<7?1:2;
   cx.fillStyle=palette[tone];cx.fillRect(tx+x,ty+y,1,1);
  }
 }
 tex.needsUpdate=true;
}
function qcPaintMeat(c,id){
 const tile=qcMeatTiles.get(id);if(tile===undefined)return false;
 c.imageSmoothingEnabled=false;c.drawImage(atlas,qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16,0,0,32,32);return true;
}
