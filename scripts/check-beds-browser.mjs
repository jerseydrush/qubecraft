import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_BED_NET_MODE||'lan';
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-bed-chrome-'));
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
 const evalWith=(handle,fn,...args)=>handle('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
 await host(async()=>await start(true,null,59104,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}));
 await host("cfg.captureMouse=false;show(true);$('worlds').classList.add('hide');$('world-create').classList.add('hide');$('qc-profile-screen').classList.add('hide');$('qc-language-screen').classList.add('hide');");
 const [bed,other]=await host(()=>{
  const x=Math.floor(P.x),y=Math.floor(P.y),z=Math.floor(P.z);
  const put=(dx,dz,dir)=>{
   const foot=[x+dx,y,z+dz],d=QC15_BED_DIRS[dir],head=[foot[0]+d[0],y,foot[2]+d[1]];
   setBlock(...foot,48);setBlock(...head,116);
   qc15BedDirs.set(idx(...foot),dir);qc15BedDirs.set(idx(...head),dir);
   return {foot,head,spawn:[foot[0]+.5,y+1,foot[2]+.5]};
  };
  return [put(2,1,1),put(-2,1,3)];
 });
 await evalWith(host,({foot,head,spawn})=>{
  qcCustomWorldSpawn=findDrySpawn();qcCommandPlayerSpawn=qcCustomWorldSpawn.slice();
  isNight=false;qc15UseBed(head,116);
  if(JSON.stringify(P.spawn)!==JSON.stringify(spawn)||qcCommandPlayerSpawn||qc15Sleeping)throw Error('daytime head click failed');
  const saveState=worldPayload();P.spawn=null;
  if(JSON.stringify(saveState.sp)!==JSON.stringify(spawn))throw Error('save omitted bed spawn');
  P.spawn=saveState.sp;P.hp=0;
  if(!qcResetRespawnPosition()||JSON.stringify([P.x,P.y,P.z])!==JSON.stringify(spawn))throw Error('respawn did not prioritize bed');
  setBlock(...head,0);if(qcResolveBedSpawn(spawn))throw Error('broken pair remained a respawn candidate');
  setBlock(...head,116);qc15BedDirs.set(idx(...head),1);
 },bed);
 console.log('PASS daytime head click, respawn precedence, save data, and removed-bed fallback');
 await evalWith(host,({foot})=>{
  worldTime=15000*QC_DAY_TIME/QC_DAY_TICKS;isNight=true;qc15UseBed(foot,48);
  if(!qc15Sleeping||!isNight)throw Error('no sleep animation or instant dawn');
 },bed);
 await poll(()=>host('qc15Sleeping?.elapsed>.25&&Number(qcSleepVeil.style.opacity)>0'));
 await host("jumping=true;physics(.02);jumping=false;if(qc15Sleeping||!isNight)throw Error('jump did not cancel sleep')");
 await evalWith(host,({foot})=>{qc15UseBed(foot,48)},bed);
 await pause(1100);assert(await host('isNight&&qc15Sleeping&&!qc15Sleeping.waking'));
 await poll(()=>host('!isNight&&qc15Sleeping?.waking'),30000);await poll(()=>host('!qc15Sleeping'));
 console.log('PASS visible sleep progression, cancellation, and delayed solo sunrise');
 const guest=await page();
 const open=(h,nick,create,code='')=>evalWith(h,(nick,create,code)=>{
  qc15ShowNet();qc15SetMode('private');qc15Nick.value=nick;qc15Code.value=code;
  qc15PrivateUrl.value=location.origin.replace('http','ws');void qc15ConnectUI(create);
 },nick,create,code);
 const ready=handle=>poll(()=>handle('worldLoaded&&qc15Room?.ready'),90000);
 await open(host,'BedHost',true);await ready(host);
 await open(guest,'BedGuest',false,await host('qc15Room.code'));await ready(guest);
 await poll(()=>host("qc15Roster.some(p=>p.nick==='BedGuest'&&p.ready)"));
 const id=await host("qc15Roster.find(p=>p.nick==='BedGuest').id");
 await evalWith(guest,({foot})=>{[P.x,P.y,P.z]=[foot[0]+.5,foot[1],foot[2]-1.5]},other);
 await poll(()=>evalWith(host,(id,{foot})=>Math.abs(qc15Room.accounts.get(id)?.p?.[0]-foot[0]-.5)<.2,id,other),20000);
 await evalWith(guest,({head})=>qc15UseBed(head,116),other);
 await poll(()=>evalWith(host,(id,{spawn})=>JSON.stringify(qc15Room.accounts.get(id)?.sp)===JSON.stringify(spawn),id,other));
 await poll(()=>evalWith(guest,({spawn})=>JSON.stringify(P.spawn)===JSON.stringify(spawn),other));
 await host('worldTime=15000*QC_DAY_TIME/QC_DAY_TICKS;isNight=true');
 await poll(()=>guest('isNight'));await evalWith(guest,({foot})=>qc15UseBed(foot,48),other);
 await poll(()=>guest('!!qc15Sleeping'));
 await pause(1100);assert(await host('isNight'));assert(await guest('isNight'));
 await poll(()=>host('!isNight'),30000);await poll(()=>guest('!isNight'));
 console.log('PASS LAN guest daytime spawn saved by host, and 50% quorum advances night after animation');
 assert.deepEqual(log,[]);

} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
