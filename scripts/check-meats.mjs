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
game.server.on('request',(req,res)=>req.url==='/?meat-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?meat-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-meats-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Campfire fixture timed out: '+log.join('\n'));
}
try{
 const [port,path]=(await poll(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);await once(ws,'open');
 let i=0;const requests=new Map();
 function cdp(method,params={},sessionId){const id=++i;return new Promise((resolve,reject)=>{requests.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));})}
 ws.on('message',raw=>{
  const m=JSON.parse(raw),waiting=requests.get(m.id);
  if(waiting){requests.delete(m.id);if(m.error)waiting.reject(Error(m.error.message));else waiting.resolve(m.result)}
  else if(m.method==='Runtime.exceptionThrown'){const msg=m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text;log.push(msg);console.error(msg);}
  else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')console.error(m.params.args.map(a=>a.description??a.value).join(' '));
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
 await poll(()=>run("typeof qc15NetTick===\"function\"&&validItem(QC_RAW_CHICKEN)"));
 assert(await run("qcEnterWorld([true,null,98,\x27survival\x27,{type:\x27flat\x27,structures:false,biome:\x27Plains\x27,difficulty:\x27normal\x27,allowCheats:true}],\x27overworld\x27)"));
 const meta=await run(`(()=>{
  const entries=QC_MEAT_FOODS.map(([id,h,s,,ru])=>{const p={hg:8,qcSat:0};qcEatFoodNutrition(p,id);qcSpendFood(p,.5);
   const icon=Array.from(qcMakeItemIcon(id).getContext("2d").getImageData(0,0,32,32).data);
   return {id,h,s,ru,actual:p.hg,buffer:p.qcSat,known:validItem(id)&&!placeable(id)&&FOOD_VAL[id]===h,icon:icon.join(","),locale:I18N.ru.items[id]};
  });
  const pos=[24,25,24],smoker=[25,25,24],blast=[26,25,24];setBlock(...pos,30,true);setBlock(...smoker,QC15_SMOKER,true);setBlock(...blast,QC15_BLAST_FURNACE,true);
  const cooking=[...qcMeatCooked].map(([id,cooked])=>{
   const r=RECIPES.find(row=>row.furnace&&row.req[0][0]===id&&row.out===cooked);
   return Boolean(r&&qc15KitchenRecipe(r,pos)&&qc15KitchenRecipe(r,smoker)&&!qc15KitchenRecipe(r,blast)&&qcCampfireMeats.get(id)===cooked);
  });
  const archiveFixture=qc15NewAccount();archiveFixture.qcSat=4.3;
  qc15WithPlayer(archiveFixture,()=>qcSpendFood(P,.4));
  const fixture={y:25,z:20,x:[20,28]};globalThis.meatFixture=fixture;
  for(const [i,x] of fixture.x.entries()){
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=4;dz++){setBlock(x+dx,fixture.y-1,fixture.z+dz,3,true);setBlock(x+dx,fixture.y,fixture.z+dz,0,true);}
   setBlock(x,fixture.y,fixture.z,i?QC_SOUL_CAMPFIRE:QC_CAMPFIRE,true);
  }
  gamerules.doMobSpawning=false;cfg.captureMouse=false;show(true);
  return {entries,cooking,archiveSat:archiveFixture.qcSat,legacy:[validItem(17),validItem(105),qcCampfireMeats.get(17)],width:innerWidth,height:innerHeight};
 })()`);
 assert.deepEqual(meta.entries.map(r=>r.h),[2,6,3,5,3,8,3,8]);
 assert.deepEqual(meta.entries.map(r=>r.s),[1.2,7.2,1.8,6,1.8,12.8,1.8,12.8]);
 for(const row of meta.entries)assert(row.known&&row.locale===row.ru&&row.actual===8+row.h&&Math.abs(row.buffer-row.s+.5)<1e-8);
 assert.equal(new Set(meta.entries.map(row=>row.icon)).size,8);assert(meta.cooking.every(Boolean));
 assert(Math.abs(meta.archiveSat-3.9)<1e-8);assert.deepEqual(meta.legacy,[true,true,105]);
 const fish=341,sets=[[17,fish,13230,13234],[17,fish,13232,13236]];
 for(const [which,items] of sets.entries())for(const [i,id] of items.entries()){
  const ray=await run(`(()=>{
   const {x,y,z}=meatFixture,dx=x[${which}];
   Object.assign(P,{x:dx+.5,y,z:z+3.23,yaw:0,pitch:-.35,vx:0,vy:0,vz:0,ground:true,hg:10,qcSat:0});
   P.inv[${id}]=2;hotbar[activeSlot]=${id};
   const ordinary=ray(),interaction=ray(false,false,true);
   return [ordinary&&get(...ordinary.c),interaction&&get(...interaction.c),document.elementFromPoint(innerWidth/2,innerHeight/2)===canvas,qcLiveInput()];
  })()`);
  assert.equal(ray[1],which?13202:13200,JSON.stringify(ray));assert.notEqual(ray[0],ray[1]);assert(ray[2]&&ray[3],JSON.stringify(ray));
  const x=Math.round(meta.width/2),y=Math.round(meta.height/2);
  await cdp("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"right",buttons:2,clickCount:1},sessionId);
  await cdp("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"right",buttons:0,clickCount:1},sessionId);
  const state=await run(`(()=>{const f=meatFixture,items=qcCampfireCooking.get(idx(f.x[${which}],f.y,f.z));return [items?.length,items?.at(-1).id,P.inv[${id}],P.hg];})()`);
  assert.deepEqual(state,[i+1,id,1,10]);
 }
 const done=await run(`(async()=>{
  show(false);qcCampfireTick(60);const out=drops.map(d=>d.id).sort((a,b)=>a-b);
  P.hg=16;P.qcSat=9.4;const state=structuredClone(worldPayload());
  if(!await qcEnterWorld([true,state],"overworld"))throw Error("Meat reload failed");
  return {out,sat:P.qcSat,noise:qcAtlasDiagnostics().collisions};
 })()`);
 assert.deepEqual(done.out,[105,105,342,342,13231,13233,13235,13237]);assert.equal(done.sat,9.4);assert.deepEqual(done.noise,[]);assert.deepEqual(log,[]);
 console.log("PASS 8 distinct meats, nutrition buffer and snapshot, furnace/smoker and campfire recipes, and trusted RMB aiming above the campfire base");
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}