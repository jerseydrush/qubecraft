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
game.server.on('request',(req,res)=>req.url==='/?nugget-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?nugget-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-nuggets-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Nugget fixture timed out: '+log.join('\n'));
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
 await poll(()=>run('typeof qcNameTagNuggets==="function"&&typeof qc15CraftRecipe==="function"'));
 const report=await run(`(async()=>{
  await start(true,null,811,'survival',{type:'flat',structures:false});
  const check=(value,message)=>{if(!value)throw Error(message);};
  const at=[12,28,12],target=(id)=>setBlock(...at,id,true);
  for(let x=10;x<=14;x++)for(let z=11;z<=17;z++)for(let y=28;y<32;y++)setBlock(x,y,z,0,true);
  setBlock(12,27,12,3,true);
  Object.assign(P,{x:12.52,y:28.1,z:15.9,vx:0,vy:0,vz:0,yaw:0,pitch:-.32});
  const i=(id,condition=()=>true)=>RECIPES.findIndex(r=>r.out===id&&condition(r));
  const recipe=(id)=>RECIPES[i(id)];
  const qty=(id)=>P.inv[id]||0;
  const reset=()=>{P.inv={};qcInvWear={};hotbar.fill(0);activeSlot=0;qcLoadStacks({});};
  const make=(id,test=()=>true)=>{const index=i(id,test);check(index>=0,'missing recipe '+id);qc15CraftRecipe(index,0);};
  check(QC_COPPER_NUGGET===13284&&validItem(13284)&&!placeable(13284),'nugget registry');
  reset();giveToHotbar(QC_COPPER_INGOT,1);make(QC_COPPER_NUGGET);
  check(qty(QC_COPPER_NUGGET)===9&&!qty(QC_COPPER_INGOT),'one copper ingot yields nine nuggets');
  target(29);check(get(...ray().c)===29,'crafting table aim');
  make(QC_COPPER_INGOT,r=>r.req[0][0]===QC_COPPER_NUGGET);
  check(qty(QC_COPPER_INGOT)===1&&!qty(QC_COPPER_NUGGET),'nine nuggets make one ingot');
  for(const nugget of [323,QC14_GOLD_NUGGET,QC_COPPER_NUGGET]){
   reset();giveToHotbar(QC_PAPER,1);giveToHotbar(nugget,2);make(481);
   check(qty(481)===1&&!qty(QC_PAPER)&&qty(nugget)===1,'exact host name-tag costs for '+nugget);
  }
  reset();giveToHotbar(QC_PAPER,1);giveToHotbar(QC_COPPER_NUGGET,1);
  openInv(true);const btn=document.querySelector('[data-qc-craft-output="481"]');
  check(btn&&btn.style.opacity==='1','client recognizes copper nugget for Name Tag');
  btn.click();check(qty(481)===1&&!qty(QC_PAPER)&&!qty(QC_COPPER_NUGGET),'client crafted once');
  reset();giveToHotbar(349,1);giveToHotbar(32,2);make(QC_SPYGLASS);check(!qty(QC_SPYGLASS),'gold must not substitute for copper');
  giveToHotbar(QC_COPPER_INGOT,2);make(QC_SPYGLASS);check(qty(QC_SPYGLASS)===1&&qty(32)===2&&!qty(349)&&!qty(QC_COPPER_INGOT),'spyglass actual copper craft');
  reset();giveToHotbar(349,4);make(227);check(qty(227)===1&&!qty(349),'four-shard amethyst block craft');
  const pick=Array.from(QC_TOOL_BY_ID.keys()).find(id=>qcToolType(id,'pick'));
  const harvest=(item,enchantment)=>{
   reset();if(item){
    giveToHotbar(item,1);qcSetHotStack(0,item,0);activeSlot=0;check(qcHandItem(false)===item,"selected actual test pickaxe");
    if(enchantment)qcEnchantCommand(enchantment);
   }
   target(QC_AMETHYST_CLUSTER);
   for(let pitch=-.55;pitch<=-.12;pitch+=.025){P.pitch=pitch;const h=ray();if(h?.c.every((v,i)=>v===at[i]))break;}
   check(ray()?.c.every((v,i)=>v===at[i]),'aimed at actual cluster voxel');
   const before=drops.length,old=Math.random;
   Math.random=()=>.98;
   try{act(false,true);}finally{Math.random=old;}
   check(get(...at)===0,'did not break amethyst');
   return drops.slice(before).map(({id,count})=>[id,count]);
  };
  const results=[harvest(0),harvest(pick),harvest(pick,'fortune 3'),harvest(pick,'silk 1')];
  check(JSON.stringify(results)===JSON.stringify([[[349,2]],[[349,4]],[[349,16]],[[228,1]]]),'real amethyst drops '+JSON.stringify(results));
  const art=id=>{const c=qcMakeItemIcon(id);return c.getContext('2d').getImageData(0,0,c.width,c.height).data;};
  const cup=art(QC_COPPER_NUGGET),iron=art(323);
  check(cup.every((v,n)=>n%4!==3||v===iron[n])&&cup.some((v,n)=>n%4<3&&v!==iron[n]),'same nugget silhouette, bespoke copper colors');
  return {nameTagNuggets:QC_NAME_TAG_NUGGETS,spyglass:recipe(QC_SPYGLASS),amethyst:results};
 })()`);
 console.log('PASS copper nugget registry and recipes; client and host name tag substitutions; spyglass; actual Java-style amethyst drops',report);
 assert.deepEqual(log,[]);

}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}