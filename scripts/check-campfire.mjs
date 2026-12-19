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
game.server.on('request',(req,res)=>req.url==='/?campfire-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?campfire-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-campfire-'));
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
 await poll(()=>run("typeof qcCampfireTick===\"function\"&&typeof qc15NetTick===\"function\""));
 const result=await run(`(async()=>{
  if(!await qcEnterWorld([true,null,421,"survival",{type:"flat",structures:false,biome:"Plains",difficulty:"normal",allowCheats:true}],"overworld"))throw Error("Campfire world failed");
  playing=false;gameMode="survival";const x=20,y=25,z=20,key=idx(x,y,z),soulKey=idx(x+3,y,z);
  setBlock(x,y-1,z,3,true);setBlock(x+3,y-1,z,3,true);
  setBlock(x,y,z,QC_CAMPFIRE,true);setBlock(x+3,y,z,QC_SOUL_CAMPFIRE,true);setBlock(x,y,z-1,4,true);
  const type=[qcLitCampfireAt(x,y,z),qcLitCampfireAt(x+3,y,z),qcIsFire(get(x,y,z)),qcIsFire(get(x+3,y,z))];
  const light=[qcNearbyNetherLight(x,y,z),qcNearbyNetherLight(x+3,y,z)];
  const tiles=(a,b,id)=>{const u=[];qcCampfireMeshFlame({},(_g,_pts,tile)=>u.push(tile),id,a,y,b);return u;};
  const flames=[tiles(x,z,QC_CAMPFIRE),tiles(x+3,z,QC_SOUL_CAMPFIRE)];
  const aim=a=>Object.assign(P,{x:a+.5,y:y+2.3,z:z+.5,yaw:0,pitch:-1.54});aim(x);
  P.inv[17]=5;hotbar[activeSlot]=17;P.hg=10;const beforeFood=P.hg;
  for(let i=0;i<5;i++)act(true,false);
  const insert=[P.inv[17],qcCampfireCooking.get(key)?.length,P.hg===beforeFood];
  qcCampfireTick(59.9);const early=drops.some(d=>d.id===105);
  qcCampfireTick(.1);const cooked=drops.filter(d=>d.id===105).reduce((n,d)=>n+d.count,0);
  const woodIntact=get(x,y,z-1)===4&&!qcGroundFires.has(key);
  aim(x+3);P.inv[341]=2;hotbar[activeSlot]=341;act(true,false);act(true,false);qcCampfireTick(12.5);
  const save=structuredClone(worldPayload());
  if(!await qcEnterWorld([true,save],"overworld"))throw Error("Campfire reload failed");
  const restored=qcCampfireCooking.get(soulKey)?.map(j=>[j.id,j.left]);
  const r0=drops.filter(d=>d.id===341).reduce((n,d)=>n+d.count,0);
  const shovel=QC_TOOL_IDS.shovel[0];P.inv[shovel]=1;hotbar[activeSlot]=shovel;aim(x+3);act(true,false);
  const extinguish=[get(x+3,y,z),qcCampfireLitKeys.has(soulKey),qcCampfireCooking.has(soulKey),drops.filter(d=>d.id===341).reduce((n,d)=>n+d.count,0)-r0];
  const outLight=qcNearbyNetherLight(x+4,y,z);
  P.inv[79]=1;hotbar[activeSlot]=79;act(true,false);
  const relit=get(x+3,y,z),actor=spawnEggMob(EGG_ID.get("pig"),x+.5,y+1,z+.5)?mobs.at(-1):null;
  if(!actor)throw Error("campfire contact fixture failed");
  actor.y=y+.31;const mobHp=actor.hp;
  Object.assign(P,{x:x+3.5,y:y+.31,z:z+.5,hp:20});
  qcCampfireDamageTime=0;qcCampfireTick(.02);
  const damage=[P.hp,actor.hp<mobHp,(P.qcFireTime||0)===0,(actor.qcBurn||0)===0];
  const truth=id=>Boolean(RECIPES.find(r=>r.out===id&&r.req.some(([mat])=>mat===(id===QC_CAMPFIRE?33:198))&&r.req.some(([mat,n])=>mat===57&&n===3)));
  setBlock(x+7,y,z,29,true);aim(x+7);
  for(const material of qcCampfireLogItems)delete P.inv[material];
  Object.assign(P.inv,{57:3,8:1,19:1,8910:1,[QC_CHARCOAL]:1});P.inv[33]=0;
  openInv(true,false);const needsTable=!Array.from($("craft-grid").querySelectorAll("[data-qc-craft-output]")).find(b=>b.dataset.qcCraftOutput===String(QC_CAMPFIRE));
  openInv(true,true,[x+7,y,z]);
  const button=Array.from($("craft-grid").querySelectorAll("[data-qc-craft-output]")).find(b=>b.dataset.qcCraftOutput===String(QC_CAMPFIRE));
  if(!button)throw Error("No regular campfire in crafting UI");
  button.click();qcCloseInventory();
  const mixed=[P.inv[QC_CAMPFIRE]||0,P.inv[8]||0,P.inv[19]||0,P.inv[8910]||0,P.inv[QC_CHARCOAL]||0];
  Object.assign(P.inv,{57:3,203:1,204:1,243:1,[QC_SOUL_SOIL]:1});P.inv[198]=0;
  const recipe=RECIPES.findIndex(row=>row.out===QC_SOUL_CAMPFIRE);qc15CraftRecipe(recipe);
  const soul=[P.inv[QC_SOUL_CAMPFIRE]||0,P.inv[203]||0,P.inv[204]||0,P.inv[243]||0,P.inv[QC_SOUL_SOIL]||0];
  Object.assign(P.inv,{57:3,4:1,254:1,[QC_BAMBOO_BLOCK]:1,198:1});qc15CraftRecipe(recipe);
  const invalid=[P.inv[QC_SOUL_CAMPFIRE]||0,P.inv[4],P.inv[254],P.inv[QC_BAMBOO_BLOCK],P.inv[198]];
  const chunks=qcBuildMeshRows(Math.floor(x/C),Math.floor(z/C),null,false,true,new Map([[(x%C)*C+z%C,[y]]]),false).next().value;
  return {type,light,flames,insert,early,cooked,woodIntact,restored,extinguish,outLight,relit,damage,needsTable,mixed,soul,invalid,recipes:[truth(QC_CAMPFIRE),truth(QC_SOUL_CAMPFIRE)],mesh:chunks[2].i.length,atlas:qcAtlasDiagnostics().collisions};
 })()`);
 assert.deepEqual(result.type,[true,true,false,false]);
 assert.equal(result.light[0],1);assert(result.light[1]>.8&&result.light[1]<1);
 assert.deepEqual(result.flames,[[259,259],[260,260]]);assert(result.mesh>=24);assert.deepEqual(result.atlas,[]);
 assert.deepEqual(result.insert,[1,4,true]);assert.equal(result.early,false);assert.equal(result.cooked,4);assert(result.woodIntact);
 assert.deepEqual(result.restored,[[341,47.5],[341,47.5]]);assert.deepEqual(result.extinguish,[13203,false,false,2]);
 assert.equal(result.relit,13202);assert(result.outLight<.83);assert.deepEqual(result.damage,[18,true,true,true]);
 assert(result.needsTable);assert.deepEqual(result.mixed,[1,0,0,0,0]);
 assert.deepEqual(result.soul,[1,0,0,0,0]);assert.deepEqual(result.invalid,[1,1,1,1,1]);
 assert.deepEqual(result.recipes,[true,true]);assert.deepEqual(log,[]);
 console.log("PASS real use, four cooking slots and exact sixty seconds, saved queue, shovel extinguish/re-light, lit renderer and emission, contact only, two valid recipes");
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}