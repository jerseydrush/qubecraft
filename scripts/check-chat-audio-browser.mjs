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
const root=await mkdtemp(join(tmpdir(),'qubecraft-chat-audio-test-'));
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
  run.sessionId=sessionId;return run;
 }







 const host=await page();
 await host(async()=>await start(true,null,59104,'survival',{type:'flat',biome:'Plains',difficulty:'normal',allowCheats:true,structures:false}));
 await host(()=>{
  if(!worldLoaded)throw Error('World did not start');
  show(true);cfg.captureMouse=false;
  for(const id of ['worlds','world-create','qc-profile-screen','qc-language-screen','qc15-network'])$(id)?.classList.add('hide');
  const original=renderer.render.bind(renderer);
  window.qcHandDraws=0;renderer.render=(scene,camera)=>{if(scene===handScene)qcHandDraws++;return original(scene,camera)};
 });
 const key=async (run,code,key,vk)=>{
  for(const type of ['keyDown','keyUp'])await cdp('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:vk},run.sessionId);
 };
 await key(host,'KeyT','t',84);
 assert(await host('qcChatOpen()&&playing'));
 const old=await host('qcHandDraws');
 await poll(()=>host('qcChatOpen()&&qcHandDraws>'+old));
 await key(host,'Escape','Escape',27);
 console.log('PASS first-person hand scene continues drawing while chat is open');
 const guest=await page();
 const evalWith=(handle,fn,...args)=>handle('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
 const open=(handle,nick,create,code='')=>evalWith(handle,(nick,create,code)=>{
  qc15ShowNet();qc15SetMode('private');qc15Nick.value=nick;qc15Code.value=code;
  qc15PrivateUrl.value=location.origin.replace('http','ws');void qc15ConnectUI(create);
 },nick,create,code);
 await open(host,'AudioHost',true);await poll(()=>host('worldLoaded&&qc15Room?.ready'),90000);
 await open(guest,'AudioGuest',false,await host('qc15Room.code'));await poll(()=>guest('worldLoaded&&qc15Room?.ready'),90000);
 await poll(()=>host("qc15Roster.some(p=>p.nick==='AudioGuest'&&p.ready)"));
 const readyAudio=handle=>handle("cfg.captureMouse=false;cfg.snd=true;cfg.amb=.7;qcAudioGesture=true;qcStartSound();audio.resume().then(()=>Boolean(audio))");
 await readyAudio(host);await readyAudio(guest);
 const horseSounds=await host(()=>{
  const horse=qcAddMob('horse',[15.5,28,15.5],{hp:20,egg:QC_HORSE_EGG,coat:2});
  if(!horse)throw Error('horse fixture failed');
  for(let x=14;x<=20;x++){setBlock(x,27,15,3,true);setBlock(x,28,15,0,true);}
  const oldPack=qcPackFx,oldOscillator=audio.createOscillator,oldPosition=[P.x,P.y,P.z];
  const shadow=Object.getOwnPropertyDescriptor(performance,'now'),events=[];
  let time=performance.now()+80000,nodes=0;
  Object.defineProperty(performance,'now',{value:()=>time,configurable:true});
  qcPackFx=(ids,...args)=>{if(Array.isArray(ids)&&ids[0]?.startsWith('mob-horse'))events.push(ids.at(-1));return false};
  audio.createOscillator=function(...args){nodes++;return oldOscillator.apply(this,args)};
  try{
   Object.assign(P,{x:horse.x,y:horse.y,z:horse.z});
   qcMobVoice(horse);qcMobHurtSound(horse);
   for(let i=0;i<11;i++){time+=100;if(i)horse.x+=.23;qcHorseHooves(.10);}
   const first=events.slice(),made=nodes;
   // A stationary or airborne horse should not create another hoof beat.
   for(let i=0;i<9;i++){time+=100;qcHorseHooves(.10);}
   horse.y=33;
   for(let i=0;i<9;i++){time+=100;horse.x+=.12;qcHorseHooves(.10);}
   const quiet=events.length===first.length;
   qcMobFoley(.10,true);
   return {ambient:first.includes('mob'),hurt:first.includes('mob-hurt'),hoof:first.filter(x=>x==='mob-horse-hoof').length,nodes:made,quiet};
  }finally{
   if(shadow)Object.defineProperty(performance,'now',shadow);else delete performance.now;
   qcPackFx=oldPack;audio.createOscillator=oldOscillator;
   [P.x,P.y,P.z]=oldPosition;
   horse.dead=true;
   const i=mobs.indexOf(horse);if(i>=0)mobs.splice(i,1);disposeMesh(horse.mesh);
  }
 });
 assert(horseSounds.ambient&&horseSounds.hurt&&horseSounds.hoof===2&&horseSounds.nodes>=8&&horseSounds.quiet,JSON.stringify(horseSounds));
 console.log('PASS original horse whinny, hurt cry, and ground-only hoofbeat cadence schedule real WebAudio nodes');
 await host(`cfg.music=.7;P.y=40;isRaining=true;isThunder=true;weatherTimer=120;wetView=1;gamerules.doWeatherCycle=false;
   const renderBeforeTitle=renderer.render.bind(renderer);
   window.qcTitleFrames=[];renderer.render=(scene,camera)=>{
    if(qcTitleWasVisible){qcTitleFrames.push({preview:scene===preview,worldWeather:weather.visible,filtered:!!renderer.domElement.style.filter})}
    return renderBeforeTitle(scene,camera);
   };
 `);
 await poll(()=>host('weather.visible&&qcWeatherAudio?.master.gain.value>.01'));
 await poll(()=>host('qcWorldAudioLive()&&qcAudio.worldOutput.gain.value>.5&&ambGain.gain.value>.05'));
 await poll(()=>guest('qcWorldAudioLive()&&qcAudio.worldOutput.gain.value>.5&&ambGain.gain.value>.05'));
 await key(guest,'KeyT','t',84);
 assert(await guest('qcChatOpen()&&qcWorldAudioLive()'));
 await key(guest,'Escape','Escape',27);
 await key(guest,'KeyE','e',69);
 await poll(()=>guest('qcInventoryOpen()&&!playing&&qcWorldAudioLive()&&qcAudio.worldOutput.gain.value>.5&&ambGain.gain.value>.05'));
 await host('pause()');
 await poll(()=>host("!playing&&!$ ('menu').classList.contains('hide')&&qcWorldAudioLive()&&qcAudio.worldOutput.gain.value>.5&&ambGain.gain.value>.05"));
 console.log('PASS sound buses stay live under guest chat/inventory and host pause menu');
 await host(`renderer.domElement.style.filter='brightness(1.55)';$('hurt-overlay').style.background='red';window.qcTitleFrames=[];$('to-main').click()`);
 await poll(()=>host('panoramaMenu&&!qc15Room&&qcAudioExited&&!qcWorldAudioLive()&&qcAudio.worldOutput.gain.value===0&&qcAudio.worldFxGain.gain.value===0&&wMat.opacity===0&&qcTitleFrames.length>=3'));
 assert(await host("qcTitleFrames.every(f=>f.preview&&!f.worldWeather&&!f.filtered)&&!$('hurt-overlay').style.background&&isRaining"));
 await poll(()=>host("qcWeatherAudio.master.gain.value===0&&qcAudio.worldMusicGain.gain.value===0&&qcBackdrop.mode==='menu'&&qcAudio.menuGain.gain.value>.03"));
 console.log('PASS rainy world exits to dry panorama: no rain visuals, lingering filters, or world audio; title music remains');
 assert.deepEqual(log,[]);

} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
