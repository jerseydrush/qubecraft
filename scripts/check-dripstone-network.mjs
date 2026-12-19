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
const root=await mkdtemp(join(tmpdir(),'qubecraft-15-'));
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
 await open(host,'Dripstone host',true);
 const connected=async handle=>poll(()=>handle('worldLoaded && qc15Room?.ready'),90000).catch(async error=>{
  console.log(await handle('({status:qc15Status.textContent,loaded:worldLoaded,mode:qc15Mode,ready:qc15Room?.ready,socket:qc15Room?.ws?.readyState,url:qc15Room?.url})'));
  throw error;
 });
 await connected(host);
 const code=await host('qc15Room.code');
 await open(guest,'Dripstone guest',false,code);
 await connected(guest);
 await poll(()=>host("qc15Room.accounts.size===1"));
 const origin=await guest('([P.x,P.y,P.z])');
 const frame=(value)=>JSON.stringify(value);
 const roomSetup=await host('('+((origin)=>{
  const [px,py,pz]=origin,x=Math.floor(px),y=Math.floor(py+1),z=Math.floor(pz)-5;
  const positions=Array.from({length:4},(_,i)=>[x+i*2,y,z]);
  const touched=[];
  // An isolated gallery above spawn. Its floor keeps both detached spikes visible before they shatter.
  const gallery=y+9;
  for(let xx=x-2;xx<=x+8;xx++)for(let zz=z-2;zz<=z+8;zz++){
   setBlock(xx,gallery-1,zz,3);
   for(let yy=gallery;yy<=gallery+10;yy++)if(get(xx,yy,zz))setBlock(xx,yy,zz,0);
  }
  for(const [i,[xx,,zz]] of positions.entries()){
   setBlock(xx,gallery+4,zz+4,3);
   setBlock(xx,gallery+7,zz,QC_DRIPSTONE_BLOCK);
   const id=[218,1593,219,1591][i];
   setBlock(xx,gallery+6,zz,id);setBlock(xx,gallery+5,zz,id);
   touched.push([xx,gallery+6,zz],[xx,gallery+5,zz]);
  }
  return {x,z,gallery,touched};
 }).toString()+')('+frame(origin)+')');
 const coords=roomSetup.touched;
 for(const [i,weapon] of [92,92,92,92].entries()){
  const pair=coords.slice(i*2,i*2+2),loot=spikeDrops[i];
  await poll(()=>guest(frame(pair)+'.every(c=>get(...c)==='+spikeIds[i]+')'));
  await host('('+((weapon,setup,i)=>{
   const account=[...qc15Room.accounts.values()][0], x=setup.x+.5+i*2,z=setup.z+4.5;
   account.p=[x,setup.gallery+5,z,0,0];account.inv={[weapon]:1,93:1};account.invStacks=[[weapon,[1]],[93,[1]]];account.hotbar[0]=weapon;
   account.hotStacks=[[weapon,0]];qc15SendInventory(account.netId,account);
   qc15Send({type:'move',to:account.netId,data:account.p});
  }).toString()+')('+[weapon,roomSetup,i].map(frame).join(',')+')');
  await poll(()=>guest('hotbar[0]==='+weapon+' && Math.abs(P.x-'+(roomSetup.x+.5+i*2)+')<.2')).catch(async e=>{console.log('Inventory/teleport setup',i,await guest('({p:[P.x,P.y,P.z],hotbar,activeSlot})'),await host('({a:[...qc15Room.accounts.values()].map(({p,hotbar,activeSlot})=>({p,hotbar,activeSlot}))})'));throw e});
  await host("P.x=4.5;P.z=4.5");
  // Hold ascent/fall physics stable and use the real room action sequence for bow/trident.
  await guest('('+((setup,i)=>{
   P.x=setup.x+.5+i*2;P.y=setup.gallery+5;P.z=setup.z+4.5;P.yaw=0;P.pitch=.025;
   qc15GuardUse('fixture');
  }).toString()+')('+frame(roomSetup)+','+i+')');
  await poll(()=>host("[...qc15Room.accounts.values()][0].draw?.id==="+weapon));
  await pause(980);
  await poll(()=>host("Math.abs([...qc15Room.accounts.values()][0].p[0]-"+(roomSetup.x+.5+i*2)+")<.2"));
  await guest("qc15Action('release')");
  const intact='const intact='+frame(pair)+'.map(c=>get(...c));';
  await poll(()=>host('(()=>{'+intact+'return intact.every(v=>!v)})()'),15000).catch(async e=>{console.log('Host shot data',await host('({p:[...qc15Room.accounts.values()][0].p,shot:shots.length,trident:qcTridentShots.length,stuck:qcStuckBolts.map(x=>x.cell),g:get(...'+frame(pair[0])+')})'),await guest('({p:[P.x,P.y,P.z],pitch:P.pitch,yaw:P.yaw,inv:P.inv})'));throw e});
  await poll(()=>guest('(()=>{'+intact+'return intact.every(v=>!v)})()'));
  const filtered='drops.filter(d=>d.id==='+loot+'&&Math.abs(d.x-'+(pair[0][0]+.5)+')<.8&&Math.abs(d.z-'+(pair[0][2]+.5)+')<.8).map(d=>[d.qc15NetId,d.id,d.count]).sort((a,b)=>a[0]-b[0])';
  const read=async evalPage=>evalPage(filtered);
  await poll(async()=>{const rows=await read(guest);return rows.length===2&&rows.every(r=>Number.isInteger(r[0])&&r[1]===loot&&r[2]===1)});
  assert.deepEqual(await read(guest),await read(host));
  console.log('PASS '+mode+' '+(weapon===92?'guest arrow':'guest trident')+' hit variant '+spikeIds[i]+' and removed both attached cells, host/guest agree on two exact authoritative drops');
 }
 await guest("qc15Room.ws.close(4012,'dripstone test reconnect')");
 await poll(()=>guest("qc15Room?.ready&&qc15Room?.attempt===0&&qc15Room?.ws?.readyState===1"),30000);
 await poll(()=>guest('drops.filter(d=>[213,216,219].includes(d.id)).length===8'));
 assert.deepEqual(await guest('drops.filter(d=>[213,216,219].includes(d.id)).map(d=>[d.qc15NetId,d.count]).sort((a,b)=>a[0]-b[0])'),await host('drops.filter(d=>[213,216,219].includes(d.id)).map(d=>[d.qc15NetId,d.count]).sort((a,b)=>a[0]-b[0])'));
 assert.deepEqual(log,[]);
 console.log('PASS '+mode+' reconnect preserved eight item identities, with no duplicates');
} finally {
 ws?.terminate();child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
