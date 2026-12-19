import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join,resolve,dirname,basename} from 'node:path';
import {tmpdir} from 'node:os';
import WebSocket from 'ws';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const index=await readFile(new URL('../index.html',import.meta.url),'utf8');
const inline=[...index.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const TILES=512'));
const html=inline?index.replace(inline[0],'<script src="src/world/atlas-loader.js" data-main="__atlas-fixture.js" data-network="qc15-network.js,qc15-session.js"></script>')
 .replace(/<script src="qc15-(?:network|session)\.js"><\/script>/g,''):index;
const server=createServer(async(req,res)=>{
 const requested=new URL(req.url,'http://localhost'),path=requested.pathname;
 if(path==='/'||path==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(requested.searchParams.has('forceFallback')?html.replace('<head>','<head><script>Object.defineProperty(window,"OffscreenCanvas",{value:undefined,configurable:true});</script>'):html);return}
 if(path==='/__atlas-fixture.js'&&inline){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});res.end(inline[1]);return}
 if(/^\/(?:src\/[a-z0-9_./-]+\.(?:m?js|css)|qc15-(?:network|session)\.js)$/i.test(path)&&!path.includes('..')){
  try{const data=await readFile(new URL('..'+path,import.meta.url));res.writeHead(200,{'Content-Type':path.endsWith('.css')?'text/css':'text/javascript; charset=utf-8'});res.end(data);return}catch{}
 }
 res.writeHead(404).end();
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port;
const tempRoot=resolve(tmpdir()),profile=await mkdtemp(join(tempRoot,'qubecraft-atlas-'));
if(dirname(resolve(profile))!==tempRoot||!basename(profile).startsWith('qubecraft-atlas-'))throw Error('Invalid test profile location');
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--no-first-run','about:blank'],{stdio:'ignore',windowsHide:true});
const poll=async(fn,ms=25000)=>{
 const end=Date.now()+ms;let error;
 while(Date.now()<end){try{const value=await fn();if(value)return value}catch(e){error=e}await wait(60)}
 throw error||Error('Timed out');
};
let ws;
try{
 const [port,wsPath]=(await poll(()=>readFile(join(profile,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+wsPath);await once(ws,'open');
 let seq=0;const pending=new Map(),errors=[];
 ws.on('message',raw=>{
  const message=JSON.parse(raw);
  if(message.id){
   const callbacks=pending.get(message.id);if(!callbacks)return;pending.delete(message.id);
   if(message.error)callbacks.reject(Error(message.error.message));else callbacks.resolve(message.result);
  }else if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.exception?.description||message.params.exceptionDetails.text);
 });
 const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));
 });
 async function page(browserContextId,query=''){
  const {targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
  await send('Runtime.enable',{},sessionId);
  const run=async(expression)=>{
   const data=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},sessionId);
   if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description||data.exceptionDetails.text);
   return data.result.value;
  };
  await send('Page.navigate',{url:url+query},sessionId);
  return {run,sessionId};
 }
 const state=(page)=>poll(()=>page.run("typeof qc15NetTick==='function'&&({engine:QCAtlasBackend,ids:[T[1],T[7],T[88]],colors:[COL[3],COL[265]],rgba:Array.from(cx.getImageData(3*16,0,16,16).data),prepared:typeof QCPreparedAtlas})"));
 const {browserContextId:first}=await send('Target.createBrowserContext');
 const tab=await page(first),worker=await state(tab);
 if(worker.engine!=='worker'){
 const diagnostic=await tab.run(`new Promise(resolve=>{
 try{const w=new Worker('src/world/atlas-worker.js',{type:'module'});const start=performance.now();w.onerror=e=>resolve({error:e.message,file:e.filename,line:e.lineno,backend:QCAtlasBackend});w.onmessage=e=>resolve({ok:QCAtlas.accepts(e.data),time:performance.now()-start,width:e.data.width,height:e.data.height,version:e.data.version,colors:e.data.palette?.colors?.length,glass:e.data.palette?.glassPalette?.length,byteLength:e.data.pixels?.byteLength,backend:QCAtlasBackend});
 w.postMessage({type:'draw',version:QCAtlas.version});setTimeout(()=>resolve({timeout:true,offscreen:typeof OffscreenCanvas}),5000)}catch(e){resolve({error:String(e)})}})`);console.log(diagnostic);
 }
 assert.equal(worker.engine,'worker');
 const cached=await poll(async()=>{
  const rows=await tab.run("new Promise(r=>{const q=indexedDB.open('qc_procedural_assets_v1',1);q.onerror=()=>r(false);q.onsuccess=()=>{const db=q.result, tx=db.transaction('atlas');const request=tx.objectStore('atlas').get('base-atlas');request.onsuccess=()=>{r(QCAtlas.accepts(request.result));db.close()}}})");
  return rows;
 });
 assert.equal(cached,true);
 await send('Page.reload',{ignoreCache:true},tab.sessionId);
 await poll(async()=>{try{return (await state(tab)).engine==='cache'}catch{return false}});
 const {browserContextId:second}=await send('Target.createBrowserContext');
 const compatibility=await page(second,'/?forceFallback=1');
 const canvas=await state(compatibility);
 assert.equal(canvas.engine,'canvas');
 assert.deepEqual(canvas.ids,worker.ids);assert.deepEqual(canvas.rgba,worker.rgba);
 assert.deepEqual(canvas.colors,worker.colors);assert.equal(worker.prepared,'undefined');
 if(process.env.QC_COMMAND_BLOCKS_ONLY!=='1'){
 const surfaces=await tab.run("(()=>{\n const rgba=(context,x,y)=>Array.from(context.getImageData(x,y,1,1).data);\n const icon=id=>{const c=document.createElement('canvas');c.width=c.height=32;return c.getContext('2d')};\n const ids=[58,59,60,113],door=ids.map(id=>T[id][1]),doorOpen=ids.map(id=>T[DOOR_OPEN.get(id)][1]);\n const carve=qcFruitFacings.get(5514).face,jack=qcFruitFacings.get(5518).face;\n const pumpkinIcon=icon(),lanternIcon=icon(),spruceIcon=icon(),jungleIcon=icon();\n qcFarmItemIcon(pumpkinIcon,5514);qcFarmItemIcon(lanternIcon,5518);\n qcPanelPaintIcon(spruceIcon,60);qcPanelPaintIcon(jungleIcon,113);\n const uv=(id,drop)=>{const group=qcHeldVoxel(id,drop),tiles=new Set();let invalid=false;group.traverse(obj=>{\n  const a=obj.geometry?.attributes.uv;if(!a)return;\n  for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i);if(!Number.isFinite(x)||x<0||x>1||!Number.isFinite(y)||y<0||y>1)invalid=true;tiles.add(Math.floor(x*TILES));}\n  obj.geometry.dispose();\n });return {tiles:[...tiles],invalid}};\n const rotations=[5514,5515,5516,5517,5518,5519,5520,5521].map(id=>{\n  const f=qcFruitFacings.get(id),direction=qcStairDirs[f.dir];\n  return [id,faceTile(id,1,1,1,[direction[0],0,direction[1]]),faceTile(id,1,1,1,[-direction[0],0,-direction[1]])];\n });\n const helmet=qcPumpkinHelmet.material[5].map.image.getContext('2d');\n const latchTile=door.map(tile=>rgba(cx,tile*16+12,9));\n const tall=(ctx)=>{const a=ctx.getImageData(0,0,32,32).data;let xMin=32,yMin=32,xMax=0,yMax=0;\n  for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(a[(y*32+x)*4+3]){xMin=Math.min(xMin,x);xMax=Math.max(xMax,x);yMin=Math.min(yMin,y);yMax=Math.max(yMax,y)}\n  return yMax-yMin>xMax-xMin;\n };\n return {door,doorOpen,carve,jack,latchTile,rotations,tall:[tall(spruceIcon),tall(jungleIcon)],\n  eyes:[rgba(cx,carve*16+4,4),rgba(cx,jack*16+4,4),rgba(pumpkinIcon,9,9),rgba(lanternIcon,9,9),rgba(helmet,4,4)],\n  held:[uv(5514,false),uv(5518,true)],diagnostic:qcAtlasDiagnostics()};\n})()");
 assert.deepEqual(surfaces.door,[328,329,313,323]);assert.deepEqual(surfaces.doorOpen,surfaces.door);
 assert.deepEqual([surfaces.carve,surfaces.jack],[392,393]);assert.deepEqual(surfaces.tall,[true,true]);
 for(const c of surfaces.latchTile)assert.deepEqual(c,[255,225,163,255]);
 for(const [i,[id,front,back]] of surfaces.rotations.entries()){assert.equal(front,i<4?392:393,'block '+id);assert.notEqual(back,front);}
 assert.deepEqual(surfaces.eyes,[[64,28,21,255],[255,220,85,255],[64,28,21,255],[255,220,85,255],[64,28,21,255]]);
 assert(surfaces.held[0].tiles.includes(392)&&surfaces.held[1].tiles.includes(393));
 assert(surfaces.held.every(result=>!result.invalid));
 assert.deepEqual(surfaces.diagnostic.collisions,[]);
 assert.deepEqual(surfaces.diagnostic.invalid,[]);
 console.log('Distinct door and pumpkin material pixels, all pumpkin facings, held/drop UVs and helmet');
 const furnace=await tab.run(`(()=>{
  const pixel=(tile,x,y)=>Array.from(cx.getImageData(qcAtlasTileX(tile)+x,qcAtlasPixelY(tile)+y,1,1).data);
  const colorCount=tile=>new Set(Array.from({length:256},(_,i)=>pixel(tile,i%16,i>>4).join(','))).size;
  const rows=[[QC15_SMOKER,qc15SmokerArt],[QC15_BLAST_FURNACE,qc15BlastArt]].map(([id,tiles])=>{
   const icon=qcMakeItemIcon(id).getContext('2d'),iconPixel=Array.from(icon.getImageData(16,18,1,1).data);
   const held=qcHeldVoxel(id),uvs=[];
   held.traverse(node=>{const uv=node.geometry?.attributes.uv;if(uv)for(let i=0;i<uv.count;i++)
    uvs.push(Math.floor(uv.getX(i)*TILES)+TILES*Math.floor((1-uv.getY(i))*(atlas.height/16)+.00001))
   });
   const coord=[4,4,4],key=idx(...coord),side=[0,0,1],top=[0,1,0];
   const idle=faceTile(id,...coord,side);
   furnaceGlow.set(key,{x:4,y:4,z:4,remain:3});
   const active=faceTile(id,...coord,side),stillTop=faceTile(id,...coord,top);furnaceGlow.delete(key);
   return {id,tiles,idle,active,stillTop,colors:tiles.map(colorCount),
    iconOK:iconPixel.join(',')===pixel(tiles[1],8,9).join(','),
    distinct:pixel(idle,8,9).join(',')!==pixel(active,8,9).join(','),
    held:uvs.includes(tiles[1]),ratio:atlas.height};
  });
  return rows;
 })()`);
 assert.deepEqual(furnace.map(row=>row.id),[15341,15342]);
 assert.equal(new Set(furnace.flatMap(row=>row.tiles)).size,8);
 for(const row of furnace){
  assert.equal(row.idle,row.tiles[1]);assert.equal(row.active,row.tiles[3]);assert.equal(row.stillTop,row.tiles[0]);
  assert(row.colors.every(count=>count>=5)&&row.iconOK&&row.held&&row.distinct&&row.ratio===48,JSON.stringify(row));
 }
 console.log('PASS smoker and blast furnace use distinct atlas, idle/heated front, and inventory/held art');

const rooted=await tab.run(`(()=>{
  const id=QC_ROOTED_DIRT,tile=T[id][0],sample=cx.getImageData(qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16).data;
  const color=(x,y)=>Array.from(sample.slice((y*16+x)*4,(y*16+x+1)*4)).join(',');
  const roots=new Set(['204,161,113,255','158,112,76,255','226,181,129,255','155,109,71,255','185,136,88,255','207,170,121,255','173,129,91,255']);
  const colors=new Set();let coverage=0,transparent=0;for(let y=0;y<16;y++)for(let x=0;x<16;x++){colors.add(color(x,y));coverage+=+roots.has(color(x,y));transparent+=+(sample[(y*16+x)*4+3]===0);}
  const icon=qcMakeItemIcon(id),pixels=icon.getContext('2d').getImageData(0,0,icon.width,icon.height).data;
  const group=qcHeldVoxel(id,false),held=new Set();
  group.traverse(node=>{const a=node.geometry?.attributes.uv;if(a){for(let i=0;i<a.count;i++)held.add(Math.floor(a.getX(i)*TILES)+1024);node.geometry.dispose();}});
  return {id,tile,coverage,transparent,colors:[...colors],icon: pixels.some((v,i)=>i%4===3&&v===255),held:held.has(tile),faces:T[id]};
})()`);
assert.equal(rooted.id,7983);assert.equal(rooted.tile,1516);
assert(rooted.coverage>=40&&rooted.coverage<128,JSON.stringify(rooted));
assert.equal(rooted.transparent,0);assert(rooted.icon&&rooted.held);
assert.deepEqual(rooted.faces,[1516,1516,1516]);
const rootedPack=await tab.run(`(()=>{
 const tile=T[QC_ROOTED_DIRT][0],x=qcAtlasTileX(tile),y=qcAtlasPixelY(tile);
 const pixel=()=>Array.from(cx.getImageData(x,y,1,1).data);
 const before=pixel(),fixture=document.createElement("canvas");fixture.width=fixture.height=16;
 const c=fixture.getContext("2d");c.fillStyle="#1234a7";c.fillRect(0,0,16,16);
 qcApplyPack(new Map([[501,fixture]]),new Map(),"test","volatile");
 const override=pixel();qcApplyPack(new Map(),new Map(),"","original");
 return {before,override,restored:pixel()};
})()`);
assert.deepEqual(rootedPack.override,[18,52,167,255]);
assert.deepEqual(rootedPack.restored,rootedPack.before);
console.log('PASS Rooted Dirt is separate from the brown concrete atlas tile, with fully opaque high-contrast roots on world faces and normal inventory/held rendering');

const magenta=await tab.run(`(()=>{
 const id=QC_MAGENTA_DYE;gameMode='creative';cfg.lang='en';openInv(false);
 const search=document.getElementById('inv-search');search.value='magenta dye';search.dispatchEvent(new Event('input'));
 const row=document.querySelector('#inv-grid [data-qc-inv-item="'+id+'"]');
 const pixels=id=>{
  const icon=qcMakeItemIcon(id),context=icon.getContext('2d');return context.getImageData(0,0,icon.width,icon.height).data;
 };
 const magenta=pixels(id),ordinary=pixels(46);
 let saturated=0;for(let i=0;i<magenta.length;i+=4)if(magenta[i]===190&&magenta[i+1]===79&&magenta[i+2]===196&&magenta[i+3]===255)saturated++;
 const shape=magenta.every((v,i)=>i%4!==3||v===ordinary[i]);
 return {id,heading:document.querySelector('#inv-grid .inv-heading')?.textContent,title:row?.getAttribute('aria-label'),matches:document.querySelectorAll('#inv-grid [data-qc-inv-item="'+id+'"]').length,shape,saturated,localized:['en','ru','uk','es'].every(lang=>matchCreativeItem(id,I18N[lang].items[id]))};
})()`);
assert.equal(magenta.id,12701);assert.equal(magenta.heading,'Wool & dyes');
assert(magenta.title?.startsWith('Magenta Dye')&&magenta.matches===1&&magenta.shape&&magenta.saturated>0&&magenta.localized,JSON.stringify(magenta));
console.log('PASS Magenta Dye belongs to Wool & dyes and uses the standard dye silhouette');


 const beds=await tab.run(`(async()=>{
  const started=await qcEnterWorld([true,null,2558,'creative',{type:'flat',biome:'Plains',structures:false},DEFAULT_RULES],'overworld');
  if(!started)throw Error('Could not enter bed preview world');
  playing=false;
  const artFor=id=>Array.from(qcMakeItemIcon(id).getContext("2d").getImageData(0,0,32,32).data);
  const icons=[48,...QC_BEDS.keys()].map(artFor);
  const coverage=icons.map(art=>art.filter((alpha,i)=>i%4===3&&alpha).length);
  const distinctColors=new Set(icons.slice(1).map(art=>art.join(","))).size;
  const originalIcon=document.createElement("canvas");originalIcon.width=originalIcon.height=32;
  const painter=originalIcon.getContext("2d");painter.fillStyle="#11fe74";painter.fillRect(0,0,32,32);
  const packedIcon=document.createElement("canvas");packedIcon.width=packedIcon.height=32;
  qcPackIcons.set(391,originalIcon);qcPackPaintIcon(packedIcon,391);qcPackIcons.delete(391);
  const packPixel=Array.from(packedIcon.getContext("2d").getImageData(16,16,1,1).data);
  const held=qcMakeHeld(394),tiles=new Set();
  held.traverse(node=>{const uv=node.geometry?.attributes.uv;if(uv)for(let i=0;i<uv.count;i++)tiles.add(Math.floor(uv.getX(i)*TILES));});
  const worlds=[];
  for(let dir=0;dir<4;dir++){
   const x=7+dir*4,y=30,z=9,[dx,dz]=QC15_BED_DIRS[dir],head=[x+dx,y,z+dz];
   const keys=[idx(x,y,z),idx(...head)],old=keys.map(key=>data[key]);
   data[keys[0]]=48;data[keys[1]]=116;
   for(const key of keys){qc15BedDirs.set(key,dir);qcBedColors.set(key,394);}
   const sample=([a,b,c])=>{
    const columns=new Map([[(a%C)*C+c%C,[b]]]);
    const batches=qcBuildMeshRows(Math.floor(a/C),Math.floor(c/C),null,false,true,columns,false).next().value;
    const pos=batches.flatMap(batch=>batch.p),uv=batches.flatMap(batch=>batch.u);
    const heights=[...new Set(pos.filter((_,i)=>i%3===1).map(v=>Math.round((v-b)*16)))].sort((n,m)=>n-m);
    return [heights,[...new Set(uv.filter((_,i)=>i%2===0).map(u=>Math.floor(u*TILES)))]];
   };
   worlds.push({foot:sample([x,y,z]),head:sample(head),canonical:qc15BedPair([x,y,z],48).join()===head.join()});
   keys.forEach((key,i)=>{data[key]=old[i];qc15BedDirs.delete(key);qcBedColors.delete(key);});
  }
  return {coverage,distinctColors,packPixel,parts:held.userData.partCount,tiles:[...tiles],worlds};
 })()`);
 assert(beds.coverage.every(count=>count>100&&count<750),JSON.stringify(beds.coverage));
 assert.equal(beds.distinctColors,15);assert.deepEqual(beds.packPixel,[17,254,116,255]);
 assert(beds.parts>=10&&[4,27,160,176].every(tile=>beds.tiles.includes(tile)));
 for(const world of beds.worlds){
  assert(world.canonical);
  for(const [[heights,tiles],quilt] of [[world.foot,160],[world.head,176]]){
   assert.deepEqual(heights,[0,3,5,8,9]);assert([4,27,quilt].every(tile=>tiles.includes(tile)));
  }
 }
 console.log('PASS all 15 bed inventory colors, explicit resource-pack icon priority, held bed and both placed halves in all four facings');
 const skins=await tab.run(`(()=>{
  const bytes=canvas=>Array.from(canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data);
  const rectBytes=(canvas,[x,y,w,h])=>Array.from(canvas.getContext("2d").getImageData(x,y,w,h).data);
  const same=(a,b)=>a.join()===b.join();
  const uv=qcAvatarUV([0,0,8,8,8]),results=[];
  const roster=qc15Roster.slice();
  qc15SkinPresets();
  for(const id of Object.keys(qc15SkinLabels)){
   const art=qc15BuiltInSkin(id);
   qc15ChooseSkin(id);
   const localMaps=qcAvatarHead.children.find(child=>Array.isArray(child.material)&&child.material[0].map.image.width===8).material.map(m=>m.map.image);
   const expected=uv.map(r=>rectBytes(art,r));
   const preset=document.querySelector("[data-skin="+id+"] canvas");
   const expectedPreview=qcSkinNew(16,16),previewCtx=expectedPreview.getContext("2d");
   previewCtx.imageSmoothingEnabled=false;qcSkinLayer(previewCtx,art,uv[5],null,0,0,16,16);
   qc15RosterSet([...roster,{id:"skin-test",nick:"Skin Test",skin:id,ping:0}]);
   const remote=qc15Avatar("skin-test",[4,20,4,.7,.3]);
   const materials=remote.head.children[0].material,remoteMaps=materials.map(m=>m.map.image);
   const disposal=[0,0];
   const remoteOuter=remote.head.children[0].userData.qcSkinOuter.material;
   for(const m of [...materials,...remoteOuter]){m.addEventListener("dispose",()=>disposal[0]++);m.map.addEventListener("dispose",()=>disposal[1]++);}
   qc15DrawAvatars(.1);
   const aim=remote.root.rotation.y===.7&&remote.head.rotation.x===.3;
   let sleeping=true;
   for(const [dx,dz] of QC15_BED_DIRS){
    qc15MoveAvatar("skin-test",[25,20,25,Math.atan2(dx,dz),0],true);qc15DrawAvatars(.1);
    remote.root.updateMatrixWorld(true);
    const head=remote.head.getWorldPosition(new THREE.Vector3()).sub(remote.root.position);
    const faceUp=new THREE.Vector3(0,0,-1).applyQuaternion(remote.head.getWorldQuaternion(new THREE.Quaternion()));
    sleeping&&=Math.abs(head.x-.72*dx)<.001&&Math.abs(head.z-.72*dz)<.001&&faceUp.y>.999;
   }
   qc15RemoveAvatar("skin-test");
   results.push({id,unique:new Set(expected.map(a=>a.join())).size,allOpaque:expected.every(face=>face.every((v,i)=>i%4!==3||v===255)),
    local:localMaps.every((c,i)=>same(bytes(c),expected[i])),
    remote:remoteMaps.every((c,i)=>same(bytes(c),expected[i])),
    preview:same(bytes(preset),bytes(expectedPreview)),aim,sleeping,disposal});
  }
  qc15RosterSet(roster);
  // Imported player PNGs still use their supplied front and transparent overlays.
  const custom=qcSkinNew(64,64),c=custom.getContext("2d");
  c.fillStyle="#112233";c.fillRect(8,8,8,8);c.fillStyle="#ff0088";c.fillRect(40,8,1,1);
  qcApplySkin(custom);
  const head=qcAvatarHead.children.find(child=>Array.isArray(child.material)&&child.material[0].map.image.width===8);
  const face=head.material[5].map.image,overlay=head.userData.qcSkinOuter.material[5].map.image;
  const imported={base:[rectBytes(face,[0,0,1,1]),rectBytes(face,[1,0,1,1])],
   overlay:[rectBytes(overlay,[0,0,1,1]),rectBytes(overlay,[1,0,1,1])]};
  qc15ChooseSkin("explorer");return {results,imported};
 })()`);
 assert.deepEqual(skins.results.map(row=>row.id),['explorer','ranger','miner','diver']);
 for(const row of skins.results){
  assert(row.unique>=5&&row.allOpaque&&row.local&&row.remote&&row.preview&&row.aim&&row.sleeping,JSON.stringify(row));
  assert.deepEqual(row.disposal,[12,12]);
 }
 assert.deepEqual(skins.imported,{base:[[17,34,51,255],[17,34,51,255]],overlay:[[255,0,136,255],[0,0,0,0]]});
 console.log('PASS preset heads in selection menu, local third-person and remote avatars, disposal and imported PNG overlay');
 if(process.env.QC_PARTIAL_LIGHT==='1'){
  const lit=await tab.run(`(async()=>{
   if(!await qcEnterWorld([true,null,68572,'creative',{type:'flat',biome:'Plains',structures:false},DEFAULT_RULES],'overworld'))throw Error('flat world');
   playing=false;
   const x=C,y=Math.floor(P.y)+5,z=C+4;
   const slab=[...SLAB_VARIANTS].find(([,b])=>!b.top&&b.block===3)[0];
   const stairs=[...qcStairs].find(([,b])=>b.dir===0&&!b.top&&b.block===3)[0];
   for(const left of [x-1,x]){setBlock(left,y,z,slab,true);setBlock(left,y,z+4,stairs,true)}
   setBlock(x-1,y+1,z-1,3,true);setBlock(x-1,y+1,z+3,3,true);
   setBlock(x+2,y-1,z+1,3,true);setBlock(x+2,y,z+1,35,true);
   const meshes=()=>{
    const out=[];
    for(let cx0=0;cx0<=1;cx0++){
     qcMeshLighting={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};
     try{const iterator=qcBuildMeshRows(cx0,1,null,false,true,null,true);let current;do current=iterator.next();while(!current.done);out.push(current.value[0])}
     finally{qcMeshLighting=null}
    }
    return out;
   };
   const top=(mesh,px,py,pz)=>{
    const quads=[];
    for(let i=0;i<mesh.p.length/3;i+=4){
     const corners=Array.from({length:4},(_,j)=>[...mesh.p.slice((i+j)*3,(i+j)*3+3),mesh.c[(i+j)*3],mesh.source[i+j]]);
     if(corners.every(p=>p[1]===py&&p[0]>=px&&p[0]<=px+1&&p[2]>=pz&&p[2]<=pz+1)&&
       new Set(corners.map(p=>p[0])).size>1&&new Set(corners.map(p=>p[2])).size>1)quads.push(...corners);
    }
    return quads;
   };
   const seamMatches=(left,right)=>{
    const on=a=>a.filter(p=>p[0]===x).map(p=>p.slice(1).join(',')).sort();
    const L=on(left),R=on(right);return L.length>0&&L.join(';')===R.join(';')
   };
   cfg.smoothLighting=true;let [left,right]=meshes();
   const ls=top(left,x-1,y+.5,z),rs=top(right,x,y+.5,z);
   const lt=top(left,x-1,y+1,z+4),rt=top(right,x,y+1,z+4);
   const slabGrad=new Set(ls.map(p=>p[3])).size,stairGrad=new Set(lt.map(p=>p[3])).size;
   const hasSource=ls.concat(rs).some(p=>p[4]>0);
   setBlock(x+2,y,z+1,0,true); // Legacy lit blocks use a separate batch.
   cfg.smoothLighting=false;[left]=meshes();
   const flat=top(left,x-1,y+.5,z);
   return {slabSeam:seamMatches(ls,rs),stairsSeam:seamMatches(lt,rt),slabGrad,stairGrad,hasSource,
    off:flat.length>0&&new Set(flat.map(p=>p[3])).size===1&&flat.every(p=>p[4]===0)};
  })()`);
  assert(lit.slabSeam&&lit.stairsSeam&&lit.slabGrad>1&&lit.stairGrad>1&&lit.hasSource&&lit.off,JSON.stringify(lit));
  console.log('PASS fractional stair/slab AO and torch light, cross-chunk seams and settings toggle',lit);
 }
 if(process.env.QC_DIM_LIGHT==='1'){
  for(const dim of ['sift','end','nether']){
   const result=await tab.run('('+async function(dim){
    const save={seed:23917,dimension:dim,edits:{},mode:'creative',worldConfig:{type:'normal',structures:false},generatorVersion:qcGeneratorForSave(null)};
    if(!await qcEnterWorld([false,save],dim))throw Error('World fixture '+dim);
    playing=false;
    const x=C,y=H-9,z=C+5,patch=dim==='sift'?210:3;
    const previous=cfg.smoothLighting;
    for(let dz=-2;dz<=3;dz++)for(let dx=-4;dx<=5;dx++)for(let h=y-2;h<H;h++)setBlock(x+dx,h,z+dz,0,true);
    for(let dx=-2;dx<=2;dx++){setBlock(x+dx,y-1,z,3,true);setBlock(x+dx,y,z,patch,true)}
    for(let dz=-1;dz<=1;dz++)for(let dx=-3;dx<=-1;dx++)setBlock(x+dx,y+5,z+dz,3,true);
    function quads(cx,px,which){
     qcMeshLighting={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};
     try{
      const batch=()=>{const it=qcBuildMeshRows(cx,1,null,false,true,null,true),arrays=it.next().value;return arrays[which]};
      const g=batch(),step=which===1?4:3,targetY=which===1?y+waterHeight(px,y,z)/16:y+1,total=[];
      for(let i=0;i<g.p.length/3;i+=4){
       const corners=Array.from({length:4},(_,j)=>{
        const k=i+j,a=g.p[k*3],b=g.p[k*3+1],c=g.p[k*3+2];
        const tint=which===1?getPearlWaterTint(a,c)[0]:1;
        return {a,b,c,light:g.c[k*step]/tint,alpha:which===1?g.c[k*step+3]:1,source:g.source[k]||0};
       });
       if(corners.every(p=>p.b===targetY&&p.a>=px&&p.a<=px+1&&p.c>=z&&p.c<=z+1)&&new Set(corners.map(p=>p.a)).size===2&&new Set(corners.map(p=>p.c)).size===2)total.push(...corners);
      }
      return total;
     }finally{qcMeshLighting=null}
    }
    const mean=v=>v.reduce((n,p)=>n+p.light,0)/v.length;
    const edge=v=>v.filter(p=>p.a===x).sort((a,b)=>a.c-b.c);
    try{
     const which=dim==='sift'?1:0;
     cfg.smoothLighting=true;
     const L=quads(0,x-1,which),R=quads(1,x,which),exposed=quads(1,x+2,which),covered=quads(0,x-2,which);
     const a=edge(L),b=edge(R),seam=a.length===2&&b.length===2&&a.every((p,i)=>Math.abs(p.light-b[i].light)<1e-7&&p.alpha===b[i].alpha);
     setBlock(x-2,y+1,z+1,35,true);
     const aroundTorch=quads(0,x-2,which);
     setBlock(x-2,y+1,z+1,0,true);
     cfg.smoothLighting=false;
     const hard=quads(0,x-1,which);
     return {dim,L,R,seam,open:mean(exposed),shadow:mean(covered),hard,
      glow:which===1?mean(aroundTorch)>mean(covered):aroundTorch.some(p=>p.source>0)};
    }finally{cfg.smoothLighting=previous}
   }.toString()+')('+JSON.stringify(dim)+')');
   assert(result.L.length===4&&result.R.length===4&&result.seam&&result.open>result.shadow+.15&&result.glow,JSON.stringify(result));
   assert(new Set(result.L.map(p=>p.light.toFixed(5))).size>1,JSON.stringify(result));
   assert(result.hard.length===4&&new Set(result.hard.map(p=>p.light.toFixed(5))).size===1,JSON.stringify(result));
   console.log('PASS '+dim+' smooth cover gradient, cross-chunk continuity, torch response, and hard-light toggle');
  }
 }
 if(process.env.QC_RENDER_LIFECYCLE==='1'){
  const life=await tab.run("(async()=>{\n const rules={...DEFAULT_RULES,doMobSpawning:false};\n const enter=seed=>qcEnterWorld([true,null,seed,'creative',{type:'flat',biome:'Plains',structures:false},rules],'overworld');\n if(!await enter(68570))throw Error('Could not start disposable world');\n playing=false;\n const watched={},watch=(key,object)=>{watched[key]=0;object.addEventListener('dispose',()=>watched[key]++)};\n const woodCalls=[],drawWood=qcAnimateDimWoodEnds;\n qcAnimateDimWoodEnds=phase=>{woodCalls.push(phase);return drawWood(phase)};\n try{for(const t of [12000,12200,12400,12600,12800,13000,13201])qcAnimateLiquids(t)}\n finally{qcAnimateDimWoodEnds=drawWood}\n const oldChunk=chunks.filter(Boolean).flat()[0];if(!oldChunk)throw Error('Warm world has no chunks');\n watch('chunk',oldChunk.geometry);watch('worldMaterial',oldChunk.material);\n const bolt=qcArrowModel();let firstBolt;bolt.traverse(o=>{if(o.geometry&&!firstBolt)firstBolt=o});\n watch('bolt',firstBolt.geometry);scene.add(bolt);qcMobShots.push({mesh:bolt});\n const elemental=new THREE.Mesh(qcShotGeo,new THREE.MeshBasicMaterial());watch('sharedShotGeo',qcShotGeo);watch('shotMat',elemental.material);scene.add(elemental);qcMobShots.push({mesh:elemental});\n qcMakeParticles(P.x,P.y,P.z,'#ffffff',2);watch('particleMat',particles[0].m.material);watch('sharedParticleGeo',pGeo);\n qcEffectBubble(P,{color:0xffa500});watch('bubbleMap',qcBubbleFxTexture);watch('bubbleMats',qcEffectBubbles[0].sprite.material);\n const id=[...QC_SPLASH_POTIONS.keys()][0];qcThrowSplash(id);watch('potionMap',qcItemDropTexture(id));watch('potionMat',qcSplashShots[0].mesh.material);\n spawnDrop(P.x+.7,P.y,P.z,QC_CARVED_PUMPKIN);\n const g=qcDropModels.get(QC_CARVED_PUMPKIN);let mesh;g.traverse(o=>{if(o.geometry&&!mesh)mesh=o});\n watch('dropMesh',mesh.geometry);watch('dropSharedMaterial',mesh.material);\n handItem=qcMakeHeld(QC_CARVED_PUMPKIN);qcHeldModels.set(QC_CARVED_PUMPKIN,handItem);heldPivot.add(handItem);\n let hand;handItem.traverse(o=>{if(o.geometry&&!hand)hand=o});watch('handMesh',hand.geometry);\n const spriteM=new THREE.Sprite(new THREE.SpriteMaterial());watch('spriteGeom',spriteM.geometry);watch('spriteMat',spriteM.material);disposeMesh(spriteM);\n if(!await enter(68571))throw Error('Could not switch disposable world');\n return {watched,woodCalls:woodCalls.length,state:{mobs:qcMobShots.length,particles:particles.length,splashes:qcSplashShots.length,bubbles:qcEffectBubbles.length,oldChunk:!!oldChunk.parent,holding:!!handItem,dropModel:qcDropModels.has(QC_CARVED_PUMPKIN)}};\n})()");
  assert.equal(life.woodCalls,2);
  for(const name of ['chunk','bolt','shotMat','particleMat','bubbleMap','bubbleMats','potionMap','potionMat','dropMesh','handMesh','spriteMat'])assert.equal(life.watched[name],1,name);
  for(const name of ['worldMaterial','sharedShotGeo','sharedParticleGeo','dropSharedMaterial','spriteGeom'])assert.equal(life.watched[name],0,name);
  assert.deepEqual(life.state,{mobs:0,particles:0,splashes:0,bubbles:0,oldChunk:false,holding:false,dropModel:false});
  console.log('Two real world loads dispose owned chunks, projectiles, potion and particle resources and retain shared atlas/geometry');
 }
 if(process.env.QC_CLOUD_TOGGLE==='1'){
  await poll(()=>tab.run("previewClouds.length>0"));
  const check=await tab.run('('+function(){
   const toggle=$('qc-show-clouds'),dim=qcDimName;
   const defaultOn=toggle.checked&&cfg.showClouds&&previewClouds.every(([c])=>c.visible);
   try{
    qcDimName='overworld';qcUpdateCloudField(0);const initial=qcCloudField.visible;
    toggle.click();renderPanorama(performance.now());const off=cfg.showClouds===false&&!qcCloudField.visible&&previewClouds.every(([c])=>!c.visible);
    toggle.click();renderPanorama(performance.now());const on=cfg.showClouds&&qcCloudField.visible&&previewClouds.every(([c])=>c.visible);
    qcDimName='nether';qcUpdateCloudField(0);const dimensions=!qcCloudField.visible;
    toggle.click();
    return {defaultOn,initial,off,on,dimensions};
   }finally{qcDimName=dim}
  }.toString()+')()');
  assert(Object.values(check).every(Boolean),JSON.stringify(check));
  const reopened=await page(first);
  await poll(()=>reopened.run("typeof renderPanorama==='function'&&previewClouds.length>0&&cfg.showClouds===false&&!$('qc-show-clouds').checked&&previewClouds.every(([c])=>!c.visible)"));
  console.log('PASS clouds can be disabled and re-enabled in world and title, absent in Nether, and persist across page loads');
 }
 }
 if(process.env.QC_COMMAND_BLOCKS==='1'||process.env.QC_COMMAND_BLOCKS_ONLY==='1'){
  const blocks=await tab.run('('+async function(){
   const enter=(s=null)=>qcEnterWorld(s?[false,s]:[true,null,67321,'creative',{type:'flat',structures:false,allowCheats:true}],'overworld');
   if(!await enter())throw Error('fixture load');
   const [impulse,chain,repeat]=QC_CB_IDS,x=C+5,y=Math.floor(P.y)+5,z=C+7;
   const a=[x,y,z],b=[x+1,y,z],c=[x+3,y,z],power=[x,y,z-1],at=p=>idx(...p);
   Object.assign(P,{x:x+.5,y:y-.4,z:z+2.5,hp:20});
   qcRSReset();setBlock(...a,impulse+3,true);setBlock(...b,chain+3,true);setBlock(...c,repeat+3,true);
   const inCatalogue=QC_CB_IDS.every(id=>qcCreativeInventoryGroups().some(g=>g[3].includes(id)))&&qcAtlasDiagnostics().collisions.length===0;
   const clicked=qcCBUse(a,get(...a)),dialog=document.getElementById('qc-cb-dialog'),input=dialog?.querySelector('textarea');
   const long='say '+Array(250).fill('command ').join('')+'x'.repeat(1500);
   if(!input)throw Error('Command block editor did not open');
   const accepted=input.maxLength===4096&&qcCBClean(long)===long&&QCCommandSyntax.parse('/'+long)===null;
   input.value=long;dialog.querySelector('form').requestSubmit();
   const wrote=qcCBRows.get(at(a))?.command===long&&!document.getElementById('qc-cb-dialog');
   playing=false;gamerules.commandBlockOutput=false;
   const beforeLog=qcChatLog.length,out=qcCBExecute(long,[x,y,z]),quiet=beforeLog===qcChatLog.length;
   const row=(command,always=false,conditional=false)=>({command,always,conditional,output:'',powered:false,ok:false});
   qcCBRows.set(at(a),row('setblock ~ ~1 ~ stone'));qcCBRows.set(at(b),row('setblock ~ ~1 ~ dirt',true,true));
   qcCBRows.set(at(c),row('time add 1',true));
   qcRedstoneTick(.05);
   const unpowered=get(x,y+1,z)===0&&get(x+1,y+1,z)===0;
   const preTime=qcWorldTick();setBlock(...power,QC_REDSTONE_BLOCK,true);qcRedstoneTick(.05);
   const didRun=get(x,y+1,z)===3&&get(x+1,y+1,z)===2&&qcWorldTick()===preTime+1;
   setBlock(x,y+1,z,0,true);qcRedstoneTick(.05);
   const edgeOnly=get(x,y+1,z)===0&&qcWorldTick()===preTime+2;
   setBlock(...power,0,true);qcRedstoneTick(.05);
   qcCBRows.get(at(a)).command='setblock ~ ~70 ~ stone';
   setBlock(x+1,y+1,z,0,true);setBlock(...power,QC_REDSTONE_BLOCK,true);qcRedstoneTick(.05);
   const failedChain=get(x+1,y+1,z)===0&&!qcCBRows.get(at(a)).ok;
   setBlock(...power,0,true);
   runCmd('/gamerule commandBlockOutput true');
   const rule=gamerules.commandBlockOutput===true;
   const saved=worldPayload();
   if(!await enter(saved))throw Error('fixture save load');
   playing=false;
   const persisted=qcCBRows.size===3&&qcCBRows.get(at(b))?.conditional===true&&qcCBRows.get(at(c))?.always===true;
   qcSetMode13('survival');
   const survival=!qcCBCanEdit()&&!qcCreativeAcquire(impulse,1)&&qcCBUse(a,get(...a))&&!document.getElementById('qc-cb-dialog');
   qcSetMode13('creative');worldConfig.allowCheats=false;
   const disabled=!qcCBCanEdit()&&!qcCreativeAcquire(repeat,1)&&!qcCBExecute('time set noon',[x,y,z]).ok;
   worldConfig.allowCheats=true;
   const forbidden=['/op test','/unop test','/dimension nether','/test:addon','/me says this'].every(v=>qcCBClean(v)===null)&&qcCBClean('/gamemode creative')!==null;
   const bounded=qcCBClean('say '+'x'.repeat(4093))===null;
   cfg.lang='en';applyLang();show(true);
   const beforeFace=qcRSFace(get(...a),QC_RS_DIR[3]);
   const switchTo=kind=>{
    qcCBUse(a,get(...a));const dialog=$('qc-cb-dialog'),select=dialog?.querySelector('select');
    if(!select||select.options.length!==3)throw Error('No command block type selector');
    select.value=kind;dialog.querySelector('form').requestSubmit();
    return !document.getElementById('qc-cb-dialog');
   };
   qcCBRows.set(at(a),row('say switched',false,true));
   const switchedChain=switchTo('chain')&&get(...a)===chain+3&&qcRSFace(get(...a),QC_RS_DIR[3])!==beforeFace&&
    qcCBRows.get(at(a)).command==='say switched'&&qcCBRows.get(at(a)).conditional===true&&qcCBRows.get(at(a)).always===false;
   const switchedRepeat=switchTo('repeating')&&get(...a)===repeat+3&&qcCBRows.get(at(a)).command==='say switched';
   const switchedImpulse=switchTo('impulse')&&get(...a)===impulse+3&&qcRSFace(get(...a),QC_RS_DIR[3])===beforeFace;
   const signature=canvas=>{
    if(!canvas)return null;
    const rgba=canvas.getContext('2d').getImageData(0,0,32,32).data,rgb=[0,0,0];let solid=0;
    for(let i=0;i<rgba.length;i+=4)if(rgba[i+3]===255){solid++;for(let j=0;j<3;j++)rgb[j]+=rgba[i+j]}
    return {solid,rgb};
   };
   openInv(false,false);const search=$('inv-search');search.value='command block';search.dispatchEvent(new Event('input'));
   const icons=QC_CB_IDS.map(id=>signature($('inv-grid').querySelector('[data-qc-inv-item="'+id+'"] canvas')));
   const tint=icons.every(icon=>icon?.solid>450)&&icons[0].rgb[0]>icons[0].rgb[1]&&icons[1].rgb[1]>icons[1].rgb[0]&&icons[2].rgb[2]>icons[2].rgb[0];
   const lightSpecial=signature(qcMakeItemIcon(QC_LIGHT_BASE+8));
   const notSpecial=icons.every(icon=>JSON.stringify(icon)!==JSON.stringify(lightSpecial));
   const slots=QC_CB_IDS.map((id,i)=>{if(!qcCreativeAcquire(id,1,true)||!qcSetHotStack(i,id,0))throw Error('Failed to bind command-block slot');return i});
   renderBar();
   const offset=Number(touch||Boolean(qcOffHand)),hot=slots.map(i=>signature($('bar').children[i+offset]?.querySelector('canvas')));
   const hotbarIcons=JSON.stringify(hot)===JSON.stringify(icons);
   const held=QC_CB_IDS.every(id=>{
    const mesh=qcMakeHeld(id).children.find(child=>child.geometry?.userData.qcPackUV);
    const front=qcRSFace(id,[0,0,1]);
    return mesh?.geometry.userData.qcPackUV.rows.some(row=>row[2]===front);
   });
   return {inCatalogue,clicked,accepted,wrote,long:out.ok&&out.output.length>3000,quiet,unpowered,didRun,edgeOnly,failedChain,rule,persisted,survival,disabled,forbidden,bounded,
    switchedChain,switchedRepeat,switchedImpulse,tint,notSpecial,hotbarIcons,held};
  }.toString()+')()');
  assert(Object.values(blocks).every(Boolean),JSON.stringify(blocks));
  console.log('PASS command block editor, three variants, 4096-char local commands, redstone edge, repeating, conditional chain, gamerule, save/reload and edit permissions');
 }
 assert.deepEqual(errors,[]);
 console.log('Atlas worker used on first load, versioned IndexedDB cache used on reload, byte-equivalent Canvas fallback and real app boot');
}finally{
 ws?.close();child.kill();await new Promise(resolve=>server.close(resolve));
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:150}).catch(()=>{});
}
