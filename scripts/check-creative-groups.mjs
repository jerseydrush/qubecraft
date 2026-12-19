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
  if(!await qcEnterWorld([true,null,63,'creative',{type:'flat',structures:false,allowCheats:true}],'overworld'))throw Error('world');
  show(true);gameMode='creative';cfg.lang='en';
  const groups=qcCreativeInventoryGroups(),ids=groups.flatMap(g=>g[3]),labels=new Map(groups.flatMap(g=>g[3].map(id=>[id,g[0]])));
  const check=(group,all)=>{
   for(const id of all)if(labels.get(id)!==group)throw Error((tr().items[id]||id)+' found in '+labels.get(id)+', expected '+group);
  };
  check('Music & lighting',Object.keys(QC_SONGS).map(Number));
  check('Doors & trapdoors',[...DOOR_CLOSED,QC_RS_IRON_DOOR,QC_RS_IRON_HATCH,...QC_HATCH_ITEMS]);
  check('Materials',[QC_RS_QUARTZ,323,QC14_GOLD_NUGGET,...(typeof QC_COPPER_NUGGET==='number'?[QC_COPPER_NUGGET]:[])]);
  check('Transport',[...QC_CART_TYPES,...QC_BOAT_TYPES.keys(),QC_HOPPER]);
  check('Fishing',[QC_ROD]);
  check('Wool & dyes',[QC_MAGENTA_DYE,QC_MAGENTA_WOOL,46]);
  check('Weapons',[...QC16_TIPPED.keys(),QC_TRIDENT]);
  check('Vines',[103,QC_BERRY_VINE]);
  check('Plants',[240,241]);
  check('Workstations',[29,30,QC15_SMOKER,QC15_BLAST_FURNACE,QC16_SMITH,QC16_FLETCH,QC16_CARTO,QC_STONECUTTER,QC_GRINDSTONE,QC_LOOM]);
  check('Chests',[QC_BARREL,QC_CHEST,QC_ENDER_CHEST,...(typeof QC_TRAPPED_CHEST==='number'?[QC_TRAPPED_CHEST]:[])]);
  const queries=[['White Disc','Music & lighting',QC_GHAST_DISC],['Незерский кварц','Materials',QC_RS_QUARTZ],['Iron Nugget','Materials',323],['Magenta Dye','Wool & dyes',QC_MAGENTA_DYE]];
  openInv(false,false);
  for(const [query,group,id] of queries){
   $('inv-search').value=query;openInv(false);
   const node=$('inv-grid').querySelector('[data-qc-inv-item="'+id+'"]');
   if(!node)throw Error('Search lost '+query);
   let head=node.previousElementSibling;while(head&&!head.classList.contains('inv-heading'))head=head.previousElementSibling;
   if(head?.textContent!==group)throw Error('Search heading for '+query+' is '+head?.textContent);
  }
  return {groups:groups.length,count:ids.length,duplicates:ids.length-new Set(ids).size,invalid:ids.filter(id=>!validItem(id)).length};
 });
 assert.equal(result.duplicates,0);assert.equal(result.invalid,0);assert(result.count>700);
 assert.deepEqual(log,[]);
 console.log('PASS actual creative catalogue groups, all unique/valid, music/blocks/Tools/transport and language search',result);
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
