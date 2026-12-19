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
const root=await mkdtemp(join(tmpdir(),'qubecraft-village-work16-'));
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
  const worldConfig={type:'biome',biome:'Plains',difficulty:'peaceful',structures:true,allowCheats:true};
  const open=async(seed,save=null)=>{
   const live=qcGeneratorForSave;qcGeneratorForSave=data=>data?live(data):19;
   try{return await qcEnterWorld([true,save,seed,'survival',worldConfig],'overworld')}finally{qcGeneratorForSave=live}
  };
  let selected,layouts=new Set();
  for(const seed of [41853,23987,41854,41855,41856,41857]){
   if(!await open(seed))throw Error('Could not load village seed '+seed);
   for(const site of qcVillageSites){
    const roles=site.houses.map(h=>h.role);
    if(roles.length<2||roles.length>5||new Set(roles).size!==roles.length)throw Error('Invalid village size or duplicate role');
    if(Boolean(site.farm)!==roles.includes('farmer'))throw Error('Farm detached from profession');
    layouts.add(roles.slice().sort().join(','));
   }
   const smith=qcVillageSites.flatMap(s=>s.houses).find(h=>h.role==='smith');
   if(smith){selected={seed,smith};break}
  }
  if(!selected)throw Error('Smith not present on test seeds');
  const {smith}=selected,[x,y,z]=smith.home;
  const forge=[...qcGeneratedLoot].find(([,entry])=>entry.kind==='villageSmith');
  if(!forge)throw Error('No smith chest');
  const [key]=forge,pos=qcChestPos(key);
  if(get(...pos)!==QC_CHEST||Math.abs(pos[0]-x)+Math.abs(pos[2]-z)>3)throw Error('Chest not in smith house');
  const nearby=(id)=>[-3,-2,-1,0,1,2,3,4].some(dx=>[-3,-2,-1,0,1,2,3,4].some(dz=>[y,y+1].some(yy=>get(x+dx,yy,z+dz)===id)));
  if(!nearby(QC_GRINDSTONE)||!nearby(QC_IRON_BARS))throw Error('Forge fixtures missing');
  const seedBefore=seed, counts=new Set(), allRoles=['farmer','smith','librarian','cartographer','mason','brewer'];
  const missing=new Set(),present=new Set();
  try{
   const [sx,sy,sz]=qcVillageSites[0].center;
   for(let trial=1;trial<=360;trial++){
    seed=trial;const lots=qcVillageRandomLots(sx,sz,sy-1,qcAzaleaSurfaceHeights);
    const roles=lots.map(l=>l[2]);counts.add(roles.length);
    for(const role of allRoles)(roles.includes(role)?present:missing).add(role);
   }
  }finally{seed=seedBefore}
  if(![2,3,4].every(n=>counts.has(n))||missing.size!==allRoles.length||present.size!==allRoles.length)throw Error('Roles not independently optional');
  const loot=qcChestAt(key).filter(Boolean), num=id=>loot.find(s=>s[0]===id)?.[1]||0;
  const armor=loot.filter(([id])=>[65,66,67,68].includes(id));
  if(num(481)!==1||num(31)<2||num(31)>5||num(16)<1||num(16)>3||armor.length<1||armor.length>2)throw Error('Smith loot incorrect');
  const stock=qcChestAt(key);stock.fill(null);
  const snapshot=()=>JSON.parse(JSON.stringify(worldPayload()));
  const save=snapshot();
  const layout=()=>JSON.stringify(qcVillageSites.map(s=>[s.center,s.houses.map(h=>h.role)]));
  const initial=layout();
  if(!await open(selected.seed,save)||generatorVersion!==19||layout()!==initial||qcChestAt(key).some(Boolean))throw Error('Reload changed layout or refilled chest');
  show(true);giveToHotbar(39,1);openInv(true,false);
  const choose=(id,part)=>[...document.querySelectorAll('#craft-grid [data-qc-craft-output="'+id+'"]')].find(b=>qcCraftRecipesByButton.get(b)?.includes(part));
  const hay=choose(QC_WHEAT,39);
  if(!hay)throw Error('Hay recipe missing from survival UI');
  hay.click();
  if((P.inv[39]||0)||(P.inv[QC_WHEAT]||0)!==9)throw Error('Hay did not yield 9 wheat');
  const bread=choose(16,QC_WHEAT);
  if(!bread)throw Error('Bread recipe missing from survival UI');
  bread.click();
  if((P.inv[QC_WHEAT]||0)!==6||(P.inv[16]||0)!==1)throw Error('Bread did not consume 3 wheat');
  const legacy={...save,seed:selected.seed,generatorVersion:18,edits:{},storageChests:[],qcVillagers:undefined};
  if(!await open(selected.seed,legacy)||generatorVersion!==18||!qcVillageSites.length||
   qcVillageSites.some(s=>!['farmer','smith','librarian','cartographer'].every(r=>s.houses.some(h=>h.role===r)))||
   [...qcGeneratedLoot.values()].some(e=>e.kind==='villageSmith'))throw Error('Legacy village layout changed');
  return {generator:19,fixture:selected.seed,rolesPresent:[...present],rolesAbsent:[...missing],layouts:[...layouts],counts:[...counts].sort(),loot,recipes:'1 hay bale -> 9 wheat; 3 wheat -> 1 bread'};
 });
 console.log(result);
 assert.equal(log.length,0,log.join('\n'));
 console.log('PASS randomized professions and forge loot persistence, legacy v18, survival hay and bread crafting');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
