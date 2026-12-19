import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const game=createGameServer({lan:false}),page=await readFile(new URL('../index.html',import.meta.url),'utf8');
const legacy={seed:573,generatorVersion:3,v:'1.3.3',mode:'survival',edits:{},worldConfig:{type:'flat',biome:'Plains',structures:false},compatibilitySentinel:{retained:true}};
const fixture=page.replace(/<script src="https:\/\/telegram.org\/js\/telegram-web-app.js"><\/script>/,
 '<script>window.Telegram={WebApp:{initData:"fixture=1",platform:"android",safeAreaInset:{top:23,left:6,bottom:15,right:7},contentSafeAreaInset:{top:8,left:0,bottom:0,right:0},onEvent(){},ready(){},expand(){}}};'+
 'if(!localStorage.getItem("worlds-test-initialized")){localStorage.setItem("qc_world",'+JSON.stringify(JSON.stringify(legacy))+');localStorage.setItem("worlds-test-initialized","1")}</script>');
const request=game.server.listeners('request')[0];
game.server.removeListener('request',request);
game.server.on('request',(req,res)=>req.url==='/?worlds-test=1'?res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture):request(req,res));
game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
const url='http://127.0.0.1:'+game.server.address().port+'/?worlds-test=1';
const root=await mkdtemp(join(tmpdir(),'qubecraft-worlds-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'chromium');
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+root,'--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--no-sandbox','about:blank'],{stdio:'ignore',windowsHide:true});
const log=[];let ws;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=65000){
 const end=Date.now()+ms;do{try{const answer=await fn();if(answer)return answer}catch(e){if(!/not defined|destroyed|context|ENOENT/i.test(String(e)))throw e}await pause(100)}while(Date.now()<end);
 throw Error('Worlds fixture timed out: '+log.join('\n'));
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
 await viewport(390,820);
 await cdp('Page.navigate',{url},sessionId);
 await poll(()=>run('typeof qcWorldMenuBind==="function" && typeof qc15NetTick==="function" && !!document.getElementById("qc15-tab")'));
 if(process.env.QC_IGLOO_ONLY!=='1'){
 assert.equal(await run("qcInTelegram && document.querySelector('#worlds-btn').textContent"),'Worlds');
 assert(await run("document.querySelector('#play').classList.contains('hide')"));
 await run("document.querySelector('#worlds-btn').click()");
 assert.match(await run("document.querySelector('#qc15-world-list').textContent"),/96×48×96.+v1\.3\.3/);
 assert(await run("document.querySelector('#world-create').classList.contains('hide')"));
 assert(await run("(()=>{const r=$('worlds-create').getBoundingClientRect();return r.top>=31&&r.bottom<innerHeight&&r.left>=6})()"));
 console.log('PASS legacy card, separate screen and portrait safe area');
 await run("qc15SlotRow().open=false;document.querySelector('meta[name=qc-official-relay]').content=location.origin.replace('http','ws')+'/ws';qc15SetMode('private');qc15RelayUrl.value='wss://stale.example/ws';qc15WorldList()");
 assert(await run("!!document.querySelector('.qc-world-online')"));
 await run("document.querySelector('.qc-world-online').click()");
 await poll(()=>run("worldLoaded && !$('qc15-network').classList.contains('hide')"));
 assert(await run("!playing && !qc15Room && qc15Mode==='relay' && !qc15Advanced.open && qc15RelayUrl.value===location.origin.replace('http','ws')+'/ws'"));
 await run("qc15HideNet();qcWorldShowList()");

 await run("document.querySelector('.qc-world-card .main').click()");
 await poll(()=>run("playing && worldLoaded && seed===573 && generatorVersion===3"));
 assert(await run("$('qc15-network').classList.contains('hide') && !qc15Room && !qc15SlotRow().open"));
 await run("pause();$('qc15-multiplayer-menu').click()");
 assert(await run("!$('qc15-network').classList.contains('hide') && qc15Mode==='relay' && !qc15Advanced.open && !document.getElementById('world-network')"));
 await run("qc15HideNet()");
 console.log('PASS multiplayer available from every eligible card and pause, defaults to common relay; ordinary Play stays offline');
 assert(await run("qc15SlotRow().lastPlayed>0 && worldConfig.allowCheats===true"));
 await run("pause();document.querySelector('#to-main').click();document.querySelector('#worlds-btn').click()");
 await run("qcWorldCheckAction('rename',qc15SlotRow());$('world-action-name').value='Harbor';$('world-action-go').click()");
 assert.equal(await run("qc15SlotRow().name"),'Harbor');

 assert(await run("!!document.querySelector('.qc-world-card .qc-world-icon svg')"));
 await run("qcWorldOpenForm(qc15SlotRow());window.iconWorldBytes=localStorage.getItem('qc_world')");
 await run("(async()=>{const c=document.createElement('canvas');c.width=240;c.height=120;const ctx=c.getContext('2d');ctx.fillStyle='orange';ctx.fillRect(0,0,240,120);ctx.fillStyle='red';ctx.fillRect(110,45,20,30);const blob=await new Promise(r=>c.toBlob(r));window.iconFixture=new File([blob],'orange.png',{type:'image/png'});await qcWorldChooseIcon(iconFixture)})()");
 assert(await run("qcWorldFormIcon.startsWith('data:image/jpeg;base64,') && !!$('world-icon-preview').querySelector('img')"));
 await run("qcWorldChooseIcon(new File(['<svg/>'],'unsafe.png',{type:'image/png'}))");
 assert(await run("!!qcWorldFormIcon && !$('world-form-status').hidden"));
 await run("qcWorldSubmitForm()");
 assert(await run("localStorage.getItem('qc_world')===iconWorldBytes && !!qc15SlotRow().icon && !!document.querySelector('.qc-world-card .qc-world-icon img')"));
 assert(await run("load(QC15_SLOTS).find(s=>s.id==='legacy').icon===qc15SlotRow().icon"));
 console.log('PASS bounded image upload, preview, persisted icon, malformed input rejection and untouched legacy world bytes');
 await run("qcWorldDuplicate(qc15SlotRow())");
 assert(await run("qc15Slots.find(s=>s.name.includes('(copy)')).icon===qc15SlotRow().icon"));
 const duplicate=await run("qc15Slots.find(s=>s.name.includes('(copy)')).id");
 assert(await run("JSON.stringify(load(qc15SlotKey("+JSON.stringify(duplicate)+")))===JSON.stringify(load('qc_world'))"));
 await run("$('worlds-search').value='copy';$('worlds-search').dispatchEvent(new Event('input'));");
 assert.equal(await run("document.querySelectorAll('.qc-world-card').length"),1);
 await run("qcWorldCheckAction('delete',qc15Slots.find(s=>s.id==="+JSON.stringify(duplicate)+"));$('world-action-cancel').click()");
 assert(await run("!!load(qc15SlotKey("+JSON.stringify(duplicate)+"))"));
 await run("qcWorldCheckAction('delete',qc15Slots.find(s=>s.id==="+JSON.stringify(duplicate)+"));$('world-action-go').click()");
 assert(await run("!load(qc15SlotKey("+JSON.stringify(duplicate)+")) && !!load('qc_world')"));
 await run("$('worlds-search').value='';qc15WorldList();");
 console.log('PASS rename, raw duplication, search and confirmed (fixture-only) deletion');
 await run("(()=>{const oldUrl=URL.createObjectURL,oldAnchor=HTMLAnchorElement.prototype.click,oldShare=Object.getOwnPropertyDescriptor(navigator,'canShare');Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true});URL.createObjectURL=f=>{window.worldBackup=f;return oldUrl.call(URL,f)};HTMLAnchorElement.prototype.click=()=>{};return qcWorldExport(qc15SlotRow()).finally(()=>{URL.createObjectURL=oldUrl;HTMLAnchorElement.prototype.click=oldAnchor;if(oldShare)Object.defineProperty(navigator,'canShare',oldShare);else delete navigator.canShare})})()");
 const raw=await run("worldBackup.text()");
 assert.equal(JSON.parse(raw).qcMenuInfo.name,'Harbor');
 assert(JSON.parse(raw).qcMenuInfo.icon.startsWith('data:image/jpeg;base64,'));
 await run("qcWorldImport(worldBackup)");
 assert.equal(await run("qc15Slots.length"),2);
 assert(await run("qc15Slots.every(row=>row.name==='Harbor') && !playing && !$('worlds').classList.contains('hide')"));
 await run("qcWorldOpenForm(qc15SlotRow());$('world-cheats').checked=false;$('rule-tnt').checked=false;");
 assert(await run("$('world-generation').disabled && $('nw-title').textContent==='World settings'"));
 await run("qcWorldSubmitForm()");
 assert(await run("load('qc_world').worldConfig.allowCheats===false && load('qc_world').gamerules.tntGriefing===false && load('qc_world').generatorVersion===3"));
 assert(await run("qc15Slots.every(s=>s.icon===qc15SlotRow().icon) && !load(qc15SlotKey(qc15Slots[0].id)).qcMenuInfo"));
 await run("qcWorldOpenForm(qc15SlotRow());$('world-icon-reset').click();qcWorldSubmitForm()");
 assert(await run("!qc15SlotRow().icon && !!document.querySelector('[data-world-id=legacy] .qc-world-icon svg') && qc15Slots.some(s=>s.icon)"));
 console.log('PASS export/import without launching, preserving generator and icon, and independent reset');
 await viewport(740,360);
 await run("$('worlds-create').click();");
 assert(await run("!$('world-create').classList.contains('hide') && $('worlds').classList.contains('hide')"));
 assert(await run("(()=>{const go=$('new-go').getBoundingClientRect(),form=$('world-create').querySelector('.qc-world-form');return go.bottom<=innerHeight-15&&form.scrollHeight>form.clientHeight&&form.clientHeight>50})()"));
 await run("$('new-cancel').click();$('worlds-create').click();$('world-title').value='Flat camp';$('world-type').value='flat';$('seed-in').value='555';$('new-go').click()");
 await poll(()=>run("playing && worldLoaded && seed===555 && qc15SlotRow().name==='Flat camp'"));
 assert(await run("qc15Slots.length===3 && generatorVersion===qcGeneratorForSave(null) && worldConfig.allowCheats===false"));
 assert(await run("(()=>{const before=worldTime;runCmd('/time set midnight');return worldTime===before})()"));
 console.log('PASS separate creation and scrollable landscape form with reachable CTA');
 const shade=await run(`(()=>{
  const old=cfg.smoothLighting,x=C,z=24,y=H-15,leaf=[...LEAF_SET][0];
  for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++)setBlock(x+dx,y+6,z+dz,leaf,true);
  const sample=(smooth)=>{cfg.smoothLighting=smooth;qcMeshLighting={sky:new Map(),ambient:new Map()};try{return [0,2,3,4,5,6].map(dx=>qcBakedAmbient(x+dx,y,z))}finally{qcMeshLighting=null}};
  const soft=sample(true),hard=sample(false);
  for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++)setBlock(x+dx,y+6,z+dz,0,true);
  const cleared=sample(true);cfg.smoothLighting=old;return {soft,hard,cleared};
 })()`);
 assert(shade.soft[0]<.75 && shade.soft.slice(0,-1).every((n,i)=>n<shade.soft[i+1]));
 assert.deepEqual(shade.hard,[1,1,1,1,1,1]);
 assert.deepEqual(shade.cleared,shade.hard);
 console.log('PASS tree-crown soft shadow gradient across mesh boundaries, unchanged hard light, restored daylight after removal');

 const sampleVillage=`({sites:structuredClone(qcVillageSites),fixtures:qcVillageSites.map(site=>{
  const [x,y,z]=site.center;
  return {clear:site.houses.every(t=>[t.home,t.work].every(([a,b,c])=>get(a,b,c)===0&&get(a,b+1,c)===0&&qcSolid(get(a,b-1,c)))),
   work:site.houses.map(t=>get(t.work[0]+1,t.work[1],t.work[2])),
   path:get(x,y-1,z),lamp:get(x-2,y+2,z-2),window:get(site.houses[0].home[0]-2,y+1,site.houses[0].home[2]+1)};
 })})`;
 await run("pause();start(true,null,41853,'creative',{type:'biome',biome:'Plains',structures:true})");
 const villages=await run(sampleVillage);
 assert(villages.sites.length>=1 && villages.sites.length<=2);
 assert(villages.fixtures.every(({clear,work,path,lamp,window})=>clear&&path===64&&lamp===222&&window===425&&work.length===4&&work.every(Boolean)));
 assert(villages.sites.every(site=>site.houses.map(h=>h.role).join(',')==='farmer,smith,librarian,cartographer'));

 const nightly=await run(`(()=>{
  const m=mobs.find(row=>row.kind==='villager'&&row.qcProfession==='farmer'),[homeX,y,homeZ]=m.home;
  const night=isNight,threats=mobs.filter(o=>o.hostile);
  for(const o of threats)o.hostile=false;
  const outside=[homeX+1,y,homeZ+5];
  Object.assign(m,{x:outside[0]+.5,y,z:outside[2]+.5,cooldown:0,qcPath:[],qcPathIndex:0,qcVillageState:''});
  const distance=()=>Math.hypot(m.x-(homeX+.5),m.z-(homeZ+.5));
  const from=distance();
  try{isNight=true;for(let i=0;i<125;i++)qcUpdateVillager(m,.05);
   return {from,to:distance(),state:m.qcVillageState,approach:qcVillageFeet(...outside)};
  }finally{isNight=night;for(const o of threats)o.hostile=true}
 })()`);
 assert(nightly.approach&&nightly.state==='home'&&nightly.to<nightly.from-2,JSON.stringify(nightly));
 console.log('PASS generated farmer returns indoors at night through the open door');
 const villagers=await run("mobs.filter(m=>m.kind==='villager').map(m=>[m.qcVillageId,m.qcProfession])");
 assert.equal(villagers.length,villages.sites.length*4);
 assert.equal(new Set(villagers.map(([,role])=>role)).size,4);
 await run("mobs.find(m=>m.kind==='villager').qcTradeStocks[0]=0;window.villageFixtureSave=JSON.parse(JSON.stringify(worldPayload()));start(false,villageFixtureSave)");
 assert.deepEqual(await run(sampleVillage),villages);
 assert.deepEqual(await run("mobs.filter(m=>m.kind==='villager').map(m=>[m.qcVillageId,m.qcProfession])"),villagers);
 assert.equal(await run("mobs.find(m=>m.kind==='villager').qcTradeStocks[0]"),0);
 await run("(()=>{const resident=mobs.find(m=>m.kind==='villager');resident.hp=0;resident.dead=.45;return start(false,JSON.parse(JSON.stringify(worldPayload())))})()");
 assert.deepEqual(await run("mobs.filter(m=>m.kind==='villager').map(m=>m.qcVillageId)"),villagers.slice(1).map(([id])=>id));
 console.log('PASS generated residents and professions, stable save IDs, depleted stock, and no resurrection of deleted villagers');
 await run("start(false,{...villageFixtureSave,generatorVersion:14})");
 assert(await run("generatorVersion===14 && qcVillageSites.length===0"));
 await run("start(true,null,41853,'creative',{type:'biome',biome:'Plains',structures:false})");
 assert(await run("generatorVersion===qcGeneratorForSave(null) && qcVillageSites.length===0"));
 console.log('PASS v15 villages, paths and accessible homes/workstations; same seed/save reproducibility; unchanged v14 and structures-off behavior');

 }
 await run("start(true,null,68271,'creative',{type:'biome',biome:'Winter',structures:true})");
 const igloo=await run(`(()=>{
  const row=qcIglooVillagers[0];if(!row)return null;
  const [px,y,pz]=row.p,x=px-2.5,z=pz-.5,ground=y+11,k=idx(x-3,y,z+1),loot=qcChestAt(k);
  const fixture={
   id:row.id,window:get(x+4,ground+2,z),snow:get(x,ground+5,z),torch:get(x+3,ground+2,z),
   cage:get(x+1,y,z),ladder:get(x,ground-1,z-2),hatch:get(x,ground,z-2),kind:qcGeneratedLoot.get(k)?.kind,
   golden:loot.filter(slot=>slot?.[0]===QC_GOLD_APPLE).reduce((total,slot)=>total+slot[1],0),
   extra:loot.filter(Boolean).length-1,tileUsage:Object.keys(T).filter(id=>T[id]?.includes(QC_SNOW_BRICKS_TILE)).map(Number)
  };
  stepIceHeat(10);fixture.afterHeat=get(x+4,ground+2,z);return fixture;
 })()`);
 assert(igloo,'Winter test seed has no igloo');
 assert.deepEqual([igloo.window,igloo.snow,igloo.torch,igloo.cage,igloo.ladder,igloo.hatch,igloo.kind,igloo.golden,igloo.afterHeat],[56,15360,1656,111,8972,1832,'igloo',1,56]);
 assert(igloo.extra>=1);assert.deepEqual(igloo.tileUsage,[15360]);
 await run("window.iglooFixture=JSON.parse(JSON.stringify(worldPayload()));start(false,iglooFixture)");
 assert.equal(await run("qcIglooVillagers[0]?.id"),igloo.id);
 await run("start(false,{...iglooFixture,generatorVersion:15})");
 assert(await run("generatorVersion===15 && qcIglooVillagers.length===0 && ![...qcGeneratedLoot.values()].some(info=>info.kind==='igloo')"));
 console.log('PASS v16 snowy igloo, climbable basement and cage, ordinary ice safe from its redstone light, seeded treasure, and unchanged v15');
 assert.deepEqual(log,[]);
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:3,retryDelay:150}).catch(()=>{});
}
