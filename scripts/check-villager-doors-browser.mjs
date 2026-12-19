import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode='standalone-free';
const relay=process.env.QC_BED_NET_RELAY||'';
const three=process.env.QC_BED_NET_THREE_FILE?await readFile(process.env.QC_BED_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-bed-disk-')):null;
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-villager-door-chrome-'));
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







 const host=await page();
 await host(async()=>await start(true,null,59104,'creative',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}));
 await host("cfg.captureMouse=false;show(true);$('worlds').classList.add('hide');$('world-create').classList.add('hide');$('qc-profile-screen').classList.add('hide');$('qc-language-screen').classList.add('hide');");
 const result=await host(()=>{
  const y=31,z=38;P.x=28.5;P.y=y;P.z=z+.5;
  for(let x=9;x<=23;x++){
   setBlock(x,y-1,z,3);
   for(const side of [-1,1])for(let level=0;level<3;level++)setBlock(x,y+level,z+side,3);
  }
  const first=[13,y,z],second=[17,y,z];
  setBlock(...first,59);setBlock(13,y+1,z,59);
  setBlock(...second,QC_BAMBOO_DOOR);setBlock(17,y+1,z,QC_BAMBOO_DOOR+4);
  const m=qcAddVillager({qcVillageId:'door-regression-resident',qcProfession:'nitwit',p:[10.5,y,z+.5],home:[21.5,y,z+.5],work:[21.5,y,z+.5]});
  const path=qcVillagePath([10,y,z],[21,y,z],qcVillageFeet);
  m.qcPath=path;m.cooldown=100;m.qcVillageState='home';qcVillageDoorTick(.05);
  let legacyOpened=false,modernOpened=false,heldOpen=false;
  for(let i=0;i<230;i++){
   qcUpdateVillager(m,.05);qcVillageDoorTick(.05);
   if(get(...first)===73&&get(13,y+1,z)===73)legacyOpened=true;
   if(get(...second)===QC_BAMBOO_DOOR+8&&get(17,y+1,z)===QC_BAMBOO_DOOR+12)modernOpened=true;
   if(m.x>18.2&&modernOpened&&!heldOpen){
    P.x=17.5;P.z=z+.5;
    for(let j=0;j<30;j++)qcVillageDoorTick(.05);
    heldOpen=get(...second)===QC_BAMBOO_DOOR+8;
    P.x=28.5;
   }
  }
  const legacyClosed=get(...first)===59&&get(13,y+1,z)===59;
  const modernClosed=get(...second)===QC_BAMBOO_DOOR&&get(17,y+1,z)===QC_BAMBOO_DOOR+4;
  setBlock(...first,73);setBlock(13,y+1,z,73);
  qcVillageDoorOpen(first);
  for(let i=0;i<30;i++)qcVillageDoorTick(.05);
  const alreadyOpen=get(...first)===73;
  setBlock(...first,59);setBlock(13,y+1,z,59);
  qcVillageDoorOpen(first); // A player changes the two halves while NPC ownership exists.
  setBlock(...first,59);setBlock(13,y+1,z,59);setBlock(...first,73);setBlock(13,y+1,z,73);
  for(let i=0;i<30;i++)qcVillageDoorTick(.05);
  const manualWins=get(...first)===73;
  setBlock(...second,QC_RS_IRON_DOOR);setBlock(17,y+1,z,QC_RS_IRON_DOOR+4);
  const iron=!qcVillageFeet(...second)&&get(...second)===QC_RS_IRON_DOOR;
  return {walked:m.x>=21,legacyOpened,modernOpened,heldOpen,legacyClosed,modernClosed,alreadyOpen,manualWins,iron};
 });
 assert.deepEqual(result,{walked:true,legacyOpened:true,modernOpened:true,heldOpen:true,legacyClosed:true,modernClosed:true,alreadyOpen:true,manualWins:true,iron:true});
 console.log('PASS actual villager crossed and closed legacy birch and modern bamboo doors; occupied doorway remained open');
 console.log('PASS manual door state wins; already-open wooden doors are not adopted; closed iron door not opened');
 assert.deepEqual(log,[]);
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:6,retryDelay:150}).catch(()=>{});
}