import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_BOAT_NET_MODE||'lan';
const relay=process.env.QC_BOAT_NET_RELAY||'';
const three=process.env.QC_BOAT_NET_THREE_FILE?await readFile(process.env.QC_BOAT_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-boat-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_BOAT_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=55000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-boat-lan-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,
 '--disable-background-timer-throttling','--disable-renderer-backgrounding','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--no-first-run','--no-default-browser-check','--disable-dev-shm-usage','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
let ws;
try {
 const [port,path]=(await poll(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);
 await once(ws,'open');
 let seq=0;const pending=new Map();
 const cdp=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));
 });
 ws.on('message',buf=>{
  const m=JSON.parse(buf);
  if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result)}}
  else if(m.method==='Fetch.requestPaused')void cdp('Fetch.fulfillRequest',{requestId:m.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/javascript'}],body:three.toString('base64')},m.sessionId);
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 });
 async function page(){
  const {browserContextId}=await cdp('Target.createBrowserContext');
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);
  if(three)await cdp('Fetch.enable',{patterns:[{urlPattern:'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'}]},sessionId);
  const run=async expression=>{
   if(typeof expression==='function')expression='('+expression.toString()+')()';
   const m=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
   if(m.exceptionDetails)throw Error([m.exceptionDetails.exception?.description||m.exceptionDetails.text,...log].join("\n"));
   return m.result.value;
  };
  await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof THREE==="object" && typeof P!=="undefined" && !!P && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  return run;
 }

 const geometryFixture=()=>{
  for(let x=50;x<62;x++)for(let z=61;z<72;z++){
   setBlock(x,30,z,3,true);for(let y=31;y<35;y++)setBlock(x,y,z,0,true);
  }
  const egg=EGG_ID.get('cow');
  const fit=qcCreateBoat(58.5,31.026,66.5,0,QC_BOAT);
  const made=[];
  for(let i=0;i<3;i++){
   if(!spawnEggMob(egg,fit.x+(i===2?.1:0),fit.y,fit.z+(i===2?.08:0)))throw Error('cannot spawn dual-cow fixture');
   made.push(mobs.at(-1));
  }
  const m1=qcBoatStepMob(made[0]),m2=qcBoatStepMob(made[1]),m3=qcBoatStepMob(made[2]);
  const gap=Math.hypot(...qcBoatSeatPoint(fit,0).map((value,i)=>value-qcBoatSeatPoint(fit,1)[i]));
  const box1=new THREE.Box3().setFromObject(made[0].mesh),box2=new THREE.Box3().setFromObject(made[1].mesh);
  const twoMobs=m1&&m2&&!m3&&fit.seats[1]===made[0]&&fit.seats[0]===made[1]&&gap>=1.32&&!box1.intersectsBox(box2)&&[box1,box2].every(box=>box.min.z>=fit.z-QC_BOAT_HALF_L&&box.max.z<=fit.z+QC_BOAT_HALF_L);
  // Compare solid hull dimensions, not the paddles; old inventory/hand model must stay compact.
  const [wo,,lo]=Object.values(qcBoatModel(QC_BOAT).mesh.children[0].geometry.parameters),[wn,,ln]=Object.values(fit.mesh.children[0].geometry.parameters);
  const enlarged=wn>wo*1.30&&ln>lo*1.60&&gap>=1.10;
  const wall=[58,31,65];setBlock(...wall,3);
  const frontBlocked=!qcBoatClear(fit.x,fit.y,fit.z,fit.yaw);
  setBlock(...wall,0);
  const overlap=qcBoatOverlap(fit.x,fit.y,fit.z+QC_BOAT_HALF_L*2-.2,0)&&!qcBoatOverlap(fit.x,fit.y,fit.z+QC_BOAT_HALF_L*2+.2,0);
  // Aim at the bow farther from the center than the old hit sphere.
  Object.assign(P,{x:fit.x-2,y:fit.y,z:fit.z-.94,yaw:-Math.PI/2,pitch:Math.atan2(.20-eyeOffset,2)});
  const bowAim=qcAimBoat()===fit;
  for(const m of made){m.x=48;m.mesh.position.x=48}
  qcRemoveBoat(fit);
  const dck=qcCreateBoat(55.52,31.026,66.5,0,QC_BOAT);
  for(let z=64;z<=68;z++)setBlock(54,31,z,3,true);
  const oldDockStranded=!qcBoatClear(dck.x,dck.y,dck.z,dck.yaw);
  const repress=!qcBoatClear(dck.x-.06,dck.y,dck.z,dck.yaw,false,dck.seats,dck);
  const moved=qcBoatRecoverDock(dck,.025)&&dck.x>55.52;
  for(let i=0;i<8&&!qcBoatClear(dck.x,dck.y,dck.z,dck.yaw);i++)qcBoatRecoverDock(dck,.025);
  const escapedDock=oldDockStranded&&repress&&moved&&qcBoatClear(dck.x,dck.y,dck.z,dck.yaw);
  qcRemoveBoat(dck);
  const horseBoat=qcCreateBoat(58.5,31.026,66.5,0,QC_BOAT);
  const horse=qcAddMob('horse',[horseBoat.x-1.02,31,horseBoat.z+.405],{hp:23,coat:2,egg:QC_HORSE_EGG,tame:true,qcSaddle:true});
  if(!horse)throw Error('horse fixture did not spawn');
  const offBoat=!qcBoatStepMob(horse);
  qcMobBodyPush(horse.x-.75,31,horse.z,horse.x-.57,31,horse.z,STAND_HEIGHT);
  // Run normal mob updates, where mounted-species AI previously took precedence over boat boarding.
  updateMobs(.018);
  const horseBoarded=offBoat&&horseBoat.seats[1]===horse&&qcBoatForRider(horse)===horseBoat&&horse.qcSaddle&&horse.hp===23;
  const roomForPlayer=qcBoatAttach(horseBoat,'local')&&horseBoat.seats[0]==='local';
  const beforeHorse=horse.z;
  horseBoat.z+=.25;updateMobs(.018);
  const horseCarried=horseBoarded&&Math.abs(horse.z-beforeHorse-.25)<.04;
  qcBoatDetach(horseBoat,'local');qcRemoveBoat(horseBoat);
  const horseReleased=!qcBoatForRider(horse);
  const ix=mobs.indexOf(horse);if(ix>=0){mobs.splice(ix,1);disposeMesh(horse.mesh)}
  for(let h=31;h<=34;h++)for(let z=67;z<=69;z++)setBlock(53,h,z,3,true);
  const roaming=qcAddMob('horse',[52.52,31,68.5],{hp:24,coat:1,egg:QC_HORSE_EGG});
  if(!roaming)throw Error('wandering horse fixture did not spawn');
  const restoreRandom=Math.random;
  try{
   // This old eastward goal cannot be reached through a wall. Select a westward detour next.
   Math.random=()=>.75;roaming.target=[57,68.5];roaming.wander=7;
   for(let i=0;i<56;i++)qcMountStepMob(roaming,.035);
  }finally{Math.random=restoreRandom}
  const horseReplans=roaming.x<52.25&&roaming.hp===24&&roaming.y>=30.98;
  const j=mobs.indexOf(roaming);if(j>=0){mobs.splice(j,1);disposeMesh(roaming.mesh)}
  return {horseReplans,horseBoarded,roomForPlayer,horseCarried,horseReleased,twoMobs,enlarged,frontBlocked,overlap,bowAim,escapedDock,boxes:twoMobs?null:[box1.min.toArray(),box1.max.toArray(),box2.min.toArray(),box2.max.toArray()]};
 };
 const deckFixture=()=>{
  const x=78.5,z=69.5;
  for(let xx=74;xx<84;xx++)for(let zz=65;zz<75;zz++){
   setBlock(xx,30,zz,3,true);setBlock(xx,31,zz,9,true);
   for(let y=32;y<37;y++)setBlock(xx,y,zz,0,true);
  }
  const surface=qcBoatSurface(x,z,32,.08,1.2);
  if(!surface?.wet)throw Error('Expected a wet boat surface');
  const boat=qcCreateBoat(x,surface.y,z,.57,QC_BOAT),top=boat.y+QC_BOAT_H+.0005;
  Object.assign(P,{x,y:top+1.28,z,yaw:0,pitch:0,vx:0,vy:-12,vz:0,fly:false,ground:false,fallPeak:null});
  bodyHeight=STAND_HEIGHT;qcSwimming=qcResumeSwim=false;
  physics(.14);
  const landed=qcStandingBoat?.boat===boat&&P.ground&&P.vy===0&&Math.abs(P.y-top)<.018&&!qcSwimming;
  physics(.024);
  const held=qcStandingBoat?.boat===boat&&P.ground&&!qcRidingBoat;
  const before=P.x;boat.x+=.22;boat.mesh.position.x=boat.x;
  physics(.025);
  const carried=qcStandingBoat?.boat===boat&&Math.abs(P.x-before-.22)<.02;
  const walk=cfg.hotkeys.forward;P.yaw=Math.PI/2;
  try{keys[walk]=true;for(let i=0;i<26;i++)physics(.025)}finally{delete keys[walk]}
  const steppedOff=!qcStandingBoat&&P.y<top-.055;
  Object.assign(P,{x:boat.x,y:top-.68,z:boat.z,vx:0,vy:9,vz:0,fly:false,ground:false});
  move('y',1.05);
  const belowPass=P.y>top+.22&&!qcStandingBoat;
  Object.assign(P,{x:boat.x-1.19,y:top-.16,z:boat.z,vx:0,vy:0,vz:0,fly:false,ground:false});
  const sideBefore=P.x;move('x',.90);
  const sidePass=P.x>sideBefore+.85&&Math.abs(P.y-(top-.16))<.008;
  Object.assign(P,{x:boat.x,y:top+.36,z:boat.z,vx:0,vy:-3,vz:0,fly:false,ground:false,yaw:0,pitch:-1.55});
  move('y',-.55);
  const boarded=qcStandingBoat?.boat===boat&&qcUseBoat(true,0)&&qcRidingBoat===boat&&boat.seats[0]==='local';
  const dismounted=qcLeaveBoat()&&!qcRidingBoat;
  qcRemoveBoat(boat);
  return {landed,held,carried,steppedOff,belowPass,sidePass,boarded,dismounted};
 };
 const checkDeck=async client=>assert.deepEqual(await client(deckFixture),{
  landed:true,held:true,carried:true,steppedOff:true,belowPass:true,sidePass:true,boarded:true,dismounted:true
 });
 const checkHull=async client=>assert.deepEqual(await client(geometryFixture),{horseReplans:true,horseBoarded:true,roomForPlayer:true,horseCarried:true,horseReleased:true,twoMobs:true,enlarged:true,frontBlocked:true,overlap:true,bowAim:true,escapedDock:true,boxes:null});
 if(process.env.QC_BOAT_SOLO==='1'){
  const local=await page();
  assert(await local(async()=>qcEnterWorld([true,null,47402,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',structures:false}],'overworld')));
  await checkHull(local);
  await checkDeck(local);
  console.log('PASS swept landing on rotating hull, deck carry, walk off, one-way below/side and real boarding');
  assert.deepEqual(log,[]);
  console.log('PASS larger hull, full side and bow collision, two cow meshes fit, adult pushed horse boards rear and travels, idle horse reroutes around wall, small item model retained');
 }else{
 const host=await page(),guest=await page();
 const open=(handle,nick,hosting,code='')=>handle("qc15ShowNet();qc15SetMode("+JSON.stringify(mode)+");qc15Nick.value="+JSON.stringify(nick)+";qc15Code.value="+JSON.stringify(code)+";qc15Direct.value=location.host;qc15PrivateUrl.value=location.origin.replace('http','ws');qc15RelayUrl.value="+JSON.stringify(relay)+"||location.origin.replace('http','ws');void qc15ConnectUI("+hosting+")");
 await host(async()=>await start(true,null,47402,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',structures:false}));
 await open(host,'Boat host',true);
 await poll(()=>host('worldLoaded && qc15Room?.ready'));
 await open(guest,'Boat guest',false,await host('qc15Room.code'));
 await poll(()=>guest('worldLoaded && qc15Room?.ready'));
 await poll(()=>host("qc15Room.accounts.size===1"));
 const fixture=await host(()=>{
  const x=60,y=31,z=66;
  for(let dx=-5;dx<=5;dx++)for(let dz=-10;dz<=8;dz++){
   setBlock(x+dx,y-1,z+dz,3);
   for(let dy=0;dy<4;dy++)setBlock(x+dx,y+dy,z+dz,0);
  }
  const boat=qcCreateBoat(x+.5,y+.026,z+.5,0,QC_BOAT);
  const account=[...qc15Room.accounts.values()][0];
  account.p=[x+.5,y,z+2.9,0,-Math.atan2(1.62-.18,2.4)];
  qc15Send({type:'move',to:account.netId,data:account.p});
  Object.assign(P,{x:x-1.7,y,z:z+.5,yaw:-Math.PI/2,pitch:-Math.atan2(eyeOffset-.18,2.2)});
  if(!qcUseBoat(true,0)||boat.seats[0]!=='local')throw Error('local player did not board seat 0');
  return [x,y,z,boat.key];
 });
 const [x,y,z,key]=fixture;
 await poll(()=>guest('qcBoats.some(b=>b.key==='+key+')&&Math.abs(P.x-'+(x+.5)+')<.2&&qcAimBoat()?.key==='+key));
 await guest('qc15GuardUse("boat-fixture")');
 await poll(()=>host('qcBoats.find(b=>b.key==='+key+').seats[1]?.netId'));
 await poll(()=>guest('qcRidingBoat?.seats[1]==="local"'));
 assert(await host(()=>{
  const a=qcRidingBoat.seats[1],avatar=qc15Avatars.get(a.netId);
  if(!avatar)return false;
  qc15DrawAvatars(.1);
  return avatar.root.position.distanceTo(new THREE.Vector3(...qcBoatSeatPoint(qcRidingBoat,1)))<.001&&avatar.pose.position.y<-.55;
 }));
 assert(await host('qcRidingBoat.seats[0]==="local"&&qcRidingBoat.seats[1]?.hp>0'));
 await guest("qc15Action('use',{boatInput:[1,1]})");
 await pause(230);
 assert(await host('!qcRidingBoat.netControl'),'rear seat could steer');
 const progress=await host(()=>{
  const b=qcRidingBoat,before=[b.x,b.y,b.z];const account=b.seats[1];
  const egg=[...EGGS].find(([,a])=>a[0]==='cow')?.[0];
  if(!egg||!spawnEggMob(egg,b.x,b.y,b.z))throw Error('cannot spawn test cow');
  const cow=mobs.at(-1);
  const rejected=!qcBoatStepMob(cow);
  for(let i=0;i<18;i++)qcStepBoatMotion(.025,1,0);
  const path=Math.hypot(b.x-before[0],b.z-before[2])>.2;
  const carried=Math.abs(account.p[2]-qcBoatSeatPoint(b,1)[2])<.01;
  const dismounted=qcLeaveBoat();
  Object.assign(cow,{x:b.x,y:b.y,z:b.z});
  const picked=qcBoatStepMob(cow)&&b.seats[0]===cow&&b.seats[1]===account;
  const snow=[];
  for(const [i,depth] of [1,5].entries()){
   const p=[b.x+3.4+i*2,b.y+1,b.z+4];
   const xx=Math.floor(p[0]),zz=Math.floor(p[2]);setBlock(xx,31,zz,SNOW_LAYERS[depth-1]);
   Object.assign(P,{x:xx+.5,y:33,z:zz+.5,yaw:0,pitch:-1.55});
   const amount=qcBoats.length;
   const placed=qcUseBoat(true,QC_BOAT),newBoat=qcBoats.at(-1);
   snow.push(placed===true&&qcBoats.length===amount+1&&get(xx,31,zz)===SNOW_LAYERS[depth-1]&&Math.abs(newBoat.y-(31+depth/8+.026))<.01);
  }
  return {rejected,path,carried,dismounted,picked,snow};
 });
 assert.deepEqual(progress,{rejected:true,path:true,carried:true,dismounted:true,picked:true,snow:[true,true]});
 await poll(()=>guest('qcRidingBoat?.seats[1]==="local"'));
 await guest('qc15GuardUse("boat-fixture")');
 await poll(()=>host('!qcBoats.find(b=>b.key==='+key+').seats[1]'));
 await poll(()=>guest('!qcRidingBoat'));
 // Separate verified guest-driver test: still needs to board via the real use action.
 await host('('+((key)=>{
  const b=qcBoats.find(b=>b.key===key),cow=b.seats[0],a=[...qc15Room.accounts.values()][0];
  if(cow){qcBoatDetach(b,cow);cow.x=b.x-4;cow.mesh.position.x=cow.x;}
  a.p=[b.x,b.y,b.z+2.3,0,-Math.atan2(1.62-.18,2.3)];
  qc15Send({type:'move',to:a.netId,data:a.p});
 }).toString()+')('+key+')');
 await poll(()=>guest('!!qcAimBoat()'));
 await guest('qc15GuardUse("boat-fixture")');
 await poll(()=>guest('qcRidingBoat?.seats[0]==="local"'));
 const before=await host('qcBoats.find(b=>b.key==='+key+').z');
 await guest('keys[cfg.hotkeys.forward]=true');
 try{await poll(()=>host('qcBoats.find(b=>b.key==='+key+').z<'+(before-.22)),8000);}
 finally{await guest('delete keys[cfg.hotkeys.forward]');}
 assert.deepEqual(log,[]);
 await checkHull(host);
 await checkDeck(host);
 const guestDeck=await host(()=>{
  const account=[...qc15Room.accounts.values()][0],ride=qcBoatForRider(account);
  if(ride)qcBoatDetach(ride,account);
  const x=78.5,z=69.5,surface=qcBoatSurface(x,z,32,.08,1.2),boat=qcCreateBoat(x,surface.y,z,.37,QC_BOAT);
  return [boat.key,x,boat.y+QC_BOAT_H+.0005,z];
 });
 await poll(()=>guest('!qcRidingBoat&&qcBoats.some(b=>b.key==='+guestDeck[0]+')'));
 await host('('+(([,x,deck,z])=>{
  const a=[...qc15Room.accounts.values()][0];
  a.p=[x,deck+1.25,z,0,0];a.fallTop=a.p[1];qc15Send({type:'move',to:a.netId,data:a.p});
 }).toString()+')('+JSON.stringify(guestDeck)+')');
 await poll(()=>guest('qcStandingBoat?.boat.key==='+guestDeck[0]+'&&P.ground&&!qcSwimming&&!qcRidingBoat'));
 await poll(()=>host('Math.abs(Array.from(qc15Room.accounts.values())[0].fallTop-'+guestDeck[2]+')<.06'));
 console.log('PASS LAN guest stands on the replicated hull; host clears fall tracking on the deck');
 console.log('PASS two LAN players, front-only steering from both host and guest, larger hull swept clearance, bow targeting, two separate mob seats, safe dismount and unchanged snow layers');
 }
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
