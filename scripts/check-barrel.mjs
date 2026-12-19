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
 const result=await pageRun(async()=>{
  const config={type:'flat',biome:'Plains',structures:false,allowCheats:true,difficulty:'peaceful'};
  if(!await qcEnterWorld([true,null,63829,'survival',config],'overworld'))throw Error('world unavailable');
  show(true);cfg.lang='en';gameMode='survival';
  const woodSlabs=QC_COMPOST_SLABS.filter(id=>id!==175);
  giveToHotbar(4,3);giveToHotbar(20,3);giveToHotbar(175,1);giveToHotbar(woodSlabs[0],1);
  openInv(true,true);
  const button=document.querySelector('#craft-grid [data-qc-craft-output="'+QC_BARREL+'"]');
  if(!button)throw Error('No barrel recipe');
  button.click();
  const made=P.inv[QC_BARREL]===1&&!P.inv[4]&&!P.inv[20]&&!P.inv[175]&&!P.inv[woodSlabs[0]];
  $('inv').classList.add('hide');show(true);gameMode='creative';
  const pos=[64,27,64],cover=[64,28,64],neighbor=[65,27,64],support=[63,27,64],h=[64,27,65],out=[63,27,65],bad=[62,27,65];
  setBlock(...support,3,true);
  const placed=qcPlaceBlock(QC_BARREL,{c:support,prev:pos,dy:0,hitY:27.5},3)&&get(...pos)===QC_BARREL&&qcTorchMount(...pos)===1;
  const faces=qcBarrelFace(...pos,[1,0,0])===QC_BARREL_LID&&qcBarrelFace(...pos,[-1,0,0])===QC_BARREL_BASE&&qcBarrelFace(...pos,[0,1,0])===QC_BARREL_SIDE;
  const pixels=[QC_BARREL_LID,QC_BARREL_SIDE,QC_BARREL_BASE].map(t=>Array.from(cx.getImageData(qcAtlasTileX(t),qcAtlasPixelY(t),16,16).data).join(','));
  const art=new Set(pixels).size===3&&qcMakeItemIcon(QC_BARREL).toDataURL()!==qcMakeItemIcon(QC_CHEST).toDataURL();
  setBlock(...cover,3,true);setBlock(...neighbor,QC_BARREL,true);
  Object.assign(P,{x:64.5,y:27.5-eyeOffset,z:66.5,yaw:0,pitch:0});
  qcUsePress('mouse');
  const single=qcChestOpen?.id===QC_BARREL&&qcChestOpen.keys.length===1&&qcChestSlotRefs().length===27&&$('qc-chest-title').textContent==='Barrel';
  giveToHotbar(31,3);qcDepositChest(31,true,0);
  const stores=qcChestAt(idx(...pos)).some(r=>r?.[0]===31&&r[1]===3)&&!qcChestAt(idx(...neighbor)).some(Boolean);
  qcCloseChest();
  const account={p:[64.5,27,66.5]};
  const host=qc15CheckChest(account,pos)?.keys.length===1;
  setBlock(...out,QC_BARREL,true);setBlock(...h,QC_HOPPER+2,true);
  const hopper=qcTransportHoppers.get(idx(...h));hopper.slots[0]=[33,2];
  const transfer=qcTransportDrain(hopper.slots,out)&&qcChestAt(idx(...out))[0][0]===33&&hopper.slots[0][1]===1;
  setBlock(...bad,QC_ENDER_CHEST,true);
  const noDestination=!qcTransportDrain(hopper.slots,bad)&&hopper.slots[0][1]===1;
  const save=JSON.parse(JSON.stringify(worldPayload()));
  if(!await qcEnterWorld([true,save],'overworld'))throw Error('barrel reload failed');
  const saved=qcTorchMount(...pos)===1&&qcChestAt(idx(...pos)).some(r=>r?.[0]===31&&r[1]===3)&&qcChestAt(idx(...out))[0][0]===33;
  gameMode='survival';
  const before=drops.filter(d=>d.id===31).length;setBlock(...pos,0,true);
  const spilled=drops.filter(d=>d.id===31).length===before+1;
  return {made,placed,faces,art,single,stores,host,transfer,noDestination,saved,spilled};
 });
 for(const [key,value] of Object.entries(result))assert.equal(value,true,key);
 assert.deepEqual(log,[]);
 console.log('PASS barrel Java recipe, six-face artwork, real interaction under a solid block, independent storage, hopper and reload',result);
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
