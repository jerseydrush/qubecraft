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
const root=await mkdtemp(join(tmpdir(),'qubecraft-armor-stand-'));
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
 const tested=await run('('+function(){
  qcStandClear();gameMode='survival';playing=false;cfg.snd=false;
  const [x,y,z]=[55.5,28,55.5],px=Math.floor(x),pz=Math.floor(z);
  for(let ix=px-2;ix<=px+2;ix++)for(let zz=pz-2;zz<=pz+3;zz++){
   setBlock(ix,y-1,zz,3);
   for(let k=y;k<y+4;k++)setBlock(ix,k,zz,0);
  }
  const head=[...QC_GEAR_ARMOR.keys()].find(id=>qcTrophyHead(id)),turtle=QC_TURTLE_HELMET;
  const chest=66,legs=67,boots=68,sword=QC_TOOL_IDS.sword[2],shield=QC_SHIELD;
  const equip=(id,wear)=>{const wanted=(P.inv[id]||0)+1;giveToHotbar(id,1,wear?[wear]:undefined,false);if(P.inv[id]!==wanted)throw Error('Give '+id);if(!qcSetHotStack(0,id,0)||!qcStackList(id)[0])throw Error('Select '+id);activeSlot=0};
  equip(QC_ARMOR_STAND);
  Object.assign(P,{x,y,z:z+2.3,yaw:0,pitch:-Math.atan2(STAND_HEIGHT-.2+.13,2.3),hp:20});eyeOffset=STAND_HEIGHT-.2;
  if(!qcStandInteract(true,QC_ARMOR_STAND,false))throw Error('No stand use');
  const s=[...qcArmorStands.values()][0];
  if(!s)throw Error('Stand not placed: '+JSON.stringify(ray()));
  const aim=(side,h)=>{
   Object.assign(P,{x:s.p[0]+side,y:s.p[1],z:s.p[2]+2.2,yaw:0,pitch:Math.atan2(h-eyeOffset,1.77),hp:20});
   s.yaw=0;s.mesh.rotation.y=0;
  };
  const wear={n:19,e:{sharp:2}};
  for(const id of [head,chest,legs,boots]){aim(0,1.2);equip(id);act(true,false);}
  const woreTrophy=s.slots[0]?.[0]===head&&s.gear[0]?.children.length>0;
  aim(0,1.44);equip(turtle);act(true,false);const turtleOn=s.slots[0]?.[0]===turtle&&(P.inv[head]||0)===1;
  aim(.34,1.05);equip(sword,wear);act(true,false);
  aim(-.34,1.05);equip(shield);act(true,false);
  const two=s.slots[4]?.[0]===sword&&s.slots[5]?.[0]===shield&&s.slots[4]?.[1]?.e?.sharp===2;
  let mat;s.gear[4]?.traverse(o=>{if(o.isMesh)mat??=Array.isArray(o.material)?o.material[0]:o.material});
  const uniforms=material=>{if(!material)return {};const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};material.onBeforeCompile(shader,renderer);return shader.uniforms};
  const armor=s.gear.slice(0,4).every(Boolean);
  const lit=s.light.value===qcItemWorldLight(s.p[0],s.p[1]+1,s.p[2])&&uniforms(s.mesh.children[0].material).qcGearLight===s.light;
  const save=worldPayload(),views=qcStandVisualRows();
  qcStandRestore(save.qcArmorStands);
  const restored=qcArmorStands.get(s.key),saved=restored.slots[4]?.[1]?.e?.sharp===2;
  qcStandClear();qcStandReplica(views);
  const replica=qcArmorStands.get(s.key),guest=replica.gear.every(Boolean);
  qcStandRestore(save.qcArmorStands);
  const prior=drops.length;aim(0,1.2);act(false,false);
  const generated=drops.slice(prior);
  const loot=!qcArmorStands.size&&generated.length===7&&generated.some(d=>d.id===sword&&d.wear?.[0]?.e?.sharp===2);
  const noRecipe=!RECIPES.some(q=>q.out===QC_ARMOR_STAND);
  equip(sword,wear);qcRenderAvatarMainHand(.46);const avatar=qcAvatarMainGlint.value===1&&qcAvatarMainLight.value===.46&&!!qcAvatarMainModel;
  return {woreTrophy,turtleOn,two,armor,lit,saved,guest,loot,noRecipe,avatar,glint:uniforms(mat).qcGearGlint?.value===1};
 }.toString()+')()');
 for(const [name,value] of Object.entries(tested))assert.equal(value,true,name+' '+JSON.stringify(tested));
 console.log('PASS 3D armor stand placement, four armor slots, trophy/turtle switching, sword and shield; light/glint, save/replica, and Survival loot with exact metadata');

}finally{
 const exited=child.exitCode!==null||child.signalCode!==null?Promise.resolve():once(child,'exit').catch(()=>{});
 if(closeBrowser)await Promise.race([closeBrowser().catch(()=>{}),pause(500)]);
 await Promise.race([exited,pause(2500)]);
 if(child.exitCode===null&&child.signalCode===null){child.kill();await Promise.race([exited,pause(1500)]);}
 ws?.close();await game.close();
 const target=await realpath(root),base=await realpath(tmpdir());
 if(dirname(target).toLowerCase()===base.toLowerCase()&&/qubecraft-armor-stand-[a-z0-9]+$/i.test(target))await rm(target,{recursive:true,force:true,maxRetries:12,retryDelay:250});
}
