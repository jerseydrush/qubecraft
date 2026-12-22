import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_LOCALIZATION_NET_MODE||'lan';
const relay=process.env.QC_LOCALIZATION_NET_RELAY||'';
const three=process.env.QC_LOCALIZATION_NET_THREE_FILE?await readFile(process.env.QC_LOCALIZATION_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-localization-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_LOCALIZATION_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-localization-chrome-'));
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
 const result=await run(async()=>{
  function snapshot(){
   return [...document.querySelectorAll('body *')].filter(e=>!e.closest('script,style,svg,canvas,#inv-grid,#craft-grid')).flatMap((e,i)=>{
    let t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).filter(Boolean).join(' ');
    const rec=[['text',t],...['title','aria-label','placeholder','alt'].map(a=>[a,e.getAttribute(a)])].filter(([,v])=>v&&/[a-zA-Z]/.test(v));
    return rec.map(([a,v])=>[e.id||e.tagName+'#'+i,a,v]);
   });
  }
  const langs=['en','ru','uk','es'], snapshots={};
  for(const lang of langs){cfg.lang=lang;applyLang();snapshots[lang]=snapshot()}
  const diff={};
  for(const lang of langs.slice(1)){
   const other=new Map(snapshots[lang].map(([id,a,v])=>[id+'|'+a,v]));
   diff[lang]=snapshots.en.filter(([id,a,v])=>v===other.get(id+'|'+a));
  }
  const catalog=[...new Set([...qcCreativeInventoryGroups(true).flatMap(g=>g[3]),...RECIPES.flatMap(r=>[r.out,...r.req.map(([id])=>id)]),...Object.keys(I18N.en.items).map(Number)])].filter(validItem);
  const missing={};
  for(const lang of langs.slice(1))missing[lang]=catalog.filter(id=>!I18N[lang].items[id]||lang==='es'&&!Object.hasOwn(I18N.es.items,id)||lang!=='es'&&!/[\u0400-\u04ff]/.test(I18N[lang].items[id])).map(id=>[id,I18N.en.items[id],I18N[lang].items[id]||null]);
  const ensure=(ok,label)=>{if(!ok)throw Error(label)};
  const expected={ru:['Мультиплеер','Код комнаты','Лук','Стрела','Пробел','Биом','Проверка сервера…'],uk:['Багатокористувацька гра','Код кімнати','Лук','Стріла','Пробіл','Біом','Перевірка сервера…'],es:['Multijugador','Código de sala','Arco','Flecha','Espacio','Bioma','Comprobando servidor…']};
  ensure(await qcEnterWorld([true,null,20262,'creative',{type:'flat',structures:false,allowCheats:true}],'overworld'),'world load failed');
  show(true);hasStarted=true;$('btn-f3').click();
  for(const lang of langs.slice(1)){
   cfg.lang=lang;applyLang();
   const [multi,room,bow,arrow,space,biome,checking]=expected[lang];
   ensure($('qc15-multiplayer-menu').textContent===multi,lang+' multiplayer button');
   ensure(qc15Code.closest('label').querySelector('span').textContent===room,lang+' room code');
   ensure(qc15Text('Checking server…','Проверка сервера…')===checking,lang+' status');
   ensure(qc15NetError()!=='No connection. Check the server, address and network.',lang+' error');
   ensure(qc15I18n.every(([el,en])=>el.textContent!=='undefined'&&el.textContent.length),lang+' all network labels');
   ensure($('qc-key-list').querySelector('[data-action="jump"]').textContent.includes(space),lang+' keyboard labels');
   cfg.touchButtonText=true;qcUpdateTouchButtonStyle();
   ensure($('jump').textContent===tr().jump&&$('place').textContent===tr().plc,lang+' touch text buttons');
   ensure(I18N[lang].items[92]===bow&&I18N[lang].items[93]===arrow,lang+' bow and arrow');
   openInv(false,false);$('inv-search').value=bow;$('inv-search').dispatchEvent(new Event('input'));
   ensure(!!document.querySelector('#inv-grid [data-qc-inv-item="92"]'),lang+' search bow in creative');
   openInv(true,false);$('craft-search').value=bow;$('craft-search').dispatchEvent(new Event('input'));
   ensure(document.querySelector('#craft-grid [data-qc-craft-output="92"]:not(.hide)')?.textContent.includes(bow),lang+' recipe search');
   qcCloseInventory(false);playing=true;
   await new Promise(r=>setTimeout(r,150));
   ensure($('f3').textContent.includes(biome+': '+qcDebugText('Plains')),lang+' localized F3 biome: '+$('f3').textContent);
  }
  $('btn-f3').click();
  return {catalog:catalog.length,missing,diff};
 });
 for(const [lang,missing] of Object.entries(result.missing))assert.deepEqual(missing,[],lang+' untranslated item names');
 for(const [lang,rows] of Object.entries(result.diff)){
  // Allow shared technical tokens, real names, hotkeys, command syntax, and words identical in Spanish.
  const allowed=/^(?:Qubecraft|QUBECRAFT|v\d+(?:\.\d+)+|F[135]|GitHub: Qubecraft|@qubecraft|Telegram @qubecraft|English|Español|ABC234|wss:\/\/.*|\d+ px|\/help.*|Chat(?:: T)?|General|Normal|Taiga)$/u;
  const unexpected=rows.filter(([, ,v])=>!allowed.test(v));
  assert.deepEqual(unexpected,[],lang+' unchanged English interface labels');
 }
 assert.deepEqual(log,[]);
 console.log('PASS '+result.catalog+' item names and localized menus, multiplayer, touch controls, shortcuts, recipe search and F3 in Russian, Ukrainian and Spanish.');
} finally {
 ws?.close();child.kill();await game.close();
 const tmp=await realpath(tmpdir());
 for(const candidate of [root,disk].filter(Boolean)){
  const resolved=await realpath(candidate).catch(()=>null);
  if(resolved&&dirname(resolved).toLowerCase()===tmp.toLowerCase()&&/qubecraft-localization-(chrome|disk)-[a-z0-9]+$/i.test(resolved))await rm(resolved,{recursive:true,force:true,maxRetries:8,retryDelay:150});
 }
}
