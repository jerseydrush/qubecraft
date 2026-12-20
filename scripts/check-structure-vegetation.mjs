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

 const browser=await page();
 const result=await browser(async()=>{
  const brokenTree=[24,31,24],intactTree=[54,31,24],rootless=[24,27,55],cut=[54,27,55],intact=[75,27,55];
  const fallenPumpkin=[24,31,77],intactPumpkin=[54,33,77],lostMelon=[75,28,77],structureLantern=[100,34,77];
  const prune=qcPruneStructureVegetation,world=[true,null,41853,'creative',{type:'flat',biome:'Plains',structures:false,allowCheats:true}];
  let hiveKey,safeHiveKey,observed=[];
  qcPruneStructureVegetation=()=>{
   const sites=new Int16Array(N*N).fill(MIN_Y);
   for(const [x,y,z] of [brokenTree,intactTree]){
    qcBuild(x,y-2,z,1);
    if(!qcWriteNativeTree([[x,y-1,z,8],[x,y,z,8],[x,y+1,z,8],[x,y+2,z,10]]))throw Error('Natural tree fixture unavailable');
    sites[x+N*z]=y-2;
   }
   const type=worldConfig.type;worldConfig.type='normal';
   try{qcGenerateHives(sites)}finally{worldConfig.type=type}
   hiveKey=[...qcGeneratedHiveSupports].find(([,q])=>q.support===idx(...brokenTree))?.[0];
   safeHiveKey=[...qcGeneratedHiveSupports].find(([,q])=>q.support===idx(...intactTree))?.[0];
   if(hiveKey===undefined||safeHiveKey===undefined)throw Error('Natural hives fixture unavailable');
   for(const [x,y,z] of [rootless,cut,intact]){
    qcBuild(x,y-1,z,5);qcWriteNativeCactus(x,y,z);
    if(!qcCactusBloom(x,y+3,z))throw Error('Natural cactus fixture unavailable');
    data[idx(x,y+3,z)]=QC_CACTUS_FLOWER;
   }
   const biome=worldConfig.biome;worldConfig.biome='Winter';worldConfig.type='biome';
   try{
    for(const [x,y,z] of [fallenPumpkin,intactPumpkin,lostMelon])qcBuild(x,y-1,z,1);
    qcSetWildFarmFruit(...fallenPumpkin,QC_PUMPKIN);
    qcSetWildFarmFruit(...intactPumpkin,QC_PUMPKIN);
    qcSetWildFarmFruit(...lostMelon,QC_MELON);
   }finally{worldConfig.biome=biome;worldConfig.type=type;}
   const pumpkinCap=[fallenPumpkin[0],fallenPumpkin[1]+1,fallenPumpkin[2]];
   if(!Object.hasOwn(edits,idx(...fallenPumpkin))&&get(...pumpkinCap)!==83)throw Error('Snowy native pumpkin fixture unavailable');
   qcBuild(fallenPumpkin[0],fallenPumpkin[1]-1,fallenPumpkin[2],0);
   qcBuild(lostMelon[0],lostMelon[1]-1,lostMelon[2],0);
   qcBuild(...structureLantern,QC_JACK_O_LANTERN);
   // A structure beam replaces the same wood ID; geometric ID alone does not preserve tree ownership.
   qcBuild(...brokenTree,8);
   qcBuild(rootless[0],rootless[1]-1,rootless[2],0);
   qcBuild(cut[0],cut[1]+1,cut[2],4);
   qcRemoveClippedNativeTrees();prune();
   const column=([x,y,z])=>[0,1,2,3].map(i=>get(x,y+i,z));
   observed.push({
    cleanedHive:data[hiveKey]===0&&!qcGeneratedHives.has(hiveKey)&&get(...brokenTree)===8,
    intactHive:data[safeHiveKey]===567&&qcGeneratedHives.has(safeHiveKey),
    rootless:column(rootless).every(id=>id===0),
    clipped:column(cut).join(',')==='61,4,0,0',
    intact:column(intact).join(',')===[61,61,61,QC_CACTUS_FLOWER].join(','),
    fruits:get(...fallenPumpkin)===0&&get(...pumpkinCap)===0&&get(...lostMelon)===0&&get(...intactPumpkin)===QC_PUMPKIN&&get(...structureLantern)===QC_JACK_O_LANTERN
   });
  };
  try{
   if(!await qcEnterWorld(world,'overworld'))throw Error('Vegetation world unavailable');
   if(!qcHives.has(safeHiveKey)||qcHives.has(hiveKey))throw Error('Wrong native hive registration');
   const restored=structuredClone(worldPayload());
   const playerCactus=idx(rootless[0],rootless[1]+1,rootless[2]);
   restored.edits[playerCactus]=61;restored.edits[hiveKey]=567;restored.qcHives[hiveKey]=27;
   restored.edits[idx(...fallenPumpkin)]=QC_PUMPKIN;restored.edits[idx(fallenPumpkin[0],fallenPumpkin[1]+1,fallenPumpkin[2])]=83;
   if(!await qcEnterWorld([true,restored],'overworld'))throw Error('Vegetation save unavailable');
   if(data[playerCactus]!==61||data[hiveKey]!==567||qcHives.get(hiveKey)!==27||qcGeneratedHives.has(hiveKey))throw Error('Player edits lost or treated as native');
   if(get(...fallenPumpkin)!==QC_PUMPKIN||get(fallenPumpkin[0],fallenPumpkin[1]+1,fallenPumpkin[2])!==83)throw Error('Player-placed unsupported pumpkin or snow edit lost');
   return observed;
  }finally{qcPruneStructureVegetation=prune}
 });
 assert.equal(result.length,2);
 for(const pass of result)for(const [name,ok] of Object.entries(pass))assert.equal(ok,true,name);
 assert.deepEqual(log,[]);
 console.log('PASS real generator cactus/hive/pumpkin/melon ownership, structure clipping, dependent snow, intact fruit, lantern, and saved edit/honey preservation');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
