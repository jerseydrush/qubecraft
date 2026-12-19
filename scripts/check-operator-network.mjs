import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_OPERATOR_NET_MODE||'lan';
const relay=process.env.QC_OPERATOR_NET_RELAY||'';
const three=process.env.QC_OPERATOR_NET_THREE_FILE?await readFile(process.env.QC_OPERATOR_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-operator-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_OPERATOR_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-15-'));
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



 const host=await page(),guest=await page();
 const exec=(target,fn,...args)=>target('('+fn.toString()+')('+args.map(JSON.stringify).join(',')+')');
 const open=(handle,nick,hosting,code='')=>exec(handle,(mode,relay,nick,hosting,code)=>{
  qc15ShowNet();qc15SetMode(mode);qc15Nick.value=nick;qc15Code.value=code;qc15Direct.value=location.host;
  qc15PrivateUrl.value=location.origin.replace('http','ws');qc15RelayUrl.value=relay||location.origin.replace('http','ws');
  void qc15ConnectUI(hosting);
 },mode,relay,nick,hosting,code);
 const ready=handle=>poll(()=>handle('worldLoaded&&qc15Room?.ready'),90000).catch(async error=>{
  console.log(await handle('({loaded:worldLoaded,status:qc15Status.textContent,ready:qc15Room?.ready})'));throw error;
 });
 await host(async()=>await start(true,null,59104,'survival',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}));
 await open(host,'OperatorHost',true);
 await ready(host);
 await open(guest,'OperatorGuest',false,await host('qc15Room.code'));
 await ready(guest);
 await poll(()=>host("qc15Roster.some(p=>p.nick==='OperatorGuest'&&p.ready)"));
 await host("cfg.lang='en'");await guest("cfg.lang='en'");
 const raw=line=>exec(guest,line=>qc15Action('operator-command',{line,operator:true,allowCheats:true,id:'host'}),line);
 const logHas=(handle,pattern)=>exec(handle,pattern=>qcChatLog.some(line=>line.includes(pattern)),pattern);
 const balance=()=>guest('P.inv[31]||0');
 const command=(handle,line)=>exec(handle,line=>runCmd(line),line);
 const modeOf=handle=>handle('qcCurrentMode()');
 const delay=()=>pause(250);
 await raw('/give 31 4');
 await poll(()=>logHas(guest,'Only the host or an operator'));
 assert.equal(await balance(),0);
 await command(guest,'Plain chat works');
 await poll(()=>logHas(host,'<OperatorGuest> Plain chat works'));
 await command(host,'/op OperatorGuest');
 await poll(()=>guest('qc15CanOperate()'));
 await command(guest,'/give 31 2');
 await poll(async()=>await balance()===2);
 assert.equal(await host('P.inv[31]||0'),0);
 await delay();await command(guest,'/setblock 8 35 8 stone');
 await poll(()=>host('get(8,35,8)===3'));
 await poll(()=>guest('get(8,35,8)===3'));
 const oldHost=await host('[P.x,P.z]');
 await delay();await command(guest,'/tp @s 9.5 35 9.5');
 await poll(()=>guest('Math.abs(P.x-9.5)<.1&&Math.abs(P.z-9.5)<.1'));
 assert.deepEqual(await host('[P.x,P.z]'),oldHost);
 console.log('PASS operator block edits sync and self-teleport does not move the host');
 // Existing /give syntax remains self-only. New selectors resolve on the host.
 const dirt=handle=>handle('P.inv[2]||0'),bdHost=await dirt(host),bdGuest=await dirt(guest);
 await command(host,'/give operatorguest dirt 2');
 await poll(async()=>await dirt(guest)===bdGuest+2);
 assert.equal(await dirt(host),bdHost);
 await delay();await command(guest,'/give @a[name="OperatorHost", limit=1] dirt 3');
 await poll(async()=>await dirt(host)===bdHost+3);
 assert.equal(await dirt(guest),bdGuest+2);
 await delay();await command(guest,'/give @p[distance=..1] dirt 4');
 await poll(async()=>await dirt(guest)===bdGuest+6);
 await delay();await command(guest,'/give @r[name=OperatorHost] dirt 1');
 await poll(async()=>await dirt(host)===bdHost+4);
 await delay();await command(guest,'/give @a dirt 1');
 await poll(async()=>await dirt(host)===bdHost+5&&await dirt(guest)===bdGuest+7);
 await delay();await command(guest,'/give @a[limit=0] dirt 50');
 await poll(()=>logHas(guest,'invalid selector'));
 assert.equal(await dirt(host),bdHost+5);
 assert.equal(await dirt(guest),bdGuest+7);
 await delay();await command(guest,'/clear OperatorHost dirt 2');
 await poll(async()=>await dirt(host)===bdHost+3);
 assert.equal(await dirt(guest),bdGuest+7);
 await delay();await command(guest,'/effect give @a[name=OperatorGuest] speed 1 30');
 await poll(()=>guest("qcEffectLevel(P,'speed')===1"));
 assert.equal(await host("qcEffectLevel(P,'speed')"),0);
 await delay();await command(guest,'/effect clear @p speed');
 await poll(()=>guest("!qcEffectLevel(P,'speed')"));
 await command(host,'/tp @a[name=OperatorGuest] 11.5 35 11.5');
 await poll(()=>guest('Math.abs(P.x-11.5)<.15&&Math.abs(P.z-11.5)<.15'));
 assert.deepEqual(await host('[P.x,P.z]'),oldHost);
 const tabs=await host("qcExtraCommandChoices('/give Opera').includes('/give OperatorGuest') && qcExtraCommandChoices('/tp @').includes('/tp @p')");
 assert.equal(tabs,true);
 console.log('PASS host and operator exact nickname, @a/@p/@r, bounded filters, inventory isolation, effect, teleport and Tab suggestions');

 await delay();await raw('/unop OperatorGuest');
 await pause(250);
 assert.equal(await guest('qc15CanOperate()'),true);
 const prior=await guest('qc15Room.id');
 await guest("qc15Room.ws.close(4012,'authenticated operator resume')");
 await poll(()=>guest('qc15Room.ready&&qc15Room.attempt===0&&qc15CanOperate()&&qc15Room.id==='+JSON.stringify(prior)),45000);
 assert.equal(await balance(),2);
 await command(guest,'/gamemode creative');
 await poll(async()=>await modeOf(guest)==='creative');
 assert.equal(await modeOf(host),'survival');
 await delay();await command(guest,'/gamemode spectator');
 await poll(async()=>await modeOf(guest)==='spectator');
 await guest("qc15Action('drop',{all:true})");
 await delay();assert.equal(await balance(),2);
 await command(guest,'/gamemode survival');
 await poll(async()=>await modeOf(guest)==='survival');
 await delay();await command(guest,'/gamemode creative');
 await poll(async()=>await modeOf(guest)==='creative');
 await host("qc15ShowNet();document.getElementById('qc15-room-cheats').click()");
 await poll(()=>guest("worldConfig.allowCheats===false&&!qc15CanOperate()&&qcCurrentMode()==='survival'"));
 await raw('/give 31 4');
 await poll(()=>logHas(guest,'Cheats are disabled'));
 assert.equal(await balance(),2);
 await command(guest,'Chat still works');
 await poll(()=>logHas(host,'<OperatorGuest> Chat still works'));
 await command(host,'/unop OperatorGuest');
 await poll(()=>guest('qc15Room.permission?.operator===false'));
 await host("document.getElementById('qc15-room-cheats').click()");
 await poll(()=>guest('worldConfig.allowCheats===true'));
 await raw('/give 31 4');await delay();
 assert.equal(await balance(),2);
 assert.equal(await guest('qc15CanOperate()'),false);
 assert.deepEqual(log,[]);
 console.log('PASS approved operator /give worked with guest ownership; forged permissions and /unop rejected; authenticated resume retained grant');
 console.log('PASS per-guest creative/spectator/survival; host checkbox off rolled back OP mode and blocked commands; host revoke while off; public chat works');
} finally {
 ws?.terminate();child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
