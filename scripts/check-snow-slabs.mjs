import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:false}),page=await readFile(new URL('../index.html',import.meta.url),'utf8');
const fixture=page.replace(/<script src="https:\/\/telegram.org\/js\/telegram-web-app.js"><\/script>/,
 '<script>window.Telegram={WebApp:{initData:"fixture=1",platform:"android",safeAreaInset:{top:23,left:6,bottom:15,right:7},contentSafeAreaInset:{top:8,left:0,bottom:0,right:0},onEvent(){},ready(){},expand(){}}};</script>');
const request=game.server.listeners('request')[0];
game.server.removeListener('request',request);
game.server.on('request',(req,res)=>req.url==='/?village-trade-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?village-trade-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-snow-slabs-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws,closeBrowser;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Transport integration fixture timed out: '+log.join('\n'));
}
try{
 const [port,path]=(await poll(()=>readFile(join(root,'DevToolsActivePort'),'utf8'))).trim().split(/\r?\n/);
 ws=new WebSocket('ws://127.0.0.1:'+port+path);await once(ws,'open');
 let i=0;const requests=new Map();
 function cdp(method,params={},sessionId){const id=++i;return new Promise((resolve,reject)=>{requests.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));})}
 ws.on('message',raw=>{
  const m=JSON.parse(raw),waiting=requests.get(m.id);
  if(waiting){requests.delete(m.id);if(m.error)waiting.reject(Error(m.error.message));else waiting.resolve(m.result)}
  else if(m.method==='Runtime.exceptionThrown')log.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')log.push(m.params.args.map(x=>x.description||x.value||'').join(' '));
 });
 closeBrowser=()=>cdp('Browser.close');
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
 await poll(()=>run("typeof qcTransportStep==='function'&&typeof qc15NetTick==='function'"));
 assert(await run("qcEnterWorld([true,null,18631,'survival',{type:'flat',structures:false,biome:'Plains',difficulty:'normal',allowCheats:true}],'overworld')"),log.join('\n'));
 const placed=await run('('+function(){
  playing=false;gameMode='survival';qcStandClear();cfg.snd=false;
  const y=29,z=50,a=45,thin=SNOW_LAYERS[1],cap=SNOW_LAYERS.at(-1);
  const floor=(x,zz=z)=>setBlock(x,y-1,zz,3);
  const pose=(x,height,zz=z+2.5,pitch=0)=>{Object.assign(P,{x:x+.5,y:y+height-eyeOffset,z:zz,yaw:0,pitch,hp:20});};
  const use=(id)=>{giveToHotbar(id,1,undefined,false);qcSetHotStack(0,id,0);activeSlot=0;return act(true,false);};
  const setup=(x,id=thin)=>{floor(x);setBlock(x,y,z,id);};
  setup(a);pose(a,.09);const lowHit=ray();
  use(35);const torch=get(a,y,z)===35&&qcTorchMount(a,y,z)===0;
  const wall=a+2;setup(wall);setBlock(wall,y,z-1,3);pose(wall,.72);
  const wallHit=ray();use(35);
  const torchWall=wallHit?.c[2]===z-1&&wallHit?.placePrev?.[2]===z&&get(wall,y,z)===35&&qcTorchMount(wall,y,z)===3;
  for(const [i,id] of [QC_REDSTONE_TORCH,QC_REDSTONE_DUST,QC_RS_LEVER,QC_RS_STONE_PLATE,222,QC_RAIL].entries()){
   setup(a+4+i);pose(a+4+i,.09);use(id);
  }
  const dust=qcRSWire(get(a+5,y,z)),lever=get(a+6,y,z)===QC_RS_LEVER&&qcTorchMount(a+6,y,z)===0;
  const partial=[QC_REDSTONE_TORCH,QC_RS_STONE_PLATE,222,QC_RAIL].map((id,i)=>get(a+[4,7,8,9][i],y,z)===id).every(Boolean);
  setup(a+11,55);pose(a+11,.51);use(35);setup(a+12,cap);pose(a+12,.51);use(QC_RAIL);
  const intact=get(a+11,y,z)===55&&get(a+12,y,z)===cap;
  setup(a+13,0);setBlock(a+13,y-1,z,0);setBlock(a+13,y,z,thin);pose(a+13,.09);use(35);
  const noFloating=get(a+13,y,z)===thin;
  const slab=[...SLAB_VARIANTS.values()].find(v=>v.block===4&&!v.top);
  if(!slab)throw Error('Missing Oak slab');
  const b=a+15;floor(b);setBlock(b,y,z,slab.lower);pose(b,1.72,z+2.55,-Math.atan2(1.72-.5,2.05));
  const slabRay=ray();use(slab.lower);
  const k=idx(b,y,z),merged=get(b,y,z)===slab.block&&qcDoubleSlabAt([b,y,z])===slab.lower;
  const collision=collides(b+.5,y+.75,z+.5,1);
  const snapshot=worldPayload();qc15DoubleSlabs.clear();qc15RestoreBlocks(snapshot);
  const saved=qcDoubleSlabAt([b,y,z])===slab.lower&&snapshot.qc15DoubleSlabs.some(([where,id])=>where===k&&id===slab.lower);
  const patch=qc15PatchRows({patch:new Map([[k,[b,y,z]]])});qc15DoubleSlabs.delete(k);qc15ApplyPatch(patch);
  const replicated=patch[0][7]===slab.lower&&qcDoubleSlabAt([b,y,z])===slab.lower;
  gameMode='creative';pickBlock();const picked=hotbar[activeSlot]===slab.lower;
  gameMode='survival';hotbar[activeSlot]=0;
  const before=drops.length;act(false,true);
  const broken=get(b,y,z)===0&&!qcDoubleSlabAt([b,y,z])&&drops.slice(before).some(d=>d.id===slab.lower&&d.count===2);
  const side=b+2,other=[...SLAB_VARIANTS.values()].find(s=>!s.top&&s.block===3);
  floor(side);setBlock(side,y,z,slab.lower);setBlock(side,y,z-1,3);pose(side,.75);
  const sideRay=ray();
  if(other)use(other.lower);
  const refusesMix=get(side,y,z)===slab.lower;
  use(slab.lower);
  const sideJoin=get(side,y,z)===slab.block&&qcDoubleSlabAt([side,y,z])===slab.lower;
  const plain=b+4;setBlock(plain,y,z,slab.block);pose(plain,.75);
  gameMode='creative';pickBlock();const plainPick=hotbar[activeSlot]===slab.block;
  return {torch,torchWall,dust,lever,partial,intact,noFloating,merged,collision,saved,replicated,picked,broken,refusesMix,sideJoin,plainPick,diag:{lowHit,wallHit,slabRay,sideRay,partials:[4,5,6,7,8,9].map(i=>get(a+i,y,z))}};
 }.toString()+')()');
 for(const [name,value] of Object.entries(placed))if(name!=='diag')assert.equal(value,true,name+' '+JSON.stringify(placed));
 console.log('PASS torch and redstone/utility pieces replace thin snow, clicked wall mount remains correct, full snow and unsupported placement preserved; double slabs stay full-height slabs through side and direct joins, save, guest frame, pick and exact two-slab Survival drop');

}finally{
 const exited=child.exitCode!==null||child.signalCode!==null?Promise.resolve():once(child,'exit').catch(()=>{});
 if(closeBrowser)await Promise.race([closeBrowser().catch(()=>{}),pause(500)]);
 await Promise.race([exited,pause(2500)]);
 if(child.exitCode===null&&child.signalCode===null){child.kill();await Promise.race([exited,pause(1500)]);}
 ws?.close();await game.close();
 const target=await realpath(root),base=await realpath(tmpdir());
 if(dirname(target).toLowerCase()===base.toLowerCase()&&/qubecraft-snow-slabs-[a-z0-9]+$/i.test(target))await rm(target,{recursive:true,force:true,maxRetries:12,retryDelay:250});
}
