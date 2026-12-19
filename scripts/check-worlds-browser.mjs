import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:false}),page=await readFile(new URL('../index.html',import.meta.url),'utf8');
const legacy={seed:573,generatorVersion:3,v:'1.3.3',mode:'survival',edits:{},worldConfig:{type:'flat',biome:'Plains',structures:false},compatibilitySentinel:{retained:true}};
const fixture=page.replace(/<script src="https:\/\/telegram.org\/js\/telegram-web-app.js"><\/script>/,
 '<script>window.Telegram={WebApp:{initData:"fixture=1",platform:"android",safeAreaInset:{top:23,left:6,bottom:15,right:7},contentSafeAreaInset:{top:8,left:0,bottom:0,right:0},onEvent(){},ready(){},expand(){}}};'+
 'if(!localStorage.getItem("worlds-test-initialized")){localStorage.setItem("qc_world",'+JSON.stringify(JSON.stringify(legacy))+');localStorage.setItem("worlds-test-initialized","1")}</script>');
const request=game.server.listeners('request')[0];
game.server.removeListener('request',request);
game.server.on('request',(req,res)=>req.url==='/?worlds-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?worlds-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-worlds-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Worlds fixture timed out: '+log.join('\n'));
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
 await poll(()=>run('typeof qcWorldMenuBind==="function" && typeof qc15NetTick==="function" && !!document.getElementById("qc15-tab")'));
 assert.equal(await run("qcInTelegram && document.querySelector('#worlds-btn').textContent"),'Worlds');
 assert(await run("document.querySelector('#play').classList.contains('hide')"));
 await run("document.querySelector('#worlds-btn').click()");
 assert.match(await run("document.querySelector('#qc15-world-list').textContent"),/96×48×96.+v1\.3\.3/);
 assert(await run("document.querySelector('#world-create').classList.contains('hide')"));
 assert(await run("(()=>{const r=$('worlds-create').getBoundingClientRect();return r.top>=31&&r.bottom<innerHeight&&r.left>=6})()"));
 console.log('PASS legacy card, separate screen and portrait safe area');
 await run("document.querySelector('.qc-world-card .main').click()");
 await poll(()=>run("playing && worldLoaded && seed===573 && generatorVersion===3"));
 assert(await run("qc15SlotRow().lastPlayed>0 && worldConfig.allowCheats===true"));
 await run("pause();document.querySelector('#to-main').click();document.querySelector('#worlds-btn').click()");
 await run("qcWorldCheckAction('rename',qc15SlotRow());$('world-action-name').value='Harbor';$('world-action-go').click()");
 assert.equal(await run("qc15SlotRow().name"),'Harbor');
 await run("qcWorldDuplicate(qc15SlotRow())");
 const duplicate=await run("qc15Slots.find(s=>s.name.includes('(copy)')).id");
 assert(await run("JSON.stringify(load(qc15SlotKey("+JSON.stringify(duplicate)+")))===JSON.stringify(load('qc_world'))"));
 await run("$('worlds-search').value='copy';$('worlds-search').dispatchEvent(new Event('input'));");
 assert.equal(await run("document.querySelectorAll('.qc-world-card').length"),1);
 await run("qcWorldCheckAction('delete',qc15Slots.find(s=>s.id==="+JSON.stringify(duplicate)+"));$('world-action-cancel').click()");
 assert(await run("!!load(qc15SlotKey("+JSON.stringify(duplicate)+"))"));
 await run("qcWorldCheckAction('delete',qc15Slots.find(s=>s.id==="+JSON.stringify(duplicate)+"));$('world-action-go').click()");
 assert(await run("!load(qc15SlotKey("+JSON.stringify(duplicate)+")) && !!load('qc_world')"));
 await run("$('worlds-search').value='';qc15WorldList();");
 console.log('PASS rename, raw duplication, search and confirmed (fixture-only) deletion');
 await run("(()=>{const oldUrl=URL.createObjectURL,oldAnchor=HTMLAnchorElement.prototype.click,oldShare=Object.getOwnPropertyDescriptor(navigator,'canShare');Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true});URL.createObjectURL=f=>{window.worldBackup=f;return oldUrl.call(URL,f)};HTMLAnchorElement.prototype.click=()=>{};return qcWorldExport(qc15SlotRow()).finally(()=>{URL.createObjectURL=oldUrl;HTMLAnchorElement.prototype.click=oldAnchor;if(oldShare)Object.defineProperty(navigator,'canShare',oldShare);else delete navigator.canShare})})()");
 const raw=await run("worldBackup.text()");
 assert.equal(JSON.parse(raw).qcMenuInfo.name,'Harbor');
 await run("qcWorldImport(worldBackup)");
 assert.equal(await run("qc15Slots.length"),2);
 assert(await run("qc15Slots.every(row=>row.name==='Harbor') && !playing && !$('worlds').classList.contains('hide')"));
 await run("qcWorldOpenForm(qc15SlotRow());$('world-cheats').checked=false;$('rule-tnt').checked=false;");
 assert(await run("$('world-generation').disabled && $('nw-title').textContent==='World settings'"));
 await run("qcWorldSubmitForm()");
 assert(await run("load('qc_world').worldConfig.allowCheats===false && load('qc_world').gamerules.tntGriefing===false && load('qc_world').generatorVersion===3"));
 console.log('PASS export/import without launching, and editing preserves old generation');
 await viewport(740,360);
 await run("$('worlds-create').click();");
 assert(await run("!$('world-create').classList.contains('hide') && $('worlds').classList.contains('hide')"));
 assert(await run("(()=>{const go=$('new-go').getBoundingClientRect(),form=$('world-create').querySelector('.qc-world-form');return go.bottom<=innerHeight-15&&form.scrollHeight>form.clientHeight&&form.clientHeight>50})()"));
 await run("$('new-cancel').click();$('worlds-create').click();$('world-title').value='Flat camp';$('world-type').value='flat';$('seed-in').value='555';$('new-go').click()");
 await poll(()=>run("playing && worldLoaded && seed===555 && qc15SlotRow().name==='Flat camp'"));
 assert(await run("qc15Slots.length===3 && generatorVersion===qcGeneratorForSave(null) && worldConfig.allowCheats===false"));
 assert(await run("(()=>{const before=worldTime;runCmd('/time set midnight');return worldTime===before})()"));
 console.log('PASS separate creation and scrollable landscape form with reachable CTA');
 assert.deepEqual(log,[]);
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:3,retryDelay:150}).catch(()=>{});
}
