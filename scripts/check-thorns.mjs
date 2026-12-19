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
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:false});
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-thorns-chrome-'));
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
  await poll(()=>run('typeof THREE==="object" && !!P && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  return run;
 }







 const run=await page();
 const dungeon=await run(async()=>{
  for(const seed of [41853,69,20261,47402]){
   if(!await qcEnterWorld([true,null,seed,'survival',{type:'biome',biome:'Plains',difficulty:'normal',structures:true,allowCheats:true}],'overworld'))throw Error('generated world');
   const chests=[...qcGeneratedLoot].filter(([,chest])=>chest.kind==='treasure');
   const thorn=chests.find(([key])=>qcChestAt(key).some(slot=>QC_THORNS_BOOKS.includes(slot?.[0])));
   if(thorn&&qcLocateStructurePoints('treasure_room').length>0)return {seed,chests:chests.length};
  }
  return null;
 });
 assert.ok(dungeon?.chests);
 console.log('PASS Thorns book in a real generated dungeon chest on seed '+dungeon.seed);
 const result=await run(async()=>{
  const check=(ok,label)=>{if(!ok)throw Error(label)};
  check(await qcEnterWorld([true,null,84523,'survival',{type:'flat',structures:false,allowCheats:true}],'overworld'),'combat fixture');
  show(true);hasStarted=true;gamerules.doMobSpawning=false;
  check(QC_THORNS_BOOKS.map(id=>QC_ENCHANT_BOOKS.get(id).n).join(',')==='1,2,3','three stable enchantment book tiers');
  const counts=new Map();
  for(let a=0;a<220;a++){
   const i=idx(10+a%(N-20),10+a%21,12+(a*13)%(N-24));
   for(const row of qcLootSlots(i,{kind:'treasure'})){
    const n=QC_ENCHANT_BOOKS.get(row?.[0]);
    if(n?.key==='thorns')counts.set(n.n,1+(counts.get(n.n)||0));
   }
  }
  check(counts.size===3&&counts.get(1)>counts.get(3),'all three loot tiers, rarer high-level books');
  const id=66,book=QC_THORNS_BOOKS[2],max=qcGearMax(id),sword=QC_TOOL_IDS.sword[2];
  check(qcFindCommandEnchant('thorns')==='thorns'&&qcFindCommandEnchant('\u0428\u0438\u043f\u044b')==='thorns'&&qcEnchantCommandCompletions('/enchant thorns ').includes('/enchant thorns 3'),'localized command name and previews');
  giveToHotbar(id,1);giveToHotbar(book,1);giveToHotbar(sword,1);qcMobXp=40;
  check(qcCanEnchant(id,book,0)&&!qcCanEnchant(sword,book,0)&&qcEnchantAtAnvil(id,book,0)&&qcEnchantLevel(id,'thorns',0)===3&&!P.inv[book],'combine real armor and book in anvil compatibility path');
  check(qcArmorEquip(id,false,0)&&qcWornEnchant(1,'thorns')===3,'equip and retain enchantment metadata');
  cfg.lang='ru';check(qcEnchantLabel('thorns',3)==='\u0428\u0438\u043f\u044b III','localized equipped effect');cfg.lang='en';
  const from=Math.ceil(P.y)+3,x=30,z=30;
  for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++){setBlock(x+dx,from-1,z+dz,3,true);for(let dy=0;dy<4;dy++)setBlock(x+dx,from+dy,z+dz,0,true)}
  Object.assign(P,{x:x+.50,y:from,z:z+.50,vx:0,vy:0,vz:0,fly:false,hp:20});
  const egg=EGG_ID.get('zombie');
  check(!!egg&&spawnEggMob(egg,x+.50,from,z+1.46),'spawn real hostile zombie');
  const zombie=mobs.at(-1);zombie.cd=0;
  const rng=Math.random,withRandom=(n,callback)=>{Math.random=()=>n;try{return callback()}finally{Math.random=rng}};
  const hp=zombie.hp,armor=qcWearValue(id,qcArmorWear[id]);
  withRandom(0,()=>updateMobs(.025));
  check(zombie.hp===hp-1&&P.hp<20&&qcWearValue(id,qcArmorWear[id])===armor-3,'ordinary zombie AI attack reflects once and consumes only extra Thorns durability');
  const untouched=zombie.hp;
  withRandom(0,()=>damagePlayer(1,true,null,'fall'));
  withRandom(0,()=>damagePlayer(1,true,null,'burn',zombie));
  const player={kind:'zombie',hostile:true,hp:20};
  withRandom(0,()=>damagePlayer(1,true,null,'attack',player));
  check(zombie.hp===untouched&&player.hp===20,'fall, fire and non-world/PvP actor cannot reflect or recurse');
  const plain={r:max,e:{thorns:1}};
  qcArmorWear[id]=plain;
  withRandom(.2,()=>damagePlayer(1,true,zombie));
  check(zombie.hp===untouched,'Thorns I fails at twenty percent');
  qcArmorWear[id]={r:max,e:{thorns:2}};
  withRandom(.2,()=>damagePlayer(1,true,zombie));
  check(zombie.hp===untouched-1,'Thorns II procs at twenty percent');
  qcArmorWear[id]={r:max,e:{thorns:255}};
  const hp2=zombie.hp;
  withRandom(.9,()=>damagePlayer(1,true,zombie));
  check(zombie.hp===hp2,'command levels above III do not raise proc cap');
  const boots=68;
  P.armor[boots]=1;qcArmorWear[boots]={r:qcGearMax(boots),e:{thorns:3}};
  withRandom(.44,()=>damagePlayer(1,true,zombie));
  check(zombie.hp===hp2-2&&qcWearValue(boots,qcArmorWear[boots])===qcGearMax(boots),'multiple pieces only pay once and do not stack damage');
  check(worldPayload().armorWear[id].e.thorns===255,'equipped metadata is serialized in its existing armor save field');
  const saved=structuredClone(worldPayload());
  check(await qcEnterWorld([false,saved],'overworld')&&qcWornEnchant(1,'thorns')===255&&qcWornEnchant(3,'thorns')===3,'Thorns saves and restores on worn gear');
  return true;
 });
 assert.equal(result,true);assert.deepEqual(log,[]);
 console.log('PASS three tiers, localizations, anvil/commands, real attack reflect, armor wear, environment/PvP rejection, cap and saved armor');
} finally {
 ws?.close();child.kill();await game.close();
 if(root.startsWith(join(tmpdir(),'qubecraft-thorns-chrome-')))await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
