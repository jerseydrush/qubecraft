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
const root=await mkdtemp(join(tmpdir(),'qubecraft-mining-'));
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
 await poll(()=>run("typeof qc15NetTick==='function'&&typeof qcDrawMiningDecal==='function'"));
 await run("qcEnterWorld([true,null,18631,'survival',{type:'flat',structures:false,biome:'Plains',difficulty:'peaceful',allowCheats:true}],'overworld')");
 const results=await run("("+async function(){
  renderer.setAnimationLoop(null);
  show(true);const x=40,y=32,z=40;
  P.x=x+.5;P.y=y+.5-playerHeight()+.2;P.z=z+3.2;P.yaw=0;P.pitch=0;
  const block=[x,y,z],same=hit=>hit?.c.join(',')===block.join(',');
  setBlock(...block,3);
  if(!same(ray()))throw Error('cube ray '+JSON.stringify(ray()));
  const before=$('cross').textContent;
  mining=true;handSwing=.24;updateMining(.05);
  qcDrawMiningDecal(ray(),true);
  const initial={visible:qcMiningDecal?.visible,stage:qcMiningStage.value,cross:$('cross').textContent===before};
  const shape=qcMiningDecal.geometry;
  // Drive actual first-person rendering once to finish the initial swing.
  renderHand(performance.now(),.23);const afterSwing=handSwing;
  updateMining(.08);const repeated=handSwing>.2;
  // The real decal shader must visibly draw more pixels at later stages.
  const probe=new THREE.Scene();probe.background=new THREE.Color(1,1,1);
  probe.add(new THREE.Mesh(shape,qcMiningDecal.material));
  const view=new THREE.OrthographicCamera(-.7,.7,.7,-.7,.01,10);
  view.position.set(x+.5,y+.5,z+3);view.lookAt(x+.5,y+.5,z+.5);
  const target=new THREE.WebGLRenderTarget(64,64),pixels=new Uint8Array(64*64*4);
  const darkness=stage=>{
   qcMiningStage.value=stage;
   renderer.setRenderTarget(target);renderer.render(probe,view);
   renderer.readRenderTargetPixels(target,0,0,64,64,pixels);
   return pixels.reduce((n,v,i)=>n+(i%4===0&&v<238),0);
  };
  const first=darkness(0),last=darkness(9);
  renderer.setRenderTarget(null);target.dispose();
  const time=digTime(3,0);
  updateMining(Math.max(.005,time*.86-mineT));qcDrawMiningDecal(ray(),true);
  const progressed=qcMiningStage.value>=8&&qcMiningDecal.geometry===shape;
  updateMining(time);qcDrawMiningDecal(ray(),true);
  const broken=get(...block)===0&&!qcMiningDecal.visible;
  const slab=Array.from(SLAB_VARIANTS).find(([,v])=>!v.top)[0];setBlock(...block,slab);
  P.y=y+.25-playerHeight()+.2;
  if(!same(ray()))throw Error('slab ray '+JSON.stringify(ray()));
  updateMining(.025);qcDrawMiningDecal(ray(),true);
  qcMiningDecal.geometry.computeBoundingBox();
  const b=qcMiningDecal.geometry.boundingBox;
  const partial=qcMiningDecal.visible&&Math.abs(b.max.y-(y+.5))<.005;
  mining=false;updateMining(.01);qcDrawMiningDecal(ray(),true);
  const released=!qcMiningDecal.visible&&qcMineProgress===0;
  setBlock(...block,11);mining=true;updateMining(.10);qcDrawMiningDecal(ray(),true);
  const protectedClean=get(...block)===11&&!qcMiningDecal.visible&&qcMineProgress===0;
  const ladder=Array.from(qcLadders.keys())[0],ladderChecks=[];
  for(let dir=1;dir<=4;dir++){
   const [dx,dz]=qcTorchDirections[dir],lx=48+dir*3,lz=48;
   const mounting=[lx-dx,y,lz-dz],cell=[lx,y,lz];
   setBlock(...mounting,3);setBlock(...cell,ladder,true,dir);
   Object.assign(P,{x:lx+.5+dx*2.4,y:y+.35-eyeOffset,z:lz+.5+dz*2.4,yaw:Math.atan2(dx,dz),pitch:0});
   const hit=ray(),betweenRungs=!boxes(...cell,ladder).some(q=>q[1]<=.35*16&&q[4]>=.35*16&&
    (dx!==0?q[2]<=8&&q[5]>=8:q[0]<=8&&q[3]>=8));
   if(hit?.c.join(',')!==cell.join(','))throw Error('Wall selected instead of ladder at orientation '+dir);
   act(false,true);
   ladderChecks.push(betweenRungs&&get(...cell)===0&&get(...mounting)===3);
   setBlock(...mounting,0);
  }
  return {initial,afterSwing,repeated,first,last,progressed,broken,partial,released,protectedClean,ladderChecks};
 }.toString()+")()");
 assert.deepEqual(results.initial,{visible:true,stage:0,cross:true},JSON.stringify(results));
 assert(results.afterSwing<.035&&results.repeated,JSON.stringify(results));
 assert(results.first>0&&results.last>results.first*1.8,JSON.stringify(results));
 assert(results.progressed&&results.broken&&results.partial&&results.released&&results.protectedClean,JSON.stringify(results));
 assert.deepEqual(results.ladderChecks,[true,true,true,true]);
 assert.deepEqual(log,[]);
 console.log('PASS shaped mining decal visible in WebGL and advancing, hold swings repeat, mining release and protected blocks clear the overlay');
}finally{
 ws?.close();const exited=once(child,'exit').catch(()=>{});child.kill();await Promise.race([exited,pause(1500)]);await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
