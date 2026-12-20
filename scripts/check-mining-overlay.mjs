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
 const center=await run('('+function(){
  cfg.captureMouse=false;show(true);canvas.focus({preventScroll:true});
  window.mineFixture={
   w:160,h:120,
   base:[40,37,40],first:null,
   prepare(kind,id,tool,lit){
    const [x,y,z]=this.base;
    this.first=null;mining=false;qcClearMiningProgress();cfg.captureMouse=false;show(true);canvas.focus({preventScroll:true});
    for(let dx=-3;dx<=3;dx++)for(let dz=-2;dz<=4;dz++)setBlock(x+dx,y-2,z+dz,3,true);
    setBlock(x,y,z,0,true);setBlock(x,y,z-1,0,true);setBlock(x,y-1,z,2,true);
    if(kind==='slab')id=Array.from(SLAB_VARIANTS).find(([,v])=>!v.top)[0];
    if(kind==='stairs')id=Array.from(qcStairs.values())[0].stairs;
    if(kind==='fern')id=QC_FERN;
    if(kind==='bell')id=QC_VILLAGE_BELL;
    if(kind==='rod')id=QC_END_ROD;
    if(kind==='ladder'){
     id=Array.from(qcLadders.keys())[0];
     const facing=qcTorchDirections.findIndex(v=>v&&v[0]===0&&v[1]===1);
     setBlock(x,y,z-1,3,true);setBlock(x,y,z,id,true,facing);
    }else setBlock(x,y,z,id,true);
    setBlock(x+2,y-1,z+1,3,true);setBlock(x+2,y,z+1,lit?35:0,true);
    if(tool){if(!P.inv[tool])giveToHotbar(tool,1);activeSlot=hotbar.indexOf(tool);}else activeSlot=hotbar.findIndex(v=>!v);
    renderBar();
    Object.assign(P,{x:x+.5,y:y-1,z:z+3.5,yaw:0,pitch:kind==='slab'||kind==='stairs'||kind==='rod'||kind==='bell'?-.14:kind==='fern'?-.10:0,ground:true,vx:0,vy:0,vz:0});
    qcRenderPlayerView(false,performance.now(),.016);
    qc15WarmTallColumn((x/C|0)+(z/C|0)*CHUNKS);
    const geo=qcBuildMeshRows(x/C|0,z/C|0,null,false,true,new Map([[(x%C)*C+z%C,[y]]]),false,true,y,y+1).next().value;
    return {ray:ray()?.c,live:qcLiveInput(),pointer:qcDesktopPointer,id:hotbar[activeSlot],counts:geo.map(v=>v.i.length),block:get(x,y,z),dig:digTime(id,tool)};
   },
   snap(checkOcclusion=false){
    const [x,y,z]=this.base;
    const mesh=qcMiningDecal;
    const result={mining,playing,progress:qcMineProgress,shown:!!mesh?.visible,count:mesh?.geometry.index?.count??0,hit:ray()?.c};
    if(!mesh?.visible)return result;
    const {w,h}=this,target=new THREE.WebGLRenderTarget(w,h),a=new Uint8Array(w*h*4),b=new Uint8Array(w*h*4),saved=renderer.getRenderTarget();
    function sample(arr){renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,w,h,arr)}
    try{sample(a);mesh.visible=false;sample(b)}finally{mesh.visible=true;renderer.setRenderTarget(saved);target.dispose()}
    let changed=0;
    for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>=10)changed++;
    let occluded=null;
    if(checkOcclusion){
     const wall=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.6),new THREE.MeshBasicMaterial({color:0xbb3131}));
     wall.position.set(x+.5,y+.50,z+1.45);scene.add(wall);
     // Re-create the offscreen target after the normal sample disposed it.
     const masked=new THREE.WebGLRenderTarget(w,h);
     try{
      renderer.setRenderTarget(masked);renderer.render(scene,camera);renderer.readRenderTargetPixels(masked,0,0,w,h,a);
      mesh.visible=false;renderer.render(scene,camera);renderer.readRenderTargetPixels(masked,0,0,w,h,b);
      occluded=a.reduce((n,v,i)=>n+ +(v!==b[i]),0);
     }finally{mesh.visible=true;wall.removeFromParent();wall.geometry.dispose();wall.material.dispose();renderer.setRenderTarget(saved);masked.dispose();}
    }
    return {...result,changed,occluded};
   }
  };
  window.mineFixture.originalDraw=qcDrawMiningDecal;
  qcDrawMiningDecal=(h,enabled)=>{
   window.mineFixture.originalDraw(h,enabled);
   if(qcMiningDecal?.visible&&!window.mineFixture.first)window.mineFixture.first=window.mineFixture.snap(window.mineFixture.occlusion);
  };
  return {x:innerWidth/2,y:innerHeight/2};
 }.toString()+')()');

 const liveReport=[];
 for(const [name,id,tool,lit] of [['gravel',64,0,false],['stone',3,0,false],['log',8,0,false],['stone+torch',3,0,true],['wood+torch',8,0,true],['gravel+torch',64,0,true],['pick+stone+torch',3,12,true],['glass+torch',7,0,true],['ice',56,0,true],['slab',0,0,true],['stairs',0,0,true],['ladder',0,0,true],['rod',0,0,true],['bell',0,0,true],['fern',0,0,true]]){
  const prep=await run('mineFixture.occlusion='+String(name==='stone+torch')+';mineFixture.prepare('+[JSON.stringify(name),id,tool,lit].join(',')+')');
  await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...center,button:'left',buttons:1,clickCount:1},sessionId);
  let first;
  try{first=await poll(()=>run('mineFixture.first'),3500)}catch{first=await run('mineFixture.snap()')}
  await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...center,button:'left',buttons:0,clickCount:1},sessionId);
  liveReport.push({name,prep,first});
 }
 console.log('Held mouse, real world scene:',JSON.stringify(liveReport));
 for(const {name,prep,first} of liveReport){
  assert.deepEqual(prep.ray,[40,37,40],name);
  assert(first.shown&&first.count>0&&first.changed>0,name+': '+JSON.stringify(first));
 }
 assert.equal(liveReport.find(r=>r.name==='stone+torch').first.occluded,0);
 assert(liveReport.find(r=>r.name==='fern').prep.dig<=.055);
 await run('qcDrawMiningDecal=mineFixture.originalDraw');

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
  // One or more simulation substeps may finish a quick dig before the renderer runs.
  // It must survive for a drawn feedback frame, and then break normally.
  setBlock(...block,QC_FERN,true);
  P.y=y+.5-playerHeight()+.2;
  mining=true;updateMining(.05);updateMining(.05);
  const quickPending=get(...block)===QC_FERN&&qcMineProgress===1;
  qcDrawMiningDecal(ray(),true);
  const quickRendered=qcMiningDecal.visible&&qcMiningStage.value===9;
  updateMining(.05);qcDrawMiningDecal(ray(),true);
  const quickBroke=get(...block)===0&&!qcMiningDecal.visible;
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
  return {initial,afterSwing,repeated,first,last,progressed,broken,partial,released,protectedClean,quickPending,quickRendered,quickBroke,ladderChecks};
 }.toString()+")()");
 assert.deepEqual(results.initial,{visible:true,stage:0,cross:true},JSON.stringify(results));
 assert(results.afterSwing<.035&&results.repeated,JSON.stringify(results));
 assert(results.first>0&&results.last>results.first*1.8,JSON.stringify(results));
 assert(results.progressed&&results.broken&&results.partial&&results.released&&results.protectedClean&&results.quickPending&&results.quickRendered&&results.quickBroke,JSON.stringify(results));
 assert.deepEqual(results.ladderChecks,[true,true,true,true]);
 assert.deepEqual(log,[]);
 console.log('PASS shaped mining decal visible in WebGL and advancing, hold swings repeat, mining release and protected blocks clear the overlay');
}finally{
 ws?.close();const exited=once(child,'exit').catch(()=>{});child.kill();await Promise.race([exited,pause(1500)]);await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
