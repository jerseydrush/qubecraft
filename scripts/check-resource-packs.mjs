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
const tempRoot=resolve(tmpdir()),profile=await mkdtemp(join(tempRoot,'qubecraft-packs-'));
if(dirname(resolve(profile))!==tempRoot||!basename(profile).startsWith('qubecraft-packs-'))throw Error('Invalid test profile location');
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

 const {browserContextId:first}=await send('Target.createBrowserContext');
 const tab=await page(first);
 await poll(()=>tab.run("typeof qc15NetTick==='function'&&!!qcPackDefaultAtlas"));
 const test=await tab.run("(async()=>{\n"+
 " const color=css=>{const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle=css;g.fillRect(0,0,16,16);return c.toDataURL('image/png')};\n"+
 " const pack=(id,blocks,lang={})=>JSON.stringify({format:'qubecraft-resources-2',id,name:id,blocks,lang});\n"+
 " const low=pack('low',{stone:{top:color('#ff0000'),side:color('#0000ff')},carved_pumpkin:{front:color('#ff0000')}},{en:{ui:{opts:'Low'}}});\n"+
 " const high=pack('high',{stone:{top:color('#00ff00')}},{en:{ui:{opts:'High'}}});\n"+
 " const pixel=(id,face)=>{const tile=qcPackOverrideFace(id,face);return tile===undefined?null:Array.from(cx.getImageData(qcAtlasTileX(tile),qcAtlasPixelY(tile),1,1).data)};\n"+
 " const door=()=>Array.from(cx.getImageData(T[60][1]*16+12,9,1,1).data);\n"+
 " const pagePixel=()=>Array.from(cx.getImageData(qcAtlasTileX(qc15LecternPages[0])+5,qcAtlasPixelY(qc15LecternPages[0])+6,1,1).data); const baseline={door:door(),book:pagePixel(),locale:I18N.en.opts}; const baseId=T[3].slice();\n"+
 " const lowOK=await qcLoadPack(low),highOK=await qcLoadPack(high),combined={top:pixel(3,[0,1,0]),side:pixel(3,[1,0,0]),locale:I18N.en.opts,door:door(),book:pagePixel()};\n"+
 " const corrupt=await qcLoadPack(pack('bad',{stone:{top:'invalid'}})),kept=pixel(3,[0,1,0]);\n"+
 " const mono=await qcPackSetWorldProfile(['low']),onlyLow={top:pixel(3,[0,1,0]),locale:I18N.en.opts};\n"+
 " const disabled=await qcPackSetWorldProfile([]),vanilla={face:pixel(3,[0,1,0]),locale:I18N.en.opts,door:door(),book:pagePixel()};\n"+
 " const global=await qcPackSetWorldProfile(null);const payload=await qcPackStorage('read');\n"+
 " const model=qcHeldVoxel(3),uvRows=[];model.traverse(o=>{const uv=o.geometry?.attributes.uv;if(uv)uvRows.push(...Array.from({length:uv.count},(_,k)=>uv.getY(k)))});disposeMesh(model);\n"+
 " return {rows:qcPackCatalog(),lowOK,highOK,combined,corrupt,kept,mono,onlyLow,disabled,vanilla,global,payload:payload?.version,height:atlas.height,terrain:T[3],baseId,baseline,modelUsesBothRows:uvRows.some(y=>y>=1/3&&y<2/3)&&uvRows.some(y=>y>=2/3),error:qcPackLastError};\n"+
 "})()");
 assert.deepEqual(errors,[],String(JSON.stringify(test)));
 assert(test.lowOK&&test.highOK&&test.mono&&test.disabled&&test.global,JSON.stringify(test));
 assert.deepEqual(test.rows.map(x=>x.id),['high','low']);
 assert.deepEqual(test.combined.top,[0,255,0,255]);assert.deepEqual(test.combined.side,[0,0,255,255]);assert.equal(test.combined.locale,'High');
 assert.equal(test.corrupt,false);assert.deepEqual(test.kept,test.combined.top);
 assert.deepEqual(test.onlyLow.top,[255,0,0,255]);assert.equal(test.onlyLow.locale,'Low');
 assert.equal(test.vanilla.face,null);assert.equal(test.vanilla.locale,test.baseline.locale);
 assert.deepEqual(test.vanilla.door,test.baseline.door);assert.deepEqual(test.combined.door,test.baseline.door);
 assert.equal(test.payload,2);assert.equal(test.height,48); assert.deepEqual(test.combined.book,test.baseline.book); assert.deepEqual(test.vanilla.book,test.baseline.book);assert(test.modelUsesBothRows);assert.deepEqual(test.terrain,test.baseId);
 await send('Page.reload',{ignoreCache:true},tab.sessionId);
 await poll(()=>tab.run("typeof qcPackCatalog==='function'&&qcPackCatalog().length===2&&I18N.en.opts==='High'"));
 assert.deepEqual(errors,[]);
 console.log('Resource packs: browser setup, separate built-in and override atlas rows, stack priority, faulty layer rollback, vanilla fallback, isolated doors, preferences and IndexedDB reloaded');
}finally{
 ws?.close();child.kill();await new Promise(resolve=>server.close(resolve));
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:150}).catch(()=>{});
}
