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
  slot.remove();return {clock:QC_CLOCK,compass:QC_COMPASS};
 })()`);
 console.log('PASS crafted navigation tools, day and night HUD/hand dials, all dimension clock motion, world-spawn compass',report);
 assert.deepEqual(log,[]);

}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}