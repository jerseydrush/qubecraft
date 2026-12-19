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
const root=await mkdtemp(join(tmpdir(),'qubecraft-bell-chrome-'));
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
  show(true);gameMode='creative';
  const id=QC_VILLAGE_BELL,depth=Math.floor(P.y)+5,start=Math.floor(P.x)+4,z=Math.floor(P.z)+2,entries=[];
  for(let axis=0;axis<=7;axis++){
   const pos=[start+axis*3,depth,z],support=pos.map((coordinate,i)=>coordinate+qcVillageBellSupportOffsets[axis][i]);
   if(!inside(...pos))throw Error('fixture outside world '+pos);
   setBlock(...support,3,true);
   P.yaw=axis===6||axis===7?Math.PI/2:0;
   const hit={c:support,prev:pos,hitY:depth+.5,dy:support[1]-depth};
   if(!qcPlaceBlock(id,hit,3)||get(...pos)!==id||qcTorchMount(...pos)!==axis)throw Error('placement failed mount '+axis);
   const shape=boxes(...pos,id);
   if(shape!==qcVillageBellMounts[axis].shape)throw Error('incorrect shape '+axis);
   entries.push({axis,pos,support});
  }
  const unsupported=qcVillageBellPlacement([start,depth+4,z],{c:[start,depth+3,z]})===-1;
  const roof=entries[7];const rang=qcVillageRingBell(roof.pos)&&qcVillageBellSwing.value===1;
  const lanterns=[];
  for(let mode=0;mode<6;mode++){
   const pos=[start+mode*3,depth,z+7],support=pos.map((coordinate,i)=>coordinate+qcVillageBellSupportOffsets[mode][i]);
   const base=mode%2?224:222, result=mode===5?base+1:base;
   const axis=mode>0&&mode<5?mode:0;
   setBlock(...support,3,true);
   if(!qcPlaceBlock(base,{c:support,prev:pos,hitY:depth+.5,dy:support[1]-depth},3)||get(...pos)!==result||qcTorchMount(...pos)!==axis)throw Error('lantern mount '+mode);
   if(axis&&boxes(...pos,result)!==qcWallLanternBoxes[axis])throw Error('directional lantern model '+mode);
   lanterns.push({axis,pos,support,result});
  }
  const legacyDoors=[];
  for(let dir=0;dir<4;dir++){
   const pos=[start+dir*3,depth,z+14],support=[pos[0],depth-1,pos[2]],upper=[pos[0],depth+1,pos[2]];
   setBlock(...support,3,true);P.yaw=dir*Math.PI/2;
   if(!qcPlaceBlock(58,{c:support,prev:pos,hitY:depth,dy:-1},3))throw Error('legacy door placement '+dir);
   if(qcTorchMount(...pos)!==dir+1||qcTorchMount(...upper)!==dir+1||qcLegacyDoorFacing(...pos,58)!==dir||
      JSON.stringify(boxes(...pos,58)[0])!==JSON.stringify(qcPanelBox(dir)))throw Error('legacy door facing '+dir);
   const source=[pos[0]+1,depth,pos[2]];
   setBlock(...source,QC_REDSTONE_BLOCK,true);qcRSWoodPanelTick(pos,58);
   if(get(...pos)!==72||get(...upper)!==72||qcLegacyDoorFacing(...pos,72)!==(dir+1)%4||qcTorchMount(...upper)!==dir+1)
    throw Error('legacy door power rotation '+dir);
   setBlock(...source,0,true);qcRSWoodPanelTick(pos,72);
   if(get(...pos)!==58||get(...upper)!==58||qcLegacyDoorFacing(...pos,58)!==dir)throw Error('legacy door falls '+dir);
   legacyDoors.push([pos,upper,dir]);
  }
  const payload=structuredClone(worldPayload());
  const wire=qc15PatchRows({patch:new Map(entries.map(({pos})=>[idx(...pos),pos]))});
  for(const {axis,pos} of entries)if(wire[axis][4]!==axis||wire[axis][3]!==id)throw Error('missing mount in patch '+axis);
  setBlock(...roof.pos,0,true);qc15ApplyPatch([wire[7]]);
  const synced=get(...roof.pos)===id&&qcTorchMount(...roof.pos)===7&&boxes(...roof.pos,id)===qcVillageBellMounts[7].shape;
  if(!await qcEnterWorld([true,payload],'overworld'))throw Error('saved world unavailable');
  const persisted=entries.every(({axis,pos})=>get(...pos)===id&&qcTorchMount(...pos)===axis);
  gameMode='survival';const before=drops.filter(d=>d.id===id).length;
  setBlock(...roof.support,0,true);
  const detach=get(...roof.pos)===0&&drops.filter(d=>d.id===id).length===before+1&&get(...entries[6].pos)===id;
  const lanternsPersist=lanterns.every(({axis,pos,result})=>get(...pos)===result&&qcTorchMount(...pos)===axis);
  const mountedLantern=lanterns[4];
  setBlock(...mountedLantern.support,0,true);
  const lanternDetaches=get(...mountedLantern.pos)===0&&drops.some(drop=>drop.id===mountedLantern.result);
  const doorsPersist=legacyDoors.every(([p,u,dir])=>qcTorchMount(...p)===dir+1&&qcTorchMount(...u)===dir+1&&get(...p)===58);
  return {unsupported,rang,synced,persisted,detach,lanternsPersist,lanternDetaches,doorsPersist};
 });
 for(const [name,value] of Object.entries(state))assert.equal(value,true,name);
 assert.deepEqual(log,[]);
 console.log('PASS bell 8 mounts, support checks, ringing, wire state, save and detachment',state);
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
