import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync,constants} from 'node:zlib';
import {PACK_LIMIT,inflatePack,resolveBlockResources,resolvePackManifest,readZipPack,safePackPath,readPackSelection} from '../src/app/pack-files.mjs';
import {mergePackLayers,resolveFaceRule} from '../src/app/pack-layers.mjs';

function crc32(bytes){
 let c=0xffffffff;
 for(const byte of bytes){c^=byte;for(let i=0;i<8;i++)c=(c>>>1)^(c&1?0xedb88320:0)}
 return(c^0xffffffff)>>>0;
}
function zip(entries,compress=true){
 let offset=0;const body=[],directory=[];
 for(const [name,value] of entries){
  const n=Buffer.from(name),payload=Buffer.from(value),data=compress?deflateRawSync(payload):payload,method=compress?8:0;
  const header=Buffer.alloc(30);header.writeUInt32LE(0x04034b50);header.writeUInt16LE(20,4);header.writeUInt16LE(method,8);
  header.writeUInt32LE(crc32(payload),14);header.writeUInt32LE(data.length,18);header.writeUInt32LE(payload.length,22);header.writeUInt16LE(n.length,26);
  const central=Buffer.alloc(46);central.writeUInt32LE(0x02014b50);central.writeUInt16LE(20,6);central.writeUInt16LE(method,10);
  central.writeUInt32LE(crc32(payload),16);central.writeUInt32LE(data.length,20);central.writeUInt32LE(payload.length,24);
  central.writeUInt16LE(n.length,28);central.writeUInt32LE(offset,42);
  body.push(header,n,data);directory.push(central,n);offset+=header.length+n.length+data.length;
 }
 const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);
 end.writeUInt32LE(directory.reduce((sum,b)=>sum+b.length,0),12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...body,...directory,end]);
}
const examples=[['Q/manifest.json',JSON.stringify({format:'qubecraft-resources-2',id:'fixture',name:'Test files',blocks:{stone:{top:'art/red.png',side:'art/purple.png'}},
 items:{31:'art/red.png'},lang:'en.json',audio:{click:'fx.wav'}})],
 ['Q/art/red.png',Buffer.from('red')],['Q/art/purple.png',Buffer.from('purple')],['Q/fx.wav',Buffer.from('wave')],['Q/en.json',JSON.stringify({en:{ui:{opts:'Example'}}})]];
test('stored and deflated ZIP, and folder import resolve assets from a manifest',async()=>{
 for(const compress of [true,false]){
  const pack=JSON.parse(resolvePackManifest(readZipPack(zip(examples,compress))));
  assert.equal(pack.id,'fixture');
  assert.equal(pack.blocks.stone.top,'data:image/png;base64,cmVk');
  assert.equal(pack.blocks.stone.side,'data:image/png;base64,cHVycGxl');
  assert.equal(pack.audio.click,'data:audio/wav;base64,d2F2ZQ==');
  assert.equal(pack.lang.en.ui.opts,'Example');
 }
 const files=examples.map(([path,value])=>{const b=Buffer.from(value);return {webkitRelativePath:path,name:path.split('/').at(-1),size:b.length,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}});
 assert.equal(JSON.parse(await readPackSelection(files)).items[31],'data:image/png;base64,cmVk');
});
test('deflate decoder roundtrips stored, fixed, and dynamic blocks',()=>{
 let text='';for(let i=0;i<20000;i++)text+=String.fromCharCode(65+((i*43+i*i*13+5)%23))+(i%17===0?'hello!':'');
 const raw=Buffer.from(text);
 for(const options of [{level:0},{strategy:constants.Z_FIXED},{level:9}]){
  const compressed=deflateRawSync(raw,options);
  assert.deepEqual(Buffer.from(inflatePack(compressed,raw.length)),raw);
  assert.throws(()=>inflatePack(compressed,raw.length-1));
 }
 assert.throws(()=>inflatePack(Uint8Array.of(0),PACK_LIMIT+1));
});
test('archive traversal, duplicate entries, invalid CRC, and external refs are rejected',()=>{
 for(const p of ['../manifest.json','..\\bad','/secret','a/./b','https://host/a.png','a//b'])assert.throws(()=>safePackPath(p));
 assert.throws(()=>readZipPack(zip([['Q/a.png','a'],['Q/A.png','b']])),/Duplicate/);
 assert.throws(()=>readZipPack(zip([['../secret','a']])),/Unsafe/);
 const bytes=zip([['a.png','a']],false);bytes[35]^=1;
 assert.throws(()=>readZipPack(bytes),/check value/);
 const bad=new Map([['manifest.json',Buffer.from(JSON.stringify({format:'qubecraft-resources-2',name:'x',items:{31:'https://x/a.png'}}))]]);
 assert.throws(()=>resolvePackManifest(bad),/Unsafe/);
 assert.throws(()=>resolveBlockResources({stone:{unknown:'test'}},p=>p),/face overrides/);
});
test('topmost pack wins while missing faces and translation keys fall back to lower packs',()=>{
 const colors=(entries)=>new Map(entries);
 const base={tiles:colors([[3,'stone-base']]),icons:colors([[31,'item-base']]),audio:colors([['click','base']]),
  locale:{edits:[],text:{en:colors([['A','base-a'],['B','base-b']])}},
  faces:colors([[5514,colors([['front','red'],['all','orange']])]])};
 const high={tiles:colors([[3,'stone-high']]),icons:colors([]),audio:colors([]),locale:{edits:[],text:{en:colors([['A','high-a']])}},
  faces:colors([[5514,colors([['side','purple']])]])};
 const result=mergePackLayers([high,base]),faces=result.faceRules.get(5514);
 assert.equal(result.tiles.get(3),'stone-high');assert.equal(result.icons.get(31),'item-base');assert.equal(result.audio.get('click'),'base');
 assert.deepEqual([...result.locale.text.en],[['A','high-a'],['B','base-b']]);
 assert.equal(resolveFaceRule(faces,'north','front'),'purple');
 assert.equal(resolveFaceRule(faces,'top',null),'orange');
 assert.equal(resolveFaceRule(mergePackLayers([]).faceRules.get(5514),'top',null),undefined);
});