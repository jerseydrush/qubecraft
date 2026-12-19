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
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:false});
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-skin-chrome-'));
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







 const run=await page();
 await run(async()=>{
  const check=(condition,label)=>{if(!condition)throw Error(label)};
  const png=c=>new Promise(resolve=>c.toBlob(resolve,'image/png'));
  const color=['#f010d0','#10f040','#f01020','#10daf0','#f0d010','#2030f0'];
  const layout=[[40,8,8,8],[20,36,8,12],[44,36,4,12],[52,52,4,12],[4,36,4,12],[4,52,4,12]];
  const {mapPixels,draw}=(()=>{
   const mapPixels=(material,x,y)=>[...material.map.image.getContext('2d').getImageData(x,y,1,1).data];
   const draw=(mesh,eye,look,span=1)=>{
    const stage=new THREE.Scene(),par=mesh.parent,was=mesh.visible,prev=renderer.getRenderTarget();
    const target=new THREE.WebGLRenderTarget(154,154),pixels=new Uint8Array(154*154*4);
    const camera=new THREE.OrthographicCamera(-span,span,span,-span,.01,30);
    camera.position.fromArray(eye);camera.lookAt(...look);stage.add(mesh);stage.background=new THREE.Color(0);mesh.visible=true;
    try{renderer.setRenderTarget(target);renderer.clear();renderer.render(stage,camera);renderer.readRenderTargetPixels(target,0,0,154,154,pixels);return pixels}
    finally{renderer.setRenderTarget(prev);if(par)par.add(mesh);else stage.remove(mesh);mesh.visible=was;target.dispose()}
   };
   return {mapPixels,draw};
  })();
  function fixture(dim=64,slim=false){
   const c=qcSkinNew(64,dim),ctx=c.getContext('2d');ctx.fillStyle='#503e2e';
   for(const [x,y,w,h] of [[0,0,32,16],[0,16,56,16],[16,48,32,16]])ctx.fillRect(x,y,w,h);
   if(slim){ctx.clearRect(54,20,2,12);ctx.clearRect(46,52,2,12)}
   for(let i=0;i<(dim===32?1:layout.length);i++){
    const [x,y,w,h]=layout[i];ctx.fillStyle=color[i];ctx.fillRect(x+1,y+1,slim&&(i===2||i===3)?1:Math.max(1,w-2),h-2);
   }
   return c;
  }
  check(await qcImportSkin(await png(fixture())),'64x64 PNG import through the real decoder');
  const shells=qcAvatarParts.map(q=>q.mesh.userData.qcSkinOuter);
  check(shells.length===8&&shells.every(q=>q.visible&&q.scale.x>1),'separate raised head, jacket, sleeves and split trousers');
  check(mapPixels(shells[0].material[5],0,0)[3]===0&&mapPixels(shells[0].material[5],1,1)[0]>200,'transparent hat holes and colored pixels unchanged');
  check(mapPixels(shells[2].material[5],1,1)[0]>200&&mapPixels(shells[3].material[5],1,1)[2]>200,'independent right and left modern arm overlay pixels');
  check(mapPixels(shells[4].material[5],1,1)[0]>200&&mapPixels(shells[6].material[5],1,1)[2]>200,'independent right and left trouser overlay pixels');
  check(mapPixels(qcSkinArm.userData.qcSkinOuter.material[4],1,1)[0]>200,'first-person front sleeve texel');
  const preview=$('qc-skin-preview'),armor=$('qc-armor-avatar');
  const sample2D=(c,x,y)=>[...c.getContext('2d').getImageData(x*c.width/64|0,y*c.height/96|0,1,1).data];
  check(sample2D(preview,24,4)[0]>180&&sample2D(preview,24,28)[1]>180&&sample2D(armor,36,66)[2]>180,'settings and equipped preview present actual colored regions');
  function hues(pixels){
   const found=new Set();
   for(let i=0;i<pixels.length;i+=4){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2],high=(x,y,z)=>x>115&&x>y*1.5&&x>z*1.5;
    if(high(r,g,b))found.add('red');if(high(g,r,b))found.add('green');if(high(b,r,g))found.add('blue');
    if(r>115&&b>100&&g<80)found.add('magenta');if(r>115&&g>105&&b<80)found.add('yellow');if(b>115&&g>100&&r<80)found.add('cyan');
   }
   return found;
  }
  const avatar=hues(draw(qcWorldAvatar,[0,.91,-4],[0,.91,0],1.02));
  check(['magenta','green','red','cyan','yellow','blue'].every(h=>avatar.has(h)),'world avatar WebGL rendered six colored details: '+[...avatar]);
  const hand=hues(draw(qcSkinArm,[.06,-.092,2],[.06,-.092,0],.32));
  check(hand.has('red'),'first-person arm WebGL rendered its colored sleeve');
  const classic=fixture(32);
  check(await qcImportSkin(await png(classic)),'64x32 PNG import');
  check(shells[0].visible&&shells.slice(1).every(q=>!q.visible)&&!qcSkinArm.userData.qcSkinOuter.visible,'64x32 only has a hat overlay and no invented clothing');
  check(mapPixels(qcAvatarParts[3].mesh.material[5],1,1)[3]===255,'legacy left arm mirrored from right');
  check(await qcImportSkin(await png(fixture(64,true))),'slim 64x64 PNG import');
  check(qcAvatarParts[2].mesh.scale.x===.75&&qcAvatarParts[3].mesh.scale.x===.75&&qcSkinArm.scale.x===.75,'slim geometry across both arms and first-person');
  check(qcSkinArm.userData.qcSkinOuter.material[4].map.image.width===3,'slim sleeve uses three-pixel UV');
  check(!qc15SelectedSkinId().startsWith('data:'),'custom PNG is not sent to other players');
  const mock={id:'skin-test',skin:'ranger',nick:'Test player',ready:true};
  qc15Roster.push(mock);
  try{
   const remote=qc15Avatar(mock.id,[0,0,0,0,0]);
   const parts=remote.pose.children.map(q=>q.children[0]).filter(q=>q?.isMesh);
   check(parts.length===6&&parts.every(q=>q.userData.qcSkinOuter?.visible&&q.material.length===6),'remote built-in body uses separate materials/overlay for each part');
   check(mapPixels(parts[1].userData.qcSkinOuter.material[5],1,0)[3]===255,'remote jacket draws actual overlay texture');
   check(mapPixels(parts[2].userData.qcSkinOuter.material[5],0,7)[3]===255,'remote right sleeve draws actual overlay texture');
  }finally{qc15RemoveAvatar(mock.id);qc15Roster.splice(qc15Roster.indexOf(mock),1)}
  return true;
 });
 assert.deepEqual(log,[]);
 console.log('PASS real custom 64x64 and classic 64x32 imports; alpha, slim arms, first-person and third-person WebGL, settings preview and complete remote preset overlay');
} finally {
 ws?.close();child.kill();await game.close();
 if(root.startsWith(join(tmpdir(),'qubecraft-skin-chrome-')))await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
