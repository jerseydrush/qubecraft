import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode='local';
const relay=process.env.QC_BED_NET_RELAY||'';
const three=process.env.QC_FARM_TEST_THREE_FILE?await readFile(process.env.QC_FARM_TEST_THREE_FILE):null;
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-farmland-test-'));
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
   const m=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:false},sessionId);
   if(m.exceptionDetails)throw Error([m.exceptionDetails.exception?.description||m.exceptionDetails.text,...log].join("\n"));
   return m.result.value;
  };
  await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof THREE==="object" && !!P && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  run.sessionId=sessionId;return run;
 }







 const host=await page();
 await host(async()=>await start(true,null,59104,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}));
 const plot=await host(()=>{
  if(!worldLoaded)throw Error('World did not start');
  cfg.captureMouse=false;show(true);
  for(const id of ['worlds','world-create','qc-profile-screen','qc-language-screen','qc15-network'])$(id)?.classList.add('hide');
  const x=Math.floor(P.x),y=Math.floor(P.y)-1,z=Math.floor(P.z);
  const original=spawnDrop;
  window.qcTrampleDrops=[];spawnDrop=(...args)=>{qcTrampleDrops.push(args[3]);return original(...args)};
  setBlock(x,y,z,52);setBlock(x,y+1,z,QC_WHEAT_RIPE);
  P.x=x+.5;P.y=y+1;P.z=z+.68;P.yaw=0;return [x,y,z];
 });
 const evalWith=(handle,fn,...args)=>handle('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
 const key=async (run,code,key,vk,hold=0)=>{
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:vk},run.sessionId);
  if(hold)await pause(hold);
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:vk},run.sessionId);
 };
 await poll(()=>host('P.ground'));
 await key(host,'KeyW','w',87,60);
 assert.equal(await evalWith(host,p=>get(...p),plot),52);
 await evalWith(host,([x,y,z])=>{P.x=x+.5;P.y=y+1;P.z=z+.5;P.vx=P.vz=0},plot);
 await poll(()=>host('P.ground'));
 await key(host,'Space',' ',32,130);
 await poll(()=>evalWith(host,p=>get(...p)===2,plot));
 assert(await evalWith(host,([x,y,z])=>!get(x,y+1,z)&&qcTrampleDrops.includes(QC_WHEAT)&&qcTrampleDrops.includes(QC_WHEAT_SEEDS),plot));
 assert(await evalWith(host,([x,y,z])=>{
  P.x=x+.5;P.y=y+1;P.z=z+.5;P.pitch=-1.55;
  const hoe=Object.keys(T).concat(Object.keys(ITEM_EMOJI)).map(Number).find(id=>qcToolType(id,'hoe'));
  return qcFarmUse(hoe)&&get(x,y,z)===52;
 },plot));
 console.log('PASS solo walking leaves plots intact, a real jump tramples the crop, hoe restores the plot');
 const creativeDrops=await host('qcTrampleDrops.length');
 await evalWith(host,([x,y,z])=>{
  gameMode='creative';setBlock(x,y+1,z,QC_WHEAT_RIPE);P.x=x+.5;P.y=y+1;P.z=z+.5;P.vx=P.vy=P.vz=0;P.fly=false;
 },plot);
 await poll(()=>host('P.ground'));await key(host,'Space',' ',32,130);
 await poll(()=>evalWith(host,p=>get(...p)===2,plot));
 assert.equal(await host('qcTrampleDrops.length'),creativeDrops,'Creative must not generate crop loot');
 await evalWith(host,([x,y,z])=>{
  gameMode='survival';setBlock(x,y,z,52);setBlock(x,y+1,z,QC_WHEAT_RIPE);
  setBlock(x+1,y,z,0);P.x=x+1.12;P.y=y+3;P.z=z+.5;P.vx=P.vy=P.vz=0;
 },plot);
 await poll(()=>evalWith(host,p=>get(...p)===2,plot));
 console.log('PASS Creative grounded jump and edge-footprint fall trample the plot');
 await evalWith(host,([x,y,z])=>{setBlock(x+1,y,z,1);setBlock(x,y,z,52);setBlock(x,y+1,z,QC_WHEAT_RIPE)},plot);
 const guest=await page();
 const open=(handle,nick,create,code='')=>evalWith(handle,(nick,create,code)=>{
  qc15ShowNet();qc15SetMode('private');qc15Nick.value=nick;qc15Code.value=code;
  qc15PrivateUrl.value=location.origin.replace('http','ws');void qc15ConnectUI(create);
 },nick,create,code);
 await open(host,'FarmHost',true);await poll(()=>host('worldLoaded&&qc15Room?.ready'),90000);
 await open(guest,'FarmGuest',false,await host('qc15Room.code'));await poll(()=>guest('worldLoaded&&qc15Room?.ready'),90000);
 await poll(()=>host("qc15Roster.some(p=>p.nick==='FarmGuest'&&p.ready)"));
 await guest("cfg.captureMouse=false;qc15Room.poseAt=Date.now()+1250");
 for(let i=0;i<3;i++){
  await evalWith(host,([x,y,z])=>{const [id,a]=[...qc15Room.accounts][0];a.p=[x+.5,y+1,z+.5,0,0];qc15Send({type:'move',to:id,data:a.p})},plot);
  await pause(95);
 }
 await guest('qc15Room.poseAt=0');
 await poll(()=>evalWith(host,([x,y,z])=>Array.from(qc15Room.accounts.values()).some(a=>Math.abs(x+.5-a.p[0])+Math.abs(z+.5-a.p[2])<.25),plot));
 await poll(()=>guest('P.ground'));
 assert.equal(await evalWith(host,p=>get(...p),plot),52);
 await key(guest,'Space',' ',32,130);
 await poll(()=>evalWith(host,p=>get(...p)===2,plot));
 await poll(()=>evalWith(guest,p=>get(...p)===2,plot));
 console.log('PASS actual LAN guest jump validated on host and synced back to guest');
 const harvest=await evalWith(host,([x,y,z])=>{
  qcTickFrozen=true;
  const [a,b,c]=[x+7,y+1,z+2],pos=[a,b,c],approach=[a-1,b,c];
  setBlock(a,b-1,c,52);setBlock(...pos,QC_WHEAT_RIPE);setBlock(a-1,b-1,c,3);
  const farm={plots:[{pos,seed:QC_WHEAT_SEEDS,approach}],composter:[a-2,b,c],approach};
  qcVillageSites.push({id:'harvest-fixture',farm});
  const m=qcAddVillager({qcVillageId:'harvest-fixture-0',qcProfession:'farmer',p:[a-.5,b,c+.5]});
  if(!m)throw Error('Farmer unavailable');
  window.qcFarmHarvestFixture={m,pos,approach};
  return pos;
 },plot);
 await poll(()=>evalWith(guest,p=>get(...p)===QC_WHEAT_RIPE,harvest));
 await host("(()=>{const {m,approach}=qcFarmHarvestFixture;qcVillageFarmGoal(m,approach,.05);if(!m.qcVillageReplant||!qcVillageSave().some(r=>r.qcVillageId===m.qcVillageId&&r.qcVillageReplant?.id===QC_WHEAT_START))throw Error('Replant not queued/saved');})()");
 await poll(()=>evalWith(guest,p=>get(...p)===0,harvest));
 await host("(()=>{const {m,pos,approach}=qcFarmHarvestFixture;qcVillageFarmGoal(m,approach,.6);if(get(...pos))throw Error('Harvest gap too short');qcVillageFarmGoal(m,approach,.6);if(get(...pos)!==QC_WHEAT_START)throw Error('Did not replant');})()");
 await poll(()=>evalWith(guest,p=>get(...p)===QC_WHEAT_START,harvest));
 await host("(()=>{const {m,pos,approach}=qcFarmHarvestFixture;setBlock(...pos,QC_WHEAT_RIPE);m.qcVillageFarmWait=0;qcVillageFarmGoal(m,approach,.05);setBlock(pos[0],pos[1]-1,pos[2],2);qcVillageFarmGoal(m,approach,1.5);if(get(...pos)||m.qcVillageReplant)throw Error('Damaged plot replanted');})()");
 console.log('PASS farmer harvest, visibly bare soil, fresh seedlings synced in LAN, saved pending replant and no replant on damaged soil');
 assert.deepEqual(log,[]);

} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
