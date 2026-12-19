import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_THERMAL_MODE||'lan';
const relay=process.env.QC_THERMAL_RELAY||'';
const three=process.env.QC_THERMAL_THREE_FILE?await readFile(process.env.QC_THERMAL_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-thermal-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_THERMAL_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-thermal-chrome-'));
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
  await poll(()=>run('typeof THREE==="object" && typeof P!=="undefined" && typeof qcAdventure!=="undefined" && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'),120000).catch(error=>{throw new Error([error.message,...log].join("\n"))});
  const key=(type,code,value,vk)=>cdp('Input.dispatchKeyEvent',{type,code,key:value,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk},sessionId);
  return {run,key};
 }




 const {run}=await page();
 const result=await run(async()=>{
  if(!await qcEnterWorld([true,null,14712,'creative',{type:'flat',biome:'Winter',structures:false}],'overworld'))throw Error('thermal fixture');
  playing=false;
  const y=H-12,ice=56,snow=SNOW_LAYERS[3],cell=(x,z)=>[x,y,z];
  const put=(x,z,id)=>{const p=cell(x,z);setBlock(x,y-1,z,3,true);setBlock(...p,id,true);return p};
  const torch=put(20,20,35),litSnow=put(23,20,snow),litIce=put(20,23,ice),far=put(24,20,snow);
  const snowBlock=put(19,20,55),packed=put(20,19,214);
  put(40,20,QC_REDSTONE_TORCH);const weakIce=put(40,21,ice),weakSnow=put(41,20,snow);
  put(57,20,QC_SOUL_TORCH);const soulIce=put(57,21,ice),soulSnow=put(58,20,snow);
  const daylight=put(76,20,ice);
  put(20,40,35);const behindWall=put(22,40,ice);
  for(let yy=y-1;yy<=y+1;yy++)for(let z=39;z<=41;z++)setBlock(21,yy,z,3,true);
  put(40,40,467);const glowstoneSnow=put(44,40,snow);
  const level11Block=put(59,40,ice);qcLightSet(58,y,40,11);
  const level12Block=put(71,40,ice);qcLightSet(70,y,40,12);
  const runSteps=(n)=>{for(let i=0;i<n;i++)stepIceHeat(.35)};
  const check={levels:qcMeltLightAt(...litSnow)===11&&qcMeltLightAt(...litIce)===11&&qcMeltLightAt(...far)===10&&qcMeltLightAt(...glowstoneSnow)===11,
   weak:qcMeltLightAt(...weakIce)<11&&qcMeltLightAt(...soulIce)===9&&qcMeltLightAt(...level11Block)===10,
   blocked:qcMeltLightAt(...behindWall)<11};
  gamerules.randomTickSpeed=0;runSteps(44);check.staysFrozen=get(...litIce)===ice&&get(...litSnow)===snow;
  gamerules.randomTickSpeed=1;cfg.smoothLighting=false;worldTime=45;runSteps(30);
  check.thaw=get(...litSnow)===0&&get(...litIce)===9&&get(...torch)===35&&get(...glowstoneSnow)===0&&get(...level12Block)===9;
  check.protected=[far,weakSnow,soulSnow].every(p=>get(...p)===snow)&&
   [weakIce,soulIce,daylight,behindWall,level11Block].every(p=>get(...p)===ice)&&get(...packed)===214&&get(...snowBlock)===55;
  setBlock(21,y,40,0,true);cfg.smoothLighting=true;runSteps(30);
  check.removalUpdates=get(...behindWall)===9;
  return check;
 });
 assert(Object.values(result).every(Boolean),JSON.stringify(result));
 assert.deepEqual(log,[]);
 console.log('PASS real Chrome: torch and glowstone thaw at propagated block light 11, lamp remains, redstone/soul and daylight do not thaw; shadow removal, permanent variants and randomTickSpeed=0');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
