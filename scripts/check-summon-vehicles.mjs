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
const root=await mkdtemp(join(tmpdir(),'qubecraft-summon-chrome-'));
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
 const result=await run(async()=>{
  if(!await qcEnterWorld([true,null,14592,'creative',{type:'flat',structures:false,allowCheats:true}], 'overworld'))throw Error('world');
  show(true);hasStarted=true;cfg.lang='en';P.x=60.5;P.y=27;P.z=60.5;
  let i=0;
  runCmd('/summon boat');
  for(const [id,name] of QC_SUMMON_BOATS)runCmd(i++%2?'/summon '+name+'_boat '+(62+i)+' 27 64':'/summon boat '+(62+i)+' 27 64 variant='+name);
  const boat=qcBoats.length===9&&qcBoats[0].id===QC_BOAT&&[...QC_BOAT_TYPES.keys()].every(id=>qcBoats.some(b=>b.id===id));
  i=0;P.x=60.5;P.y=28;P.z=72.5;
  for(let x=60;x<=72;x++){setBlock(x,26,72,5);setBlock(x,27,72,QC_RAIL)}
  runCmd('/summon minecart');
  for(const [id,name] of qcSummonCarts())if(name!=='normal'){
   const x=64+i++;runCmd(i%2?'/summon minecart '+x+' 27 72 variant='+name:'/summon '+name+'_minecart '+x+' 27 72');
  }
  const noRail=qcTransportCarts.size;
  runCmd('/summon minecart 80 27 80 variant=chest');
  runCmd('/summon chest_minecart 60 27 72');
  const cart=qcTransportCarts.size===QC_CART_TYPES.size&&noRail===QC_CART_TYPES.size&&[...QC_CART_TYPES].every(id=>[...qcTransportCarts.values()].some(c=>c.id===id));
  runCmd('/summon sheep 78.5 27 78.5 variant=magenta');
  setBlock(79,27,78,9);runCmd('/summon axolotl 79.5 27 78.5 variant=opal');
  setBlock(80,27,78,9);runCmd('/summon skeleton 80.5 27 78.5 variant=drowned');
  const existing=mobs.some(m=>m.kind==='sheep'&&m.drop===QC_MAGENTA_WOOL)&&mobs.some(m=>(m.kind==='axolotl'||m.qcType==='axolotl')&&m.coat===6)&&mobs.some(m=>m.kind==='skeleton'&&qcIsDrowned(m));
  const hints=qcSummonCompletions('/summon warp').includes('/summon warped_boat')&&qcSummonCompletions('/summon minecart 64 27 72 variant=hop').includes('/summon minecart 64 27 72 variant=hopper');
  runCmd('/summon rabbit 77.5 27 78.5 variant=black_blue_eyes');
  runCmd('/summon rabbit 76.5 27 78.5 variant=black');
  const rabbits=mobs.filter(m=>m.qcType==='rabbit');
  const modern=rabbits.findLast(m=>m.x===77.5),old=rabbits.findLast(m=>m.x===76.5);
  const colors=m=>m.mesh.children.filter(c=>c.isMesh).map(c=>c.material.color.getHex());
  const rabbit=modern?.coat===5&&old?.coat===3&&colors(modern).filter(c=>c===0x52b9ff).length===2&&
   colors(old).includes(0x202126)&&!colors(old).includes(0x52b9ff)&&
   qcSummonCompletions('/summon rabbit 77 27 78 variant=black_b').includes('/summon rabbit 77 27 78 variant=black_blue_eyes');
  if(!rabbit)throw Error(JSON.stringify({modern:modern?.coat,old:old?.coat,modernColors:modern&&colors(modern),oldColors:old&&colors(old),completion:qcSummonCompletions('/summon rabbit 77 27 78 variant=black_b')}));
  const save=qcMobSave().qcSpecialMobs.find(m=>m.type==='rabbit'&&m.coat===5&&m.p[0]===77.5);
  const restored=save&&qcAddMob(save.type,save.p,save);
  const egg=EGG_ID.get('rabbit'),random=Math.random;
  let eggRabbit;
  try{Math.random=()=>.96;if(spawnEggMob(egg,75.5,27,78.5))eggRabbit=mobs.at(-1)}
  finally{Math.random=random}
  const rabbitPersistence=restored?.coat===5&&eggRabbit?.coat===5&&colors(restored).includes(0x52b9ff);
  gameMode='spectator';runCmd('/summon boat 90 27 90 variant=end');
  return {boat,cart,existing,hints,rabbit,rabbitPersistence,permissions:qcBoats.length===9};
 });
 assert.deepEqual(result,{boat:true,cart:true,existing:true,hints:true,rabbit:true,rabbitPersistence:true,permissions:true});
 assert.deepEqual(log,[]);
 console.log('PASS command entry: every supported boat and cart, coordinates, default nearby rail, occupied and missing rail rejection, mob variants including blue-eyed rabbit (egg, summon, save data and visual eyes), autocomplete and spectator guard');
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
