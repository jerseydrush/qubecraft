import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode='private';
const relay=process.env.QC_BED_NET_RELAY||'';
const three=process.env.QC_BED_NET_THREE_FILE?await readFile(process.env.QC_BED_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-potion-disk-')):null;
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-potion-chrome-'));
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
 async function page(mobile=false){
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
  if(mobile){
   await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true},sessionId);
   await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3},sessionId);
  }
  await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof THREE==="object" && !!P && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  run.mouse=async type=>{
   const {x,y}=await run("(()=>{const r=document.querySelector('canvas').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
   await cdp('Input.dispatchMouseEvent',{type,x,y,button:'right',buttons:type==='mousePressed'?2:0,clickCount:1},sessionId);
  };
  run.press=(type,touchPoints)=>cdp('Input.dispatchTouchEvent',{type,touchPoints},sessionId);
  run.close=()=>cdp('Target.disposeBrowserContext',{browserContextId});
  run.front=()=>cdp('Page.bringToFront',{},sessionId);
  return run;
 }






 const host=await page();
 await host(async()=>await start(true,null,59104,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}));
 await host(()=>{cfg.captureMouse=false;show(true);for(const id of ['worlds','world-create','qc-profile-screen','qc-language-screen'])$(id).classList.add('hide')});
 const kit=await host(()=>{
  const require=(v,m)=>{if(!v)throw Error(m)};
  const row=QC16_LINGERING_BY_SPLASH.get(6406);
  require(QC16_LINGERING.size===QC_SPLASH_POTIONS.size&&QC16_TIPPED.size===QC_SPLASH_POTIONS.size,'variants missing');
  require(tr().items[row.potion]&&tr().items[row.arrow]&&qcPotionInfo(row.arrow).time<qcPotionInfo(row.potion).time,'missing labels/durations');
  const p=[Math.floor(P.x)+2,Math.floor(P.y),Math.floor(P.z)];
  setBlock(...p,QC_BREWER);
  giveToHotbar(QC_DRAGON_FLASK,1);
  qcBrewPos=p;qcBrewStore()[qcBrewKey(p)]={bottle:row.splash,fuel:1,time:0};
  qcRenderBrew();
  const button=[...$('craft-grid').querySelectorAll('button')].find(b=>b.textContent.includes(tr().items[row.potion])&&b.textContent.includes(tr().items[QC_DRAGON_FLASK]));
  require(button&&!button.disabled,'brewing choice missing');button.click();
  const s=qcBrewStore()[qcBrewKey(p)];
  require(s.time>0&&s.to===row.potion&&!P.inv[QC_DRAGON_FLASK],'brewing did not use breath');
  qcStepBrewing(6.1);require(s.bottle===row.potion,'brew output wrong');
  qcRenderBrew();
  [...$('craft-grid').querySelectorAll('button')].find(b=>b.textContent.includes(tr().items[row.potion])).click();
  require(P.inv[row.potion]===1,'failed to collect lingering potion');
  giveToHotbar(93,8);
  openInv(true,true,p);
  const craft=$('craft-grid').querySelector('[data-qc-craft-output="'+row.arrow+'"]');
  require(craft&&!craft.disabled,'arrow recipe missing');craft.click();
  require(P.inv[row.arrow]===8&&!P.inv[row.potion]&&!P.inv[93],'tipped recipe inventory mismatch');
  qcCloseInventory();show(true);
  giveToHotbar(row.potion,1);
  const slot=hotbar.indexOf(row.potion);if(slot>=0)activeSlot=slot;
  P.pitch=-1.15;qcThrowSplash(row.potion);
  for(let i=0;i<20&&qc16PotionClouds.length===0;i++)qcStepBrewing(.028);
  require(qc16PotionClouds.length===1&&!P.inv[row.potion],'throw did not create cloud or consume bottle');
  const cloud=qc16PotionClouds[0], pos=cloud.mesh.position.clone();
  P.x=pos.x;P.y=pos.y;P.z=pos.z;qcStepBrewing(.1);
  require(P.qcPoison>0&&P.qcPoison<=qcPotionInfo(row.potion).time,'cloud ignored player or applied full duration');
  P.qcPoison=0;qcStepBrewing(.6);require(!P.qcPoison,'cloud reapplied during cooldown');
  qc16TickClouds(21);require(qc16PotionClouds.length===0&&!cloud.mesh.parent,'cloud did not expire/dispose');
  return [row.potion,row.arrow];
 });
 console.log('PASS all potion variants, actual brewing and 8-arrow crafting, thrown cloud, duration, cooldown, disposal');
 const evalWith=(handle,fn,...args)=>handle('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
 await evalWith(host,([potion,arrow])=>{
  const require=(v,m)=>{if(!v)throw Error(m)};
  giveToHotbar(92,1);
  const slot=hotbar.indexOf(92);require(slot>=0,'bow missing on hotbar');activeSlot=slot;
  P.yaw=0;P.pitch=0;P.qcPoison=0;show(true);
  require(qcBowBegin('test'),'tipped-only bow refuses to draw');
  qcBowDraw.started=performance.now()-1000;qcBowRelease('test');
  require(P.inv[arrow]===7&&shots.at(-1)?.arrowId===arrow,'tipped bow did not consume or track selected arrow');
  const shot=shots.at(-1),next=shot.m.position.clone().addScaledVector(shot.v,.009);
  const mob={kind:'pig',hostile:false,x:next.x,y:next.y-.65,z:next.z,hp:10,dead:0,mesh:new THREE.Group()};
  mobs.push(mob);
  updateShots(.012);
  require(mob.hp<10&&mob.qcPotionPoison>0,'actual arrow collision did not apply effect');
  mobs.splice(mobs.indexOf(mob),1);
 },kit);
 console.log('PASS tipped-only Survival bow consumes correct ammo and collision applies poison');

 const bottles=await host(()=>{
  const id=QC_XP_BOTTLE;
  const assert=(v,message)=>{if(!v)throw Error(message)};
  assert(validItem(id)&&!placeable(id)&&qcStackLimit(id)===64,'bottle registry/cap');
  assert(!RECIPES.some(r=>r.out===id)&&QC_BREW_LABELS.some(([b])=>b===id),'bottle crafting or category');
  const icon=document.createElement('canvas');icon.width=icon.height=32;const ctx=icon.getContext('2d');
  assert(qcPaintPotion(ctx,id)&&ctx.getImageData(0,0,32,32).data.some((v,i)=>i%4===3&&v===255),'bottle icon missing');
  const samples=Array.from({length:32},(_,i)=>qcMineshaftLoot([i+5,-8,19],true).find(row=>row?.[0]===id)?.[1]||0);
  assert(samples.some(n=>n>0)&&samples.some(n=>n===0)&&Math.max(...samples)<=4,'bottle loot bounds');
  for(const kind of ['treasure','stronghold','igloo','fortress','bastion']){
   const found=new Set();
   for(let x=2;x<42;x++)for(let z=2;z<20;z++){
    const slots=qcLootSlots(idx(x,12,z),{kind});
    for(const item of slots)if(item)found.add(item[0]);
   }
   assert(found.has(id)&&found.has(QC_SADDLE)&&[...QC_HORSE_ARMOR.keys()].some(a=>found.has(a)),'generated loot missing in '+kind);
  }
  giveToHotbar(id,64);activeSlot=hotbar.indexOf(id);P.pitch=-1.55;
  assert(P.inv[id]===64&&activeSlot>=0,'bottle stack');
  const baseline=qcMobXp;
  const totals=[];
  for(const mode of ['survival','creative']){
   gameMode=mode;
   qcLocalThrowClock.other=-Infinity;const initial=P.inv[id];assert(act(true,false),'throw not handled');
   assert(P.inv[id]===initial-(mode==='survival'?1:0),'wrong bottle consumption');
   for(let i=0;i<60&&qcSplashShots.length;i++)qcStepSplashes(.022);
   assert(!qcSplashShots.length&&qcXpOrbs.length>0,'throw did not break into orbs');
   const total=qcXpOrbs.reduce((a,b)=>a+b.count,0);assert(total>=3&&total<=11,'XP outside inclusive bounds');
   totals.push(total);
   gameMode='survival';
   for(let i=0;i<100&&qcXpOrbs.length;i++)qcStepXp(.022);
   assert(!qcXpOrbs.length&&qcMobXp===baseline+totals.reduce((a,b)=>a+b,0),'orbs were not collected');
  }
  return totals;
 });
 assert(bottles.every(x=>x>=3&&x<=11));
 console.log('PASS stack of 64, no recipe, creative catalogue art, mineshaft loot, actual throw/impact/XP collection, Survival consume and Creative retain');

 await host(()=>{
  const assert=(v,msg)=>{if(!v)throw Error(msg)};
  const full=[QC_WATER_BUCKET,QC_LAVA_BUCKET,QC_PEARL_BUCKET,QC_MILK_BUCKET,QC_WATER_FLASK,QC_PEARL_FLASK,
   QC_DRAGON_FLASK,QC_LAVA_FLASK,QC_HONEY_BOTTLE,...qcCauldronFlaskDyes.keys(),QC_WEAKNESS_POTION,QC_AWKWARD,
   ...QC_STRONG_POTIONS.keys(),...QC_SPLASH_POTIONS.keys(),...QC16_LINGERING.keys()];
  assert(full.every(id=>qcStackLimit(id)===1),'filled containers stack');
  assert([QC_BUCKET,QC_BOTTLE,QC_XP_BOTTLE].every(id=>qcStackLimit(id)===64),'empty container or XP stack cap');
  const original={inv:P.inv,hotbar:hotbar.slice(),activeSlot,stacks:qcStackSave(),hotStacks:qcHotStackRefs.map(q=>q?.slice()||null),qcOffHand:qcOffHand?.slice()||null};
  try{
   P.inv={[QC_WATER_BUCKET]:40,[QC_WATER_FLASK]:5,[QC_BOTTLE]:80};
   hotbar=Array(9).fill(0);hotbar[0]=QC_WATER_BUCKET;activeSlot=0;
   qcLoadStacks({invStacks:[[QC_WATER_BUCKET,[40]],[QC_WATER_FLASK,[5]],[QC_BOTTLE,[16,16,16,16,16]]],hotStacks:[[QC_WATER_BUCKET,0]]});
   assert(qcStackList(QC_WATER_BUCKET).length===40&&qcStackList(QC_WATER_FLASK).length===5,'legacy aggregate inventory lost');
   assert(qcStackList(QC_BOTTLE).reduce((n,q)=>n+q,0)===80&&hotbar[0]===QC_WATER_BUCKET,'legacy empty bottles or hotbar lost');
   assert(qcInventoryUsed()>QC_INVENTORY_CAP&&qcInventoryRoom(QC_WATER_BUCKET)===0&&P.inv[QC_WATER_BUCKET]===40,'legacy over-cap inventory trimmed');
   const oldChest=Array.from({length:27},()=>[QC_WATER_BUCKET,64]);
   const normalized=qcChestArray(oldChest);
   assert(normalized.length===1728&&normalized.every(q=>q[0]===QC_WATER_BUCKET&&q[1]===1)&&qcChestArray(normalized).length===1728,'legacy chest normalization truncated items');
   P.inv={[QC_BUCKET]:3,[QC_BOTTLE]:3};
   hotbar=Array(9).fill(0);hotbar[0]=QC_BUCKET;hotbar[1]=QC_BOTTLE;qcLoadStacks(null);
   activeSlot=0;qcExchangeBucket(QC_BUCKET,QC_WATER_BUCKET,false);
   assert(P.inv[QC_BUCKET]===2&&P.inv[QC_WATER_BUCKET]===1&&hotbar[0]===QC_WATER_BUCKET,'water bucket exchange');
   activeSlot=1;qcExchangeBottle(QC_BOTTLE,QC_WATER_FLASK);
   assert(P.inv[QC_BOTTLE]===2&&P.inv[QC_WATER_FLASK]===1&&hotbar[1]===QC_WATER_FLASK,'water bottle exchange');
   qcExchangeBottle(QC_WATER_FLASK,QC_BOTTLE);
   assert(P.inv[QC_BOTTLE]===3&&!P.inv[QC_WATER_FLASK]&&qcStackList(QC_BOTTLE).join()=== '3','empty bottle not restacked');
  } finally {
   P.inv=original.inv;hotbar=original.hotbar;activeSlot=original.activeSlot;
   qcLoadStacks({invStacks:original.stacks,hotStacks:original.hotStacks,qcOffHand:original.qcOffHand});renderBar();
  }
 });
 console.log('PASS filled buckets and bottles use single slots, empty and XP containers stack, exchanges work, oversized legacy inventory and chests retain all contents');

 const setupThrow=(id,count=4)=>{
  cfg.captureMouse=false;
  const x=Math.floor(P.x),y=Math.floor(P.y),z=Math.floor(P.z);
  setBlock(x,y-1,z,3);setBlock(x,y,z,0);setBlock(x,y+1,z,0);
  Object.assign(P,{x:x+.5,y,z:z+.5,pitch:-1.55,yaw:0});qcLocalThrowClock.other=qcLocalThrowClock.pearl=-Infinity;
  P.inv={};hotbar=Array(9).fill(0);qcLoadStacks(null);activeSlot=0;
  giveToHotbar(id,count);activeSlot=hotbar.indexOf(id);renderBar();
 };
 for(const key of ['84','85','QC_TABLE_EGG','QC_XP_BOTTLE','6406','QC16_LINGERING_BY_SPLASH.get(6406).potion']){
  const id=await host(key);
  await evalWith(host,setupThrow,id,3);
  await host.mouse('mousePressed');
  try{await poll(()=>host('!P.inv['+id+']&&!qcHeldThrow'),7000)}
  catch(error){throw Error('Hold '+key+': '+JSON.stringify(await host("({qty:P.inv["+id+"],hand:hotbar[activeSlot],hold:!!qcHeldThrow,playing,desktop:qcDesktopPointer,mode:gameMode,target:document.elementFromPoint(innerWidth/2,innerHeight/2)?.id,log:qcChatOpen()})")),{cause:error})}
  await host.mouse('mouseReleased');
 }
 await evalWith(host,setupThrow,300,5);
 const pearlStart=await host('performance.now()');
 async function rightTap(handle){await handle.mouse('mousePressed');await handle.mouse('mouseReleased')}
 await rightTap(host);await rightTap(host);
 assert.equal(await host('P.inv[300]'),4);
 assert(await host('performance.now()')-pearlStart<1000,'rapid pearl clicks exceeded test window');
 await pause(1060);
 await rightTap(host);assert.equal(await host('P.inv[300]'),3);
 await host.mouse('mousePressed');await poll(()=>host('P.inv[300]===2'),6000);await host.mouse('mouseReleased');
 await pause(350);assert.equal(await host('P.inv[300]'),2);
 await evalWith(host,setupThrow,84,6);
 await host.mouse('mousePressed');await poll(()=>host('P.inv[84]===5'));
 await host('toggleChat(true,false)');await pause(350);
 assert.equal(await host('P.inv[84]'),5);assert.equal(await host('qcHeldThrow'),null);
 await host('toggleChat(false,false)');await pause(280);assert.equal(await host('P.inv[84]'),5);
 await host.mouse('mouseReleased');
 await evalWith(host,setupThrow,84,6);
 await host.mouse('mousePressed');await poll(()=>host('P.inv[84]===5'));
 await host('activeSlot=1;renderBar()');await pause(320);assert.equal(await host('P.inv[84]'),5);
 await host.mouse('mouseReleased');
 console.log('PASS real right-button hold for potions, XP bottles, snowballs, ice shards and eggs, per-pearl 1s cooldown, chat and stack stop');

 const mobile=await page(true);
 await mobile(async()=>{await start(true,null,59104,'creative',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false});
  show(true);hasStarted=true;for(const id of ['worlds','world-create','qc-profile-screen','qc-language-screen'])$(id).classList.add('hide');
  globalThis.qcTestThrows=0;
  const prev=qcThrowSplash;qcThrowSplash=(...a)=>{if(a[0]===QC_XP_BOTTLE)qcTestThrows++;return prev(...a)};
 });
 const xpId=await mobile('QC_XP_BOTTLE');
 await evalWith(mobile,setupThrow,xpId,4);
 const point=await mobile(()=>{const r=$('place').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
 await mobile.press('touchStart',[point]);
 await poll(()=>mobile('qcTestThrows>=3'),12000);
 await mobile.press('touchEnd',[]);
 const mobileCount=await mobile('qcTestThrows');
 await pause(320);
 assert.equal(await mobile('qcTestThrows'),mobileCount);assert.equal(await mobile('P.inv[QC_XP_BOTTLE]'),4);
 console.log('PASS real mobile Use hold repeats in Creative without consuming, and release stops');
 await mobile.close();

 const guest=await page();
 const open=(h,nick,create,code='')=>evalWith(h,(nick,create,code)=>{
  qc15ShowNet();qc15SetMode('private');qc15Nick.value=nick;qc15Code.value=code;
  qc15PrivateUrl.value=location.origin.replace('http','ws');void qc15ConnectUI(create);
 },nick,create,code);
 const ready=handle=>poll(()=>handle('worldLoaded&&qc15Room?.ready'),90000);
 await host.front();await open(host,'PotionHost',true);await ready(host);
 await guest.front();await open(guest,'PotionGuest',false,await host('qc15Room.code'));await ready(guest);
 await poll(()=>host("qc15Roster.some(p=>p.nick==='PotionGuest'&&p.ready)"));
 await evalWith(host,([potion])=>{
  gamerules.pvp=true;
  const member=qc15Roster.find(p=>p.nick==='PotionGuest'),a=qc15Room.accounts.get(member.id),p=new THREE.Vector3(a.p[0],a.p[1]+.3,a.p[2]);
  qc16StartCloud(p,potion,false,qc15Room.id);
  qc16TickClouds(.1);
 },kit);
 await poll(()=>guest('P.qcPoison>0&&qc16PotionClouds.some(q=>q.visualOnly)'),10000);
 await guest('qcRemoveEffects(P);qc16ClearClouds()');
 await host('qc16ClearClouds()');
 await evalWith(host,([,arrow])=>{
  const pid=qc15Roster.find(p=>p.nick==='PotionGuest').id,a=qc15Room.accounts.get(pid),[x,y,z]=a.p;
  a.qcElixirs=undefined;
  const from=new THREE.Vector3(x-.9,y+.65,z),to=new THREE.Vector3(x+.2,y+.65,z);
  if(!qc15ProjectilePlayerHit({qc15Shooter:qc15Room.id,arrowId:arrow},from,to,1))throw Error('guest arrow sweep missed');
  qc15FlushPvP(qc15Room);
 },kit);
 await poll(()=>guest('P.qcPoison>0&&P.hp<20'),10000);
 console.log('PASS two clients: host-authoritative cloud replication/effect and tipped-arrow PvP damage/effect');
 const fixture=await host(()=>{
  const a=qc15Room.accounts.get(qc15Roster.find(p=>p.nick==='PotionGuest').id),x=Math.floor(P.x),y=Math.floor(P.y),z=Math.floor(P.z)+6;
  setBlock(x,y-1,z,3);setBlock(x,y,z,0);setBlock(x,y+1,z,0);
  a.p=[x+.5,y,z+.5,0,-1.55];a.qcXp=0;a.inv[QC_XP_BOTTLE]=2;a.hotbar[0]=QC_XP_BOTTLE;a.activeSlot=0;
  qc15Send({type:'move',to:a.netId,data:a.p});qc15SendInventory(a.netId,a);
  return qcMobXp;
 });
 await poll(()=>guest('P.inv[QC_XP_BOTTLE]===2&&P.pitch<-.9'));
 await guest('globalThis.testXpFx=0; const xpFx=qcXpBottleFx; qcXpBottleFx=(...p)=>{++testXpFx;xpFx(...p)};act(true,false)');
 await poll(()=>guest('P.inv[QC_XP_BOTTLE]===1&&qcMobXp>=3&&qcMobXp<=11&&testXpFx===1'));
 assert.equal(await host('qcMobXp'),fixture);
 console.log('PASS two clients: guest bottle throw consumes one, replicates impact, awards 3–11 guest XP without crediting host');
 await host(()=>{
  const a=qc15Room.accounts.get(qc15Roster.find(p=>p.nick==='PotionGuest').id);
  a.inv[84]=5;a.hotbar[0]=84;a.activeSlot=0;a.invStacks=null;a.hotStacks=null;qc15SendInventory(a.netId,a);
 });
 await poll(()=>guest('P.inv[84]===5&&hotbar[0]===84'));
 await guest('cfg.captureMouse=false');
 await guest.mouse('mousePressed');
 await poll(()=>guest('P.inv[84]<=2'),12000);
 await guest.mouse('mouseReleased');const heldRemaining=await guest('P.inv[84]||0');
 await pause(400);
 assert(Math.abs(heldRemaining-(await guest('P.inv[84]||0')))<=1,'network throws continued after release');
 console.log('PASS real guest hold sends only authenticated throwable actions and release stops on host');
 const pearlNetwork=await host(()=>{
  const a=qc15Room.accounts.get(qc15Roster.find(p=>p.nick==='PotionGuest').id),x=Math.floor(P.x),y=Math.floor(P.y),z=Math.floor(P.z)+7;
  for(let dx=-1;dx<=1;dx++)for(let dz=-5;dz<=1;dz++){
   setBlock(x+dx,y-1,z+dz,3);
   setBlock(x+dx,y,z+dz,dz===-4?3:0);setBlock(x+dx,y+1,z+dz,dz===-4?3:0);
  }
  a.p=[x+.5,y,z+.5,0,-.12];a.inv[300]=3;a.hotbar[0]=300;a.activeSlot=0;a.invStacks=null;a.hotStacks=null;
  qc15Send({type:'move',to:a.netId,data:a.p});qc15SendInventory(a.netId,a);
  return {host:[P.x,P.z],guestZ:a.p[2]};
 });
 await poll(()=>guest('P.inv[300]===3&&hotbar[activeSlot]===300&&Math.abs(P.pitch+.12)<.02'));
 await rightTap(guest);await rightTap(guest);
 try{await poll(()=>guest('P.inv[300]===2&&P.z<'+(pearlNetwork.guestZ-1.5)),8000)}
 catch(error){
  const g=await guest('({qty:P.inv[300],p:[P.x,P.y,P.z],pitch:P.pitch,slot:hotbar[activeSlot]})');
  const h=await host('(()=>{const a=qc15Room.accounts.get(qc15Roster.find(p=>p.nick==="PotionGuest").id);return {p:[P.x,P.y,P.z],guest:a.p,qty:a.inv[300],clock:a.throwClock?.pearl,pearls:qcPearls.map(q=>q.mesh.position.toArray())}})()');
  throw Error('Peer pearl: '+JSON.stringify({fixture:pearlNetwork,g,h}),{cause:error});
 }
 const currentHost=await host('[P.x,P.z]');
 assert(Math.hypot(currentHost[0]-pearlNetwork.host[0],currentHost[1]-pearlNetwork.host[1])<.7);
 console.log('PASS guest pearl cooldown and authoritative teleport apply to thrower, not host');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
