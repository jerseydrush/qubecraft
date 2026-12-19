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
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-boss-disk-')):null;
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-boss-chrome-'));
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
 async function page(mobile=false){
  const {browserContextId}=await cdp('Target.createBrowserContext');
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);
  if(mobile)await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:420,deviceScaleFactor:1,mobile:true},sessionId);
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
 await host(async()=>await start(true,null,59104,'creative',{type:'flat',biome:'Plains',difficulty:'normal',allowCheats:true,structures:false}));
 await host(()=>{
  cfg.captureMouse=false;show(true);
  for(const id of ['worlds','world-create','qc-profile-screen','qc-language-screen'])$(id).classList.add('hide');
  const dragon=qcAddMob('dragon',[P.x+4,P.y,P.z],{hp:80}),wither=qcAddMob('wither',[P.x-4,P.y,P.z],{hp:35}),warden=qcAddMob('warden',[P.x,P.y,P.z+4],{hp:20});
  if(!dragon||!wither||!warden)throw Error('boss spawn fixture');
  globalThis.bossFixture={dragon,wither,warden};
  cfg.lang='en';
  qcSetMobName(dragon,'<img src=x>');
  qcSetMobName(warden,'Deep Guardian');
  qcBossUI();
  const label=type=>$('qc-boss').querySelector('[data-boss="'+type+'"] span').textContent;
  const box=$('qc-boss');
  if(box.children.length!==3||label('dragon')!=='<img src=x>'||box.querySelector('img')||label('wither')!=='Wither'||label('warden')!=='Deep Guardian')throw Error('boss labels and DOM safety');
  if(Math.abs(box.querySelector('[data-boss=dragon] progress').value-.5)>.01)throw Error('boss health');
  cfg.lang='ru';qcBossUI();if(label('wither')==='Wither')throw Error('no localization');cfg.lang='en';
  const named=qcSpawnerSave().qcNamedMobs.filter(row=>row.name==='Deep Guardian'||row.name==='<img src=x>');
  if(named.length!==2)throw Error('boss names not persisted');
  const y=warden.y;warden.y=1000;qcBossUI();if(box.children.length!==2)throw Error('warden range');warden.y=y;
  wither.hp=0;qcBossUI();if(box.children.length!==2||box.querySelector('[data-boss=wither]'))throw Error('dead wither remains');
  wither.hp=35;qcBossUI(false);if(!box.classList.contains('hide')||box.children.length)throw Error('HUD not cleared');
 });
 console.log('PASS 3 independent boss bars, localized/name-tag text, safe name, health, range/death and clear');
 const guest=await page(true);
 const evalWith=(handle,fn,...args)=>handle('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
 const open=(h,nick,create,code='')=>evalWith(h,(nick,create,code)=>{
  qc15ShowNet();qc15SetMode('private');qc15Nick.value=nick;qc15Code.value=code;
  qc15PrivateUrl.value=location.origin.replace('http','ws');void qc15ConnectUI(create);
 },nick,create,code);
 const ready=handle=>poll(()=>handle('worldLoaded&&qc15Room?.ready'),90000);
 await open(host,'BossHost',true);await ready(host);
 await open(guest,'BossGuest',false,await host('qc15Room.code'));await ready(guest);
 await poll(()=>host("qc15Roster.some(p=>p.nick==='BossGuest'&&p.ready)"));
 await host(()=>{
  const id=qc15Roster.find(p=>p.nick==='BossGuest').id,a=qc15Room.accounts.get(id),[x,y,z]=a.p;
  for(const [i,type] of ['dragon','wither','warden'].entries()){
   const b=mobs.find(m=>m.qcType===type&&m.hp>0&&!m.dead)||qcAddMob(type,[x+3+i,y,z],{hp:34});
   if(!b)throw Error('host boss fixture '+type);
   b.x=x+3+i;b.y=y;b.z=z;b.hp=type==='dragon'?72:34;
   if(type==='dragon')qcSetMobName(b,'<img src=x>');
   if(type==='warden')qcSetMobName(b,'Deep Guardian');
  }
 });
 await poll(()=>guest("document.querySelector('#qc-boss [data-boss=dragon] span')?.textContent==='<img src=x>'&&document.querySelector('#qc-boss [data-boss=warden] span')?.textContent==='Deep Guardian'&&Math.abs(document.querySelector('#qc-boss [data-boss=dragon] progress')?.value-.45)<.01"),15000).catch(async e=>{console.error('Actor and HUD state:',await host("qc15ActorFrame(qc15Room).filter(row=>row[10]?.name)"),await guest("({guest:qc15Guest(),worldLoaded,playing,hidden:qcHudHidden(),profile:$('qc-profile-screen').className,boxes:[...$('qc-boss').children].map(n=>[n.dataset.boss,n.textContent,n.querySelector('progress').value]),actors:mobs.filter(m=>QC_TYPES[m.qcType]?.boss).map(m=>[m.qcType,m.qcName,m.hp,m.qc15Egg])})"));throw e});
 assert(await guest(()=>{const v=$('qc-boss').getBoundingClientRect();return v.width>40&&v.left>=0&&v.right<=innerWidth+1&&v.height<110}));
 console.log('PASS 2 clients: named bosses protect text and synchronize real health, stacked HUD fits mobile viewport');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
