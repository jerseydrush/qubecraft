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
const root=await mkdtemp(join(tmpdir(),'qubecraft-meat-drops-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Meat drop fixture timed out: '+log.join('\n'));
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
  else if(m.method==="Runtime.consoleAPICalled"&&m.params.type==="error")log.push(...m.params.args.map(a=>a.description||a.value));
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
 await poll(()=>run("typeof qc15NetTick==='function'&&typeof QC_RAW_CHICKEN!=='undefined'&&validItem(QC_RAW_CHICKEN)"));
 assert(await run("qcEnterWorld([true,null,18631,'survival',{type:'flat',structures:false,biome:'Plains',difficulty:'normal',allowCheats:true}],'overworld')"),log.join("\n"));
 const bySpecies=await run("("+function(){
  playing=false;gameMode="survival";gamerules.doMobSpawning=false;
  Object.assign(P,{x:30.5,y:25,z:30.5,hp:20});
  const ordinary=mobs.splice(0);for(const m of ordinary)disposeMesh(m.mesh);
  const out={};
  for(const kind of ["chicken","rabbit","cow","pig"]){
   out[kind]=[];
   for(const burning of [false,true]){
    if(!spawnEggMob(EGG_ID.get(kind),18.5,25,18.5))throw Error("Cannot create "+kind);
    const m=mobs.at(-1),before=drops.length;
    m.hp=0;m.dead=.005;if(burning)m.qcBurn=2;
    updateMobs(.016);
    out[kind].push(drops.slice(before).map(d=>d.id));
   }
  }
  return out;
 }.toString()+")()");
 for(const [kind,raw] of Object.entries({chicken:13230,rabbit:13232,cow:13234,pig:13236})){
  assert(bySpecies[kind][0].includes(raw),kind+' raw drop');
  assert(bySpecies[kind][1].includes(raw+1),kind+' cooked drop');
  for(const row of bySpecies[kind])assert(!row.includes(17)&&!row.includes(105),kind+' no generic drop');
 }
 assert(bySpecies.chicken[0].includes(94),'keeps chicken feathers');
 assert(bySpecies.cow[0].length>=2,'keeps cow leather');
 assert.deepEqual(log,[]);
 console.log('PASS distinct meat drops from four real mobs, fire-cooked counterparts and preserved side loot');
}finally{
 ws?.close();const ended=once(child,'exit').catch(()=>{});child.kill();await Promise.race([ended,pause(1500)]);await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
