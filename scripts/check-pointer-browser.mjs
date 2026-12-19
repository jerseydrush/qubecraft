import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode='local';
const relay=process.env.QC_BED_NET_RELAY||'';
const three=process.env.QC_POINTER_TEST_THREE_FILE?await readFile(process.env.QC_POINTER_TEST_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-bed-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_BED_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-pointer-test-'));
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
   const m=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:false},sessionId);
   if(m.exceptionDetails)throw Error([m.exceptionDetails.exception?.description||m.exceptionDetails.text,...log].join("\n"));
   return m.result.value;
  };
  await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof THREE==="object" && !!P && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  run.sessionId=sessionId;return run;
 }






 const run=await page();
 await run(async()=>await start(true,null,59104,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}));
 const point=await run(()=>{
  cfg.captureMouse=true;show(true);qc14ReleaseMouse();
  for(const id of ['worlds','world-create','qc-profile-screen','qc-language-screen','qc15-network'])$(id)?.classList.add('hide');
  let clicks=0;const original=act;act=(...args)=>{clicks++;return original(...args)};
  window.qcPointerTest=()=>clicks;
  const {left,top,width,height}=canvas.getBoundingClientRect();
  return {x:Math.round(left+width*.43),y:Math.round(top+height*.45)};
 });
 const key=async (code,key,vk)=>{
  for(const type of ['keyDown','keyUp'])await cdp('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:vk},run.sessionId);
 };
 const click=async()=>{
  for(const type of ['mousePressed','mouseReleased'])await cdp('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,...point},run.sessionId);
 };
 const native=()=>poll(()=>run('qc14NativeMouseActive()'),6000);
 const clear=()=>poll(()=>run('!locked()&&!qc14ExitPending'),5000);
 await click();await native();assert.equal(await run('qcPointerTest()'),0);
 await key('KeyT','t',84);await clear();
 assert(await run("qcChatOpen()&&playing&&document.activeElement===$('chat-in')"));
 await run("$('chat-in').value='mouse capture test'");
 await key('Enter','Enter',13);
 await native();assert(await run('!qcChatOpen()&&playing'));
 console.log('PASS chat temporarily unlocks and Enter restores native capture');
 // A single keyboard gesture closes a UI before the async browser exit is acknowledged.
 // Simulate that ordering on a trusted key event, not by faking Pointer Lock.
 await run(() => addEventListener('keydown', e => {
  if(e.code!=='KeyV')return;
  toggleChat(true);toggleChat(false);
 }, {once:true}));
 await key('KeyV','v',86);
 await native();assert(await run('!qcChatOpen()&&playing'));
 console.log('PASS fast open/close preserves the returning keyboard gesture');
 await key('KeyE','e',69);await clear();
 assert(await run('qcInventoryOpen()&&!qc14NativeMouseActive()'));
 await key('KeyE','e',69);await native();assert(await run('!qcInventoryOpen()&&playing'));
 await key('KeyE','e',69);await clear();
 await key('Escape','Escape',27);
 assert(await run("!qcInventoryOpen()&&!playing&&!$('menu').classList.contains('hide')"));
 console.log('PASS E restores capture from inventory; Esc opens pause intentionally');
 await run('show(true);window.qcPointerProbe=0');
 await click();await native();
 await run('document.exitPointerLock()');await clear();
 assert(await run("playing&&$('menu').classList.contains('hide')&&qc14MouseState==='idle'"));
 const before=await run('qcPointerTest()');
 await click();await native();
 assert.equal(await run('qcPointerTest()'),before);
 console.log('PASS browser revocation does not open pause; one trusted canvas click only reacquires capture');

 const move=async (x,y)=>cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,buttons:0},run.sessionId);
 const pose=()=>run(()=>({yaw:P.yaw,pitch:P.pitch,roll:camera.rotation.z}));
 const moved=(a,b)=>Math.abs(a.yaw-b.yaw)>.001||Math.abs(a.pitch-b.pitch)>.001;
 const readyDrop=()=>run(()=>{giveToHotbar(31,5);qcSetHotStack(0,31,0);activeSlot=0;return {drops:drops.length,n:P.inv[31]};});
 const measureDrop=async()=>{
  const before=await readyDrop(),view=await pose();
  await key('KeyQ','q',81);await pause(280);
  assert.deepEqual(await pose(),view,'stationary camera did not rotate when Q threw an item');
  const after=await run(()=>({drops:drops.length,n:P.inv[31]}));assert.equal(after.drops,before.drops+1);assert.equal(after.n,before.n-1);
 };
 let view=await pose();
 await move(point.x+14,point.y+7);
 assert(moved(view,await pose()),'native trusted mouse movement still turns the camera');
 await measureDrop();
 await run('qc14ReleaseMouse()');await clear();
 assert(await run("qc14MouseFallback(qc14MouseRequest);qc14MouseState==='fallback'"));
 const edge=await run(()=>{const r=canvas.getBoundingClientRect();return {x:Math.round(r.left+3),y:Math.round(r.top+r.height*.51)}});
 await move(edge.x+65,edge.y+12);
 view=await pose();await move(edge.x,edge.y);
 assert(moved(view,await pose()),'trusted fallback movement turns in intended direction');
 await pause(220);view=await pose();await pause(330);
 assert.deepEqual(await pose(),view,'parked cursor near edge did not steer');
 await measureDrop();
 await move(edge.x+45,edge.y);view=await pose();await move(edge.x+65,edge.y+5);
 assert(moved(view,await pose()),'moving away and back still steers after idle');
 console.log('PASS trusted native and fallback look, no idle edge drift, Q drops with unchanged view');

 assert.deepEqual(log,[]);

} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
