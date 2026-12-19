import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/world/mob-gear.js';
const gear=globalThis.QCMobGear;
const options={difficulty:'hard',trident:7990,diamond:[3000,3001,3002,3003],maxOf:()=>100};
test('hard skeleton receives all armor pieces with enchantments; wear is bounded',()=>{
 const gearSet=gear.roll({...options,kind:'skeleton'},()=>.01);
 assert.equal(gearSet.armor.length,4);
 assert.deepEqual(gearSet.armor.map(([id])=>id),[6902,6903,6904,6905]);
 assert.equal(gearSet.weapon[0],92);
 for(const [,row] of [...gearSet.armor,gearSet.weapon])assert(row.r>=10&&row.r<=70&&Object.keys(row.e).length);
 assert.equal(gear.rangeEffect(gearSet).power,1);
});
test('drowned has a distinct optional weapon; ordinary zombies are ineligible',()=>{
 const equipped=gear.roll({...options,kind:'zombie',drowned:true,forcedTrident:true},()=>.01);
 assert.equal(equipped.weapon[0],7990);assert.equal(gear.rangeEffect(equipped).sharp,1);
 assert.equal(gear.roll({...options,kind:'zombie',drowned:true,forcedTrident:false},()=>.01).weapon,null);
 assert.equal(gear.roll({...options,kind:'zombie'},()=>.01),null);
});
test('loot rates scale with difficulty and enchanting, and preserve exact stored wear',()=>{
 const gearSet={armor:[[65,{r:71,e:{protection:1}}]],weapon:[92,{r:117,e:{}}]};
 assert.deepEqual(gear.loot(gearSet,'easy',()=>.10),[[65,1,[gearSet.armor[0][1]]]]);
 assert.deepEqual(gear.loot(gearSet,'hard',()=>.10),[[65,1,[gearSet.armor[0][1]]],[92,1,[gearSet.weapon[1]]]]);
 assert.deepEqual(gear.loot(gearSet,'normal',()=>.5),[]);
 assert.deepEqual(gear.loot(gearSet,'peaceful',()=>0),[]);
});
test('weapon roll draws enchantment families without confusing armor or weapon effects',()=>{
 const outcomes=(kind,drowned,force,branch)=>{
  const values=[.8,.43,0,branch,.99];
  const gearSet=gear.roll({...options,kind,drowned,forcedTrident:force},()=>values.shift()??.99);
  assert.deepEqual(gearSet.armor,[]);
  return gearSet;
 };
 const bow=outcomes('skeleton',false,undefined,0);
 assert.deepEqual(bow.weapon,[92,{r:36,e:{power:3}}]);
 assert.equal(gear.rangeEffect(bow).power,3);
 const flame=outcomes('skeleton',false,undefined,.99);
 assert.equal(gear.rangeEffect(flame).flame,true);
 const trident=outcomes('zombie',true,true,.99);
 assert.deepEqual(trident.weapon,[7990,{r:36,e:{loyalty:2}}]);
 assert.deepEqual(gear.rangeEffect(trident),{power:0,flame:false,sharp:0,loyalty:2});
 const saved=JSON.parse(JSON.stringify(trident));
 assert.deepEqual(gear.loot(saved,'hard',()=>.149),[[7990,1,[saved.weapon[1]]]]);
 assert.deepEqual(gear.loot(saved,'hard',()=>.15),[]);
});
