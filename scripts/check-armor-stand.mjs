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

 const physicsAndHands=await run('('+function(){
  qcStandClear();playing=false;gameMode='survival';const y=29,z=55.5,x=59.5,bx=Math.floor(x),bz=Math.floor(z);
  for(let i=bx-3;i<=bx+3;i++)for(let j=bz-2;j<=bz+3;j++){
   setBlock(i,y-3,j,3);
   for(let k=y-2;k<=y+3;k++)setBlock(i,k,j,0);
  }
  const buy=id=>{giveToHotbar(id,1,undefined,false);qcSetHotStack(0,id,0);activeSlot=0;};
  const at=(side,height,dist=2.3)=>Object.assign(P,{x:x+side,y,z:z+dist,yaw:0,pitch:Math.atan2(height-eyeOffset,dist-.29),hp:20});
  setBlock(bx,y-1,bz,3);
  const s=qcStandCreate([x,y,z],0),spawnBefore=mobs.length;
  at(.351,1.03);const right=qcStandAim()?.slot===4;
  const egg=EGG_ID.get('cow');buy(egg);
  const beforeEgg=P.inv[egg];
  qcUsePress('test');const eggHeld=s.slots[4]?.[0]===egg&&mobs.length===spawnBefore&&(P.inv[egg]||0)===beforeEgg-1;
  at(-.351,1.03);const left=qcStandAim()?.slot===5;
  buy(QC_ARMOR_STAND);const beforeStand=P.inv[QC_ARMOR_STAND];
  qcUsePress('test');const itemHeld=s.slots[5]?.[0]===QC_ARMOR_STAND&&qcArmorStands.size===1&&(P.inv[QC_ARMOR_STAND]||0)===beforeStand-1;
  const plate=[...SLAB_VARIANTS].find(([,v])=>v.block===3&&!v.top)?.[0]??[...SLAB_VARIANTS].find(([,v])=>!v.top)?.[0];
  const dir=QC_RS_DIR.findIndex(d=>d[0]===1),piston=QC_RS_PISTON+dir;
  setBlock(bx-2,y,bz,piston);setBlock(bx-1,y,bz,plate);
  qcRSPiston([bx-2,y,bz],qcRSForm(piston),true);
  for(let i=0;i<15;i++)qcStandPhysics(.04);
  const slab=get(bx,y,bz)===plate&&s.p[1]===y&&s.slots[5]?.[0]===QC_ARMOR_STAND;
  setBlock(bx,y,bz,0);setBlock(bx,y-1,bz,0);
  qcStandPhysics(.06);const slipping=s.p[1]<y&&s.p[1]>y-1;
  for(let i=0;i<26;i++)qcStandPhysics(.04);
  const landed=s.p[1]===y-2&&s.vy===0&&s.slots[4]?.[0]===egg&&s.mesh.position.y===s.p[1]&&qcArmorStands.size===1;
  qcStandClear();
  setBlock(bx,y-1,bz,3);setBlock(bx,y,bz,SNOW_LAYERS[1]);
  const raised=y+snowDepth(SNOW_LAYERS[1])/8;
  buy(QC_ARMOR_STAND);at(0,raised-y);
  P.pitch=-Math.atan2(P.y+eyeOffset-raised,2.3);
  qcUsePress('test');
  const snowy=[...qcArmorStands.values()][0],onSnow=snowy?.p[1]===raised&&get(bx,y,bz)===SNOW_LAYERS[1];
  for(let i=0;i<10;i++)qcStandPhysics(.025);
  const stable=snowy?.p[1]===raised;
  return {right,left,eggHeld,itemHeld,slab,slipping,landed,onSnow,stable,diag:{ray:ray()?.c,p:snowy?.p,raised}};
 }.toString()+')()');
 for(const [name,value] of Object.entries(physicsAndHands))if(name!=='diag')assert.equal(value,true,name+' '+JSON.stringify(physicsAndHands));
 console.log('PASS precise hands use without spawning, piston lower slab embeds, support removal drops exact equipped stand, and snow layer placement is stable');
 const swap=await run('('+function(){
  qcStandClear();playing=false;gameMode='creative';const [x,y,z]=[59.5,29,55.5];
  setBlock(Math.floor(x),y,Math.floor(z),0);
  const s=qcStandCreate([x,y,z],0),sword=QC_TOOL_IDS.sword[2],shield=QC_SHIELD;
  const sourceWear={r:19,e:{sharp:2}},oldShield=41,dropsBefore=drops.length;
  const equipment=(inv,wear={})=>{
   P.inv={...inv};hotbar=Array(9).fill(0);qcInvWear=Object.assign(Object.create(null),wear);
   qcLoadStacks({});activeSlot=3;
  };
  const aim=()=>Object.assign(P,{x:x+.35,y,z:z+2.3,yaw:0,pitch:Math.atan2(1.03-eyeOffset,2.01),hp:20});
  const old=(id,wear,copied=false)=>{s.slots[4]=[id,wear,copied];qcStandSync(s);};
  const use=()=>{aim();if(qcStandAim()?.slot!==4)throw Error('hand aim');qcUsePress('test');};
  equipment({[sword]:1,[shield]:1,3:64*34},{[sword]:[sourceWear],[shield]:[113]});
  qcSetHotStack(0,shield,0);qcSetHotStack(activeSlot,sword,0);old(shield,oldShield,true);
  const startsFull=qcInventoryUsed()===QC_INVENTORY_CAP;
  use();
  const itemWear=(id,index)=>qcWearValue(id,qcInvWear[id]?.[qcStackOffset(id,index)]);
  const exact=hotbar[3]===shield&&itemWear(shield,qcHeldStack(shield))===oldShield&&hotbar[0]===shield&&
   itemWear(shield,qcHotStackRefs[0][1])===113&&!P.inv[sword]&&P.inv[shield]===2&&qcInventoryUsed()===QC_INVENTORY_CAP&&
   s.slots[4][0]===sword&&s.slots[4][1]?.r===19&&s.slots[4][1]?.e?.sharp===2&&s.slots[4][2]===false;
  if(!exact)throw Error(JSON.stringify({bar:hotbar,refs:qcHotStackRefs,inv:P.inv,gear:qcInvWear,stand:s.slots[4],used:qcInventoryUsed(),sword,shield,activeSlot,held:qcHeldStack(shield)}));
  const saved=worldPayload(),stored=saved.qcArmorStands.find(row=>row[0]===s.key);
  const persisted=stored?.[3][4]?.[1]?.e?.sharp===2&&saved.hotStacks[3][0]===shield&&saved.invWear[shield].length===2;

  equipment({2:64*34,3:16,4:63});qcSetHotStack(3,3,0);qcSetHotStack(7,4,0);old(4,null);
  use();
  const remainder=hotbar[3]===4&&P.inv[4]===64&&P.inv[3]===15&&hotbar[7]===3&&s.slots[4][0]===3&&qcInventoryUsed()===QC_INVENTORY_CAP;

  equipment({3:64*36});qcSetHotStack(3,3,0);old(shield,oldShield);
  const frozen=JSON.stringify([worldPayload().invStacks,qcHotStackRefs,s.slots[4]]);
  use();
  const refused=frozen===JSON.stringify([worldPayload().invStacks,qcHotStackRefs,s.slots[4]])&&
   $('item-toast').textContent.length>0&&P.inv[3]===64*36&&hotbar[3]===3;
  s.slots[4]=null;qcStandSync(s);use();
  const emptyUnchanged=P.inv[3]===64*36&&s.slots[4][0]===3&&s.slots[4][2]===true;

  equipment({[sword]:1},{[sword]:[sourceWear]});qcOffHand=[sword,0];old(shield,oldShield);use();
  const offhand=hotbar[3]===shield&&!qcOffHand&&s.slots[4][0]===sword&&itemWear(shield,qcHeldStack(shield))===oldShield;
  return {startsFull,exact,persisted,remainder,refused,emptyUnchanged,offhand,noDrops:drops.length===dropsBefore};
 }.toString()+')()');
 assert.deepEqual(swap,{startsFull:true,exact:true,persisted:true,remainder:true,refused:true,emptyUnchanged:true,offhand:true,noDrops:true});
 console.log('PASS Creative hand swap binds exact returned gear to the active slot; metadata, full bag, partial and refused stacks, empty slot and offhand are safe');

}finally{
 const exited=child.exitCode!==null||child.signalCode!==null?Promise.resolve():once(child,'exit').catch(()=>{});
 if(closeBrowser)await Promise.race([closeBrowser().catch(()=>{}),pause(500)]);
 await Promise.race([exited,pause(2500)]);
 if(child.exitCode===null&&child.signalCode===null){child.kill();await Promise.race([exited,pause(1500)]);}
 ws?.close();await game.close();
 const target=await realpath(root),base=await realpath(tmpdir());
 if(dirname(target).toLowerCase()===base.toLowerCase()&&/qubecraft-armor-stand-[a-z0-9]+$/i.test(target))await rm(target,{recursive:true,force:true,maxRetries:12,retryDelay:250});
}
