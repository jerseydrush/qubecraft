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
const root=await mkdtemp(join(tmpdir(),'qubecraft-panorama-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Panorama fixture timed out: '+log.join('\n'));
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
 await poll(()=>run("typeof qc15NetTick==='function'&&typeof previewWaterFound!=='undefined'&&previewWaterFound&&!qcPreviewJob"));
 const panorama=await run("("+function(){
  const result={water:previewWaterFound,eye:0,draw:0,look:[],rev:qcPreviewRevision,stable:cfg.smoothLighting};
  for(const t of [7000,13000,21000]){
   qcPreviewDrawn=-1;renderPanorama(t);preview.updateMatrixWorld(true);previewCamera.updateMatrixWorld(true);
   const ray=new THREE.Raycaster();let hits=0;
   for(let x=-6;x<=6;x++)for(let y=-4;y<=4;y++){
    ray.setFromCamera(new THREE.Vector2(x/7,y/5),previewCamera);
    const first=ray.intersectObjects(preview.children,true)[0]?.object;
    if(first?.material===qcPreviewMaterials[1])hits++;
   }
   result.look.push(hits);result.eye=previewCamera.position.y;
  }
  const old=renderer.render;renderer.render=(...args)=>{result.draw++;return old.call(renderer,...args)};
  try{qcPreviewDrawn=-1;renderPanorama(25000);renderPanorama(25001);renderPanorama(25002);}
  finally{renderer.render=old;}
  return result;
 }.toString()+")()");
 assert(panorama.water&&panorama.rev>0,JSON.stringify(panorama));
 assert(panorama.eye<37&&panorama.look.filter(Boolean).length>=2,JSON.stringify(panorama));
 assert.equal(panorama.draw,1,'panorama presentation has a frame budget');
 const orbit=await run("("+function(){
  let previous=null,maxStep=0,minClearance=Infinity;
  for(let time=0;time<=2*Math.PI/.000061+50;time+=50){
   const a=.9+time*.000061,x=previewTargetX+Math.cos(a)*14,z=previewTargetZ+Math.sin(a)*14;
   const y=qcPanoramaEyeHeight(x,z,previewY+Math.sin(a)*.65);
   minClearance=Math.min(minClearance,y-qcPreviewHeights[Math.floor(x)+Math.floor(z)*128]);
   if(previous!==null)maxStep=Math.max(maxStep,Math.abs(previous-y));previous=y;
  }
  const original=qcPreviewHeights;
  try{
   qcPreviewHeights=new Uint8Array(128*128);qcPreviewHeights[48+48*128]=40;
   const at=x=>qcPanoramaEyeHeight(x,48.5,28);
   return {maxStep,minClearance,early:at(46)>28,clear:at(48)===46,seam:Math.abs(at(47.999)-at(48.001))};
  }finally{qcPreviewHeights=original;}
 }.toString()+")()");
 assert(orbit.maxStep<.20&&orbit.minClearance>=6&&orbit.early&&orbit.clear&&orbit.seam<.001,JSON.stringify(orbit));
 assert(await run("qcEnterWorld([true,null,18631,'survival',{type:'flat',structures:false,biome:'Plains',difficulty:'normal',allowCheats:true}],'overworld')"),log.join('\n'));
 assert.equal(await run("cfg.smoothLighting"),panorama.stable,'real world smoothing setting untouched');
 const controls=await run("("+function(){
  playing=false;const x=43,y=36,z=43,oldMode=gameMode;gameMode='survival';
  setBlock(x-1,y-1,z,3);setBlock(x,y-1,z,3);
  const crossings=[QC_RS_BUTTON,QC_RS_BUTTON+1,...qcRSExtraButtons,QC_RS_LEVER,QC_RS_LEVER+1,
   QC_RS_REPEATER,QC_RS_COMPARATOR,QC_RS_WOOD_PLATE,QC_RS_STONE_PLATE,QC_RS_GOLD_PLATE,
   QC_RS_WIRE,QC_RAIL,QC_POWERED_RAIL,QC_DETECTOR_RAIL].map(id=>{
   setBlock(x,y,z,id);
   Object.assign(P,{x:x-.31,y,z:z+.5,ground:true,vy:0});
   move('x',.81);
   return [id,Math.abs(P.x-(x+.5))<1e-8&&P.y===y&&collides(x+.5,y-.03,z+.5)];
  });
  setBlock(x,y,z,QC_RS_BUTTON);
  Object.assign(P,{x:x+.5,y,z:z+.5,yaw:0,pitch:-Math.PI/2});
  const pick=ray()?.c?.join(',')===[x,y,z].join(',');
  setBlock(x,y,z,QC_RS_BUTTON+1);
  qcBlockAxes.set(idx(x,y,z),1);
  const wallClear=qcTorchMount(x,y,z)===1&&!collides(x+.31,y,z+.5);
  qcBlockAxes.set(idx(x,y,z),5);
  const ceilingClear=qcTorchMount(x,y,z)===5&&!collides(x+.5,y+.25,z+.5);
  qcBlockAxes.delete(idx(x,y,z));setBlock(x,y,z,3);
  const solid=collides(x+.5,y,z+.5);
  gameMode=oldMode;return {crossings,pick,wallClear,ceilingClear,solid};
 }.toString()+")()");
 assert(controls.crossings.every(([,ok])=>ok)&&controls.pick&&controls.wallClear&&controls.ceilingClear&&controls.solid,JSON.stringify(controls));
 await run("show(true);worldLoaded=false;");
 await poll(()=>run("!playing&&!document.querySelector('#menu').classList.contains('hide')&&!!document.querySelector('#qc-world-load-error')"));
 assert.deepEqual(log,[]);
 console.log('PASS fixed-seed panorama with visible water and low camera, throttled preview, clean game load, visible recovery on invalid world state');
}finally{
 ws?.close();const exited=once(child,'exit').catch(()=>{});child.kill();await Promise.race([exited,pause(1500)]);await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
