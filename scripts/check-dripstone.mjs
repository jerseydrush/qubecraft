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
 async function page(){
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
  await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  return run;
 }
 const host=await page();
 await host(async()=>await start(true,null,47402,'survival',{type:'flat',biome:'Plains',difficulty:'normal',structures:false}));
 const result=await host(()=>{
  const previous=qc15Room,patch=new Map(),assertions={};
  const x=Math.floor(P.x)+8,y=Math.floor(P.y)+4,z=Math.floor(P.z);
  qc15Room={host:true,patch};
  try{
   setBlock(x,y+2,z,QC_DRIPSTONE_BLOCK);
   setBlock(x,y+1,z,218);
   setBlock(x,y,z,218);
   patch.clear();
   const arrow=qcArrowModel(),v=new THREE.Vector3(20,0,0);
   arrow.position.set(x-.24,y+1.54,z+.5);scene.add(arrow);
   shots.push({kind:'arrow',m:arrow,v,t:1,recover:true,dmg:1});
   updateShots(.04);
   assertions.arrow= get(x,y+1,z)===0 && get(x,y,z)===0 && falling.filter(f=>f.x===x&&f.z===z&&f.id===218).length===2;
   assertions.patch=qc15PatchRows(qc15Room).filter(row=>row[0]===x&&row[2]===z&&row[3]===0).length===2;
   for(const [index,id] of [1593,219,1591].entries()){
    const spikeX=x+3+index*3,spikeZ=z+4;
    setBlock(spikeX,y-1,spikeZ,3);
    setBlock(spikeX,y+2,spikeZ,QC_DRIPSTONE_BLOCK);
    setBlock(spikeX,y+1,spikeZ,id);
    setBlock(spikeX,y,spikeZ,id);
    const shot=qcArrowModel();
    shot.position.set(spikeX-.24,y+1.54,spikeZ+.5);scene.add(shot);
    shots.push({kind:'arrow',m:shot,v:new THREE.Vector3(20,0,0),t:1,recover:true,dmg:1});
    updateShots(.04);
    const pending=worldPayload().falling.filter(f=>f.x===spikeX&&f.z===spikeZ&&f.id===id);
    for(let tick=0;tick<30;tick++)updateFalling(.04);
    const loot=drops.filter(d=>d.id===qcSpikeFamily(id)&&d.x===spikeX+.5&&d.z===spikeZ+.5);
    assertions['spike'+id]=get(spikeX,y+1,spikeZ)===0&&get(spikeX,y,spikeZ)===0&&
      pending.length===2&&pending.every(f=>f.recoverSpike)&&loot.length===2;
   }
   const tx=x+3;
   setBlock(tx,y-1,z,QC_DRIPSTONE_BLOCK);setBlock(tx,y,z,213);
   const trident=qcTridentModel();
   trident.position.set(tx-.24,y+.46,z+.5);scene.add(trident);
   qcTridentShots.push({m:trident,v:new THREE.Vector3(22,0,0),t:1,damage:1});
   qcTridentTick(.04);
   assertions.trident=get(tx,y,z)===0&&falling.some(f=>f.x===tx&&f.id===213);
  }finally{qc15Room=previous}
  const lx=x+7,ly=y,lz=z+3;
  setBlock(lx,ly-1,lz,3);setBlock(lx,ly,lz,LAVA_SOURCE);
  setBlock(lx+1,ly,lz,56);
  setBlock(lx-1,ly,lz,55);
  setBlock(lx,ly,lz+1,QC_POWDER_SNOW);
  setBlock(lx,ly+1,lz,1592);
  setBlock(lx,ly,lz-1,214);
  gamerules.randomTickSpeed=0;stepIceHeat(12);
  assertions.freeze=get(lx+1,ly,lz)===56&&get(lx-1,ly,lz)===55&&get(lx,ly+1,lz)===1592;
  gamerules.randomTickSpeed=1;
  for(let t=0;t<10;t++)stepIceHeat(.35);
  assertions.thaw=get(lx+1,ly,lz)===9&&get(lx-1,ly,lz)===0&&get(lx,ly,lz+1)===0&&get(lx,ly+1,lz)===0&&get(lx,ly,lz-1)===214;
  const rx=lx+5;setBlock(rx,ly-1,lz,3);setBlock(rx,ly,lz,QC_REDSTONE_TORCH);setBlock(rx+1,ly,lz,56);stepIceHeat(12);
  assertions.lowLight=get(rx+1,ly,lz)===56;
  return assertions;
 });
 assert.deepEqual(result,{arrow:true,patch:true,trident:true,spike1593:true,spike219:true,spike1591:true,freeze:true,thaw:true,lowLight:true});
 console.log('PASS arrow/trident detachment, authoritative patch, lava melt and randomTickSpeed=0');
 const density=await host(async()=>{
  const fields={qcDepthVersion:1,qcSparseCaveLavaEnabled:true,qcWarmOceansEnabled:true,qcOceanRuinsEnabled:true,qcDirtPocketsEnabled:true,qcMountainOresEnabled:true};
  const count=async version=>{
   await start(false,{...fields,mode:'creative',seed:47402,v:'1.5',generatorVersion:version,edits:{},worldConfig:{type:'normal',biome:'Plains',structures:false}});
   let pointed=0,blocks=0,columns=0,deep=0;const hash=[N,H,MIN_Y,seed];
   for(let z=0;z<N;z++)for(let x=0;x<N;x++)for(let y=MIN_Y;y<H;y++){
    const id=get(x,y,z);
    if(id===QC_DRIPSTONE_BLOCK){blocks++;if(y<0)deep++}
    if(qcIsPointedDripstone(id)){pointed++;if(qcIsPointedDripstone(get(x,y+1,z)))columns++}
   }
   return {pointed,blocks,columns,deep,hash,version:generatorVersion};
  };
  return {older:await count(13),now:await count(14),fresh:qcGeneratorForSave(null)};
 });
 assert.equal(density.older.version,13);assert.equal(density.now.version,14);
 assert(density.fresh>=14);assert.deepEqual(density.older.hash,density.now.hash);
 for(const field of ['pointed','blocks','columns','deep'])assert(density.now[field]>density.older[field],JSON.stringify(density));
 console.log('PASS generator v13 preserved; denser v14 formations and blocks',density);
 assert.deepEqual(log,[]);
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
