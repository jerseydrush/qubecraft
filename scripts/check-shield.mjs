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
const root=await mkdtemp(join(tmpdir(),'qubecraft-shield-'));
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
 await poll(()=>run("typeof qcStandCreate==='function'&&typeof qc15NetTick==='function'&&typeof qcShieldModel==='function'"));
 assert(await run("qcEnterWorld([true,null,18631,'survival',{type:'flat',structures:false,biome:'Plains',difficulty:'normal',allowCheats:true}],'overworld')"));
 const tested=await run('('+function(){
  show(true);cfg.captureMouse=false;cfg.snd=false;qcStandClear();qcShieldUse=null;
  Object.assign(P,{x:42.5,y:39,z:42.5,pitch:.12,yaw:0,hp:20});
  const id=QC_SHIELD,banner=[...QC_BANNERS].find(([,v])=>v.pattern>=0)?.[0]??QC_BANNERS.keys().next().value;
  const iconPixels=()=>Array.from(qcMakeItemIcon(id).getContext('2d').getImageData(0,0,32,32).data);
  const pre=iconPixels(),pattern={r:119,e:{unbreaking:3,mending:1},banner};
  giveToHotbar(id,2,[336,pattern],false);
  const selected=qcSetHotStack(0,id,0);activeSlot=0;
  syncHeld();
  const hand=handItem,defaultMap=hand.getObjectByName('shield-board').material[0].map;
  const patterned=qcShieldModel(banner),board=patterned.getObjectByName('shield-board'),rim=patterned.getObjectByName('shield-rim'),grip=patterned.getObjectByName('shield-grip');
  patterned.rotation.set(0,0,0);const depth=new THREE.Box3().setFromObject(patterned).getSize(new THREE.Vector3()).z;
  const texture=board.material[0].map,frontTexture=[...texture.image.getContext('2d').getImageData(9,7,14,15).data];
  const baseTexture=[...defaultMap.image.getContext('2d').getImageData(9,7,14,15).data];
  const faceArt=frontTexture.some((c,i)=>c!==baseTexture[i])&&texture.magFilter===THREE.NearestFilter;
  const world=new THREE.Scene(),cam=new THREE.PerspectiveCamera(44,1,.01,5),target=new THREE.WebGLRenderTarget(96,96);
  world.background=new THREE.Color(0);world.add(patterned);
  const pixels=new Uint8Array(96*96*4),prev=renderer.getRenderTarget();
  const capture=where=>{
   cam.position.fromArray(where);cam.lookAt(0,-.005,-.035);renderer.render(world,cam);
   renderer.readRenderTargetPixels(target,0,0,96,96,pixels);let lit=0,hash=0;
   for(let i=0;i<pixels.length;i+=4)if(pixels[i]||pixels[i+1]||pixels[i+2]){
    lit++;hash=(Math.imul(hash,31)+(pixels[i]*3+pixels[i+1]*5+pixels[i+2]*7))|0;
   }
   return {lit,hash};
  };
  let views;
  try{renderer.setRenderTarget(target);views=[[0,0,.60],[.60,0,-.035],[0,0,-.64]].map(capture)}
  finally{renderer.setRenderTarget(prev);target.dispose()}
  const geometry=depth>.075&&depth<.11&&rim.geometry.type==='ExtrudeGeometry'&&!!grip.geometry&&new Set(views.map(v=>v.hash)).size===3&&views[0].lit>300&&views[1].lit>100&&views[2].lit>300;
  const post=iconPixels(),noIconChange=pre.every((v,i)=>v===post[i]); // Snapshot the same inventory art after creating 3D variants.
  const enterGuard=()=>{
   qcUsePress('shield-fixture');
   if(!qcShieldBlocking())throw Error('Cannot guard: '+JSON.stringify({hand:qcHandItem(false),off:qcHandItem(true),slot:activeSlot,playing}));
  };
  const impact=()=>qcShieldTryBlock(8,{x:P.x,z:P.z-2},'attack');
  const rand=Math.random;
  let base,spared,wears,repaired,priority,broken,offGuard;
  try{
   enterGuard();const blocked=impact();
   qcShieldRelease('shield-fixture');base=blocked&&qcWearValue(id,qcInvWear[id][0])===332;
   qcSetOffHand(id,1);activeSlot=7;qcSyncHotStacks();
   enterGuard();offGuard=qcShieldUse.off===true;
   Math.random=()=>.96;spared=impact()&&qcWearValue(id,qcInvWear[id][1])===119;
   Math.random=()=>.01;wears=impact()&&qcWearValue(id,qcInvWear[id][1])===115&&qcInvWear[id][1].banner===banner;
   qcShieldRelease('shield-fixture');const xp=qcMobXp;qcAwardXP(2);
   repaired=qcWearValue(id,qcInvWear[id][1])===119&&qcMobXp===xp&&qcInvWear[id][1].e.unbreaking===3&&qcInvWear[id][1].banner===banner;
   priority=qcWearValue(id,qcInvWear[id][0])===332; // Does not repair the other shield.
  }finally{Math.random=rand;qcShieldRelease('shield-fixture')}
  const slotWear=structuredClone(qcInvWear[id][1]);
  qcRenderOffHand(0,false);
  const off=qcOffModel?.userData.kind==='shield'&&!!qcOffModel.getObjectByName('shield-grip');
  enterGuard();qcRenderOffHand(0,false);const raised=qcOffPivot.position.y>-.25;qcShieldRelease('shield-fixture');
  qcApplyOffHandSwap(7);activeSlot=7;
  qcRenderAvatarMainHand(.46);
  const avatar=qcAvatarMainModel?.userData.kind==='shield'&&qcAvatarMainLight.value===.46&&qcAvatarMainGlint.value===1;
  enterGuard();qcRenderAvatarMainHand(.46);
  const mainRaised=qcAvatarMainPivot.rotation.x<-.9&&qcAvatarRightArm.rotation.x>1;
  const front={x:P.x,z:P.z-2,power:0},hp=P.hp,condition=qcWearValue(id,qcInvWear[id][1]);
  damagePlayer(4,false,{...front,axe:true},'attack');
  const axeHit=P.hp<hp&&qcWearValue(id,qcInvWear[id][1])===condition;
  const afterAxe=P.hp;damagePlayer(4,false,front,'attack');
  const axe=axeHit&&P.hp===afterAxe&&qcShieldBlocking();
  qcShieldRelease('shield-fixture');
  const s=qcStandCreate([44.5,26,44.5],0);s.slots[5]=[id,slotWear,false];qcStandSync(s);
  const standModel=s.gear[5],standArt=standModel.getObjectByName('shield-board').material[0];
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};standArt.onBeforeCompile(shader,renderer);
  const stand=standModel.userData.kind==='shield'&&standArt.map===texture&&shader.uniforms.qcGearLight===s.light&&shader.uniforms.qcGearGlint.value===1;
  const saved=qcStandRows(),vis=qcStandVisualRows();qcStandRestore(saved);const restored=qcArmorStands.get(s.key);
  const save=restored?.slots[5]?.[1]?.r===119&&restored.slots[5][1].banner===banner&&restored.slots[5][1].e.mending===1;
  qcStandClear();qcStandReplica(vis);
  const replica=qcArmorStands.get(s.key)?.gear[5]?.getObjectByName('shield-grip')?.isMesh===true;
  qcInvWear[id][1]={...slotWear,r:1};enterGuard();const old=P.inv[id];
  try{Math.random=()=>.01;broken=impact()&&P.inv[id]===old-1&&qcWearValue(id,qcInvWear[id][0])===332}
  finally{Math.random=rand;qcShieldRelease('shield-fixture')}

  const axeItem=QC_TOOL_IDS.axe[2],sword=QC_TOOL_IDS.sword[2],helmet=65;
  const giveMending=(id,missing)=>giveToHotbar(id,1,[{r:qcGearMax(id)-missing,e:{mending:1}}],false);
  giveMending(axeItem,2);giveMending(sword,2);giveMending(helmet,4);
  const equipped=qcSetOffHand(sword,0)&&qcSetHotStack(0,axeItem,0)&&qcArmorEquip(helmet,false,0);
  activeSlot=0;const mendingXP=qcMobXp;
  qcAwardXP(1);
  const mainPriority=qcWearValue(axeItem,qcInvWear[axeItem]?.[0])===qcGearMax(axeItem)&&
   qcWearValue(sword,qcInvWear[sword]?.[0])===qcGearMax(sword)-2&&qcWearValue(helmet,qcArmorWear[helmet])===qcGearMax(helmet)-4;
  qcAwardXP(1);
  const offMending=equipped&&qcOffHand?.[0]===sword&&qcWearValue(sword,qcInvWear[sword]?.[0])===qcGearMax(sword)&&
   qcWearValue(helmet,qcArmorWear[helmet])===qcGearMax(helmet)-4&&qcMobXp===mendingXP;
  qcAwardXP(3);
  const armorMending=qcWearValue(helmet,qcArmorWear[helmet])===qcGearMax(helmet)&&qcMobXp===mendingXP+1;
  return {mainPriority,offMending,armorMending,selected,geometry,faceArt,noIconChange,base,offGuard,spared,wears,repaired,priority,broken,off,raised,avatar,mainRaised,axe,stand,save,replica,enchants:qcGearMax(id)===336&&qcEnchantRulesFor(id,'unbreaking')&&qcEnchantRulesFor(id,'mending'),views};
 }.toString()+')()');
 for(const [name,value] of Object.entries(tested))if(name!=='views')assert.equal(value,true,name+' '+JSON.stringify(tested));
 assert.deepEqual(log,[]);
 console.log('PASS shield front/side/back framebuffer, raised rim and grip, patterned face and unchanged icon, first-person/F5/stand glint and lighting');
 console.log('PASS Mending XP repairs main-hand axe, off-hand sword, then equipped armor, crediting unused XP');
 console.log('PASS 336 shield wear, actual frontal block, axe bypass (no cooldown or shield wear), Unbreaking, off-hand Mending, swap and stand metadata persistence');
}finally{
 const exited=child.exitCode!==null||child.signalCode!==null?Promise.resolve():once(child,'exit').catch(()=>{});
 if(closeBrowser)await Promise.race([closeBrowser().catch(()=>{}),pause(500)]);
 await Promise.race([exited,pause(2500)]);
 if(child.exitCode===null&&child.signalCode===null){child.kill();await Promise.race([exited,pause(1500)]);}
 ws?.close();await game.close();
 const target=await realpath(root),base=await realpath(tmpdir());
 if(dirname(target).toLowerCase()===base.toLowerCase()&&/qubecraft-shield-[a-z0-9]+$/i.test(target))await rm(target,{recursive:true,force:true,maxRetries:12,retryDelay:250});
}
