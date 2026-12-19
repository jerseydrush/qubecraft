import assert from 'node:assert/strict';
import {test} from 'node:test';
import '../src/world/villagers.js';
const {path}=globalThis.QCVillageLogic;
test('resident route detours around unsafe terrain and can use a one-block step',()=>{
 const permitted=new Set(['0,2,0','0,2,1','1,3,1','2,3,1','2,2,0']);
 const route=path([0,2,0],[2,2,0],(...cell)=>permitted.has(cell.join(',')));
 assert.deepEqual(route,[[0,2,1],[1,3,1],[2,3,1],[2,2,0]]);
 for(const point of route)assert(permitted.has(point.join(',')));
});
test('resident cannot traverse a cliff and searches a bounded number of cells',()=>{
 let checks=0;
 const route=path([0,2,0],[8,0,0],(x,y,z)=>{checks++;return y===2&&x<=3;},7);
 assert(route.length<=7&&route.every(([x,y])=>y===2&&x<=3));
 assert(checks<=7*12);
});

test('regular egg chooses an unemployed adult except for the rare nitwit roll',()=>{
 assert.equal(globalThis.QCVillageLogic.spawnRole(()=>.079),'nitwit');
 assert.equal(globalThis.QCVillageLogic.spawnRole(()=>.08),'unemployed');
 assert.equal(globalThis.QCVillageLogic.spawnRole(()=>.99),'unemployed');
});
