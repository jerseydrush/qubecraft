import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_PANEL_NET_MODE||'lan';
const relay=process.env.QC_PANEL_NET_RELAY||'';
const three=process.env.QC_PANEL_NET_THREE_FILE?await readFile(process.env.QC_PANEL_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-panel-audio-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_DRIP_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-panel-audio-lan-'));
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

 const host=await page(),guest=await page();
 const open=(handle,nick,hosting,code='')=>handle("qc15ShowNet();qc15SetMode("+JSON.stringify(mode)+");qc15Nick.value="+JSON.stringify(nick)+";qc15Code.value="+JSON.stringify(code)+";qc15Direct.value=location.host;qc15PrivateUrl.value=location.origin.replace('http','ws');qc15RelayUrl.value="+JSON.stringify(relay)+"||location.origin.replace('http','ws');void qc15ConnectUI("+hosting+")");
 await host(async()=>await start(true,null,47402,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',structures:false}));
 await open(host,'Trap host',true);
 await poll(()=>host('worldLoaded && qc15Room?.ready'));
 await open(guest,'Trap guest',false,await host('qc15Room.code'));
 await poll(()=>guest('worldLoaded && qc15Room?.ready'));
 await poll(()=>host("qc15Room.accounts.size===1"));
 for(const client of [host,guest])await client("window.panelSounds=[];const panelOrigSfx=sfx;sfx=(...args)=>{if(/^(wood|iron)-(open|close)$/.test(args[0]))panelSounds.push(args[0]);return panelOrigSfx(...args)};");
 const p=await host(()=>{
  const x=63,y=32,z=63,types=[QC_END_DOOR,QC_RS_IRON_DOOR,QC_END_HATCH,QC_RS_IRON_HATCH],rows=[];
  Object.assign(P,{x:x+.5,y,z:z+3.5});
  const account=[...qc15Room.accounts.values()][0];account.p=[x+.5,y,z+3.5,0,0];
  qc15Send({type:'move',to:account.netId,data:account.p});
  for(const [i,id] of types.entries()){
   const pos=[x+i*3,y,z],form=QC_PANEL_FORMS.get(id);
   setBlock(pos[0],y-1,z,3);setBlock(...pos,id);
   if(form.door)setBlock(pos[0],y+1,z,id+4);
   rows.push(pos);
  }
  return rows;
 });
 await poll(()=>guest('Math.abs(P.x-63.5)<1&&get(63,32,63)===QC_END_DOOR'));
 const points=JSON.stringify(p);
 const toggle=(open)=>host('('+((p,open)=>{
  for(const [x,y,z] of p)setBlock(x+1,y,z,open?QC_REDSTONE_BLOCK:0);
  for(let i=0;i<6;i++)qcRedstoneTick(.05);
 }).toString()+')('+points+','+open+')');
 await host('qcPanelToggle('+JSON.stringify(p[0])+',QC_END_DOOR);qcPanelToggle('+JSON.stringify(p[0])+',QC_END_DOOR+8)');
 assert.deepEqual(await host('panelSounds'),[]);
 await toggle(true);
 await poll(()=>guest("panelSounds.length===4"));
 await toggle(false);
 await poll(()=>guest("panelSounds.length===8"));
 const expected=['iron-close','iron-close','iron-open','iron-open','wood-close','wood-close','wood-open','wood-open'];
 for(const client of [host,guest])assert.deepEqual((await client('panelSounds')).sort(),expected);
 await host('panelSounds.length=0;setBlock(67,32,63,QC_REDSTONE_BLOCK);qcRSReset();qcRedstoneTick(.05);');
 assert.deepEqual(await host('panelSounds'),[]);
 assert.deepEqual(log,[]);
 console.log('PASS each wood/iron door or hatch emits one open/close sound on both LAN clients; manual and restore do not replay redstone sound');
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
