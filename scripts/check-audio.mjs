import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import WebSocket from 'ws';

const base=new URL('../',import.meta.url);
const modules=['synth','foley','music','captions','pack-audio'];
const html=await readFile(new URL('index.html',base),'utf8');
const start=html.indexOf('/* WebAudio synthesizer + gentle ambient */'),end=html.indexOf('/* Procedural 16x16 texture atlas */',start);
const page=start>=0&&end>start?html.slice(0,start)+'</script>'+modules.map(m=>'<script src="src/audio/'+m+'.js"></script>').join('')+'<script>'+html.slice(end):html;
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(page);return}
  const safe=/^\/(?:src\/[\w./-]+|qc15-(?:network|session)\.js)$/.test(path)&&!path.includes('..');
  if(!safe){res.writeHead(404).end();return}
  const file=await readFile(new URL(path.slice(1),base));
  const type=path.endsWith('.css')?'text/css':'text/javascript';
  res.setHeader('Content-Type',type+'; charset=utf-8');res.end(file);
 }catch{res.writeHead(404).end()}
});
const pause=(ms)=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=15000){
 const expires=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(60)}while(Date.now()<expires);
 throw error||Error('Timed out');
}
const profile=await mkdtemp(join(tmpdir(),'qc-audio154-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
let browser,devtools;
try{
 server.listen(0,'127.0.0.1');await once(server,'listening');
 browser=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
 const [port,path]=(await until(()=>readFile(join(profile,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 devtools=new WebSocket('ws://127.0.0.1:'+port+path);await once(devtools,'open');
 let id=0;const pending=new Map(),errors=[];
 devtools.on('message',raw=>{
  const packet=JSON.parse(raw);
  if(packet.id){const p=pending.get(packet.id);pending.delete(packet.id);if(p)(packet.error?p.reject(packet.error):p.resolve(packet.result))}
  else if(packet.method==='Runtime.exceptionThrown')errors.push(packet.params.exceptionDetails.exception?.description||packet.params.exceptionDetails.text)
 });
 const send=(method,params,sessionId)=>new Promise((resolve,reject)=>{
  const key=++id;pending.set(key,{resolve,reject});devtools.send(JSON.stringify({id:key,method,params,sessionId}));
 });
 const {targetId}=await send('Target.createTarget',{url:'about:blank'});
 const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
 const call=(m,p)=>send(m,p,sessionId),run=async(expression)=>{
  const out=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
  if(out.exceptionDetails)throw Error(out.exceptionDetails.exception?.description||out.exceptionDetails.text);
  return out.result.value;
 };
 await call('Runtime.enable',{});
 await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
 await until(()=>run("typeof qc15NetTick==='function' && typeof qcFoleySpatial!=='undefined' && !!qcFoleySpatial"),30000).catch(async error=>{console.error('Audio startup:',errors,await run('document.body.innerText.slice(0,1000)'));throw error});
 assert.equal(await run('Boolean(audio||noise||qcAudio.voices)'),false);
 await run("dispatchEvent(new KeyboardEvent('keydown',{key:'a'}));qcStartSound();sfx('click')");
 assert.equal(await run('Boolean(audio||noise||qcAudio.voices)'),false);
 await call('Input.dispatchMouseEvent',{type:'mousePressed',x:7,y:7,button:'left',clickCount:1});
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:7,y:7,button:'left',clickCount:1});
 await until(()=>run("audio?.state==='running'&&qcAudio.voices.length===2"));
 assert.equal(await run("!!qcNoiseBuffer()&&qcPackAudioKeys().includes('fluid-pearl')"),true);
 assert.deepEqual(await run("qcPackDecodeAudio({click:qcPackAudioExample()}).then(a=>[...a.keys()])"),['click']);
 const chew=await run(`(async()=>{
  const rate=22050,c=new OfflineAudioContext(1,4410,rate),node=c.createBufferSource();
  node.buffer=qcBakeEatCrunch(c);node.connect(c.destination);node.start();
  const row=(await c.startRendering()).getChannelData(0);
  const rms=(a,b)=>Math.sqrt(row.slice(a*rate,b*rate).reduce((q,v,_,arr)=>q+v*v/arr.length,0));
  return [rms(0,.03),rms(.035,.065),rms(.075,.12),rms(.16,.19)];
 })()`);
 assert(chew[0]>.012&&chew[1]>.01&&chew[2]>.005&&chew[3]===0,JSON.stringify(chew));
 assert.deepEqual(errors,[]);
 console.log('PASS staged audio fragments, silence before trusted input, lazy synth/noise and valid embedded pack');
}finally{
 devtools?.close();browser?.kill();server.close();server.closeAllConnections?.();
 await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
