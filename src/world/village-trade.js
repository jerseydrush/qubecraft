'use strict';
// Stable IDs from runtime/gameplay registries. Offer positions are part of saved stock state.
(function publishVillageTrade(scope){
 const emerald=586, wheat=1675, potato=5505, bread=16, apple=15, iron=31, coal=33, shield=10010,
  ironPick=90, paper=6001, book=6000, bookshelf=5804, lantern=222, glassPane=425, compass=10011, glass=7;
 const catalog=Object.freeze(Object.fromEntries(Object.entries({
  farmer:[[wheat,16,emerald,1,12],[potato,18,emerald,1,12],[emerald,1,bread,5,12],[emerald,1,apple,3,8]],
  smith:[[coal,18,emerald,1,10],[iron,5,emerald,1,8],[emerald,3,shield,1,6],[emerald,5,ironPick,1,4]],
  librarian:[[paper,24,emerald,1,12],[book,4,emerald,1,8],[emerald,3,bookshelf,1,8],[emerald,1,lantern,1,8]],
  cartographer:[[paper,28,emerald,1,10],[glassPane,16,emerald,1,8],[emerald,3,compass,1,5],[emerald,1,glass,4,8]],
  mason:[[466,10,emerald,1,12],[3,20,emerald,1,10],[emerald,1,6,8,10],[emerald,1,9001,4,10]],
  brewer:[[emerald,2,1160,1,8],[emerald,2,1161,1,8],[emerald,3,1163,1,6],[emerald,4,1162,1,5]],
  unemployed:[],nitwit:[]
 }).map(([role,offers])=>[role,Object.freeze(offers.map(Object.freeze))])));
 const roles=Object.freeze(Object.keys(catalog));
 const offers=role=>Object.hasOwn(catalog,role)?catalog[role]:[];
 function normalizeStocks(role,raw){
  return offers(role).map((entry,index)=>{
   const value=Array.isArray(raw)?raw[index]:undefined;
   return value===undefined?entry[4]:Number.isInteger(value)?Math.max(0,Math.min(entry[4],value)):0;
  });
 }
 const price=(offer,cured=false)=>cured===true?Math.max(1,Math.round(offer[1]*.8)):offer[1];
 function inspect(role,raw,index,inventory,cured=false){
  if(!Number.isInteger(index))return {ok:false,reason:'invalid'};
  const offer=offers(role)[index];if(!offer)return {ok:false,reason:'invalid'};
  const stock=normalizeStocks(role,raw);
  if(!stock[index])return {ok:false,reason:'sold'};
  const [input,,output,yieldCount]=offer,quantity=price(offer,cured),source=inventory.stacks(input),take=[];
  let missing=quantity,freedSlots=0;
  for(let slot=source.length-1;slot>=0&&missing;slot--){
   const count=Math.min(missing,source[slot]);if(!count)continue;
   take.push([slot,count]);missing-=count;if(count===source[slot])freedSlots++;
  }
  if(missing)return {ok:false,reason:'cost'};
  const cap=inventory.limit(output);
  const room=inventory.stacks(output).reduce((sum,count)=>sum+Math.max(0,cap-count),
   Math.max(0,inventory.maxSlots-inventory.usedSlots+freedSlots)*cap);
  if(room<yieldCount)return {ok:false,reason:'full'};
  stock[index]--;
  return {ok:true,input,output,yieldCount,take,stock};
 }
 scope.QCVillageTrade=Object.freeze({roles,offers,price,normalizeStocks,inspect});
})(globalThis);
