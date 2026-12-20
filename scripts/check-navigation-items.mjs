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
game.server.on('request',(req,res)=>req.url==='/?navigation-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?navigation-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-navigations-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Navigation fixture timed out: '+log.join('\n'));
}
try{
 const [port,path]=(await poll(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);await once(ws,'open');
 let i=0;const requests=new Map();
 function cdp(method,params={},sessionId){const id=++i;return new Promise((resolve,reject)=>{requests.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));})}
 ws.on('message',raw=>{
  const m=JSON.parse(raw),waiting=requests.get(m.id);
  if(waiting){requests.delete(m.id);if(m.error)waiting.reject(Error(m.error.message));else waiting.resolve(m.result)}
  else if(m.method==='Runtime.exceptionThrown'){log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);console.error('Chrome',log.at(-1));}
 });
 const {targetInfos}=await cdp('Target.getTargets');
 const {sessionId}=await cdp('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true});
 await cdp('Runtime.enable',{},sessionId);
 async function run(expression){
  const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
  return result.result.value;
 }
 await cdp('Page.navigate',{url},sessionId);
 await poll(()=>run('typeof qcClockAngle==="function"&&typeof qc15CraftRecipe==="function"'));
 const report=await run(`(async()=>{
  await start(true,null,811,'survival',{type:'flat',structures:false});
  const check=(ok,label)=>{if(!ok)throw Error(label)};
  const near=(a,b)=>Math.abs(a-b)<1e-6;
  const at=[12,28,12];
  for(let x=10;x<=14;x++)for(let z=11;z<=17;z++)for(let y=28;y<32;y++)setBlock(x,y,z,0,true);
  setBlock(12,27,12,3,true);setBlock(...at,29,true);
  Object.assign(P,{x:12.52,y:28.1,z:15.9,vx:0,vy:0,vz:0,yaw:0,pitch:-.32});
  check(get(...ray().c)===29,'aimed at crafting table');
  P.inv={};qcInvWear={};hotbar.fill(0);activeSlot=0;qcLoadStacks({});
  for(const [id,n] of [[31,4],[32,4],[QC_REDSTONE_DUST,2]])giveToHotbar(id,n);
  for(const id of [QC_CLOCK,QC_COMPASS]){
   const recipe=RECIPES.findIndex(r=>r.out===id);
   check(validItem(id)&&!placeable(id)&&recipe>=0&&Object.values(I18N).every(row=>typeof row.items[id]==='string'),'item registered, translated and craftable '+id);
   qc15CraftRecipe(recipe,0);check(P.inv[id]===1,'craft output '+id);
  }
  check(!P.inv[31]&&!P.inv[32]&&!P.inv[QC_REDSTONE_DUST],'crafting takes iron, gold, dust');
  const slot=document.createElement('button');document.body.append(slot);
  qcTimeCommandNext(['set','noon']);drawIcon(slot,QC_CLOCK);
  const dial=slot.querySelector('.qc-clock-dial'),model=qcMakeHeld(QC_CLOCK);
  const startDial=performance.now();const update=t=>{qcUpdateNavigationItems(startDial+t);qcRotateHeldDial(model,startDial+t)};
  update(1000);check(dial&&dial.children.length===2&&model.userData.needle.children.length===2&&near(model.userData.needle.rotation.z,0),'noon HUD and held clock');
  qcTimeCommandNext(['set','midnight']);update(1100);check(near(model.userData.needle.rotation.z,-Math.PI)&&dial.style.transform.includes('3.14159'),'midnight HUD and held clock');
  for(const d of ['nether','end','sift']){qcDimName=d;update(1200);const before=model.userData.needle.rotation.z;update(1600);check(!near(before,model.userData.needle.rotation.z),'moving clock in '+d)}
  qcDimName='overworld';Object.assign(P,{x:10,yaw:0,z:10,spawn:[5,28,5]});
  qcCompassSpawn=[10,28,4];qcCustomWorldSpawn=null;
  check(near(qcCompassAngle(),0),'north natural spawn, ignoring bed spawn');
  qcCustomWorldSpawn=[15,28,10];drawIcon(slot,QC_COMPASS);
  const compass=qcMakeHeld(QC_COMPASS);qcRotateHeldDial(compass,1700);
  check(slot.querySelector('.qc-compass-needle')&&near(compass.userData.needle.rotation.z,-Math.PI/2),'east custom spawn HUD and held compass');
  P.yaw=-Math.PI/2;check(near(qcCompassAngle(),0),'needle relative to camera heading');

  // Restore real normal/glow frames, including a rotated compass on the floor.
  const atFrame=[15,29,15],key=idx(...atFrame);setBlock(...atFrame,3,true);
  qcFrameRestore({qcFrames:[[key,0,QC_CLOCK,[],false,false,0],[key,5,QC_COMPASS,[],true,false,0],[key,3,QC_COMPASS,[],false,false,1]]});
  const mountedClock=qcFrameMeshes.get(key*6),wall=qcFrameMeshes.get(key*6+5),floor=qcFrameMeshes.get(key*6+3);
  check(qcFrameDials.size===3&&wall.userData.glow&&!floor.userData.glow,'clock and compass registered in normal/glow frames');
  qcTimeCommandNext(['set','noon']);qcOrientFrameDial(mountedClock,1800);
  check(near(mountedClock.userData.navigation.dial.rotation.z,0),'framed noon');
  qcTimeCommandNext(['set','midnight']);qcFrameNavigationNext=0;qcUpdateFrameLight(.05);
  check(near(mountedClock.userData.navigation.dial.rotation.z,-Math.PI),'framed midnight via main loop');
  const stored=mountedClock.userData.navigation.dial.rotation.z;
  qcDimName='sift';qcOrientFrameDial(mountedClock,2300);qcOrientFrameDial(wall,2300);
  const moving=mountedClock.userData.navigation.dial.rotation.z,wallMoving=wall.userData.navigation.dial.rotation.z;
  qcOrientFrameDial(mountedClock,2600);qcOrientFrameDial(wall,2600);
  check(!near(stored,moving)&&!near(moving,mountedClock.userData.navigation.dial.rotation.z)&&!near(wallMoving,wall.userData.navigation.dial.rotation.z),'frame clock and compass spin in Sift');
  qcDimName='overworld';
  qcCustomWorldSpawn=[30,29,wall.position.z];
  const bearing=g=>g.userData.itemSprite.rotation.z+g.userData.navigation.dial.rotation.z;
  qcOrientFrameDial(wall,2200);
  qcCustomWorldSpawn[2]=floor.position.z;qcOrientFrameDial(floor,2200);
  check(near(bearing(wall),-Math.PI/2)&&near(bearing(floor),-Math.PI/2),'east compass on wall and rotated floor frame');
  qcCustomWorldSpawn[2]=wall.position.z;
  const face=wall.userData.itemSprite;face.rotation.z=-5*Math.PI/4;P.yaw=2.7;
  qcOrientFrameDial(wall,2300);check(near(bearing(wall),-Math.PI/2),'compass ignores viewer yaw and compensates manual rotation');
  qcFrameRestore({});check(!qcFrameDials.size,'restoring the world clears old frame dial references');

  show(true);cfg.captureMouse=false;cfg.snd=false;P.hp=20;
  const iconPixels=id=>Array.from(qcMakeItemIcon(id).getContext('2d').getImageData(0,0,32,32).data);
  giveToHotbar(QC_SHIELD,1,[336],false);
  for(const id of [QC_CLOCK,QC_COMPASS,QC_SHIELD]){
   const old=iconPixels(id),base=qcMakeHeld(id).scale.x,expected=base*(id===QC_SHIELD?1.18:1.30);
   qcSetOffHand(0,0);qcSetHotStack(0,id,0);activeSlot=0;syncHeld();
   check(near(handItem.scale.x,expected),'larger main hand '+id);
   qcRenderAvatarMainHand(1,2400);check(near(qcAvatarMainModel.scale.x,expected),'larger third-person main hand '+id);
   qcSetOffHand(id,0);qcRenderOffHand(2400,false);
   check(near(qcOffModel.scale.x,expected),'larger offhand '+id);
   qcRenderOffHand(2400,true);check(near(qcOffModel.scale.x,expected),'larger third-person offhand '+id);
   check(iconPixels(id).every((v,i)=>v===old[i]),'no in-hand scaling affects inventory art '+id);
  }
  const clearances=[];
  const point=new THREE.Vector3();
  function bounds(model){
   const area={left:Infinity,right:-Infinity,bottom:Infinity,top:-Infinity};
   handScene.updateMatrixWorld(true);handCam.updateMatrixWorld(true);
   model.traverse(part=>{
    if(!part.isMesh)return;const geom=part.geometry.getAttribute('position');
    for(let i=0;i<geom.count;i++){
     point.fromBufferAttribute(geom,i).applyMatrix4(part.matrixWorld).project(handCam);
     area.left=Math.min(area.left,point.x);area.right=Math.max(area.right,point.x);
     area.bottom=Math.min(area.bottom,point.y);area.top=Math.max(area.top,point.y);
    }
   });return area;
  }
  for(const off of [false,true]){
   qcSetOffHand(0,0);qcSetHotStack(0,QC_SHIELD,0);activeSlot=0;
   if(off)qcSetOffHand(QC_SHIELD,0);
   qcShieldUse={source:'navigation-test',off,slot:0,index:0};
   check(qcShieldBlocking(),'actual guard input '+off);
   for(const aspect of [.45,.60,.90,1.05,1.18,1.28,1.40,16/9,21/9]){
    handCam.aspect=aspect;handCam.updateProjectionMatrix();renderHand(performance.now(),0);
    const area=bounds(off?qcOffModel:handItem);
    const clearance=Math.max(area.left,-area.right,area.bottom,-area.top);clearances.push(clearance);
    check(clearance>.035,'guard leaves room for crosshair '+JSON.stringify({off,aspect,area,clearance}));
    check(Math.min(area.right,1)-Math.max(area.left,-1)>.18&&Math.min(area.top,1)-Math.max(area.bottom,-1)>.20,'guard stays visible '+JSON.stringify({off,aspect,area}));
   }
  }
  qcShieldUse=null;
  slot.remove();return {clock:QC_CLOCK,compass:QC_COMPASS,minCrosshairClearance:Math.min(...clearances)};
 })()`);
 console.log('PASS crafted navigation tools, day and night HUD/hand dials, all dimension clock motion, mounted dials, item sizes, shield crosshair, world-spawn compass',report);
 assert.deepEqual(log,[]);

}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}