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
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-bell-chrome-'));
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



 const pageRun=await page();
 const result=await pageRun(async()=>{
  const config={type:'flat',biome:'Plains',structures:false,allowCheats:true,difficulty:'normal'};
  if(!await qcEnterWorld([true,null,84910,'creative',config],'overworld'))throw Error('world');
  show(true);gameMode='creative';
  const outcomes=[];
  for(const [i,id] of [EGG_ID.get('cow'),QC_VILLAGER_EGG,EGG_ID.get('turtle')].entries()){
   const x=58+i*4,y=30,z=58,snow=SNOW_LAYERS[i*2];
   setBlock(x,y-1,z,3,true);setBlock(x,y,z,snow,true);
   Object.assign(P,{x:x+.5,y:y+2,z:z+.5,yaw:0,pitch:-Math.PI/2});
   giveToHotbar(id,1);activeSlot=0;qcSetHotStack(0,id,0);
   const hit=ray();if(!hit||hit.c.join(',')!==[x,y,z].join(','))throw Error('no snow hit');
   const before=mobs.length;qcUsePress('mouse');
   const m=mobs.at(-1);
   outcomes.push(mobs.length===before+1&&m.x===x+.5&&m.z===z+.5&&Math.abs(m.y-y-snowDepth(snow)/8)<1e-5&&get(x,y,z)===snow);
  }
  const resident=qcAddVillager({qcVillageId:'test-sneak-trade',qcProfession:'farmer',p:[70.5,29,61.5]});
  if(!resident)throw Error('Could not add farmer');
  Object.assign(P,{x:resident.x,y:resident.y+1-eyeOffset,z:resident.z+2,yaw:0,pitch:0});
  const aimed=aimMob(4.5)===resident;
  touchCrouch=true;const bypass=!qcTryVillageInteract()&&(!$('qc-village-trade')||$('qc-village-trade').classList.contains('hide'));
  touchCrouch=false;const normal=qcTryVillageInteract()&&!$('qc-village-trade').classList.contains('hide');
  const cobweb=digTime(QC_COBWEB,0)===4.2&&digTime(QC_COBWEB,QC_TOOL_IDS.pick[1])===4.2&&digTime(QC_COBWEB,QC_TOOL_IDS.sword[0])<1.35;
  return {cow:outcomes[0],villager:outcomes[1],turtle:outcomes[2],aimed,bypass,normal,cobweb};
 });
 for(const [key,value] of Object.entries(result))assert.equal(value,true,key);
 assert.deepEqual(log,[]);
 console.log('PASS three snow heights via actual egg placement, and crouch bypasses trade without removing standing trade',result);
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
