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
 const fixture=await host(()=>{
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
  mob.qcUndeadWindup=.01;
  const fired=qcUndeadShot(mob,.02,3);
  const damage=qcMobShots.at(-1)?.dmg;
  const setup={p:[mob.x,mob.y,mob.z],drowned:[drowned.x,drowned.y,drowned.z],
   equipment:mob.qcUndeadLoadout,savedDrowned:drowned.qcUndeadLoadout,appearance,fired,damage,defense:qcMitigateDamage(mob,10),
   packet:JSON.parse(JSON.stringify(qc15ActorFrame({counter:0}))).find(x=>x[1]===EGG_ID.get('skeleton')&&x[2]===mob.x)?.[9]};
  window.testMobSave=structuredClone(worldPayload());return setup;
 });
 assert.equal(fixture.equipment.armor.length,4);
 assert(fixture.appearance.pieces>=8&&fixture.appearance.glint>=8);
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
