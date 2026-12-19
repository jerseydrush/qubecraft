import assert from 'node:assert/strict';
import {test} from 'node:test';
import '../src/world/village-trade.js';

const {roles,offers,normalizeStocks,inspect}=globalThis.QCVillageTrade;
const inventory=(stacks,{limit=64,usedSlots=0,maxSlots=36}={})=>({
 stacks:id=>stacks[id]||[],limit:()=>limit,usedSlots,maxSlots
});
test('six professions offer ready stock and reject unknown selections',()=>{
 assert.deepEqual(roles,['farmer','smith','librarian','cartographer','mason','brewer','unemployed','nitwit']);
 for(const role of roles.slice(0,6)){
  const trades=offers(role);
  assert.equal(trades.length,4);
  assert(trades.every(([input,paid,output,reward,stock])=>input!==output&&[input,paid,output,reward,stock].every(n=>Number.isInteger(n)&&n>0)));
  assert.deepEqual(normalizeStocks(role),trades.map(t=>t[4]));
 }
 for(const role of ['unemployed','nitwit']){
  assert.deepEqual(offers(role),[]);assert.deepEqual(normalizeStocks(role,[9,99]),[]);
  assert.deepEqual(inspect(role,[9,99],0,inventory({1675:[64]})),{ok:false,reason:'invalid'});
 }
 assert.deepEqual(normalizeStocks('constructor'),[]);
 assert.deepEqual(inspect('farmer',null,'0',inventory({})),{ok:false,reason:'invalid'});
 assert.deepEqual(inspect('farmer',null,4,inventory({})),{ok:false,reason:'invalid'});
});
test('stock validation bounds saved values and normal trade only reduces selected offer',()=>{
 const raw=[111,0,-5,1.6],full=offers('farmer')[0][4];
 assert.deepEqual(normalizeStocks('farmer',raw),[full,0,0,0]);
 const result=inspect('farmer',raw,0,inventory({1675:[64,10]}));
 assert.deepEqual(result,{ok:true,input:1675,output:586,yieldCount:1,take:[[1,10],[0,6]],stock:[full-1,0,0,0]});
 assert.deepEqual(raw,[111,0,-5,1.6]);
 assert.deepEqual(inspect('farmer',result.stock,1,inventory({5505:[64]})),{ok:false,reason:'sold'});
});
test('permanently cured villagers charge less for the same payout and consume the same stock',()=>{
 const account=inventory({1675:[13],586:[1]});
 assert.deepEqual(inspect('farmer',null,0,account),{ok:false,reason:'cost'});
 assert.deepEqual(inspect('farmer',null,0,account,true),{
  ok:true,input:1675,output:586,yieldCount:1,take:[[0,13]],stock:[11,12,12,8]
 });
 assert.deepEqual(inspect('farmer',null,0,account,'true'),{ok:false,reason:'cost'});
 assert.deepEqual(inspect('farmer',null,2,account,true).take,[[0,1]]);
});
test('prices and inventory capacity are checked before any change',()=>{
 const chargedInput=[17],stock=[5,0,0,0];
 assert.deepEqual(inspect('farmer',stock,0,inventory({1675:[15]})),{ok:false,reason:'cost'});
 assert.deepEqual(inspect('farmer',stock,0,inventory({1675:chargedInput},{usedSlots:36})),{ok:false,reason:'full'});
 assert(inspect('farmer',stock,0,inventory({1675:[16]},{usedSlots:36})).ok,'payment empties a slot');
 assert(inspect('farmer',stock,0,inventory({1675:chargedInput,586:[63]},{usedSlots:36})).ok,'reward merges into an existing stack');
 assert.deepEqual(chargedInput,[17]);
 assert.deepEqual(stock,[5,0,0,0]);
});
