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
game.server.on('request',(req,res)=>req.url==='/?bubble-column-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?bubble-column-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-bubble-column-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Bubble-column fixture timed out: '+log.join('\n'));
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

 const result=await run("("+async function(){
  if(!await qcEnterWorld([true,null,18631,'survival',{type:'flat',structures:false,biome:'Plains',difficulty:'peaceful',allowCheats:true}],'overworld'))throw Error('world');
  renderer.setAnimationLoop(null);show(true);cfg.captureMouse=false;
  P.x=66.5;P.y=56;P.z=66.5;P.yaw=P.pitch=0;
  const y=36,top=43,z=36,positions=[];
  function column(x,base=198){
   setBlock(x,y-1,z,base,true);
   for(let yy=y;yy<top;yy++){setBlock(x,yy,z,9,true);wl.delete(idx(x,yy,z));}
   positions.push(x);
   return [x+.5,y+1.25,z+.5];
  }
  const drop=(x,base)=>{
   const [a,b,c]=column(x,base);spawnDrop(a,b-.3,c,4,0,0,0);
   return drops.at(-1);
  };
  const up=drop(36),down=drop(39,QC_MAGMA_BLOCK),plain=drop(42,3),covered=drop(45);
  setBlock(45,top,z,3,true);
  const held=id=>{giveToHotbar(id,2);activeSlot=hotbar.indexOf(id);if(activeSlot<0)throw Error('slot '+id);};
  const added=[];
  function add(kind,o,x){
   if(!o)throw Error('missing '+kind);
   const p=(o.m||o.mesh).position;p.set(...column(x));o.v.set(.04,.12,0);
   added.push({kind,o,p,x});
  }
  held(92);giveToHotbar(93,2);qcBowDraw={source:'fixture',off:false,slot:activeSlot,index:qcHandIndex(false,92),started:performance.now()-1200};qcBowRelease('fixture');add('arrow',shots.at(-1),48);
  for(const [id,x,kind] of [[84,51,'snowball'],[85,54,'ice'],[QC_TABLE_EGG,57,'egg']]){
   held(id);qcLocalThrowClock.other=-Infinity;
   if(!qcTryHeldThrow(id))throw Error('throw '+kind);
   add(kind,shots.at(-1),x);
  }
  held(300);qcThrowPearl();add('pearl',qcPearls.at(-1),60);
  const potion=QC_SPLASH_POTIONS.keys().next().value;held(potion);qcThrowSplash(potion);add('potion',qcSplashShots.at(-1),63);
  held(QC_TRIDENT);qcTridentDraw={source:'fixture',off:false,slot:activeSlot,index:qcHandIndex(false,QC_TRIDENT),start:performance.now()-1200};qcTridentRelease('fixture');add('trident',qcTridentShots.at(-1),69);
  const profile=()=>added.map(({kind,o,p})=>({kind,y:p.y,ttl:o.t??o.time,held:o.qcBubbleHeld,live:shots.includes(o)||qcPearls.includes(o)||qcSplashShots.includes(o)||qcTridentShots.includes(o)}));
  const tick=(n,dt=.025)=>{for(let i=0;i<n;i++){updateDrops(dt);updateShots(dt);qcStepPearls(dt);qcStepSplashes(dt);qcTridentTick(dt);}};
  const before=profile();tick(34);
  const initial={up:up.y,down:down.y,plain:plain.y,covered:covered.y};
  tick(266);
  const stable=profile(),end={up:up.y,down:down.y,plain:plain.y,covered:covered.y};
  const min=Array(added.length).fill(Infinity),max=Array(added.length).fill(-Infinity);
  for(let k=0;k<60;k++){tick(1);added.forEach(({p},i)=>{min[i]=Math.min(min[i],p.y);max[i]=Math.max(max[i],p.y);});}
  const bob=max.map((hi,i)=>hi-min[i]);
  const freezeStart=profile(),dropY=up.y;
  qcTickFrozen=true;qcGameFrame(performance.now()+80);qcTickFrozen=false;
  const freezes=JSON.stringify(freezeStart)===JSON.stringify(profile())&&dropY===up.y;
  const potionShot=added.find(q=>q.kind==='potion');
  setBlock(potionShot.x,top,z,3,true);
  tick(24);
  const coveredStopped=!qcSplashShots.includes(potionShot.o),noRoofBypass=potionShot.p.y<top+.30;
  const snow=added.find(q=>q.kind==='snowball');
  setBlock(snow.x,y+2,z,3,true);
  tick(100);
  const disconnect=!shots.includes(snow.o)&&!qcBubbleDirection(snow.x,top-1,z);
  const arrow=added.find(q=>q.kind==='arrow'),arrowsBefore=P.inv[93]??0;
  P.x=arrow.p.x;P.z=arrow.p.z;P.y=arrow.p.y-.62;
  tick(6);
  const arrowCollected=!shots.includes(arrow.o)&&(P.inv[93]??0)===arrowsBefore+1;
  return {before,initial,stable,end,bob,freezes,coveredStopped,noRoofBypass,disconnect,arrowCollected};
 }.toString()+")()");
 console.log(JSON.stringify(result),log);
 assert(result.initial.up>result.initial.plain+.3&&result.initial.down<36.4,result.initial);
 assert(result.end.up>43&&result.end.up<43.2&&result.end.down<36.3,result.end);
 assert(result.end.covered>42.6&&result.end.covered<43,result.end);
 for(const row of result.stable){assert(row.live&&row.held&&row.y>43&&row.y<43.2,row);assert.equal(row.ttl,result.before.find(x=>x.kind===row.kind).ttl);}
 assert(result.bob.every(v=>v>.015&&v<.15));
 for(const k of ['freezes','coveredStopped','noRoofBypass','disconnect','arrowCollected'])assert.equal(result[k],true,k);
 assert.deepEqual(log,[]);
 console.log('PASS bubble column dropped items, projectile suspension, impact, pickup, disconnect, cover and freeze');
}finally{
 ws?.close();const exited=once(child,'exit').catch(()=>{});child.kill();await Promise.race([exited,pause(1500)]);await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
