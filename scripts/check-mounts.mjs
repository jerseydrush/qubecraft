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
const root=await mkdtemp(join(tmpdir(),'qubecraft-mounts-'));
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
 await poll(()=>run("typeof qcMountRegister==='function'&&typeof qc15NetTick==='function'"));
 const result=await run('('+async function(){
  if(!await qcEnterWorld([true,null,14592,'survival',{type:'flat',structures:false}],'overworld'))throw Error('world start');
  show(true);for(const id of ['worlds','world-create','qc-profile-screen','qc-language-screen','qc15-network'])$(id)?.classList.add('hide');
  for(let x=8;x<=27;x++)for(let z=8;z<=27;z++)for(let y=24;y<=29;y++)setBlock(x,y,z,y===24?3:0,true);
  const horse=qcAddMob('horse',[12.5,25,12.5],{hp:20,coat:3,egg:QC_HORSE_EGG});
  if(!horse)throw Error('horse does not spawn');
  const equip=id=>{if(id){giveToHotbar(id,1);activeSlot=qcHotStackRefs.findIndex(ref=>ref?.[0]===id)}else{activeSlot=8;qcSetHotStack(8,0,0)}};
  const aim=(m,h)=>{
   qcSetTravelPoint([m.x,25,m.z+2.05]);P.yaw=0;P.pitch=Math.atan2(m.y+h-(P.y+eyeOffset),2.05);
   if(aimMob(3.5)!==m)throw Error('could not aim at '+m.kind);
  };
  const use=(m,h,id)=>{aim(m,h);equip(id);if(!act(true,false))throw Error('right click failed for '+id)};
  use(horse,1.1,15);
  const tame=horse.tame&&horse.hp===24&&!P.inv[15];
  use(horse,1.1,QC_SADDLE);
  use(horse,1.1,13446);
  const gear=horse.qcSaddle&&horse.qcHorseArmor===13446&&!P.inv[QC_SADDLE]&&!P.inv[13446]&&qcMitigateDamage(horse,10)<6;
  const cached=worldPayload().qcSpecialMobs.find(m=>m.type==='horse');
  use(horse,1.1,0);
  const seated=qcMountForPlayer()===horse&&P.y>horse.y+1;
  const point=horse.y,charge=(frames)=>{
   keys[cfg.hotkeys.jump]=true;
   for(let i=0;i<frames;i++){qcMountLocalStep(.02,0,0);qcMountStepMob(horse,.02)}
   qcMountJumpHUD(true);
   const hud=$('qc-horse-jump'),pressed={still:Math.abs(horse.y-point)<.06,visible:!hud.hidden,fill:hud.firstElementChild.value,charged:hud.classList.contains('charged')};
   delete keys[cfg.hotkeys.jump];
   qcMountLocalStep(.02,0,0);qcMountStepMob(horse,.02);qcMountJumpHUD(true);
   const velocity=horse.vy;let top=horse.y;
   for(let i=0;i<65;i++){qcMountLocalStep(.02,0,0);qcMountStepMob(horse,.02);top=Math.max(top,horse.y)}
   return {pressed,velocity,height:top-point,hidden:hud.hidden};
  };
  const tap=charge(4),charged=charge(37);
  const timedJump=tap.pressed.still&&charged.pressed.still&&tap.pressed.visible&&charged.pressed.visible&&charged.pressed.charged&&!tap.pressed.charged&&charged.height>2.9&&charged.height>tap.height+1.7&&charged.hidden;
  horse.yaw=Math.PI-.025;P.yaw=.025;
  qcMountLocalStep(.01,1,0);qcMountStepMob(horse,.01);
  const wrap=Math.abs(qcMountAngleDelta(horse.yaw,-Math.PI+.025))<.001;
  P.yaw=Math.PI/2;const beforeYaw=horse.yaw,cameraYaw=P.yaw;
  qcMountLocalStep(.02,1,0);qcMountStepMob(horse,.02);
  const firstTurn=Math.abs(qcMountAngleDelta(beforeYaw,horse.yaw));
  const immediateCamera=P.yaw===cameraYaw;
  for(let i=0;i<20;i++){qcMountLocalStep(.02,1,0);qcMountStepMob(horse,.02)}
  if(!wrap||!immediateCamera||firstTurn<.1||firstTurn>.153||Math.abs(qcMountAngleDelta(horse.yaw,-Math.PI/2))>.02||Math.abs(qcMountRiderYaw(horse)-horse.mesh.rotation.y-Math.PI)>.001)throw Error('mounted turn or wrapping');
  P.yaw=0;horse.yaw=Math.PI;Object.assign(horse,{x:12.5,y:25,z:12.5,vy:0});
  const z=horse.z;
  for(let i=0;i<10;i++){qcMountLocalStep(.025,1,0);qcMountStepMob(horse,.025)}
  const move=z-horse.z;
  // Raise and lower a one-block step, then show that a wall can still be backed away from.
  Object.assign(horse,{x:23.5,y:25,z:23.5,vy:0});P.yaw=0;
  for(let x=22;x<=24;x++)for(let z=20;z<=22;z++)setBlock(x,25,z,3,true);
  for(let i=0;i<15;i++){qcMountLocalStep(.02,1,0);qcMountStepMob(horse,.02)}
  const steps=horse.z<21.55&&horse.y>25.9;
  for(let x=22;x<=24;x++)for(let y=25;y<=29;y++)setBlock(x,y,20,3,true);
  for(let i=0;i<12;i++){qcMountLocalStep(.02,1,0);qcMountStepMob(horse,.02)}
  const wall=horse.z>20.9,atWall=horse.z;
  for(let i=0;i<32;i++){qcMountLocalStep(.02,-1,0);qcMountStepMob(horse,.02)}
  const resumed=horse.z>atWall+.5;
  Object.assign(horse,{x:14.5,y:25,z:14.5,vy:0});
  horse.yaw=Math.PI;
  keys[cfg.hotkeys.jump]=true;
  for(let i=0;i<22;i++){qcMountLocalStep(.02,1,0);qcMountStepMob(horse,.02)}
  const charging=horse.qcMountJumpCharge>.25;
  // Return to level terrain without allowing this fixture to walk outside its patch.
  Object.assign(horse,{x:14.5,y:25,z:14.5,vy:0});
  dispatchEvent(new Event('blur'));
  for(let i=0;i<13;i++)qcMountStepMob(horse,.02);
  const focusRecovery=charging&&!qcHeld('jump')&&horse.qcMountJumpCharge===0&&horse.y<25.1&&Math.abs(horse.z-14.5)<.01;
  for(let i=0;i<5;i++){qcMountLocalStep(.02,1,0);qcMountStepMob(horse,.02)}
  const canMoveAfterBlur=horse.z<14.2;
  const gate=[14,25,14];setBlock(...gate,239,true);horse.x=14.5;horse.y=25;horse.z=14.5;qcMountLocalStep(0,0,0);
  if(!await qcTravel('sift',false,{portal:true,portalCell:gate}))throw Error('horse portal rejected');
  const sift=mobs.find(m=>m.kind==='horse');
  const outbound=!!sift&&sift.tame&&sift.qcSaddle&&sift.qcHorseArmor===13446&&sift.hp===24&&qcMountForPlayer()===sift;
  const exit=[N/2,24,N/2-4];
  if(!await qcTravel('overworld',false,{portal:true,portalCell:exit}))throw Error('horse return rejected');
  show(true);
  const back=mobs.filter(m=>m.kind==='horse');
  const roundTrip=back.length===1&&back[0].hp===24&&back[0].qcSaddle&&back[0].qcHorseArmor===13446&&qcMountForPlayer()===back[0];
  if(!qcMountDismount(back[0]))throw Error('horse dismount rejected');
  aim(back[0],1.1);equip(0);keys[cfg.hotkeys.crouch]=true;const strip=act(true,false);
  delete keys[cfg.hotkeys.crouch];
  const armorRemoval=strip&&!back[0].qcHorseArmor&&back[0].qcSaddle&&P.inv[13446]===1;
  aim(back[0],1.1);activeSlot=qcHotStackRefs.findIndex(ref=>ref?.[0]===13446);
  if(activeSlot<0||!act(true,false)||back[0].qcHorseArmor!==13446)throw Error('reattach armor');
  const pen='pig',pigEgg=EGG_ID.get(pen);
  if(!spawnEggMob(pigEgg,24.5,25,15.5,{hp:7}))throw Error('pig does not spawn');
  const pig=mobs.at(-1);
  use(pig,.55,QC_SADDLE);use(pig,.55,0);
  const pigSeat=qcMountForPlayer()===pig;
  const pz=pig.z;
  for(let i=0;i<8;i++){qcMountLocalStep(.025,1,0);qcMountStepMob(pig,.025)}
  const noSteer=Math.abs(pig.z-pz)<.01;
  equip(QC_CARROT_STICK);
  for(let i=0;i<8;i++){qcMountLocalStep(.025,1,0);qcMountStepMob(pig,.025)}
  const pigSteer=pz-pig.z>.6;
  const live=worldPayload();
  const saved=live.qcFarmMobs.some(m=>m.kind==='pig'&&m.qcSaddle)&&live.qcSpecialMobs.some(m=>m.type==='horse'&&m.qcSaddle&&m.qcHorseArmor===13446);
  const recipe=RECIPES.some(r=>r.out===QC_CARROT_STICK&&r.req.some(([id])=>id===QC_ROD)&&r.req.some(([id])=>id===QC_CARROT));
  const armorMaterials=QC_HORSE_ARMOR.size===9&&[...QC_HORSE_ARMOR.keys()].every(validItem);
  qcMountDismount(pig);
  Object.assign(back[0],{x:17.5,y:25,z:15.5});
  const partner=qcAddMob('horse',[19.5,25,15.5],{tame:true,hp:23,coat:4});
  const count=()=>mobs.filter(m=>m.kind==='horse'&&m.qcBaby>0).length;
  use(back[0],1.1,15);
  const firstWait=back[0].qcCourt>0&&count()===0;
  use(partner,1.1,15);
  const breeding=firstWait&&count()===1&&partner.qcBreedDelay>0&&back[0].qcBreedDelay>0;
  use(partner,1.1,15);
  const cooldown=count()===1&&(P.inv[15]||0)>0;
  qcSetTravelPoint([N-3,25,N-3]);for(let i=0;i<48;i++)updateMobs(.035);
  const distant=mobs.includes(back[0])&&mobs.includes(partner)&&count()===1;
  const after=worldPayload();if(!await qcEnterWorld([false,after],'overworld'))throw Error('reopen save');
  const persistence=mobs.some(m=>m.kind==='horse'&&m.qcHorseArmor===13446&&m.tame&&m.qcSaddle)&&count()===1&&distant;
  if(!await qcEnterWorld([true,null,94812,'creative',{type:'single',biome:'Plains',structures:false}],'overworld'))throw Error('generating Plains');
  const native=mobs.filter(m=>m.kind==='horse'&&!m.placedEgg).length;
  return {tame,gear,seated,move,outbound,roundTrip,pigSeat,noSteer,pigSteer,saved,recipe,cached:cached?.qcHorseArmor,armorMaterials,breeding,cooldown,persistence,native,timedJump,armorRemoval,charged,tap,steps,wall,resumed,focusRecovery,canMoveAfterBlur};
 }.toString()+')()');
 console.log(result);
 assert.equal(result.cached,13446);
 assert(result.move>1.25);
 assert(result.native>0&&result.native<=4,'No naturally generated horses');
 for(const k of ['tame','gear','seated','outbound','roundTrip','pigSeat','noSteer','pigSteer','saved','recipe','armorMaterials','breeding','cooldown','persistence','timedJump','armorRemoval','steps','wall','resumed','focusRecovery','canMoveAfterBlur'])assert.equal(result[k],true,k);
 assert.deepEqual(log,[]);
 console.log('PASS natural horses, taming and breeding, nine armors, save persistence, Sift round trip and carrot-steered pig');
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}