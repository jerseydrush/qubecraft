import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_MELEE_CRIT_MODE||'lan';
const relay=process.env.QC_MELEE_CRIT_RELAY||'';
const three=process.env.QC_MELEE_CRIT_THREE_FILE?await readFile(process.env.QC_MELEE_CRIT_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-melee-crit-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_MELEE_CRIT_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-melee-crit-chrome-'));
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
  await poll(()=>run('typeof THREE==="object" && typeof P!=="undefined" && typeof qcAdventure!=="undefined" && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'),120000).catch(error=>{throw new Error([error.message,...log].join("\n"))});
  return run;
 }




 const host=await page();
 const evalWith=(handle,fn,...args)=>handle('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
 const result=await host(async()=>{
  if(!await qcEnterWorld([true,null,56135,'survival',{type:'flat',structures:false}],'overworld'))throw Error('fixture world');
  playing=false;
  const x=C+7,y=H-12,z=C+7;
  for(let dx=-2;dx<=2;dx++)for(let dz=-4;dz<=2;dz++){
   setBlock(x+dx,y-1,z+dz,3,true);
   for(let dy=0;dy<=4;dy++)setBlock(x+dx,y+dy,z+dz,0,true);
  }
  if(!spawnEggMob(EGG_ID.get('cow'),x+.5,y,z-1.8,{qcBaby:0}))throw Error('fixture cow');
  const m=mobs.at(-1);const reset=()=>{resetControls();bodyHeight=STAND_HEIGHT;eyeOffset=bodyHeight-.2;Object.assign(P,{x:x+.5,y,z:z+.5,yaw:0,ground:true,fly:false,vx:0,vy:0,vz:0,hp:20,qcMeleeJump:false});};
  const hit=()=>{
   P.pitch=Math.atan2(m.y+.6-(P.y+eyeOffset),P.z-m.z);
   if(aimMob(3.5)!==m)throw Error('aim missed cow');
   const hp=m.hp,n=qcParticleQueue.length;
   if(!act(false,false))throw Error('hit not consumed');
   const jobs=qcParticleQueue.slice(n);
   return [hp-m.hp,jobs.some(j=>j[3]==='#fff1b8'),jobs.some(j=>j[3]==='#f4a862')];
  };
  reset();const standing=hit();
  jumping=true;physics(.05);jumping=false;
  if(P.vy<=0||!P.qcMeleeJump)throw Error('jump did not launch');
  const rising=hit();
  for(let i=0;i<20&&P.vy>=-.25;i++)physics(.03);
  const descending=hit();
  for(let i=0;i<28&&!P.ground;i++)physics(.03);
  const landed=hit();
  reset();P.y+=1;P.vy=-4;const walkoff=qcMeleeCritical();
  P.qcMeleeJump=true;P.fly=true;const flying=qcMeleeCritical();
  P.fly=false;qcSwimming=true;const swimming=qcMeleeCritical();qcSwimming=false;
  const boat=qcCreateBoat(x+.5,y,z+.5,0);qcRidingBoat=boat;const riding=qcMeleeCritical();qcRidingBoat=null;
  return {standing,rising,descending,landed,walkoff,flying,swimming,riding};
 });
 assert.deepEqual(result,{standing:[1,false,false],rising:[1,false,false],descending:[1.5,true,true],landed:[1,false,false],walkoff:false,flying:false,swimming:false,riding:false});
 console.log('PASS Chrome survival: normal grounded, rising and landing melee; real descending jump hits mob for 1.5x and emits a distinct gold burst; falling off, flying, swimming and riding excluded');
 if(process.env.QC_MELEE_CRIT_LAN==='1'){
  const guest=await page();
  await host(async()=>await start(true,null,56134,'survival',{type:'flat',biome:'Plains',difficulty:'easy',allowCheats:true,structures:false}));
  const open=(h,nick,create,code='')=>evalWith(h,(mode,relay,nick,create,code)=>{
   qc15ShowNet();qc15SetMode(mode);qc15Nick.value=nick;qc15Code.value=code;
   qc15Direct.value=location.host;qc15PrivateUrl.value=location.origin.replace('http','ws');
   qc15RelayUrl.value=relay||location.origin.replace('http','ws');void qc15ConnectUI(create);
  },mode,relay,nick,create,code);
  const ready=handle=>poll(()=>handle('worldLoaded&&qc15Room?.ready'),90000);
  await open(host,'CriticalHost',true);await ready(host);
  await open(guest,'CriticalGuest',false,await host('qc15Room.code'));await ready(guest);
  await poll(()=>host("qc15Roster.some(p=>p.nick==='CriticalGuest'&&p.ready)"));
  const outcome=await host(()=>{
   if(qc15AccountMode([...qc15Room.accounts.values()][0])!=='survival')throw Error('guest survival required');
   const room=qc15Room,id=qc15Roster.find(row=>row.nick==='CriticalGuest').id,a=room.accounts.get(id);
   const x=C+7,y=H-12,z=C+7;
   for(let dx=-2;dx<=2;dx++)for(let dz=-4;dz<=2;dz++){
    setBlock(x+dx,y-1,z+dz,3,true);
    for(let dy=0;dy<=4;dy++)setBlock(x+dx,y+dy,z+dz,0,true);
   }
   room.lastData=data;gamerules.pvp=true;
   Object.assign(P,{x:x+.5,y,z:z-.9,hp:20,armor:{},ground:true,fly:false,qcAbsorb:0});
   a.p=[x+.5,y,z+.5,0,0];a.hp=20;
   const pos=(h,pitch=0)=>[x+.5,y+h,z+.5,0,pitch];
   const now=performance.now(),track=(h,t)=>{const q=pos(h,0);qc15TrackMeleeJump(room,a,id,q,'survival',false,false,t);a.p=q;};
   track(0,now-156);track(.52,now-104);track(.75,now-52);
   const rising=qc15WithPlayer(a,()=>qcMeleeCritical());
   track(.62,now);
   a.p[4]=Math.atan2(P.y+.97-(a.p[1]+STAND_HEIGHT-.2),a.p[2]-P.z);
   const crit=qc15WithPlayer(a,()=>qcMeleeCritical());
   const hp=P.hp;qc15RemoteAction(room,{id,action:'hit',data:{slot:0,done:false}});qc15FlushPvP(room);
   const delta=hp-P.hp;
   a.qcMeleeMotion.fallAt=now-1000;const stale=qc15WithPlayer(a,()=>qcMeleeCritical());
   giveToHotbar(QC_SHIELD,1);activeSlot=hotbar.indexOf(QC_SHIELD);
   P.yaw=Math.PI;qcShieldUse={off:false,slot:activeSlot,index:qcHandIndex(false,QC_SHIELD),source:'fixture'};
   if(!qcShieldBlocking())throw Error('guard fixture did not raise shield');
   const guardHit=(type)=>{
    const held=QC_TOOL_IDS[type][2],before=P.hp;
    qc15WithPlayer(a,()=>giveToHotbar(held,1));
    const slot=a.hotbar.indexOf(held);if(slot<0)throw Error('missing fixture tool '+type);
    a.lastAction=-Infinity;qc15PvPLast.delete(id);a.qcMeleeMotion=null;
    qc15RemoteAction(room,{id,action:'hit',data:{slot,done:false}});
    if(!qc15PvPQueue.some(row=>row.target===room.id))throw Error('fixture attacker missed '+type);
    qc15FlushPvP(room);return before-P.hp;
   };
   return {rising,crit,delta,stale,swordGuard:guardHit('sword'),axeThrough:guardHit('axe')>0};
  });
  assert.deepEqual(outcome,{rising:false,crit:true,delta:1.5,stale:false,swordGuard:0,axeThrough:true});
  console.log('PASS two connected LAN tabs: host derives crit from accepted-position history fixture and applies 1.5x through the guest melee action handler and PvP flush; stale motion denied and raised shield blocks sword but not axe');
 }} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
