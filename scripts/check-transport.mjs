import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-transport-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Transport integration fixture timed out: '+log.join('\n'));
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
  else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')log.push(m.params.args.map(x=>x.description||x.value||'').join(' '));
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
 await poll(()=>run("typeof qcTransportStep==='function'&&typeof qc15NetTick==='function'"));
 assert(await run("qcEnterWorld([true,null,18631,'survival',{type:'flat',structures:false,biome:'Plains',difficulty:'normal',allowCheats:true}],'overworld')"),log.join('\n'));
 const result=await run("("+function(){
  playing=false;Object.assign(P,{x:45.5,y:26,z:45.5,hp:20});
  const y=23,h=[20,y,20],chest=[20,y-1,20],end=[24,y-1,20],noEnd=[24,y,20];
  setBlock(...chest,QC_CHEST);setBlock(...h,QC_HOPPER);setBlock(...end,QC_ENDER_CHEST);setBlock(...noEnd,QC_HOPPER);
  const take=(pos,n)=>{spawnDrop(pos[0]+.5,pos[1]+.82,pos[2]+.5,31,0,0,0,0,n);const ix=drops.length-1;return qcTransportTakeDrop(drops[ix],ix);};
  const intake=take(h,3),regular=qcChestAt(idx(...chest)).some(s=>s?.[0]===31&&s[1]===3);
  const rejectEnd=take(noEnd,2)&&qcEnderSlots.every(s=>!s)&&qcTransportHoppers.get(idx(...noEnd)).slots[0][1]===2;
  const two=[27,y,20],third=[28,y,20];setBlock(...two,QC_HOPPER);setBlock(...third,QC_HOPPER+2);
  qcTransportHoppers.get(idx(...third)).slots[0]=[32,1];qcTransportStep(.3);
  const chain=qcTransportHoppers.get(idx(...two)).slots[0]?.[0]===32;
  for(let x=30;x<=35;x++){const height=x>=33?y+1:y;setBlock(x,height-1,30,3);setBlock(x,height,30,x===33?QC_DETECTOR_RAIL:QC_RAIL);}
  const track=qcRailLinks([32,y,30]).some(q=>q[0]===33&&q[1]===y+1);
  const c=qcTransportNewCart(QC_MINECART,[30,y,30]);c.speed=5;
  let signal=false;
  for(let i=0;i<65;i++){qcTransportStep(.025);if(qcRailRedstoneOutput([33,y+1,30],null,QC_DETECTOR_RAIL)===15)signal=true;}
  const climbed=c.pos[1]>y+.5,passed=c.p[0]>=33;
  setBlock(48,y-1,36,QC_REDSTONE_BLOCK);setBlock(48,y,36,QC_POWERED_RAIL);
  setBlock(49,y-1,36,3);setBlock(49,y,36,QC_RAIL);
  const poweredCart=qcTransportNewCart(QC_MINECART,[48,y,36]);
  for(let i=0;i<22;i++)qcTransportStep(.025);
  const poweredMoves=poweredCart.pos[0]>48.8&&poweredCart.speed>0;
  qcTransportDropCart(poweredCart,false);
  setBlock(53,y-1,36,3);setBlock(53,y,36,QC_RAIL);
  const collector=qcTransportNewCart(QC_HOPPER_CART,[53,y,36]);qcTransportStep(.05);
  spawnDrop(53.5,y+.3,36.5,32,0,0,0,0,2);
  const catches=qcTransportTakeDrop(drops.at(-1),drops.length-1)&&collector.slots[0]?.[1]===2;
  qcTransportDropCart(collector,false);
  setBlock(56,y-1,36,3);setBlock(56,y,36,QC_RAIL);setBlock(56,y,37,3);
  const blastingCart=qcTransportNewCart(QC_TNT_CART,[56,y,36]);blastingCart.fuse=.025;qcTransportStep(.05);
  const tntWorks=!qcTransportCarts.has(blastingCart.key)&&get(56,y,37)===0;
  const stash=worldPayload();qcTransportRestore(stash);
  const persisted=qcTransportCarts.size===1&&qcTransportHoppers.get(idx(...noEnd))?.slots[0]?.[1]===2;
  const frame=qcTransportFrame(),packet=qc15ObjectFrame({});const published=packet.carts?.length===1;
  qcTransportClear();qcTransportGuestFrame(frame);const guest=qcTransportCarts.size===1&&qcTransportCarts.values().next().value.id===QC_MINECART;
  const protectedId=QC_REINFORCED_DEEPSLATE;
  for(const p of [[41,y,41],[42,y,41],[43,y,41],[41,y,42],[42,y,42]])setBlock(...p,0);
  setBlock(41,y,41,protectedId);setBlock(42,y,41,OBSIDIAN_ID);setBlock(43,y,41,11);setBlock(41,y,42,3);setBlock(42,y,42,239);
  qcGameBlast(42.5,y+.5,41.5,'tnt');
  const blast=get(41,y,41)===protectedId&&get(42,y,41)===OBSIDIAN_ID&&get(43,y,41)===11&&get(42,y,42)===239&&get(41,y,42)===0;
  return {intake,regular,rejectEnd,chain,track,signal,climbed,passed,persisted,published,guest,blast,poweredMoves,catches,tntWorks};
 }.toString()+")()");
 for(const [key,value] of Object.entries(result))assert.equal(value,true,key);
 const start=await run('('+function(){
  qcTransportClear();show(true);hasStarted=true;cfg.captureMouse=false;gameMode='creative';hotbar.fill(0);
  const y=23,z=44;
  for(let x=25;x<=44;x++){setBlock(x,y-1,z,3);for(let by=y;by<=y+3;by++)setBlock(x,by,z,0);setBlock(x,y,z,QC_RAIL);}
  const all=[QC_MINECART,QC_HOPPER_CART,QC_TNT_CART];
  const artwork=all.map(id=>qcMakeItemIcon(id).toDataURL());
  const shapes=all.map(id=>{const held=qcMakeHeld(id);const mesh=held.userData.kind==='minecart'&&held.children.every(o=>o.geometry?.type==='BoxGeometry');const parts=held.children.length;disposeMesh(held,false);return [mesh,parts];});
  globalThis.cartFixture={};for(const [i,id] of all.entries())cartFixture[id]=qcTransportNewCart(id,[27+i*7,y,z])?.key;
  globalThis.cartAim=id=>{const c=qcTransportCarts.get(cartFixture[id]);if(!c)return false;const [x,y,z]=c.pos;
   setBlock(Math.floor(x),Math.floor(y)-1,Math.floor(z)+3,3);
   for(let k=1;k<=3;k++)for(let h=0;h<3;h++)setBlock(Math.floor(x),Math.floor(y)+h,Math.floor(z)+k,0);
   Object.assign(P,{x,y:Math.floor(y),z:z+3,yaw:0,pitch:Math.atan2(y+.28-Math.floor(y)-eyeOffset,3),vx:0,vy:0,vz:0,fly:false,fallPeak:null});
   return qcTransportAim()?.id===id;
  };
  globalThis.cartClicks=[];canvas.addEventListener('mousedown',e=>{if(e.button===2)cartClicks.push(e.isTrusted)});
  cartAim(QC_MINECART);const r=canvas.getBoundingClientRect();
  return {icons:new Set(artwork).size,shapes,point:{x:r.left+r.width/2,y:r.top+r.height/2},usable:qcLiveInput()&&qcDesktopPointer};
 }.toString()+')()');
 assert.equal(start.icons,3);assert.equal(start.usable,true);
 assert(start.shapes.every(([mesh])=>mesh));assert(start.shapes[1][1]>start.shapes[0][1]&&start.shapes[2][1]>start.shapes[1][1]);
 async function rightClick(){for(const [type,buttons] of [['mousePressed',2],['mouseReleased',0]])await cdp('Input.dispatchMouseEvent',{type,...start.point,button:'right',buttons,clickCount:1},sessionId)}
 assert(await run('cartAim(QC_MINECART)'));await rightClick();
 await poll(()=>run("qcTransportRiding===cartFixture[QC_MINECART] && qcTransportCarts.get(qcTransportRiding)?.rider==='local'"),8000);
 assert(await run("(()=>{const c=qcTransportCarts.get(qcTransportRiding);c.speed=0;const f=qcTransportRide(1)&&c.speed>=2.5;const old=c.speed;const b=qcTransportRide(-1)&&c.speed<old;qcViewMode=1;qcRenderPlayerView(false,performance.now(),.016);qcViewMode=0;return f&&b&&qcAvatarTorso.rotation.x<-.08})()"));
 await rightClick();await poll(()=>run('qcTransportRiding===null'),5000);
 for(const id of ['QC_HOPPER_CART','QC_TNT_CART']){assert(await run('cartAim('+id+')'));await rightClick();assert(await run('qcTransportRiding===null'));}
 assert((await run('cartClicks')).every(Boolean));assert.equal((await run('cartClicks')).length,4);
 console.log('PASS three cart inventory icons and held meshes, real right-click mount/dismount, seated pose and onward/brake controls');
 assert.deepEqual(log,[]);
 console.log('PASS hopper regular chest, not Ender Chest, hopper transfer, rail slopes, detector signal, minecart persistence and replication, protected blast blocks');
}finally{
 ws?.close();const exited=once(child,'exit').catch(()=>{});child.kill();await Promise.race([exited,pause(1500)]);await game.close();
 const target=await realpath(root),base=await realpath(tmpdir());
 if(dirname(target).toLowerCase()===base.toLowerCase()&&/qubecraft-transport-[a-z0-9]+$/i.test(target))await rm(target,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
