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
game.server.on('request',(req,res)=>req.url==='/?tall-world-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?tall-world-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-tall-world-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Tall world fixture timed out: '+log.join('\n'));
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


 await cdp('Page.navigate',{url},sessionId);
 await poll(()=>run('typeof qcBlendDeepslateBoundary==="function"&&typeof qc15NetTick==="function"'));
 await viewport(820,390);
 const result=await run((async()=>{
  const sample=()=>{
   const counts={bedrock:Array(6).fill(0),deepDiamonds:0,upperDiamonds:0,stoneDiamonds:0,slate:0,stone:0,caveRatio:0};
   let caves=0,cells=0,hash=2166136261,max=0;
   for(let i=0;i<data.length;i++)hash=Math.imul(hash^data[i],16777619)>>>0;
   for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++){
    const h=qcAzaleaSurfaceHeights?.[x+z*N]||0;max=Math.max(h,max);
    for(let y=MIN_Y;y<H;y++){
     const id=get(x,y,z);
     if(id===11&&y<MIN_Y+6)counts.bedrock[y-MIN_Y]++;
     if(id===7908){if(y<=-50)counts.deepDiamonds++;else if(y<0)counts.upperDiamonds++;}
     if(id===88)counts.stoneDiamonds++;
     if(y===0){counts.slate+=+(id===QC_DEEPSLATE);counts.stone+=+(id===3);}
     if(y>=3&&y<Math.min(h-4,32)){cells++;caves+=+(id===0);}
    }
   }
   counts.caveRatio=cells?caves/cells:0;
   return {bounds:[MIN_Y,H],gen:generatorVersion,max,hash,counts,depth:qcWorldMetadata(worldPayload()).height};
  };
  const seed=42;
  const config={type:'biome',biome:'Mountains',structures:false,allowCheats:true};
  const open=(world=null,configOverride=config)=>qcEnterWorld([true,world||{seed,generatorVersion:22,v:'1.6.2',mode:'creative',edits:{},qcDepthVersion:1,qcOceanRuinsEnabled:true,qcOceanRuinClusters:true,qcWarmOceansEnabled:true,qcSparseCaveLavaEnabled:true,qcDirtPocketsEnabled:true,qcFancyOakEnabled:true,qcMountainOresEnabled:true,qcDeepPowderEnabled:true,qcDeepSurfaceClassic:false,worldConfig:configOverride},seed,'creative',configOverride],'overworld');
  if(!await open())throw Error('new world did not start');
  const tall=sample();
  if(!await open())throw Error('second generation failed');
  const deterministic=sample().hash===tall.hash;
  setBlock(7,128,7,3,true);setBlock(9,-63,9,3,true);
  const save=structuredClone(worldPayload());
  const indexes=[idx(7,128,7),idx(9,-63,9)].map(qcIndexY);
  if(!await open(save))throw Error('new save failed to reload');
  const kept=[get(7,128,7),get(9,-63,9)];
  const boundsChecks=[inside(7,128,7),inside(7,129,7),inside(7,-64,7),inside(7,-65,7)];
  const oldKey=(x,y,z)=>x+128*(z+128*(64+y+32));
  const oldSave={seed,generatorVersion:21,v:'1.6.1',mode:'creative',edits:{[oldKey(9,-19,9)]:3},qcDepthVersion:1,worldConfig:config};
  if(!await open(oldSave))throw Error('old save failed to reload');
  const legacy=sample(),oldKept=get(9,-19,9);
  if(!await open(null,{...config,biome:'Ocean'}))throw Error('ocean did not start');
  const ocean={sea:qcSeaLevel(),top:get(64,63,64),airAbove:get(64,64,64),floor:qcAzaleaSurfaceHeights[64+64*N]};

  const inspect=mask=>{
   const visited=new Uint8Array(data.length),pending=new Int32Array(data.length),sizes=[];
   const marked=k=>k>=0&&((mask[k>>>3]>>>(k&7))&1);
   for(let k=0;k<data.length;k++){
    if(visited[k]||!marked(k))continue;
    let head=0,tail=1,lo=H,hi=MIN_Y;pending[0]=k;visited[k]=1;
    while(head<tail){
     const p=pending[head++],x=p%N,z=(p/N|0)%N,y=qcIndexY(p);
     lo=Math.min(lo,y);hi=Math.max(hi,y);
     for(const [a,b,c] of [[x-1,y,z],[x+1,y,z],[x,y-1,z],[x,y+1,z],[x,y,z-1],[x,y,z+1]]){
      const j=idx(a,b,c);if(!marked(j)||visited[j])continue;
      visited[j]=1;pending[tail++]=j;
     }
    }
    sizes.push({voxels:tail,lo,hi});
   }
   let hash=2166136261;
   for(const v of mask)hash=Math.imul(hash^v,16777619)>>>0;
   return {sizes:sizes.sort((a,b)=>b.voxels-a.voxels),hash};
  };
  const fn=qcPlanConnectedCaves,plans=[];
  qcPlanConnectedCaves=function*(heights){
   const mask=yield* fn(heights);plans.push(inspect(mask));return mask;
  };
  const nextConfig={type:'biome',biome:'Plains',structures:false,allowCheats:true};
  const fresh=(seed,biome='Plains')=>qcEnterWorld([true,null,seed,'creative',{...nextConfig,biome}],'overworld');
  if(!await fresh(42))throw Error('v23 cave world did not start');
  const actualVersion=generatorVersion,newDepth=qcWorldMetadata(worldPayload()).height;
  const newBounds=[inside(7,-64,7),inside(7,-65,7),inside(7,127,7),inside(7,128,7)];
  const terrain=Uint16Array.from(data),newIndexes=[idx(7,127,7),idx(9,-63,9)];
  setBlock(7,127,7,3,true);setBlock(9,-63,9,3,true);
  const fromFirst=structuredClone(worldPayload());
  if(!await qcEnterWorld([true,fromFirst],'overworld'))throw Error('v25 save failed to reload');
  const v25Edits=[get(7,127,7),get(9,-63,9),get(7,128,7)];
  qcPlanConnectedCaves=fn;
  const saved25={...fromFirst,generatorVersion:25,edits:{}};
  if(!await qcEnterWorld([true,saved25],'overworld'))throw Error('v25 world did not start');
  const newCaves=new Set();let otherChanges=0,deepChanges=0,minRoof=Infinity;
  for(let y=MIN_Y;y<H;y++){
   const row=idx(0,y,0);
   for(let i=0;i<N*N;i++)if(data[row+i]!==terrain[row+i]){
    if(y<10)deepChanges++;
    if(terrain[row+i]===0&&data[row+i]){
     newCaves.add(row+i);minRoof=Math.min(minRoof,qcAzaleaSurfaceHeights[i]-y);
    }else otherChanges++;
   }
  }
  const upper=[];
  for(const start of newCaves){
   const queue=[start],bounds=[N,H,N,0,MIN_Y,0];newCaves.delete(start);
   for(let i=0;i<queue.length;i++){
    const k=queue[i],x=k%N,y=qcIndexY(k),z=(k/N|0)%N;
    bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.min(bounds[2],z);
    bounds[3]=Math.max(bounds[3],x);bounds[4]=Math.max(bounds[4],y);bounds[5]=Math.max(bounds[5],z);
    for(const j of [k-1,k+1,k-N,k+N,k-N*N,k+N*N])if(newCaves.delete(j))queue.push(j);
   }
   upper.push({cells:queue.length,bounds});
  }
  const v26={upper,deepChanges,otherChanges,minRoof};
  const terrain25=Uint16Array.from(data);
  const oldTall={...fromFirst,generatorVersion:24,edits:{}};
  if(!await qcEnterWorld([true,oldTall],'overworld'))throw Error('v24 world did not start');
  let changed=0;
  for(let y=MIN_Y;y<128;y++){
   const a=idx(0,y,0),b=(y<0?192+y:y)*N*N;
   for(let i=0;i<N*N;i++)changed+=+(data[a+i]!==terrain25[b+i]);
  }
  const oldIndexes=[idx(7,127,7),idx(9,-63,9)];
  setBlock(7,128,7,3,true);setBlock(9,-63,9,3,true);
  const v24Save=structuredClone(worldPayload());
  if(!await qcEnterWorld([true,v24Save],'overworld'))throw Error('v24 save failed to reload');
  const v24={gen:generatorVersion,depth:qcWorldMetadata(worldPayload()).height,edits:[get(7,128,7),get(9,-63,9)]};
  qcPlanConnectedCaves=function*(heights){
   const mask=yield* fn(heights);plans.push(inspect(mask));return mask;
  };
  if(!await fresh(777))throw Error('different v23 world did not start');
  qcPlanConnectedCaves=fn;
  if(!await fresh(42,'Warm Ocean'))throw Error('v23 ocean did not start');
  const water={level:qcSeaLevel(),top:qcOceanTopY(),block:get(64,62,64),air:get(64,63,64),surface:62+waterHeight(64,62,64)/16};
  if(!await fresh(42,'Winter'))throw Error('v23 Winter did not start');
  const x=64,z=64,y=qcOceanTopY();
  for(let b=y+1;b<H;b++)if(get(x,b,z))setBlock(x,b,z,0,true);
  setBlock(x,y-1,z,9,true);setBlock(x,y,z,9,true);wl.delete(idx(x,y,z));wl.delete(idx(x,y-1,z));
  const ice={freeze:qcFreezeSurfaceWater(x,z),at:get(x,y,z),below:get(x,y-1,z),above:get(x,y+1,z),top:y};

  return {tall,legacy,deterministic,indexes,kept,boundsChecks,oldKept,ocean,plans,actualVersion,water,ice,v26,newDepth,newBounds,v25Edits,v24,changed,newIndexes,oldIndexes,
   other:['nether','end','sift'].map(dim=>[qcDimensionMinY(dim),qcDimensionHeight(dim)])};
 }).toString().replace(/^/, '(').concat(')()'));
 assert.deepEqual(result.tall.bounds,[-64,129]);
 assert.equal(result.tall.gen,22);
 assert.equal(result.tall.depth,193);
 assert(result.tall.max>=92&&result.tall.max<120);
 const a=result.tall.counts,b=result.legacy.counts;
 assert.equal(a.bedrock[0],126**2);
 assert(a.bedrock[1]>a.bedrock[2]&&a.bedrock[2]>a.bedrock[3]&&a.bedrock[3]>a.bedrock[4]&&a.bedrock[4]>0);
 assert.equal(a.bedrock[5],0);
 assert(a.deepDiamonds>0&&a.upperDiamonds>0&&a.stoneDiamonds>0);
 assert(a.deepDiamonds/14>a.upperDiamonds/50*1.5);
 assert(a.slate>10000&&a.stone===0);
 assert(a.caveRatio<b.caveRatio*.82,JSON.stringify({a,b}));
 assert.deepEqual(result.legacy.bounds,[-32,64]);
 assert.equal(result.legacy.gen,21);
 assert.equal(result.legacy.depth,96);
 assert.equal(result.oldKept,3);
 assert(result.deterministic);
 assert.deepEqual(result.indexes,[128,-63]);
 assert.deepEqual(result.kept,[3,3]);
 assert.deepEqual(result.boundsChecks,[true,false,true,false]);
 assert.deepEqual(result.other,[[0,64],[0,64],[0,64]]);
 assert.equal(result.ocean.sea,63);assert.equal(result.ocean.top,9);assert.equal(result.ocean.airAbove,0);assert(result.ocean.floor<63);

 assert.equal(result.actualVersion,26);
 assert.equal(result.newDepth,192);
 assert.deepEqual(result.newBounds,[true,false,true,false]);
 assert.deepEqual(result.v25Edits,[3,3,0]);
 assert.deepEqual(result.v24,{gen:24,depth:193,edits:[3,3]});
 assert.equal(result.changed,0,'v24 and v25 shared range must generate identical terrain');
 assert.equal(result.v26.deepChanges,0);
 assert.equal(result.v26.otherChanges,0);
 assert(result.v26.minRoof>=10,JSON.stringify(result.v26));
 const upper=result.v26.upper.filter(c=>c.cells>40).sort((a,b)=>b.cells-a.cells);
 assert(upper.length>=2&&upper.length<=3,JSON.stringify(result.v26));
 const room=upper[0],width=Math.max(room.bounds[3]-room.bounds[0]+1,room.bounds[5]-room.bounds[2]+1),height=room.bounds[4]-room.bounds[1]+1;
 assert(room.cells>=180&&width>=2*height&&width>=13,JSON.stringify(room));
 assert(upper.slice(1).every(c=>c.cells<room.cells),JSON.stringify(upper));
 assert(upper.reduce((sum,c)=>sum+c.cells,0)<2400,JSON.stringify(upper));
 assert.equal(result.newIndexes[0],result.oldIndexes[0]);
 assert.equal(result.newIndexes[1]+128*128,result.oldIndexes[1]);
 const [newPlan,reloaded,anotherSeed]=result.plans;
 for(const {sizes} of result.plans){
  const major=sizes.filter(s=>s.voxels>=500);
  assert(major.length>=1&&major.length<=3,JSON.stringify(sizes));
  assert(major.some(s=>s.lo<=-50&&s.hi>=30),JSON.stringify(major));
  assert(major.reduce((sum,s)=>sum+s.voxels,0)>32000,JSON.stringify(major));
  assert(sizes.filter(s=>s.voxels<500).reduce((sum,s)=>sum+s.voxels,0)<100,JSON.stringify(sizes));
 }
 assert.equal(newPlan.hash,reloaded.hash);
 assert.notEqual(newPlan.hash,anotherSeed.hash);
 assert.deepEqual(result.water,{level:63,top:62,block:9,air:0,surface:63});
 assert.deepEqual(result.ice,{freeze:true,at:56,below:9,above:0,top:62});

 assert.deepEqual(log,[]);
 console.log('PASS v26 shallow cavities, exact 192-layer bounds and terrain parity, legacy v24 edits/height, connected caves, sea plane and v21/v22 compatibility',JSON.stringify(result));
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}