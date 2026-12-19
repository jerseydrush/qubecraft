import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_HOPPER_NET_MODE||'lan';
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-hopper-lan-'));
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
 await open(host,'Hopper host',true);
 await poll(()=>host('worldLoaded && qc15Room?.ready'));
 await open(guest,'Hopper guest',false,await host('qc15Room.code'));
 await poll(()=>guest('worldLoaded && qc15Room?.ready'));
 await poll(()=>host("qc15Room.accounts.size===1"));
 const fixture=await host(()=>{
  const x=65,y=32,z=72,h=[x,y,z],sink=[x+1,y,z],below=[x,y-1,z];
  for(let dx=-2;dx<=2;dx++)for(let dz=-1;dz<=4;dz++){
   setBlock(x+dx,y-1,z+dz,3);
   for(let dy=0;dy<3;dy++)setBlock(x+dx,y+dy,z+dz,0);
  }
  setBlock(...below,QC_CHEST);setBlock(...sink,3);setBlock(...h,QC_HOPPER+1);
  const key=idx(...h),slots=qcChestAt(key);slots[4]=[31,2];
  // Real local use aims at the outside rim with an empty hand.
  Object.assign(P,{x:x+.13,y,z:z+2.8,yaw:0,pitch:-Math.atan2(eyeOffset-.92,2.3)});
  const hit=ray(),rim=hit?.c.join(',')===h.join(',')&&act(true)===true&&qcChestSlotRefs().length===5;
  if(qcChestOpen)qcCloseChest();
  Object.assign(P,{x:x-1.75,y,z:z+3.5,yaw:0,pitch:0});
  const account=[...qc15Room.accounts.values()][0];
  account.p=[x+.5,y,z+2.8,0,-Math.atan2(1.62-.92,2.3)];account.inv={32:3};account.invWear={};
  account.invStacks=[[32,[3]]];account.hotbar[0]=32;account.activeSlot=0;
  account.hotStacks=[[32,0]];qc15SendInventory(account.netId,account);
  qc15Send({type:'move',to:account.netId,data:account.p});
  return {x,y,z,key,h,sink,below,rim};
 });
 assert.equal(fixture.rim,true,'local click on rim');
 const {h,key,sink,below,x,y,z}=fixture,coords=JSON.stringify(h);
 await poll(()=>guest('hotbar[0]===32&&get(...'+coords+')===QC_HOPPER+1&&Math.abs(P.x-'+(x+.5)+')<.2'));
 const aimed=await guest('('+((x,y,z,h)=>{
  Object.assign(P,{x:x+.5,y,z:z+2.8,yaw:0,pitch:-Math.atan2(eyeOffset-.92,2.3)});
  const hit=ray();return hit?.c.join(',')===h.join(',')&&qc15GuardUse("hopper-fixture");
 }).toString()+')('+[x,y,z,coords].join(',')+')');
 assert.equal(aimed,true,'guest use through opening');
 await poll(()=>guest('qcChestOpen?.id===QC_HOPPER+1&&qcChestSlotRefs().length===5&&qcChestAt('+key+')[4]?.[1]===2'),12000).catch(async err=>{
  const a=await host('({p:[...qc15Room.accounts.values()][0]?.p,chest:[...qc15Room.accounts.values()][0]?.chest,slots:qcChestAt('+key+')})');
  const b=await guest('({p:[P.x,P.y,P.z,P.yaw,P.pitch],hit:ray()?.c,open:qcChestOpen,slots:qcChestAt('+key+')})');
  throw Error(err.message+' '+JSON.stringify({host:a,guest:b,log}));
 });
 // Use the same shared UI handlers as clicking a chest slot and inventory stack.
 await guest('qcTakeChest(4,true)');
 await poll(()=>host('qcChestAt('+key+')[4]===null&&[...qc15Room.accounts.values()][0].inv[31]===2'));
 await poll(()=>guest('P.inv[31]===2&&qcChestAt('+key+')[4]===null'));
 await guest('qcDepositChest(32,true,0)');
 await poll(()=>host('qcChestAt('+key+')[0]?.[1]===3'));
 await poll(()=>guest('qcChestAt('+key+')[0]?.[1]===3'));
 assert.equal(await host('qcChestAt(idx(...'+JSON.stringify(below)+')).every(r=>!r)'),true,'chest below is not the nozzle');
 await host('setBlock(...'+JSON.stringify(sink)+',QC_CHEST)');
 await poll(()=>host('qcChestAt(idx(...'+JSON.stringify(sink)+'))[0]?.[1]===3&&qcChestAt('+key+').every(r=>!r)'));
 await poll(()=>guest('qcChestAt('+key+').every(r=>!r)'));
 assert.deepEqual(log,[]);
 console.log('PASS local rim use, LAN guest mouth/ray, five stable slots and transfers only through nozzle');
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
