import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_SHIELD_NET_MODE||'lan';
const relay=process.env.QC_SHIELD_NET_RELAY||'';
const three=process.env.QC_SHIELD_NET_THREE_FILE?await readFile(process.env.QC_SHIELD_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-shield-arc-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_SHIELD_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-shield-arc-chrome-'));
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
 const local=await host(async()=>{
  if(!await qcEnterWorld([true,null,56133,'survival',{type:'flat',structures:false}],'overworld'))throw Error('fixture world');
  resetControls();show(true);cfg.captureMouse=false;gamerules.doMobSpawning=false;gamerules.pvp=true;
  Object.assign(P,{x:C+7.5,y:H-12,z:C+7.5,yaw:.63,pitch:.28,hp:20,fly:false});
  giveToHotbar(QC_SHIELD,1,[336],false);
  const result=[];
  for(const off of [false,true]){
   qcSetOffHand(0,0);qcSetHotStack(0,QC_SHIELD,0);activeSlot=0;
   if(off)qcSetOffHand(QC_SHIELD,0);
   qcShieldUse={source:'fixture',off,slot:0,index:0};
   if(!qcShieldBlocking())throw Error('inactive local guard');
   for(const projectile of [false,true])for(const deg of [0,60,-60,74,-74,76,-76,90,-90,180])for(const dist of [.5,3]){
    P.hp=20;qcClearPlayerImpact();
    const angle=P.yaw+deg*Math.PI/180,dx=-Math.sin(angle)*dist,dz=-Math.cos(angle)*dist;
    const before=qcWearValue(QC_SHIELD,qcInvWear[QC_SHIELD]?.[0]),blocked=Math.abs(deg)<75;
    const impact=projectile?{x:P.x,z:P.z,v:{x:-dx,z:-dz}}:{x:P.x+dx,z:P.z+dz};
    damagePlayer(2,false,impact,projectile?'arrow':'attack');
    if((P.hp===20)!==blocked||qcWearValue(QC_SHIELD,qcInvWear[QC_SHIELD]?.[0])!==before-(blocked?1:0))
     throw Error('actual guard health/wear mismatch '+JSON.stringify({off,projectile,deg,dist,hp:P.hp}));
    result.push(blocked);
   }
  }
  qcShieldUse=null;
  return result.length;
 });
 assert.equal(local,80);
 console.log('PASS main/off-hand actual health and wear: fixed symmetrical ±75° cone for melee and arrows at two distances/speeds');
 assert.equal(mode,'lan');
 const guest=await page();
 const open=(h,nick,create,code='')=>evalWith(h,(mode,relay,nick,create,code)=>{
  qc15ShowNet();qc15SetMode(mode);qc15Nick.value=nick;qc15Code.value=code;
  qc15Direct.value=location.host;qc15PrivateUrl.value=location.origin.replace('http','ws');
  qc15RelayUrl.value=relay||location.origin.replace('http','ws');
  void qc15ConnectUI(create);
 },mode,relay,nick,create,code);
 const ready=h=>poll(()=>h('worldLoaded&&qc15Room?.ready'),90000);
 await open(host,'ShieldHost',true);await ready(host);
 await open(guest,'ShieldGuest',false,await host('qc15Room.code'));await ready(guest);
 await poll(()=>host("qc15Roster.some(p=>p.nick==='ShieldGuest'&&p.ready)"));
 await host(()=>{
  gamerules.pvp=true;gamerules.doMobSpawning=false;const r=qc15Room;
  const row=qc15Roster.find(p=>p.nick==='ShieldGuest'),a=r.accounts.get(row.id);
  a.p=[C+7.5,H-12,C+7.5,.43,-.1];a.hp=20;a.mode='survival';
  for(let x=C+3;x<=C+12;x++)for(let z=C+3;z<=C+12;z++)setBlock(x,H-13,z,3,true);
  qc15WithPlayer(a,()=>{giveToHotbar(QC_SHIELD,1,[336],false);qcSetHotStack(0,QC_SHIELD,0);activeSlot=0});
  qc15SendInventory(row.id,a);
 });
 await poll(()=>guest('qcHandItem(false)===QC_SHIELD&&qcLiveInput()'),10000);
 await guest("P.pitch=0;qcUsePress('lan-shield-fixture')");
 await poll(()=>host("qc15Room.accounts.get(qc15Roster.find(p=>p.nick==='ShieldGuest')?.id)?.shield?.source==='remote'"),10000);
 const lan=await host(()=>{
  const r=qc15Room,row=qc15Roster.find(p=>p.nick==='ShieldGuest'),a=r.accounts.get(row.id);
  const main=[C+7.5,H-12,C+7.5,.43,0],report=[];
  for(const deg of [0,60,-60,90,140,180]){
   const [x,y,z,yaw]=main,bearing=yaw+deg*Math.PI/180;
   const ax=x-2*Math.sin(bearing),az=z-2*Math.cos(bearing);
   a.p=main.slice();a.hp=20;
   Object.assign(P,{x:ax,y,z:az,yaw:Math.atan2(ax-x,az-z),pitch:-.26,hp:20,fly:false});
   qc15PvPLast.delete(r.id);
   const wear=qcWearValue(QC_SHIELD,a.invWear[QC_SHIELD]?.[0]),guarded=Math.abs(deg)<75;
   if(!qc15MeleePlayer(0)||qc15PvPQueue.at(-1)?.target!==row.id)throw Error('actual melee aim did not pick LAN defender '+deg);
   qc15FlushPvP(r);
   if((a.hp===20)!==guarded||qcWearValue(QC_SHIELD,a.invWear[QC_SHIELD]?.[0])!==wear-(guarded?1:0))
    throw Error('LAN melee angle '+JSON.stringify({deg,hp:a.hp,wear:a.invWear[QC_SHIELD]}));
   report.push([deg,a.hp]);
  }
  for(const deg of [60,130]){
   const [x,y,z,yaw]=main,bearing=yaw+deg*Math.PI/180,dx=Math.sin(bearing),dz=Math.cos(bearing);
   a.p=main.slice();a.hp=20;
   const t=2,yHit=y+.85,off=.22;
   // Offset the segment within the defender hitbox so the previous sample's
   // position is not itself a reliable direction of arrival.
   const from={x:x-t*dx+off*dz,y:yHit,z:z-t*dz-off*dx},to={x:x+.3*dx+off*dz,y:yHit,z:z+.3*dz-off*dx};
   if(!qc15ProjectilePlayerHit({qc15Shooter:r.id},from,to,2))throw Error('LAN arrow hit not found');
   qc15FlushPvP(r);
   if((a.hp===20)!==(deg===60))throw Error('LAN projectile angle '+JSON.stringify({deg,hp:a.hp}));
   report.push([deg,a.hp,'arrow']);
  }
  // Guest as attacker: the same host targeting path, with the guest's pose.
  a.shield=null;a.hp=20;
  const [x,y,z,yaw]=main;resetControls();
  Object.assign(P,{x,y,z,yaw,pitch:0,hp:20,fly:false});
  activeSlot=0;qcSetOffHand(0,0);qcSetHotStack(0,QC_SHIELD,0);
  qcShieldUse={source:'fixture',off:false,slot:0,index:0};
  for(const deg of [-60,180]){
   const bearing=yaw+deg*Math.PI/180,ax=x-2*Math.sin(bearing),az=z-2*Math.cos(bearing);
   a.p=[ax,y,az,Math.atan2(ax-x,az-z),-.26];P.hp=20;qc15PvPLast.delete(row.id);
   qc15WithPlayer(a,()=>{if(!qc15MeleePlayer(0)||qc15PvPQueue.at(-1)?.target!==r.id)throw Error('LAN guest aim did not pick host')});
   qc15FlushPvP(r);
   if((P.hp===20)!==(deg===-60))throw Error('LAN guest attack angle '+JSON.stringify({deg,hp:P.hp}));
   report.push([deg,P.hp,'host']);
  }
  return report;
 });
 assert.deepEqual(log,[]);
 console.log('PASS real two-client LAN: accepted guest guard, aimed melee in both directions, authoritative projectile flight arc',lan);

} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
