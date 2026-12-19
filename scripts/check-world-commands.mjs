import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:false});await game.ready;
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const root=await mkdtemp(join(tmpdir(),'qubecraft-commands-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const proc=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,
 '--disable-background-timer-throttling','--disable-renderer-backgrounding','--no-first-run','--no-default-browser-check',
 '--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox','about:blank'],{windowsHide:true,stdio:'ignore'});
const errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=45000){
 let last;const deadline=Date.now()+ms;
 do{try{const v=await fn();if(v)return v}catch(e){last=e}await sleep(100)}while(Date.now()<deadline);
 throw last||new Error('Timed out '+errors.join('\n'));
}
let ws;
try{
 const [port,path]=(await until(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);await once(ws,'open');
 let id=0;const pending=new Map();
 const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const key=++id;pending.set(key,{resolve,reject});ws.send(JSON.stringify({id:key,method,params,sessionId}));
 });
 ws.on('message',raw=>{
  const m=JSON.parse(raw);if(m.id){const request=pending.get(m.id);if(request){pending.delete(m.id);if(m.error)request.reject(Error(m.error.message));else request.resolve(m.result)}}
  else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.description||a.value).join(' '));
 });
 async function createPage(mobile=false){
 const {browserContextId}=await call('Target.createBrowserContext');
 const {targetId}=await call('Target.createTarget',{url:'about:blank',browserContextId});
 const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
 await call('Runtime.enable',{},sessionId);
 if(mobile){
  await call('Emulation.setDeviceMetricsOverride',{width:760,height:420,deviceScaleFactor:2,mobile:true},sessionId);
  await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5},sessionId);
 }
 await call('Page.navigate',{url:base},sessionId);
 const run=async expression=>{
  const answer=await call('Runtime.evaluate',{expression:typeof expression==='function'?'('+expression.toString()+')()':expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
  if(answer.exceptionDetails)throw Error(answer.exceptionDetails.exception?.description||answer.exceptionDetails.text);
  return answer.result.value;
 };
 await until(()=>run('typeof qc15NetTick==="function" && !!document.getElementById("qc-language-screen")'));
 return {run,sessionId};
 }
 const {run,sessionId}=await createPage();
 const point=await run(()=>{const r=document.getElementById('worlds-btn').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});
 await call('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1},sessionId);
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1},sessionId);
 await until(()=>run("!document.querySelector('#qc-profile-screen').classList.contains('hide')"));
 assert(await run(()=>{qcProfileField.value='Jersey_Test';qcProfileClose(true);return qcProfileName()==='Jersey_Test'&&!document.querySelector('#worlds').classList.contains('hide')}));
 assert(await run(()=>{document.querySelector('#worlds').classList.add('hide');document.querySelector('#menu').classList.remove('hide');qcLanguageMenuButton.click();const choice=document.querySelector('#qc-language-screen select');choice.value='ru';choice.dispatchEvent(new Event('change'));const set=cfg.lang==='ru';choice.value='en';choice.dispatchEvent(new Event('change'));document.querySelector('#qc-language-screen button').click();return set&&cfg.lang==='en'}));
 console.log('PASS first-use nickname, profile persistence and standalone language menu');
 assert(await run("qcEnterWorld([true,null,4861,'creative',{type:'flat',structures:false,biome:'Plains',difficulty:'normal',allowCheats:true}],'overworld').then(ok=>{if(ok){show(true);hasStarted=true;save()}return ok;})"));
 assert(await run(()=>{qcProfileSave('Jersey_Test');runCmd('hello');return qcChatLog.some(x=>x==='<Jersey_Test> hello')}));
 assert.equal(await run("runCmd('/give @s dirt 6');P.inv[2]"),6);
 assert.deepEqual(await run("runCmd('/time set noon');runCmd('/time add 100');runCmd('/time query daytime');[qcWorldTick(),qcChatLog.at(-1)]"),[6100,'daytime = 6100']);
 assert(await run(()=>{const p=findDrySpawn();const x=Math.floor(p[0])+2,y=p[1],z=Math.floor(p[2]);runCmd('/teleport '+(x+.5)+' '+y+' '+(z+.5));return Math.abs(P.x-x-.5)<.05}));
 assert(await run(()=>{const x=Math.floor(P.x)+2,y=Math.floor(P.y),z=Math.floor(P.z);runCmd('/setblock '+x+' '+y+' '+z+' stone');if(get(x,y,z)!==3)return false;runCmd('/fill '+x+' '+y+' '+z+' '+(x+2)+' '+y+' '+z+' dirt');return qcCommandJobs.length===1}));
 await until(()=>run('qcCommandJobs.length===0'));
 assert.equal(await run(()=>{const x=Math.floor(P.x)+2,y=Math.floor(P.y),z=Math.floor(P.z);return [0,1,2].filter(d=>get(x+d,y,z)===2).length}),3);
 assert(await run("runCmd('/gamemode adventure');qcCurrentMode()==='adventure' && gameMode==='survival' && worldPayload().mode==='adventure'"));
 assert(await run("worldConfig.allowCheats=false;runCmd('/gamemode creative');qcCurrentMode()==='adventure'"));
 assert(await run("worldConfig.allowCheats=true;runCmd('/gamemode creative');qcCurrentMode()==='creative'"));
 assert(await run("runCmd('/gamerule pvp true');gamerules.pvp===true"));
 assert(await run("qcExtraCommandChoices('/fill ~ ~ ~ ~ ~ ~ di').includes('/fill ~ ~ ~ ~ ~ ~ dirt') && qcExtraCommandChoices('/gamemode ad')[0]==='/gamemode adventure'"));
 console.log('PASS /teleport, /give, /time, /gamemode, /setblock, /fill, cheats and autocomplete');
 const previous=await run("qc15MeshStats.interactiveCommits");
 assert(await run(()=>{
  const x=Math.floor(P.x),z=Math.floor(P.z),y=Math.floor(P.y);
  P.x=x+.5;P.y=y+2.4;P.z=z+.5;P.yaw=0;P.pitch=-1.55;hotbar[activeSlot]=0;
  setBlock(x,y,z,4);if(get(x,y,z)!==4)return false;
  act(false,true);
  return get(x,y,z)===0&&qc15InteractiveKeys.size>0;
 }));
 await until(()=>run('qc15MeshStats.interactiveCommits>'+previous));
 console.log('PASS immediate solo mutation and interactive priority mesh commit');
 assert(await run(()=>{
  runCmd('/clear dirt 2');
  if(P.inv[2]!==4)return false;
  runCmd('/weather thunder 10000');
  if(!isRaining||!isThunder||weatherTimer!==10000/QC_WEATHER_TICKS_PER_SECOND)return false;
  runCmd('/difficulty hard');
  if(qc15DifficultyKey(worldConfig.difficulty)!=='hard')return false;
  const pos=findDrySpawn(), prior=mobs.length;
  runCmd('/summon cow '+(pos[0]+1)+' '+pos[1]+' '+pos[2]+' variant=adult');
  if(mobs.length!==prior+1||mobs.at(-1).kind!=='cow')return false;
  const cow=mobs.at(-1);
  runCmd('/kill '+qcIdForMob(cow));
  if(cow.hp>0||!cow.dead)return false;
  runCmd('/effect give @s speed 1 20');
  if(!qcChatLog.at(-1).includes('20 s'))return false;
  runCmd('/effect clear @s speed');
  if(!qcChatLog.at(-1).includes('Effects cleared'))return false;
  runCmd('/seed');
  if(qcChatLog.at(-1)!=='Seed: '+seed)return false;
  runCmd('/help');
  return ['tp','gamerule','weather','give','clear','summon','kill','effect','gamemode','difficulty','seed'].every(name=>qcChatLog.at(-1).includes('/'+name));
 }));
 console.log('PASS /clear, /weather durations, /difficulty, /summon and /kill, /effect give and clear, /seed and /help');
 assert(await run(()=>{
  if(!playing)show(true);toggleChat(true);
  const input=document.querySelector('#chat-in');input.value='/weather th';input.dispatchEvent(new Event('input'));input.focus();
  return !document.querySelector('#qc-command-suggestions').hidden;
 }));
 await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9},sessionId);
 await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9},sessionId);
 assert.equal(await run("document.querySelector('#chat-in').value"),'/weather thunder');
 assert(await run(()=>{
  runCmd('/say do-not-copy-this');
  worldConfig.allowCheats=false;runCmd('/give dirt 2');runCmd('/seed');
  const input=$('chat-in');input.value='/gi';
  if(qcChatChoices().some(value=>value.startsWith('/give'))||P.inv[2]!==4)return false;
  $('qc-chat-audit').click();
  const text=$('qc-chat-history').textContent;
  return /\/give.*Blocked: cheats disabled/.test(text)&&/\/seed.*Submitted/.test(text)&&!/do-not-copy-this/.test(text)&&!$('qc-chat-copy').disabled;
 }));
 console.log('PASS trusted desktop Tab, command journal and no-cheats journal reason; chat arguments redacted');
 await run("toggleChat(false,false);worldConfig.allowCheats=true;save();qc15ShowNet();qc15SetMode('private');qc15PrivateUrl.value=location.origin.replace('http','ws');void qc15ConnectUI(true)");
 const code=await until(()=>run("qc15Room?.ready && qc15Room.code"));
 const guest=await createPage(true);
 await guest.run("qcProfileSave('Guest_Commands');qc15ShowNet();qc15SetMode('private');qc15PrivateUrl.value=location.origin.replace('http','ws');qc15Code.value="+JSON.stringify(code)+";void qc15ConnectUI(false)");
 await until(()=>guest.run("qc15Room?.ready && worldLoaded && playing"));
 async function quickMode(target){
  for(const [type,key,keycode] of [['keyDown','F3',114],['keyDown','F4',115],['keyUp','F4',115],['keyUp','F3',114]])
   await call('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:keycode},target);
 }
 await run("window.qcModeBefore=qcCurrentMode();worldConfig.allowCheats=false");
 await quickMode(sessionId);
 assert(await run("qcCurrentMode()===window.qcModeBefore && qcSwitcher.classList.contains('hide') && qcChatLog.at(-1).includes('cheats are disabled')"));
 await run("worldConfig.allowCheats=true");
 await guest.run("window.qcModeBefore=qcCurrentMode()");
 await quickMode(guest.sessionId);
 assert(await guest.run("qcCurrentMode()===window.qcModeBefore && qcSwitcher.classList.contains('hide') && qcChatLog.at(-1).includes('only the host')"));
 console.log('PASS F3+F4 explains disabled cheats to host and host-only permissions to guest');

 assert(await guest.run(()=>{
  const before=P.inv[2];runCmd('/give dirt 2');runCmd('/say denied-body');
  const [give,say]=qcCommandAudit.slice(-2);
  return before===P.inv[2]&&give.status==='host'&&say.status==='host';
 }));
 const tap=await guest.run(()=>{
  toggleChat(true);
  const input=$('chat-in');input.value='/se';input.dispatchEvent(new Event('input'));
  const b=$('qc-command-suggestions').querySelector('[data-command="/seed"]'),r=b.getBoundingClientRect();
  return {x:r.left+r.width/2,y:r.top+r.height/2};
 });
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[tap]},guest.sessionId);
 await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]},guest.sessionId);
 await until(()=>guest.run("document.querySelector('#chat-in').value==='/seed'"));
 assert(await guest.run("runCmd('/seed');qcCommandAudit.at(-1).status==='submitted' && qcChatLog.at(-1).startsWith('Seed: ')"));
 console.log('PASS joined mobile-emulated guest, pressed completion, allowed /seed and rejected host-only commands');
 assert.equal(await run("qcProfileName()"),'Jersey_Test');
 assert.deepEqual(errors,[]);
}finally{
 ws?.close();proc.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
