import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_LOCATE_NET_MODE||'lan';
const relay=process.env.QC_LOCATE_NET_RELAY||'';
const three=process.env.QC_LOCATE_NET_THREE_FILE?await readFile(process.env.QC_LOCATE_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-locate-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_LOCATE_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-tree-crowns-chrome-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,
 '--disable-background-timer-throttling','--disable-renderer-backgrounding','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--no-first-run','--no-default-browser-check','--disable-dev-shm-usage','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
let ws;
try {
 const [port,path]=(await poll(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);
 await once(ws,'open');
 let seq=0;const pending=new Map();
 const cdp=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));
 });
 ws.on('message',buf=>{
  const m=JSON.parse(buf);
  if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result)}}
  else if(m.method==='Fetch.requestPaused')void cdp('Fetch.fulfillRequest',{requestId:m.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/javascript'}],body:three.toString('base64')},m.sessionId);
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 });
 async function page(){
  const {browserContextId}=await cdp('Target.createBrowserContext');
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);
  if(three)await cdp('Fetch.enable',{patterns:[{urlPattern:'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'}]},sessionId);
  const run=async expression=>{
   if(typeof expression==='function')expression='('+expression.toString()+')()';
   const m=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
   if(m.exceptionDetails)throw Error([m.exceptionDetails.exception?.description||m.exceptionDetails.text,...log].join("\n"));
   return m.result.value;
  };
  await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof THREE==="object" && !!P && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  return run;
 }

 const pageRun=await page();
 const state=await pageRun(async()=>{
  if(!await qcEnterWorld([true,null,82912,'survival',{type:'flat',biome:'Plains',structures:false,allowCheats:true}],'overworld'))throw Error('world unavailable');
  show(true);
  const x=Math.floor(P.x)+6,y=Math.floor(P.y)+3,z=Math.floor(P.z)+2,key=idx(x,y,z);
  setBlock(x,y-1,z,2,true);setBlock(x,y,z,75,true);
  setBlock(x+1,y+2,z,3,true);
  const random=Math.random;Math.random=()=>.99;
  let blocked,retry;
  try{
   blocked=!growSaplings(0,key)&&get(x,y,z)===75&&get(x,y+1,z)===0&&get(x+1,y+2,z)===3;
   setBlock(x+1,y+2,z,0,true);
   retry=growSaplings(0,key)&&get(x,y,z)===8&&get(x+1,y+2,z)===10;
  }finally{Math.random=random}
  const natural=[x+9,y,z],other=[x+14,y,z],cells=([x,y,z])=>[[x,y,z,8],[x,y+1,z,8],[x+1,y+1,z,10],[x,y+2,z,10]];
  for(const [x,y,z] of [natural,other])setBlock(x,y-1,z,2,true);
  const planA=cells(natural),planB=cells(other);
  const placed=qcWriteNativeTree(planA)&&qcWriteNativeTree(planB);
  // Roof replaces one leaf; a wooden roof beam of the same ID takes ownership too.
  const roof=planA[2].slice(0,3),beam=planA[1].slice(0,3);
  qcBuild(...roof,4);qcBuild(...beam,8);qcRemoveClippedNativeTrees();
  const noGhost=placed&&get(...natural)===0&&get(...planA[3].slice(0,3))===0&&get(...roof)===4&&get(...beam)===8&&planB.every(([a,b,c,id])=>get(a,b,c)===id);
  const audit=[];
  const remove=qcRemoveClippedNativeTrees;
  qcRemoveClippedNativeTrees=()=>{
   const observed=qcNativeTreePlans.map(({cells})=>cells.map(([k,id])=>[k,id]));
   remove();
   audit.push({count:observed.length,partial:observed.filter(plan=>plan.some(([k,id])=>data[k]===id)&&!plan.every(([k,id])=>data[k]===id)).length});
  };
  try{
   const live=[true,{seed:41853,generatorVersion:21,v:'1.6.1',mode:'creative',edits:{},qcDepthVersion:1,qcFancyOakEnabled:true,worldConfig:{type:'biome',biome:'Plains',structures:true,allowCheats:true}}];
   if(!await qcEnterWorld(live,'overworld'))throw Error('v21 village fixture unavailable');
   if(generatorVersion!==21||!qcVillageSites.length)throw Error('fixture missing village');
   const save=structuredClone(worldPayload());save.generatorVersion=20;
   if(!await qcEnterWorld([true,save],'overworld'))throw Error('v20 save unavailable');
  }finally{qcRemoveClippedNativeTrees=remove}
  return {blocked,retry,noGhost,naturalVillage:audit[0]?.count>0&&audit[0].partial===0,legacy:generatorVersion===20&&audit[1]?.count===0};
 });
 for(const [name,value] of Object.entries(state))assert.equal(value,true,name);

 const light=await pageRun(async()=>{
  if(!await qcEnterWorld([true,null,82912,'creative',{type:'flat',biome:'Plains',structures:false}],'overworld'))throw Error('lighting world unavailable');
  show(true);
  const x=64,y=96,z=70;
  for(const a of [x-1,x])for(const b of [y-1,y])setBlock(a,b,z,10,true);
  for(const [a,b,c] of [[x-1,y,z+1],[x-1,y+1,z],[x-1,y+1,z+1],[x-2,y,z],[x-2,y+1,z],[x-2,y-1,z+1]])setBlock(a,b,c,10,true);
  setBlock(x-4,y-1,z-2,3,true);setBlock(x-4,y,z-2,35,true);
  const previous=cfg.smoothLighting;
  function face(a,b,minY,maxY,plan=false){
   const prev=qcMeshLighting,wasBuilding=qcLavaLightBuilding;
   qcMeshLighting={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};
   qcLavaLightBuilding=true;qcLavaLightCache.clear();
   const cxi=a/C|0,czi=z/C|0;
   try{
    const mask=plan?qc15MeshApi.buildFacePlan(qc15FaceSnapshot(cxi,czi,minY,maxY)):null;
    const rows=qcBuildMeshRows(cxi,czi,mask,false,true,null,true,false,minY,maxY);
    const geometry=rows.next().value,owner=qc15OverlayOwner(a,b,z);
    for(const batch of [geometry[0],geometry[2]]){
     const at=qc15OwnerSpan(batch.owners,owner);if(at<0)continue;
     for(let i=batch.owners[at+1],end=batch.owners[at+3]??batch.i.length;i+5<end;i+=6){
      const indexes=[...new Set(batch.i.slice(i,i+6))];
      if(indexes.length!==4||!indexes.every(k=>batch.p[k*3+2]===z))continue;
      return indexes.map(k=>[batch.p[k*3],batch.p[k*3+1],...batch.c.slice(k*3,k*3+3),batch.source[k]??0]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
     }
    }
    throw Error('no foliage north face');
   }finally{qcMeshLighting=prev;qcLavaLightBuilding=wasBuilding;qcLavaLightCache.clear()}
  }
  try{
   cfg.smoothLighting=true;
   const shapes=[[x-1,y-1,64,96],[x,y-1,64,96],[x-1,y,96,129],[x,y,96,129]],faces=shapes.map(a=>face(...a));
   const corner=faces.map(f=>f.find(v=>v[0]===x&&v[1]===y).slice(2));
   const same=corner.every(c=>JSON.stringify(c)===JSON.stringify(corner[0]));
   const worker=qc15MeshApi&&JSON.stringify(faces)===JSON.stringify(shapes.map(a=>face(...a,true)));
   cfg.smoothLighting=false;
   const flat=shapes.map(a=>face(...a));
   const tile=faceTile(10,x,y,z,[0,0,-1]),alpha=cx.getImageData(qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16).data.filter((_,i)=>i%4===3);
   return {same,worker,gradient:faces.some(f=>new Set(f.map(v=>v[2])).size>1),flat:flat.every(f=>new Set(f.map(v=>v[2])).size===1),
    source:faces.some(f=>f.some(v=>v[5]>0)),cutout:mats[0].alphaTest===.5&&alpha.some(a=>a<128)&&alpha.some(a=>a>=128),
    sky:hasSky(x,y-1,z)&&!qcAmbientSolid(10),corner};
  }finally{cfg.smoothLighting=previous}
 });
 for(const name of ['same','worker','gradient','flat','source','cutout','sky'])assert.equal(light[name],true,name+' '+JSON.stringify(light));
 console.log('PASS soft leaf gradient, horizontal/vertical seams, Worker equivalence, nearby torch and alpha cutout',light.corner);

 assert.deepEqual(log,[]);
 console.log('PASS atomic saplings and uncut tree crowns near generated villages',state);
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
