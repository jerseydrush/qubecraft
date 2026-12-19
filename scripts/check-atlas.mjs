import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join,resolve,dirname,basename} from 'node:path';
import {tmpdir} from 'node:os';
import WebSocket from 'ws';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const index=await readFile(new URL('../index.html',import.meta.url),'utf8');
const inline=[...index.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const TILES=512'));
const html=inline?index.replace(inline[0],'<script src="src/world/atlas-loader.js" data-main="__atlas-fixture.js" data-network="qc15-network.js,qc15-session.js"></script>')
 .replace(/<script src="qc15-(?:network|session)\.js"><\/script>/g,''):index;
const server=createServer(async(req,res)=>{
 const requested=new URL(req.url,'http://localhost'),path=requested.pathname;
 if(path==='/'||path==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(requested.searchParams.has('forceFallback')?html.replace('<head>','<head><script>Object.defineProperty(window,"OffscreenCanvas",{value:undefined,configurable:true});</script>'):html);return}
 if(path==='/__atlas-fixture.js'&&inline){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});res.end(inline[1]);return}
 if(/^\/(?:src\/[a-z0-9_./-]+\.(?:m?js|css)|qc15-(?:network|session)\.js)$/i.test(path)&&!path.includes('..')){
  try{const data=await readFile(new URL('..'+path,import.meta.url));res.writeHead(200,{'Content-Type':path.endsWith('.css')?'text/css':'text/javascript; charset=utf-8'});res.end(data);return}catch{}
 }
 res.writeHead(404).end();
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port;
const tempRoot=resolve(tmpdir()),profile=await mkdtemp(join(tempRoot,'qubecraft-atlas-'));
if(dirname(resolve(profile))!==tempRoot||!basename(profile).startsWith('qubecraft-atlas-'))throw Error('Invalid test profile location');
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--no-first-run','about:blank'],{stdio:'ignore',windowsHide:true});
const poll=async(fn,ms=25000)=>{
 const end=Date.now()+ms;let error;
 while(Date.now()<end){try{const value=await fn();if(value)return value}catch(e){error=e}await wait(60)}
 throw error||Error('Timed out');
};
let ws;
try{
 const [port,wsPath]=(await poll(()=>readFile(join(profile,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+wsPath);await once(ws,'open');
 let seq=0;const pending=new Map(),errors=[];
 ws.on('message',raw=>{
  const message=JSON.parse(raw);
  if(message.id){
   const callbacks=pending.get(message.id);if(!callbacks)return;pending.delete(message.id);
   if(message.error)callbacks.reject(Error(message.error.message));else callbacks.resolve(message.result);
  }else if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.exception?.description||message.params.exceptionDetails.text);
 });
 const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));
 });
 async function page(browserContextId,query=''){
  const {targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
  await send('Runtime.enable',{},sessionId);
  const run=async(expression)=>{
   const data=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},sessionId);
   if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description||data.exceptionDetails.text);
   return data.result.value;
  };
  await send('Page.navigate',{url:url+query},sessionId);
  return {run,sessionId};
 }
 const state=(page)=>poll(()=>page.run("typeof qc15NetTick==='function'&&({engine:QCAtlasBackend,ids:[T[1],T[7],T[88]],colors:[COL[3],COL[265]],rgba:Array.from(cx.getImageData(3*16,0,16,16).data),prepared:typeof QCPreparedAtlas})"));
 const {browserContextId:first}=await send('Target.createBrowserContext');
 const tab=await page(first),worker=await state(tab);
 if(worker.engine!=='worker'){
 const diagnostic=await tab.run(`new Promise(resolve=>{
 try{const w=new Worker('src/world/atlas-worker.js',{type:'module'});const start=performance.now();w.onerror=e=>resolve({error:e.message,file:e.filename,line:e.lineno,backend:QCAtlasBackend});w.onmessage=e=>resolve({ok:QCAtlas.accepts(e.data),time:performance.now()-start,width:e.data.width,height:e.data.height,version:e.data.version,colors:e.data.palette?.colors?.length,glass:e.data.palette?.glassPalette?.length,byteLength:e.data.pixels?.byteLength,backend:QCAtlasBackend});
 w.postMessage({type:'draw',version:QCAtlas.version});setTimeout(()=>resolve({timeout:true,offscreen:typeof OffscreenCanvas}),5000)}catch(e){resolve({error:String(e)})}})`);console.log(diagnostic);
 }
 assert.equal(worker.engine,'worker');
 const cached=await poll(async()=>{
  const rows=await tab.run("new Promise(r=>{const q=indexedDB.open('qc_procedural_assets_v1',1);q.onerror=()=>r(false);q.onsuccess=()=>{const db=q.result, tx=db.transaction('atlas');const request=tx.objectStore('atlas').get('base-atlas');request.onsuccess=()=>{r(QCAtlas.accepts(request.result));db.close()}}})");
  return rows;
 });
 assert.equal(cached,true);
 await send('Page.reload',{ignoreCache:true},tab.sessionId);
 await poll(async()=>{try{return (await state(tab)).engine==='cache'}catch{return false}});
 const {browserContextId:second}=await send('Target.createBrowserContext');
 const compatibility=await page(second,'/?forceFallback=1');
 const canvas=await state(compatibility);
 assert.equal(canvas.engine,'canvas');
 assert.deepEqual(canvas.ids,worker.ids);assert.deepEqual(canvas.rgba,worker.rgba);
 assert.deepEqual(canvas.colors,worker.colors);assert.equal(worker.prepared,'undefined');
 assert.deepEqual(errors,[]);
 console.log('Atlas worker used on first load, versioned IndexedDB cache used on reload, byte-equivalent Canvas fallback and real app boot');
}finally{
 ws?.close();child.kill();await new Promise(resolve=>server.close(resolve));
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:150}).catch(()=>{});
}
