import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode='lan';
const relay=process.env.QC_HOPPER_NET_RELAY||'';
const three=process.env.QC_HOPPER_NET_THREE_FILE?await readFile(process.env.QC_DRIP_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-hopper-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_DRIP_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-background-join-'));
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
  await poll(()=>run('typeof THREE==="object" && typeof P!=="undefined" && !!P && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  return run;
 }

 const host=await page(),guest=await page();
 const open=(handle,nick,hosting,code='')=>handle("qc15ShowNet();qc15SetMode("+JSON.stringify(mode)+");qc15Nick.value="+JSON.stringify(nick)+";qc15Code.value="+JSON.stringify(code)+";qc15Direct.value=location.host;qc15PrivateUrl.value=location.origin.replace('http','ws');qc15RelayUrl.value="+JSON.stringify(relay)+"||location.origin.replace('http','ws');void qc15ConnectUI("+hosting+")");
 await host(async()=>await start(true,null,47402,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',structures:false}));
 await host(()=>{setBlock(21,127,21,3);setBlock(21,-60,21,2)});
 await open(host,'Hopper host',true);
 await poll(()=>host('worldLoaded && qc15Room?.ready'));
 await guest(()=>{
  globalThis.qcTestTabHidden=true;
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>qcTestTabHidden});
  $('worlds').classList.remove('hide');
  document.dispatchEvent(new Event('visibilitychange'));
 });
 await open(guest,'Hopper guest',false,await host('qc15Room.code'));
 await poll(()=>guest('worldLoaded && qc15Room?.ready'));
 assert.equal(await guest("!playing && qcWorldPendingPlay && $('worlds').classList.contains('hide')"),true,'hidden guest queues gameplay, not the Worlds menu');
 await guest(()=>{
  qcTestTabHidden=false;
  document.dispatchEvent(new Event('visibilitychange'));
  delete document.hidden;
  delete globalThis.qcTestTabHidden;
 });
 await poll(()=>guest("playing && !qcWorldPendingPlay && $('menu').classList.contains('hide') && $('worlds').classList.contains('hide') && !$('hud').classList.contains('hide')"));
 console.log('PASS actual LAN guest enters gameplay after simulated background-tab join');
 await poll(()=>host("qc15Room.accounts.size===1"));
 assert.deepEqual(await guest('[generatorVersion,MIN_Y,H,get(21,127,21),get(21,-60,21)]'),[await host('qcGeneratorForSave(null)'),-64,128,3,2],'tall world snapshot includes edits at both vertical extremes');
 await host(()=>{setBlock(21,127,21,4);setBlock(21,-60,21,3)});
 await poll(()=>guest('get(21,127,21)===4&&get(21,-60,21)===3'));
 console.log('PASS actual LAN snapshot and new block edits synchronize across tall-world vertical bounds');
 const rain=await host(()=>{
  const open=[21,29,24],roofed=[22,29,24],glassRoof=[23,29,24],lava=[24,29,24];
  for(const p of [open,roofed,glassRoof,lava])setBlock(...p,QC_CAULDRON);
  setBlock(22,31,24,3);setBlock(23,31,24,7);
  qcCauldronSet(lava,{n:1,id:QC_LAVA_FLASK,d:0});qcTickFrozen=true;
  isRaining=false;qcStepRainCauldrons(QC_RAIN_CAULDRON_LEVEL_TIME);
  const read=p=>qcCauldronState.get(idx(...p))?.n||0;
  const clear=read(open);
  isRaining=true;qcStepRainCauldrons(QC_RAIN_CAULDRON_LEVEL_TIME-1);
  const before=read(open);
  qcStepRainCauldrons(1);const first=read(open);
  qcStepRainCauldrons(QC_RAIN_CAULDRON_LEVEL_TIME);const second=read(open);
  qcStepRainCauldrons(QC_RAIN_CAULDRON_LEVEL_TIME);const third=read(open);
  qcStepRainCauldrons(QC_RAIN_CAULDRON_LEVEL_TIME);
  const saved=worldPayload().cauldrons.find(([k])=>k===idx(...open));
  return {clear,before,first,second,third,full:read(open),roof:read(roofed),lava:read(lava),glass:read(glassRoof),saved:saved?.[1]===3&&saved[2]===QC_WATER_FLASK};
 });
 assert.deepEqual(rain,{clear:0,before:0,first:1,second:2,third:3,full:3,roof:0,lava:1,glass:0,saved:true});
 await poll(()=>guest('qcCauldronState.get(idx(21,29,24))?.n===3&&qcCauldronState.get(idx(21,29,24))?.id===QC_WATER_FLASK'));
 console.log('PASS rain fills exposed cauldrons in three timed levels, ignores roofed and lava cauldrons, persists contents, and syncs over LAN');
 assert.deepEqual(log,[]);
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
