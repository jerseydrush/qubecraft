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
const root=await mkdtemp(join(tmpdir(),'qubecraft-iron-golem-'));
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
 await poll(()=>run("typeof qcGolemUpdate===\"function\"&&typeof qc15NetTick===\"function\""));
 assert(await run("qcEnterWorld([true,null,18631,\x27survival\x27,{type:\x27flat\x27,structures:false,biome:\x27Plains\x27,difficulty:\x27normal\x27,allowCheats:true}],\x27overworld\x27)"));
 const result=await run(`(()=>{
  const at=20,z=20,y=26,home=[at+.5,y,z+.5];
  const clear=()=>mobs.filter(m=>m.kind==="iron_golem"&&m.hp>0&&!m.dead);
  playing=false;gameMode="survival";Object.assign(P,{x:34.5,y,z:31.5,hp:20});
  mobs.splice(0).forEach(m=>disposeMesh(m.mesh));
  for(let a=8;a<=33;a++)for(let b=8;b<=33;b++){setBlock(a,y-1,b,3,true);for(let h=y;h<y+3;h++)setBlock(a,h,b,0,true);}
  const villagers=Array.from({length:5},(_,i)=>({qcVillageId:"golem-test-"+i,p:[at+1.5+(i%2),y,z+1.5+Math.floor(i/2)],qcProfession:"unemployed"}));
  for(const row of villagers.slice(0,4))qcAddVillager(row);qcGolemNaturalTick(6);
  const withFour=clear().length;qcAddVillager(villagers[4]);qcGolemNaturalTick(6);
  let golem=clear()[0];if(!golem)throw Error("no natural golem with five residents");
  qcGolemNaturalTick(6);const naturalCount=clear().length;
  const beforeWalk=[golem.x,golem.z];golem.wander=0;let stride=0,still=0,jump=0,furthest=0;
  for(let i=0;i<350;i++){
   const [x,z]=[golem.x,golem.z];qcGolemUpdate(golem,.02);
   const d=Math.hypot(golem.x-x,golem.z-z);jump=Math.max(jump,d);still+=Number(d<.001);
   furthest=Math.max(furthest,Math.hypot(golem.x-beforeWalk[0],golem.z-beforeWalk[1]));
   stride=Math.max(stride,Math.abs(golem.mesh.userData.qcGolemArms[0].rotation.x));
  }
  const patrol=furthest>1&&still>4&&jump<.03&&stride>.2;
  const plates=[];golem.mesh.traverse(o=>{if(o.userData.qcGolemPlate)plates.push(o)});
  const model=golem.mesh.userData;
  const atlas=plates[0]?.material.map,face=atlas.image.getContext('2d').getImageData(4*16+4,3*16+7,1,1).data;
  const bounds=new THREE.Box3().setFromObject(golem.mesh).getSize(new THREE.Vector3());
  const visual=plates.length>=20&&plates.every(p=>p.material.map===atlas)&&model.qcGolemArms.length===2&&model.qcGolemLegs.length===2&&atlas.image.width===96&&face[0]>face[1]*1.5&&bounds.y>2.2&&bounds.y<2.65;
  const remoteShape=qcMakeMob('iron_golem');let remoteSharesAtlas=false;
  remoteShape.traverse(o=>{if(o.userData.qcGolemPlate)remoteSharesAtlas ||= o.material.map===atlas});disposeMesh(remoteShape);
  const craft=(x,b,a,pumpkin)=>{
   const [dx,dz]=a===0?[1,0]:[0,1];
   const blocks=[[x,y,b],[x,y+1,b],[x+dx,y+1,b+dz],[x-dx,y+1,b-dz]];
   for(const c of blocks)setBlock(...c,QC_IRON_BLOCK,true);
   gameMode="creative";const placed=qcPlaceBlock(pumpkin,{c:[x,y+1,b],prev:[x,y+2,b],dx:0,dy:-1,dz:0,hitY:y+2},QC_IRON_BLOCK);gameMode="survival";
   return [placed,blocks.every(c=>get(...c)===0)&&get(x,y+2,b)===0];
  };
  const built=[craft(12,12,0,QC_CARVED_PUMPKIN),craft(28,28,1,QC_PUMPKIN)],builtCount=clear().length;
  const actor=qc15ActorFrame({counter:0}).find(row=>row[1]===QC_IRON_GOLEM_EGG);
  const hostile=spawnEggMob(EGG_ID.get("zombie"),golem.x,golem.y,golem.z+1.05)?mobs.at(-1):null;
  if(!hostile)throw Error("hostile fixture failed");
  const before=hostile.hp;golem.qcGolemTargetScan=0;qcGolemUpdate(golem,.05);const attacked=hostile.hp<before&&golem.qcGolemSwing>0;
  const prev=P.hp;Object.assign(P,{x:golem.x+.25,y:golem.y,z:golem.z+.2});
  golem.cd=0;qcGolemUpdate(golem,.05);const peaceful=P.hp===prev;
  qcMobProvoke(golem,16);golem.cd=0;qcGolemUpdate(golem,.05);const retaliates=P.hp<prev;
  const loot=[qcMobLoot(golem,()=>0),qcMobLoot(golem,()=>.99)];
  const archive=qcMobSave();golem.hp=0;golem.dead=.01;updateMobs(.02);
  const savedCooldown=qcMobSave().qcGolemCooldowns;
  Object.assign(P,{x:34.5,y,z:31.5,hp:20});
  qcGolemRestore({qcGolemCooldowns:savedCooldown});qcGolemNaturalTick(10);const cooldownCount=clear().length;
  qcGolemNaturalTick(180);const renewed=clear().length;
  const restoredHome=archive.qcSpecialMobs.filter(m=>m.type==="iron_golem"&&m.qcGolemHome).length;
  return {withFour,naturalCount,built,builtCount,attacked,peaceful,retaliates,loot,savedCooldown,cooldownCount,renewed,restoredHome,actor:actor?.[1],patrol,visual,remoteSharesAtlas,
    registry:EGG_ID.get("iron_golem")===QC_IRON_GOLEM_EGG&&QC_IRON_GOLEM_EGG<QCAddonSchema.START&&validItem(QC_IRON_GOLEM_EGG)&&!T[QC_IRON_GOLEM_EGG]};
 })()`);
 assert.deepEqual(result.built,[[true,true],[true,true]]);assert.deepEqual(result.loot,[[[31,3]],[[31,5]]]);
 assert.equal(result.withFour,0);assert.equal(result.naturalCount,1);assert.equal(result.builtCount,3);assert.equal(result.actor,15450);
 assert.equal(result.cooldownCount,2);assert.equal(result.renewed,3);assert.equal(result.restoredHome,1);assert.equal(result.savedCooldown[0].t,180);
 assert(result.attacked&&result.peaceful&&result.retaliates&&result.registry&&result.patrol&&result.visual&&result.remoteSharesAtlas,JSON.stringify(result));
 const melee=await run("("+
  function(){
   const y=26,x=15.5,z=15.5;
   mobs.splice(0).forEach(m=>disposeMesh(m.mesh));
   gameMode="survival";worldTime=QC_DAY_TIME*.7;isNight=true;
   Object.assign(P,{x,y,z,hp:20,xp:0,qcHurtTime:0});P.armor=[0,0,0,0];
   if(!spawnEggMob(EGG_ID.get("zombie"),x+1.45,y,z))return null;
   const zombie=mobs.at(-1);zombie.cd=0;
   updateMobs(.001);const before=P.hp;
   zombie.x=x+1.34;zombie.y=y;zombie.z=z;zombie.cd=0;
   updateMobs(.001);
   qcKnockMob(zombie,qcMeleeKnockback(null));
   return [before,P.hp,Math.round(Math.hypot(zombie.qcKnockX,zombie.qcKnockZ)*100)];
  }.toString()+")()");
 assert.equal(melee?.[0],20,"zombie no longer hits just outside new range");
 assert(melee?.[1]<20,"zombie still hits at close range");
 assert.equal(melee?.[2],535,"base melee knockback");
 assert.deepEqual(log,[]);
 console.log("PASS 5 villagers, natural cap, both iron-and-pumpkin patterns, hostile combat, retaliation, 3-5 iron drops, actor frame, saved cooldown, idle patrol/stride and shared textured model");
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}