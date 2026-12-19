import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:false});await game.ready;
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const root=await mkdtemp(join(tmpdir(),'qubecraft-commands-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const proc=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,
 '--disable-background-timer-throttling','--disable-renderer-backgrounding','--no-first-run','--no-default-browser-check',
 '--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox','about:blank'],{windowsHide:true,stdio:'ignore'});
const errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=45000){
 let last;const deadline=Date.now()+ms;
 do{try{const v=await fn();if(v)return v}catch(e){last=e}await sleep(100)}while(Date.now()<deadline);
 throw last||new Error('Timed out '+errors.join('\n'));
}
let ws;
try{
 const [port,path]=(await until(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);await once(ws,'open');
 let id=0;const pending=new Map();
 const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const key=++id;pending.set(key,{resolve,reject});ws.send(JSON.stringify({id:key,method,params,sessionId}));
 });
 ws.on('message',raw=>{
  const m=JSON.parse(raw);if(m.id){const request=pending.get(m.id);if(request){pending.delete(m.id);if(m.error)request.reject(Error(m.error.message));else request.resolve(m.result)}}
  else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.description||a.value).join(' '));
 });
 const {targetId}=await call('Target.createTarget',{url:'about:blank'});
 const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
 await call('Runtime.enable',{},sessionId);await call('Page.navigate',{url:base},sessionId);
 const run=async expression=>{
  const answer=await call('Runtime.evaluate',{expression:typeof expression==='function'?'('+expression.toString()+')()':expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
  if(answer.exceptionDetails)throw Error(answer.exceptionDetails.exception?.description||answer.exceptionDetails.text);
  return answer.result.value;
 };
 await until(()=>run('typeof qc15NetTick==="function" && !!document.getElementById("qc-language-screen")'));
 const point=await run(()=>{const r=document.getElementById('worlds-btn').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});
 await call('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1},sessionId);
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1},sessionId);
 await until(()=>run("!document.querySelector('#qc-profile-screen').classList.contains('hide')"));
 assert(await run(()=>{qcProfileField.value='Jersey_Test';qcProfileClose(true);return qcProfileName()==='Jersey_Test'&&!document.querySelector('#worlds').classList.contains('hide')}));
 assert(await run(()=>{document.querySelector('#worlds').classList.add('hide');document.querySelector('#menu').classList.remove('hide');qcLanguageMenuButton.click();const choice=document.querySelector('#qc-language-screen select');choice.value='ru';choice.dispatchEvent(new Event('change'));const set=cfg.lang==='ru';choice.value='en';choice.dispatchEvent(new Event('change'));document.querySelector('#qc-language-screen button').click();return set&&cfg.lang==='en'}));
 console.log('PASS first-use nickname, profile persistence and standalone language menu');
 assert(await run("qcEnterWorld([true,null,4861,'creative',{type:'flat',structures:false,biome:'Plains',difficulty:'normal',allowCheats:true}],'overworld').then(ok=>{if(ok){show(true);hasStarted=true;save()}return ok;})"));
 assert(await run(()=>{qcProfileSave('Jersey_Test');runCmd('hello');return qcChatLog.some(x=>x==='<Jersey_Test> hello')}));
 assert.equal(await run("runCmd('/give @s dirt 6');P.inv[2]"),6);
 assert.deepEqual(await run("runCmd('/time set noon');runCmd('/time add 100');runCmd('/time query daytime');[qcWorldTick(),qcChatLog.at(-1)]"),[6100,'daytime = 6100']);
 assert(await run(()=>{const p=findDrySpawn();const x=Math.floor(p[0])+2,y=p[1],z=Math.floor(p[2]);runCmd('/teleport '+(x+.5)+' '+y+' '+(z+.5));return Math.abs(P.x-x-.5)<.05}));
 assert(await run(()=>{const x=Math.floor(P.x)+2,y=Math.floor(P.y),z=Math.floor(P.z);runCmd('/setblock '+x+' '+y+' '+z+' stone');if(get(x,y,z)!==3)return false;runCmd('/fill '+x+' '+y+' '+z+' '+(x+2)+' '+y+' '+z+' dirt');return qcCommandJobs.length===1}));
 await until(()=>run('qcCommandJobs.length===0'));
 assert.equal(await run(()=>{const x=Math.floor(P.x)+2,y=Math.floor(P.y),z=Math.floor(P.z);return [0,1,2].filter(d=>get(x+d,y,z)===2).length}),3);
 assert(await run("runCmd('/gamemode adventure');qcCurrentMode()==='adventure' && gameMode==='survival' && worldPayload().mode==='adventure'"));
 assert(await run("worldConfig.allowCheats=false;runCmd('/gamemode creative');qcCurrentMode()==='adventure'"));
 assert(await run("worldConfig.allowCheats=true;runCmd('/gamemode creative');qcCurrentMode()==='creative'"));
 assert(await run("runCmd('/gamerule pvp true');gamerules.pvp===true"));
 assert(await run("qcExtraCommandChoices('/fill ~ ~ ~ ~ ~ ~ di').includes('/fill ~ ~ ~ ~ ~ ~ dirt') && qcExtraCommandChoices('/gamemode ad')[0]==='/gamemode adventure'"));
 console.log('PASS /teleport, /give, /time, /gamemode, /setblock, /fill, cheats and autocomplete');
 const previous=await run("qc15MeshStats.interactiveCommits");
 assert(await run(()=>{
  const x=Math.floor(P.x),z=Math.floor(P.z),y=Math.floor(P.y);
  P.x=x+.5;P.y=y+2.4;P.z=z+.5;P.yaw=0;P.pitch=-1.55;hotbar[activeSlot]=0;
  setBlock(x,y,z,4);if(get(x,y,z)!==4)return false;
  act(false,true);
  return get(x,y,z)===0&&qc15InteractiveKeys.size>0;
 }));
 await until(()=>run('qc15MeshStats.interactiveCommits>'+previous));
 console.log('PASS immediate solo mutation and interactive priority mesh commit');
 assert.equal(await run("qcProfileName()"),'Jersey_Test');
 assert.deepEqual(errors,[]);
}finally{
 ws?.close();proc.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
