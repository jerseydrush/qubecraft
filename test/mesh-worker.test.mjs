import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildFacePlan, packMeshBatches} from '../src/render/mesher.mjs';

function fixture(width,height) {
  const halo=width+2, plane=halo*halo, voxels=new Uint16Array(plane*(height+2));
  const flags=new Uint8Array(65536);flags[1]=flags[4097]=1;
  return {
    voxels,flags,width,height,halo,
    put(x,y,z,id=1){voxels[x+1+(z+1)*halo+(y+1)*plane]=id;}
  };
}
test('worker face masks match x/z/y traversal and keep shape faces for the renderer',()=>{
  const job=fixture(2,2);
  job.put(0,0,0);job.put(1,0,0,4097);job.put(0,1,0,61);
  assert.deepEqual([...buildFacePlan(job)],[61,63,0,0,62,0,0,0]);
});
test('opposite horizontal chunk borders agree using the one-voxel halo',()=>{
  const a=fixture(16,3),b=fixture(16,3);
  a.put(15,1,6);a.put(16,1,6,4097);
  b.put(-1,1,6);b.put(0,1,6,4097);
  let plan=buildFacePlan(a);
  assert.equal(plan[(15*16+6)*3+1]&2,0);
  plan=buildFacePlan(b);
  assert.equal(plan[6*3+1]&1,0);
  b.put(-1,1,6,0);
  assert.equal(buildFacePlan(b)[6*3+1]&1,1);
});
test('enclosed ordinary cubes disappear, but a non-cube is never worker-culled',()=>{
  const job=fixture(3,3);
  for(let x=0;x<3;x++)for(let z=0;z<3;z++)for(let y=0;y<3;y++)job.put(x,y,z);
  assert.equal(buildFacePlan(job)[13],0);
  job.put(1,1,1,9000);
  assert.equal(buildFacePlan(job)[13],63);
});
test('worker re-centers only water and computes material-independent culling bounds',()=>{
  const rock={type:0,p:Float32Array.from([12,-3,14,14,1,16])};
  const water={type:1,p:Float32Array.from([6,12,7,10,14,9])};
  const [solid,liquid]=packMeshBatches([rock,water],8,8);
  assert.deepEqual([...solid.p],[12,-3,14,14,1,16]);
  assert.deepEqual(solid.origin,[0,0,0]);
  assert.deepEqual(solid.sphere.slice(0,3),[13,-1,15]);
  assert.deepEqual([...liquid.p],[-2,-1,-1,2,1,1]);
  assert.deepEqual(liquid.origin,[8,13,8]);
  assert.deepEqual(liquid.sphere.slice(0,3),[0,0,0]);
  assert(liquid.sphere[3]>=Math.sqrt(6));
});

test('opaque faces agree across a vertical section boundary using real top and bottom halo voxels',()=>{
  const below=fixture(16,32),above=fixture(16,32);
  below.put(3,31,7,1);below.put(3,32,7,4097);
  above.put(3,-1,7,1);above.put(3,0,7,4097);
  const col=(3*16+7)*32;
  assert.equal(buildFacePlan(below)[col+31]&8,0);
  assert.equal(buildFacePlan(above)[col]&4,0);
  above.put(3,-1,7,0);
  assert.equal(buildFacePlan(above)[col]&4,4);
});
