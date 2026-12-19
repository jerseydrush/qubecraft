import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_LOCATE_NET_MODE||'lan';
const relay=process.env.QC_LOCATE_NET_RELAY||'';
const three=process.env.QC_LOCATE_NET_THREE_FILE?await readFile(process.env.QC_LOCATE_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-locate-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_LOCATE_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-trophies-chrome-'));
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
  return run;
 }

 const pageRun=await page();
 const state=await pageRun(async()=>{
  if(!await qcEnterWorld([true,null,82912,'survival',{type:'flat',biome:'Plains',structures:false,allowCheats:true}],'overworld'))throw Error('world unavailable');
  show(true);const ids=[12706,12707,12708,12709,12710,305];
  const pos=[Math.floor(P.x)+4,Math.floor(P.y)+2,Math.floor(P.z)+2];
  for(const id of ids){
   if(!placeable(id))throw Error('invalid placeable '+id);
   setBlock(...pos,id,true);
   if(boxes(...pos,id).length<=1||qcHeldParts(id).length<=1)throw Error('missing 3D '+id);
   const icon=qcMakeItemIcon(id).getContext('2d').getImageData(0,0,32,32).data;
   if(new Set([...icon].filter((v,i)=>i%4===3)).size<2)throw Error('unreadable icon '+id);
   giveToHotbar(id,1);
   if(!qcArmorEquip(id,true,0)||qcWornArmorId(0)!==id||armorPts()!==0||qcGearMax(id)!==0)throw Error('not cosmetic '+id);
   qc14RenderWornArmor(.73);
   if(qcAvatarTrophyId!==id||!qcAvatarHead.children.includes(qcAvatarTrophy)||qc14WornArmor[0].parts.some(p=>p.visible))throw Error('F5 not wearable '+id);
   qcArmorDamage(10);
   if(!P.armor[id]||qcArmorWear[id])throw Error('cosmetic wear '+id);
  }
  const skullWasPlaced=get(...pos)===305;
  const mounts=[];gameMode='creative';
  for(let mount=0;mount<12;mount++){
   const site=[pos[0]+(mount%4)*3,pos[1]+4+Math.floor(mount/4)*3,pos[2]+6];
   const model=qcTrophyMounts[mount],support=site.map((v,i)=>v+model.support[i]);
   P.yaw=-(mount%4)*Math.PI/2;
   setBlock(...support,3,true);
   if(!qcPlaceBlock(12708,{c:support,prev:site,hitY:site[1]+.5,dy:support[1]-site[1]},3)||qcTorchMount(...site)!==mount)throw Error('placement '+mount);
   const geometry=boxes(...site,12708),face=model.faceMap.findIndex(([n])=>n[2]===1);
   const [nx,ny,nz]=qcTrophyTurn(model.turn,false,[0,0,1],0);
   if(nx!==qcMeshFaces[face][0][0]||ny!==qcMeshFaces[face][0][1]||nz!==qcMeshFaces[face][0][2])throw Error('face rotation '+mount);
   if(mount>=8&&geometry[0][4]!==16)throw Error('ceiling contact '+mount);
   if(mount>=4&&mount<8&&!model.support.some((v,i)=>v&&(v>0?geometry[0][i+3]===16:geometry[0][i]===0)))throw Error('wall contact '+mount);
   mounts.push({site,mount,support});
  }
  gameMode='survival';const payload=structuredClone(worldPayload());
  if(!await qcEnterWorld([true,payload],'overworld'))throw Error('restore failed');
  qc14RenderWornArmor(1);
  const persisted=qcAvatarTrophyId===305&&qcWornArmorId(0)===305&&skullWasPlaced&&get(...pos)===305;
  const rotationSaved=mounts.every(({site,mount})=>get(...site)===12708&&qcTorchMount(...site)===mount);
  const wall=mounts[5],wire=qc15PatchRows({patch:new Map([[idx(...wall.site),wall.site]])});
  setBlock(...wall.site,0,true);qc15ApplyPatch(wire);
  const wireRestored=qcTorchMount(...wall.site)===5&&get(...wall.site)===12708;
  setBlock(...wall.support,0,true);
  const detached=get(...wall.site)===0&&drops.some(drop=>drop.id===12708);
  const unequipped=qcArmorUnequip(305);
  qc14RenderWornArmor(1);
  return {persisted,rotationSaved,wireRestored,detached,unequipped:unequipped&&qcAvatarTrophyId===0&&!!P.inv[305],piglinDetails:qcTrophyModels.get(12708).length===8};
 });
 for(const [name,value] of Object.entries(state))assert.equal(value,true,name);
 assert.deepEqual(log,[]);
 console.log('PASS six trophy models, icons, cosmetic helmet slot, no wear, save/reload',state);
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
