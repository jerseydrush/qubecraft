import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FoleySpatialCache } from '../src/audio/spatial.mjs';

const rows=cache=>{const found=[];cache.visit((...cell)=>found.push(cell));return found;};
test('nearby cache prioritizes listener bucket and bounds cold-start work',()=>{
 let reads=0;
 const c=new FoleySpatialCache((x,y,z)=>{reads++;return x===1&&y===1&&z===1?42:0},{time:()=>1});
 c.prepare({},1,1,1);c.drain(1);
 assert.equal(reads,64);
 assert.deepEqual(rows(c),[[1,1,1,42]]);
 c.drain(2);assert.equal(reads,64*3);
});
test('placing a block over a source invalidates adjacent vertical buckets',()=>{
 let type=9;const c=new FoleySpatialCache((x,y,z)=>x===1&&y===3&&z===1?type:0,{time:()=>3});
 const world={};c.prepare(world,1,3,1);c.drain(120);
 assert.deepEqual(rows(c),[[1,3,1,9]]);
 type=0;c.invalidate(1,4,1);c.drain(5);
 assert.deepEqual(rows(c),[]);
});
test('dimension transition never reuses the previous voxel map',()=>{
 let type=9;const c=new FoleySpatialCache((x,y,z)=>x===1&&y===1&&z===1?type:0,{time:()=>3});
 c.prepare({},1,1,1);c.drain(1);
 assert.equal(rows(c).length,1);
 c.prepare({},1,1,1);type=210;c.drain(1);
 assert.deepEqual(rows(c),[[1,1,1,210]]);
});
