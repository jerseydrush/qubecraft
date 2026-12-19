import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_DRIP_NET_MODE||'lan';
const spikeIds=[218,1593,219,1591],spikeDrops=[213,213,219,216];
const relay=process.env.QC_DRIP_RELAY||'';
const three=process.env.QC_DRIP_THREE_FILE?await readFile(process.env.QC_DRIP_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-drip-disk-')):null;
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-crystal-lan-'));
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
 if(mode!=='private')await host(async()=>await start(true,null,47402,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',structures:false}));
 await open(host,'Crystal host',true);
 const connected=async handle=>poll(()=>handle('worldLoaded && qc15Room?.ready'),90000).catch(async error=>{
  console.log(await handle('({status:qc15Status.textContent,loaded:worldLoaded,mode:qc15Mode,ready:qc15Room?.ready,socket:qc15Room?.ws?.readyState,url:qc15Room?.url})'));
  throw error;
 });
 await connected(host);
 const code=await host('qc15Room.code');
 await open(guest,'Crystal guest',false,code);
 await connected(guest);
 await poll(()=>host("qc15Room.accounts.size===1"));


 const g=await host(()=>{
  const account=[...qc15Room.accounts.values()][0],x=64,y=27,z=64;
  for(let xx=x-1;xx<=x+1;xx++)for(let zz=z-6;zz<=z+2;zz++)setBlock(xx,y-1,zz,3);
  const at=[x,y+1,z-5],stand=[x,y,z-5],stone=[x+1,y+1,z-5];
  setBlock(...stand,OBSIDIAN_ID);setBlock(...stone,3);qcMarker(at,true);
  account.p=[x+.5,y,z+.5,0,0];account.inv={92:1,93:2};account.invWear={};
  account.invStacks=[[92,[1]],[93,[2]]];account.hotbar[0]=92;account.activeSlot=0;
  account.hotStacks=[[92,0]];qc15SendInventory(account.netId,account);
  qc15Send({type:'move',to:account.netId,data:account.p});
  return {at,stand,stone,x,y,z};
 });
 const q=JSON.stringify(g),at=JSON.stringify(g.at),block='get(...'+JSON.stringify(g.stone)+')';
 await guest('cfg.captions=true');
 await host('cfg.captions=true');
 await poll(()=>guest('hotbar[0]===92&&!!qcCrystalAt('+at+')&&'+block+'===3&&Math.abs(P.x-'+(g.x+.5)+')<.2'));
 await guest('({set:('+((g)=>{
  P.x=g.x+.5;P.y=g.y;P.z=g.z+.5;P.yaw=P.pitch=0;return qc15GuardUse('crystal-fixture');
 }).toString()+')('+q+')})');
 await poll(()=>host("[...qc15Room.accounts.values()][0].draw?.id===92"));
 await pause(1030);await guest("qc15Action('release')");
 await poll(()=>host('!qcCrystalAt('+at+')&&'+block+'===0'));
 await poll(()=>guest('!qcCrystalAt('+at+')&&'+block+'===0'));
 assert.equal(await guest("qcCaptionQueue.has('crystal-blast')"),true);
 assert.equal(await host('get(...'+JSON.stringify(g.stand)+')===OBSIDIAN_ID&&!drops.some(d=>d.id===304)'),true);
 assert.deepEqual(log,[]);
 console.log('PASS LAN guest sees placed Crystal, hits it with real bow, both peers remove it and guest receives blast cue; no crystal item');
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
