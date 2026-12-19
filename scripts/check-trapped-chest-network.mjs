import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_TRAP_CHEST_NET_MODE||'lan';
const relay=process.env.QC_TRAP_CHEST_NET_RELAY||'';
const three=process.env.QC_TRAP_CHEST_NET_THREE_FILE?await readFile(process.env.QC_TRAP_CHEST_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-trap-chest-disk-')):null;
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-trap-chest-lan-'));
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
 await open(host,'Trap host',true);
 await poll(()=>host('worldLoaded && qc15Room?.ready'));
 await open(guest,'Trap guest',false,await host('qc15Room.code'));
 await poll(()=>guest('worldLoaded && qc15Room?.ready'));
 await poll(()=>host("qc15Room.accounts.size===1"));
 const fixture=await host(()=>{
  const x=66,y=32,z=71,p=[x,y,z],side=[x+1,y,z],ordinary=[x-1,y,z],nozzle=[x,y+1,z];
  for(let dx=-3;dx<=3;dx++)for(let dz=-1;dz<=4;dz++){
   setBlock(x+dx,y-1,z+dz,3);for(let dy=0;dy<4;dy++)setBlock(x+dx,y+dy,z+dz,0);
  }
  setBlock(...p,QC_TRAPPED_CHEST);setBlock(...ordinary,QC_CHEST);setBlock(...side,QC_RS_WIRE);
  const key=idx(...p);
  setBlock(...nozzle,QC_HOPPER);qcChestAt(idx(...nozzle))[0]=[31,2];
  for(let i=0;i<4;i++)qcTransportStep(.3);
  const hopper=qcChestAt(key)[0]?.[1]===2&&qcChestAt(idx(...ordinary)).every(r=>!r);
  setBlock(...nozzle,3);const lidBlocked=qcOpenChest(p)===true&&!qcChestOpen;setBlock(...nozzle,0);
  const a=[...qc15Room.accounts.values()][0],pitch=-Math.atan2(1.62-.55,2.3);
  a.p=[x+.5,y,z+2.8,0,pitch];qc15Send({type:'move',to:a.netId,data:a.p});
  Object.assign(P,{x:x+.5,y,z:z+2.8,yaw:0,pitch});
  const open=act(true)===true&&qcChestSlotRefs().length===27;
  const model=qcMakeHeld(QC_TRAPPED_CHEST);
  const art=model.userData.partCount===3&&qcMakeItemIcon(QC_TRAPPED_CHEST).toDataURL()!==qcMakeItemIcon(QC_CHEST).toDataURL();
  disposeMesh(model);
  const recipe=RECIPES.find(r=>r.out===QC_TRAPPED_CHEST)?.req.some(([id])=>id===QC_REDSTONE_DUST);
  return {p,side,hopper,lidBlocked,open,art,recipe};
 });
 const {p,side}=fixture,at=JSON.stringify(p),out=JSON.stringify(side);
 assert.deepEqual([fixture.hopper,fixture.lidBlocked,fixture.open,fixture.art,fixture.recipe],[true,true,true,true,true]);
 const power=level=>poll(()=>host('qcRSOutput('+at+','+out+')==='+level+'&&get(...'+out+')===QC_RS_WIRE+'+level),12000);
 await power(1);
 await poll(()=>guest('get(...'+at+')===QC_TRAPPED_CHEST'));
 const [x,y,z]=p;
 assert(await guest('Object.assign(P,{x:'+(x+.5)+',y:'+y+',z:'+(z+2.8)+',yaw:0,pitch:-Math.atan2(eyeOffset-.55,2.3)});ray()?.c.join(",")==='+JSON.stringify(p.join(','))));
 await guest("qc15Send({type:'pose',p:[P.x,P.y,P.z,P.yaw,P.pitch]},qc15Room);qc15GuardUse('trap-fixture')");
 await poll(()=>guest('qcChestOpen?.id===QC_TRAPPED_CHEST&&qcChestSlotRefs().length===27'));
 await power(2);
 await host('qcCloseChest()');
 await power(1);
 await guest('qcCloseChest()');
 await power(0);
 await guest("qc15GuardUse('trap-fixture')");
 await poll(()=>guest('qcChestOpen?.id===QC_TRAPPED_CHEST'));
 await power(1);
 await guest('qc15Room.ws.close(1000,"fixture disconnect")');
 await power(0);
 assert.deepEqual(log,[]);
 console.log('PASS trapped chest art, lid check, isolation and hopper input; real LAN viewers 1/2/1/0 and disconnect clears power');
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
