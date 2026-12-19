import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:false}),page=await readFile(new URL('../index.html',import.meta.url),'utf8');
const fixture=page.replace(/<script src="https:\/\/telegram.org\/js\/telegram-web-app.js"><\/script>/,
 '<script>window.Telegram={WebApp:{initData:"fixture=1",platform:"android",safeAreaInset:{top:23,left:6,bottom:15,right:7},contentSafeAreaInset:{top:8,left:0,bottom:0,right:0},onEvent(){},ready(){},expand(){}}};</script>');
const request=game.server.listeners('request')[0];
game.server.removeListener('request',request);
game.server.on('request',(req,res)=>req.url==='/?village-trade-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?village-trade-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-nether-seeds-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Village trade fixture timed out: '+log.join('\n'));
}
try{
 const [port,path]=(await poll(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);await once(ws,'open');
 let i=0;const requests=new Map();
 function cdp(method,params={},sessionId){const id=++i;return new Promise((resolve,reject)=>{requests.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));})}
 ws.on('message',raw=>{
  const m=JSON.parse(raw),waiting=requests.get(m.id);
  if(waiting){requests.delete(m.id);if(m.error)waiting.reject(Error(m.error.message));else waiting.resolve(m.result)}
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 });
 const {targetInfos}=await cdp('Target.getTargets');
 const {sessionId}=await cdp('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true});
 await cdp('Runtime.enable',{},sessionId);
 async function run(expression){
  const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
  return result.result.value;
 }
 async function viewport(width,height){
  await cdp('Emulation.setDeviceMetricsOverride',{mobile:true,width,height,deviceScaleFactor:1.25,screenOrientation:{type:width>height?'landscapePrimary':'portraitPrimary',angle:width>height?90:0}},sessionId);
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:true},sessionId);
  await pause(220);
 }

 await cdp("Page.navigate",{url},sessionId);
 await poll(()=>run("typeof qcGenerateNether===\"function\"&&typeof qc15NetTick===\"function\""));
 const metrics=await run(`(()=>{
  playing=false;qcDimName="nether";MIN_Y=0;N=128;H=64;CHUNKS=N/C;
  qcNetherLayout=2;qcFlatTerrain=false;worldConfig={type:"default",structures:false};
  const hash=initial=>{let value=initial>>>0;return {push(n){value=Math.imul(value^n,16777619)>>>0},done(){return value;}}};
  const sample=(value,version)=>{
   seed=value;generatorVersion=version;data=new Uint16Array(qcDataLength());edits={};
   for(const _ of qcGenerateNether()){}
   const raw=hash(2166136261),floor=hash(2166136261),biomes=hash(2166136261),low=hash(2166136261),lava=hash(2166136261),roof=hash(2166136261),counts={};
   let tunnelAir=0,lavaCount=0;
   for(let x=0;x<N;x++)for(let z=0;z<N;z++){
    const bm=qcDimensionBiome(x,z);counts[bm]=(counts[bm]||0)+1;for(const c of bm)biomes.push(c.charCodeAt(0));
    floor.push(qcNetherY(x,z));
    let roofY=H-3;while(roofY>H-20&&qcSolid(get(x,roofY,z)))roofY--;roof.push(roofY);
    for(let y=0;y<H;y++){
     const id=get(x,y,z);raw.push(id);lava.push(+isLava(id));if(isLava(id))lavaCount++;
     if(y>=7&&y<=9){low.push(+!id);if(!id)tunnelAir++;}
    }
   }
   return {seed:value,version,raw:raw.done(),floor:floor.done(),biomes:biomes.done(),low:low.done(),lava:lava.done(),roof:roof.done(),counts,tunnelAir,lavaCount};
  };
  const seeds=[42,777,947531];
  return {old:seeds.map(s=>sample(s,17)),fresh:seeds.map(s=>sample(s,18)),again:sample(seeds[0],18)};
 })()`);
 console.log(JSON.stringify(metrics));
 assert.deepEqual(metrics.old.map(row=>row.raw),[1306039595,4156184855,3092321268],"v17 entire block maps unchanged");
 {
  for(const key of ["raw","floor","biomes","low","lava","roof"])assert.equal(new Set(metrics.fresh.map(v=>v[key])).size,3,key);
  assert.deepEqual(metrics.fresh[0],metrics.again);
  assert(metrics.fresh.every(row=>Object.keys(row.counts).length===5&&row.tunnelAir>1000&&row.lavaCount>1000));
 }
 const frame=await run(`(()=>{
  qcDimName="sift";seed=42;qcSiftTerrainLayout=QC_SIFT_SEEDED_LAYOUT;gameMode="creative";
  const sample=version=>{
   generatorVersion=version;data=new Uint16Array(qcDataLength());edits={};
   for(const _ of qcGenerateSift()){}
   return get(N/2-2,24,N/2-4);
  };
  const legacy=sample(17),modern=sample(18),x=N/2-2,y=24,z=N/2-4;
  Object.assign(P,{x:5,y:25,z:5});
  const cases=["tnt","creeper"].map(cause=>{
   setBlock(x,y,z+1,250,true);setBlock(x,y,z-1,3,true);
   qcGameBlast(x+.5,y+.5,z+.5,cause);
   return [get(x,y,z),get(x,y,z+1),get(x,y,z-1)];
  });
  return {legacy,modern,cases};
 })()`);
 assert.deepEqual(frame,{legacy:250,modern:12090,cases:[[12090,0,0],[12090,0,0]]});
 console.log("PASS v17 Nether block snapshots preserved; v18 changes floor, roof, biome, tunnel and lava layouts per seed; repeat deterministic; new Sift portal frame resists TNT and creepers without shielding adjacent blocks");
 assert.deepEqual(log,[]);
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}