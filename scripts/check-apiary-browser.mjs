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
const root=await mkdtemp(join(tmpdir(),'qubecraft-apiary-chrome-'));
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
  const world=[true,null,82912,'survival',{type:'flat',biome:'Plains',structures:false,allowCheats:true}];
  if(!await qcEnterWorld(world,'overworld'))throw Error('Could not load apiary fixture');
  if(typeof qcCampfireLit!=='function'||!Object.hasOwn(T,13200))throw Error('Campfire module and blocks are not registered');
  show(true);
  const x=Math.floor(P.x)+4,y=Math.floor(P.y)+4,z=Math.floor(P.z)+4,pos=[x,y,z],key=idx(...pos),fire=[x,y-3,z],block=[x,y-2,z];
  const normal=13200,out=13201,soul=13202;
  setBlock(x,y-4,z,3,true);setBlock(...pos,567,true);setBlock(...fire,normal,true);
  const bee=qcAddMob('bee',[x+1.6,y+.13,z+2.5]);
  if(!bee)throw Error('Could not spawn apiary test bee');
  bee.hive=key;
  const select=(id,wear)=>{
   hotbar[activeSlot]=id;P.inv[id]=1;
   if(wear!==undefined)qcInvWear[id]=[wear];
   Object.assign(P,{x:x+.5,y:y+.5-eyeOffset,z:z+2.5,yaw:0,pitch:0});
   if(!ray()?.c.every((v,i)=>v===pos[i]))throw Error('Missed the hive');
  };
  const reset=()=>{qcHives.set(key,48);bee.anger=0;};
  const harvest=(fireId,barrier=false)=>{
   setBlock(...fire,fireId,true);setBlock(...block,barrier?3:0,true);reset();select(37,200);
   const before=drops.filter(d=>d.id===QC_HONEYCOMB).reduce((sum,d)=>sum+d.count,0);
   act(true,false);
   return {anger:bee.anger,honey:qcHives.get(key),amount:drops.filter(d=>d.id===QC_HONEYCOMB).reduce((sum,d)=>sum+d.count,0)-before};
  };
  const smoked=harvest(normal),souled=harvest(soul),unlit=harvest(out),blocked=harvest(normal,true);
  setBlock(...block,0,true);
  qcHives.set(key,36);bee.anger=0;select(37,200);act(true,false);
  const immature=qcHives.get(key)===36&&bee.anger===0;
  reset();select(QC_BOTTLE);
  act(true,false);
  const bottle=qcHives.get(key)===0&&bee.anger>0&&P.inv[QC_HONEY_BOTTLE]===1&&!P.inv[QC_BOTTLE];
  const flower=[x+2,y,z+3],pollen=[flower[0]+.5,flower[1]+.62,flower[2]+.5];
  setBlock(flower[0],y-1,flower[2],1,true);setBlock(...flower,44,true);
  function pollination(mode,budget){
   setBlock(...fire,mode,true);
   Object.assign(bee,{x:pollen[0],y:pollen[1],z:pollen[2],anger:0,qcNectar:false,qcBeeMode:'forage',qcPollinating:0,
    qcBeeWait:.1,qcBeePath:[],qcBeeSmokeTime:0,qcBeeFlower:{cell:flower,p:pollen}});
   for(let i=0;i<budget&&!bee.qcNectar;i++)qcFlyBee(bee,.02,10);
   return !!bee.qcNectar;
  }
  isNight=isRaining=false;
  const speedUp=pollination(normal,62)&&!pollination(out,62)&&pollination(out,86);
  qcHives.set(key,0);
  Object.assign(bee,{x:bee.home[0],y:bee.home[1],z:bee.home[2],qcBeeMode:'deliver',qcBeeWait:1,qcBeePath:[]});
  qcFlyBee(bee,.02,10);
  const unchangedNectar=qcHives.get(key)===12;
  const beforeNest=()=>drops.filter(d=>d.id===567).reduce((sum,d)=>sum+d.count,0);
  const beforeHoney=()=>drops.filter(d=>[QC_HONEYCOMB,QC_HONEY_BOTTLE].includes(d.id)).reduce((sum,d)=>sum+d.count,0);
  const axe=[...QC_TOOL_BY_ID].find(([id])=>qcToolType(id,'axe'))?.[0],pick=90;
  const honeyCount=beforeHoney();
  setBlock(...fire,out,true);reset();select(axe,{r:50,e:{silk:1}});
  const silkActive=qcEnchantLevel(axe,'silk')===1;
  const first=beforeNest();act(false,true);
  const silk=silkActive&&get(...pos)===0&&!qcHives.has(key)&&beforeNest()===first+1&&beforeHoney()===honeyCount&&bee.anger===0;
  setBlock(...pos,567,true);const fresh=qcHives.get(key)===0;
  reset();select(pick,{r:120,e:{silk:1}});
  const second=beforeNest();act(false,true);
  const otherTool=get(...pos)===0&&beforeNest()===second&&bee.anger>0;
  setBlock(...pos,567,true);setBlock(...fire,soul,true);
  const saved=structuredClone(worldPayload()),serializedFresh=saved.qcHives?.[key]===0;
  if(!await qcEnterWorld([true,saved],'overworld'))throw Error('Could not reload saved apiary');
  const savedFresh=serializedFresh&&get(...pos)===567&&qcHives.get(key)===0&&get(...fire)===soul&&qcHiveSmoked(pos);
  show(true);
  while(P.inv[QC_HONEYCOMB]>0)qcTakeInvStack(QC_HONEYCOMB,0,qcStackList(QC_HONEYCOMB)[0]);
  giveToHotbar(QC_HONEYCOMB,3);openInv(true,false);
  const craftButton=()=>document.querySelector('#craft-grid [data-qc-craft-output="'+QC_HONEYCOMB_BLOCK+'"]');
  if(!craftButton())throw Error('Honeycomb block recipe was not available in the 2x2 crafting menu');
  craftButton().click();
  const notThree=!P.inv[QC_HONEYCOMB_BLOCK]&&P.inv[QC_HONEYCOMB]===3;
  giveToHotbar(QC_HONEYCOMB,1);openInv(true,false);craftButton().click();
  const combCraft=notThree&&P.inv[QC_HONEYCOMB_BLOCK]===1&&!P.inv[QC_HONEYCOMB]&&placeable(QC_HONEYCOMB_BLOCK);
  const tile=T[QC_HONEYCOMB_BLOCK][0],pixels=cx.getImageData(qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16).data;
  const palette=new Set();for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]===255)palette.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2]);
  const combDecorative=QC_HONEYCOMB_BLOCK!==QC_HONEY_BLOCK&&!qcHoneyMaterial(QC_HONEYCOMB_BLOCK)&&palette.size>=4&&
   !RECIPES.some(r=>r.out===QC_HONEYCOMB&&r.req.some(([id])=>id===QC_HONEYCOMB_BLOCK))&&
   ['en','ru','uk','es'].every(lang=>I18N[lang].items[QC_HONEYCOMB_BLOCK]);
  return {combCraft,combDecorative,smoked,souled,unlit,blocked,immature,bottle,speedUp,unchangedNectar,silk,silkActive,fresh,otherTool,savedFresh};
 });
 console.log(result);
 assert.deepEqual(result.smoked,{anger:0,honey:0,amount:3});
 assert.deepEqual(result.souled,{anger:0,honey:0,amount:3});
 for(const data of [result.unlit,result.blocked]){assert(data.anger>0);assert.equal(data.amount,3);assert.equal(data.honey,0)}
 for(const key of ['immature','bottle','speedUp','unchangedNectar','silk','fresh','otherTool','savedFresh','combCraft','combDecorative'])assert.equal(result[key],true,key);
 assert.deepEqual(log,[]);
 console.log('PASS lit normal/soul smoke, unlit and blocked cases, regular bottle, bee speed, Silk Touch axe and reload');
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
