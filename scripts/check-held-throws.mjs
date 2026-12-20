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

 const solo=await page();
 const exec=(target,fn,...args)=>target('('+fn.toString()+')('+args.map(JSON.stringify).join(',')+')');
 const openWorld=h=>h(async()=>{
  await qcEnterWorld([true,null,82912,'survival',{type:'flat',biome:'Plains',structures:false,allowCheats:true,difficulty:'peaceful'}],'overworld');
  cfg.captureMouse=false;show(true);P.pitch=1.12;
 });
 const items=await solo('[84,85,QC_TABLE_EGG,300]');
 const prepare=(h,item)=>exec(h,item=>{
  qcCancelHeldThrow();qcLocalThrowClock.other=-Infinity;qcLocalThrowClock.pearl=-Infinity;
  if(!P.inv[item])giveToHotbar(item,12);
  if(!qcSetHotStack(activeSlot,item,0))throw Error('item '+item);
  P.pitch=1.12;return P.inv[item];
 },item);
 const begin=(h,mobile)=>exec(h,mobile=>{
  if(mobile)$('place').dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',pointerId:17,bubbles:true,buttons:1}));
  else canvas.dispatchEvent(new MouseEvent('mousedown',{button:2,buttons:2,bubbles:true}));
 },mobile);
 const end=(h,mobile)=>exec(h,mobile=>{
  if(mobile)window.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',pointerId:17,bubbles:true}));
  else window.dispatchEvent(new MouseEvent('mouseup',{button:2,bubbles:true}));
 },mobile);
 const remaining=(h,id)=>exec(h,id=>P.inv[id]||0,id);
 const waitFor=async(h,id,n,scenario)=>{
  try{await poll(async()=>await remaining(h,id)<=n,8000);}
  catch(e){const debug=await h('({held:qcHeldThrow,using:qcHeldFood,dt:performance.now()-prevT,playing,visible:document.visibilityState,transport:qcTransportRiding,gameMode,err:jsErrors.slice(-2)})');throw Error(scenario+' '+id+' expected '+n+' left, got '+await remaining(h,id)+' '+JSON.stringify(debug),{cause:e});}
 };
 await openWorld(solo);
 for(const mobile of [false,true])for(const item of items.slice(0,3)){
  const n=await prepare(solo,item);await begin(solo,mobile);
  await waitFor(solo,item,n-3,mobile?'Touch Use':'RMB');
  await end(solo,mobile);
  const stopped=await remaining(solo,item);await pause(420);
  assert.equal(await remaining(solo,item),stopped,'release stops '+item);
 }
 {
  const pearl=items[3],n=await prepare(solo,pearl);await begin(solo,false);
  await waitFor(solo,pearl,n-1,'First pearl');await pause(500);
  assert.equal(await remaining(solo,pearl),n-1,'No second pearl within half a second');
  await waitFor(solo,pearl,n-2,'Repeated pearl');await end(solo,false);
 }
 await prepare(solo,92);await solo("if(!P.inv[93])giveToHotbar(93,8);qcSetHotStack(activeSlot,92,0)");
 await begin(solo,false);await pause(530);assert(await solo("!!qcBowDraw&&!qcHeldThrow"));
 await end(solo,false);assert(await solo("!qcBowDraw&&shots.some(q=>q.kind==='arrow')"));
 console.log('PASS desktop + mobile holds repeat snowballs, eggs and ice; release stops; pearl cooldown and bow release preserved');
 {
  await solo("worldConfig.allowCheats=true;runCmd('/tick freeze')");
  assert(await solo('qcTickFrozen'));
  const id=items[0],n=await prepare(solo,id);
  await begin(solo,false);await waitFor(solo,id,n-3,'RMB while frozen');await end(solo,false);
  const frame="shots.filter(q=>q.kind==='snowball').map(q=>[...q.m.position.toArray(),q.t])";
  const staticShots=await solo(frame);
  assert(staticShots.length>=3);
  await pause(430);assert.deepEqual(await solo(frame),staticShots);
  await solo("runCmd('/tick unfreeze')");
  await poll(async()=>JSON.stringify(await solo(frame))!==JSON.stringify(staticShots));
  console.log('PASS held throws queue while frozen and all queued snowballs start moving on unfreeze');
 }
 if(process.env.QC_THROW_NETWORK==='1'){
  const host=await page(),guest=await page();
  const open=(h,nick,host,code='')=>exec(h,(nick,host,code)=>{
   qc15ShowNet();qc15SetMode('private');qc15Nick.value=nick;qc15Code.value=code;
   qc15PrivateUrl.value=location.origin.replace('http','ws');void qc15ConnectUI(host);
  },nick,host,code);
  const ready=h=>poll(()=>h('worldLoaded&&qc15Room?.ready'),90000);
  await openWorld(host);
  await open(host,'ThrowHost',true);await ready(host);
  await open(guest,'ThrowGuest',false,await host('qc15Room.code'));await ready(guest);
  await poll(()=>host("qc15Roster.some(p=>p.nick==='ThrowGuest'&&p.ready)"));
  const member=await host("qc15Roster.find(p=>p.nick==='ThrowGuest').id");
  for(const [i,id] of items.slice(0,3).entries()){
   await exec(host,(member,id)=>{
    const a=qc15Room.accounts.get(member);
    qc15WithPlayer(a,()=>{if(!P.inv[id])giveToHotbar(id,12);qcSetHotStack(activeSlot,id,0);P.pitch=1.12;});
    if(a.throwClock)a.throwClock.other=-Infinity;
    qc15SendInventory(member,a);
   },member,id);
   await poll(()=>exec(guest,id=>qcHandItem(false)===id&&P.inv[id]>=3,id));
   await guest('cfg.captureMouse=false;P.pitch=1.12');
   const n=await remaining(guest,id);await begin(guest,!!(i%2));
   await waitFor(guest,id,n-3,'LAN');
   await end(guest,!!(i%2));await pause(200);
   const stopped=await remaining(guest,id);await pause(520);
   assert.equal(await remaining(guest,id),stopped,'LAN release stops '+id);
   assert.equal(await exec(host,(member,id)=>qc15Room.accounts.get(member).inv[id],member,id),stopped,'LAN authoritative count');
  }
  console.log('PASS real LAN repeats and stops snowballs, ice shards and eggs');
  const id=items[0];
  await exec(host,(member,id)=>{
   const a=qc15Room.accounts.get(member);
   qc15WithPlayer(a,()=>{giveToHotbar(id,6);qcSetHotStack(activeSlot,id,0);});
   qc15SendInventory(member,a);runCmd('/tick freeze');
  },member,id);
  await poll(()=>exec(guest,id=>qcTickFrozen&&qcHandItem(false)===id&&P.inv[id]>=3,id));
  const n=await remaining(guest,id);await begin(guest,true);await waitFor(guest,id,n-3,'LAN frozen queue');await end(guest,true);
  const positions="shots.filter(q=>q.kind==='snowball').map(q=>[...q.m.position.toArray(),q.t])";
  const parked=await host(positions);
  await pause(350);assert.deepEqual(await host(positions),parked);
  await host("runCmd('/tick unfreeze')");await poll(()=>guest('!qcTickFrozen'));
  await poll(async()=>JSON.stringify(await host(positions))!==JSON.stringify(parked));
  console.log('PASS LAN queued throws stay still while frozen and resume after host unfreezes');
 }
 assert.deepEqual(log,[]);
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
