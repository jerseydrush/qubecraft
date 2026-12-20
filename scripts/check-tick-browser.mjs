import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_TICK_NET_MODE||'lan';
const relay=process.env.QC_TICK_NET_RELAY||'';
const three=process.env.QC_TICK_NET_THREE_FILE?await readFile(process.env.QC_TICK_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-tick-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_TICK_NET_HTTP_PORT)||0,'127.0.0.1');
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
  await poll(()=>run('typeof THREE==="object" && typeof P!=="undefined" && typeof qcAdventure!=="undefined" && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'),90000);
  return run;
 }




 const solo=await page();
 const simulated=await solo(async()=>{
  if(!await qcEnterWorld([true,null,59104,'creative',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}],'overworld'))throw Error('world');
  show(true);hasStarted=true;panoramaMenu=false;renderer.setAnimationLoop(null);
  qcTickRestore(20,false);gamerules.randomTickSpeed=0;
  P.x=50.5;P.y=35;P.z=65.5;P.yaw=0;P.pitch=0;P.fly=true;
  worldTime=36;weatherTimer=99;isRaining=isThunder=false;
  const horse=qcAddMob('horse',[54.5,13,64.5],{hp:12,egg:EGG_ID.get('horse'),qcBaby:60});
  if(!horse)throw Error('horse fixture');
  spawnDrop(55.5,38,64.5,3,0,0,0,0,1);
  const drop=drops.at(-1);
  const projectile=()=>[...shots,...qcPearls,...qcSplashShots].map(o=>[o.kind||o.id||'pearl',...(o.m||o.mesh).position.toArray(),...o.v.toArray(),o.t??o.time]);
  const snapshot=()=>({time:worldTime,age:qcCommandAge,weather:weatherTimer,x:P.x,z:P.z,y:P.y,baby:horse.qcBaby,drop:drop.age,redstone:qcRSTime,clock:qcTickClock,projectile:projectile()});
  const hold=id=>{if(!P.inv[id])giveToHotbar(id,1);if(!qcSetHotStack(activeSlot,id,0))throw Error('Cannot equip '+id);};
  const toss=id=>{hold(id);qcLocalThrowClock.other=-Infinity;if(!qcTryHeldThrow(id))throw Error('Cannot throw '+id);};
  let t=performance.now();prevT=t;
  const frames=amount=>{for(let i=0;i<amount;i++)qcGameFrame(t+=25)};
  frames(2);keys.KeyW=true;
  const a=snapshot();
  frames(8);const b=snapshot();
  hold(92);if(!qcBowBegin('fixture'))throw Error('bow');qcBowDraw.started-=1000;qcBowRelease('fixture');
  for (const id of [84,85,QC_TABLE_EGG,300,QC_XP_BOTTLE])toss(id);
  frames(2);runCmd('/tick freeze');const frozenState=worldPayload();
  toss(84);const c=snapshot();
  frames(12);const d=snapshot();
  const openBefore=qcChatOpen();toggleChat(true);const openAfter=qcChatOpen();
  runCmd('/tick rate 40');runCmd('/tick unfreeze');
  toggleChat(false,false);keys.KeyW=true;
  const e=snapshot();frames(8);const f=snapshot();
  runCmd('/tick rate 101');const bounded=qcTickRate===40;
  runCmd('/tick rate 1');const minAccepted=qcTickRate===1;
  runCmd('/tick rate 20');
  const sizes=[];qcTickSubsteps(.25,h=>sizes.push(h));
  const completions=qcExtraCommandChoices('/tick fr').includes('/tick freeze')&&qcExtraCommandChoices('/tick rate 4').includes('/tick rate 40');
  const notAllowed=qcCBParse('tick freeze')===null;
  worldConfig.allowCheats=false;runCmd('/tick freeze');
  return {a,b,c,d,e,f,openBefore,openAfter,bounded,minAccepted,sizes,completions,notAllowed,disabled:!qcTickFrozen,
   random:gamerules.randomTickSpeed,saved:[frozenState.qcTickRate,frozenState.qcTickFrozen]};
 });
 const worldOnly=({x,y,z,...world})=>world;
 assert.deepEqual(worldOnly(simulated.c),worldOnly(simulated.d),'freeze stops time, weather, mobs, drops, projectiles, redstone and clock');
 assert(simulated.c.z-simulated.d.z>2.5&&simulated.c.y===simulated.d.y,'frozen world must not stop player movement');
 assert.deepEqual(simulated.d.projectile.map(v=>v[0]),['arrow','snowball','iceShard','egg','snowball','pearl',simulated.d.projectile.at(-1)[0]]);
 assert.equal(simulated.d.projectile.at(-1)[0],simulated.f.projectile.at(-1)[0]);
 assert(simulated.f.projectile.every((p,i)=>p[3]<simulated.e.projectile[i][3]&&p.at(-1)<simulated.e.projectile[i].at(-1)),'all frozen projectiles resume motion and timers');
 assert.deepEqual(simulated.saved,[20,true]);
 const close=(n,x,gap=.0001)=>assert(Math.abs(n-x)<gap,'expected '+x+', got '+n);
 close(simulated.b.age-simulated.a.age,4);close(simulated.f.age-simulated.e.age,8);
 close(simulated.b.time-simulated.a.time,.12);close(simulated.f.time-simulated.e.time,.24);
 close(simulated.a.weather-simulated.b.weather,.2);close(simulated.e.weather-simulated.f.weather,.4);
 close(simulated.a.z-simulated.b.z,1.7);close(simulated.e.z-simulated.f.z,3.4);
 close(simulated.a.baby-simulated.b.baby,.2);close(simulated.e.baby-simulated.f.baby,.4);
 close(simulated.b.drop-simulated.a.drop,.2);close(simulated.f.drop-simulated.e.drop,.4);
 assert(simulated.b.redstone>simulated.a.redstone&&simulated.f.redstone>simulated.e.redstone);
 assert(simulated.sizes.length===5&&simulated.sizes.every(t=>t<=.05));
 assert(!simulated.openBefore&&simulated.openAfter&&simulated.bounded&&simulated.minAccepted&&simulated.completions&&simulated.notAllowed&&simulated.disabled);
 assert.equal(simulated.random,0);
 console.log('PASS /tick freezes and resumes world clock, weather, mobs, redstone, drops and seven projectiles; player movement and UI stay live; 40 TPS measures twice 20 TPS');

 if(process.env.QC_TICK_NETWORK==='1'){
  const host=await page(),guest=await page();
  const exec=(target,fn,...args)=>target('('+fn.toString()+')('+args.map(JSON.stringify).join(',')+')');
  const open=(handle,nick,hosting,code='')=>exec(handle,(mode,relay,nick,hosting,code)=>{
   qc15ShowNet();qc15SetMode(mode);qc15Nick.value=nick;qc15Code.value=code;qc15Direct.value=location.host;
   qc15PrivateUrl.value=location.origin.replace('http','ws');qc15RelayUrl.value=relay||location.origin.replace('http','ws');
   void qc15ConnectUI(hosting);
  },mode,relay,nick,hosting,code);
  const ready=handle=>poll(()=>handle('worldLoaded&&qc15Room?.ready'),90000);
  const command=(handle,line)=>exec(handle,line=>runCmd(line),line);
  await host(async()=>await start(true,null,59104,'creative',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}));
  await open(host,'TickHost',true);await ready(host);
  await open(guest,'TickGuest',false,await host('qc15Room.code'));await ready(guest);
  await poll(()=>host("qc15Roster.some(p=>p.nick==='TickGuest'&&p.ready)"));
  await guest("cfg.lang='en'");await host("cfg.lang='en'");
  await command(guest,'/tick freeze');await pause(300);assert.equal(await host('qcTickFrozen'),false);
  await command(host,'/tick rate 40');await poll(()=>guest('qcTickRate===40'));
  await command(host,'/tick freeze');await poll(()=>guest('qcTickFrozen'));
  const before=await guest('[P.x,P.y,P.z,qcTickClock]'),hostAge=await host('qcCommandAge');
  await host(()=>{qcThrowPearl();for(const id of [84,85,QC_TABLE_EGG,QC_XP_BOTTLE]){giveToHotbar(id,1);qcSetHotStack(activeSlot,id,0);qcLocalThrowClock.other=-Infinity;qcTryHeldThrow(id);}});
  const shotFrame='[...qc15NetBolts.entries()].map(([id,m])=>[id,...m.position.toArray()])';
  await poll(()=>guest(shotFrame+'.length>=5'));
  const frozenShots=await guest(shotFrame);
  await guest("keys.KeyW=true");await poll(()=>guest('Math.hypot(P.x-'+before[0]+',P.z-'+before[2]+')>.75'));
  const id=await host("qc15Roster.find(p=>p.nick==='TickGuest').id");
  await poll(()=>exec(host,(id,before)=>{const a=qc15Room.accounts.get(id);return Math.hypot(a.p[0]-before[0],a.p[2]-before[2])>.55},id,before));
  assert.equal(await guest('qcTickClock'),before[3]);
  assert.deepEqual(await guest(shotFrame),frozenShots);
  assert.equal(await host('qcCommandAge'),hostAge);
  await command(guest,'Tick chat while frozen');
  await poll(()=>host("qcChatLog.some(line=>line.includes('Tick chat while frozen'))"));
  await command(host,'/tick unfreeze');await poll(()=>guest('!qcTickFrozen&&qcTickClock>'+before[3]));
  await poll(async()=>JSON.stringify(await guest(shotFrame))!==JSON.stringify(frozenShots));
  await guest("keys.KeyW=false");await command(host,'/tick rate 20');
  await poll(()=>guest('qcTickRate===20'));
  console.log('PASS LAN sync over existing clock packet, guest authorization, local and host-accepted movement, frozen replicated projectiles, chat and unfreeze');
 }
 assert.deepEqual(log,[]);

} finally {
 ws?.terminate();child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
