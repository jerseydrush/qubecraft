import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:false}),page=await readFile(new URL('../index.html',import.meta.url),'utf8');
const fixture=page.replace(/<script src="https:\/\/telegram.org\/js\/telegram-web-app.js"><\/script>/,
 '<script>window.Telegram={WebApp:{initData:"fixture=1",platform:"android",safeAreaInset:{top:23,left:6,bottom:15,right:7},contentSafeAreaInset:{top:8,left:0,bottom:0,right:0},onEvent(){},ready(){},expand(){}}};</script>');
const request=game.server.listeners('request')[0];
game.server.removeListener('request',request);
game.server.on('request',(req,res)=>req.url==='/?mineshaft-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?mineshaft-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-mineshafts-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Mineshaft fixture timed out: '+log.join('\n'));
}
try{
 const [port,path]=(await poll(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);await once(ws,'open');
 let i=0;const requests=new Map();
 function cdp(method,params={},sessionId){const id=++i;return new Promise((resolve,reject)=>{requests.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));})}
 ws.on('message',raw=>{
  const m=JSON.parse(raw),waiting=requests.get(m.id);
  if(waiting){requests.delete(m.id);if(m.error)waiting.reject(Error(m.error.message));else waiting.resolve(m.result)}
  else if(m.method==='Runtime.exceptionThrown'){log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);console.error('Chrome',log.at(-1));}
 });
 const {targetInfos}=await cdp('Target.getTargets');
 const {sessionId}=await cdp('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true});
 await cdp('Runtime.enable',{},sessionId);
 async function run(expression){
  const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessionId);
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
  return result.result.value;
 }
 async function viewport(width,height){
  await cdp('Emulation.setDeviceMetricsOverride',{mobile:true,width,height,deviceScaleFactor:1.25,screenOrientation:{type:width>height?'landscapePrimary':'portraitPrimary',angle:width>height?90:0}},sessionId);
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:true},sessionId);
  await pause(220);
 }


 await cdp("Page.navigate",{url},sessionId);
 await poll(()=>run('typeof qcGenerateMineshafts==="function"&&typeof qcTransportNewLootCart==="function"&&typeof qc15NetTick==="function"'));
 const report=await run(`(async()=>{
  const check=(value,message)=>{if(!value)throw Error(message);};
  const cfg={type:'normal',structures:true};
  const starts=[];
  const hash=()=>{let value=2166136261;for(let i=0;i<data.length;i++)value=Math.imul(value^data[i],16777619);return value>>>0;};
  async function fresh(seed,structures=true){await start(true,null,seed,'creative',{...cfg,structures});}
  async function restore(snapshot){await start(false,JSON.parse(JSON.stringify(snapshot)));}
  const snapshot=()=>JSON.parse(JSON.stringify(worldPayload()));
  let activeSeed;
  for(const candidate of [42,777,947531,2027,861,9542,77,1]){
   await fresh(candidate);
   const count=qcLocateStructurePoints('mineshaft').length;
   starts.push([candidate,count]);
   if(count){activeSeed=candidate;break;}
  }
  check(Number.isInteger(activeSeed),'no geometry produced: '+JSON.stringify(starts));
  check(generatorVersion===QC_CURRENT_GENERATOR,'new world generator');
  const points=qcLocateStructurePoints('mineshaft'),center=points[0],terrain=hash();
  const carts=[...qcTransportCarts.values()].filter(c=>c.id===QC_CHEST_CART);
  check(carts.length>=1&&carts.length<=2,'expected 1–2 loot carts');
  check(carts.every(c=>get(...c.p)===QC_RAIL&&get(c.p[0],c.p[1]-1,c.p[2])===4),'chest carts on timber rails');
  const rows=carts.flatMap(c=>c.slots.filter(Boolean));
  check(rows.some(([id])=>id===481)&&rows.some(([id])=>Object.hasOwn(QC_SONGS,id))&&rows.some(([id])=>id===33),'named tag, disc and supplies');
  check(qcLocateCompletions('structure mine').includes('/locate structure mineshaft'),'locator completion');
  const first=snapshot(),firstRows=carts.map(c=>c.slots);
  await restore(first);
  check(hash()===terrain&&JSON.stringify(qcLocateStructurePoints('mineshaft'))===JSON.stringify(points),'deterministic saved geometry');
  check(JSON.stringify([...qcTransportCarts.values()].map(c=>c.slots))===JSON.stringify(firstRows),'cart inventory persists exactly');
  for(const cart of [...qcTransportCarts.values()])qcTransportDropCart(cart,false);
  setBlock(...center,3,true);
  const broken=snapshot();
  await restore(broken);
  check(qcTransportCarts.size===0,'destroyed carts did not reappear');
  check(get(...center)===3,'player edit beats generated rail');
  await fresh(activeSeed,false);
  check(!qcLocateStructurePoints('mineshaft').length&&!qcTransportCarts.size,'structures disabled');
  const legacy={...first,generatorVersion:19,qcTransport:{h:[],c:[]}};
  await restore(legacy);
  check(generatorVersion===19&&!qcLocateStructurePoints('mineshaft').length&&!qcTransportCarts.size,'saved v19 preserved without retro-generation');
  const oldTerrain=hash();
  await restore(legacy);
  check(hash()===oldTerrain,'legacy geometry stable');
  check(qcGeneratorForSave({generatorVersion:18})===18&&qcGeneratorForSave({generatorVersion:17})===17,'old version dispatch');
  let diamonds=0;
  for(let x=5;x<90;x++){const loot=qcMineshaftLoot([x,-8,19],true);if(loot.some(row=>row?.[0]===89))diamonds++;}
  check(diamonds>5&&diamonds<35,'occasional diamonds, not guaranteed');
  return {starts,activeSeed,center,cartCount:carts.length,terrain,oldTerrain,diamonds};
 })()`);
 console.log('PASS deterministic mineshafts, seeded chest-cart loot, save/reload without respawn, structures off, v19 preserved',report);
 assert.deepEqual(log,[]);

}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}