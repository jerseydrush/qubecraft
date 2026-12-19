import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode='private';
const relay=process.env.QC_BED_NET_RELAY||'';
const three=process.env.QC_BED_NET_THREE_FILE?await readFile(process.env.QC_BED_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-potion-disk-')):null;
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-potion-chrome-'));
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
 await host(async()=>await start(true,null,59104,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}));
 await host(()=>{cfg.captureMouse=false;show(true);for(const id of ['worlds','world-create','qc-profile-screen','qc-language-screen'])$(id).classList.add('hide')});
 const kit=await host(()=>{
  const require=(v,m)=>{if(!v)throw Error(m)};
  const row=QC16_LINGERING_BY_SPLASH.get(6406);
  require(QC16_LINGERING.size===QC_SPLASH_POTIONS.size&&QC16_TIPPED.size===QC_SPLASH_POTIONS.size,'variants missing');
  require(tr().items[row.potion]&&tr().items[row.arrow]&&qcPotionInfo(row.arrow).time<qcPotionInfo(row.potion).time,'missing labels/durations');
  const p=[Math.floor(P.x)+2,Math.floor(P.y),Math.floor(P.z)];
  setBlock(...p,QC_BREWER);
  giveToHotbar(QC_DRAGON_FLASK,1);
  qcBrewPos=p;qcBrewStore()[qcBrewKey(p)]={bottle:row.splash,fuel:1,time:0};
  qcRenderBrew();
  const button=[...$('craft-grid').querySelectorAll('button')].find(b=>b.textContent.includes(tr().items[row.potion])&&b.textContent.includes(tr().items[QC_DRAGON_FLASK]));
  require(button&&!button.disabled,'brewing choice missing');button.click();
  const s=qcBrewStore()[qcBrewKey(p)];
  require(s.time>0&&s.to===row.potion&&!P.inv[QC_DRAGON_FLASK],'brewing did not use breath');
  qcStepBrewing(6.1);require(s.bottle===row.potion,'brew output wrong');
  qcRenderBrew();
  [...$('craft-grid').querySelectorAll('button')].find(b=>b.textContent.includes(tr().items[row.potion])).click();
  require(P.inv[row.potion]===1,'failed to collect lingering potion');
  giveToHotbar(93,8);
  openInv(true,true,p);
  const craft=$('craft-grid').querySelector('[data-qc-craft-output="'+row.arrow+'"]');
  require(craft&&!craft.disabled,'arrow recipe missing');craft.click();
  require(P.inv[row.arrow]===8&&!P.inv[row.potion]&&!P.inv[93],'tipped recipe inventory mismatch');
  qcCloseInventory();show(true);
  giveToHotbar(row.potion,1);
  const slot=hotbar.indexOf(row.potion);if(slot>=0)activeSlot=slot;
  P.pitch=-1.15;qcThrowSplash(row.potion);
  for(let i=0;i<20&&qc16PotionClouds.length===0;i++)qcStepBrewing(.028);
  require(qc16PotionClouds.length===1&&!P.inv[row.potion],'throw did not create cloud or consume bottle');
  const cloud=qc16PotionClouds[0], pos=cloud.mesh.position.clone();
  P.x=pos.x;P.y=pos.y;P.z=pos.z;qcStepBrewing(.1);
  require(P.qcPoison>0&&P.qcPoison<=qcPotionInfo(row.potion).time,'cloud ignored player or applied full duration');
  P.qcPoison=0;qcStepBrewing(.6);require(!P.qcPoison,'cloud reapplied during cooldown');
  qc16TickClouds(21);require(qc16PotionClouds.length===0&&!cloud.mesh.parent,'cloud did not expire/dispose');
  return [row.potion,row.arrow];
 });
 console.log('PASS all potion variants, actual brewing and 8-arrow crafting, thrown cloud, duration, cooldown, disposal');
 const evalWith=(handle,fn,...args)=>handle('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
 await evalWith(host,([potion,arrow])=>{
  const require=(v,m)=>{if(!v)throw Error(m)};
  giveToHotbar(92,1);
  const slot=hotbar.indexOf(92);require(slot>=0,'bow missing on hotbar');activeSlot=slot;
  P.yaw=0;P.pitch=0;P.qcPoison=0;show(true);
  require(qcBowBegin('test'),'tipped-only bow refuses to draw');
  qcBowDraw.started=performance.now()-1000;qcBowRelease('test');
  require(P.inv[arrow]===7&&shots.at(-1)?.arrowId===arrow,'tipped bow did not consume or track selected arrow');
  const shot=shots.at(-1),next=shot.m.position.clone().addScaledVector(shot.v,.009);
  const mob={kind:'pig',hostile:false,x:next.x,y:next.y-.65,z:next.z,hp:10,dead:0,mesh:new THREE.Group()};
  mobs.push(mob);
  updateShots(.012);
  require(mob.hp<10&&mob.qcPotionPoison>0,'actual arrow collision did not apply effect');
  mobs.splice(mobs.indexOf(mob),1);
 },kit);
 console.log('PASS tipped-only Survival bow consumes correct ammo and collision applies poison');

 const guest=await page();
 const open=(h,nick,create,code='')=>evalWith(h,(nick,create,code)=>{
  qc15ShowNet();qc15SetMode('private');qc15Nick.value=nick;qc15Code.value=code;
  qc15PrivateUrl.value=location.origin.replace('http','ws');void qc15ConnectUI(create);
 },nick,create,code);
 const ready=handle=>poll(()=>handle('worldLoaded&&qc15Room?.ready'),90000);
 await open(host,'PotionHost',true);await ready(host);
 await open(guest,'PotionGuest',false,await host('qc15Room.code'));await ready(guest);
 await poll(()=>host("qc15Roster.some(p=>p.nick==='PotionGuest'&&p.ready)"));
 await evalWith(host,([potion])=>{
  gamerules.pvp=true;
  const member=qc15Roster.find(p=>p.nick==='PotionGuest'),a=qc15Room.accounts.get(member.id),p=new THREE.Vector3(a.p[0],a.p[1]+.3,a.p[2]);
  qc16StartCloud(p,potion,false,qc15Room.id);
  qc16TickClouds(.1);
 },kit);
 await poll(()=>guest('P.qcPoison>0&&qc16PotionClouds.some(q=>q.visualOnly)'),10000);
 await guest('qcRemoveEffects(P);qc16ClearClouds()');
 await host('qc16ClearClouds()');
 await evalWith(host,([,arrow])=>{
  const pid=qc15Roster.find(p=>p.nick==='PotionGuest').id,a=qc15Room.accounts.get(pid),[x,y,z]=a.p;
  a.qcElixirs=undefined;
  const from=new THREE.Vector3(x-.9,y+.65,z),to=new THREE.Vector3(x+.2,y+.65,z);
  if(!qc15ProjectilePlayerHit({qc15Shooter:qc15Room.id,arrowId:arrow},from,to,1))throw Error('guest arrow sweep missed');
  qc15FlushPvP(qc15Room);
 },kit);
 await poll(()=>guest('P.qcPoison>0&&P.hp<20'),10000);
 console.log('PASS two clients: host-authoritative cloud replication/effect and tipped-arrow PvP damage/effect');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
