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
  const intake=take(h,3)&&qcChestAt(idx(...h))[0]?.[1]===3&&qcChestAt(idx(...chest)).every(s=>!s);
  for(let i=0;i<4;i++)qcTransportStep(.3);
  const regular=qcChestAt(idx(...chest)).some(s=>s?.[0]===31&&s[1]===3)&&qcChestAt(idx(...h)).every(s=>!s);
  const rejectEnd=take(noEnd,2)&&qcEnderSlots.every(s=>!s)&&qcTransportHoppers.get(idx(...noEnd)).slots[0][1]===2;
  const aimed=[30,y,22],wrong=[30,y-1,22],actual=[31,y,22];
  setBlock(...aimed,QC_HOPPER+1);setBlock(...wrong,QC_CHEST);setBlock(...actual,3);
  const lockedSlots=qcChestAt(idx(...aimed));
  lockedSlots[0]=[31,2];qcTransportStep(.3);
  const refusesWrong=lockedSlots[0]?.[1]===2&&qcChestAt(idx(...wrong)).every(s=>!s);
  setBlock(...actual,QC_CHEST);qcTransportStep(.3);
  const acceptsNozzle=qcChestAt(idx(...actual))[0]?.[1]===1&&lockedSlots[0]?.[1]===1;
  const model=qcMakeHeld(QC_HOPPER),hopperArt=qcHopperVisual(QC_HOPPER+1).at(-1)[3]===16&&model.userData.partCount===8;
  disposeMesh(model);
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
  return {intake,regular,rejectEnd,refusesWrong,acceptsNozzle,hopperArt,chain,track,signal,climbed,passed,persisted,published,guest,blast,poweredMoves,catches,tntWorks};
 }.toString()+")()");
 for(const [key,value] of Object.entries(result))assert.equal(value,true,key);
 const start=await run('('+function(){
  qcTransportClear();show(true);hasStarted=true;cfg.captureMouse=false;gameMode='creative';hotbar.fill(0);
  const y=23,z=44;
  for(let x=25;x<=61;x++){setBlock(x,y-1,z,3);for(let by=y;by<=y+3;by++)setBlock(x,by,z,0);setBlock(x,y,z,QC_RAIL);}
  const all=[QC_MINECART,QC_HOPPER_CART,QC_TNT_CART,QC_SPAWNER_CART,QC_CHEST_CART];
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
 assert.equal(start.icons,5);assert.equal(start.usable,true);
 assert(start.shapes.every(([mesh])=>mesh));assert(start.shapes[1][1]>start.shapes[0][1]&&start.shapes[2][1]>start.shapes[1][1]);
 async function rightClick(){for(const [type,buttons] of [['mousePressed',2],['mouseReleased',0]])await cdp('Input.dispatchMouseEvent',{type,...start.point,button:'right',buttons,clickCount:1},sessionId)}
 assert(await run('cartAim(QC_MINECART)'));await rightClick();
 await poll(()=>run("qcTransportRiding===cartFixture[QC_MINECART] && qcTransportCarts.get(qcTransportRiding)?.rider==='local'"),8000);
 assert(await run("(()=>{const c=qcTransportCarts.get(qcTransportRiding);c.speed=0;const f=qcTransportRide(1)&&c.speed>=2.5;const old=c.speed;const b=qcTransportRide(-1)&&c.speed<old;qcViewMode=1;qcRenderPlayerView(false,performance.now(),.016);qcViewMode=0;return f&&b&&qcAvatarTorso.rotation.x<-.08})()"));
 await rightClick();await poll(()=>run('qcTransportRiding===null'),5000);
 for(const id of ['QC_HOPPER_CART','QC_TNT_CART']){assert(await run('cartAim('+id+')'));await rightClick();assert(await run('qcTransportRiding===null'));}
 assert(await run('(()=>{const egg=EGG_ID.get("pig");giveToHotbar(egg,1);return qcSetHotStack(activeSlot,egg,0)&&cartAim(QC_SPAWNER_CART)})()'));await rightClick();
 assert(await run('qcTransportCarts.get(cartFixture[QC_SPAWNER_CART]).spawnerEgg===EGG_ID.get("pig")'));
 assert(await run('cartAim(QC_CHEST_CART)'));await rightClick();
 assert(await run('qcChestOpen?.id===QC_CHEST_CART && qcChestSlotRefs().length===27'));
 assert((await run('cartClicks')).every(Boolean));assert.equal((await run('cartClicks')).length,6);
 const lootCart=await run('('+function(){
  const key=cartFixture[QC_CHEST_CART],cart=qcTransportCarts.get(key),p=cart.p;
  const recipe=qcTransportCrafts().find(q=>q.out===QC_CHEST_CART)?.req;
  giveToHotbar(31,3);const before=P.inv[31];
  const depositing=qcDepositChest(31,true,0)&&cart.slots[0]?.[1]===3;
  qcCloseChest();
  cartAim(QC_CHEST_CART);const a=qc15NewAccount(),[cx,cy,cz]=cart.pos,ay=Math.floor(cy);a.p=[cx,ay,cz+2.7,0,Math.atan2(cy+.28-ay-(STAND_HEIGHT-.2),2.7)];
  qc15WithPlayer(a,()=>qc15ChestAction(a,'fixture','chest-open',{cartKey:-1,pos:[0,0,0]}));
  const actualTarget=a.chest?.cartKey===key;
  qc15WithPlayer(a,()=>qc15ChestAction(a,'fixture','chest-take',{id:31,index:0,full:false}));
  const one=a.inv[31]===1&&cart.slots[0]?.[1]===2&&(P.inv[31]||0)===before-3;
  a.p[0]+=30;qc15WithPlayer(a,()=>qc15ChestAction(a,'fixture','chest-take',{id:31,index:0,full:true}));
  const range=a.inv[31]===1&&cart.slots[0]?.[1]===2;
  qcTransportRestore(structuredClone(worldPayload()));
  const persisted=qcTransportCarts.get(key)?.slots[0]?.[1]===2;
  const px=p[0]+4,z=p[2],y=p[1];
  setBlock(px,y-1,z,QC_HOPPER,true);setBlock(px,y,z,QC_RAIL,true);
  const found=qcTransportNewLootCart([px,y,z],[[89,3],[481,1]]);
  const generated=found?.slots[0]?.[0]===89&&found.slots.length===27&&!qcTransportNewLootCart([px,y,z],[[89,3]]);
  qcTransportStep(.3);
  const hopper=qcTransportHopperSlots(idx(px,y-1,z)),drained=hopper?.[0]?.[0]===89&&hopper[0][1]===1&&found?.slots[0]?.[1]===2;
  return {recipe,depositing,actualTarget,one,range,persisted,generated,drained};
 }.toString()+')()');
 assert.deepEqual(lootCart,{recipe:[[13020,1],[450,1]],depositing:true,actualTarget:true,one:true,range:true,persisted:true,generated:true,drained:true});
 console.log('PASS chest minecart: trusted menu, host intent/range, persistent 27-slot loot and hopper drain');
 const mobileSpawner=await run('('+function(){
  const key=cartFixture[QC_SPAWNER_CART],cart=qcTransportCarts.get(key),p=cart.p;
  if(qcTransportCrafts().some(recipe=>recipe.out===QC_SPAWNER_CART))throw Error('unexpected survival recipe');
  const saved=structuredClone(worldPayload());qcTransportRestore(saved);
  let restored=qcTransportCarts.get(key);const config=restored?.spawnerEgg===EGG_ID.get('pig');
  for(let x=p[0]-4;x<=p[0]+4;x++)for(let z=p[2]-4;z<=p[2]+4;z++){
   setBlock(x,p[1]-1,z,3,true);
   if(x!==p[0]||z!==p[2])setBlock(x,p[1],z,0,true);
  }
  restored.spawnerLeft=0;const origin='cart:'+key,amount=()=>mobs.filter(m=>m.qcSpawnerOrigin===origin&&!m.dead).length;
  const mode=gameMode;gameMode='survival';
  for(let n=0;n<80&&amount()<4;n++){restored.spawnerLeft=0;qcTransportStep(.1)}
  const spawned=amount()===4;
  restored.spawnerLeft=0;qcTransportStep(.1);const cap=amount()===4;
  const scope=3000;
  const types=[QC_MINECART,QC_SPAWNER_CART],samples=[];
  for(let i=0;i<2;i++){
   const x=p[0]+10+i*6,y=p[1],z=p[2];
   setBlock(x,y-1,z,3,true);setBlock(x,y,z,QC_RAIL,true);setBlock(x,y+1,z,0,true);setBlock(x,y+2,z,3,true);
   const unit=qcTransportNewCart(types[i],[x,y,z]);unit.lightAt=0;qcTransportCartLight(unit,scope);
   const first=unit.mesh.children[0],dark=first.material.color.r;
   setBlock(x,y,z+1,35,true);qcTransportCartLight(unit,scope+500);
   const lit=first.material.color.r;
   samples.push(dark<lit&&lit<=first.userData.qcCartColor.r+.0001);
  }
  const rows=qcTransportFrame();qcTransportClear();qcTransportGuestFrame(rows);const guest=qcTransportCarts.get(key)?.id===QC_SPAWNER_CART;
  gameMode=mode;return {config,spawned,cap,samples,guest};
 }.toString()+')()');
 assert.deepEqual(mobileSpawner,{config:true,spawned:true,cap:true,samples:[true,true],guest:true});
 console.log('PASS spawner cart egg configuration, survival spawn cap, saved configuration, replication and light response');
 const nearSpawner=await run('('+function(){
  gameMode='survival';const variants=[];
  for(const moving of [false,true]){
   const x=moving?83:72,y=25,z=52,egg=EGG_ID.get('pig'),p=[x,y,z],target=[x+1.5,y,z+.5];
   setBlock(x,y-1,z,3,true);setBlock(x+1,y-1,z,3,true);setBlock(x+1,y,z,0,true);setBlock(x+1,y+1,z,0,true);
   setBlock(...p,moving?QC_RAIL:452,true);
   const source=moving?qcTransportNewCart(QC_SPAWNER_CART,p):{egg,x,y,z,left:0,ember:1000};
   if(moving){source.spawnerEgg=egg;source.spawnerLeft=0;}else qcSpawnerBlocks.set(idx(...p),source);
   const origin=moving?'cart:'+source.key:idx(...p),amount=()=>mobs.filter(m=>m.qcSpawnerOrigin===origin&&!m.dead).length;
   const original=Math.random;let r=0;Math.random=()=>[.60,.50,.50][r++%3];
   try{
    Object.assign(P,{x:target[0],y,z:target[2]});
    const overlaps=qcSpawnerPosition({egg,x,y,z})===null;
    Object.assign(P,{x:target[0]-.9,y,z:target[2]});
    const naturalBlocked=!spawnEggMob(egg,...target,null,true);
    const step=()=>{r=0;if(moving)qcTransportSpawnTick(source,.6);else qcStepSpawners(.6);};
    setBlock(x,y,z+1,35,true);step();const torchStopped=amount()===0;setBlock(x,y,z+1,0,true);
    if(moving)source.spawnerLeft=0;else source.left=0;
    step();const created=mobs.find(m=>m.qcSpawnerOrigin===origin);
    variants.push({overlaps,naturalBlocked,torchStopped,near:!!created&&Math.hypot(created.x-P.x,created.y-P.y,created.z-P.z)<1});
   }finally{Math.random=original}
  }
  return variants;
 }.toString()+')()');
 const nearExpected={overlaps:true,naturalBlocked:true,torchStopped:true,near:true};
 assert.deepEqual(nearSpawner,[nearExpected,nearExpected]);
 console.log('PASS both spawners spawn within one block, natural spawn still blocked, overlap and torch suppression preserved');
 const onTheMove=await run('('+function(){
  const x=70,y=32,z=31,ammo=89;
  for(let ix=x-1;ix<=x+9;ix++){setBlock(ix,y-1,z,3,true);setBlock(ix,y,z,QC_RAIL,true);setBlock(ix,y+1,z,0,true);setBlock(ix,y+2,z,0,true);}
  setBlock(x-1,y,z,0,true);
  setBlock(x+1,y-1,z,QC_CHEST,true);setBlock(x+2,y-1,z,QC_CHEST,true);setBlock(x+3,y-1,z,QC_ENDER_CHEST,true);
  setBlock(x+3,y-1,z+1,QC_CHEST,true);setBlock(x+6,y-1,z,QC_HOPPER,true);
  const slots=(xx,zz=z)=>qcChestAt(idx(xx,y-1,zz));
  slots(x+2).fill(null);for(let i=0;i<27;i++)slots(x+2)[i]=[32,64];
  const cart=qcTransportNewCart(QC_HOPPER_CART,[x,y,z]);cart.speed=8;
  const total=rows=>rows.reduce((n,row)=>n+(row?.[0]===ammo?row[1]:0),0);
  spawnDrop(x+1.06,y+1.1,z+.5,ammo,0,-12,0,0,3);
  const fallingDrop=drops.at(-1),before=cart.pos[0];qcTransportStep(.05);updateDrops(.05);
  const caught=cart.pos[0]>before&&total(cart.slots)===3&&!drops.includes(fallingDrop);
  let exact=false,kept=false,released=false;
  for(let i=0;i<40;i++){
   qcTransportStep(.05);updateDrops(.05);const column=Math.floor(cart.pos[0]);
   if(column===x+1&&total(slots(x+1))===1&&cart.speed>0)exact=true;
   if(column===x+4&&total(cart.slots)===2&&!total(slots(x+3,z+1)))kept=true;
   if(column===x+6&&total(qcTransportHopperSlots(idx(x+6,y-1,z)))===1&&cart.speed>0)released=true;
  }
  const accounted=total(cart.slots)+total(slots(x+1))+total(slots(x+3,z+1))+total(qcTransportHopperSlots(idx(x+6,y-1,z)));
  return {caught,exact,kept,released,accounted};
 }.toString()+')()');
 assert.deepEqual(onTheMove,{caught:true,exact:true,kept:true,released:true,accounted:3});
 console.log('PASS moving hopper cart catches falling items and unloads exact chest/hopper, keeps blocked inventory without duplicates');
 const railFeet=await run('('+function(){
  const x=62,y=40,z=65,rails=[QC_RAIL,QC_POWERED_RAIL,QC_DETECTOR_RAIL];
  for(let q=x-2;q<=x+8;q++){setBlock(q,y-1,z,3,true);for(let j=0;j<=2;j++)setBlock(q,y+j,z,0,true);}
  const hits=[];
  for(let i=0;i<rails.length;i++){
   const tx=x+i,id=rails[i];setBlock(tx,y,z,id,true);
   Object.assign(P,{x:tx+.5,y:y+1,z:z+.5,yaw:0,pitch:-Math.PI*.5});
   hits.push(ray()?.c.join(',')===[tx,y,z].join(',')&&!collides(tx+.5,y,z+.5)&&!qcSolid(id)&&
    boxes(tx,y,z,id).some(box=>box[4]===1&&box[1]===0));
  }
  const start=x-.45,end=x+3.25;
  Object.assign(P,{x:start,y,z:z+.5,yaw:0,pitch:0,fly:false,ground:true,vx:0,vy:0,vz:0});
  gameMode='survival';bodyHeight=STAND_HEIGHT;
  joy.x=1;let maxY=P.y;
  try{for(let i=0;i<80&&P.x<end;i++){physics(.025);maxY=Math.max(maxY,P.y);}}finally{joy.x=0;}
  const walking=P.x>=end&&maxY-y<.015&&Math.abs(P.y-y)<.015;
  const egg=EGG_ID.get('pig');spawnEggMob(egg,start,y,z+.5);const pig=mobs.at(-1);
  Object.assign(pig,{walk:true,yaw:Math.PI/2,timer:100,vx:0,vz:0,vy:0});
  let pigY=pig.y;for(let i=0;i<150&&pig.x<end;i++){updateMobs(.025);pigY=Math.max(pigY,pig.y);}
  const mobWalking=pig.kind==='pig'&&pig.x>=end&&Math.abs(pig.y-y)<.015&&pigY-y<.015;
  return {hits,walking,mobWalking};
 }.toString()+')()');
 assert.deepEqual(railFeet,{hits:[true,true,true],walking:true,mobWalking:true});
 console.log('PASS player and pig walk over ordinary, powered and detector rails without bouncing; all three remain targetable');
 const pickSetup=await run('('+function(){
  qcTransportClear();gameMode='creative';cfg.captureMouse=false;show(true);hasStarted=true;hotbar.fill(0);qcHotStackRefs.fill(null);
  const ids=[...QC_CART_TYPES,...[...QC_BOAT_TYPES.keys()].slice(0,2)],z=84,y=36;
  const fixtures=globalThis.qcTestVehiclePicks=new Map();
  for(let i=0;i<ids.length;i++){
   const id=ids[i],x=36+i*5;
   delete P.inv[id];qcStackList(id);
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=4;dz++){
    setBlock(x+dx,y-1,z+dz,3,true);for(let dy=0;dy<=3;dy++)setBlock(x+dx,y+dy,z+dz,0,true);
   }
   if(QC_CART_TYPES.has(id)){
    setBlock(x,y,z,QC_RAIL,true);const c=qcTransportNewCart(id,[x,y,z]);
    if(id===QC_CHEST_CART||id===QC_HOPPER_CART)c.slots[0]=[89,7];
    if(id===QC_SPAWNER_CART){c.spawnerEgg=EGG_ID.get('pig');c.spawnerLeft=1e6;}
    fixtures.set(id,c);
   }else{
    const boat=qcCreateBoat(x+.5,y,z+.5,0,id);spawnEggMob(EGG_ID.get('pig'),x+.5,y,z+.5);const passenger=mobs.at(-1);boat.testPassenger=passenger;
    qcBoatAttach(boat,passenger);fixtures.set(id,boat);
   }
  }
  globalThis.qcAimPickFixture=id=>{
   const v=fixtures.get(id),isCart=QC_CART_TYPES.has(id),[x,y,z]=isCart?v.pos:[v.x,v.y,v.z],fy=Math.floor(y);
   Object.assign(P,{x,y:fy,z:z+2.6,yaw:0,pitch:Math.atan2(y+(isCart?.28:.17)-fy-eyeOffset,2.6),fly:false,ground:true,vx:0,vy:0,vz:0});
   return (isCart?qcTransportAim():qcAimBoat())?.id===id;
  };
  globalThis.qcVehiclePickClicks=[];canvas.addEventListener('mousedown',event=>{if(event.button===1)qcVehiclePickClicks.push(event.isTrusted)});
  const r=canvas.getBoundingClientRect();return {ids,point:{x:r.left+r.width/2,y:r.top+r.height/2}};
 }.toString()+')()');
 async function midClick(){for(const [type,buttons] of [['mousePressed',4],['mouseReleased',0]])await cdp('Input.dispatchMouseEvent',{type,...pickSetup.point,button:'middle',buttons,clickCount:1},sessionId)}
 for(const id of pickSetup.ids){
  assert(await run('qcAimPickFixture('+id+')'));await midClick();
  assert(await run('hotbar[activeSlot]==='+id+' && P.inv['+id+']===1 && !qcInvWear['+id+']?.length'),id);
 }
 assert(await run('(()=>{const p=qcTestVehiclePicks;return p.get(QC_CHEST_CART).slots[0][1]===7&&p.get(QC_HOPPER_CART).slots[0][1]===7&&p.get(QC_SPAWNER_CART).spawnerEgg===EGG_ID.get("pig")&&[...p.values()].filter(x=>x.seats).every(x=>x.seats[0]===x.testPassenger)})()'));
 const noSurvival=pickSetup.ids[0];
 assert(await run('(()=>{const id='+noSurvival+';gameMode="survival";delete P.inv[id];qcStackList(id);return qcAimPickFixture(id)})()'));await midClick();
 assert(await run('!P.inv['+noSurvival+'] && qcVehiclePickClicks.length==='+(pickSetup.ids.length+1)+' && qcVehiclePickClicks.every(Boolean)'));
 console.log('PASS trusted Creative middle-click picks all carts and two boats without payload or passengers; Survival does not acquire');
 const cloudCoverage=await run('('+function(){
  const worldSize=N,priorCamera=camera.clone(),beforeDim=qcDimName,wet=wetView,thunder=thunderView,sand=sandView;
  const src=qcCloudField.parent,testScene=new THREE.Scene(),previous=renderer.getRenderTarget();
  const target=new THREE.WebGLRenderTarget(120,80),pixels=new Uint8Array(120*80*4);
  const points=[[N/2,N/2,0,-1],[.5,.5,-1,-1],[N-.5,.5,1,-1],[.5,N-.5,-1,1],[N-.5,N-.5,1,1]],counts=[];
  testScene.background=new THREE.Color(0);testScene.add(qcCloudField);camera.aspect=1.5;camera.updateProjectionMatrix();
  try{
   renderer.setRenderTarget(target);wetView=thunderView=sandView=0;
   for(const [x,z,dx,dz] of points){
    camera.position.set(x,H-16,z);camera.lookAt(x+dx*90,H+8,z+dz*90);camera.updateMatrixWorld();
    qcUpdateCloudField(0);renderer.render(testScene,camera);
    renderer.readRenderTargetPixels(target,0,0,120,80,pixels);let lit=0;
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]+pixels[i+1]+pixels[i+2]>15)lit++;
    counts.push([lit,renderer.info.render.calls]);
   }
   const cloudMatrix=new THREE.Matrix4(),forms=new Set();let footprint=0;
   for(let i=0;i<qcCloudField.count;i++){
    qcCloudField.getMatrixAt(i,cloudMatrix);
    const m=cloudMatrix.elements,width=m[0],height=m[5],depth=m[10],y=m[13];
    footprint+=width*depth;
    forms.add([height.toFixed(4),y.toFixed(4)].join(':'));
   }
   const density=forms.size/QC_CLOUD_SIDE**2,areaPerTile=footprint/QC_CLOUD_SIDE**2;
   const shapeVariety=new Set(QC_CLOUD_SHAPES.map(shape=>JSON.stringify(shape))).size;
   const version=qcCloudField.instanceMatrix.version,offset=qcCloudField.position.x,clear=qcCloudMat.opacity;
   qcUpdateCloudField(.05);const stable=qcCloudField.instanceMatrix.version===version&&qcCloudField.position.x>offset;
   wetView=thunderView=sandView=1;qcUpdateCloudField(0);const storm=qcCloudMat.opacity<clear*.2;
   qcDimName='nether';qcUpdateCloudField(0);const nether=!qcCloudField.visible;
   qcDimName='end';qcUpdateCloudField(0);const end=!qcCloudField.visible;
   qcDimName='sift';qcUpdateCloudField(0);const sift=!qcCloudField.visible;
   return {worldSize,counts,density,areaPerTile,shapeVariety,stable,storm,nether,end,sift,height:qcCloudField.position.y===H+6,panorama:src===scene&&src!==preview&&clouds!==previewClouds};
  }finally{
   renderer.setRenderTarget(previous);target.dispose();src.add(qcCloudField);camera.copy(priorCamera);
   qcDimName=beforeDim;wetView=wet;thunderView=thunder;sandView=sand;qcUpdateCloudField(0);
  }
 }.toString()+')()');
 assert(cloudCoverage.worldSize>=128 && cloudCoverage.counts.every(([lit,calls])=>lit>15&&calls===1),JSON.stringify(cloudCoverage));
 assert(cloudCoverage.density>.35 && cloudCoverage.density<.55 && cloudCoverage.areaPerTile<45 && cloudCoverage.shapeVariety>=6,JSON.stringify(cloudCoverage));
 for(const key of ['stable','storm','nether','end','sift','height','panorama'])assert(cloudCoverage[key],key);
 console.log('PASS sparse, varied cloud outlines with one draw at large-world center and all outward corners; stable buffers and weather/dimension visibility');
 console.log('PASS five cart inventory icons and held meshes, real right-click mount/dismount, seated pose and onward/brake controls');
 assert.deepEqual(log,[]);
 console.log('PASS hopper regular chest, not Ender Chest, hopper transfer, rail slopes, detector signal, minecart persistence and replication, protected blast blocks');
}finally{
 ws?.close();const exited=once(child,'exit').catch(()=>{});child.kill();await Promise.race([exited,pause(1500)]);await game.close();
 const target=await realpath(root),base=await realpath(tmpdir());
 if(dirname(target).toLowerCase()===base.toLowerCase()&&/qubecraft-transport-[a-z0-9]+$/i.test(target))await rm(target,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
