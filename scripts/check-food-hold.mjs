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
 const state=await solo(async()=>{
  const world=[true,null,82912,'survival',{type:'flat',biome:'Plains',structures:false,allowCheats:true}];
  if(!await qcEnterWorld(world,'overworld'))throw Error('Could not load food fixture');
  cfg.captureMouse=false;show(true);P.pitch=1.15;
  const mouseDown=()=>canvas.dispatchEvent(new MouseEvent('mousedown',{button:2,buttons:2,bubbles:true}));
  const mouseUp=()=>window.dispatchEvent(new MouseEvent('mouseup',{button:2,bubbles:true}));
  const mobile=()=> $('place').dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',pointerId:17,bubbles:true,buttons:1}));
  const mobileEnd=()=>window.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',pointerId:17,bubbles:true}));
  const equip=id=>{if(!P.inv[id])giveToHotbar(id,4);if(!qcSetHotStack(activeSlot,id,0))throw Error('No food slot: '+id)};
  const advance=t=>{if(!qcHeldFood?.hand)throw Error('Food hold did not start');qcFoodTick(qcHeldFood.start+t);};
  const apple=15,melon=QC_MELON_SLICE;
  P.hg=10;equip(apple);mouseDown();advance(1499);
  const untouched=P.inv[apple]===4&&P.hg===10&&qcHeldFood.bite>0;
  mouseUp();qcFoodTick(performance.now()+1900);
  const canceled=!qcHeldFood&&P.inv[apple]===4&&P.hg===10;
  mouseDown();advance(1500);mouseUp();
  const normal=P.inv[apple]===3&&P.hg>10&&!qcHeldFood;
  P.hg=10;equip(melon);mobile();advance(799);
  const fastWait=P.inv[melon]===4&&P.hg===10;
  advance(800);mobileEnd();const fast=P.inv[melon]===3&&P.hg>10&&!qcHeldFood;
  P.hg=10;equip(QC_DRIED_KELP);mobile();mobileEnd();qcFoodTick(performance.now()+1600);
  const touchCancel=P.inv[QC_DRIED_KELP]===4&&P.hg===10;
  equip(apple);mouseDown();toggleChat(true);qcFoodTick(performance.now()+1800);toggleChat(false,false);
  const menuCancel=P.inv[apple]===3&&P.hg===10&&!qcHeldFood;
  mouseDown();equip(melon);qcFoodTick(performance.now()+1800);mouseUp();
  const swapCancel=P.inv[apple]===3&&P.inv[melon]===3&&P.hg===10;
  P.hg=20;equip(apple);mouseDown();mouseUp();
  const survivalFull=!qcHeldFood&&P.inv[apple]===3;
  equip(QC_GOLD_APPLE);mouseDown();advance(1500);mouseUp();
  const special=P.inv[QC_GOLD_APPLE]===3&&P.qcAbsorb>=4&&P.qcGoldenTime>0;
  gameMode='creative';equip(apple);mouseDown();advance(1500);mouseUp();
  const creativeFull=P.hg===20&&P.inv[apple]===3&&!qcHeldFood;
  qcRemoveEffects(P);
  openInv(false,false);$('inv-search').value=tr().items[QC_ENCHANTED_APPLE];openInv(false);
  const catalogue=$('inv-grid').querySelector('button[data-qc-inv-item="'+QC_ENCHANTED_APPLE+'"]');
  const creativeAppleCatalogue=!!catalogue;
  catalogue?.click();qcCloseInventory(true);
  if(!P.inv[QC_ENCHANTED_APPLE])throw Error('Creative catalogue did not grant the enchanted apple');
  if(!qcSetHotStack(activeSlot,QC_ENCHANTED_APPLE,0))throw Error('No enchanted apple hotbar slot');
  const count=P.inv[QC_ENCHANTED_APPLE];
  mouseDown();advance(1499);
  const beforeBite=P.qcAbsorb===0&&qcEffectTime(P,'resistance')===0;
  advance(1500);mouseUp();
  const creativeAppleBuffs=beforeBite&&P.inv[QC_ENCHANTED_APPLE]===count&&P.qcAbsorb===16&&
   qcEffectLevel(P,'absorption')===4&&['absorption','regeneration','fire_resistance','resistance'].every(k=>qcEffectTime(P,k)>0);
  return {untouched,canceled,normal,fastWait,fast,touchCancel,menuCancel,swapCancel,survivalFull,special,creativeFull,creativeAppleCatalogue,creativeAppleBuffs};
 });
 for(const [k,v] of Object.entries(state))assert.equal(v,true,k);
 console.log('PASS desktop RMB, mobile Use, short release/menu/slot cancel, 1.5s meals and 0.8s melon, golden apple buffs, Creative full-hunger nonconsumption and enchanted apple catalogue/buffs');
 if(process.env.QC_FOOD_NETWORK==='1'){
  const host=await page(),guest=await page();
  const exec=(target,fn,...args)=>target('('+fn.toString()+')('+args.map(JSON.stringify).join(',')+')');
  const open=(handle,nick,host,code='')=>exec(handle,(nick,host,code)=>{
   qc15ShowNet();qc15SetMode('private');qc15Nick.value=nick;qc15Code.value=code;qc15PrivateUrl.value=location.origin.replace('http','ws');void qc15ConnectUI(host);
  },nick,host,code);
  const ready=h=>poll(()=>h('worldLoaded&&qc15Room?.ready'),90000);
  await host(async()=>await start(true,null,82912,'survival',{type:'flat',biome:'Plains',structures:false,allowCheats:true,difficulty:'peaceful'}));
  await open(host,'FoodHost',true);await ready(host);
  await open(guest,'FoodGuest',false,await host('qc15Room.code'));await ready(guest);
  await poll(()=>host("qc15Roster.some(p=>p.nick==='FoodGuest'&&p.ready)"));
  const id=await host("qc15Roster.find(p=>p.nick==='FoodGuest').id");
  await exec(host,id=>{
   const a=qc15Room.accounts.get(id);
   qc15WithPlayer(a,()=>{P.hg=10;giveToHotbar(QC_MELON_SLICE,4);qcSetHotStack(activeSlot,QC_MELON_SLICE,0);P.pitch=1.15;});
   qc15SendInventory(id,a);
  },id);
  await poll(()=>guest('P.inv[QC_MELON_SLICE]===4&&qcHandItem(false)===QC_MELON_SLICE'));
  await guest("P.pitch=1.15;qcUsePress('mouse');");
  await poll(()=>guest('!!qcHeldFood?.hand'));
  await guest("qc15Action('use',{foodFinish:qcHeldFood.token});qcCancelHeldFood('mouse')");
  await poll(()=>exec(host,id=>!qc15Room.accounts.get(id).qcEating,id));
  assert(await exec(host,id=>qc15Room.accounts.get(id).inv[QC_MELON_SLICE]===4,id));
  await guest("qcUsePress('mouse')");
  await poll(()=>guest('!!qcHeldFood?.hand'));
  await guest("qcCancelHeldFood('mouse')");
  await poll(()=>exec(host,id=>!qc15Room.accounts.get(id).qcEating,id));
  assert(await exec(host,id=>qc15Room.accounts.get(id).inv[QC_MELON_SLICE]===4,id));
  await guest("qcUsePress('mouse')");
  await poll(()=>guest('!!qcHeldFood?.hand'));
  await poll(()=>guest('P.inv[QC_MELON_SLICE]===3&&P.hg>10'));
  assert(await exec(host,id=>qc15Room.accounts.get(id).inv[QC_MELON_SLICE]===3,id));
  await guest("qcCancelHeldFood('mouse')");
  console.log('PASS LAN server authorizes only complete holds; early finish and release consume nothing; completion updates hunger and exactly one item');
 }
 assert.deepEqual(log,[]);
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
