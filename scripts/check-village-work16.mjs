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
  // This fixture exercises the old fixed layout without changing saved-world handling.
  const qcOpenV18Fixture=async open=>{
   const original=qcGeneratorForSave;
   qcGeneratorForSave=save=>save?original(save):18;
   try{return await open()}finally{qcGeneratorForSave=original}
  };
  const open=(seed,save=null,biome='Plains')=>qcOpenV18Fixture(()=>qcEnterWorld([true,save,seed,'survival',{type:'biome',biome,difficulty:'peaceful',structures:true,allowCheats:true}],'overworld'));
  const seeds=[41853,23987];
  let yes=null,no=null;
  const bedCounts=[];
  for(const seed of seeds){
   if(!await open(seed))continue;
   if(!qcVillageSites.length)continue;
   if(qcVillageSites.some(s=>s.brewer))yes??=seed;else no??=seed;
   bedCounts.push([seed,qcVillageSites.filter(s=>s.brewer).length,qcNativeVillageBeds.length,new Set(qcNativeVillageBeds.map(([a])=>qcBedColors.get(a))).size]);
   if(yes!==null&&no!==null)break;
  }
  if(yes===null||no===null)throw Error('No mixed layouts on tested seeds: '+JSON.stringify(bedCounts));
  if(!await open(yes))throw Error('Could not open brewer world again');
  const site=qcVillageSites.find(s=>s.brewer),brewer=mobs.find(m=>m.qcProfession==='brewer'&&m.qcVillageId.startsWith(site.id+'-'));
  if(!brewer)throw Error('Brewer entity missing');
  const hasBrewer=site.houses.length===5&&brewer.qcVillageJob&&get(...brewer.qcVillageJob)===QC_BREWER&&
   qcVillageWorkRole(QC_BREWER)==='brewer'&&site.houses.some(h=>h.mason)&&mobs.filter(m=>m.kind==='villager'&&m.qcVillageId.startsWith(site.id+'-')).length===6;
  const colors=new Set(qcNativeVillageBeds.map(([k])=>qcBedColors.get(k)));
  const colorful=colors.size>=5&&qcNativeVillageBeds.every(([a,b,color])=>QC_BEDS.has(color)&&qcBedColors.get(a)===color&&qcBedColors.get(b)===color);
  show(true);Object.assign(P,{x:brewer.x-.6,y:brewer.y,z:brewer.z});
  giveToHotbar(QC_EMERALD,2);
  const stockBefore=brewer.qcTradeStocks[0];
  const tradePanel=qcOpenVillageTrade(brewer);
  document.querySelector('#qc-village-trade [data-trade="0"]')?.click();
  const bought=tradePanel&&P.inv[QC_HEAL_POTION]===1&&!P.inv[QC_EMERALD]&&brewer.qcTradeStocks[0]===stockBefore-1&&!!qcPotionInfo(QC_HEAL_POTION);
  qcCloseVillageTrade(false);
  const farmer=mobs.find(m=>m.qcProfession==='farmer'&&m.qcVillageId.startsWith(site.id+'-'));
  const farm=site.farm;
  const plant=farm.plots.find(p=>p.seed===QC_WHEAT_SEEDS);
  if(!farmer||!plant)throw Error('Farmer or planted rows missing');
  for(const plot of farm.plots)setBlock(...plot.pos,plot===plant?0:qcCropByPlant.get(plot.seed)[2],true);
  const place=(resident,point)=>{const [a,b,c]=point;Object.assign(resident,{x:a+.5,y:b,z:c+.5,vx:0,vy:0,vz:0,cooldown:0})};
  place(farmer,plant.approach);
  const seedDropPos=[farmer.x,farmer.y+.1,farmer.z];
  spawnDrop(...seedDropPos,QC_WHEAT_SEEDS,0,0,0,0,20);const seedsOnGround=drops.at(-1);
  spawnDrop(...seedDropPos,31,0,0,0,0,4);const iron=drops.at(-1);
  const picked=qcVillagePickCrops(farmer,1)&&farmer.qcVillageCropStock[QC_WHEAT_SEEDS]===16&&seedsOnGround.count===4&&iron.count===4;
  seedsOnGround.delay=99;
  isNight=false;farmer.qcVillageFarmWait=0;qcUpdateVillager(farmer,.05);
  const planted=qcCropInfo(get(...plant.pos))?.stage===0&&farmer.qcVillageCropStock[QC_WHEAT_SEEDS]===15;
  farmer.qcVillageCropStock=qcVillageReadCropStock({[QC_WHEAT_SEEDS]:2});
  farmer.qcVillageSurplus=0;farm.plots.forEach(plot=>setBlock(...plot.pos,qcCropByPlant.get(plot.seed)[2],true));
  place(farmer,farm.approach);
  spawnDrop(farmer.x,farmer.y+.1,farmer.z,QC_WHEAT,0,0,0,0,1);const wheat=drops.at(-1);
  spawnDrop(farmer.x,farmer.y+.1,farmer.z,QC_CARROT,0,0,0,0,2);const carrot=drops.at(-1);
  const pickedProduce=qcVillagePickCrops(farmer,1)&&!drops.includes(wheat)&&farmer.qcVillageCropStock[QC_WHEAT]===1&&
   qcVillagePickCrops(farmer,1)&&!drops.includes(carrot)&&farmer.qcVillageCropStock[QC_CARROT]===2;
  farmer.qcVillageFarmWait=0;qcUpdateVillager(farmer,.05);
  const composted=get(...farm.composter)===QC_COMPOSTER+1&&!farmer.qcVillageCropStock[QC_WHEAT]&&
   farmer.qcVillageCropStock[QC_WHEAT_SEEDS]===2&&farmer.qcVillageCropStock[QC_CARROT]===2;
  const roads=[...qcVillageGravelRoads].filter(k=>data[k]===64).slice(0,2);
  if(roads.length!==2)throw Error('Could not find gravel roads');
  const xyz=k=>[k%N,qcIndexY(k),Math.floor(k/N)%N],below=([a,b,c])=>idx(a,b-1,c);
  const [road,editedRoad]=roads.map(xyz),under=below(road),editUnder=below(editedRoad);
  data[under]=0;data[editUnder]=0;edits[editUnder]=0;qcRepairVillageFootings();
  const footings=data[under]===3&&data[editUnder]===0;
  fallQueue.unshift(road,editedRoad);
  stepFall(.12);updateFalling(.1);
  const noCollapse=get(...road)===64&&get(...editedRoad)===0&&falling.some(f=>f.id===64&&f.x===editedRoad[0]&&f.z===editedRoad[2]);
  const save=structuredClone(worldPayload()),first=qcNativeVillageBeds[0],second=qcNativeVillageBeds[1];
  const chose=first[2]===390?391:390;
  for(const key of first.slice(0,2)){save.edits[key]=data[key];save.bedColors[key]=chose;}
  for(const key of second.slice(0,2)){save.edits[key]=data[key];delete save.bedColors[key];}
  if(!await open(yes,save))throw Error('Failed to reload village');
  const colorsSaved=first.slice(0,2).every(k=>qcBedColors.get(k)===chose)&&second.slice(0,2).every(k=>!qcBedColors.has(k));
  const savedBrewer=mobs.find(m=>m.qcVillageId===brewer.qcVillageId),savedFarmer=mobs.find(m=>m.qcVillageId===farmer.qcVillageId);
  const stockSaved=savedBrewer?.qcTradeStocks[0]===stockBefore-1&&savedFarmer?.qcVillageCropStock[QC_WHEAT_SEEDS]===2&&savedFarmer?.qcVillageCropStock[QC_CARROT]===2;
  save.generatorVersion=17;save.edits={};save.bedColors={};delete save.qcVillagers;
  if(!await open(yes,save))throw Error('Failed to reload legacy village');
  const legacy=qcNativeVillageBeds.length===0&&qcVillageSites.every(s=>!s.brewer)&&!mobs.some(m=>m.qcProfession==='brewer');
  if(!await open(41853,null,'Winter'))throw Error('Failed to open Winter village');
  const winter=qcVillageSites.find(s=>s.farm);if(!winter)throw Error('No winter farm');
  const [fx,fy,fz]=winter.center,channel=Array.from({length:5},(_,i)=>[fx-10,fy-1,fz+i-2]);
  const torches= winter.farm.torches.every(p=>get(...p)===35&&qcTorchSupported(...p,0));
  const warm=channel.every(([x,y,z])=>get(x,y,z)===9&&(qcComputeLight(x,y,z,1,0,true)>0||qcComputeLight(x,y+1,z,1,0,true)>0));
  const repeat=Math.random;try{Math.random=()=>.5;Object.assign(P,{x:fx-9.5,y:fy,z:fz+.5});gamerules.randomTickSpeed=1;qcStepSurfaceFreeze(1.2)}finally{Math.random=repeat}
  const noWinterIce=warm&&torches&&channel.every(([x,y,z])=>!qcFreezeSurfaceWater(x,z)&&get(x,y,z)===9);
  for(const p of winter.farm.torches)setBlock(...p,0,true);
  const coldControl=channel.some(([x,y,z])=>qcFreezeSurfaceWater(x,z)&&get(x,y,z)===56);
  return {noWinterIce,coldControl,yes,no,bedCounts,hasBrewer:Boolean(hasBrewer),colorful,bought,picked,planted,pickedProduce,composted,footings,noCollapse,colorsSaved,stockSaved,legacy};
 });
 console.log(result);
 for(const key of ['hasBrewer','colorful','bought','picked','planted','pickedProduce','composted','footings','noCollapse','colorsSaved','stockSaved','legacy','noWinterIce','coldControl'])assert.equal(result[key],true,key);
 assert.deepEqual(log,[]);
 console.log('PASS optional brewer and real potion trade, bed overrides, crop conservation, replants/compost, and actual gravel fall');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
