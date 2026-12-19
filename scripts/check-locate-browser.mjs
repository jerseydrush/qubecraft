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
const root=await mkdtemp(join(tmpdir(),'qubecraft-locate-chrome-'));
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
  const open=(seed,biome,structures=true,dimension='overworld')=>qcEnterWorld([true,null,seed,'creative',{type:'biome',biome,structures,allowCheats:true}],dimension);
  const command=raw=>{const before=data.slice(),p=[P.x,P.y,P.z],diff=JSON.stringify(edits);runCmd(raw);
   return {message:qcChatLog.at(-1),same:before.length===data.length&&before.every((v,i)=>v===data[i])&&p.every((v,i)=>v===[P.x,P.y,P.z][i])&&diff===JSON.stringify(edits)};
  };
  const from=(id)=>qcLocateNearest(qcLocateStructurePoints(id));
  const coordinates=(message,point)=>point&&message.includes('X '+point[0]+', Y '+point[1]+', Z '+point[2]);
  if(!await open(41853,'Plains'))throw Error('Plains fixture load failed');
  const village=from('village'),plains=command('/locate biome plains'),stronghold=from('stronghold'),sift=from('sift');
  const rural=command('/locate structure village'),end=command('/locate end'),dark=command('/locate deep_dark');
  const dungeon=from('treasure_room'),dungeonResult=command('/locate structure dungeon');

  // Check the actual generated houses, not just a synthetic door box.
  const [cx,doorY,cz]=qcVillageSites[0].center;
  const doorways=qcVillageSites[0].houses.map(house=>{
   const x=house.home[0]+1,z=house.home[2],entry=z<cz?1:-1;return {x,y:doorY,z:z+4*entry,entry};
  });
  const legacy=worldPayload();legacy.edits={...legacy.edits};
  const parts=({x,y,z})=>[get(x,y,z),get(x,y+1,z)];
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const aim=({x,y,z,entry},side,height)=>{
   Object.assign(P,{x:x+side,y:y+height-eyeOffset,z:z+.5+2*entry,yaw:entry>0?0:Math.PI,pitch:0});
   return ray()?.c;
  };
  const coords=({x,y,z},half)=>[x,y+half,z];
  const correctDoors=doorways.every((d,i)=>{
   const {x,y,z,entry}=d,plane=entry>0?.88:.12,edge=entry>0?.12:.88;
   const solid=()=>collides(x+.5,y,z+plane);
   const aligned=()=>same(boxes(x,y,z,get(x,y,z)),boxes(x,y+1,z,get(x,y+1,z)));
   for(let half=0;half<2;half++){
    const key=idx(x,y+half,z);
    if(i===0)legacy.edits[key]=half===0?58:72;
    else if(i===1)legacy.edits[key]=0;
    else delete legacy.edits[key]; // An unedited old world used the open generated form.
   }
   if(!same(parts(d),[58,58])||!solid())return false;
   setBlock(x-1,y,z,0,true);setBlock(x+1,y,z,0,true);
   if(!aligned()||!same(aim(d,.5,1.5),coords(d,1))||!act(true,false)||!same(parts(d),[72,72])||solid())return false;
   if(!aligned()||!same(aim(d,edge,.5),coords(d,0))||!act(true,false)||!same(parts(d),[58,58])||!solid())return false;
   return true;
  });
  const saved=worldPayload();
  if(!await qcEnterWorld([true,saved],'overworld'))throw Error('Village reload failed');
  const newDoorState=doorways.every(d=>same(parts(d),[58,58]));
  if(!await qcEnterWorld([true,legacy],'overworld'))throw Error('Legacy village reload failed');
  const oldDoorState=same(parts(doorways[0]),[58,72])&&same(parts(doorways[1]),[0,0])&&
   doorways.slice(2).every(d=>same(parts(d),[72,72]));
  const alignedLegacyHalf=same(aim(doorways[0],.5,.5),coords(doorways[0],0))&&
   act(true,false)&&same(parts(doorways[0]),[72,72]);
  const d=doorways[2],edge=d.entry>0?.12:.88;
  const breakAimed=same(aim(d,edge,1.5),coords(d,1));if(breakAimed)act(false,true);
  const oneBreak=breakAimed&&same(parts(d),[0,0]);
  const villageDoorCheck=correctDoors&&newDoorState&&oldDoorState&&alignedLegacyHalf&&oneBreak;
  if(!await open(68271,'Winter'))throw Error('Winter fixture load failed');
  const igloo=from('igloo'),cold=command('/locate structure minecraft:igloo');
  if(!await open(47402,'Ocean'))throw Error('Ocean fixture load failed');
  const ruin=from('ocean_ruins'),wet=command('/locate structure ocean_ruins'),wrong=command('/locate fortress');
  if(!await qcTravel('nether',false,{command:true})||qcDimension()!=='nether')throw Error('Nether fixture load failed');
  const fort=from('fortress'),bastion=from('bastion'),blaze=command('/locate blaze'),piglin=command('/locate piglin');
  if(!await open(41853,'Plains',false))throw Error('Disabled fixture load failed');
  const disabled=command('/locate structure village');
  return {villageDoorCheck,village:coordinates(rural.message,village),plains:plains.message.includes('Biome plains: X '),
   stronghold:coordinates(end.message,stronghold),sift:coordinates(dark.message,sift),
   dungeon:dungeon?coordinates(dungeonResult.message,dungeon):/No generated structure/u.test(dungeonResult.message),
   igloo:coordinates(cold.message,igloo),ocean:coordinates(wet.message,ruin),wrong:/Search.+Nether/u.test(wrong.message),
   fortress:coordinates(blaze.message,fort),bastion:coordinates(piglin.message,bastion),disabled:/Structures?.+(disabled|off)/iu.test(disabled.message),
   readOnly:[rural,plains,end,dark,dungeonResult,cold,wet,wrong,blaze,piglin,disabled].every(c=>c.same),
   details:{village,stronghold,sift,dungeon,igloo,ruin,fort,bastion,doorChecks:{correctDoors,newDoorState,oldDoorState,alignedLegacyHalf,oneBreak},disabled:disabled.message}};
 });
 console.log(result);
 assert.equal(result.villageDoorCheck,true,'village door regression');
 for(const [name,value] of Object.entries(result))if(name!=='details')assert.equal(value,true,name);
 assert.deepEqual(log,[]);
 console.log('PASS generated village door halves, old saves and /locate without edits');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
