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
const root=await mkdtemp(join(tmpdir(),'qubecraft-decor-chrome-'));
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
 const output=await run(async()=>{
  if(!await qcEnterWorld([true,null,14592,'creative',{type:'flat',structures:false}], 'overworld'))throw Error('world');
  const [x,y,z]=[Math.floor(P.x)+3,Math.floor(P.y),Math.floor(P.z)];
  setBlock(x,y-1,z,3);setBlock(x,y,z,QC_LOOM);openInv(true,'loom',[x,y,z]);
  const buttons=[...document.querySelectorAll('#craft-grid .craft-btn')];
  const before=P.inv[12746]||0;
  const banner=QC_DECOR_LOOM_RECIPES.find(r=>r.out===12746);
  const index=QC_DECOR_LOOM_RECIPES.indexOf(banner);
  buttons[index].click();
  const crafted=(P.inv[12746]||0)===before+1;
  const shieldRecipe=QC_DECOR_LOOM_RECIPES.find(r=>r.shieldBanner===12746);
  [...document.querySelectorAll('#craft-grid .craft-btn')][QC_DECOR_LOOM_RECIPES.indexOf(shieldRecipe)].click();
  const saved=qcWearForSave(qcInvWear,P.inv)[QC_SHIELD]?.some(row=>row.banner===12746);
  const icon=qcCauldronDyeIcon(QC_SHIELD,{banner:12746});
  const painted=icon.getContext('2d').getImageData(9,7,1,1).data[3]===255;
  const part=qcBannerVisualParts(12746);
  setBlock(x,y+2,z,12746);
  const visualOnly=get(x,y+1,z)===0&&get(x,y+2,z)===12746&&part[1][1]<0&&boxes(x,y+2,z,12746).every(b=>b[1]>=0);
  const colors=new Set(QC_BANNER_PALETTE.map(c=>c[0])).size===16&&qcConcreteByPowder.size===16;
  const standard=QC_BANNER_CATALOG.length===16&&QC_DECOR_HEADS.size===5&&Object.hasOwn(QC_SONGS,QC_GHAST_DISC);
  const random=Math.random;Math.random=()=>.1;
  let blast=false,skeletonKill=false;
  try {
   const spawn=(egg,xx,zz)=>{
    assertTest(spawnEggMob(egg,xx,y+2,zz,{qcBaby:0}),'fixture mob did not spawn');
    const m=mobs.at(-1);m.hp=1;return m;
   };
   function assertTest(ok,msg){if(!ok)throw Error(msg)}
   const charged=spawn(QC_CHARGED_CREEPER_EGG,x+.5,z+6.5);
   const skeleton=spawn(EGG_ID.get('skeleton'),x+.6,z+7.3);
   const zombie=spawn(EGG_ID.get('zombie'),x+.7,z+7.4);
   for(let a=x-3;a<=x+3;a++)for(let b=z+3;b<=z+10;b++)setBlock(a,y+1,b,3);
   qcGameBlast(charged.x,charged.y+.55,charged.z,'creeper',charged);
   const trophies=[skeleton,zombie].filter(m=>m.qcDecorHead);
   updateMobs(.5);
   blast=trophies.length===1&&drops.some(d=>d.id===trophies[0].qcDecorHead);
   const creeper=spawn(EGG_ID.get('creeper'),x+.5,z+10.5),arrow=qcArrowModel();
   arrow.position.set(creeper.x,creeper.y+.8,creeper.z-.24);
   const done=qcStepUndeadProjectile({mesh:arrow,v:new THREE.Vector3(0,0,3),gravity:0,t:1,owner:{kind:'skeleton'},dmg:5},.04);
   disposeMesh(arrow);updateMobs(.5);
   skeletonKill=done&&creeper.qcDecorSkeletonShot&&drops.some(d=>d.id===320);
  }finally{Math.random=random}
  const worn=qcWearSet({r:13,banner:12746,e:{unbreaking:1}},12).banner===12746;
  const music=qcDecorExtraLoot({qcType:'ghast'},()=>0)[0][0]===QC_GHAST_DISC&&qcDecorExtraLoot({qcDecorSkeletonShot:true},()=>0)[0][0]===320;
  return {crafted,saved,painted,visualOnly,colors,standard,blast,music,skeletonKill,worn,recipeCount:QC_DECOR_LOOM_RECIPES.length};
 });
 assert.deepEqual(output,{crafted:true,saved:true,painted:true,visualOnly:true,colors:true,standard:true,blast:true,music:true,skeletonKill:true,worn:true,recipeCount:144});
 assert.deepEqual(log,[]);
 console.log('PASS 16 colours, loom controls, shield state, upper-only banner, heads and record loot');
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
