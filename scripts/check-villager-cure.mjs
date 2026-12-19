import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:false}),page=await readFile(new URL('../index.html',import.meta.url),'utf8');
const fixture=page.replace(/<script src="https:\/\/telegram.org\/js\/telegram-web-app.js"><\/script>/,
 '<script>window.Telegram={WebApp:{initData:"fixture=1",platform:"android",safeAreaInset:{top:23,left:6,bottom:15,right:7},contentSafeAreaInset:{top:8,left:0,bottom:0,right:0},onEvent(){},ready(){},expand(){}}};</script>');
const request=game.server.listeners('request')[0];
game.server.removeListener('request',request);
game.server.on('request',(req,res)=>req.url==='/?village-trade-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?village-trade-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-village-trade-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Village trade fixture timed out: '+log.join('\n'));
}
try{
 const [port,path]=(await poll(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);await once(ws,'open');
 let i=0;const requests=new Map();
 function cdp(method,params={},sessionId){const id=++i;return new Promise((resolve,reject)=>{requests.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));})}
 ws.on('message',raw=>{
  const m=JSON.parse(raw),waiting=requests.get(m.id);
  if(waiting){requests.delete(m.id);if(m.error)waiting.reject(Error(m.error.message));else waiting.resolve(m.result)}
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 });
 const {targetInfos}=await cdp('Target.getTargets');
 const {sessionId}=await cdp('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true});
 await cdp('Runtime.enable',{},sessionId);
 async function run(expression){
  const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
  return result.result.value;
 }
 async function viewport(width,height){
  await cdp('Emulation.setDeviceMetricsOverride',{mobile:true,width,height,deviceScaleFactor:1.25,screenOrientation:{type:width>height?'landscapePrimary':'portraitPrimary',angle:width>height?90:0}},sessionId);
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:true},sessionId);
  await pause(220);
 }

 await viewport(390,820);
 await cdp('Page.navigate',{url},sessionId);
 await poll(()=>run('typeof qcVillageEgg==="function" && typeof qcOpenVillageTrade==="function" && typeof qc15NetTick==="function"'));
 assert(await run("qcEnterWorld([true,null,18631,'survival',{type:'flat',structures:false,biome:'Plains',difficulty:'normal',allowCheats:true}],'overworld').then(ok=>{if(ok)show(true);return ok;})"));
 const registry=await run(`(()=>{
  const ids=[QC_VILLAGER_EGG,QC_ZOMBIE_VILLAGER_EGG],stairs=Array.from({length:8},(_,i)=>9004+i);
  const forms=[9001,9002,9003,...stairs,9012];
  const registryOK=ids.every(id=>EGGS.has(id)&&!T[id]&&matchCreativeItem(id,'villager spawn egg'))&&
   forms.every(id=>!EGGS.has(id)&&T[id].every(tile=>tile===qcSmoothTile))&&
   stairs.every(id=>qcStairs.get(id)?.block===9001)&&
   matchCreativeItem(9004,'smooth stone stairs')&&matchCreativeItem(9002,'smooth stone slab');
  const categories={
   block:Object.keys(T).map(Number), egg:[...EGGS.keys()], tool:[...QC_TOOL_BY_ID.keys()],
   armor:[...QC_GEAR_ARMOR.keys()], enchantment:[...QC_ENCHANT_BOOKS.keys()],
   potion:[...new Set(QC_BREW_LABELS.map(row=>row[0]).filter(id=>qcPotionInfo(id)||id===QC_AWKWARD))]
  };
  const seen=new Map(),otherCollisions=[];
  for(const [kind,values] of Object.entries(categories))for(const id of values){
   if(seen.has(id)){
    // A carved pumpkin is intentionally both a placeable block and headgear.
    if(!(id===QC_CARVED_PUMPKIN&&seen.get(id)==='block'&&kind==='armor'))otherCollisions.push([id,seen.get(id),kind]);
   }else seen.set(id,kind);
  }
  const eggMapping=[...EGGS].every(([id,row])=>EGG_ID.get(row[0])===id)&&
   [...EGG_ID].every(([kind,id])=>EGGS.get(id)?.[0]===kind);
  gameMode='creative';
  openInv(false);
  const search=document.getElementById('inv-search');search.value='villager spawn egg';search.dispatchEvent(new Event('input'));
  const results=[...document.querySelectorAll('#inv-grid [data-qc-inv-item]')].map(node=>Number(node.dataset.qcInvItem));
  qcCloseInventory();gameMode='survival';
  return {registryOK,results,ids,otherCollisions,eggMapping};
 })()`);
 assert(registry.registryOK&&registry.eggMapping&&!registry.otherCollisions.length,JSON.stringify(registry));
 assert.deepEqual(registry.results.sort((a,b)=>a-b),registry.ids);
 console.log('PASS creative search shows two distinct villager eggs; all eight saved stair IDs and both slabs remain blocks',registry);
 const footing=await run(`(()=>{
  const before={x:P.x,y:P.y,z:P.z,yaw:P.yaw,pitch:P.pitch},itemBefore=hotbar[activeSlot],modeBefore=gameMode;
  const x=Math.floor(P.x)+3,z=Math.floor(P.z)+2,y=Math.floor(P.y)+4,results=[];
  gameMode='creative';
  try{
   for(const [offset,block,expected] of [[0,9002,y-.5],[2,3,y]]){
    const at=x+offset;
    setBlock(at,y-1,z,block,true);
    Object.assign(P,{x:at+.5,y:y+3,z:z+.5,yaw:0,pitch:-1.55});
    hotbar[activeSlot]=QC_VILLAGER_EGG;
    const count=mobs.length;
    act(true,false);
    const m=mobs.length===count+1?mobs.at(-1):null;
    if(!m||m.kind!=='villager')throw Error('Village egg was not placed by the normal use action');
    m.cooldown=99;m.qcVillageBedWait=99;
    for(let i=0;i<30;i++)qcUpdateVillager(m,.05);
    results.push({terrain:block,y:m.y,expected,meshY:m.mesh.position.y,vy:m.vy});
    disposeMesh(m.mesh);mobs.splice(mobs.indexOf(m),1);
    setBlock(at,y-1,z,0,true);
   }
  }finally{hotbar[activeSlot]=itemBefore;Object.assign(P,before);gameMode=modeBefore}
  return results;
 })()`);
 assert(footing.every(({y,expected,meshY,vy})=>y===expected&&meshY===expected&&vy===0),JSON.stringify(footing));
 console.log('PASS using a villager spawn egg settles feet and model flush on bottom slabs and full blocks');
 const placement=await run(`(()=>{
  const before={x:P.x,y:P.y,z:P.z,yaw:P.yaw,pitch:P.pitch},itemBefore=hotbar[activeSlot];
  const x=Math.floor(P.x)+2,y=Math.floor(P.y)+4,z=Math.floor(P.z),beforeMobs=mobs.length;
  setBlock(x,y-1,z,3,true);
  Object.assign(P,{x:x+.5,y:y+3,z:z+.5,yaw:0,pitch:-1.55});
  gameMode='creative';
  const blocks=[];
  try{
   for(const id of [9010,9011,9002]){
    hotbar[activeSlot]=canonical(id);
    act(true,false);
    blocks.push(get(x,y,z));
    setBlock(x,y,z,0,true);
   }
  }finally{
   hotbar[activeSlot]=itemBefore;Object.assign(P,before);gameMode='survival';
  }
  return {stairs:blocks.slice(0,2).every(id=>qcStairs.get(id)?.block===9001),slab:SLAB_VARIANTS.get(blocks[2])?.block===9001,noNewMobs:mobs.length===beforeMobs,blocks};
 })()`);
 assert(placement.stairs&&placement.slab&&placement.noNewMobs,JSON.stringify(placement));
 console.log('PASS real right-click places affected stair variants and a smooth slab without spawning mobs');

 const flow=await run(`(()=>{
  const p=[Math.floor(P.x)+3.5,Math.floor(P.y),Math.floor(P.z)+.5];
  const rng=Math.random;let regular,nitwit,zombie;
  try{
   Math.random=()=>.6;
   if(!spawnEggMob(QC_VILLAGER_EGG,...p))throw Error('villager egg');
   regular=mobs.at(-1);
   Math.random=()=>.02;
   if(!spawnEggMob(QC_VILLAGER_EGG,p[0]+2,p[1],p[2]))throw Error('nitwit egg');
   nitwit=mobs.at(-1);
  }finally{Math.random=rng}
  if(!spawnEggMob(QC_ZOMBIE_VILLAGER_EGG,p[0]+4,p[1],p[2]))throw Error('zombie egg');
  zombie=mobs.at(-1);
  const initial=[regular.qcProfession,nitwit.qcProfession,zombie.kind];
  setBlock(Math.floor(regular.x),p[1],Math.floor(regular.z)+1,QC_COMPOSTER);
  regular.qcVillagerJobWait=-1;nitwit.qcVillagerJobWait=-1;
  const night=isNight;isNight=false;
  try{qcUpdateVillager(regular,.02);qcUpdateVillager(nitwit,.02)}finally{isNight=night}
  giveToHotbar(QC_GOLD_APPLE,1,undefined,false);hotbar[activeSlot]=QC_GOLD_APPLE;qcSyncHotStacks();
  const rejected=!qcTryCureZombieVillager(zombie,QC_GOLD_APPLE)&&P.inv[QC_GOLD_APPLE]===1;
  qcSplashImpact(new THREE.Vector3(zombie.x,zombie.y+.9,zombie.z),QC_WEAKNESS_SPLASH,zombie);
  const weakened=qcEffectTime(zombie,'weakness')>0;
  const started=qcTryCureZombieVillager(zombie,QC_GOLD_APPLE),duration=zombie.qcCureAt-Date.now();
  const consumed=!P.inv[QC_GOLD_APPLE],id=zombie.qcVillageId;
  window.fixtureZombie=JSON.parse(JSON.stringify(worldPayload()));window.fixtureZombieId=id;
  return {initial,regular:regular.qcProfession,nitwit:nitwit.qcProfession,rejected,weakened,started,consumed,duration};
 })()`);
 assert.deepEqual(flow.initial,['unemployed','nitwit','zombie-villager']);
 assert.deepEqual([flow.regular,flow.nitwit],['farmer','nitwit']);
 assert(flow.rejected&&flow.weakened&&flow.started&&flow.consumed&&flow.duration>11000,JSON.stringify(flow));
 console.log('PASS eggs select ordinary/nitwit, jobs only for eligible residents, splash Weakness and one-apple cure');
 const restored=await run(`(async()=>{
  if(!await qcEnterWorld([false,window.fixtureZombie],'overworld'))return false;
  const m=mobs.find(m=>m.qcVillageId===window.fixtureZombieId);
  if(!m||m.kind!=='zombie-villager'||m.qcCureAt<=Date.now())return false;
  m.qcCureAt=Date.now()-1;
  qcStepZombieVillageCure(m,.02);
  const saved=JSON.parse(JSON.stringify(worldPayload()));
  if(m.kind!=='villager'||!m.qcCured||qcEffectTime(m,'weakness')!==0)return false;
  if(!await qcEnterWorld([false,saved],'overworld'))return false;
  const cured=mobs.find(m=>m.qcVillageId===window.fixtureZombieId);
  return cured?.kind==='villager'&&cured.qcCured===true&&mobs.filter(m=>m.qcVillageId===window.fixtureZombieId).length===1;
 })()`);
 assert(restored);
 console.log('PASS in-progress cure and permanent discount entitlement survive reload with stable resident ID');
 assert.deepEqual(log,[]);
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}