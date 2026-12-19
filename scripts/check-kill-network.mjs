import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_KILL_NET_MODE||'lan';
const relay=process.env.QC_KILL_NET_RELAY||'';
const three=process.env.QC_KILL_NET_THREE_FILE?await readFile(process.env.QC_KILL_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-kill-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_KILL_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-kill-chrome-'));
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




 const host=await page(),guest=await page();
 const evalWith=(handle,fn,...args)=>handle('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
 await host(async()=>await start(true,null,59104,'survival',{type:'flat',biome:'Plains',difficulty:'easy',allowCheats:true,structures:false}));
 const solo=await host(()=>{
  const x=Math.floor(P.x),y=Math.floor(P.y),z=Math.floor(P.z);
  const add=(egg,dx,dz)=>{
   const before=mobs.length;
   if(!spawnEggMob(EGG_ID.get(egg),x+dx+.5,y,z+dz+.5,{hp:10})||mobs.length<=before)throw Error('Fixture egg failed: '+egg);
   return mobs.at(-1);
  };
  const pig=add('pig',4,0),cow=add('cow',-4,0),pig2=add('pig',4,2);
  const seasonal=add('snow:zombie',6,0);
  const villager=qcAddZombieVillager({x:x+5.5,y,z:z+2.5,yaw:0,qcVillageId:'v-kill-test',qcProfession:'farmer',qcTradeStocks:[]});
  if(!villager)throw Error('Zombie villager fixture failed');
  const typedSuggestions=qcCommandMoreSuggestions('/kill @e[type=zombie_v');
  const pigId=qcIdForMob(pig);
  runCmd('/kill @e[type=]');
  const malformedUnaffected=pig.hp>0&&cow.hp>0&&pig2.hp>0;
  runCmd('/kill '+pigId);
  const exactIdOnly=pig.hp<=0&&pig2.hp>0&&cow.hp>0;
  runCmd('/kill @e[type=minecraft:pig]');
  const specific=pig.hp<=0&&pig2.hp<=0&&cow.hp>0&&seasonal.hp>0;
  runCmd('/kill @e[type=snow_zombie]');
  const variant=seasonal.hp<=0&&cow.hp>0&&villager.hp>0;
  runCmd('/kill @e[type=minecraft:zombie_villager]');
  const noEggType=villager.hp<=0&&cow.hp>0;
  spawnDrop(x,y+1,z,31);
  runCmd('/kill @e[type=item]');
  const itemOnly=drops.length===0&&cow.hp>0;
  const boat=qcCreateBoat(x+.5,y+.1,z+5.5,0);
  if(!boat)throw Error('Fixture boat failed');
  spawnDrop(x,y+1,z,31);
  const playerHp=P.hp,blocks=get(x,y-1,z);let sharedDisposed=false;
  const listener=()=>{sharedDisposed=true};qcShotGeo.addEventListener('dispose',listener);qcXpGeo.addEventListener('dispose',listener);qcXpMat.addEventListener('dispose',listener);qcDropXp(x,y,z,2);
  const projectile=new THREE.Mesh(qcShotGeo,new THREE.MeshBasicMaterial({color:0xffffff}));scene.add(projectile);qcMobShots.push({mesh:projectile});
  runCmd('/kill @e');qcShotGeo.removeEventListener('dispose',listener);qcXpGeo.removeEventListener('dispose',listener);qcXpMat.removeEventListener('dispose',listener);
  return {malformedUnaffected,exactIdOnly,specific,variant,noEggType,itemOnly,cleared:cow.hp<=0&&drops.length===0&&qcBoats.length===0,playerAndWorldSafe:P.hp===playerHp&&get(x,y-1,z)===blocks,
   suggested:typedSuggestions.includes('/kill @e[type=zombie_villager]'),sharedSurvived:!sharedDisposed&&qcMobShots.length===0&&qcXpOrbs.length===0};
 });
 assert.deepEqual(solo,{malformedUnaffected:true,exactIdOnly:true,specific:true,variant:true,noEggType:true,itemOnly:true,cleared:true,playerAndWorldSafe:true,suggested:true,sharedSurvived:true});
 console.log('PASS type/namespaced/variant/non-egg mobs, invalid syntax, ID, items, boat and bare @e; player and voxel untouched');
 const open=(h,nick,create,code='')=>evalWith(h,(mode,relay,nick,create,code)=>{
  qc15ShowNet();qc15SetMode(mode);qc15Nick.value=nick;qc15Code.value=code;
  qc15Direct.value=location.host;qc15PrivateUrl.value=location.origin.replace('http','ws');
  qc15RelayUrl.value=relay||location.origin.replace('http','ws');
  void qc15ConnectUI(create);
 },mode,relay,nick,create,code);
 const ready=handle=>poll(()=>handle('worldLoaded&&qc15Room?.ready'),90000);
 await open(host,'KillHost',true);await ready(host);
 await open(guest,'KillGuest',false,await host('qc15Room.code'));await ready(guest);
 await poll(()=>host("qc15Roster.some(p=>p.nick==='KillGuest'&&p.ready)"));
 await guest("cfg.lang='en'");await host("cfg.lang='en'");
 const command=(handle,line)=>evalWith(handle,line=>runCmd(line),line);
 await guest("qc15Action('operator-command',{line:'/kill @a',operator:true})");
 await poll(()=>guest("qcChatLog.some(s=>s.includes('Only the host or an operator'))"));
 assert.equal(await host('P.hp'),20);assert.equal(await guest('P.hp'),20);
 await command(host,'/kill Kill');await pause(250);
 assert.equal(await guest('P.hp'),20);
 await command(host,'/kill kIlLgUeSt');
 const dead=handle=>poll(()=>handle("P.hp===0&&qcDeathCause?.key==='command'&&!document.getElementById('dead').classList.contains('hide')"));
 await dead(guest);
 assert.equal(await host('P.hp'),20);
 assert.equal(await host("qcDeathCause?.key||null"),null);
 const respawn=async handle=>{
  await handle("document.getElementById('respawn').click()");
  await poll(()=>handle('P.hp===20'));
 };
 const spawn=await host('(()=>{const p=findDrySpawn();return [p[0]+1,p[1],p[2]]})()');
 await command(host,'/spawnpoint @a[name=KillGuest] '+spawn.join(' '));
 await respawn(guest);
 await poll(()=>guest('Math.hypot(P.x-'+spawn[0]+',P.z-'+spawn[2]+')<.1'));
 await command(host,'/op KillGuest');await poll(()=>guest('qc15CanOperate()'));
 await command(guest,'/kill @p[distance=..2]');await dead(guest);assert.equal(await host('P.hp'),20);
 await respawn(guest);await pause(250);
 await command(guest,'/kill @a');await Promise.all([dead(guest),dead(host)]);
 assert.deepEqual(log,[]);
 console.log('PASS LAN: spoof denied, exact case-insensitive name, no prefix match, filtered /spawnpoint, OP @p, and OP @a kills both with correct command death reason');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
