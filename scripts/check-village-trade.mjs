import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:false}),page=await readFile(new URL('../index.html',import.meta.url),'utf8');
const fixture=page.replace(/<script src="https:\/\/telegram.org\/js\/telegram-web-app.js"><\/script>/,
 '<script>window.Telegram={WebApp:{initData:"fixture=1",platform:"android",safeAreaInset:{top:23,left:6,bottom:15,right:7},contentSafeAreaInset:{top:8,left:0,bottom:0,right:0},onEvent(){},ready(){},expand(){}}};</script>');
const request=game.server.listeners('request')[0];
game.server.removeListener('request',request);
game.server.on('request',(req,res)=>req.url==='/?village-trade-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?village-trade-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-village-trade-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Village trade fixture timed out: '+log.join('\n'));
}
try{
 const [port,path]=(await poll(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);await once(ws,'open');
 let i=0;const requests=new Map();
 function cdp(method,params={},sessionId){const id=++i;return new Promise((resolve,reject)=>{requests.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));})}
 ws.on('message',raw=>{
  const m=JSON.parse(raw),waiting=requests.get(m.id);
  if(waiting){requests.delete(m.id);if(m.error)waiting.reject(Error(m.error.message));else waiting.resolve(m.result)}
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 });
 const {targetInfos}=await cdp('Target.getTargets');
 const {sessionId}=await cdp('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true});
 await cdp('Runtime.enable',{},sessionId);
 async function run(expression){
  const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
  return result.result.value;
 }
 async function viewport(width,height){
  await cdp('Emulation.setDeviceMetricsOverride',{mobile:true,width,height,deviceScaleFactor:1.25,screenOrientation:{type:width>height?'landscapePrimary':'portraitPrimary',angle:width>height?90:0}},sessionId);
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:true},sessionId);
  await pause(220);
 }
 await viewport(390,820);
 await cdp('Page.navigate',{url},sessionId);
 await poll(()=>run('typeof qcOpenVillageTrade==="function" && typeof qcAddVillager==="function" && typeof qc15NetTick==="function" && !!document.getElementById("qc15-tab")'));
 assert(await run("QCVillageTrade.roles.every(role=>QCVillageTrade.offers(role).every(([input,,output])=>validItem(input)&&validItem(output)))"));
 assert(await run("qcEnterWorld([true,null,18631,'survival',{type:'flat',structures:false,biome:'Plains',difficulty:'peaceful',allowCheats:true}],'overworld').then(ok=>{if(ok)show(true);return ok;})"));
 assert(await run(`(()=>{
  const villager=qcAddVillager({qcVillageId:'trade-check',qcProfession:'farmer',p:[P.x+1,P.y,P.z],qcTradeStocks:[1,0,0,0]});
  if(!villager)return false;
  giveToHotbar(QC_WHEAT,16,undefined,false);
  if(!qcOpenVillageTrade(villager)||playing)return false;
  const pane=document.querySelector('.qc-village-pane').getBoundingClientRect();
  return qcInTelegram && pane.top>=31&&pane.bottom<=innerHeight-15&&pane.left>=6;
 })()`));
 const button=await run(`(()=>{
  const b=document.querySelector('[data-trade="0"]'),r=b.getBoundingClientRect();
  if(b.disabled)throw Error(b.textContent);
  return {x:r.x+r.width*.5,y:r.y+r.height*.5}
 })()`);
 await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[button]},sessionId);
 await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]},sessionId);
 await poll(()=>run(`!P.inv[QC_WHEAT]&&P.inv[QC_EMERALD]===1&&document.querySelector('[data-trade="0"]').disabled`));
 assert(await run(`document.querySelector('.qc-village-status').textContent.includes('completed')&&qcVillageTradeTarget('trade-check').qcTradeStocks.every(n=>n===0)`));
 assert.deepEqual(await run(`qcVillageTradeExecute(qcVillageTradeTarget('trade-check'),0)`),{ok:false,reason:'sold'});
 console.log('PASS Telegram-emulated touch, safe area, exact debit/credit and sold-out protection');
 await viewport(820,390);
 assert(await run(`(()=>{const r=document.querySelector('.qc-village-pane').getBoundingClientRect();return r.top>=31&&r.bottom<=innerHeight-15})()`));
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27},sessionId);
 await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27},sessionId);
 assert(await run(`!document.querySelector('#qc-village-trade')&&playing`));
 console.log('PASS landscape layout and Escape returns to gameplay');
 assert(await run(`(()=>{
  const cured=qcAddVillager({qcVillageId:'trade-cured',qcProfession:'farmer',p:[P.x+.8,P.y,P.z],qcTradeStocks:[1,0,0,0]});
  const nitwit=qcAddVillager({qcVillageId:'trade-nitwit',qcProfession:'nitwit',p:[P.x,P.y,P.z+1]});
  if(!cured||!nitwit)return false;
  cured.qcCured=true;giveToHotbar(QC_WHEAT,13,undefined,false);
  if(!qcOpenVillageTrade(cured)||!document.querySelector('[data-trade="0"]').textContent.includes('13 ×'))return false;
  if(!qcVillageTradeExecute(cured,0).ok||P.inv[QC_WHEAT]||P.inv[QC_EMERALD]!==2||cured.qcTradeStocks[0]!==0)return false;
  qcCloseVillageTrade();
  if(!qcOpenVillageTrade(nitwit)||document.querySelectorAll('[data-trade]').length!==0)return false;
  qcCloseVillageTrade();
  return true;
 })()`));
 console.log('PASS permanent cure discount, unchanged payout, and no offers for a nitwit');
 assert(await run(`(()=>{
  if(QC_BREW_RECIPES.get(158)?.join(',')!==[QC_WATER_FLASK,QC_WEAKNESS_POTION].join(','))return false;
  const splash=QC_SPLASH_BY_BASE.get(QC_WEAKNESS_POTION),m=qcVillageTradeTarget('trade-check');
  if(splash!==QC_WEAKNESS_SPLASH||qcPotionInfo(splash)?.key!=='weakness'||!m)return false;
  qcSplashImpact(new THREE.Vector3(m.x,m.y+.6,m.z),splash,m);
  if(qcEffectTime(m,'weakness')<=0||qcWeakAttack(8,m)!==4)return false;
  const saved=qcElixirState(m,QC_MOB_ELIXIRS),clone={};
  qcLoadElixirState(clone,saved,QC_MOB_ELIXIRS);
  if(qcEffectTime(clone,'weakness')<=0||qcEffectLevel(clone,'weakness')!==1)return false;
  qcStepMobElixirs(m,100);
  return qcEffectTime(m,'weakness')===0&&qcWeakAttack(8,m)===8;
 })()`));
 console.log('PASS survival weakness recipe, real splash impact, mitigation, effect expiry and save format');
 assert.deepEqual(log,[]);
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}