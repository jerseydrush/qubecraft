import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_VILLAGE_NET_MODE||'lan';
const relay=process.env.QC_VILLAGE_NET_RELAY||'';
const three=process.env.QC_VILLAGE_NET_THREE_FILE?await readFile(process.env.QC_VILLAGE_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-village-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_VILLAGE_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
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


 const host=await page(),guest=await page();
 const evaluate=(target,operation,...args)=>target('('+operation.toString()+')('+args.map(arg=>JSON.stringify(arg)).join(',')+')');
 const open=(handle,nick,hosting,code='')=>evaluate(handle,(mode,external,nick,hosting,code)=>{
  qc15ShowNet();qc15SetMode(mode);qc15Nick.value=nick;qc15Code.value=code;
  qc15Direct.value=location.host;qc15PrivateUrl.value=location.origin.replace('http','ws');
  qc15RelayUrl.value=external||location.origin.replace('http','ws');
  void qc15ConnectUI(hosting);
 },mode,relay,nick,hosting,code);
 if(mode!=='private')await host(async()=>await start(true,null,47402,'survival',{type:'flat',biome:'Plains',difficulty:'easy',structures:false}));
 const connected=handle=>poll(()=>handle('worldLoaded && qc15Room?.ready'),90000).catch(async error=>{
  console.log(await handle('({status:qc15Status.textContent,loaded:worldLoaded,mode:qc15Mode,ready:qc15Room?.ready})'));
  throw error;
 });
 await open(host,'Village host',true);
 await connected(host);
 await open(guest,'Village guest',false,await host('qc15Room.code'));
 await connected(guest);
 await poll(()=>host("qc15Room.accounts.size===1"));
 const bell=await host(`(()=>{
  const [x,y,z]=[...qc15Room.accounts.values()][0].p.map(Math.floor),pos=[x,y,z+4];
  setBlock(...pos,QC_VILLAGE_BELL,true);return pos;
 })()`);
 await poll(()=>guest('get('+bell.join(',')+')===QC_VILLAGE_BELL'));
 assert.equal(await host('qcVillageRingBell('+JSON.stringify(bell)+')'),true);
 await poll(()=>guest('qcVillageBellAnimation?.world===data&&qcVillageBellPose.value.x==='+String(bell[0]+.5)),5000);
 assert.deepEqual(await guest('[qcVillageBellPose.value.x,qcVillageBellPose.value.z]'),[bell[0]+.5,bell[2]+.5]);
 console.log('PASS '+mode+' bell block loaded and authoritative ring reached guest');
 const id='v-999-fixture';
 const deal=await evaluate(host,id=>{
  const account=[...qc15Room.accounts.values()][0],[x,y,z]=account.p;
  const [input,cost,output,count]=QCVillageTrade.offers('farmer')[0];
  const resident=qcAddVillager({x:x+.8,y,z,yaw:0,qcVillageId:id,qcProfession:'farmer',qcTradeStocks:[1,1,1,1]});
  if(!resident)throw Error('Fixture villager not registered');
  account.inv={[input]:cost*2};account.invStacks=[[input,[cost*2]]];qc15SendInventory(account.netId,account);
  return {input,cost,output,count};
 },id);
 const actor="mobs.find(m=>m.kind==='villager'&&m.qcVillageId==="+JSON.stringify(id)+")";
 await poll(()=>guest(actor+'?.qcTradeStocks[0]===1 && P.inv['+deal.input+']==='+deal.cost*2));
 const feedback=await guest("typeof qcVillageTradeFeedback==='function'");
 assert(feedback);
 // Use the real UI adapter and record the authenticated host notices for failure assertions.
 await guest("globalThis.villageFixtureFeedback=[];const oldVillageFeedback=qcVillageTradeFeedback;qcVillageTradeFeedback=(result)=>{villageFixtureFeedback.push(result);return oldVillageFeedback(result)}");
 await evaluate(guest,id=>{
  const actor=mobs.find(m=>m.qcVillageId===id);
  const dx=actor.x-P.x,dy=actor.y+1.35-P.y-eyeOffset,dz=actor.z-P.z;
  P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(dy,Math.hypot(dx,dz));
  qcUsePress('test',false);
  const offer=document.querySelector('#qc-village-trade [data-trade="0"]');
  if(!offer||offer.disabled)throw Error('Ready guest could not open trade or click the first offer');
  offer.click();
 },id);
 await poll(()=>guest('P.inv['+deal.output+']==='+deal.count+' && '+actor+'.qcTradeStocks[0]===0'));
 assert.equal(await guest('P.inv['+deal.input+']'),deal.cost);
 assert.equal(await host('[...qc15Room.accounts.values()][0].inv['+deal.output+']'),deal.count);
 assert.equal(await host('P.inv['+deal.output+']||0'),0);
 await poll(()=>guest('villageFixtureFeedback.some(e=>e.ok)'));
 await guest('qcCloseVillageTrade(false)');
 console.log('PASS '+mode+' authentic trade exact debit, payout, host inventory separation, and replicated stock');
 const replaySeq=await guest('qc15Room.seq');
 await pause(175);
 await evaluate(guest,(id,seq)=>qc15Send({type:'action',seq,action:'village-trade',data:{id,trade:0}}),id,replaySeq);
 await evaluate(guest,id=>qc15Action('village-trade',{id,trade:0}),id);
 await poll(()=>guest("villageFixtureFeedback.some(e=>e.reason==='sold')"));
 await pause(175);
 await evaluate(guest,id=>qc15Action('village-trade',{id,trade:3}),id+'-unknown');
 await poll(()=>guest("villageFixtureFeedback.some(e=>e.reason==='closed')"));
 await pause(175);
 await evaluate(host,id=>{
  const actor=mobs.find(m=>m.qcVillageId===id),account=[...qc15Room.accounts.values()][0];
  account.p=[actor.x+12,actor.y,actor.z,0,0];qc15Send({type:'move',to:account.netId,data:account.p});
 },id);
 await poll(()=>guest('Math.abs(('+actor+').x-P.x)>8'));
 await evaluate(guest,id=>qc15Action('village-trade',{id,trade:3}),id);
 await poll(()=>guest("villageFixtureFeedback.some(e=>e.reason==='range')"));
 await guest("qc15Room.ws.close(4012,'village test reconnect')");
 await poll(()=>guest("qc15Room?.ready&&qc15Room?.attempt===0&&qc15Room?.ws?.readyState===1"),45000);
 await poll(()=>guest('P.inv['+deal.output+']==='+deal.count+' && '+actor+'?.qcTradeStocks[0]===0'));
 assert.equal(await guest('P.inv['+deal.input+']'),deal.cost);
 console.log('PASS '+mode+' sold-out/unknown/out-of-range targets rejected; replay and reconnect do not duplicate payout');

 const undeadId='v-999-zombie-fixture',nitwitId='v-999-nitwit-fixture',unemployedId='v-999-unemployed-fixture';
 const apple=await evaluate(host,(undeadId,nitwitId,unemployedId)=>{
  const account=[...qc15Room.accounts.values()][0],[x,y,z]=account.p;
  if(!qcAddZombieVillager({x:x+.9,y,z,yaw:0,qcVillageId:undeadId,qcProfession:'farmer',qcTradeStocks:[1,1,1,1]}))throw Error('Could not register zombie villager');
  for(const [id,role,dx] of [[nitwitId,'nitwit',3],[unemployedId,'unemployed',4]]){
   if(!qcAddVillager({x:x+dx,y,z,yaw:0,qcVillageId:id,qcProfession:role,qcTradeStocks:[]}))throw Error('Could not register '+role);
  }
  account.inv[QC_GOLD_APPLE]=2;account.invStacks.push([QC_GOLD_APPLE,[2]]);
  account.activeSlot=0;account.hotbar[2]=QC_GOLD_APPLE;account.hotStacks[2]=[QC_GOLD_APPLE,0];
  qc15SendInventory(account.netId,account);
  return QC_GOLD_APPLE;
 },undeadId,nitwitId,unemployedId);
 const replica=id=>'mobs.find(m=>m.qcVillageId==='+JSON.stringify(id)+')';
 await poll(()=>guest(replica(undeadId)+'?.kind==="zombie-villager" && '+replica(nitwitId)+'?.qcProfession==="nitwit" && '+
  replica(unemployedId)+'?.qcProfession==="unemployed" && hotbar[2]==='+apple));
 const requestCure=()=>evaluate(guest,id=>{
  const actor=mobs.find(m=>m.qcVillageId===id);
  const dx=actor.x-P.x,dy=actor.y+1.35-P.y-eyeOffset,dz=actor.z-P.z;
  activeSlot=2;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(dy,Math.hypot(dx,dz));
  qcUsePress('test',false);
 },undeadId);
 await guest("cfg.lang='en'");
 await requestCure();
 await poll(()=>guest("qcChatLog.includes('Weaken the zombie villager first.')"));
 assert.equal(await host("qcChatLog.includes('Weaken the zombie villager first.')"),false);
 await pause(175);
 assert.equal(await host('[...qc15Room.accounts.values()][0].inv['+apple+']'),2);
 assert.equal(await host('!!'+replica(undeadId)+'.qcCureAt'),false);
 await evaluate(host,id=>qcApplyEffect(mobs.find(m=>m.qcVillageId===id),'weakness',1,30),undeadId);
 await requestCure();
 await poll(()=>guest('P.inv['+apple+']===1 && '+replica(undeadId)+'?.qcCureAt>0'));
 assert.equal(await host('P.inv['+apple+']||0'),0);
 const cureSeq=await guest('qc15Room.seq');
 await evaluate(guest,(id,seq)=>qc15Send({type:'action',seq,action:'villager-cure',data:{id}}),undeadId,cureSeq);
 await pause(175);await requestCure();await pause(175);
 assert.equal(await host('[...qc15Room.accounts.values()][0].inv['+apple+']'),1);
 await evaluate(host,id=>{mobs.find(m=>m.qcVillageId===id).qcCureAt=Date.now()-1},undeadId);
 await poll(()=>guest(replica(undeadId)+'?.kind==="villager" && '+replica(undeadId)+'?.qcCured===true'));
 assert.equal(await guest('mobs.filter(m=>m.qcVillageId==='+JSON.stringify(undeadId)+').length'),1);
 console.log('PASS '+mode+' zombie, nitwit and unemployed replication; cure required Weakness, consumed one held apple and kept one stable cured actor');

 assert.deepEqual(log,[]);
} finally {
 ws?.terminate();child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
