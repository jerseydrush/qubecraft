import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:true});
game.server.listen(0,'127.0.0.1');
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
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 });
 async function page(){
  const {browserContextId}=await cdp('Target.createBrowserContext');
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);
  const run=async expression=>{
   if(typeof expression==='function')expression='('+expression.toString()+')()';
   const m=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
   if(m.exceptionDetails)throw Error([m.exceptionDetails.exception?.description||m.exceptionDetails.text,...log].join("\n"));
   return m.result.value;
  };
  await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  return run;
 }
 const host=await page();
 const raw=await readFile(new URL('../examples/workshop.qcaddon',import.meta.url),'utf8');
 await host('window.exampleQCA='+JSON.stringify(raw));
 const test=await host(async()=>{
  if(typeof qcAddonInstall!=='function')throw Error('Addon runtime not loaded');
  const entry=qcAddonInstall(window.exampleQCA),addons=[{id:entry.id,version:entry.version,hash:entry.hash}];
  let bad=false;try{qcAddonInstall(JSON.stringify({id:'test:bad',apiVersion:1,version:'1.0.0',name:'Bad',permissions:['eval']}))}catch{bad=true}
  const loaded=await qcEnterWorld([true,null,31415,'creative',{type:'flat',addons},null],'overworld');
  const crate=qcAddonFindItem('qubecraft:workshop/crate'),hinge=qcAddonFindItem('qubecraft:workshop/hinge');
  const itemOk=validItem(hinge)&&!placeable(hinge),blockOk=validItem(crate)&&placeable(crate);
  const recipe=RECIPES.some(r=>r.out===crate&&r.req.some(([id,n])=>id===hinge&&n===1));
  const position=[Math.floor(P.x)+2,Math.floor(P.y)+3,Math.floor(P.z)+2];
  setBlock(...position,crate);P.inv[hinge]=3;
  const save=structuredClone(worldPayload());
  const reloaded=await qcEnterWorld([false,save], 'overworld');
  const persisted=get(...position)===crate&&P.inv[hinge]===3;
  const available=qcAddonInstalled.get(QCAddonSchema.key(entry));qcAddonInstalled.delete(QCAddonSchema.key(entry));
  let missing=false;try{validateWorld(save)}catch(e){missing=/Missing addon/.test(e.message)}
  qcAddonInstalled.set(QCAddonSchema.key(entry),available);
  const command=qcAddonCommand('/qubecraft:workshop/about');
  qcHeldModels.set(crate,qcMakeHeld(crate));
  qcHeldModels.set(hinge,qcMakeHeld(hinge));
  const vanilla=await qcEnterWorld([true,null,31416,'survival',{type:'flat',addons:[]},null],'overworld')&&!validItem(crate)&&!validItem(hinge)&&!qcHeldModels.has(crate)&&!qcHeldModels.has(hinge);
  return {loaded,reloaded,blockOk,itemOk,recipe,bad,persisted,missing,command,vanilla};
 });
 assert.deepEqual(test,{loaded:true,reloaded:true,blockOk:true,itemOk:true,recipe:true,bad:true,persisted:true,missing:true,command:true,vanilla:true});
 assert.deepEqual(log,[]);
 console.log('PASS addon block, item, recipe, world round-trip and invalid/missing addon isolation');
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
