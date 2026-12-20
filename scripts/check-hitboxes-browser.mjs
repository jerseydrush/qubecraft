import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_DEBUG_BOUNDS_MODE||'lan';
const relay=process.env.QC_DEBUG_BOUNDS_RELAY||'';
const three=process.env.QC_DEBUG_BOUNDS_THREE_FILE?await readFile(process.env.QC_DEBUG_BOUNDS_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-debug-bounds-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_DEBUG_BOUNDS_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-debug-bounds-chrome-'));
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
  await poll(()=>run('typeof THREE==="object" && typeof P!=="undefined" && typeof qcAdventure!=="undefined" && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'),120000).catch(error=>{throw new Error([error.message,...log].join("\n"))});
  const key=(type,code,value,vk)=>cdp('Input.dispatchKeyEvent',{type,code,key:value,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk},sessionId);
  return {run,key};
 }




 const {run,key}=await page();
 await run(async()=>{
  if(!await qcEnterWorld([true,null,30672,'creative',{type:'flat',structures:false}],'overworld'))throw Error('debug fixture');
  const x=Math.floor(P.x),y=Math.floor(P.y)+3,z=Math.floor(P.z);
  const boatPos=[x+4.5,y,z+.5],standPos=[x-4.5,y,z+.5],cartPos=[x,y,z+5];
  setBlock(x,y-1,z+5,3,true);setBlock(...cartPos,QC_RAIL,true);
  const boat=qcCreateBoat(...boatPos,.71),stand=qcStandCreate(standPos,.43),cart=qcTransportNewCart(QC_MINECART,cartPos);
  const frameBlock=[x+3,y,z+5];setBlock(...frameBlock,3,true);
  const frames=[1,3,5].map(face=>{
   const k=idx(...frameBlock),key=k*6+face,row={k,face,item:0,wear:[],glow:face===3,copied:false,turn:0};
   qcFrames.set(key,row);qcFrameRender(key,row);return key;
  });
  setBlock(x-4,y-1,z+4,OBSIDIAN_ID,true);
  const crystal=qcMarker([x-4,y,z+4],true);
  if(!boat||!stand||!cart||!crystal)throw Error('missing debug entity fixture');
  qcTickFrozen=true;
  const take=(id,slot)=>{
   if(!qcCreativeAcquire(id,4)||!qcSetHotStack(slot,id,0))throw Error('No projectile item '+id);
  };
  take(84,activeSlot);if(!qcTryHeldThrow(84))throw Error('No snowball launched in freeze');
  const snowball=shots.at(-1);if(snowball?.kind!=='snowball')throw Error('Missing snowball');
  take(300,activeSlot);if(!qcTryHeldThrow(300)||!qcPearls.length)throw Error('Missing pearl');
  qcLooseStartFall(x+2,y+4,z-4,64);
  const block=falling.find(f=>f.id===64&&f.x===x+2&&f.z===z-4);
  spawnDrop(x-2,y+3,z-5,15,0,.5,0,0,1);
  const drop=drops.at(-1);
  if(!block||!drop)throw Error('Missing falling block/item');
  window.qcBoundsFixture={boat,stand,cart,frames,crystal,snowball,pearl:qcPearls.at(-1),block,drop};
  show(true);canvas.focus();
 });
 const shortcut=async()=>{
  await key('rawKeyDown','F3','F3',114);await key('rawKeyDown','KeyB','b',66);
  await key('keyUp','KeyB','b',66);await key('keyUp','F3','F3',114);
 };
 await shortcut();
 await poll(()=>run('qcShowEntityBounds&&qcEntityLines?.visible'));
 const result=await run(()=>{
  qcUpdateEntityBounds(true);
  const {boat,stand,cart,frames,crystal,snowball,pearl,block,drop}=window.qcBoundsFixture;
  const geo=qcEntityLines.geometry,points=geo.getAttribute('position'),colors=geo.getAttribute('color');
  const near=(a,b)=>Math.abs(a-b)<1e-4;
  const chosen=(r,g,b)=>{
   const out=[];
   for(let i=0;i<geo.drawRange.count;i++)if(near(colors.getX(i),r)&&near(colors.getY(i),g)&&near(colors.getZ(i),b))out.push([points.getX(i),points.getY(i),points.getZ(i)]);
   return out;
  };
  const b=chosen(.29,.88,1),cs=Math.cos(boat.yaw),sn=Math.sin(boat.yaw);
  const hull=b.length===24&&b.every(([x,y,z])=>near(Math.abs((x-boat.x)*cs-(z-boat.z)*sn),QC_BOAT_HALF_W)&&
   near(Math.abs((x-boat.x)*sn+(z-boat.z)*cs),QC_BOAT_HALF_L)&&(near(y-boat.y,QC_BOAT_H)||near(y-boat.y,QC_BOAT_PICK_MIN_Y)));
  const c=chosen(.72,.88,.96),[a,y,d]=cart.pos;
  const sphere=c.length===QC_BOUNDS_CIRCLE*6&&c.every(([x,cy,z])=>near(Math.hypot(x-a,cy-y-QC_CART_TARGET_HEIGHT,z-d),QC_CART_TARGET_RADIUS));
  const f=chosen(.96,.43,.86);
  const planes=f.length===frames.length*8&&frames.every((key,i)=>{
   const center=qcFrameMeshes.get(key).position.toArray(),[axis,sign]=QC_FRAME_AXES[qcFrames.get(key).face];
   return f.slice(i*8,(i+1)*8).every(p=>p.every((q,j)=>j===axis?near(q-center[j],sign*QC_FRAME_AIM_OFFSET):near(Math.abs(q-center[j]),QC_FRAME_AIM_RADIUS)));
  });
  const worldToStand=([x,y,z])=>{
   const dx=x-stand.p[0],dz=z-stand.p[2],sn=Math.sin(stand.yaw),cs=Math.cos(stand.yaw);
   return [dx*cs-dz*sn,y-stand.p[1],dx*sn+dz*cs];
  };
  const match=(verts,shape)=>verts.length===24&&verts.map(worldToStand).every(p=>p.every((v,j)=>near(v,shape.min.getComponent(j))||near(v,shape.max.getComponent(j))));
  const s=chosen(.98,.47,.28),arms=chosen(1,.68,.40);
  const stance=match(s,qcStandBounds)&&arms.length===48&&qcStandHandBoxes.every((b,i)=>match(arms.slice(i*24,(i+1)*24),b));
  const p=chosen(.74,.43,1),[px,py,pz]=crystal.p,crystals=p.length===24&&p.every(([a,h,b])=>near(Math.abs(a-px-.5),QC_CRYSTAL_MELEE_HALF)&&near(Math.abs(b-pz-.5),QC_CRYSTAL_MELEE_HALF)&&
   (near(h-py,QC_CRYSTAL_MELEE_MIN_Y)||near(h-py,QC_CRYSTAL_MELEE_MAX_Y)));
  const matchesMesh=(verts,mesh)=>{
   const {min,max}=new THREE.Box3().setFromObject(mesh);
   return verts.length===24&&verts.every(p=>p.every((v,i)=>near(v,min.getComponent(i)-.021)||near(v,max.getComponent(i)+.021)));
  };
  const flight=chosen(.92,.55,1);
  const shots=qcTickFrozen&&flight.length===48&&matchesMesh(flight.slice(0,24),snowball.m)&&matchesMesh(flight.slice(24),pearl.mesh);
  const fallingBounds=matchesMesh(chosen(1,.57,.26),block.m)&&matchesMesh(chosen(1,.9,.56),drop.m);
  // Subsequent frames keep the same position/color buffers (one line mesh).
  qcUpdateEntityBounds(true);
  const reused=qcEntityLines.geometry===geo&&geo.getAttribute('position')===points&&geo.getAttribute('color')===colors;
  return {hull,sphere,planes,stance,crystals,shots,fallingBounds,reused,player:chosen(1,.9,.36).length===24&&chosen(.22,.62,1).length>=6};
 });
 assert(Object.values(result).every(Boolean),JSON.stringify(result));
 await shortcut();await poll(()=>run('!qcShowEntityBounds&&!qcEntityLines.visible'));
 assert.deepEqual(log,[]);
 console.log('PASS trusted F3+B toggles precise stand, rotated boat, cart, three frame planes, crystal, frozen projectiles, falling block, dropped item, player and gaze outlines in one reused buffer');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
