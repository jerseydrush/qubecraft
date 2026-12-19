import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_LOCATE_NET_MODE||'lan';
const relay=process.env.QC_LOCATE_NET_RELAY||'';
const three=process.env.QC_LOCATE_NET_THREE_FILE?await readFile(process.env.QC_LOCATE_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-locate-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:true});
await game.ready;
game.server.listen(Number(process.env.QC_LOCATE_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-leads-chrome-'));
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
  else if(m.method==='Runtime.exceptionThrown')log.push((m.params.exceptionDetails.url||'inline')+':'+m.params.exceptionDetails.lineNumber+' '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text));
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
  return run;
 }







 const run=await page();
 const report=await run(async()=>{
  if(!await qcEnterWorld([true,null,20267,'survival',{type:'flat',structures:false,allowCheats:true}],'overworld'))throw Error('world load failed: '+JSON.stringify({jsErrors,lead:typeof qcLeadRestore}));
  show(true);hasStarted=true;
  const check=(condition,label)=>{if(!condition)throw Error(label)};
  check(validItem(QC_LEAD)&&JSON.stringify(RECIPES.find(r=>r.out===QC_LEAD)?.req)===JSON.stringify([[QC_STRING,4],[571,1]]),'lead recipe uses four string and a slimeball');
  check(qcMakeItemIcon(QC_LEAD).getContext('2d').getImageData(0,0,32,32).data.some((v,i)=>i%4===3&&v>0),'pixel lead icon');
  const loot=Array.from({length:24},(_,i)=>qcLootSlots(idx(i+5,10,24),{kind:'treasure'}).find(x=>x?.[0]===QC_LEAD)).filter(Boolean);
  check(loot.length>0&&loot.length<24,'lead is optional buried treasure loot');
  const y=findDrySpawn()[1]+2;
  for(let x=12;x<42;x++)for(let z=12;z<42;z++){
   setBlock(x,y-1,z,3,true);for(let k=0;k<3;k++)setBlock(x,y+k,z,0,true);
  }
  const aim=(x,ty,z,pz=z+2.6)=>Object.assign(P,{x,y,z:pz,yaw:0,pitch:Math.atan2(ty-(y+eyeOffset),pz-z),vx:0,vy:0,vz:0,fly:false});
  const pigEgg=EGG_ID.get('pig');check(spawnEggMob(pigEgg,20.5,y,19.5),'spawn pig');
  const pig=mobs.at(-1);
  giveToHotbar(QC_LEAD,2);check(qcSetHotStack(activeSlot,QC_LEAD,0),'hold lead');
  aim(pig.x,pig.y+.52,pig.z);
  check(aimMob(4)===pig&&act(true,false)&&qcLeads.has(pig)&&P.inv[QC_LEAD]===1,'ordinary use leashes pig and consumes one in survival');
  P.z+=4;const old=pig.z;
  for(let i=0;i<20;i++){qcLeadBegin();qcLeadStep(.05)}
  check(pig.z>old+1,'pig follows when leash pulls taut');
  const home=[20,y,24];setBlock(...home,53);
  aim(home[0]+.5,home[1]+.68,home[2]+.5);
  check(ray()?.c.join(',')===home.join(',')&&act(true,false)&&qcLeads.get(pig)?.fence.join(',')===home.join(','),'normal fence click ties pig');
  for(let i=0;i<40;i++){qcLeadBegin();pig.z+=.2;qcLeadStep(.05)}
  check(Math.hypot(pig.x-home[0]-.5,pig.z-home[2]-.5)<4,'a hitched mob stays near its fence');
  const save=structuredClone(worldPayload());check(save.qcLeads.length===1&&save.qcLeads[0].paid,'tether serialization');
  qcLeadRestore(save);check(qcLeads.get(pig)?.fence.join(',')===home.join(','),'restore fence association');
  globalThis.qcLeadSavedFixture=save;
  qcLeadRender(false,0);
  const mesh=qcLeadVisuals[0];check(mesh.visible&&mesh.geometry.attributes.position.count>12&&mesh.geometry.attributes.color.array[0]>0,'3D rope with vertex lighting');
  const frame=qc15ObjectFrame(null);
  check(frame.leads.length===1&&frame.leads[0].length===6,'existing relay object packet carries the rope');
  const ambient=mats[0].color.r;
  let hostLight=0;
  try{
   mats[0].color.r=.4;qcLeadRender(false,200);const dark=mesh.geometry.attributes.color.array[0];
   mats[0].color.r=1;qcLeadRender(false,400);hostLight=mesh.geometry.attributes.color.array[0];
   check(hostLight>dark+.08,'rope responds to world light');
  }finally{mats[0].color.r=ambient}
  setBlock(home[0],home[1],home[2],0);qcLeadStep(.05);
  check(!qcLeads.has(pig)&&drops.some(d=>d.id===QC_LEAD),'breaking fence frees mob and drops lead');
  const boat=qcCreateBoat(33.5,y,19.5,0,QC_BOAT);aim(boat.x,boat.y+.17,boat.z);
  check(qcAimBoat()===boat&&act(true,false)&&qcLeads.get(boat)?.boat&&!P.inv[QC_LEAD],'ordinary use leashes boat and consumes the last lead');
  P.z+=4;const oldBoat=boat.z;for(let i=0;i<20;i++){qcLeadBegin();qcLeadStep(.05)}
  check(boat.z>oldBoat+1,'player tows boat');
  qcRemoveBoat(boat);check(!qcLeads.has(boat)&&drops.filter(d=>d.id===QC_LEAD).length===2,'boat removal releases its lead once');
  qcLeadReceive([frame.leads[0],Array(6).fill(Infinity)]);
  check(qcLeadRemoteRows.length===1,'guest validates received rope data');
  const horse=qcAddMob('horse',[26.5,y,17.5],{hp:26,egg:QC_HORSE_EGG,tame:true,qcSaddle:true});
  check(!!horse&&horse.tame&&horse.qcSaddle,'spawn tamed and saddled horse for leash');
  const beforeHit=[horse.x,horse.y,horse.z],healthBefore=horse.hp;
  aim(horse.x,horse.y+1.05,horse.z);
  check(aimMob(3.5)===horse,'aim at horse for melee');
  act(false,false);
  check(horse.hp<healthBefore&&Math.hypot(horse.qcKnockX,horse.qcKnockZ)>1,'real melee puts knockback on the horse');
  for(let i=0;i<40;i++)updateMobs(.025);
  check(Math.hypot(horse.x-beforeHit[0],horse.z-beforeHit[2])>.35&&Math.hypot(horse.qcKnockX,horse.qcKnockZ)<.09,'horse moves under knockback and impulse expires');
  [horse.x,horse.y,horse.z]=beforeHit;
  horse.mesh.position.set(...beforeHit);
  giveToHotbar(QC_LEAD,1);check(qcSetHotStack(activeSlot,QC_LEAD,0),'hold fresh lead');
  aim(horse.x,horse.y+1.05,horse.z);
  check(aimMob(4)===horse&&act(true,false)&&qcLeads.has(horse)&&!horse.qcMountRider,'real horse interaction attaches lead instead of mounting');
  horse.wander=90;horse.target=null;P.yaw=Math.PI;P.pitch=0;
  const forward=cfg.hotkeys.forward,step=()=>{qcLeadBegin();physics(.025);updateMobs(.025);qcLeadStep(.025)};
  const from=horse.z;
  try{keys[forward]=true;for(let i=0;i<42;i++)step()}finally{delete keys[forward]}
  check(horse.z>from+2.4&&Math.hypot(P.x-horse.x,P.z-horse.z)<4.7,'walking visibly tows a horse in the real simulation');
  gameMode='creative';P.fly=true;
  const baseline=horse.y;
  try{jumping=true;for(let i=0;i<48;i++)step()}finally{jumping=false}
  check(horse.y>baseline+2.4&&qcLeads.has(horse),'creative flight lifts attached horse');
  for(let i=0;i<30;i++)step();
  const midair=horse.y;
  for(let i=0;i<20;i++)step();
  check(Math.abs(horse.y-midair)<.55&&horse.y>baseline+3.9,'horse stays suspended rather than falling between updates');
  const hp=horse.hp;
  try{touchCrouch=true;for(let i=0;i<38;i++)step()}finally{touchCrouch=false}
  check(horse.y<midair-2&&horse.y>baseline-.03,'descending follows lower target without falling through ground');
  P.fly=false;for(let i=0;i<70;i++)step();
  check(horse.hp===hp&&horse.y>baseline-.03&&horse.y<baseline+.18,'controlled landing is gentle and releases support on the ground');
  const wallZ=Math.floor(horse.z)+2,wallX=Math.floor(horse.x);
  for(let xx=wallX-2;xx<=wallX+2;xx++)for(let yy=y;yy<y+4;yy++)setBlock(xx,yy,wallZ,3,true);
  Object.assign(P,{x:horse.x,y,z:wallZ+4,fly:false,vx:0,vy:0,vz:0});
  for(let i=0;i<32;i++)step();
  check(horse.z<wallZ-.39,'horizontal lead stops at walls with horse-sized clearance');
  for(let xx=wallX-2;xx<=wallX+2;xx++)for(let yy=y+1;yy<y+4;yy++)setBlock(xx,yy,wallZ,0,true);
  // A low step should be crossed (keep a broad top under the full body).
  for(let xx=wallX-2;xx<=wallX+2;xx++)for(let zz=wallZ;zz<=wallZ+3;zz++)setBlock(xx,y,zz,3,true);
  P.y=y+1;P.z=wallZ+4.0;let peak=horse.y;
  for(let i=0;i<64;i++){step();peak=Math.max(peak,horse.y)}
  check(horse.z>wallZ+.5&&peak>y+.96,'towed horse climbs a one-block step instead of stalling');
  qcLeadRelease(horse,false);
  // Unlike horses, ordinary pigs have normal fall damage. Confirm the slow
  // landing also works on that path, and separation restores ordinary gravity.
  check(spawnEggMob(pigEgg,30.5,y,18.5),'spawn ordinary pig');
  const flyer=mobs.at(-1);
  giveToHotbar(QC_LEAD,1);check(qcSetHotStack(activeSlot,QC_LEAD,0),'hold lead for second passenger');
  aim(flyer.x,flyer.y+.3,flyer.z);
  check(act(true,false)&&qcLeads.has(flyer),'normal interaction leashes a second mob');
  const xx=Math.floor(flyer.x),zz=Math.floor(flyer.z);
  for(let a=xx-2;a<=xx+2;a++)for(let z=zz-2;z<=zz+3;z++)setBlock(a,y+2,z,3,true);
  P.fly=true;P.y=y+5;
  for(let i=0;i<42;i++)step();
  check(flyer.y<y+1.70,'leash never pulls a mob through a ceiling');
  for(let a=xx-2;a<=xx+2;a++)for(let z=zz-2;z<=zz+3;z++)setBlock(a,y+2,z,0,true);
  P.y=y+7.6;for(let i=0;i<55;i++)step();
  check(flyer.y>y+5.0&&qcLeadControlsAir(flyer),'small mob can also hover on a lead');
  const safe=flyer.hp;P.y=y+1.2;
  for(let i=0;i<78;i++)step();
  check(flyer.y<y+.17&&flyer.hp===safe&&!qcLeadControlsAir(flyer),'ordinary mob lands without normal fall damage');
  P.y=y+5.5;for(let i=0;i<42;i++)step();
  const airborne=flyer.y;qcLeadRelease(flyer,false);
  for(let i=0;i<20;i++)step();
  check(!qcLeadControlsAir(flyer)&&flyer.y<airborne-1,'detaching immediately restores gravity');
  return {loot:loot.length,light:hostLight};
 });
 assert.ok(report.loot&&report.light>0);
 console.log('PASS local horse follows walking and lifts, hovers, lowers, and lands; walls, steps, ceiling, pig landing and detach');
 assert.ok(await run(async()=>{
  if(!await qcEnterWorld([false,qcLeadSavedFixture],'overworld'))throw Error('saved world reload');
  return [...qcLeads].some(([mob,record])=>mobs.includes(mob)&&mob.kind==='pig'&&record.paid&&record.fence.join(',')===qcLeadSavedFixture.qcLeads[0].f.join(','));
 }));
 const host=await page(),guest=await page();
 await host(async()=>await start(true,null,47402,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',structures:false}));
 const connect=(client,name,host,code='')=>client("qc15ShowNet();qc15SetMode('lan');qc15Nick.value="+JSON.stringify(name)+
  ";qc15Code.value="+JSON.stringify(code)+";qc15Direct.value=location.host;void qc15ConnectUI("+host+")");
 await connect(host,'Lead host',true);
 await poll(()=>host("worldLoaded&&qc15Room?.ready"));
 await connect(guest,'Lead guest',false,await host("qc15Room.code"));
 await poll(()=>guest("worldLoaded&&qc15Room?.ready&&playing"));
 await poll(()=>host("qc15Room.accounts.size===1"));
 await host(()=>{
  for(let z=95;z<106;z++)for(let x=100;x<=105;x++)setBlock(x,29,z,3,true);
  globalThis.qcLeadTestBoat=qcCreateBoat(102.5,30,99.5,0,QC_BOAT);
  const account=[...qc15Room.accounts.values()][0];
  account.p=[102.5,30,102.5,0,Math.atan2(.17-1.62,3)];
  account.inv={ [QC_LEAD]:1 };account.invStacks=[[QC_LEAD,[1]]];account.hotbar.fill(0);account.hotbar[0]=QC_LEAD;account.hotStacks=[[QC_LEAD,0]];account.activeSlot=0;
  qc15SendInventory(account.netId,account);qc15Send({type:'move',to:account.netId,data:account.p});
 });
 await poll(()=>guest("P.inv[QC_LEAD]===1&&Math.abs(P.x-102.5)<.08&&Math.abs(P.y-30)<.08&&qcBoats.some(b=>Math.abs(b.z-99.5)<.25)"));
 await guest("P.yaw=0;P.pitch=Math.atan2(30.17-(P.y+eyeOffset),P.z-99.5);qc15Send({type:'pose',p:[P.x,P.y,P.z,P.yaw,P.pitch],held:QC_LEAD},qc15Room)");
 await poll(()=>host(()=>{const a=[...qc15Room.accounts.values()][0];return qc15WithPlayer(a,()=>qcAimBoat()===qcLeadTestBoat&&qcHandItem(false)===QC_LEAD)}));
 await guest("qc15GuardUse('mouse')");
 await poll(()=>host("qcLeads.has(qcLeadTestBoat)&&qcLeads.get(qcLeadTestBoat).owner===Array.from(qc15Room.accounts.keys())[0]&&!Array.from(qc15Room.accounts.values())[0]?.inv[QC_LEAD]")).catch(async error=>{
  const state=await host(()=>{const a=[...qc15Room.accounts.values()][0],b=qcLeadTestBoat;return {pose:a.p,id:a.netId,hp:a.hp,inventory:a.inv,boat:[b.x,b.y,b.z],action:a.lastAction,leads:qcLeadFrame(),seats:b.seats.map(s=>s?.netId??null)}});
  throw Error(error.message+': '+JSON.stringify(state));
 });
 await poll(()=>guest("qcLeadRemoteRows.length===1&&qcLeadVisuals[0]?.visible&&!P.inv[QC_LEAD]&&!qcRidingBoat"));
 console.log('PASS real LAN guest leashes a boat through normal use rather than mounting, spends the item and renders the host-owned rope');
 await host(()=>{
  qcLeadRelease(qcLeadTestBoat,false);
  for(let x=106;x<111;x++)for(let z=96;z<107;z++)setBlock(x,29,z,3,true);
  const a=[...qc15Room.accounts.values()][0];
  const horse=qcAddMob('horse',[108.5,30,98.5],{hp:26,egg:QC_HORSE_EGG});
  if(!horse)throw Error('LAN horse does not spawn');
  horse.wander=90;horse.target=null;globalThis.qcLeadTestHorse=horse;
  a.mode='creative';a.p=[108.5,30,101.2,0,Math.atan2(31.07-31.62,2.7)];
  a.inv={ [QC_LEAD]:1 };a.invStacks=[[QC_LEAD,[1]]];a.hotbar.fill(0);a.hotbar[0]=QC_LEAD;a.hotStacks=[[QC_LEAD,0]];a.activeSlot=0;
  qc15SendInventory(a.netId,a);qc15Send({type:'move',to:a.netId,data:a.p});
 });
 await poll(()=>guest("gameMode==='creative'&&P.inv[QC_LEAD]===1&&Math.abs(P.x-108.5)<.08&&mobs.some(m=>m.kind==='horse'&&Math.abs(m.x-108.5)<.12)"));
 await guest("P.yaw=0;P.pitch=Math.atan2(31.07-(P.y+eyeOffset),P.z-98.5);qc15Send({type:'pose',p:[P.x,P.y,P.z,P.yaw,P.pitch],held:QC_LEAD},qc15Room)");
 await poll(()=>host(()=>{const a=[...qc15Room.accounts.values()][0];return qc15WithPlayer(a,()=>aimMob(4)===qcLeadTestHorse&&qcHandItem(false)===QC_LEAD)}));
 await guest("qc15GuardUse('mouse')");
 await poll(()=>host("qcLeads.get(qcLeadTestHorse)?.owner===Array.from(qc15Room.accounts.keys())[0]"));
 try{
  await guest("P.fly=true;keys[cfg.hotkeys.jump]=true");
  await poll(()=>host("qcLeadTestHorse.y>32.3&&qcLeadControlsAir(qcLeadTestHorse)"),12000);
 }finally{await guest("delete keys[cfg.hotkeys.jump]")}
 await poll(()=>guest("mobs.some(m=>m.kind==='horse'&&Math.abs(m.x-108.5)<.18&&m.y>32.3)"));
 console.log('PASS real Creative LAN guest lifts a horse; host infers sustained flight from accepted poses and guest receives the raised horse');
 assert.deepEqual(log,[]);
 console.log('PASS lead recipe, loot and pixel art; real mob/boat interactions, towing, fence restraint, save restore, break refunds and lit relay rope');
} finally {
 ws?.close();child.kill();await game.close();
 if(root.startsWith(join(tmpdir(),'qubecraft-leads-chrome-')))await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
