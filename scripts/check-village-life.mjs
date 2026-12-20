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
const root=await mkdtemp(join(tmpdir(),'qubecraft-village-life-'));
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
  // This fixture exercises the old fixed layout without changing saved-world handling.
  const qcOpenV18Fixture=async open=>{
   const original=qcGeneratorForSave;
   qcGeneratorForSave=save=>save?original(save):18;
   try{return await open()}finally{qcGeneratorForSave=original}
  };
  const open=(s,bio,save=null)=>qcOpenV18Fixture(()=>qcEnterWorld([true,save,s,'creative',{type:'biome',biome:bio,structures:true,allowCheats:true}],'overworld'));
  if(!await open(41853,'Plains'))throw Error('Could not enter Plains village');
  const site=qcVillageSites.find(site=>site.farm);
  if(!site)throw Error('Fixture for v18 Plains village or farm not generated');
  const [x,y,z]=site.center;
  const house=[x-7,y,z-7];
  const plains=[get(house[0]-3,y,house[2]-3),get(house[0]-2,y,house[2]-3),
   get(house[0],y+6,house[2]),qcBlockAxes.get(idx(house[0],y+6,house[2]))];
  const mountedTorches=qcVillageLots.every(([dx,dz])=>{
   const entry=dz<0?1:-1,ax=x+dx,az=z+dz;
   return [[ax-2,y+1,az-1,1],[ax+2,y+1,az+1,2],[ax+1,y+1,az+entry*4,entry>0?3:4]].every(([px,py,pz,axis])=>
    get(px,py,pz)===35&&qcTorchMount(px,py,pz)===axis&&qcTorchSupported(px,py,pz,axis));
  });
  const lamp=[x+9,y,z-9],smithFixture=get(...lamp)===460&&get(lamp[0],lamp[1]+1,lamp[2])===222&&validItem(31)&&!placeable(31);
  const mats=qcVillageLots.filter(([dx,dz])=>QC_CARPETS.has(get(x+dx,y,z+dz-(dz<0?1:-1)))).length===2;
  const mason=mobs.find(m=>m.qcVillageId===site.id+'-mason');
  const masonHouse=site.houses.find(h=>h.mason)?.mason;
  const masonry=!!(mason&&masonHouse&&mason.qcProfession==='mason'&&get(...masonHouse.job)===QC_STONECUTTER&&
   get(masonHouse.job[0]-1,masonHouse.job[1],masonHouse.job[2])===QC_CLAY&&qcVillageWorkRole(QC_STONECUTTER)==='mason'&&
   QCVillageTrade.offers(mason.qcProfession).every(([a,,b])=>validItem(a)&&validItem(b)));
  const former={...P},itemBefore=hotbar[activeSlot];
  Object.assign(P,{x:lamp[0]-1.3,y:lamp[1]+.5-eyeOffset,z:lamp[2]+.5,yaw:-Math.PI/2,pitch:0});
  gameMode='survival';hotbar[activeSlot]=90;P.inv[90]=1;
  const mark=ray(),dropCount=drops.length;
  const aimed=mark?.c.every((v,i)=>v===lamp[i]);if(aimed)act(false,true);
  const smithDrop=!!(aimed&&get(...lamp)===0&&drops.slice(dropCount).some(d=>d.id===460)&&!drops.slice(dropCount).some(d=>d.id===31));
  setBlock(...lamp,460,true);setBlock(lamp[0],lamp[1]+1,lamp[2],222,true);
  hotbar[activeSlot]=itemBefore;Object.assign(P,former);gameMode='creative';
  const walls=[[-1,0],[1,0],[0,-1],[0,1]].every(([dx,dz])=>!soft(get(x+dx,y,z+dz)));
  const well=isWater(get(x,y-1,z))&&isWater(get(x,y-2,z))&&walls;
  const [bx,by,bz]=site.bell;
  build(Math.floor(bx/C),Math.floor(bz/C));
  const bellChunk=chunks[Math.floor(bx/C)+Math.floor(bz/C)*CHUNKS]?.find(m=>m.userData.qcChunkBatch===8);
  if(!bellChunk)throw Error('Bell geometry batch missing');
  renderer.compile(scene,camera);
  const node=mobs.find(m=>m.qcVillageId===site.id+'-0');
  if(!node||node.qcProfession!=='farmer')throw Error('Generated farmer missing');
  const farm=site.farm,planted=farm.plots.every(({pos:[a,b,c]})=>get(a,b-1,c)===52&&qcCrop(get(a,b,c)));
  const soil=farm.plots.find(({pos})=>qcCropInfo(get(...pos))?.family[0]===QC_WHEAT_SEEDS);
  for(const q of farm.plots){
   const crop=qcCropInfo(get(...q.pos));
   setBlock(...q.pos,crop.family[2]+(q===soil?3:0),true);
  }
  const workersBefore=drops.length;
  isNight=false;let farmTicks=0;
  for(;farmTicks<1800&&drops.length===workersBefore;farmTicks++)qcUpdateVillager(node,.05);
  const harvested=!get(...soil.pos)&&!!node.qcVillageReplant&&drops.slice(workersBefore).some(d=>d.id===QC_WHEAT);
  for(let i=0;i<10;i++)qcUpdateVillager(node,.05);
  const visiblyEmpty=!get(...soil.pos);
  for(let i=0;i<80&&node.qcVillageReplant;i++)qcUpdateVillager(node,.05);
  const replanted=harvested&&visiblyEmpty&&qcCropInfo(get(...soil.pos))?.stage===0;
  let compostTicks=0;
  for(;compostTicks<1800&&get(...farm.composter)===QC_COMPOSTER;compostTicks++)qcUpdateVillager(node,.05);
  const composted=get(...farm.composter)===QC_COMPOSTER+1&&node.qcVillageSurplus===0;
  const farmPath={farmTicks,compostTicks,node:[node.x,node.y,node.z],goal:node.qcVillageFarmTask?.approach};
  show(true);qcAudioGesture=true;qcStartSound();await audio?.resume();
  const measuredBefore=performance.now();
  Object.assign(P,{x:bx+2.5,y:by+.50-eyeOffset,z:bz+.50,yaw:Math.PI/2,pitch:0});
  hotbar[activeSlot]=0;
  const hit=ray(),oldChime=qcChime;let tones=0,ring;
  try{qcChime=(...args)=>{tones++;return oldChime(...args)};ring=hit?.c.every((part,i)=>part===site.bell[i])&&act(true,false)}finally{qcChime=oldChime}
  const audible=audio?.state==='running'&&tones===8;
  const poseAt=qcVillageBellAnimation?.at;
  if(poseAt)qcVillageBellTick(poseAt+70);
  const swing=Math.abs(qcVillageBellPose.value.w)>.05;
  qcUpdateVillager(node,.05);
  const returned=ring&&node.qcVillageBellUntil>measuredBefore&&node.qcVillageState==='home';
  node.qcVillageBellUntil=0;node.cooldown=0;
  const actorPos=[Math.floor(node.x)+.5,Math.ceil(node.y),Math.floor(node.z)+2.5];
  const cowPlaced=spawnEggMob(EGG_ID.get('cow'),...actorPos);
  const passiveIgnored=cowPlaced&&!qcVillageThreat(node);
  if(cowPlaced){const cow=mobs.pop();disposeMesh(cow.mesh)}
  const enemyPlaced=spawnEggMob(QC_ZOMBIE_VILLAGER_EGG,...actorPos);
  const beforeDanger=Math.hypot(node.x-actorPos[0],node.z-actorPos[2]);
  node.cooldown=0;
  for(let i=0;i<20;i++)qcUpdateVillager(node,.05);
  const hostileRetreat=enemyPlaced&&node.qcVillageState==='flee'&&Math.hypot(node.x-actorPos[0],node.z-actorPos[2])>beforeDanger+.6;

  const saved=worldPayload();saved.edits={...saved.edits};saved.generatorVersion=17;delete saved.qcVillagers;
  saved.edits[idx(...lamp)]=31;
  for(const key of [...qcVillageDoorways.keys(),idx(...site.bell),idx(...soil.pos),idx(...site.farm.composter)])delete saved.edits[key];
  if(!await open(41853,'Plains',saved))throw Error('Could not enter old village save');
  const legacy=qcVillageSites.length>0&&qcVillageSites.every(s=>!s.bell&&!s.farm&&!s.houses.some(h=>h.mason))&&qcNativeVillageAxes.size===0;
  const legacySmith=get(...lamp)===460&&get(lamp[0],lamp[1]+1,lamp[2])===222;
  if(!await open(41853,'Desert'))throw Error('Could not enter Desert village');
  const sand=qcVillageSites.find(site=>site.farm);
  let desert=null;
  if(sand){const [ax,ay,az]=sand.center;desert=[get(ax-10,ay,az-10),get(ax-9,ay+2,az-10),get(ax-7,ay+6,az-7)];}
  if(!await open(41853,'Taiga'))throw Error('Could not enter Taiga village');
  const spruce=qcVillageSites.find(site=>site.farm);
  const spruceRoofs=spruce&&qcVillageLots.every(([dx,dz])=>{
   const [a,b,c]=spruce.center,roofX=a+dx,roofY=b+6,roofZ=c+dz;
   for(let k=-4;k<=4;k++)if(get(roofX,roofY,roofZ+k)!==21||qcBlockAxes.get(idx(roofX,roofY,roofZ+k))!==3)return false;
   return get(roofX-3,b,roofZ-3)===21&&get(roofX-2,b+2,roofZ-3)===22;
  });
  return {spruceRoofs,mountedTorches,smithFixture,smithDrop,mats,masonry,legacySmith,plains,well,bell:get(bx,by,bz),planted,replanted,composted,farmPath,ring:Boolean(ring),bellRay:hit?.c,audible,swing,returned,passiveIgnored,hostileRetreat,legacy,desert,block:QC_VILLAGE_BELL,sandstone:QC_SANDSTONE,smooth:QC_SMOOTH_SANDSTONE};
 });
 console.log(result);
 assert.deepEqual(result.plains,[8,4,8,3]);
 assert.deepEqual(result.desert,[result.sandstone,result.smooth,result.sandstone]);
 for(const key of ['well','planted','replanted','composted','ring','audible','swing','returned','passiveIgnored','hostileRetreat','legacy','spruceRoofs','mountedTorches','smithFixture','smithDrop','mats','masonry','legacySmith'])assert.equal(result[key],true,key);
 assert.deepEqual(log,[]);
 console.log('PASS original v17 world, v18 Plains/Desert/Taiga construction, well, ripe crop work, compost and bell');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
