import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_BED_NET_MODE||'lan';
const relay=process.env.QC_BED_NET_RELAY||'';
const three=process.env.QC_BED_NET_THREE_FILE?await readFile(process.env.QC_BED_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-bed-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_BED_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-bed-chrome-'));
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
  await poll(()=>run('typeof THREE==="object" && !!P && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  run.dispose=()=>cdp('Target.disposeBrowserContext',{browserContextId});
  return run;
 }





 const host=await page();
 const evalWith=(handle,fn,...args)=>handle('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
 await host(async()=>await start(true,null,59104,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}));
 await host("cfg.captureMouse=false;show(true);$('worlds').classList.add('hide');$('world-create').classList.add('hide');$('qc-profile-screen').classList.add('hide');$('qc-language-screen').classList.add('hide');");
 await host(()=>{
  const bed=QC_BEDS.get(QC_MAGENTA_BED),group=qcCreativeInventoryGroups().find(g=>g[0]==='Beds');
  if(!validItem(QC_MAGENTA_BED)||!group?.[3].includes(QC_MAGENTA_BED)||group[3].length!==16||
     !['en','ru','uk','es'].every(l=>I18N[l].items[QC_MAGENTA_BED]&&!I18N[l].items[QC_MAGENTA_BED].includes('undefined'))||
     !RECIPES.some(r=>r.out===QC_MAGENTA_BED&&r.req.some(([i,n])=>i===QC_MAGENTA_WOOL&&n===3))||
     !qcBedVisualParts(QC_MAGENTA_BED,false).some(p=>p[6][0]===bed.tile)||
     !qcBedVisualParts(QC_MAGENTA_BED,true).some(p=>p[6][0]===bed.headTile))throw Error('Missing magenta bed catalogue, recipe or model');
  for(const i of [bed.tile,bed.headTile]){
   const [r,g,b,a]=cx.getImageData(qcAtlasTileX(i)+4,qcAtlasPixelY(i)+6,1,1).data;
   if(!(a===255&&r>g+30&&b>g+30))throw Error('Bed artwork is not magenta');
  }
 });
 console.log('PASS Magenta Bed appears with all 16 beds and has a recipe, names and textured model');
 const [bed,other]=await host(()=>{
  const x=Math.floor(P.x),y=Math.floor(P.y),z=Math.floor(P.z);
  const put=(dx,dz,dir)=>{
   const foot=[x+dx,y,z+dz],d=QC15_BED_DIRS[dir],head=[foot[0]+d[0],y,foot[2]+d[1]];
   setBlock(...foot,48);setBlock(...head,116);
   qc15BedDirs.set(idx(...foot),dir);qc15BedDirs.set(idx(...head),dir);
   return {foot,head,spawn:[foot[0]+.5,y+1,foot[2]+.5]};
  };
  return [put(2,1,1),put(-2,1,3)];
 });
 await evalWith(host,({foot,head,spawn})=>{
  qcCustomWorldSpawn=findDrySpawn();qcCommandPlayerSpawn=qcCustomWorldSpawn.slice();
  isNight=false;qc15UseBed(head,116);
  if(JSON.stringify(P.spawn)!==JSON.stringify(spawn)||qcCommandPlayerSpawn||qc15Sleeping)throw Error('daytime head click failed');
  const saveState=worldPayload();P.spawn=null;
  if(JSON.stringify(saveState.sp)!==JSON.stringify(spawn))throw Error('save omitted bed spawn');
  P.spawn=saveState.sp;P.hp=0;
  if(!qcResetRespawnPosition()||JSON.stringify([P.x,P.y,P.z])!==JSON.stringify(spawn))throw Error('respawn did not prioritize bed');
  setBlock(...head,0);if(qcResolveBedSpawn(spawn))throw Error('broken pair remained a respawn candidate');
  setBlock(...head,116);qc15BedDirs.set(idx(...head),1);
 },bed);
 console.log('PASS daytime head click, respawn precedence, save data, and removed-bed fallback');
 await evalWith(host,({foot})=>{
  worldTime=15000*QC_DAY_TIME/QC_DAY_TICKS;isNight=true;qc15UseBed(foot,48);
  if(!qc15Sleeping||!isNight)throw Error('no sleep animation or instant dawn');
 },bed);
 await poll(()=>host('qc15Sleeping?.elapsed>.25&&Number(qcSleepVeil.style.opacity)>0'));
 await host("jumping=true;physics(.02);jumping=false;if(qc15Sleeping||!isNight)throw Error('jump did not cancel sleep')");
 await evalWith(host,({foot})=>{qc15UseBed(foot,48)},bed);
 await pause(1100);assert(await host('isNight&&qc15Sleeping&&!qc15Sleeping.waking'));
 await poll(()=>host('!isNight'),90000);await poll(()=>host('!qc15Sleeping'));
 console.log('PASS visible sleep progression, cancellation, and delayed solo sunrise');
 const enter=(h,dim)=>evalWith(h,async dim=>{if(!await qcTravel(dim))throw Error('Could not enter '+dim)},dim);
 const putBed=h=>h(()=>{
  const x=Math.max(8,Math.min(N-9,Math.floor(P.x))),y=Math.max(MIN_Y+4,Math.min(H-4,Math.floor(P.y))),z=Math.max(8,Math.min(N-9,Math.floor(P.z)));
  const foot=[x,y,z],head=[x+1,y,z],spawn=[x+.5,y+1,z+.5];
  for(let dx=-5;dx<=6;dx++)for(let dz=-5;dz<=5;dz++){
   setBlock(x+dx,y-3,z+dz,3);setBlock(x+dx,y-2,z+dz,3);setBlock(x+dx,y-1,z+dz,3);
   for(let dy=0;dy<=2;dy++)setBlock(x+dx,y+dy,z+dz,0);
  }
  [P.x,P.y,P.z]=[x+.5,y,z-1.1];P.yaw=-Math.PI/2;
  giveToHotbar(QC_MAGENTA_BED,1);
  if(!qcPlaceBlock(QC_MAGENTA_BED,{c:[x,y-1,z],prev:foot,dy:-1,hitY:y},3)||!qc15BedComplete(foot)||
   ![foot,head].every(p=>qcBedColors.get(idx(...p))===QC_MAGENTA_BED))throw Error('Could not place the magenta bed');
  return {foot,head,spawn};
 });
 if(process.env.QC_BED_NET_ONLY!=='1'){
 const solo=await page();
 await solo(async()=>await start(true,null,59104,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}));
 await solo("cfg.captureMouse=false;show(true);$('worlds').classList.add('hide');$('world-create').classList.add('hide');$('qc-profile-screen').classList.add('hide');$('qc-language-screen').classList.add('hide');");
 await enter(solo,'sift');
 const siftBed=await putBed(solo);
 await evalWith(solo,({head,spawn})=>{
  worldTime=27;isNight=false;qc15UseBed(head,116);
  if(!qc15Sleeping||JSON.stringify(P.qcSiftSpawn)!==JSON.stringify(spawn))throw Error('Sift sleep or spawn missing');
  qc15FinishSleep();if(worldTime!==27)throw Error('Sift sleep changed its fixed clock');
  qc15CancelSleep();
 },siftBed);
 await enter(solo,'overworld');
 await evalWith(solo,async ({spawn})=>{
  const snapshot=validateWorld(worldPayload());
  if(JSON.stringify(snapshot.qcSiftSpawn)!==JSON.stringify(spawn))throw Error('Sift spawn lost during travel/export');
  await start(false,snapshot);
  if(JSON.stringify(P.qcSiftSpawn)!==JSON.stringify(spawn))throw Error('Sift spawn lost on reload');
 },siftBed);
 await enter(solo,'nether');
 const blastIn=async (room,dim,siftSpawn)=>{
  const safe=await putBed(room);
  await evalWith(room,({foot,head},dim)=>{
   const [x,y,z]=foot;setBlock(x,y,z-1,3);
   const sample=()=>{const arr=[];for(let a=x-5;a<=x+6;a++)for(let b=y-3;b<=y+2;b++)for(let c=z-5;c<=z+5;c++)
    if(!(b===y&&c===z&&(a===x||a===x+1)))arr.push(get(a,b,c));return arr.join(',');};
   const blocks=sample();
   gamerules.tntGriefing=false;
   [P.x,P.y,P.z]=[x+.5,y,z+.75];qc15UseBed(foot,48);
   if(P.hp!==0||qcDeathCause?.key!=='bed'||get(...foot)||get(...head)||sample()!==blocks)
    throw Error(dim+' protected blast changed blocks or did not damage the player');
   P.hp=20;qcDeathCause=null;show(true);
   gamerules.tntGriefing=true;
  },safe,dim);
  const placed=await putBed(room);
  await evalWith(room,({foot,head},dim,siftSpawn)=>{
   if(qcDimName!==dim)throw Error('Unexpected explosion dimension');
   const [x,y,z]=foot;setBlock(x,y,z-1,3);setBlock(x+2,y,z+1,OBSIDIAN_ID);
   if(dim==='end'){setBlock(...head,0);qc15UseBed(foot,48);if(get(...foot)!==48||P.hp!==20)throw Error('Incomplete bed exploded');setBlock(...head,116);qc15BedDirs.set(idx(...head),1)}
   P.x=x+.5;P.y=y;P.z=z+.75;qc15UseBed(head,116);
   let fires=0;for(let a=x-5;a<=x+6;a++)for(let b=y-3;b<=y+2;b++)for(let c=z-5;c<=z+5;c++)if(qcIsFire(get(a,b,c)))fires++;
   if(fires<1||fires>3)throw Error(dim+' bed blast did not leave a small amount of fire: '+fires);
   if(get(...foot)||get(...head)||get(x,y,z-1)||get(x+2,y,z+1)!==OBSIDIAN_ID||P.hp!==0||qcDeathCause?.key!=='bed'||qc15Sleeping||
      JSON.stringify(P.qcSiftSpawn)!==JSON.stringify(siftSpawn))throw Error(dim+' bed blast did not preserve protected blocks, damage player, and preserve spawn');
  },placed,dim,siftSpawn);
 };
 await blastIn(solo,'nether',siftBed.spawn);
 await solo("$('respawn').click()");
 await poll(()=>solo("!qcWorldLoading&&qcDimName==='sift'&&P.hp===20"),60000);
 assert(await evalWith(solo,([x,y,z])=>Math.abs(P.x-x)<.15&&Math.abs(P.y-y)<.55&&Math.abs(P.z-z)<.15,siftBed.spawn));
 await enter(solo,'end');
 await blastIn(solo,'end',siftBed.spawn);
 await solo("$('respawn').click()");
 await poll(()=>solo("!qcWorldLoading&&qcDimName==='sift'&&P.hp===20"),60000);
 assert(await evalWith(solo,([x,y,z])=>Math.abs(P.x-x)<.15&&Math.abs(P.y-y)<.55&&Math.abs(P.z-z)<.15,siftBed.spawn));
 await evalWith(solo,({head})=>{setBlock(...head,0);P.hp=0;$('respawn').click()},siftBed);
 await poll(()=>solo("!qcWorldLoading&&qcDimName==='overworld'&&P.hp===20&&!P.qcSiftSpawn"),60000);
 console.log('PASS Sift sleep/export/reload/respawn, missing bed fallback, Nether and End bed blasts');
 await solo.dispose();
 }
 const guest=await page();
 const open=(h,nick,create,code='')=>evalWith(h,(nick,create,code)=>{
  qc15ShowNet();qc15SetMode('private');qc15Nick.value=nick;qc15Code.value=code;
  qc15PrivateUrl.value=location.origin.replace('http','ws');void qc15ConnectUI(create);
 },nick,create,code);
 const ready=handle=>poll(()=>handle('worldLoaded&&qc15Room?.ready'),90000);
 await open(host,'BedHost',true);await ready(host);
 await open(guest,'BedGuest',false,await host('qc15Room.code'));await ready(guest);
 await poll(()=>host("qc15Roster.some(p=>p.nick==='BedGuest'&&p.ready)"));
 const id=await host("qc15Roster.find(p=>p.nick==='BedGuest').id");
 const approach=async ({foot})=>{
  await guest('qc15Room.poseAt=Date.now()+15000');
  for(let i=0;i<3;i++){
   await evalWith(host,(id,foot)=>{
    const a=qc15Room.accounts.get(id);a.p=[foot[0]+.5,foot[1],foot[2]-.75,0,-.2];qc15Send({type:'move',to:id,data:a.p});
   },id,foot);
   await pause(100);
  }
 };
 await approach(other);
 await poll(()=>evalWith(guest,({foot})=>Math.abs(P.x-foot[0]-.5)<.2,other));
 await poll(()=>evalWith(host,(id,{foot})=>Math.abs(qc15Room.accounts.get(id)?.p?.[0]-foot[0]-.5)<.2,id,other),20000);
 await evalWith(guest,({head})=>qc15UseBed(head,116),other);
 await poll(()=>evalWith(host,(id,{spawn})=>JSON.stringify(qc15Room.accounts.get(id)?.sp)===JSON.stringify(spawn),id,other));
 await poll(()=>evalWith(guest,({spawn})=>JSON.stringify(P.spawn)===JSON.stringify(spawn),other));
 await host('worldTime=15000*QC_DAY_TIME/QC_DAY_TICKS;isNight=true');
 await poll(()=>guest('isNight'));await evalWith(guest,({foot})=>qc15UseBed(foot,48),other);
 await poll(()=>guest('!!qc15Sleeping'));
 await pause(1100);assert(await host('isNight'));assert(await guest('isNight'));
 await poll(()=>host('!isNight'),30000);await poll(()=>guest('!isNight'));
 console.log('PASS LAN guest daytime spawn saved by host, and 50% quorum advances night after animation');
 await enter(host,'sift');
 await poll(()=>guest("!qcWorldLoading&&qcDimName==='sift'&&qc15Room?.ready"),90000);
 const guestBed=await putBed(host);
 await poll(()=>evalWith(guest,({foot,head})=>get(...foot)===48&&get(...head)===116,guestBed),30000);
 await approach(guestBed);
 await poll(()=>evalWith(guest,({foot})=>Math.abs(P.x-foot[0]-.5)<.2,guestBed));
 await poll(()=>evalWith(host,(id,{foot})=>Math.hypot(qc15Room.accounts.get(id).p[0]-foot[0]-.5,qc15Room.accounts.get(id).p[2]-foot[2]+.75)<.25,id,guestBed),20000);
 await evalWith(guest,({head})=>qc15UseBed(head,116),guestBed);
 await poll(()=>evalWith(guest,({spawn})=>!!qc15Sleeping&&JSON.stringify(P.qcSiftSpawn)===JSON.stringify(spawn),guestBed));
 await poll(()=>guest('!qc15Sleeping'),30000);
 await evalWith(host,id=>{const a=qc15Room.accounts.get(id);a.hp=0;qc15SendInventory(id,a)},id);
 await poll(()=>guest('P.hp===0'));await guest("$('respawn').click()");
 await poll(()=>evalWith(guest,({spawn})=>P.hp===20&&Math.abs(P.x-spawn[0])<.2&&Math.abs(P.z-spawn[2])<.2,guestBed));
 await enter(host,'nether');
 await poll(()=>guest("!qcWorldLoading&&qcDimName==='nether'&&qc15Room?.ready"),90000);
 const guestBlast=await putBed(host);
 await evalWith(host,({foot})=>{[P.x,P.y,P.z]=[foot[0]+8.5,foot[1]+5,foot[2]+8.5]},guestBlast);
 await poll(()=>evalWith(guest,({foot,head})=>get(...foot)===48&&get(...head)===116,guestBlast),30000);
 await approach(guestBlast);
 await poll(()=>evalWith(guest,({foot})=>Math.abs(P.x-foot[0]-.5)<.2,guestBlast));
 await poll(()=>evalWith(host,(id,{foot})=>Math.hypot(qc15Room.accounts.get(id).p[0]-foot[0]-.5,qc15Room.accounts.get(id).p[2]-foot[2]+.75)<.25,id,guestBlast),20000);
 await evalWith(guest,({head})=>qc15UseBed(head,116),guestBlast);
 await poll(()=>evalWith(guest,({foot,head})=>!get(...foot)&&!get(...head)&&P.hp<20,guestBlast),30000);
 assert(await host('P.hp>0'));
 console.log('PASS LAN Sift guest sleep/respawn and guest-triggered Nether bed blast on host');
 assert.deepEqual(log,[]);

} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
