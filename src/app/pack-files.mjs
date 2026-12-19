/* Bounded local data packages. Nothing extracted to disk or executed. */
export const PACK_LIMIT=8*1024*1024, PACK_MAX_FILES=384;
const decode=new TextDecoder('utf-8',{fatal:true});
const LENGTHS=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
const DISTANCES=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
const CODE_ORDER=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
const CRC=Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i>>>1)^(i&1?0xedb88320:0);return i>>>0});
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=(c>>>8)^CRC[(c^b)&255];return(c^0xffffffff)>>>0}
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export function safePackPath(raw){
 if(typeof raw!=='string'||raw.length>160||!raw||raw.normalize('NFC')!==raw||
 /[\u0000-\u001f\u007f\\:%?#]/.test(raw)||raw.startsWith('/')||raw.split('/').some(s=>!s||s==='.'||s==='..'))
  throw Error('Unsafe pack path');
 return raw;
}
function huffman(lengths){
 const counts=new Int32Array(16),next=new Int32Array(16),maps=[];
 let max=0,code=0;
 for(const n of lengths){if(n<0||n>15)throw Error('Invalid Huffman size');if(n){counts[n]++;max=Math.max(max,n)}}
 for(let bits=1;bits<=max;bits++){code=(code+counts[bits-1])<<1;next[bits]=code;maps[bits]=new Map();if(code+counts[bits]>1<<bits)throw Error('Invalid Huffman tree')}
 lengths.forEach((n,i)=>{if(n)maps[n].set(next[n]++,i)});
 return {max,maps};
}
const fixed={
 lit:huffman(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8)),
 dist:huffman(Array(32).fill(5))
};
// Raw RFC 1951 decoder for older WebViews without DecompressionStream('deflate-raw').
export function inflatePack(bytes,size){
 if(!Number.isInteger(size)||size<0||size>PACK_LIMIT)throw Error('ZIP output limit');
 const output=new Uint8Array(size);let bit=0,at=0,done=false;
 const read=n=>{
  if(bit+n>bytes.length*8)throw Error('Truncated ZIP stream');
  let x=0;for(let j=0;j<n;j++,bit++)x|=((bytes[bit>>>3]>>>(bit&7))&1)<<j;return x;
 };
 const symbol=tree=>{
  let c=0;for(let n=1;n<=tree.max;n++){c=(c<<1)|read(1);const value=tree.maps[n].get(c);if(value!==undefined)return value}
  throw Error('Invalid ZIP code');
 };
 function put(v){if(at>=size)throw Error('ZIP entry overran its size');output[at++]=v}
 while(!done){
  done=!!read(1);const type=read(2);
  if(type===0){
   bit=(bit+7)&~7;const n=read(16),rev=read(16);if((n^rev)!==65535)throw Error('Invalid raw ZIP block');
   for(let i=0;i<n;i++)put(read(8));continue;
  }
  if(type===3)throw Error('Invalid ZIP block');
  let {lit,dist}=fixed;
  if(type===2){
   const hlit=read(5)+257,hdist=read(5)+1,hclen=read(4)+4;
   if(hlit>286||hdist>32)throw Error('Invalid ZIP tree size');
   const codes=Array(19).fill(0);
   for(let i=0;i<hclen;i++)codes[CODE_ORDER[i]]=read(3);
   const tree=huffman(codes),lens=[];
   while(lens.length<hlit+hdist){
    const x=symbol(tree);if(x<16){lens.push(x);continue}
    if(x===16&&!lens.length)throw Error('Invalid ZIP repeat');
    const n=x===16?3+read(2):x===17?3+read(3):11+read(7),v=x===16?lens[lens.length-1]:0;
    if(lens.length+n>hlit+hdist)throw Error('Invalid ZIP repeat size');
    for(let i=0;i<n;i++)lens.push(v);
   }
   if(!lens[256])throw Error('Invalid ZIP stop code');
   lit=huffman(lens.slice(0,hlit));dist=huffman(lens.slice(hlit));
  }
  for(;;){
   const x=symbol(lit);if(x<256){put(x);continue}if(x===256)break;
   const li=x-257;if(li<0||li>=LENGTHS.length)throw Error('Invalid ZIP length');
   const n=LENGTHS[li]+read(li>=8&&li<=27?(li>>>2)-1:0),di=symbol(dist);
   if(di>=DISTANCES.length)throw Error('Invalid ZIP distance');
   const distance=DISTANCES[di]+read(di>=4?(di>>>1)-1:0);
   if(distance>at||at+n>size)throw Error('Invalid ZIP backreference');
   for(let i=0;i<n;i++)put(output[at-distance]);
  }
 }
 if(at!==size||Math.ceil(bit/8)!==bytes.length)throw Error('ZIP size mismatch');
 return output;
}
export function readZipPack(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<22||bytes.byteLength>PACK_LIMIT)throw Error('Invalid ZIP size');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
 const files=new Map(),names=new Set();
 let eocd=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){eocd=i;break}
 if(eocd<0||u16(eocd+4)||u16(eocd+6)||u16(eocd+8)!==u16(eocd+10))throw Error('Unsupported multi-disk ZIP');
 const count=u16(eocd+10),central=u32(eocd+16);
 if(!count||count>PACK_MAX_FILES||central+u32(eocd+12)!==eocd)throw Error('Invalid ZIP directory');
 let at=central,total=0;const occupied=[];
 for(let index=0;index<count;index++){
  if(at+46>eocd||u32(at)!==0x02014b50)throw Error('Invalid ZIP entry');
  const flags=u16(at+8),method=u16(at+10),crc=u32(at+16),packed=u32(at+20),size=u32(at+24);
  const nameSize=u16(at+28),extra=u16(at+30),comment=u16(at+32),mode=u32(at+38)>>>16,offset=u32(at+42);
  if((flags&~0x080e)||u16(at+34)!==0||![0,8].includes(method)||(mode&0xf000)===0xa000||at+46+nameSize+extra+comment>eocd||offset+30>central)throw Error('Unsupported ZIP entry');
  const raw=decode.decode(bytes.subarray(at+46,at+46+nameSize)),dir=raw.endsWith('/');
  const path=safePackPath(dir?raw.slice(0,-1):raw),key=path.toLowerCase();
  if(names.has(key))throw Error('Duplicate pack entry');names.add(key);
  if(u32(offset)!==0x04034b50||u16(offset+6)!==flags||u16(offset+8)!==method)throw Error('Inconsistent ZIP header');
  const localName=u16(offset+26),start=offset+30+localName+u16(offset+28),end=start+packed;
  if(end>central||decode.decode(bytes.subarray(offset+30,offset+30+localName))!==raw)throw Error('Invalid ZIP data offset');
  occupied.push([offset,end]);at+=46+nameSize+extra+comment;total+=size;
  if(total>PACK_LIMIT||dir&&size||size>Math.max(256000,packed*750))throw Error('ZIP expansion exceeds limit');
  if(!dir){const data=bytes.subarray(start,end),out=method===0?data:inflatePack(data,size);
   if(out.byteLength!==size||crc32(out)!==crc)throw Error('Invalid ZIP check value');files.set(path,out)}
 }
 if(at!==eocd)throw Error('Invalid ZIP directory size');
 occupied.sort((a,b)=>a[0]-b[0]);
 for(let i=1;i<occupied.length;i++)if(occupied[i][0]<occupied[i-1][1])throw Error('Overlapping ZIP entries');
 return files;
}
const faceNames=new Set(['all','top','bottom','side','front','back','north','south','west','east']);
const audioTypes={wav:'wav',wave:'wave',mp3:'mpeg',ogg:'ogg',opus:'opus'};
function dataURL(bytes,mime){
 let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return 'data:'+mime+';base64,'+btoa(binary);
}
export function resolvePackManifest(files){
 const manifests=[...files.keys()].filter(x=>/^(?:[^/]+\/)?(?:manifest|pack)\.json$/i.test(x));
 if(manifests.length!==1)throw Error('Expected one manifest.json or pack.json');
 const manifestPath=manifests[0],slash=manifestPath.lastIndexOf('/'),root=slash>=0?manifestPath.slice(0,slash+1):'';
 const meta=JSON.parse(decode.decode(files.get(manifestPath)));
 if(!record(meta)||!['qubecraft-resources-1','qubecraft-resources-2'].includes(meta.format))throw Error('Not a Qubecraft resource manifest');
 function file(path){
  const data=files.get(root+safePackPath(path));if(!data)throw Error('Pack asset missing: '+path);return data;
 }
 function media(value,audio=false){
  if(typeof value!=='string')throw Error('Invalid resource reference');
  if(value.startsWith('data:'))return value;
  const ext=value.split('.').at(-1).toLowerCase(),mime=audio?(audioTypes[ext]?'audio/'+audioTypes[ext]:null):ext==='png'?'image/png':null;
  if(!mime)throw Error('Unknown resource type');return dataURL(file(value),mime);
 }
 function section(value,audio=false){
  if(value===undefined)return undefined;if(!record(value))throw Error('Invalid resource section');
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,media(v,audio)]));
 }
 const blocks=meta.blocks===undefined?undefined:resolveBlockResources(meta.blocks,v=>media(v));
 const lang=typeof meta.lang==='string'?JSON.parse(decode.decode(file(meta.lang))):meta.lang;
 const out={format:meta.format,id:meta.id,name:meta.name,tiles:section(meta.tiles),items:section(meta.items),blocks,lang,audio:section(meta.audio,true)};
 const raw=JSON.stringify(out);
 if(raw.length>PACK_LIMIT)throw Error('Embedded resource pack exceeds limit');
 return raw;
}
export function resolveBlockResources(blocks,convert,valueCheck=()=>true){
 if(!record(blocks))throw Error('Invalid block face table');const rows=Object.entries(blocks);
 if(rows.length>256)throw Error('Too many block textures');
 let count=0;
 return Object.fromEntries(rows.map(([id,faces])=>{
  if(!/^(?:[1-9]\d{0,4}|[a-z][a-z0-9_:-]{1,63})$/.test(id)||!valueCheck(id))throw Error('Unknown block');
  if(typeof faces==='string')faces={all:faces};
  if(!record(faces))throw Error('Invalid face definition');
  return [id,Object.fromEntries(Object.entries(faces).map(([face,value])=>{
   if(!faceNames.has(face)||++count>512)throw Error('Invalid or excessive face overrides');
   return [face,convert(value)];
  }))];
 }));
}
export async function readPackSelection(files){
 const list=[...files];if(!list.length||list.length>PACK_MAX_FILES)throw Error('Invalid pack selection');
 const first=list[0];
 if(list.length===1&&!first.webkitRelativePath){
  if(first.size>PACK_LIMIT)throw Error('Pack too large');
  const bytes=new Uint8Array(await first.arrayBuffer());
  return bytes.length>=4&&bytes[0]===0x50&&bytes[1]===0x4b?resolvePackManifest(readZipPack(bytes)):decode.decode(bytes);
 }
 let size=0;const map=new Map(),seen=new Set();
 for(const f of list){
  const path=safePackPath(f.webkitRelativePath||f.name),key=path.toLowerCase();
  if(seen.has(key)||!Number.isFinite(f.size)||(size+=f.size)>PACK_LIMIT)throw Error('Duplicate or excessive folder assets');
  seen.add(key);map.set(path,new Uint8Array(await f.arrayBuffer()));
 }
 return resolvePackManifest(map);
}
