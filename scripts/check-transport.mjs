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
const log=[];let ws,closeBrowser;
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
 closeBrowser=()=>cdp('Browser.close');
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
 const tracks=await run('('+function(){
  playing=false;const x=50,y=31,z=50,turns=[],directions=[[0,-1],[0,1],[1,0],[-1,0]];
  const noOverlap=p=>p.every((a,i)=>p.slice(i+1).every(b=>a[1]!==b[1]||a[4]!==b[4]||Math.min(a[3],b[3])<=Math.max(a[0],b[0])||Math.min(a[5],b[5])<=Math.max(a[2],b[2])));
  const union=(parts,u,v)=>parts.some(b=>b[1]===0&&u>b[0]&&u<b[3]&&v>b[2]&&v<b[5]);
  for(const id of QC_RAIL_TYPES)for(let mask=1;mask<16;mask++){
   if(!(mask&3)||!(mask&12))continue;
   setBlock(x,y,z,id);
   for(const [i,[dx,dz]] of directions.entries())setBlock(x+dx,y,z+dz,mask&1<<i?id:0);
   const parts=qcTransportBoxes(x,y,z,id),old=qcRailFlatParts(mask,T[id][0],id-QC_RAIL+1500);
   let preserved=true;
   for(let i=.5;i<16;i++)for(let j=.5;j<16;j++)preserved&&=union(parts,i,j)===union(old,i,j);
   turns.push(noOverlap(parts)&&preserved&&parts.every(b=>b[6][0]===qcRailJunctionTiles.get(id*16+mask)));
  }
  setBlock(x,y,z,QC_RAIL);
  for(const [dx,dz] of directions){setBlock(x+dx,y,z+dz,0);setBlock(x+dx,y+1,z+dz,0)}
  setBlock(x,y+1,z,0);setBlock(x+1,y+1,z,QC_RAIL);setBlock(x,y+1,z-1,QC_RAIL);
  const steps=qcTransportBoxes(x,y,z,QC_RAIL);
  const slopes=steps.some(p=>p[1]===8)&&noOverlap(steps)&&qcRailLinks([x,y,z]).every(p=>p[1]===y+1);
  for(const [dx,dz] of directions)setBlock(x+dx,y+1,z+dz,0);
  setBlock(x,y,z-1,QC_RAIL);setBlock(x+1,y,z,QC_RAIL);
  const cxi=x/C|0,czi=z/C|0,mask=new Map([[(x-cxi*C)*C+z-czi*C,[y]]]);
  const iter=qcBuildMeshRows(cxi,czi,null,false,false,mask,false,true),geo=iter.next().value;
  const isolated=new THREE.Scene(),meshes=qcMakeChunkMeshes(cxi,czi,isolated,mats,geo);
  isolated.background=new THREE.Color(0);
  const cam=new THREE.OrthographicCamera(-.66,.66,.66,-.66,.01,24);
  const target=new THREE.WebGLRenderTarget(96,96),before=renderer.getRenderTarget();
  const a=new Uint8Array(96*96*4),b=new Uint8Array(a.length);
  function image(out){
   renderer.setRenderTarget(target);renderer.render(isolated,cam);
   renderer.readRenderTargetPixels(target,0,0,96,96,out);
  }
  function reverse(){
   for(const m of meshes){
    const a=m.geometry.index.array;
    for(let i=0,j=a.length-3;i<j;i+=3,j-=3)for(let n=0;n<3;n++){const v=a[i+n];a[i+n]=a[j+n];a[j+n]=v}
    m.geometry.index.needsUpdate=true;
   }
  }
  const angles=[];
  try{
   for(const [dx,dz] of [[0,.001],[1.7,1.16],[-1.75,.94]]){
    cam.position.set(x+.5+dx,y+3,z+.5+dz);cam.lookAt(x+.5,y+.06,z+.5);
    image(a);reverse();image(b);reverse();
    let pixels=0,diffs=0;
    for(let i=0;i<a.length;i+=4){if(a[i]+a[i+1]+a[i+2]>15)pixels++;if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])diffs++}
    angles.push([pixels,diffs]);
   }
  }finally{renderer.setRenderTarget(before);target.dispose();for(const m of meshes)m.geometry.dispose();}
  return {turns:turns.length===27&&turns.every(Boolean),slopes,atlas:qcRailJunctionTiles.size===27&&qcAtlasDiagnostics().collisions.length===0,angles};
 }.toString()+')()');
 assert(tracks.turns&&tracks.slopes&&tracks.atlas&&tracks.angles.every(([pixels,diffs])=>pixels>200&&diffs===0),JSON.stringify(tracks));
 console.log('PASS all turn/junction masks have non-overlapping rail faces; slope stays intact, actual WebGL pixels unchanged in three views when reversing triangle order');

 const bodyPush=await run('('+function(){
  qcTransportClear();
  const y=27,z=59,x=38,key=cfg.hotkeys.forward;
  for(let u=x-4;u<=x+4;u++){
   setBlock(u,y-1,z,3);setBlock(u,y,z,QC_RAIL);
  }
  const cases=[];
  gameMode='survival';hasStarted=true;show(true);
  for(const [i,id] of [...QC_CART_TYPES,QC_COMMAND_CART].entries()){
   const dir=i%2?-1:1,c=qcTransportNewCart(id,[x,y,z]);
   Object.assign(P,{x:x+.5-dir*1.10,y,z:z+.5,yaw:-dir*Math.PI/2,pitch:0,ground:true,fly:false,vx:0,vy:0,vz:0,hp:20});
   keys[key]=true;
   for(let frame=0;frame<7&&c.speed===0;frame++)physics(.04);
   keys[key]=false;
   for(let step=0;step<8;step++)qcTransportStep(.04);
   cases.push(c.speed>0&&(c.pos[0]-x-.5)*dir>.45);
   qcTransportDropCart(c,false);
  }
  const cart=qcTransportNewCart(QC_MINECART,[x,y,z]);
  qcTransportBodyPush(x-2,y,z+.5,x-1.8,y,z+.5);
  qcTransportBodyPush(x+.5,y+2,z-.9,x+.5,y+2,z+.2);
  qcTransportBodyPush(x-.2,y,z+.5,x-.2,y,z+.5);
  const idle=cart.speed===0;
  cart.rider='local';
  qcTransportBodyPush(x-1,y,z+.5,x,y,z+.5);
  const rider=cart.speed===0;
  cart.rider=null;
  const peer={netId:'fixture',hp:20,p:[x-.4,y,z+.5,0,0]};
  const pose=[x+.04,y,z+.5,0,0],room={id:'host',host:true,ready:true,dim:qcDimension(),lastData:data,accounts:new Map([[peer.netId,peer]])};
  qc15PoseRequest(room,peer.netId,pose);
  const guest=peer.p[0]===pose[0]&&cart.speed>0&&cart.to?.[0]===x+1;
  qcTransportDropCart(cart,false);
  const miningCases=[];
  for(const [i,rail] of [...QC_RAIL_TYPES].entries()){
   const target=[48+i*3,y,62];setBlock(target[0],y-1,target[2],3);setBlock(...target,rail);
   Object.assign(P,{x:target[0]+.5,y:y+1,z:target[2]+.5,yaw:0,pitch:-Math.PI/2,fly:false,ground:true,vx:0,vy:0,vz:0});
   eyeOffset=STAND_HEIGHT-.2;hotbar.fill(0);activeSlot=0;mineKey='';mineT=0;mining=true;
   const aimed=ray()?.c.join('/')===target.join('/');
   act(false);updateMining(.1);
   const survived=get(...target)===rail;
   updateMining(.8);mining=false;
   const bare=get(...target)===0&&drops.some(d=>d.id===rail),pick=QC_TOOL_IDS.pick[1];
   miningCases.push({rail,aimed,survived,bare,after:get(...target),h:ray()?.c,hand:digTime(rail,0),pick:digTime(rail,pick),harvest:qcCanHarvest(rail,0),drops:drops.map(d=>d.id)});
  }
  return {carts:cases.every(Boolean),idle,rider,guest,railMining:miningCases.every(t=>t.aimed&&t.survived&&t.bare&&t.hand===.85&&t.pick<t.hand&&t.harvest),miningCases};
 }.toString()+')()');
 for(const [key,value] of Object.entries(bodyPush).filter(([key])=>key!=='miningCases'))assert.equal(value,true,key+' '+JSON.stringify(bodyPush.miningCases));
 console.log('PASS walking pushes all cart variants along rails (including command minecart from both ends), accepted guest movement pushes on host, and each rail breaks slower by hand');
 const mobPush=await run('('+function(){
  qcTransportClear();
  const y=28,z=66,px=54.5,pz=z+.5,key=cfg.hotkeys.forward;
  for(let ix=50;ix<=61;ix++)for(let iz=z-2;iz<=z+2;iz++){
   setBlock(ix,y-1,iz,3);for(let j=y;j<=y+3;j++)setBlock(ix,j,iz,0);
  }
  const made=[];
  const cow=(x,z)=>{if(!spawnEggMob(EGG_ID.get('cow'),x,y,z,{qcBaby:0}))throw Error('Cow fixture');const m=mobs.at(-1);made.push(m);return m};
  const player=x=>Object.assign(P,{x,y,z:pz,yaw:-Math.PI/2,pitch:0,ground:true,fly:false,vx:0,vy:0,vz:0,hp:20});
  try{
   gameMode='survival';show(true);hasStarted=true;
   const m=cow(px,pz),hp=m.hp,startX=m.x;player(px-1);
   keys[key]=true;
   for(let frame=0;frame<6;frame++)physics(.04);
   keys[key]=false;
   const walks=m.x>startX+.14&&m.hp===hp&&!m.qcKnockX&&!m.qcKnockZ;
   const idleX=m.x;qcMobBodyPush(P.x,y,pz,P.x,y,pz,STAND_HEIGHT);
   const idle=m.x===idleX;
   const blocked=cow(57.48,pz);setBlock(58,y,z,3);setBlock(58,y+1,z,3);
   const blockedStart=blocked.x;qcMobBodyPush(56.85,y,pz,57.45,y,pz,STAND_HEIGHT);
   const wall=blocked.x===blockedStart;
   const ledge=cow(60.9,pz);setBlock(61,y-1,z,0);
   const ledgeStart=ledge.x;qcMobBodyPush(60.26,y,pz,60.91,y,pz,STAND_HEIGHT);
   const safeLedge=ledge.x===ledgeStart;
   const ridden=cow(px,pz-1.5),riddenStart=ridden.x;ridden.qcMountRider='fixture-rider';
   qcMobBodyPush(px-.66,y,ridden.z,px-.18,y,ridden.z,STAND_HEIGHT);
   const mounted=ridden.x===riddenStart;delete ridden.qcMountRider;
   const boss=qcAddMob('warden',[px,y,pz+1.5],{});if(!boss)throw Error('Warden fixture');made.push(boss);
   const bossX=boss.x;qcMobBodyPush(px-.84,y,boss.z,px-.19,y,boss.z,STAND_HEIGHT);
   const bosses=boss.x===bossX;
   const peer={netId:'body-fixture',hp:20,p:[m.x-.77,y,pz,0,0]};
   const pose=[m.x-.35,y,pz,0,0],room={id:'host',host:true,ready:true,dim:qcDimension(),lastData:data,accounts:new Map([[peer.netId,peer]])};
   qc15PoseRequest(room,peer.netId,pose);
   const guest=peer.p[0]===pose[0]&&m.x>idleX+.1&&m.hp===hp;
   return {walks,idle,wall,safeLedge,mounted,bosses,guest};
  }finally{
   keys[key]=false;
   for(const m of made){const i=mobs.indexOf(m);if(i>=0){disposeMesh(m.mesh);mobs.splice(i,1)}}
  }
 }.toString()+')()');
 for(const [key,value] of Object.entries(mobPush))assert.equal(value,true,'mob body push '+key);
 console.log('PASS walking gently pushes a mob without damage; wall, ledge, mount and boss restrictions; accepted guest movement');
 const ridingAndFlicker=await run('('+function(){
  qcTransportClear();playing=false;
  const y=27,z=73;
  for(let x=39;x<=49;x++){setBlock(x,y-1,z,3);setBlock(x,y,z,QC_RAIL);}
  const plain=qcTransportNewCart(QC_MINECART,[41,y,z]),hopper=qcTransportNewCart(QC_HOPPER_CART,[45,y,z]);
  const spawn=(kind,x)=>{if(!spawnEggMob(EGG_ID.get(kind),x,y,z+.5,{qcBaby:0}))throw Error(kind+' spawn');return mobs.at(-1);};
  const pig=spawn('pig',41.35),pass=spawn('cow',45.35);
  qcTransportStep(.025);
  const boarded=qcTransportMobSeat(pig)===plain&&plain.mob===pig&&qcTransportMobSeat(pass)===null;
  plain.speed=3;for(let i=0;i<8;i++)qcTransportStep(.05);
  const follows=pig.x===plain.pos[0]&&pig.y===plain.pos[1]+.23&&pig.x>41.85;
  qcTransportDropCart(plain,false);
  const exited=qcTransportMobSeat(pig)===null&&mobs.includes(pig)&&pig.hp>0&&pig.y<27.2;
  const tnt=qcTransportNewCart(QC_TNT_CART,[49,y,z]);
  setBlock(49,y,z-1,QC_REDSTONE_BLOCK);qcTransportStep(.025);
  const armed=tnt.fuse>0,payload=tnt.mesh.children.filter(o=>o.userData.qcTntPayload),frame=tnt.mesh.children.filter(o=>!o.userData.qcTntPayload);
  qcTransportCartFlashes(125);
  const base=payload.map(o=>o.material.color.getHex()),unchanged=frame.map(o=>o.material.color.getHex());
  qcTransportCartFlashes(250);
  const flash=payload.length===2&&payload.every(o=>o.material.color.getHex()===0xfff5ee)&&frame.every((o,i)=>o.material.color.getHex()===unchanged[i]);
  qcTransportCartFlashes(375);
  const reset=payload.every((o,i)=>o.material.color.getHex()===base[i]);
  const packet=qcTransportFrame(),replica=packet.find(row=>row[0]===tnt.key);
  qcTransportGuestFrame(packet);qcTransportCartFlashes(500);
  const guestFlash=replica?.[4]===true&&payload.every(o=>o.material.color.getHex()===0xfff5ee);
  for(const m of [pig,pass]){const i=mobs.indexOf(m);if(i>=0){disposeMesh(m.mesh);mobs.splice(i,1)}}
  qcTransportClear();
  return {boarded,follows,exited,armed,flash,reset,guestFlash};
 }.toString()+')()');
 for(const [key,value] of Object.entries(ridingAndFlicker))assert.equal(value,true,'cart rider or flash '+key);
 console.log('PASS mobs ride only ordinary carts and are released on removal; armed TNT flashes its cargo locally and on guest-replica frames');
 const commandCart=await run('('+function(){
  qcTransportClear();playing=false;gameMode='creative';worldConfig.allowCheats=true;
  const x=54,y=27,z=72,p=[x,y,z],marker=[x,y+1,z];
  setBlock(x,y-1,z,3);setBlock(...p,QC_POWERED_RAIL);setBlock(...marker,0);setBlock(x,y,z-1,0);
  const c=qcTransportNewCart(QC_COMMAND_CART,p);
  Object.assign(P,{x:x+.5,y:y+1,z:z+1.7,hp:20});
  gameMode='survival';qcCommandCartEdit(c);const creativeOnly=!document.getElementById('qc-cb-dialog');
  gameMode='creative';qcCommandCartEdit(c);const dialog=document.getElementById('qc-cb-dialog');
  if(!dialog)throw Error('Command minecart editor missing');
  const input=dialog.querySelector('textarea'),form=dialog.querySelector('form');
  const plainEditor=!form.querySelector('input[type=checkbox]');
  input.value='/op self';form.requestSubmit();const rejected=dialog.isConnected&&!c.command;
  input.value='setblock ~ ~1 ~ stone';form.requestSubmit();
  const configured=c.command==='setblock ~ ~1 ~ stone'&&!dialog.isConnected;
  qcTransportStep(.025);const startsQuiet=get(...marker)===0;
  setBlock(x,y,z-1,QC_REDSTONE_BLOCK);qcTransportStep(.025);
  const ran=get(...marker)===3&&c.cbSuccess;
  setBlock(...marker,0);qcTransportStep(.025);const noRepeat=get(...marker)===0;
  setBlock(x,y,z-1,0);qcTransportStep(.025);setBlock(x,y,z-1,QC_REDSTONE_BLOCK);qcTransportStep(.025);
  const reactivated=get(...marker)===3;
  const stash=worldPayload(),row=qcTransportFrame().find(item=>item[0]===c.key);
  qcTransportRestore(stash);const persisted=qcTransportCarts.get(c.key)?.command===c.command&&row.length===5;
  const icon=qcMakeItemIcon(QC_COMMAND_CART).toDataURL()!==qcMakeItemIcon(QC_TNT_CART).toDataURL();
  const craftless=!qcTransportCrafts().some(r=>r.out===QC_COMMAND_CART);
  qcTransportClear();
  return {creativeOnly,plainEditor,rejected,configured,startsQuiet,ran,noRepeat,reactivated,persisted,icon,craftless};
 }.toString()+')()');
 for(const [key,value] of Object.entries(commandCart))assert.equal(value,true,'command minecart '+key);
 console.log('PASS command minecart editor permissions, safe command allowlist, relative rail execution, save and distinct icon');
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
 const breakables=await run('('+function(){
  playing=false;
  const boatId=[...QC_BOAT_TYPES.keys()][0],sword=[...QC_TOOL_BY_ID.keys()].find(id=>qcToolType(id,'sword')&&qcMeleeDamage(id)>=7);
  const count=id=>drops.filter(d=>d.id===id).reduce((n,d)=>n+d.count,0);
  const cases=[];
  for(const [i,type,mode,weapon] of [[0,'boat','survival',0],[1,'cart','survival',0],[2,'boat','survival',sword],[3,'cart','survival',sword],[4,'boat','creative',0],[5,'cart','creative',0]]){
   gameMode=mode;
   const x=9+i*7,y=42,z=14;
   for(let h=y;h<=y+3;h++)for(let dz=0;dz<=4;dz++)setBlock(x,h,z+dz,0,true);
   if(type==='cart'){setBlock(x,y-1,z,3,true);setBlock(x,y,z,QC_RAIL,true);}
   const item=type==='boat'?boatId:QC_MINECART;
   const target=type==='boat'?qcCreateBoat(x+.5,y,z+.5,0,item):qcTransportNewCart(item,[x,y,z]);
   const present=()=>type==='boat'?qcBoats.includes(target):qcTransportCarts.has(target.key);
   const [a,b,c]=type==='boat'?[target.x,target.y+.17,target.z]:[target.pos[0],target.pos[1]+.28,target.pos[2]];
   const actor={x:a,y,z:c+2.6,yaw:0,pitch:Math.atan2(b-y-eyeOffset,2.6),fly:false,ground:true,hp:20,vx:0,vy:0,vz:0};
   Object.assign(P,actor);
   if(weapon){P.inv[weapon]=(P.inv[weapon]||0)+1;qcSetHotStack(activeSlot,weapon,0);}
   else{hotbar[activeSlot]=0;qcSyncHotStacks();}
   const aim=()=>type==='boat'?qcAimBoat():qcTransportAim();
   if(aim()!==target)throw Error('fixture missed '+type+': '+[a,b,c]);
   const before=count(item);
   if(mode==='survival'){act(false,true);if(!present()||target.breakDamage)throw Error('held mining damage '+type);}
   let hits=0;
   for(;hits<5&&present();hits++){Object.assign(P,actor);act(false,false);}
   cases.push([type,mode,weapon?1:0,hits,count(item)-before]);
  }
  return cases;
 }.toString()+')()');
 assert.deepEqual(breakables,[['boat','survival',0,3,1],['cart','survival',0,3,1],['boat','survival',1,1,1],['cart','survival',1,1,1],['boat','creative',0,1,0],['cart','creative',0,1,0]]);
 console.log('PASS boats and minecarts survive multiple bare-handed strikes, strong swords break them in one hit, and Creative keeps instant removal without drops');
 assert.deepEqual(log,[]);
 console.log('PASS hopper regular chest, not Ender Chest, hopper transfer, rail slopes, detector signal, minecart persistence and replication, protected blast blocks');
}finally{
 const exited=child.exitCode!==null||child.signalCode!==null?Promise.resolve():once(child,'exit').catch(()=>{});
 if(closeBrowser)await Promise.race([closeBrowser().catch(()=>{}),pause(500)]);
 await Promise.race([exited,pause(2500)]);
 if(child.exitCode===null&&child.signalCode===null){child.kill();await Promise.race([exited,pause(1500)]);}
 ws?.close();await game.close();
 const target=await realpath(root),base=await realpath(tmpdir());
 if(dirname(target).toLowerCase()===base.toLowerCase()&&/qubecraft-transport-[a-z0-9]+$/i.test(target))await rm(target,{recursive:true,force:true,maxRetries:12,retryDelay:250});
}
