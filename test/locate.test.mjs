import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile(new URL('../src/app/world-commands.js',import.meta.url),'utf8');
function fixture(){
 const log=[],N=12,H=36,MIN_Y=0;
 const cells=new Map(),data={},pos={x:1.5,y:9,z:1.5};
 const ctx=vm.createContext({
  data,N,H,MIN_Y,P:pos,qcVillageSites:[{center:[4,20,5]}],qcIglooVillagers:[{p:[8.5,8,8.5],surface:[6,21,7]},{kind:'villager',p:[5,8,8]}],
  qcAzaleaSurfaceHeights:new Uint8Array(N*N).fill(23),worldConfig:{type:'normal'},enabled:true,dim:'overworld',
  inside:(x,y,z)=>x>=0&&x<N&&y>=MIN_Y&&y<H&&z>=0&&z<N,
  get:(x,y,z)=>cells.get([x,y,z].join(','))??3,qcSolid:id=>id===3,qcCaveAt:()=> 'Ice',
  qcStructuresEnabled:()=>ctx.enabled,qcDimension:()=>ctx.dim,qcDimensionBiome:(x,z)=>x<5?'Plains':'Winter',
  qcStructuresOffMessage:()=>log.push('disabled'),addChat:value=>log.push(value),qc13Text:value=>value
 });
 vm.runInContext(source,ctx);
 const query=code=>JSON.parse(JSON.stringify(vm.runInContext(code,ctx)));
 return {ctx,query,log,cells};
}
test('locate uses current generated anchors, aliases, dimensions and nearest real site',()=>{
 const {ctx,query,log}=fixture();
 assert.equal(query("qcLocateStructureId('minecraft:bastion_remnant')"),'bastion');
 assert.equal(query("qcLocateStructureId('end')"),'stronghold');
 assert.equal(query("qcLocateStructureId('piglin')"),'bastion');
 assert.deepEqual(query("qcLocateStructurePoints('igloo')"),[[6,21,7]]);
 assert.deepEqual(query("qcLocateStructurePoints('village')"),[[4,20,5]]);
 query("qcRememberStructure('ocean_ruins',[9,5,9]);qcRememberStructure('ocean_ruins',[2,8,3]);qcRememberStructure('ocean_ruins',[-2,8,3]);null");
 assert.deepEqual(query("qcLocateNearest(qcLocateStructurePoints('ocean_ruins'))"),[2,8,3]);
 query("qcLocateCommand(['structure','ocean','ruins']);qcLocateCommand(['blaze']);qcLocateCommand(['structure','dungeon']);null");
 assert.match(log[0],/Ocean ruins: X 2, Y 8, Z 3/);
 assert.match(log[1],/Search.*Nether/);
 assert.match(log[2],/No generated structure/);
 ctx.enabled=false;query("qcLocateCommand(['structure','village']);null");assert.equal(log.at(-1),'disabled');
 ctx.enabled=true;ctx.data={};
 assert.deepEqual(query("qcLocateStructurePoints('ocean_ruins')"),[]);
 ctx.dim='nether';query("qcRememberStructure('fortress',[7,20,7]);qcLocateCommand(['blaze']);null");
 assert.match(log.at(-1),/Nether fortress: X 7, Y 20, Z 7/);
});
test('surface and underground biome lookup are read-only and avoid solid sites',()=>{
 const {ctx,query,cells,log}=fixture();
 assert.deepEqual(query("qcLocateTerrainBiome('snowy_plains')"),[5,1]);
 assert.equal(query("qcLocateTerrainBiome('ice_caves')"),null);
 cells.set('2,10,1',0);cells.set('2,11,1',0);
 assert.deepEqual(query("qcLocateTerrainBiome('ice_caves')"),[2,10,1]);
 assert.equal(cells.size,2);
 ctx.dim='nether';assert.equal(query("qcLocateTerrainBiome('ice_caves')"),null);
 assert.deepEqual(query("qcLocateCompletions('structure ocean')"),['/locate structure ocean_ruins']);
 assert(query("qcLocateCompletions('biome ice')").includes('/locate biome ice_caves'));
 assert.deepEqual(log,[]);
});
