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
  const config={type:'biome',biome:'Winter',structures:true,allowCheats:true,difficulty:'peaceful'};
  let site,seedUsed;
  for(const worldSeed of [41853,42,69,777,16279]){
   if(!await qcEnterWorld([true,null,worldSeed,'creative',config],'overworld'))throw Error('Winter world failed');
   site=qcVillageSites.find(s=>s.farm);
   if(site){seedUsed=worldSeed;break;}
  }
  if(!site)throw Error('No naturally generated winter farm');
  playing=false;
  const [x,y,z]=site.center,farm=site.farm;
  const channel=Array.from({length:5},(_,i)=>[x-10,y-1,z+i-2]);
  const crops=farm.plots.length===10&&farm.plots.every(({pos:[a,b,c]})=>get(a,b-1,c)===52&&qcCrop(get(a,b,c)));
  const center=farm.torches.length===1&&farm.torches[0][2]===z&&farm.torches.every(p=>get(...p)===35&&qcTorchSupported(...p,0));
  const ends=farm.lanterns.length===2&&farm.lanterns.every(p=>get(...p)===222&&qcFireSupport(get(p[0],p[1]-1,p[2])));
  const temperatures=channel.map(p=>qcMeltLightAt(...p));
  const protectedWater=channel.every(p=>!qcFreezeSurfaceWater(p[0],p[2])&&get(...p)===9);
  const old=structuredClone(worldPayload());old.generatorVersion=25;old.edits={[idx(...channel[2])]:56};
  for(const p of [...farm.torches,...farm.lanterns])setBlock(...p,0,true);
  const middle=channel[2],coldControl=qcMeltLightAt(...middle)<QC_MELT_LIGHT&&qcFreezeSurfaceWater(middle[0],middle[2])&&get(...middle)===56;
  if(!await qcEnterWorld([true,old],'overworld'))throw Error('Old Winter world failed');
  playing=false;
  const oldFarm=qcVillageSites.find(s=>s.farm)?.farm;
  const carriedIce=get(...middle)===56;
  gamerules.randomTickSpeed=1;
  for(let n=0;n<60;n++)stepIceHeat(.5);
  const retrofit=generatorVersion===25&&oldFarm?.lanterns.length===2&&channel.every(p=>qcMeltLightAt(...p)>=11&&!qcFreezeSurfaceWater(p[0],p[2]));
  const meltsExisting=carriedIce&&get(...middle)===9;
  old.edits={[idx(x-12,y,z)]:3};
  if(!await qcEnterWorld([true,old],'overworld'))throw Error('Edited old Winter world failed');
  playing=false;
  const editedFarm=qcVillageSites.find(s=>s.farm)?.farm;
  const preservesEdit=generatorVersion===25&&editedFarm?.torches.length===2&&editedFarm?.lanterns.length===0&&get(x-12,y,z)===3;
  return {seedUsed,center,ends,crops,temperatures,protectedWater,coldControl,retrofit,meltsExisting,preservesEdit};
 });
 assert(result.center&&result.ends&&result.crops&&result.protectedWater&&result.coldControl&&result.retrofit&&result.meltsExisting&&result.preservesEdit&&result.temperatures.every(v=>v>=11),JSON.stringify(result));
 assert.deepEqual(log,[]);
 console.log('PASS generated winter village center torch and end lanterns protect all exposed canal cells without removing crops',result);
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
