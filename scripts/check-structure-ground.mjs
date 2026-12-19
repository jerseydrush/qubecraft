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
const root=await mkdtemp(join(tmpdir(),'qubecraft-structure-ground-'));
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
  const open=(seed,biome,save=null)=>qcOpenV18Fixture(()=>qcEnterWorld([true,save,seed,'survival',{type:'biome',biome,structures:true,allowCheats:true}],'overworld'));
  const soil=(x,z,expect)=>{for(let h=expect+7;h>=expect-7;h--)if(qcTerrainNativeTop.has(get(x,h,z)))return h;return null;};
  const samples=(x,z,level,limitX,limitZ,core)=>{
   let altered=0,untouched=0,oldMax=0,newMax=0;
   const rows=[];
   for(let dz=-limitZ;dz<=limitZ;dz++)for(let dx=-limitX;dx<=limitX;dx++){
    if(!core(dx,dz))continue;
    for(const [i,j] of [[-1,0],[1,0],[0,-1],[0,1]]){
     if(core(dx+i,dz+j))continue;
     const px=x+dx+i,pz=z+dz+j,native=qcAzaleaSurfaceHeights[px+pz*N],actual=soil(px,pz,native);
     if(actual===null)continue;
     const oldStep=Math.abs(native-level),newStep=Math.abs(actual-level);
     oldMax=Math.max(oldMax,oldStep);newMax=Math.max(newMax,newStep);
     if(oldStep>1&&newStep<oldStep)altered++;
     if(actual===native)untouched++;
     rows.push({native,actual,oldStep,newStep});
    }
   }
   return {altered,untouched,oldMax,newMax,rows};
  };
  if(!await open(41853,'Plains'))throw Error('New village not loaded');
  const village=qcVillageSites.find(site=>site.farm);
  if(!village)throw Error('No v18 village');
  const [vx,vy,vz]=village.center;
  const villageEdge=samples(vx,vz,vy-1,12,11,qcVillageBaseCell);
  const villageIntact=get(...village.bell)===QC_VILLAGE_BELL&&isWater(get(vx,vy-1,vz))&&
   village.farm.plots.every(plot=>qcCrop(get(...plot.pos)));
  const edit=[vx+13,vy+4,vz];setBlock(...edit,3,true);
  const replay=structuredClone(worldPayload());
  if(!await open(41853,'Plains',replay))throw Error('Edited village reload failed');
  const editKept=get(...edit)===3;
  async function ladder(version){
   if(!await open(68271,'Winter'))throw Error('No current Winter world');
   if(version===17){
    const save=structuredClone(worldPayload());save.generatorVersion=17;save.edits={};delete save.qcBlockAxes;delete save.qcVillagers;
    if(!await open(68271,'Winter',save))throw Error('No legacy Winter world');
   }
   const row=qcIglooVillagers.find(row=>row.surface);
   if(!row)throw Error('No paired igloo in v'+version);
   const [x,sy,z]=row.surface,ground=sy-1,shaftZ=z-2,bottom=ground-11,hatch=[x,ground,shaftZ];
   const mounted=Array.from({length:11},(_,i)=>i+bottom).every(y=>get(x,y,shaftZ)===8972&&qcTorchMount(x,y,shaftZ)===3&&qcLadderSupport(x,y,shaftZ,3));
   const aim={x:x+.5,y:bottom,z:shaftZ+.35,vx:0,vy:0,vz:0,fly:false,yaw:Math.PI,pitch:0,ground:true};
   show(true);Object.assign(P,aim);
   let closedHigh=bottom;
   jumping=true;
   for(let i=0;i<160;i++){physics(.025);closedHigh=Math.max(closedHigh,P.y);}
   jumping=false;
   const closed=!!QC_PANEL_FORMS.get(get(...hatch))&&!QC_PANEL_FORMS.get(get(...hatch)).open;
   qcPanelToggle(hatch,get(...hatch));
   Object.assign(P,aim);jumping=true;
   let k=0;
   for(;k<320&&P.y<ground+1.035;k++)physics(.025);
   const high=P.y;if(high>=ground+1.035){
    jumping=false;
    for(let i=0;i<10;i++)move('z',.10);
   }
   jumping=false;
   const stepOut=P.z>=shaftZ+1.1&&!collides(P.x,P.y,P.z);
   const core=(dx,dz)=>dx*dx+dz*dz<=18||Math.abs(dx)<=1&&dz>=3&&dz<=7;
   const edge=samples(x,z,ground,5,7,core);
   const entrance=[get(x,ground,z+7),get(x,ground+1,z+7),get(x,ground+2,z+7),get(x,ground+3,z+7)];
   return {mounted,closed,closedHigh,high,exit:ground+1,stepOut,k,edge:{altered:edge.altered,untouched:edge.untouched,oldMax:edge.oldMax,newMax:edge.newMax},entrance};
  }
  const current=await ladder(18),legacy=await ladder(17);
  if(!await open(41853,'Winter'))throw Error('Could not load sloped igloo seed');
  const rough=qcIglooVillagers.find(row=>row.surface);if(!rough)throw Error('No sloped igloo');
  const [rx,ry,rz]=rough.surface,core=(dx,dz)=>dx*dx+dz*dz<=18||Math.abs(dx)<=1&&dz>=3&&dz<=7;
  const {altered,untouched,oldMax,newMax}=samples(rx,rz,ry-1,5,7,core);
  const roughIgloo={altered,untouched,oldMax,newMax};
  return {current,legacy,roughIgloo,villageIntact,editKept,villageEdge:{altered:villageEdge.altered,untouched:villageEdge.untouched,oldMax:villageEdge.oldMax,newMax:villageEdge.newMax}};
 });
 console.log(result);
 assert(result.villageIntact&&result.editKept);
 assert(result.villageEdge.altered>0&&result.villageEdge.newMax<=1);
 for(const entry of [result.current,result.legacy]){
  assert(entry.mounted&&entry.closed&&entry.stepOut,JSON.stringify(entry));
  assert(entry.closedHigh<entry.exit&&entry.high>=entry.exit);
  assert.deepEqual(entry.entrance,[15360,0,0,15360]);
 }
 assert(result.current.edge.untouched>0&&result.current.edge.newMax<=1);
 assert(result.roughIgloo.altered>0&&result.roughIgloo.untouched>0&&result.roughIgloo.oldMax>1&&result.roughIgloo.newMax<=1);
 assert.deepEqual(log,[]);
 console.log('PASS contours on v18 villages and igloos, preserved terrain edits, and real ladder ascent through the hatch for v17 and v18');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
