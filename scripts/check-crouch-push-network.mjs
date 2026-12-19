import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_CROUCH_NET_MODE||'lan';
const relay=process.env.QC_CROUCH_NET_RELAY||'';
const three=process.env.QC_CROUCH_NET_THREE_FILE?await readFile(process.env.QC_CROUCH_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-crouch-push-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_CROUCH_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-crouch-push-chrome-'));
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
  await poll(()=>run('typeof THREE==="object" && typeof P!=="undefined" && typeof qcAdventure!=="undefined" && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'),120000).catch(error=>{throw new Error([error.message,...log].join("\n"))});
  return run;
 }




 const host=await page();
 const evalWith=(handle,fn,...args)=>handle('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  const result=await host('('+async function(){
   if(!await qcEnterWorld([true,null,56133,'survival',{type:'flat',structures:false}],'overworld'))throw Error('fixture world');
   playing=false;gamerules.pvp=true;
   const x=C+7,y=H-12,z=C+7;
   const slab=[...SLAB_VARIANTS].find(([,b])=>!b.top&&b.block===3)[0];
   function reset(kind,wall=false){
    for(let a=-2;a<=3;a++)for(let b=-2;b<=2;b++)for(let c=-1;c<=1;c++)setBlock(x+a,y+b,z+c,0,true);
    setBlock(x,y-1,z,kind,true);
    if(wall){setBlock(x+1,y,z,3,true);setBlock(x+1,y+1,z,3,true)}
    resetControls();Object.assign(P,{x:x+1.12,y:y-(kind===slab?.5:0),z:z+.5,ground:true,fly:false,vx:0,vy:0,vz:0,hp:20});
    bodyHeight=STAND_HEIGHT;
   }
   const crouch=()=>keys[cfg.hotkeys.crouch]=true;
   function strike(tapping){
    qcPlayerImpact({x:x+.1,z:z+.5,power:2.1},0);
    for(let i=0;i<6;i++){
     if(tapping){keys[cfg.hotkeys.crouch]=false;pressSneak(100+i*45);crouch()}
     physics(.05);
     if(tapping){keys[cfg.hotkeys.crouch]=false;releaseSneak()}
    }
    return {x:P.x,dy:P.y-y,clipped:collides(P.x,P.y,P.z),height:playerHeight()};
   }
   reset(3);const full=strike(true);
   reset(slab);const partial=strike(true);
   reset(3);const standing=strike(false);
   reset(3,true);P.x=x+.66;const wall=strike(true);
   const sweepY=y-.45;
   reset(slab);P.x=x+.5;P.y=y+.6;bodyHeight=CRAWL_HEIGHT;P.vy=-18;move('y',-2.5);
   const swept=P.y>=sweepY-.06&&!collides(P.x,P.y,P.z);
   return {full,partial,standing,wall,swept,threshold:x+1.30};
  }.toString()+')()');
  assert(result.full.x<=result.threshold&&result.full.dy>=-.02&&!result.full.clipped,JSON.stringify(result));
  assert(result.partial.x<=result.threshold&&result.partial.dy>=-.52&&!result.partial.clipped,JSON.stringify(result));
  assert(result.wall.x<result.threshold-.5&&!result.wall.clipped&&result.standing.x>result.threshold&&result.standing.dy<-.05&&result.swept,JSON.stringify(result));
  console.log('PASS crouch knocks stay supported on block and slab edges, standing knockback still pushes off, walls stop push, swept descent catches floor');
 if(process.env.QC_CROUCH_NET_LAN==='1'){
 const guest=await page();
 if(mode!=='lan')throw Error('This fixture runs against a local LAN room');
 await host(async()=>await start(true,null,56134,'survival',{type:'flat',biome:'Plains',difficulty:'easy',allowCheats:true,structures:false}));
 const layout=await host(()=>{
  const x=C+7,z=C+7,y=H-12;
  for(let a=-2;a<=0;a++)for(let b=-1;b<=1;b++)setBlock(x+a,y-1,z+b,3,true);
  gamerules.pvp=true;
  resetControls();Object.assign(P,{x:x+1.12,y,z:z+.5,fly:false,ground:true});
  return {x,y,z};
 });
 const open=(h,nick,create,code='')=>evalWith(h,(mode,relay,nick,create,code)=>{
  qc15ShowNet();qc15SetMode(mode);qc15Nick.value=nick;qc15Code.value=code;
  qc15Direct.value=location.host;qc15PrivateUrl.value=location.origin.replace('http','ws');
  qc15RelayUrl.value=relay||location.origin.replace('http','ws');
  void qc15ConnectUI(create);
 },mode,relay,nick,create,code);
 const ready=handle=>poll(()=>handle('worldLoaded&&qc15Room?.ready'),90000);
 await open(host,'KillHost',true);await ready(host);
 await open(guest,'KillGuest',false,await host('qc15Room.code'));await ready(guest);
 await poll(()=>host("qc15Roster.some(p=>p.nick==='KillGuest'&&p.ready)"));
 await guest("cfg.lang='en'");await host("cfg.lang='en'");
 // The second client joins a real room. Inject the post-hit queue entry
 // on the authoritative server tab so aim/pose interpolation cannot race
 // the fixture. Real-hit targeting is covered by the PvP controls instead.
 const attack=async()=>{
  await evalWith(host,p=>{
   const source=qc15Roster.find(row=>row.nick==='KillGuest'&&row.ready);
   if(!source||!qc15Room.accounts.has(source.id))throw Error('LAN attacker not ready');
   qc15PvPQueue.push({room:qc15Room,target:qc15Room.id,damage:1,x:p.x-.6,z:p.z+.5});
   qc15FlushPvP(qc15Room);
  },layout);
  await poll(()=>host('P.hp<20'));
 };
 await evalWith(host,p=>{
  resetControls();Object.assign(P,{x:p.x+1.12,y:p.y,z:p.z+.5,fly:false,hp:20,ground:true,vx:0,vy:0,vz:0});
  pressSneak(100);keys[cfg.hotkeys.crouch]=true;
  keys[cfg.hotkeys.crouch]=false;releaseSneak();
  pressSneak(150);keys[cfg.hotkeys.crouch]=true;
 },layout);
 await attack();await pause(380);
 const crouched=await host('({x:P.x,y:P.y,collides:collides(P.x,P.y,P.z),crouching:playerHeight()<STAND_HEIGHT})');
 assert(crouched.crouching&&!crouched.collides&&crouched.x>layout.x+1.12&&crouched.x<=layout.x+1.30&&crouched.y>=layout.y-.02,JSON.stringify(crouched));
 await pause(480);
 await evalWith(host,p=>{
  resetControls();Object.assign(P,{x:p.x+1.12,y:p.y,z:p.z+.5,fly:false,hp:20,ground:true,vx:0,vy:0,vz:0});
  P.qcHurtCd=0;
 },layout);
 await attack();
 await poll(()=>evalWith(host,p=>P.x>p.x+1.30&&P.y<p.y-.08,layout));
 assert.deepEqual(log,[]);
 console.log('PASS two real LAN clients: authoritative PvP impact keeps a rapid Shift crawl supported, unlike standing knockback');
 }
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
