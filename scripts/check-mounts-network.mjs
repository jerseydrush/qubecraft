import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_BOAT_NET_MODE||'lan';
const relay=process.env.QC_BOAT_NET_RELAY||'';
const three=process.env.QC_BOAT_NET_THREE_FILE?await readFile(process.env.QC_DRIP_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-boat-disk-')):null;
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-mount-lan-'));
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
  run.sessionId=sessionId;return run;
 }


 const host=await page(),guest=await page();
 const open=(handle,nick,hosting,code='')=>handle("qc15ShowNet();qc15SetMode("+JSON.stringify(mode)+");qc15Nick.value="+JSON.stringify(nick)+";qc15Code.value="+JSON.stringify(code)+";qc15Direct.value=location.host;qc15PrivateUrl.value=location.origin.replace('http','ws');qc15RelayUrl.value="+JSON.stringify(relay)+"||location.origin.replace('http','ws');void qc15ConnectUI("+hosting+")");
 await host(async()=>await start(true,null,47402,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',structures:false}));
 await open(host,'Stable host',true);
 await poll(()=>host('worldLoaded && qc15Room?.ready'));
 await open(guest,'Stable guest',false,await host('qc15Room.code'));
 await poll(()=>guest('worldLoaded && qc15Room?.ready'));
 await poll(()=>host('qc15Room.accounts.size===1'));
 await host(()=>{
  const y=31,x=61,z=66;
  for(let a=x-5;a<x+6;a++)for(let b=z-8;b<z+7;b++){
   setBlock(a,y-1,b,3);
   for(let j=0;j<4;j++)setBlock(a,y+j,b,0);
  }
  const m=qcAddMob('horse',[x+.5,y,z+.5],{tame:true,qcSaddle:true,qcHorseArmor:13444,egg:QC_HORSE_EGG,hp:22});
  if(!m)throw Error('No host horse');
  m.wander=60;m.target=null; // Hold still while the test client lines up the initial interaction.
  const a=[...qc15Room.accounts.values()][0];
  a.p=[x+.5,y,z+2.6,0,0];
  qc15Send({type:'move',to:a.netId,data:a.p});
 });
 await poll(()=>guest("mobs.some(m=>m.kind==='horse'&&m.qcSaddle&&m.qcHorseArmor===13444&&m.tame)&&Math.abs(P.x-61.5)<.15&&Math.abs(P.z-68.6)<.22"));
 await poll(async()=>{
  if(await host("qcMountForPlayer([...qc15Room.accounts.values()][0])?.kind==='horse'"))return true;
  await guest("P.yaw=0;P.pitch=-.21;if(qcMountable(aimMob(3.5)))qc15GuardUse('horse')");
 },9000).catch(async error=>{
  console.error('guest:',await guest("[P.x,P.y,P.z,P.yaw,P.pitch,aimMob(3.5)?.kind,ray()?.dist,playing,qc15Room.ready]"));
  console.error('host:',await host("(()=>{const a=[...qc15Room.accounts.values()][0];return [a.p,a.hp,a.lastAction,...mobs.filter(m=>m.kind==='horse').map(m=>[m.x,m.y,m.z,m.qcMountRider,m.qcSaddle])]})()"));
  throw error;
 });
 await poll(()=>guest("qcMountForPlayer()?.kind==='horse'&&P.y>31.8"));
 const facing="(()=>{const m=qcMountForPlayer([...qc15Room.accounts.values()][0]),a=qc15Avatars.get(m?.qcMountRider);return m&&a&&Math.cos(a.root.rotation.y-m.yaw)<-.99})()";
 await poll(()=>host(facing));
 await guest("qcViewMode=1");
 await poll(()=>guest("qcWorldAvatar.visible&&Math.cos(qcWorldAvatar.rotation.y-qcMountForPlayer().yaw)<-.99"));
 assert(await guest("(()=>{const m=qcMountForPlayer(),saved=[m.yaw,m.mesh.rotation.y];try{m.yaw=-Math.PI+.25;m.mesh.rotation.y=Math.PI-.1;qc15DrawAvatars(.015);const d=m.mesh.rotation.y-(Math.PI-.1);return d>.1&&d<.15&&Math.abs(qcMountRiderYaw(m)-m.mesh.rotation.y-Math.PI)<.001}finally{[m.yaw,m.mesh.rotation.y]=saved}})()"),'guest mount visual must turn continuously across angle wrap');
 const space=type=>cdp('Input.dispatchKeyEvent',{type,key:' ',code:'Space',windowsVirtualKeyCode:32},guest.sessionId);
 await space('keyDown');
 try{
  await poll(()=>guest("!$('qc-horse-jump').hidden&&$('qc-horse-jump').firstElementChild.value>.14"),8000);
  await poll(()=>host("qcMountForPlayer([...qc15Room.accounts.values()][0])?.qcMountJumpCharge>.57"),8000);
  assert(await host("Math.abs(qcMountForPlayer([...qc15Room.accounts.values()][0]).y-31)<.08"));
 }finally{await space('keyUp')}
 await poll(()=>host("qcMountForPlayer([...qc15Room.accounts.values()][0])?.y>33"),8000);
 await poll(()=>host("qcMountForPlayer([...qc15Room.accounts.values()][0])?.y<31.08"),8000);
 await space('keyDown');
 try{
  await poll(()=>host("qcMountForPlayer([...qc15Room.accounts.values()][0])?.qcMountJumpCharge>.1"),8000);
  await guest("dispatchEvent(new Event('blur'))");
 }finally{await space('keyUp')}
 await poll(()=>host("(()=>{const m=qcMountForPlayer([...qc15Room.accounts.values()][0]);return m&&m.qcMountJumpCharge===0&&m.y<31.1})()"),8000);
 await pause(140);
 assert(await host("qcMountForPlayer([...qc15Room.accounts.values()][0]).y<31.1"),'focus loss launched stale guest jump');
 const before=await host("qcMountForPlayer([...qc15Room.accounts.values()][0]).z");
 await guest('keys[cfg.hotkeys.forward]=true');
 try{await poll(()=>host('qcMountForPlayer([...qc15Room.accounts.values()][0])?.z<'+(before-.3)),14000);}
 finally{await guest('delete keys[cfg.hotkeys.forward]');}
 await guest('qc15GuardUse("horse")');
 await poll(()=>host("!qcMountForPlayer([...qc15Room.accounts.values()][0])"));
 await poll(()=>guest("!qcMountForPlayer()"));
 assert.deepEqual(log,[]);
 console.log('PASS two LAN browsers replicate equipped horse; guest can mount, move through host authority, correct F5/remote facing, charge and release Space, and dismount');
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
