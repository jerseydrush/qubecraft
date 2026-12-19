import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:true});
game.server.listen(0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state: '+log.join('\n'));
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
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')log.push(m.params.args.map(a=>a.description||a.value||'').join(' '));
 });
 async function page(){
  const {browserContextId}=await cdp('Target.createBrowserContext');
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);
  await cdp('Page.enable',{},sessionId);
  await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});Object.defineProperty(navigator,'deviceMemory',{get:()=>2});`},sessionId);
  const run=async expression=>{
   if(typeof expression==='function')expression='('+expression.toString()+')()';
   const m=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
   if(m.exceptionDetails)throw Error([m.exceptionDetails.exception?.description||m.exceptionDetails.text,...log].join("\n"));
   return m.result.value;
  };
  await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  return run;
 }

 const host=await page();
 assert(await host("typeof qcUndeadLoadMobGear==='function'&&typeof QCMobGear.roll==='function'"));
 const entered=await host(async()=>{
  const okay=await qcEnterWorld([true,null,860241,'survival',{type:'flat',difficulty:'hard',structures:false},null],'overworld');
  show(true);return {okay,worldLoaded,playing,dead:qcHardcoreDead,hp:P.hp,hidden:document.hidden};
 });
 assert(entered.okay,JSON.stringify(entered)+' '+log.join('\n'));
 await poll(()=>host("worldLoaded&&!qcWorldLoading&&playing"));
 const clearance=await host(()=>{
  const egg=EGG_ID.get('zombie'),spawnY=Math.floor(P.y),z=Math.floor(P.z)+.5;
  const nearX=Math.floor(P.x)+2.5,farX=Math.floor(P.x)+13.5;
  const previous=[qc15Room,qc15Roster];
  const attempt=(x,natural,spawner=false)=>{
   const ok=spawnEggMob(egg,x,spawnY,z,null,natural,null,spawner);
   if(ok){const entity=mobs.pop();disposeMesh(entity.mesh)}
   return ok;
  };
  try{
   const nearby=attempt(nearX,true),ordinary=attempt(nearX,false),spawner=attempt(nearX,true,true),distant=attempt(farX,true);
   qc15Room={id:'host',host:true,accounts:new Map([['guest',{p:[farX,spawnY,z]}]])};
   qc15Roster=[{id:'host',ready:true},{id:'guest',ready:true}];
   const nearGuest=attempt(farX,true);
   qc15Roster[1].ready=false;
   const awayGuest=attempt(farX,true);
   return {nearby,ordinary,spawner,distant,nearGuest,awayGuest};
  }finally{[qc15Room,qc15Roster]=previous}
 });
 assert.deepEqual(clearance,{nearby:false,ordinary:true,spawner:true,distant:true,nearGuest:false,awayGuest:true});
 console.log('PASS natural spawn minimum distance for host and ready guests; manual eggs and spawner exempt');
 const fixture=await host(()=>{
  if (document.documentElement.dataset.qcQuality!=='low') throw Error('Low quality profile not active: '+[navigator.hardwareConcurrency,navigator.deviceMemory,qcQualityProfile?.name].join('/'));
  function readWeaponGlint(model){
   if(!model)throw Error('Missing visible hand weapon');
   const stage=new THREE.Scene(),weapon=model.clone(true),side=new THREE.OrthographicCamera(-.75,.75,.75,-.75,.1,10);
   weapon.position.set(0,0,0);weapon.rotation.set(0,0,0);weapon.scale.setScalar(1);
   stage.add(weapon);side.position.set(1.2,1.7,2.4);side.lookAt(0,0,0);
   const target=new THREE.WebGLRenderTarget(96,96),previous=renderer.getRenderTarget(),phase=qcGearGlintPhase.value;
   const first=new Uint8Array(96*96*4),second=new Uint8Array(first.length);
   try{
    renderer.setRenderTarget(target);
    qcGearGlintPhase.value=.1;renderer.render(stage,side);renderer.readRenderTargetPixels(target,0,0,96,96,first);
    qcGearGlintPhase.value=2.9;renderer.render(stage,side);renderer.readRenderTargetPixels(target,0,0,96,96,second);
    let changed=0;for(let i=0;i<first.length;i+=4)if(first[i]!==second[i]||first[i+1]!==second[i+1]||first[i+2]!==second[i+2])changed++;
    const meshes=[];weapon.traverse(part=>{if(part.isMesh)meshes.push(part)});
    return {changed,draws:renderer.info.render.calls,leaves:weapon.children.length,complete:meshes.length>0&&meshes.every(p=>qcGearGlintMaterials.has(p.material))};
   }finally{qcGearGlintPhase.value=phase;renderer.setRenderTarget(previous);target.dispose()}
  }
  const locate=()=>[Math.floor(P.x)+3.5,Math.floor(P.y),Math.floor(P.z)+.5];
  const rng=Math.random;let mob,drowned;
  try{
   Math.random=()=>.01;
   if(!spawnEggMob(EGG_ID.get('skeleton'),...locate()))throw Error('Cannot spawn skeleton');
   mob=mobs.at(-1);
   const saveDrowned={qcHasTrident:true,qcUndeadLoadout:{armor:[[65,{r:25,e:{protection:2}}]],weapon:[QC_TRIDENT,{r:70,e:{loyalty:2}}]}};
   const dp=locate();dp[0]+=2;
   if(!spawnEggMob(QC_DROWNED_EGG,...dp,saveDrowned))throw Error('Cannot load drowned');
   drowned=mobs.at(-1);
  }finally{Math.random=rng}
  const appearance={pieces:0,glint:0};
  mob.mesh.traverse(part=>{if(part.userData.qcUndeadArmor)appearance.pieces++;if(part.material&&qcGearGlintMaterials.has(part.material))appearance.glint++});
  const bow=readWeaponGlint(mob.qcUndeadGear),trident=readWeaponGlint(drowned.qcUndeadGear);
  const packetRows=JSON.parse(JSON.stringify(qc15ActorFrame({counter:0})));
  qc15ApplyActors(packetRows.filter(row=>row[1]===EGG_ID.get('skeleton')||row[1]===QC_DROWNED_EGG));
  const remoteWeapons=[...qc15ActorModels.values()].map(actor=>readWeaponGlint(actor.qcUndeadGear));
  qc15ApplyActors([]);
  const plain=qcHeldBow();
  const plainBow=readWeaponGlint(plain);disposeMesh(plain);
  mob.qcUndeadWindup=.01;
  const fired=qcUndeadShot(mob,.02,3);
  const damage=qcMobShots.at(-1)?.dmg;
  const setup={p:[mob.x,mob.y,mob.z],drowned:[drowned.x,drowned.y,drowned.z],
   equipment:mob.qcUndeadLoadout,savedDrowned:drowned.qcUndeadLoadout,appearance,fired,damage,defense:qcMitigateDamage(mob,10),
   bow,trident,plainBow,remoteWeapons,packet:packetRows.find(x=>x[1]===EGG_ID.get('skeleton')&&x[2]===mob.x)?.[9]};
  window.testMobSave=structuredClone(worldPayload());return setup;
 });
 assert.equal(fixture.equipment.armor.length,4);
 assert(fixture.appearance.pieces>=8&&fixture.appearance.glint>=8);
 assert.equal(fixture.remoteWeapons.length,2);
 for(const weapon of [fixture.bow,fixture.trident,...fixture.remoteWeapons]){
  assert(weapon.complete&&weapon.changed>10,JSON.stringify(weapon));
  assert(weapon.draws<=weapon.leaves,'No overlay draw calls for weapon glint');
 }
 assert.equal(fixture.plainBow.changed,0);
 assert.equal(fixture.plainBow.complete,false);
 console.log('PASS low-profile bow/trident WebGL pixel animation, plain negative control, remote actor decode (no extra overlay draw)');
 assert(fixture.fired&&fixture.damage>3.5);
 assert(fixture.defense<10);
 assert.deepEqual(fixture.packet,fixture.equipment);
 console.log('PASS live gear generation, armor/glint and combat, /ws actor payload');
 const restored=await host(async()=>{
  await qcEnterWorld([false,window.testMobSave],'overworld');
  const m=mobs.find(x=>x.kind==='skeleton'&&x.qcUndeadLoadout?.armor.length===4);
  const d=mobs.find(x=>x.kind==='zombie'&&qcIsDrowned(x)&&x.qcUndeadLoadout?.weapon?.[1]?.e?.loyalty);
  const [id,wear]=m.qcUndeadLoadout.weapon,rng=Math.random;
  try{Math.random=()=>0;m.dead=.45;updateMobs(.5)}finally{Math.random=rng}
  const drop=drops.find(x=>x.id===id&&x.wear?.[0]?.r===wear.r);
  if(!drop)throw Error('Missing worn enchanted bow drop');
  giveToHotbar(id,1,drop.wear);
  return {drowned:d.qcUndeadLoadout,drop:drop.wear[0],inv:qcInvWear[id][0],save:worldPayload().invWear[id][0]};
 });
 assert.deepEqual(restored.drowned,fixture.savedDrowned);
 const wear=fixture.equipment.weapon[1];
 for(const row of [restored.drop,restored.inv,restored.save])assert.deepEqual(row,wear);
 console.log('PASS loadout and exact drop/inventory enchantments and wear round-trip');
 assert.deepEqual(log,[]);
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
