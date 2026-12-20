import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_SKELETON_NET_MODE||'lan';
const relay=process.env.QC_SKELETON_NET_RELAY||'';
const three=process.env.QC_SKELETON_NET_THREE_FILE?await readFile(process.env.QC_SKELETON_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-skeleton-cadence-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_SKELETON_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-skeleton-cadence-chrome-'));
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
 const data=await host(async()=>{
  if(!await qcEnterWorld([true,null,56133,'survival',{type:'flat',structures:false}],'overworld'))throw Error('world fixture did not open');
  show(true);cfg.snd=false;gamerules.doMobSpawning=false;qcTimeCommandNext(['set','midnight']);qcTickFrozen=true;
  const coords=[C+6.5,H-13,C+8.5],check=(ok,why)=>{if(!ok)throw Error(why)},dt=1/120;
  const [x,y,z]=coords;
  const clear=()=>{
   for(const mob of mobs.splice(0)){qcRestoreMobTint(mob);disposeMesh(mob.mesh)};for(const shot of qcMobShots.splice(0))qcDisposeMobShot(shot);
   for(let a=-3;a<=3;a++)for(let c=-7;c<=3;c++){
    setBlock(Math.floor(x)+a,y-1,Math.floor(z)+c,3,true);
    for(let b=0;b<=3;b++)setBlock(Math.floor(x)+a,y+b,Math.floor(z)+c,0,true);
   }
   Object.assign(P,{x,y,z,yaw:0,pitch:0,hp:20,fly:false});bodyHeight=STAND_HEIGHT;eyeOffset=STAND_HEIGHT-.2;
  };
  const setup=(egg,weapon,wet)=>{
   clear();
   if(wet)for(let a=-2;a<=2;a++)for(let c=-6;c<=2;c++)for(let b=0;b<=2;b++)
    setBlock(Math.floor(x)+a,y+b,Math.floor(z)+c,9,true);
   check(spawnEggMob(egg,x,y,z-4,{qcUndeadLoadout:{weapon:[weapon,null],armor:[]}}),'spawn '+egg);
   return mobs.at(-1);
  };
  const samples={};
  for(const difficulty of ['easy','normal','hard','hardcore']){
   worldConfig={...worldConfig,difficulty};
   for(const [name,egg,wet] of [['skeleton',EGG_ID.get('skeleton'),false],['winter',EGG_ID.get('snow:skeleton'),false],['drowned',EGG_ID.get('drowned:skeleton'),true]]){
    const intervals=[];
    for(const rng of [0,.9999]){
     const m=setup(egg,92,wet),old=Math.random,shots=[],draws=[];
     try{
      Math.random=()=>rng;
      for(let step=1;step<=840&&shots.length<3;step++){
       updateMobs(dt);
       if(m.qcUndeadWindup>0)draws.push(m.qcUndeadDrawTime);
       for(const q of qcMobShots.splice(0)){
        check(q.owner===m&&q.qcUndead&&!q.qcTrident&&Math.abs(q.v.length()-16)<1e-5&&q.dmg===3.5,'bow damage and projectile speed unchanged '+difficulty+' '+name);
        shots.push(step*dt);qcDisposeMobShot(q);
       }
      }
     }finally{Math.random=old}
     check(shots.length===3&&draws.length>0&&draws.every(v=>v===.58),'three shots with actual 0.58s bow draw '+difficulty+' '+name+' '+shots);
     const expected=rng?3.01:2.34;
     const gaps=shots.slice(1).map((t,i)=>t-shots[i]);check(gaps.every(v=>v>=expected-.012&&v<=expected+.032),'shot interval '+difficulty+' '+name+' '+gaps);
     intervals.push(gaps[0]);
    }
    samples[difficulty+' '+name]=intervals;
   }
  }
  worldConfig={...worldConfig,difficulty:'normal'};
  const trident=[];
  for(const [rng,expected] of [[0,2.71],[.9999,3.36]]){
   const drowned=setup(QC_DROWNED_EGG,QC_TRIDENT,true),old=Math.random,thrown=[];
   try{
    Math.random=()=>rng;
    for(let t=1;t<=620&&thrown.length<2;t++){
     updateMobs(dt);for(const p of qcMobShots.splice(0)){
      check(p.owner===drowned&&p.qcTrident&&p.dmg===6&&Math.abs(p.v.length()-13.5)<1e-5&&drowned.qcUndeadDrawTime===.76,'drowned trident unchanged');
      thrown.push(t*dt);qcDisposeMobShot(p);
     }
    }
   }finally{Math.random=old}
   check(thrown.length===2&&Math.abs((thrown[1]-thrown[0])-expected)<.04,'original trident gap '+thrown);
   trident.push(thrown[1]-thrown[0]);
  }
  const bow=setup(EGG_ID.get('skeleton'),92,false);bow.qcUndeadWindup=.03;
  for(let b=0;b<=3;b++)setBlock(Math.floor(x),y+b,Math.floor(z)-2,3,true);
  check(!qcUndeadShot(bow,.1,4)&&bow.qcUndeadWindup===0&&!qcMobShots.length,'solid wall cancels draw');
  for(let b=0;b<=3;b++)setBlock(Math.floor(x),y+b,Math.floor(z)-2,0,true);
  check(!qcUndeadShot(bow,.1,14)&&!qcMobShots.length,'14 block boundary unchanged');
  gameMode='creative';check(!qcUndeadShot(bow,.1,4)&&!qcMobShots.length,'creative not targeted');gameMode='survival';
  worldConfig={...worldConfig,difficulty:'peaceful'};updateMobs(dt);
  check(!mobs.some(m=>m.kind==='skeleton'),'peaceful still culls skeletons');
  worldConfig={...worldConfig,difficulty:'normal'};clear();
  return {samples,trident};
 });
 console.log('PASS ordinary, winter and underwater drowned skeleton intervals across four difficulties, original charge/speed/damage and LOS, preserved trident',data);
 const guest=await page();
 const evalWith=(h,fn,...args)=>h('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
 const open=(h,nick,create,code='')=>evalWith(h,(nick,create,code)=>{
  qc15ShowNet();qc15SetMode('lan');qc15Nick.value=nick;qc15Code.value=code;qc15Direct.value=location.host;
  void qc15ConnectUI(create);
 },nick,create,code);
 const ready=h=>poll(()=>h('worldLoaded&&qc15Room?.ready'),90000);
 await open(host,'SkeletonHost',true);await ready(host);
 await open(guest,'SkeletonGuest',false,await host('qc15Room.code'));await ready(guest);
 const launched=await host(()=>{
  qcTickFrozen=true;gamerules.doMobSpawning=false;
  qcTimeCommandNext(['set','midnight']);
  const [x,y,z]=[C+6.5,H-13,C+8.5];
  Object.assign(P,{x,y,z,hp:20,yaw:0,pitch:0,fly:false});eyeOffset=1.6;
  for(let zz=Math.floor(z)-5;zz<=Math.floor(z);zz++){
   setBlock(Math.floor(x),y-1,zz,3,true);setBlock(Math.floor(x),y,zz,0,true);setBlock(Math.floor(x),y+1,zz,0,true);
  }
  if(!spawnEggMob(EGG_ID.get('skeleton'),x,y,z-4,{qcUndeadLoadout:{weapon:[92,null],armor:[]}}))throw Error('LAN skeleton');
  const m=mobs.at(-1);m.qcUndeadWindup=.02;m.qcUndeadDrawTime=.58;
  updateMobs(.05);
  globalThis.cadenceHostSkeleton=m;
  return qcMobShots.length===1&&qc15ObjectFrame(qc15Room).bolts.some(b=>b[1]===93);
 });
 assert(launched,'first host AI shot');
 await poll(()=>guest('qc15NetBolts.size===1&&qcMobShots.length===0'),10000);
 const second=await host(()=>{
  const m=globalThis.cadenceHostSkeleton,shot=qcMobShots.shift();qcDisposeMobShot(shot);
  const initial=m.qcVolley;
  for(let i=0;i<46;i++)updateMobs(.05); // 2.30 s, below the new minimum.
  const rapid=qcMobShots.length;
  for(let i=0;i<20&&!qcMobShots.length;i++)updateMobs(.05);
  return {initial,rapid,later:qcMobShots.length,replica:qc15ObjectFrame(qc15Room).bolts.some(b=>b[1]===93)};
 });
 assert(second.initial>=1.76&&!second.rapid&&second.later===1&&second.replica,JSON.stringify(second));
 assert.deepEqual(log,[]);
 console.log('PASS actual LAN guest displays host-created arrow, no guest-side AI shots and no early second shot',second);

} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
