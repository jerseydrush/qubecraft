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
 const fixtures=await host(()=>{
  const x=Math.floor(P.x),y=Math.floor(P.y),z=Math.floor(P.z),home=[P.x,P.y,P.z];
  const frame=(dx,glow)=>{
   const p=[x+dx,y,z],k=idx(...p),face=5,key=k*6+face,row={k,face,item:31,wear:[],glow,copied:false};
   setBlock(...p,3);qcFrames.set(key,row);qcFrameRender(key,row);return key;
  };
  const normal=frame(2,false),glow=frame(4,true);
  const near=qcStandCreate([x+.5,y,z+1.5],.4),far=qcStandCreate([x+.5,y,z+4.5],.7);
  near.slots[5]=[31,null,false];qcStandSync(near);
  const itemMesh=near.gear[5],sameStand=qcArmorStands.get(near.key)===near;
  runCmd('/tp @n[type=item_frame] '+[x+8.5,y,z+3.5].join(' '));
  const anchored=qcFrames.has(normal)&&qcFrames.has(glow);
  const target=[x-3.5,y,z-2.5];
  runCmd('/tp @n[type=armor_stand] '+target.join(' '));
  const standMoved=JSON.stringify(near.p)===JSON.stringify(target)&&near.mesh.position.toArray().join()===target.join()&&
   near.gear[5]===itemMesh&&near.slots[5][0]===31&&near.yaw===.4&&far.p[2]===z+4.5&&sameStand;
  const boat=qcCreateBoat(x+.5,y+.025,z+8.5,0,1660),other=qcCreateBoat(x+.5,y+.025,z+11.5,0,1662);
  qcBoatAttach(boat,'local');
  const boatTarget=[x+4.5,y,z+8.5];
  runCmd('/tp @n[type=birch_boat] '+boatTarget.join(' '));
  const boatMoved=boat.x===boatTarget[0]&&boat.z===boatTarget[2]&&qcRidingBoat===boat&&boat.seats[0]==='local'&&P.x===boat.x&&other.x===x+.5;
  qcBoatDetach(boat,'local');qcSetTravelPoint(home);
  const rails=[[x+10,y,z+2],[x+11,y,z+2],[x+12,y,z+2]];
  for(const p of rails){setBlock(p[0],p[1]-1,p[2],3);setBlock(...p,QC_RAIL)}
  const cart=qcTransportNewCart(QC_CHEST_CART,rails[0]),tnt=qcTransportNewCart(QC_TNT_CART,rails[2]);
  cart.slots[0]=[31,3,null];tnt.fuse=2;
  runCmd('/tp @n[type=chest_minecart] '+rails[2].join(' '));const occupied=cart.p.join()===rails[0].join();
  runCmd('/tp @n[type=chest_minecart] '+rails[1].join(' '));
  const cartMoved=cart.p.join()===rails[1].join()&&cart.slots[0][0]===31&&cart.slots[0][1]===3&&tnt.fuse===2;
  P.yaw=Math.PI/2;
  qcSetTravelPoint([rails[1][0]+.5,y,rails[1][2]+1.5]);
  runCmd('/tp @n[type=chest_minecart] @s');
  const cartTurn=cart.qcRouteHint?.join()===rails[0].join()&&Math.abs(cart.yaw+Math.PI/2)<1e-6;
  cart.speed=1;qcTransportStep(.025);
  const followsRail=cart.to?.join()===rails[0].join()&&cart.qcRouteHint===null;
  qcSetTravelPoint([rails[0][0]+.5,y,rails[0][2]+.5]);runCmd('/tp @n[type=chest_minecart] @s');
  const exactRail=cart.p.join()===rails[0].join()&&cart.pos[0]===P.x&&cart.pos[2]===P.z;
  qcSetTravelPoint(home);
  runCmd('/tp @n[type=birch_boat] @s');
  const boatTurn=Math.abs(boat.yaw-P.yaw)<1e-6&&boat.mesh.rotation.y===boat.yaw;
  const exactBoat=boat.x===P.x&&boat.z===P.z&&Math.abs(boat.y-P.y)<.03;
  const rabbit=qcAddMob('rabbit',[x+9.5,y,z+9.5],{hp:6,egg:EGG_ID.get('rabbit'),yaw:0});
  runCmd('/tp @n[type=rabbit] @s');
  const mobTurn=!!rabbit&&Math.abs(rabbit.yaw-(P.yaw+Math.PI))<1e-6&&rabbit.mesh.rotation.y===rabbit.yaw;
  const exactMob=rabbit.x===P.x&&rabbit.y===P.y&&rabbit.z===P.z;
  qcSetTravelPoint([home[0]-1,home[1],home[2]-1]);runCmd('/tp '+qcIdForMob(rabbit)+' @s');
  const exactLegacy=rabbit.x===P.x&&rabbit.y===P.y&&rabbit.z===P.z;
  const hints=qcCommandMoreSuggestions('/tp @n[type=armor_s').includes('/tp @n[type=armor_stand]')&&
   qcCommandMoreSuggestions('/kill @e[type=glow_i').includes('/kill @e[type=glow_item_frame]');
  const dropsBefore=drops.length,held=P.inv[31]||0,player=P.hp;
  runCmd('/kill @n[type=glow_item_frame]');
  const glowOnly=!qcFrames.has(glow)&&qcFrames.has(normal)&&!qcFrameMeshes.has(glow);
  runCmd('/kill @n[type=armor_stand]');
  const nearestKilled=[near,far].filter(v=>!qcArmorStands.has(v.key)).length===1;
  runCmd('/kill @e[type=boat]');runCmd('/kill @e[type=minecart]');runCmd('/kill @e');
  const saved=worldPayload();
  return {anchored,standMoved,boatMoved,occupied,cartMoved,cartTurn,followsRail,exactRail,boatTurn,exactBoat,mobTurn,exactMob,exactLegacy,hints,glowOnly,nearestKilled,
   clean:qcFrames.size===0&&qcFrameMeshes.size===0&&qcArmorStands.size===0&&qcBoats.length===0&&qcTransportCarts.size===0,
   noDup:drops.length===0&&dropsBefore===0&&(P.inv[31]||0)===held&&P.hp===player,
   saved:saved.qcFrames.length===0&&saved.qcTransport.c.length===0&&qcStandRows().length===0};
 });
 assert.deepEqual(fixtures,{anchored:true,standMoved:true,boatMoved:true,occupied:true,cartMoved:true,cartTurn:true,followsRail:true,exactRail:true,boatTurn:true,exactBoat:true,mobTurn:true,exactMob:true,exactLegacy:true,hints:true,glowOnly:true,nearestKilled:true,clean:true,noDup:true,saved:true});
 console.log('PASS @n selects nearest; equipped stand and boat rider move intact; free rails required; no duplicate items, frame meshes or stale saved entries');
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
 const standKey=await host(()=>{
  const x=Math.floor(P.x),y=Math.floor(P.y),z=Math.floor(P.z);
  const s=qcStandCreate([x+5.5,y,z+6.5],.5);s.slots[5]=[31,null,false];qcStandSync(s);
  const a=[x+6,y,z],k=idx(...a),face=5,row={k,face,item:31,wear:[],glow:false,copied:false};
  setBlock(...a,3);qcFrames.set(k*6+face,row);qcFrameRender(k*6+face,row);
  return s.key;
 });
 await poll(()=>guest('qcArmorStands.has('+standKey+')&&qcFrames.size===1'));
 const standBefore=await guest('qcArmorStands.get('+standKey+').p');
 await guest('P.yaw=.77');
 await poll(()=>host("Math.abs(qc15Room.accounts.get(qc15Roster.find(p=>p.nick==='KillGuest').id).p[3]-.77)<.001"));
 await command(host,'/tp @n[type=armor_stand] KillGuest');
 await poll(()=>guest('JSON.stringify(qcArmorStands.get('+standKey+')?.p)!=='+JSON.stringify(JSON.stringify(standBefore))));
 const replicated=await guest('(()=>{const s=qcArmorStands.get('+standKey+');return !!s.gear[5]&&Math.hypot(s.p[0]-P.x,s.p[1]-P.y,s.p[2]-P.z)<.02&&Math.abs(s.yaw-.77)<.001&&s.mesh.rotation.y===s.yaw})()');
 assert(replicated);
 await command(host,'/kill @e[type=armor_stand]');await command(host,'/kill @e[type=item_frame]');
 await poll(()=>guest('qcArmorStands.size===0&&qcFrames.size===0&&qcFrameMeshes.size===0'));
 console.log('PASS LAN exact-nickname destination for nearest stand, gear intact, then authoritative removal without ghost frame or stand');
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
