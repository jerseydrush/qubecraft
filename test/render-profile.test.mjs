import test from 'node:test';
import assert from 'node:assert/strict';
import {createQualityProfile, deviceTier} from '../src/app/quality.mjs';
import {VoxelSourceIndex} from '../src/render/spatial-index.mjs';
import {containsVoxelPoint} from '../src/render/ray.mjs';

test('low devices cap DPR and reduced motion avoids costly styling',()=>{
 const frames=[];
 const profile=createQualityProfile({deviceMemory:2,hardwareConcurrency:3,devicePixelRatio:3},
  {touch:true,apply:s=>frames.push(s)});
 assert.equal(profile.name,'low');assert.equal(frames[0].dpr,1.1);assert(frames[0].simplify);
 assert.equal(deviceTier({hardwareConcurrency:4},false),'medium');
 const high=createQualityProfile({deviceMemory:8,hardwareConcurrency:8,devicePixelRatio:2},{apply:s=>frames.push(s)});
 high.reducedMotion(true);assert.equal(frames.at(-1).name,'high');assert(frames.at(-1).simplify);
});
test('quality lowers on sustained slow frames and does not confuse tab switching with GPU lag',()=>{
 const profile=createQualityProfile({deviceMemory:8,hardwareConcurrency:8,devicePixelRatio:2});
 let now=0;for(let i=0;i<70;i++){now+=16;profile.step(now)}
 assert.equal(profile.name,'high');
 profile.step(now+5000,false);now+=5100;profile.step(now);
 assert.equal(profile.name,'high');
 for(let i=0;i<180;i++){now+=39;profile.step(now)}
 assert.equal(profile.name,'low');
 for(let i=0;i<2250;i++){now+=16.66;profile.step(now)}
 assert.equal(profile.name,'high');
});
test('spatial lookup includes nearby chunk seams, drops far sources and resets world width',()=>{
 const index=new VoxelSourceIndex(96),take=[];
 const encode=(x,y,z)=>x+z*96+y*96*96;
 const a=encode(7,16,7),b=encode(8,40,8),c=encode(65,20,66);
 for(const k of [a,b,c])index.add(k);
 assert.deepEqual(index.collect(8,8,5,take).sort((a,b)=>a-b),[a,b]);
 index.delete(a);assert.deepEqual(index.collect(8,8,5,take),[b]);
 index.reset(128);assert.deepEqual(index.collect(8,8,5,take),[]);
});
test('box point predicate preserves inclusive boundaries for slabs',()=>{
 const slab=[[0,0,0,16,8,16]];
 assert(containsVoxelPoint(slab,16,8,8));assert(!containsVoxelPoint(slab,0,8.01,0));
});
