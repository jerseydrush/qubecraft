import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const standalone=process.env.QC15_TEST_STANDALONE==='1';
const disk=standalone?await mkdtemp(join(tmpdir(),'qubecraft-disk-test-')):null;
const fakePassword='fixture-key-not-for-storage';
const factory=standalone?(await import('../server/standalone.mjs')).createStandaloneServer:createGameServer;
const options=standalone?{lan:false,dataDir:disk,authToken:fakePassword,worldSeed:7654,name:'Qubecraft Fixture'}:{lan:true};
let game=factory(options);await game.ready;
const productionHandler=game.server.listeners('request')[0];
const telegramHtml=(await readFile(new URL('../index.html',import.meta.url),'utf8')).replace('<script src="https://telegram.org/js/telegram-web-app.js"></script>','<script>'+"const calls=[],listeners=new Map();globalThis.testTelegramCalls=calls;\nwindow.Telegram={WebApp:{initData:'fixture=launch',platform:'android',themeParams:{button_color:'#168f65'},colorScheme:'dark',\n safeAreaInset:{top:22,bottom:12,left:7,right:4},contentSafeAreaInset:{top:8,bottom:3,left:6,right:1},\n ready(){calls.push('ready')},expand(){calls.push('expand')},disableVerticalSwipes(){},setHeaderColor(){},setBackgroundColor(){},\n onEvent(name,fn){if(!listeners.has(name))listeners.set(name,[]);listeners.get(name).push(fn)},\n HapticFeedback:{impactOccurred(kind){calls.push('haptic:'+kind)}},openLink(url){calls.push(url)}}};\nwindow.testTGEmit=name=>{for(const f of listeners.get(name)||[])f()};"+'</script>');
game.server.removeListener('request',productionHandler);
game.server.on('request',(req,res)=>{if(req.url==='/?mock-telegram=1'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(telegramHtml)}else productionHandler(req,res)});

game.server.listen(0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state\n'+log.join('\n'));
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
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  else if(process.env.QC15_DEBUG_BROWSER==='1'&&m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')console.error(...m.params.args.map(a=>a.value||a.description));
  else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')log.push(m.params.args.map(a=>a.description||a.value||'').join(' '));
 });
 async function page({telegram=false}={}){
  const {browserContextId}=await cdp('Target.createBrowserContext');
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);
  if(telegram){
   await cdp('Emulation.setDeviceMetricsOverride',{mobile:true,width:390,height:844,deviceScaleFactor:3,screenOrientation:{type:'portraitPrimary',angle:0}},sessionId);
   await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5},sessionId);
  }
  const run=async expression=>{
   if(typeof expression==='function')expression='('+expression.toString()+')()';
   const m=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
   if(m.exceptionDetails)throw Error([m.exceptionDetails.exception?.description||m.exceptionDetails.text,...log].join("\n"));
   return m.result.value;
  };
  await cdp('Page.navigate',{url:telegram?base+'/?mock-telegram=1':base},sessionId);
  await poll(()=>run('typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  run.reload=()=>cdp('Page.reload',{},sessionId);
  run.key=(type,key,code,windowsVirtualKeyCode,autoRepeat=false)=>cdp('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode,autoRepeat},sessionId);
  return run;
 }
 async function checkLanguages(host){
  assert.equal(await host(`(()=>{document.querySelector('#opts').click();return !document.querySelector('#settings').classList.contains('hide')&&!document.querySelector('#settings #lang')})()`),true);
  assert.deepEqual(await host(`(()=>{
   document.querySelector('#back').click();qcLanguageMenuButton.click();
   const select=document.querySelector('#qc-language-screen #lang');
   select.value='ru';select.dispatchEvent(new Event('change',{bubbles:true}));
   return [!qcLanguageScreen.classList.contains('hide'),document.documentElement.lang,load('qc_cfg').lang,document.querySelectorAll('#lang').length];
  })()`),[true,'ru','ru',1]);
  const pageStart=await host('performance.timeOrigin');
  await host.reload();
  await poll(()=>host('performance.timeOrigin!=='+pageStart+' && typeof qc15NetTick==="function" && document.documentElement.lang==="ru"'));
  assert(await host("qcLanguageMenuButton.click();document.querySelector('#qc-language-screen #lang').value==='ru'"));
  assert(await host(`(()=>{const select=document.querySelector('#qc-language-screen #lang');select.value='en';select.dispatchEvent(new Event('change',{bubbles:true}));
   window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return qcLanguageScreen.classList.contains('hide')&&!document.querySelector('#menu').classList.contains('hide')&&document.documentElement.lang==='en'})()`));
  console.log('PASS language is only in its dedicated menu; translation persists after reload and Escape returns to the menu');
 }
 async function checkTelegram(host){
  const mobile=await page({telegram:true});
  assert.deepEqual(await mobile('([qcInTelegram,touch,document.documentElement.style.getPropertyValue("--qc-tg-top"),document.documentElement.style.getPropertyValue("--qc-tg-bottom")])'),[true,true,'30px','15px']);
  await mobile("haptic();document.querySelector('#open-web').click();tg.contentSafeAreaInset.right=14;window.testTGEmit('contentSafeAreaChanged')");
  assert.equal(await mobile('document.documentElement.style.getPropertyValue("--qc-tg-right")'),'18px');
  assert((await mobile('testTelegramCalls')).includes('haptic:light'));
  assert((await mobile('testTelegramCalls')).includes('https://qubecraft.pages.dev/'));
  assert.equal(await host("qcInTelegram || !document.querySelector('#open-web').classList.contains('hide')"),false);
  console.log('PASS Telegram Mini App bridge, touch and changing safe areas (mocked)');
 }

 const host=await page();
 if(process.env.QC15_ONLY_INVENTORY_PAUSE==='1'){
  await host(async()=>{await start(true,null,59104,'creative',{type:'flat',biome:'Plains',difficulty:'peaceful',structures:false});show(true);cfg.captureMouse=true;lock(true)});
  await poll(()=>host('locked()'),5000);
  await host.key('keyDown','e','KeyE',69);await host.key('keyUp','e','KeyE',69);
  await poll(()=>host('qcInventoryOpen()&&!locked()'));
  await host("document.querySelector('#inv-search').value='sand';document.querySelector('#inv-search').focus();globalThis.captureCalls=0;const originalCapture=canvas.requestPointerLock;canvas.requestPointerLock=function(...args){captureCalls++;return originalCapture.apply(this,args)};");
  await host.key('keyDown','Escape','Escape',27);await host.key('keyDown','Escape','Escape',27,true);await host.key('keyUp','Escape','Escape',27);
  const paused="!qcInventoryOpen()&&!playing&&worldLoaded&&!panoramaMenu&&!locked()&&!document.querySelector('#menu').classList.contains('hide')&&!document.querySelector('#to-main').classList.contains('hide')&&document.querySelector('#worlds-btn').classList.contains('hide')";
  assert(await host(paused+'&&captureCalls===0'));
  await host("document.querySelector('#play').click()");await poll(()=>host('playing'));
  await host.key('keyDown','e','KeyE',69);await host.key('keyUp','e','KeyE',69);
  await poll(()=>host('qcInventoryOpen()'));
  await host("document.querySelector('#inv-close').click()");
  assert(await host('!qcInventoryOpen()&&playing&&worldLoaded'));
  assert.deepEqual(log,[]);
  console.log('PASS native pointer-lock release; Escape from focused inventory and repeated key open in-world pause, while the close button resumes play');
 }else if(process.env.QC15_ONLY_TG==='1'){
  await checkLanguages(host);await checkTelegram(host);assert.deepEqual(log,[]);
 }else if(standalone){
  await host(async()=>{qc15ShowNet();qc15SetMode('private');qc15PrivateUrl.value=location.origin.replace('http','ws');await qc15CheckServer()});
  assert.match(await host('qc15ServerInfo.textContent'),/Qubecraft Fixture.*1\.5.*Key required.*7654/);
  console.log('PASS standalone /info metadata');
  const auth=JSON.stringify(fakePassword);
  await host("qc15Nick.value='Host';qc15Auth.value="+auth+";qc15ConnectUI(true)");
  await poll(()=>host('qc15Room?.persistent && qc15Room?.ready && worldLoaded && playing && seed===7654'),45000).catch(async error=>{console.log('Standalone host state:',await host('({seed,worldLoaded,qcWorldLoading,playing,hidden:document.hidden,status:qc15Status.textContent,room:qc15Room&&{persistent:qc15Room.persistent,ready:qc15Room.ready}})'));throw error});
  console.log('PASS standalone host created from WORLD_SEED');
  const code=await host('qc15Room.code');
  const guest=await page();
  await guest("qc15ShowNet();qc15SetMode('private');qc15PrivateUrl.value=location.origin.replace('http','ws');qc15Nick.value='Member';qc15Auth.value="+auth+";qc15Code.value='';void qc15ConnectUI(false)");
  await poll(()=>guest('qc15Room?.ready && worldLoaded && playing && seed===7654'),90000);
  assert.equal(await guest('qc15Room.code'),code);
  console.log('PASS standalone guest joined the only room without a code');
  const id=await guest('qc15Room.id');
  await host("(()=>{P.inv[31]=4;[...qc15Room.accounts.values()][0].inv={32:2};qc15Room.saveAt=Date.now()-1;qc15Autosave()})()");
  await pause(400);await game.flush();
  await host("P.inv[31]=5;qc15Room.ws.close(4012,'same server interruption')");
  await poll(()=>host('qc15Room?.ws?.readyState===1 && qc15Room.ready'),30000);
  assert.equal(await host('P.inv[31]'),5);
  await pause(400);await game.flush();
  await host('P.inv[31]=8');
  const port=game.server.address().port;await game.close();
  game=factory(options);await game.ready;game.server.listen(port,'127.0.0.1');await once(game.server,'listening');
  await poll(()=>host('qc15Room?.ready && P.inv[31]===5'),90000);
  await poll(()=>guest('qc15Room?.ready && qc15Room.id==='+JSON.stringify(id)+' && P.inv[32]===2'),90000);
  assert.equal(await host('qc15Room.code'),code);
  assert.deepEqual(log,[]);
  console.log('PASS authenticated standalone, /info seed, blank code join, disk checkpoint and live recovery after restart');
 }else{
 await host("qc15ShowTab(true)");
 assert.match(await host("qc15Tab.textContent"),/Nobody online/);
 console.log('PASS empty TAB');
 await host("document.querySelector('#worlds-btn').click();document.querySelector('#worlds-create').click();qc15WorldTitle.value='Host Test';document.querySelector('#world-type').value='flat';document.querySelector('#new-go').click()");
 await poll(()=>host("worldLoaded && !qcWorldLoading && playing"));
 assert.equal(await host("worldPayload().v"),'1.6');
 await host("pause();qc15ShowNet();qc15SetMode('lan');qc15Nick.value='Host';qc15Direct.value=location.host;void qc15ConnectUI(true)");
 await poll(()=>host("qc15Room?.ready && qc15Room.code"));
 const code=await host("qc15Room.code");
 const guest=await page();
 await guest("qc15ShowNet();qc15SetMode('lan');qc15Nick.value='Guest';qc15Code.value="+JSON.stringify(code)+";qc15Direct.value=location.host;void qc15ConnectUI(false)");
 await poll(()=>guest("qc15Room?.ready && worldLoaded && playing"));
 await poll(()=>host("qc15Roster.some(x=>x.nick==='Guest'&&x.ready)"));
 await poll(()=>host("qcChatLog.includes('Guest joined the game')"));
 assert.equal(await guest("qcChatLog.some(x=>x.endsWith('joined the game'))"),false);
 const joinColor=await host("getComputedStyle(document.querySelector('#chat-log .qc-chat-presence')).color");
 assert.equal(joinColor,'rgb(255, 227, 106)');
 console.log('PASS LAN join, full snapshot and yellow presence without synthetic initial announcements');
 await host("(()=>{const a=[...qc15Room.accounts.values()][0]; a.inv={31:2};a.invStacks=[[31,[2]]];a.hotbar[0]=31; a.hotStacks=[[31,0]];qc15SendInventory(a.netId||[...qc15Room.accounts.keys()][0],a)})()");
 await poll(()=>guest("P.inv[31]===2"));
 await guest("qc15Action('offhand')");
 await poll(()=>guest("qcOffHand?.[0]===31 && !hotbar[0]"));
 await guest("qc15Action('offhand')");
 await poll(()=>guest("hotbar[0]===31 && !qcOffHand"));
 await guest("qc15Action('drop')");
 await poll(()=>host("([...qc15Room.accounts.values()][0].inv[31]||0)===1 && drops.some(d=>d.id===31)"));
 const id=await guest("qc15Room.id"),seqBefore=await guest("qc15Room.seq");
 await guest("qc15Room.ws.close(4012,'test interruption')");
 await poll(()=>guest("qc15Room?.ready && qc15Room.id==="+JSON.stringify(id)+" && qc15Room.attempt===0"));
 await guest("qc15Send({type:'action',action:'drop',seq:"+seqBefore+",data:{slot:0}})");
 await pause(800);
 assert.equal(await host("[...qc15Room.accounts.values()].reduce((n,a)=>n+(a.inv[31]||0),0)+(P.inv[31]||0)+drops.filter(d=>d.id===31).reduce((n,d)=>n+d.count,0)"),2);
 if(process.env.QC15_CHECK_EXTRA){
  const coords=await host(()=>{const a=[...qc15Room.accounts.values()][0],x=Math.floor(a.p[0]),y=Math.floor(a.p[1]),z=Math.floor(a.p[2])-2;setBlock(x,y,z,QC_CHEST);setBlock(x,y+1,z,0);qcChestAt(idx(x,y,z))[0]=[32,2];return [x,y,z];});
  await poll(()=>guest('get(...'+JSON.stringify(coords)+')===QC_CHEST'));
  await guest(()=>{P.yaw=0;P.pitch=-.42;});
  await pause(250);
  await guest("qc15GuardUse('test')");
  await poll(()=>guest('!!qcChestOpen && qcChestSlotRefs()[0][0][0]?.[0]===32'));
  await guest('qcTakeChest(0,true)');
  await poll(()=>guest('P.inv[32]===2'),7000).catch(async error=>{console.log('Chest state',await host('(()=>{const a=[...qc15Room.accounts.values()][0];return {inv:a.inv,chest:a.chest,items:a.chest&&qcChestAt(idx(...a.chest))[0],accounts:qc15Room.accounts.size}})()'),await guest('({inv:P.inv,slots:qcChestOpen&&qcChestSlotRefs()[0][0][0]})'),log);throw error});
  assert.equal(await host('qcChestAt(idx(...'+JSON.stringify(coords)+'))[0]'),null);
  await guest('qcDepositChest(32,true,0)');
  await poll(()=>guest('!P.inv[32] && qcChestSlotRefs()[0][0][0]?.[1]===2'));
  await guest('qcCloseChest()');
  console.log('PASS authoritative chest take and deposit');
  const cart=await host('(()=>{const p='+JSON.stringify(coords)+';setBlock(p[0],p[1]-1,p[2],3,true);setBlock(...p,QC_RAIL,true);return qcTransportNewLootCart(p,[[89,2]])?.key})()');
  assert(Number.isInteger(cart));await poll(()=>guest('qcTransportCarts.get('+cart+')?.id===QC_CHEST_CART'));
  await guest('(()=>{const c=qcTransportCarts.get('+cart+'),[x,y,z]=c.pos,dx=x-P.x,dz=z-P.z;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(y+.28-P.y-eyeOffset,Math.hypot(dx,dz))})()');
  await pause(250);await guest('qc15GuardUse("test")');
  await poll(()=>guest('qcChestOpen?.cartKey==='+cart+' && qcChestSlotRefs().length===27'));
  await guest('qcTakeChest(0,true)');await poll(()=>guest('P.inv[89]===2'));
  assert.equal(await host('qcTransportCarts.get('+cart+').slots[0]'),null);
  await guest('qcDepositChest(89,true,0)');await poll(()=>guest('!P.inv[89] && qcChestSlotRefs()[0][0][0]?.[1]===2'));
  await guest('qcCloseChest()');
  console.log('PASS live WebSocket chest minecart: host mirror, 27 slots, take and return');
 }
 assert.equal(await host("qcChatLog.filter(x=>x==='Guest joined the game').length"),1);
 assert.equal(await host("qcChatLog.includes('Guest left the game')"),false);
 console.log('PASS off-hand and reconnect conservation, no duplicate presence');
 const slabResult=await host(()=>{const slab=[...SLAB_VARIANTS.values()].find(r=>r.block===4),x=Math.floor(P.x)+3,y=Math.floor(P.y),z=Math.floor(P.z);if(!slab)throw Error('No oak slab');P.x=x+.5;P.y=y+2.4;P.z=z+.5;P.yaw=0;P.pitch=-1.55;P.inv[slab.lower]=1;qcStackList(slab.lower);hotbar[activeSlot]=slab.lower;setBlock(x,y,z,slab.lower);qcPlaceBlock(slab.lower,{c:[x,y,z],prev:[x,y+1,z],hitY:y+.5,dy:-1,dist:3},slab.lower);const merged=qc15DoubleSlabs.get(idx(x,y,z))===slab.lower;hotbar[activeSlot]=0;const amount=()=>drops.filter(d=>d.id===slab.lower).reduce((n,d)=>n+d.count,0),before=amount();act(false,true);return {merged,recovered:amount()-before,empty:get(x,y,z)===0}});
 assert.deepEqual(slabResult,{merged:true,recovered:2,empty:true});console.log('PASS two slabs returned after mining a merged block');
 const sleeper=await page();
 assert.equal(await sleeper("qc15BlockedSocket('ws://127.0.0.1:3000','https:')"),true);
 assert.equal(await sleeper("qc15BlockedSocket('ws://127.0.0.1:3000','http:')"),false);
 await sleeper("qc15ShowNet();qc15SetMode('private');qc15CommonRelay()");
 assert.match(await sleeper("qc15ServerInfo.textContent"),/No common relay is configured/);
 await sleeper("globalThis.QC_OFFICIAL_RELAY=location.origin.replace('http','ws');qc15CommonRelay()");
 assert.equal(await sleeper("qc15PrivateUrl.value"),base.replace('http','ws')+'/ws');
 await sleeper("qc15ShowNet();qc15SetMode('private');qc15Nick.value='Third';qc15PrivateUrl.value=location.origin.replace('http','ws');qc15Auth.value='do-not-persist';qc15Code.value="+JSON.stringify(code)+";void qc15ConnectUI(false)");
 await poll(()=>sleeper("qc15Room?.ready && playing"));
 assert.equal(await sleeper("qc15History()[0].url"),base.replace('http','ws')+'/ws');
 assert.equal(await sleeper("qc15Auth.value"),'');
 assert.equal(await sleeper("JSON.stringify(localStorage).includes('do-not-persist')||JSON.stringify(sessionStorage).includes('do-not-persist')"),false);
 console.log('PASS custom server mode, history, browser transport guard and optional relay preset');
 await poll(()=>host("qc15Roster.filter(x=>x.ready).length===3"));
 await host(()=>{const x=Math.floor(P.x)+2,y=Math.floor(P.y),z=Math.floor(P.z);setBlock(x,y,z,48);setBlock(x,y,z+1,116);worldTime=QC_DAY_TIME*.75;isNight=isRaining=isThunder=true;qc15UseBed([x,y,z],48)});
 await poll(()=>host("isNight&&qc15Sleeping?.network&&qc15Sleeping?.voted"));
 await sleeper("qc15Room.ws.onclose=null;qc15Room.ws.close(4012,'test disconnected during sleep vote')");
 await poll(()=>host("!isNight&&!isRaining&&!isThunder"));
 console.log('PASS real bed and disconnect sleep threshold');
 await sleeper('qc15Close(true)');
 await guest("qc15Close(true)");
 await poll(()=>host("qc15Roster.length===1 && qcChatLog.includes('Guest left the game')"));
 assert.equal(await host("qcChatLog.filter(x=>x==='Guest left the game').length"),1);
 assert.equal(await host("qcChatTones[qcChatLog.lastIndexOf('Guest left the game')]"),'presence');
 console.log('PASS leave notification and yellow chat history');
 await host("qc15Close(true)");
 await host("show(false);document.querySelector('#worlds-btn').click();document.querySelector('#worlds-create').click();qc15WorldTitle.value='Second Test';document.querySelector('#seed-in').value='555';document.querySelector('#new-go').click()");
 await poll(()=>host("worldLoaded && !qcWorldLoading && seed===555"));
 assert.equal(await host("qc15Slots.length"),2);
 const restored=await host("qc15Slots.find(s=>s.name==='Host Test').id");
 await host("show(false);qc15PickSlot("+JSON.stringify(restored)+");document.querySelector('#worlds').classList.add('hide');document.querySelector('#play').click()");
 await poll(()=>host("worldLoaded && !qcWorldLoading && playing && qc15SlotRow().name==='Host Test'"));
 assert.notEqual(await host("seed"),555);
 console.log('PASS separate world slots and reopening');
 if(process.env.QC15_CHECK_TG)await checkTelegram(host);

 assert.deepEqual(log,[]);
 }
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
