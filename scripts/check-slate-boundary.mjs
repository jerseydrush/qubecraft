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
game.server.on('request',(req,res)=>req.url==='/?slate-boundary-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?slate-boundary-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-slate-transition-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Deepslate fixture timed out: '+log.join('\n'));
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
 await poll(()=>run("typeof qcBlendDeepslateBoundary===\"function\"&&typeof qc15NetTick===\"function\""));
 const result=await run(`(async()=>{
  globalThis.transitionRuns=[];
  const original=qcBlendDeepslateBoundary;
  qcBlendDeepslateBoundary=function*(){
   const before=data.slice();yield* original();
   let changes=0,wrong=0,hash=2166136261,below=0,above=0,editPos=null,flat=worldConfig.type==="flat";
   const levels=Array.from({length:14},()=>[0,0]);
   for(let i=0;i<data.length;i++){
    const y=qcIndexY(i),id=data[i];
    if(before[i]!==id){
     changes++;
     if(y<-7||y>6||!(before[i]===3&&id===QC_DEEPSLATE||before[i]===QC_DEEPSLATE&&id===3))wrong++;
     if(y>0&&id===QC_DEEPSLATE)above++;if(y<0&&id===3)below++;
     if(!editPos)editPos=[i%N,y,Math.floor(i/N)%N,id===3?QC_DEEPSLATE:3];
    }
    if(y>=-7&&y<=6){
     hash=Math.imul(hash^id,16777619)>>>0;
     if(id===3||id===QC_DEEPSLATE)levels[y+7][+(id===QC_DEEPSLATE)]++;
    }
   }
   transitionRuns.push({seed,generatorVersion,flat,changes,wrong,hash,above,below,levels,editPos});
  };
  const open=seed=>qcEnterWorld([true,{seed,generatorVersion:20,v:"1.6",mode:"creative",edits:{},qcDepthVersion:1,worldConfig:{type:"biome",biome:"Plains",structures:false,allowCheats:true}}],"overworld");
  if(!await open(42))throw Error("first world");
  const [x,y,z,block]=transitionRuns[0].editPos;setBlock(x,y,z,block);
  const save=structuredClone(worldPayload());
  if(!await qcEnterWorld([true,save],"overworld"))throw Error("reload");
  const editPreserved=get(x,y,z)===block;
  if(!await open(777))throw Error("second world");
  if(!await qcEnterWorld([true,{...save,generatorVersion:17,edits:{}}],"overworld"))throw Error("legacy world");
  return {runs:transitionRuns,editPreserved};
 })()`);
 const [first,reload,second,legacy]=result.runs;
 for(const row of [first,reload,second]){
  assert.equal(row.generatorVersion,20);assert.equal(row.wrong,0);
  assert(row.changes>1500&&row.above>300&&row.below>300,JSON.stringify(row));
  assert(row.levels.slice(5,9).every(([stone,slate])=>stone>100&&slate>100));
 }
 assert.equal(first.hash,reload.hash);assert.notEqual(first.hash,second.hash);
 assert.equal(legacy.generatorVersion,17);assert.equal(legacy.changes,0);
 assert(result.editPreserved);
 assert.deepEqual(log,[]);
 console.log("PASS two v18 seeds, deterministic save reload, player edit preserved, all non-rock voxels unchanged, v17 no-op",result.runs.map(row=>[row.seed,row.generatorVersion,row.changes,row.above,row.below]));
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}