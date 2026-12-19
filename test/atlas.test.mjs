import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import '../src/world/atlas-base.js';
import '../src/world/blocks.js';
import '../src/world/fluids.js';
import '../src/world/brewing.js';
test('base atlas painter is deterministic; malformed or older cache records are rejected',()=>{
 function paint(){
  const canvas={width:QCAtlas.width,height:QCAtlas.height},hash=createHash('sha256');
  const ctx={fillStyle:'#000',createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(image){hash.update(image.data)},fillRect(x,y,w,h){hash.update([this.fillStyle,x,y,w,h].join(',')+';')},drawImage(source,...args){assert.equal(source,canvas);hash.update(args.join(',')+';')}};
  return {hash:hash.digest.bind(hash),palette:QCAtlas.drawBase(ctx,canvas)};
 }
 const a=paint(),b=paint();assert.equal(a.hash('hex'),b.hash('hex'));assert.deepEqual(a.palette,b.palette);
 const record={version:QCAtlas.version,width:QCAtlas.width,height:QCAtlas.height,pixels:new ArrayBuffer(QCAtlas.width*QCAtlas.height*4),palette:a.palette};
 assert.equal(QCAtlas.accepts(record),true);
 assert.equal(QCAtlas.accepts({...record,version:'previous'}),false);
 assert.equal(QCAtlas.accepts({...record,pixels:new ArrayBuffer(16)}),false);
});
test('base block IDs and glass stay unchanged and map entries are mutable only per instance',()=>{
 const a=QCBlocks.createBaseTiles(),b=QCBlocks.createBaseTiles();
 assert.deepEqual(a[1],[0,1,2]);assert.deepEqual(a[7],[92,92,92]);assert.deepEqual(a[88],[261,261,261]);
 a[1][0]=999;assert.equal(b[1][0],0);
});
test('the liquid painter skips all custom resource-pack layers',()=>{
 const pixels=new Map();
 const ctx={fillStyle:'#000',fillRect(x,y){pixels.set(x+':'+y,this.fillStyle)}};
 QCFluids.paintFluidTiles(ctx,1.148,new Set([60,128]));assert.equal(pixels.size,256);
 for(const key of pixels.keys()){const x=Number(key.split(':')[0]);assert(x>=91*16&&x<92*16);}
 QCFluids.paintFluidTiles(ctx,1.148,new Set([60,128,91]));assert.equal(pixels.size,256);
});

test('atlas ownership reports duplicate, pre-painted and invalid tiles without overwriting',()=>{
 const registry=QCAtlas.createTileRegistry(512);
 assert.equal(registry.claim(392,'carved-pumpkin/front'),true);
 assert.equal(registry.claim(392,'legacy-door/60'),false);
 assert.equal(registry.claim(313,'legacy-door/60',true),false);
 assert.equal(registry.claim(512,'out-of-range'),false);
 const state=registry.inspect({5514:[391,366,391],60:[313,313,313],999:[2,3,512]},[[5514,392],[5518,-1]]);
 assert.deepEqual(state.claims,[[392,'carved-pumpkin/front']]);
 assert.deepEqual(state.collisions.map(x=>x.reason),['duplicate-owner','already-painted','invalid-tile']);
 assert.deepEqual(state.invalid.map(x=>x.tile),[512,-1]);
});
