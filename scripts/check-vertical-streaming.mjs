import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:true});
game.server.listen(0,'127.0.0.1');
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
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 });
 async function page(mobile=true){
  const {browserContextId}=await cdp('Target.createBrowserContext');
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);
  const run=async expression=>{
   if(typeof expression==='function')expression='('+expression.toString()+')()';
   const m=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
   if(m.exceptionDetails)throw Error([m.exceptionDetails.exception?.description||m.exceptionDetails.text,...log].join("\n"));
   return m.result.value;
  };
  if(mobile)await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5},sessionId);
 await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  run.reload=async()=>{
   await run('window.qcReloadProbe=1');await cdp('Page.reload',{},sessionId);
   await poll(()=>run('!window.qcReloadProbe && typeof qc15MeshFramePolicy==="function" && typeof qcSetupControls==="function"'));
  };
  run.mouse=(type,x,y,buttons)=>cdp('Input.dispatchMouseEvent',{type,x,y,clickCount:1,button:'right',buttons},sessionId);
  return run;
 }

 const desktop=await page(false);
 const desktopCfg=await desktop(()=>{
  qcSetupControls();
  return {touch,coarse:qcFastChunkPointer.matches,enabled:qcFastChunkDevice(),hidden:$('qc-fast-chunks').closest('label').classList.contains('hide'),
   policy:['low','medium','high'].map(profile=>qc15MeshFramePolicy(1,profile,false))};
 });
 const normalPolicies=[{ms:2,maxCommits:1,maxIterations:3},{ms:3,maxCommits:1,maxIterations:3},{ms:4,maxCommits:2,maxIterations:3}];
 assert(!desktopCfg.coarse&&!desktopCfg.enabled&&desktopCfg.hidden,JSON.stringify(desktopCfg));
 assert.deepEqual(desktopCfg.policy,normalPolicies);

 const host=await page();
 const inspect=()=>host(()=>{
  qcSetupControls();qcApplyControlsLanguage();
  return {pref:cfg.fastChunks,enabled:qcFastChunkDevice(),checked:$('qc-fast-chunks').checked,hidden:$('qc-fast-chunks').closest('label').classList.contains('hide'),
   policy:['low','medium','high'].map(profile=>qc15MeshFramePolicy(1,profile,false))};
 });
 const exactPolicies=[{ms:10,maxCommits:4,maxIterations:12},{ms:13,maxCommits:6,maxIterations:12},{ms:16,maxCommits:6,maxIterations:12}];
 const fresh=await inspect();
 assert(fresh.pref&&fresh.enabled&&fresh.checked&&!fresh.hidden,JSON.stringify(fresh));
 assert.deepEqual(fresh.policy,exactPolicies);
 const hybrid=await host(()=>{
  Object.defineProperty(qcFastChunkPointer,'matches',{value:false,configurable:true});
  try{
   qcSetupControls();
   return touch&&!qcFastChunkDevice()&&$('qc-fast-chunks').closest('label').classList.contains('hide')&&qc15MeshFramePolicy(1,'low',false).ms===2;
  }finally{delete qcFastChunkPointer.matches;qcSetupControls()}
 });
 assert(hybrid,'touch events alone must not enable the mode on a mouse-primary device');
 const labels=await host(()=>{
  const previous=cfg.lang;
  try{return ['en','ru','uk','es'].map(lang=>{cfg.lang=lang;qcApplyControlsLanguage();return $('lbl-qc-fast-chunks').textContent})}
  finally{cfg.lang=previous;qcApplyControlsLanguage()}
 });
 assert.deepEqual(labels,['Fast chunk loading','Быстрая подгрузка чанков','Швидке завантаження чанків','Carga rápida de chunks']);
 await host("store('qc_cfg',{lang:'ru',showClouds:true})");
 await host.reload();
 const previousVersion=await inspect();
 assert(previousVersion.pref&&previousVersion.checked&&!previousVersion.hidden);
 assert.strictEqual(await host("$('lbl-qc-fast-chunks').textContent"),'Быстрая подгрузка чанков');
 assert.strictEqual(await host("$('qc-fast-chunks').click();load('qc_cfg').fastChunks"),false);
 await host.reload();
 const disabled=await inspect();
 assert(!disabled.pref&&!disabled.checked&&!disabled.hidden);
 assert.deepEqual(disabled.policy,normalPolicies);
 assert.strictEqual(await host("$('qc-fast-chunks').click();load('qc_cfg').fastChunks"),true);
 await host.reload();
 assert.deepEqual((await inspect()).policy,exactPolicies);
 console.log('PASS defaults on only for mobile, four labels, previous settings, desktop bounds and both choices persist across reload');

 const entered=await host("qcEnterWorld([true,null,18631,'creative',{type:'flat',structures:false,biome:'Plains',allowCheats:true}],'overworld')");
 assert(entered,log.join('\n'));
 await host("show(true)");
 await poll(()=>host("worldLoaded&&!qcWorldLoading&&playing&&!!qc15MeshApi")).catch(async e=>{console.log(await host("({worldLoaded,qcWorldLoading,playing,api:!!qc15MeshApi,hidden:document.hidden,panoramaMenu})"),log);throw e});

 const caps=await host(()=>{
  const original={quality:qcQualityProfile,advance:qc15MeshAdvance,pick:qc15MeshPick,fill:qc15MeshFillSlot,fast:cfg.fastChunks,queue:qcWorldMeshQueue,playing,
   commits:qc15MeshStats.commits,now:Object.getOwnPropertyDescriptor(performance,'now')};
  const rows=[];
  try{
   Object.defineProperty(performance,'now',{configurable:true,value:()=>100});
   playing=false;qcWorldMeshQueue=new Set([0]);qc15MeshPick=()=>0;qc15MeshFillSlot=()=>false;
   for(const accelerated of [true,false])for(const profile of ['low','medium','high']){
    cfg.fastChunks=accelerated;qcQualityProfile={name:profile};let commits=0,iterations=0;
    qc15MeshAdvance=()=>{commits++;qc15MeshStats.commits++};flushChunks();
    qc15MeshAdvance=()=>{iterations++};flushChunks();
    rows.push({accelerated,profile,commits,iterations,ms:qc15MeshStats.budgetMs});
   }
  }finally{
   if(original.now)Object.defineProperty(performance,'now',original.now);else delete performance.now;
   qcQualityProfile=original.quality;qc15MeshAdvance=original.advance;qc15MeshPick=original.pick;qc15MeshFillSlot=original.fill;
   cfg.fastChunks=original.fast;qcWorldMeshQueue=original.queue;playing=original.playing;qc15MeshStats.commits=original.commits;
  }
  return rows;
 });
 for(const [i,row] of caps.entries()){
  const expect=i<3?exactPolicies[i]:normalPolicies[i-3];
  assert.deepEqual([row.ms,row.commits,row.iterations],[expect.ms,expect.maxCommits,expect.maxIterations],JSON.stringify(row));
 }
 console.log('PASS real scheduler applies exact high-throughput and default frame-loop limits',caps);
 await host("$('qc-fast-chunks').click()");

 const data=await host(()=>{
  const previous={playing,fast:qc15FastFrameRun,last:qc15LastFlush};
  let budget;
  try {
   playing=true;qc15LastFlush=0;qc15FastFrameRun=0;
   for(let i=1;i<=12;i++)budget=qc15MeshBudget(i*16.67,'low',true);
   const good=budget;
   const slow=qc15MeshBudget(255,'low',true),idle=qc15MeshBudget(270,'low',false);
   Object.assign(P,{vx:0,vz:-7,yaw:0,fly:true});
   qc15SetStreamFocus(-1,-1,4096);
   const focus={...qc15StreamFocus},key=qc15OverlayKey(P.x,P.z);
   const before=qc15MeshScore(key-2*CHUNKS,focus,1024),behind=qc15MeshScore(key+2*CHUNKS,focus,1024);
   Object.assign(P,{vx:0,vz:0,vy:0,fly:false});
   qc15SetStreamFocus(-1,-1,4096);
   return {good,slow,idle,touch,fast:focus.mobileFast,stationary:qc15StreamFocus.mobileFast,ahead:focus.aheadZ,before,behind,limits:[MIN_Y,H]};
  }finally{playing=previous.playing;qc15LastFlush=previous.last;qc15FastFrameRun=previous.fast;}
 });
 assert.deepEqual(data.limits,[-64,128]);
 assert(data.touch&&data.fast&&!data.stationary&&data.ahead<-10&&data.before<data.behind,JSON.stringify(data));
 assert(data.good.boost&&data.good.ms>2&&data.good.ms<=3);
 assert.deepEqual(data.slow,{ms:2,boost:false});
 assert.deepEqual(data.idle,{ms:2,boost:false});
 console.log('PASS touch look-ahead, normal standing budget, capped boost, and slow-frame cutoff',data);
 const f=await host(()=>{
  playing=false;cfg.dist=44;P.y=112;
  const x=(Math.floor(P.x/C)*C)+5,z=(Math.floor(P.z/C)*C)+5,y=-56,key=qc15OverlayKey(x,z);
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)setBlock(x+dx,y+dy,z+dz,0,true);
  setBlock(x,y,z,4,true);
  setBlock(x,-33,z,3,true);setBlock(x,-32,z,3,true);
  const edge=(Math.floor(x/C)+1)*C,cx=x/C|0,cz=z/C|0;
  setBlock(edge,110,z,4,true);
  const halo=qc15FaceSnapshot(cx,cz,96,H);
  setBlock(x,127,z,4,true);
  const capBand=qc15FaceSnapshot(cx,cz,96,H);
  const previous={lighting:qcMeshLighting,quality:qcQualityProfile,building:qcLavaLightBuilding};
  let sparse;
  try{
   qcQualityProfile={name:'low'};qcLavaLightBuilding=true;
   const count=plan=>{
    qcMeshLighting={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};qcLavaLightCache.clear();
    const rows=qcBuildMeshRows(cx,cz,plan,true,true,null,true,false,96,H);let n=0,step;
    while(!(step=rows.next()).done)n++;
    return {n,mesh:JSON.stringify(step.value)};
   };
   const worker=count(qc15MeshApi.buildFacePlan(capBand)),fallback=count(null);
   sparse={worker:worker.n,fallback:fallback.n,equal:worker.mesh===fallback.mesh};
  }finally{
   qcQualityProfile=previous.quality;qcMeshLighting=previous.lighting;qcLavaLightBuilding=previous.building;qcLavaLightCache.clear();
  }
  const a=qc15FaceSnapshot(key%CHUNKS,key/CHUNKS|0,-64,-32),b=qc15FaceSnapshot(key%CHUNKS,key/CHUNKS|0,-32,0);
  const col=(x%16)*16+(z%16),below=qc15MeshApi.buildFacePlan(a)[col*32+31],above=qc15MeshApi.buildFacePlan(b)[col*32];
  globalThis.qcSectionFixture={x,y,z,key,disposed:0};
  return {key,below,above,upper:qc15SectionTop(qc15SectionCount()-1),withinNearRadius:qc15SectionFloorAt(20,1)===0,haloOnly:!halo.occupied&&halo.voxels.includes(4),capOwned:capBand.occupied,sparse};
 });
 assert(!(f.below&8)&&!(f.above&4)&&f.upper===128&&f.withinNearRadius,JSON.stringify(f));
 assert(f.haloOnly&&f.capOwned&&f.sparse.equal&&f.sparse.worker<f.sparse.fallback/20,JSON.stringify(f));
 const read=()=>host(()=>{
  const {x,y,z,key,disposed}=qcSectionFixture,bands=qc15MeshSections.get(key);
  const has=(s,owner)=>bands?.get(s)?.meshes.some(m=>qc15OwnerSpan(m.userData.qcChunkOwners,owner)>=0)||false;
  return {value:get(x,y,z),cap:get(x,127,z),floor:qc15SectionFloor,deep:has(0,qc15OverlayOwner(x,y,z)),
   top:has(5,qc15OverlayOwner(x,127,z)),disposed,bands:[...(bands?.keys()||[])],stats:{...qc15MeshStats}};
 });
 await poll(async()=>{const a=await read();return a.top&&a.floor===2&&!a.bands.includes(0)&&a.stats.emptySectionsSkipped>0}).catch(async e=>{console.log(await read(),log);throw e});
 const surface=await read();
 assert(surface.stats.emptySectionsSkipped>0,JSON.stringify(surface));
 assert.equal(surface.value,4);

 const preemption=await host(()=>{
  const prev={focus:{...qc15StreamFocus},queue:qcWorldMeshQueue,jobs:new Map(qc15MeshJobs)};
  try{
   qc15MeshJobs.clear();
   const player=4+4*CHUNKS,seam=player-1,far=1;
   Object.assign(qc15StreamFocus,{x:64.2,z:72,player,target:-1,limit:10000});
   qcWorldMeshQueue=new Set([far]);
   const farIgnored=!qc15MeshCanPreemptNear();
   qcWorldMeshQueue.add(player);
   const playerRetained=qc15MeshCanPreemptNear();
   qc15MeshJobs.set(player,{section:-1});
   const activeSkipped=!qc15MeshCanPreemptNear();
   qcWorldMeshQueue.add(seam);
   const seamRetained=qc15MeshCanPreemptNear();
   qcWorldMeshQueue.delete(seam);
   qc15StreamFocus.target=far;
   return {farIgnored,playerRetained,activeSkipped,seamRetained,targetRetained:qc15MeshCanPreemptNear()};
  }finally{
   Object.assign(qc15StreamFocus,prev.focus);qcWorldMeshQueue=prev.queue;qc15MeshJobs.clear();
   for(const [key,job] of prev.jobs)qc15MeshJobs.set(key,job);
  }
 });
 assert(Object.values(preemption).every(Boolean),JSON.stringify(preemption));
 const emptyKey=f.key-1;
 await poll(()=>host("qc15MeshSections.get("+emptyKey+")?.get(5)?.meshes.length===0"));
 const replay=await host(()=>{
  const key=qcSectionFixture.key-1,x=(key%CHUNKS)*C+7,z=(key/CHUNKS|0)*C+7,y=126;
  const empty=qc15MeshSections.get(key).get(5);
  setBlock(x,y,z,4,true);
  globalThis.qcEmptyReplay={x,y,z,key,previous:empty.revision};
  return empty.meshes.length===0&&get(x,y,z)===4;
 });
 assert(replay);
 await poll(()=>host("(()=>{const {x,y,z,key,previous}=qcEmptyReplay,s=qc15MeshSections.get(key)?.get(5);return s?.revision>previous&&s.meshes.some(m=>qc15OwnerSpan(m.userData.qcChunkOwners,qc15OverlayOwner(x,y,z))>=0)})()"));
 console.log('PASS speculative preemption guard preserves target/player/seam, and empty sector rebuilds after block placement',preemption);
 await host("P.y=-54");
 await poll(async()=>{const a=await read();return a.deep&&a.floor===0}).catch(async e=>{console.log(await read(),log);throw e});
 const down=await host(()=>{
  const f=qcSectionFixture,group=qc15MeshSections.get(f.key).get(0).meshes;
  for(const m of group)m.geometry.addEventListener('dispose',()=>f.disposed++);
  return group.length;
 });
 assert(down>0);
 await host("P.y=112");
 await poll(async()=>{const r=await read();return !r.bands.includes(0)&&r.disposed===down}).catch(async e=>{console.log(await read(),log);throw e});
 const up=await read();assert.equal(up.value,4);assert.equal(up.cap,4);assert(up.top);
 await host("P.y=-54");
 await poll(async()=>{const a=await read();return a.deep&&a.floor===0});
 const reloaded=await read();assert.equal(reloaded.value,4);
 console.log('PASS sliced meshes, worker Y halo, top placement, deep eviction/disposal and untouched edit reload',f,up.disposed);
 const old=await host("qcEnterWorld([false,{v:'1.6.1',generatorVersion:21,seed:18631,worldConfig:{type:'flat',structures:false},qcFlatTerrain:true,edits:{}}],'overworld')");
 assert(old,log.join('\n'));
 const cleared=await host("({height:[MIN_Y,H],enabled:qc15TallMeshWorld(),sections:qc15MeshSections.size,floor:qc15SectionFloor})");
 assert.deepEqual(cleared,{height:[-32,64],enabled:false,sections:0,floor:-1});
 console.log('PASS switching to a legacy world clears tall section state',cleared);
 const end=await host(async()=>{
  const config={type:'normal',biome:'Plains',structures:true,allowCheats:true};
  if(!await qcEnterWorld([true,null,69,'creative',config],'overworld')||!await qcTravel('end',false,{command:true}))throw Error('open End failed');
  show(false);panoramaMenu=false;cfg.smoothLighting=true;qc15ClearMeshJobs();
  let empty=-1,work;
  for(let z=0;z<CHUNKS;z++)for(let x=0;x<CHUNKS;x++){
   const trimmed=qc15FaceSnapshot(x,z,MIN_Y,H,true);
   if(!trimmed.occupied){empty=x+z*CHUNKS;continue}
   if(!work&&trimmed.height<H-MIN_Y-8){
    let stem=false;for(let a=x*C;a<(x+1)*C&&!stem;a++)for(let b=z*C;b<(z+1)*C&&!stem;b++)for(let y=trimmed.minY;y<trimmed.maxY;y++)if(get(a,y,b)===208){stem=true;break}
    if(stem)work={x,z,trimmed};
   }
  }
  if(empty<0||!work)throw Error('fixture needs both chorus and empty End columns');
  const {x,z,trimmed}=work,full=qc15FaceSnapshot(x,z),plan=qc15MeshApi.buildFacePlan;
  const rows=({voxels,height,minY,maxY})=>{
   qcMeshLighting={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};
   try{return qcBuildMeshRows(x,z,plan({voxels,height,width:C,flags:qc15OpaqueMeshFlags()}),false,true,null,true,false,minY,maxY).next().value;}
   finally{qcMeshLighting=null}
  };
  const before=rows(full),after=rows(trimmed),same=JSON.stringify(before)===JSON.stringify(after);
  const count=batches=>batches.reduce((n,b)=>n+b.i.length,0);
  const tile=T[208][1];let uncull;
  qcPackTiles.set(tile,true);
  try{uncull=rows(trimmed)}finally{qcPackTiles.delete(tile)}
  const emptyJob=qc15MeshPrepare(empty),skip=emptyJob.phase==='publish'&&!emptyJob.geometry.length;
  qc15MeshJobs.delete(empty);
  const a=(empty%CHUNKS)*C+3,b=(empty/CHUNKS|0)*C+3;
  qcSetTravelPoint([a+.5,35,b+.5]);P.fly=true;setBlock(a,30,b,207);
  globalThis.qcEndStreamTest={a,b,empty};
  show(true);
  return {same,skip,fullRows:full.height,trimmedRows:trimmed.height,removedIndices:count(uncull)-count(after)};
 });
 assert(end.same&&end.skip&&end.trimmedRows<end.fullRows&&end.removedIndices>0,JSON.stringify(end));
 await poll(()=>host("(()=>{const {a,b,empty}=qcEndStreamTest;return get(a,30,b)===207 && chunks[empty]?.some(m=>qc15OwnerSpan(m.userData.qcChunkOwners,qc15OverlayOwner(a,30,b))>=0)})()"));
 console.log('PASS End trimmed Y and halo preserve smooth geometry, hidden chorus faces are skipped, and a formerly empty column renders new blocks',end);
 assert.deepEqual(log,[]);
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
