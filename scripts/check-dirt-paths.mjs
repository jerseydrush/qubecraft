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
game.server.on('request',(req,res)=>req.url==='/?path-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?path-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-paths-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Path fixture timed out: '+log.join('\n'));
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
 await cdp('Page.navigate',{url},sessionId);
 await poll(()=>run('typeof qcDirtPathSoils!=="undefined"&&typeof qc15CraftRecipe==="function"'));
 const report=await run(`(async()=>{
  const check=(ok,why)=>{if(!ok)throw Error(why)};
  const near=(a,b)=>Math.abs(a-b)<1e-6;
  await start(true,null,811,'survival',{type:'flat',structures:false});
  show(true);cfg.captureMouse=false;cfg.snd=false;qcTickFrozen=false;
  const y=71,p=[12,y,12],nearArea=()=>{for(let x=10;x<=20;x++)for(let z=10;z<=17;z++)for(let h=y;h<=y+4;h++)setBlock(x,h,z,0,true)};
  nearArea();
  P.inv={};qcInvWear={};hotbar.fill(0);activeSlot=0;qcLoadStacks({});
  giveToHotbar(2,2);giveToHotbar(64,2);
  const i=RECIPES.findIndex(r=>r.out===QC_COARSE_DIRT&&r.req.some(([id])=>id===64));
  check(i>=0,'coarse dirt recipe exists');qc15CraftRecipe(i,0);
  check(P.inv[QC_COARSE_DIRT]===4&&!P.inv[2]&&!P.inv[64],'2 Dirt and 2 Gravel make 4 coarse dirt');
  const shovel=QC_TOOL_IDS.shovel[2];giveToHotbar(shovel,1);qcSetHotStack(0,shovel,0);activeSlot=0;
  const pose=()=>Object.assign(P,{x:12.52,y:y+.1,z:15.9,vx:0,vy:0,vz:0,yaw:0,pitch:-.32,fly:false,hp:20});
  const wear=()=>qcWearValue(shovel,qcInvWear[shovel]?.[0]);
  const local=()=>get(...p);
  const soils=[1,2,106,229,235,QC_ROOTED_DIRT,QC_COARSE_DIRT];
  for(const soil of soils){setBlock(...p,soil,true);pose();check(get(...ray().c)===soil,'aimed at soil '+soil);const old=wear();
   check(act(true,false)&&local()===QC_DIRT_PATH&&wear()===old-1,'shovel makes dirt path and consumes exactly one wear from '+soil);
  }
  setBlock(...p,2,true);setBlock(p[0],p[1]+1,p[2],3,true);pose();const covered=wear();
  check(!qcShovelPackPath(shovel,p,2)&&local()===2&&wear()===covered,'covered soil is not packed or charged');
  setBlock(p[0],p[1]+1,p[2],0,true);setBlock(...p,3,true);
  check(!qcShovelPackPath(shovel,p,3)&&local()===3,'stone cannot be turned into dirt path');
  check(!qcShovelPackPath(QC_TOOL_IDS.axe[2],p,2),'axe cannot flatten dirt');
  gameMode='creative';setBlock(...p,2,true);pose();
  check(act(true,false)&&local()===QC_DIRT_PATH&&wear()===covered,'Creative packs dirt without wear');
  check(boxes(...p,QC_DIRT_PATH)[0][4]===15&&SHAPED.has(QC_DIRT_PATH),'path is shaped at 15/16');
  const rows=qcBuildMeshRows(0,0,null,false,true,new Map([[p[0]*C+p[2],[y]]]),true,false,y,y+1);
  let row=rows.next();while(!row.done)row=rows.next();
  const heights=row.value.flatMap(batch=>batch.p.filter((_,i)=>i%3===1));
  check(heights.length>0&&near(Math.max(...heights),y+15/16)&&near(Math.min(...heights),y),'chunk mesh renders path precisely 15/16 high');
  setBlock(12,y,11,3,true);Object.assign(P,{x:12.5,y:y+.97-eyeOffset,z:13.9,pitch:0,yaw:0});
  check(ray()?.c.join(',')===[12,y,11].join(','),'ray passes through the empty upper sixteenth');
  setBlock(12,y,11,0,true);
  gameMode='survival';pose();let before=drops.length;act(false,true);
  check(drops.slice(before).some(d=>d.id===2)&&!drops.slice(before).some(d=>d.id===QC_DIRT_PATH),'plain shovel returns dirt');
  setBlock(...p,QC_DIRT_PATH,true);pose();qcInvWear[shovel]=[{r:wear(),e:{silk:1}}];
  before=drops.length;act(false,true);
  check(drops.slice(before).some(d=>d.id===QC_DIRT_PATH)&&!drops.slice(before).some(d=>d.id===2),'Silk Touch returns path');
  gameMode='creative';setBlock(...p,QC_DIRT_PATH,true);pose();before=drops.length;act(false,true);
  check(drops.length===before,'Creative path break has no item drops');
  gameMode='survival';nearArea();for(let x=11;x<=19;x++)setBlock(x,y,12,x>=13&&x<=15?QC_DIRT_PATH:3,true);
  Object.assign(P,{x:12.3,y:y+1,z:12.5,hp:20,yaw:0,pitch:0,ground:true,vy:0,vx:0,vz:0,fly:false,fallPeak:null});
  let minY=Infinity,maxY=-Infinity,peakVy=-Infinity,onPath=false,backOnFull=false;
  joy.x=1;try{for(let j=0;j<150&&P.x<17.5;j++){physics(1/60);
   minY=Math.min(minY,P.y);maxY=Math.max(maxY,P.y);peakVy=Math.max(peakVy,P.vy);
   if(P.x>13.5&&P.x<15&&near(P.y,y+15/16)&&P.ground&&P.vy===0)onPath=true;
   if(P.x>16.35&&near(P.y,y+1)&&P.ground&&P.vy===0)backOnFull=true;
  }}finally{joy.x=0}
  check(P.x>=17.5&&onPath&&backOnFull&&near(minY,y+15/16)&&near(maxY,y+1)&&peakVy<=0&&P.hp===20,'real movement over both edges without bounce '+JSON.stringify({x:P.x,minY,maxY,peakVy,onPath,backOnFull}));
  const palettes={};
  const enter=(biome,saved=null)=>start(true,saved,41853,'creative',{type:'biome',biome,structures:true,allowCheats:true});
  const street=()=>{const village=qcVillageSites[0];check(village,'village generated');const [x,h,z]=village.center;return get(x,h-1,z+5)};
  for(const [biome,material] of [['Plains',QC_DIRT_PATH],['Desert',QC_SMOOTH_SANDSTONE],['Taiga',64],['Winter',64],['Jungle',QC_DIRT_PATH]]){
   await enter(biome);check(generatorVersion===QC_CURRENT_GENERATOR&&generatorVersion>=QC_VILLAGE_PATH_GENERATOR,'new generator includes the village path revision');
   check(street()===material,'village '+biome+' actual street block ID: '+street());palettes[biome]=street();
   if(biome==='Jungle'){
    const village=qcVillageSites[0],house=village.houses[0],entry=house.home[2]<village.center[2]?1:-1;
    const [x,h,z]=[house.home[0]+1,house.home[1],house.home[2]+entry];
    check(get(x-3,h,z-3)===100&&get(x-3,h+2,z-1)===101&&canonical(get(x,h,z+entry*3))===113,'Jungle village house uses Jungle logs, planks, doors');
   }
  }
  let saved=worldPayload();await enter('Jungle',saved);check(street()===QC_DIRT_PATH&&generatorVersion===QC_CURRENT_GENERATOR,'new generation survives reload');
  for(const [biome,material] of [['Plains',64],['Desert',QC_SANDSTONE]]){
   await enter(biome);saved={...worldPayload(),generatorVersion:23};
   await enter(biome,saved);check(generatorVersion===23&&street()===material,'v23 keeps its '+biome+' street');
  }
  return {palettes,minY,maxY,peakVy};
 })()`);
 console.log('PASS coarse dirt craft, shovel path placement and durability, ray, Silk Touch and Creative drops, no walking bounce, village palettes and legacy save',report);
 assert.deepEqual(log,[]);

}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}