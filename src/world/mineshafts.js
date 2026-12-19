'use strict';
// Versioned Overworld geometry; cart inventory lives only in the established transport save.
function qcMineshaftEntropy(x,y,z,salt){
 let value=Math.imul((seed|0)^salt,0x9e3779b1)^Math.imul(x,0x85ebca77)^Math.imul(y,0xc2b2ae3d)^Math.imul(z,0x27d4eb2f);
 value=Math.imul(value^(value>>>16),0x7feb352d);
 value=Math.imul(value^(value>>>15),0x846ca68b);
 return ((value^(value>>>16))>>>0)/4294967296;
}
function qcMineshaftLoot(pos,main){
 const [x,y,z]=pos,random=(salt)=>qcMineshaftEntropy(x,y,z,salt);
 const rows=[[33,4+Math.floor(random(10)*8)],[35,2+Math.floor(random(11)*5)],
  [QC_RAIL,3+Math.floor(random(12)*7)]];
 if(random(13)<.70)rows.push([31,1+Math.floor(random(14)*4)]);
 rows.push(random(15)<.5?[16,1+Math.floor(random(16)*3)]:[QC_REDSTONE_DUST,3+Math.floor(random(16)*7)]);
 if(main)rows.push([481,1]);
 const discs=Object.keys(QC_SONGS).map(Number).filter(validItem);
 if(discs.length&&(main||random(18)<.22))rows.push([discs[Math.floor(random(19)*discs.length)],1]);
 if(random(20)<(main?.28:.16))rows.push([89,1+(random(21)>.84?1:0)]);
 if(random(22)<(main?.65:.40))rows.push([QC_XP_BOTTLE,1+Math.floor(random(23)*4)]);
 const slots=Array(27).fill(null);
 for(let index=0;index<rows.length;index++){
  let slot=Math.floor(random(30+index)*27);
  while(slots[slot])slot=(slot+1)%slots.length;
  slots[slot]=rows[index];
 }
 return slots;
}
function qcMineshaftPlan(x,y,z,turn,num){
 const wing=qcMineshaftEntropy(x,y,z,173)<.5?-1:1;
 const length=12+Math.floor(qcMineshaftEntropy(x,y,z,174)*3),sideLength=8+Math.floor(qcMineshaftEntropy(x,y,z,175)*3);
 const point=(a,b,dy=0)=>turn?[x+b,y+dy,z+a]:[x+a,y+dy,z+b];
 const cells=new Map(),add=(a,b,cross)=>cells.set(a+':'+b,{a,b,cross});
 for(let a=-length;a<=length;a++)for(let b=-1;b<=1;b++)add(a,b,false);
 for(let q=2;q<=sideLength;q++)for(let a=4;a<=6;a++)add(a,q*wing,true);
 const two=qcMineshaftEntropy(x,y,z,176)<.43;
 if(two)for(let q=2;q<=sideLength-1;q++)for(let a=-7;a<=-5;a++)add(a,-q*wing,true);
 const natural=new Set([0,1,2,3,23,24,25,26,55,64,88,106,229,235,600,601,602,
  QC_DEEPSLATE,QC_COBBLED_DEEPSLATE,QC_ROOTED_DIRT,QC_COARSE_DIRT,QC_DRIPSTONE_BLOCK,
  QC_REDSTONE_ORE,QC_LAPIS_ORE,QC_EMERALD_ORE,...qcRawOreDrops.keys(),...qcDeepOreById.keys()]);
 let stone=0,air=0;
 for(const {a,b} of cells.values()){
  const [px,,pz]=point(a,b);
  if(px<3||pz<3||px>=N-3||pz>=N-3)return null;
  let roofDepth=0;for(let offset=3;offset<=10;offset++)if(qcSolid(get(px,y+offset,pz)))roofDepth++;
  if(roofDepth<3)return null;
  // Untouched raw terrain, after the existing structures: no vaults, fluids, or generated buildings.
  for(let dy=-1;dy<=3;dy++){
   const id=get(...point(a,b,dy));
   if(!natural.has(id))return null;
   if(dy>=0&&dy<3){if(id)stone++;else air++;}
  }
 }
 if(stone<(stone+air)*.65)return null;
 // Prefer a real cave connection. If no candidate touches a cave, the
 // final search may accept a buried gallery rather than carve a surface shaft.
 const endpoints=[point(-length-1,0),point(length+1,0),point(5,(sideLength+1)*wing)];
 const cave=endpoints.some(p=>get(...p)===0&&get(p[0],p[1]+1,p[2])===0);
 if(!cave&&num<32)return null;
 return {point,cells,length,sideLength,two,wing};
}
function qcGenerateMineshafts(){
 if(generatorVersion<20||qcDimension()!=='overworld'||!qcStructuresEnabled()||worldConfig.type==='flat')return [];
 // At most one small complex in this finite world; not all seeds contain one.
 if(qcMineshaftEntropy(0,0,0,0x53320)<.53)return [];
 let plan=null;
 for(let attempt=0;attempt<72&&!plan;attempt++){
  const margin=18,span=N-margin*2;
  const x=margin+Math.floor(qcMineshaftEntropy(attempt,0,0,220)*span);
  const z=margin+Math.floor(qcMineshaftEntropy(attempt,0,0,221)*span);
  const y=-20+Math.floor(qcMineshaftEntropy(attempt,0,0,222)*34);
  if(y<MIN_Y+3||y>H-6)continue;
  plan=qcMineshaftPlan(x,y,z,qcMineshaftEntropy(attempt,0,0,223)<.5,attempt);
 }
 if(!plan)return [];
 const {point,cells,length,sideLength,two,wing}=plan,set=(a,b,dy,id)=>qcBuild(...point(a,b,dy),id);
 for(const {a,b,cross} of cells.values()){
  for(let dy=0;dy<=2;dy++)set(a,b,dy,0);
  const floor=get(...point(a,b,-1));
  if(a%4!==0||!floor||loose(floor)||(!cross&&b===0))set(a,b,-1,4);
 }
 for(let a=-length+1;a<length;a++){
  // Broken pieces of track beyond each end; there is a long straight stretch for carts.
  if(Math.abs(a)<length-3||qcMineshaftEntropy(...point(a,0),224)<.45)set(a,0,0,QC_RAIL);
  if((a+length)%5!==2||[4,5,6,-7,-6,-5].includes(a))continue;
  for(const b of [-1,1]){set(a,b,0,53);set(a,b,1,53);}
  for(const b of [-1,0,1])set(a,b,2,4);
  const lampSide=(Math.floor((a+length)/5)&1)?-1:1;
  if(get(...point(a+1,lampSide))===0)set(a+1,lampSide,0,35);
  const webSide=-lampSide;
  if(get(...point(a-1,webSide,2))===0)set(a-1,webSide,2,QC_COBWEB);
 }
 for(const [center,direction,len] of [[5,wing,sideLength],...(two?[[-6,-wing,sideLength-1]]:[])]){
  for(let q=3;q<len;q++){
   const b=q*direction;
   if(q%4===0){
    for(const a of [center-1,center+1])set(a,b,0,53);
    for(const a of [center-1,center,center+1])set(a,b,2,4);
   }else if(q>4&&q%4!==3)set(center,b,0,QC_RAIL);
  }
  if(len>=8)set(center+1,(len-1)*direction,1,QC_COBWEB);
 }
 qcRememberStructure('mineshaft',point(0,0));
 const cartPositions=[point(-6,0),...(two?[point(7,0)]:[])];
 return cartPositions.map((pos,i)=>({pos,slots:qcMineshaftLoot(pos,i===0)}));
}
function qcPlaceNewMineshaftCarts(plans){
 if(typeof qcTransportNewLootCart!=='function')return;
 for(const {pos,slots} of plans)if(get(...pos)===QC_RAIL)qcTransportNewLootCart(pos,slots);
}

