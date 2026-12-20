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

 if(process.env.QC_WORLD_DEFAULTS_ONLY==='1'){
  const defaults=await run(`(async()=>{
   const change=(id,value)=>{
    const input=$(id);input.value=value;input.dispatchEvent(new Event('change',{bubbles:true}));
   };
   const cheats=$('world-cheats'),pvp=$('rule-pvp');
   qcWorldOpenForm();
   const freshSurvival=pvp.checked&&!cheats.checked&&!cheats.disabled;
   change('mode-in','creative');
   const freshCreative=pvp.checked&&cheats.checked&&!cheats.disabled;
   cheats.click();change('mode-in','survival');const survivalBack=!cheats.checked;
   cheats.click();change('mode-in','creative');const creativeCustom=!cheats.checked;
   change('mode-in','survival');const survivalCustom=cheats.checked;
   change('qc-difficulty','hardcore');const hardcore=!cheats.checked&&cheats.disabled;
   change('qc-difficulty','normal');const unlocked=cheats.checked&&!cheats.disabled;
   qcWorldOpenForm();change('mode-in','creative');change('world-type','flat');
   $('world-structures').checked=false;$('new-go').click();
   const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
   const deadline=performance.now()+65000;
   while(qcWorldFormLock&&performance.now()<deadline)await wait(100);
   if(qcWorldFormLock||!worldLoaded)throw Error('New Creative world did not finish');
   const made=qc15LoadSlot(),newSaved=made?.mode==='creative'&&made.worldConfig.allowCheats===true&&made.gamerules.pvp===true;
   qcWorldOpenForm();change('world-type','flat');$('world-structures').checked=false;
   pvp.click();change('mode-in','creative');cheats.click();await qcWorldSubmitForm();
   const custom=qc15LoadSlot(),manualSaved=custom?.mode==='creative'&&custom.worldConfig.allowCheats===false&&custom.gamerules.pvp===false;
   const legacy=qc15Slots.find(slot=>slot.id==='legacy'),legacyData=load(qc15SlotKey(legacy.id));
   const legacyFallback=validateWorld(legacyData).gamerules.pvp===false;
   legacyData.worldConfig.allowCheats=false;store(qc15SlotKey(legacy.id),legacyData);
   const raw=qcWorldRaw(legacy.id);qcWorldOpenForm(legacy);
   const olderBox=!pvp.checked&&!cheats.checked&&qcWorldRaw(legacy.id)===raw;
   change('mode-in','creative');const notAuto=!cheats.checked;
   await qcWorldSubmitForm();
   const edited=load(qc15SlotKey(legacy.id)),legacySaved=edited.mode==='creative'&&edited.worldConfig.allowCheats===false&&edited.gamerules.pvp===false&&edited.compatibilitySentinel.retained===true;
   const conf={type:'flat',biome:'Plains',structures:false,difficulty:'peaceful',allowCheats:false};
   await start(true,null,553,'survival',conf);
   const rawNew=gamerules.pvp===true;
   await start(true,null,553,'survival',conf,DEFAULT_RULES);
   const serverFallback=gamerules.pvp===false;
   return {freshSurvival,freshCreative,survivalBack,creativeCustom,survivalCustom,hardcore,unlocked,newSaved,manualSaved,legacyFallback,olderBox,notAuto,legacySaved,rawNew,serverFallback};
  })()`);
  for(const [name,result] of Object.entries(defaults))assert.equal(result,true,name);
  console.log('PASS fresh PvP and Creative cheats, mode-specific manual overrides, Hardcore lock, new saves, old-world editing, and legacy server rules');
  assert.deepEqual(log,[]);
 } else if(process.env.QC_BOOK_AUTHOR_ONLY==='1'){
  await run("start(true,null,553,'creative',{type:'flat',biome:'Plains',structures:false,difficulty:'peaceful'})");
  const book=await run(`(()=>{
   let x=24,y=42,z=24;
   const formerRoom=qc15Room,formerRoster=qc15Roster;
   function sign(title){
    playing=true;giveToHotbar(QC_WRITABLE_BOOK,1);qcSetHotStack(activeSlot,QC_WRITABLE_BOOK,0);
    if(!qcOpenBook(QC_WRITABLE_BOOK))throw Error('book editor did not open');
    const box=$('qc-book-dialog');box.querySelector('input').value=title;box.querySelector('textarea').value='A test page';
    box.querySelector('button.main').click();
    return qcInvWear[QC_WRITTEN_BOOK].find(row=>row?.book?.title===title);
   }
   qcProfileSave('Local_Writer');
   const solo=sign('Solo notes');
   let network;
   try{
    qc15Room={host:true,id:'book-host',ready:true,nick:'Before_Accept',accounts:new Map()};
    qc15Roster=[{id:'book-host',nick:'Server_Writer',ready:true}];
    network=sign('Host notes');
   }finally{qc15Room=formerRoom;qc15Roster=formerRoster}
   const legacy={book:{title:'Old notes',pages:['Old page']}};
   const draft={book:{author:'Fake',pages:['Draft']}};
   const metadata=qcGearClip(QC_WRITTEN_BOOK,[JSON.parse(JSON.stringify(network))],1)[0];
   const icon=document.createElement('button');drawIcon(icon,QC_WRITTEN_BOOK,false,metadata);
   const authorTooltip=icon.title;
   playing=true;qcOpenBook(QC_WRITTEN_BOOK,{wear:legacy});
   const oldUncredited=!$('qc-book-author');$('qc-book-dialog').querySelector('form>div:last-child button').click();
   setBlock(x,y,z,QC15_LECTERN,true);const idxOf=qcInvWear[QC_WRITTEN_BOOK].findIndex(row=>row?.book?.title==='Host notes');
   qcSetHotStack(activeSlot,QC_WRITTEN_BOOK,idxOf);qc15UseLectern([x,y,z],QC_WRITTEN_BOOK);
   const savedLectern=qc15Lecterns.get(idx(x,y,z));
   playing=true;qcOpenBook(QC_WRITTEN_BOOK,savedLectern);
   const authorLine=$('qc-book-author')?.textContent;
   return {solo:solo?.book.author,host:network?.book.author,oldUncredited,draftUncredited:!qcBookMeta(draft,QC_WRITABLE_BOOK)?.book.author,authorTooltip,authorLine,lectern:savedLectern?.wear?.book.author};
  })()`);
  assert.deepEqual(book,{solo:'Local_Writer',host:'Server_Writer',oldUncredited:true,draftUncredited:true,authorTooltip:'Host notes\nAuthor: Server_Writer',authorLine:'Author: Server_Writer',lectern:'Server_Writer'});
  console.log('PASS local and authenticated-room signer names, legacy and draft compatibility, signed-book tooltip and lectern view');
  assert.deepEqual(log,[]);
 } else if(process.env.QC_VILLAGER_BREED_ONLY==='1'){
  await run("start(true,null,552,'survival',{type:'flat',biome:'Plains',structures:false,difficulty:'peaceful'})");
  const check=await run(`(()=>{
   const x=35,y=42,z=35;
   for(let dx=-3;dx<=8;dx++)for(let dz=-4;dz<=6;dz++)setBlock(x+dx,y-1,z+dz,3,true);
   function bed(a,c){setBlock(a,y,c,48,true);setBlock(a,y,c+1,116,true);return [a,y,c]}
   const a=bed(x+1,z-2),b=bed(x+3,z-2);
   const one=qcAddVillager({qcVillageId:'breed-fixture-one',qcProfession:'farmer',p:[x+.5,y,z+.5]});
   const two=qcAddVillager({qcVillageId:'breed-fixture-two',qcProfession:'librarian',p:[x+2.5,y,z+.5]});
   giveToHotbar(16,4,undefined,false);hotbar[activeSlot]=16;qcSyncHotStacks();
   const first=qcVillageFeed(one,16),repeated=!qcVillageFeed(one,16),second=qcVillageFeed(two,16);
   const atLimit=mobs.filter(m=>m.kind==='villager').length===2,after=P.inv[16];
   const c=bed(x+5,z-2);
   setBlock(c[0],c[1]+1,c[2]+1,3,true);const blocked=!qcVillageTryBirth(one);
   setBlock(c[0],c[1]+1,c[2]+1,0,true);
   const born=qcVillageTryBirth(one),child=mobs.find(m=>m.kind==='villager'&&m!==one&&m!==two);
   const exclusive=!qcVillageTryBirth(two)&&!qcVillageFeed(child,16)&&!qcVillageFeed(one,16);
   const payload=JSON.parse(JSON.stringify(qcVillageSave())),ageSaved=payload.find(row=>row.qcVillageId===child?.qcVillageId)?.qcBabyUntil;
   const frame=qc15ActorFrame({counter:0}).find(row=>row[10]?.id===child?.qcVillageId);
   const childMesh=child.mesh.scale.x;
   child.qcBabyUntil=Date.now()-1;qcStepBreedState(child,.05);
   const matured=child.qcBaby===0&&child.mesh.scale.x===1;
   const info=qcVillageBed(a);one.qcVillageBerth={...info,approach:[x+1,y,z]};
   qcVillageLieDown(one,info);isNight=true;
   const coverage=qcMobTargetBounds(one,new THREE.Box3()).containsPoint(new THREE.Vector3(one.x,one.y,one.z+1));
   const oldAim=aimMob;let used,awake;
   try{aimMob=()=>one;used=qcTryVillageInteract();awake=!one.qcVillageSleeping&&one.qcVillageBedWait>10}finally{aimMob=oldAim;isNight=false}

   const target=qcAddVillager({qcVillageId:'breed-remote-resident',qcProfession:'smith',p:[x+7.5,y,z+4.5]});
   const account=qc15NewAccount(),guestId='fixture-guest',packets=[],previous=qc15Room,previousRoster=qc15Roster;
   Object.assign(account,{p:[x+7.5,y,z+1.5,0,0],mode:'survival',inv:{16:2},hotbar:[16,0,0,0,0,0,0,0,0]});
   const r={id:'fixture-host',host:true,dim:qcDimension(),lastData:data,counter:0,patch:new Map(),accounts:new Map([[guestId,account]]),
    ws:{readyState:WebSocket.OPEN,bufferedAmount:0,send:raw=>packets.push(JSON.parse(raw))}};
   const dispatch=extra=>{account.lastVillagerUse=0;qc15RemoteAction(r,{id:guestId,action:'use',data:{slot:0,villager:target.qcVillageId,villageVerb:'feed',...extra}})};
   let remoteBlocked,remoteFed,remoteReplay,remoteInventory;
   try{
    qc15Room=r;qc15Roster=[{id:guestId,ready:true}];
    setBlock(x+7,y,z+2,3,true);setBlock(x+7,y+1,z+2,3,true);
    dispatch();remoteBlocked=account.inv[16]===2&&!target.qcVillageFedUntil;
    setBlock(x+7,y,z+2,0,true);setBlock(x+7,y+1,z+2,0,true);
    dispatch({item:32});remoteFed=account.inv[16]===1&&target.qcVillageFedUntil>Date.now();
    dispatch();remoteReplay=account.inv[16]===1;
    remoteInventory=packets.some(packet=>packet.type==='inventory'&&packet.to===guestId&&packet.data.inv[16]===1);
   }finally{qc15Room=previous;qc15Roster=previousRoster}
   return {first,repeated,second,atLimit,after,blocked,born,exclusive,ageSaved:!!ageSaved,networkAge:frame?.[7]>500,babyVisual:childMesh<.7,matured,coverage,used,awake,remoteBlocked,remoteFed,remoteReplay,remoteInventory,stillFood:P.inv[16]};
  })()`);
  assert.deepEqual(check,{first:true,repeated:true,second:true,atLimit:true,after:2,blocked:true,born:true,exclusive:true,ageSaved:true,networkAge:true,babyVisual:true,matured:true,coverage:true,used:true,awake:true,remoteBlocked:true,remoteFed:true,remoteReplay:true,remoteInventory:true,stillFood:2});
  console.log('PASS two fed adults, insufficient or obstructed beds, reachable extra bed, no duplicate birth, persistent baby age, maturation, right-click wake, and authoritative guest feeding');
  assert.deepEqual(log,[]);
 } else if(process.env.QC_VILLAGER_SLEEP_ONLY==='1'){
  await run("start(true,null,551,'creative',{type:'flat',biome:'Plains',structures:false,difficulty:'peaceful'})");
  const sleep=await run(`(()=>{
   const y=42,x=30,z=30;
   for(let dx=-3;dx<=9;dx++)for(let dz=-3;dz<=4;dz++)setBlock(x+dx,y-1,z+dz,3,true);
   const bed=(a,c,dir)=>{const [dx,dz]=QC15_BED_DIRS[dir],p=[a,y,c],q=[a+dx,y,c+dz];setBlock(...p,48,true);setBlock(...q,116,true);qc15BedDirs.set(idx(...p),dir);qc15BedDirs.set(idx(...q),dir);return p};
   const first=bed(x,z,0);
   const one=qcAddVillager({qcVillageId:'sleep-fixture-one',qcProfession:'farmer',p:[x-1.5,y,z+.5]});
   const two=qcAddVillager({qcVillageId:'sleep-fixture-two',qcProfession:'librarian',p:[x+1.5,y,z+.5]});
   const farmerMesh=one.mesh,librarianMesh=two.mesh;
   const tick=n=>{for(let i=0;i<n;i++){qcUpdateVillager(one,.05);qcUpdateVillager(two,.05)}};
   isNight=true;tick(180);
   const initial=[one,two].filter(m=>m.qcVillageSleeping),single=initial.length===1;
   const second=bed(x+5,z,1);tick(250);
   const sleeperCount=[one,two].filter(m=>m.qcVillageSleeping).length;
   const faceUp=[one,two].every(m=>new THREE.Vector3(0,0,1).applyQuaternion(m.mesh.quaternion).y>.98&&m.y>y+.5);
   const frame=qc15ActorFrame({counter:0}).filter(row=>row[10]?.id?.startsWith('sleep-fixture'));
   const sync=frame.length===2&&frame.every(row=>row[10].sleeping===true);
   const ghost=frame[0].slice();ghost[0]=9000;ghost[10]={...ghost[10],id:'sleep-guest-clone'};
   qc15ApplyActors([ghost]);const remote=qc15ActorModels.get(ghost[0]),remoteModel=remote?.mesh;
   const remoteSleeping=remote?.qcVillageSleeping&&remote.mesh.rotation.x<-1.5;
   ghost[10].sleeping=false;qc15ApplyActors([ghost]);
   const remoteSync=remoteSleeping&&!remote.qcVillageSleeping&&remote.mesh.rotation.x===0&&remote.mesh===remoteModel&&remote.qcProfession===ghost[10].role;
   qc15ApplyActors([]);
   const returnPoints=qcVillageSave().filter(row=>row.qcVillageId.startsWith('sleep-fixture')).every(row=>row.p[1]===y&&qcVillageFeet(Math.floor(row.p[0]),row.p[1],Math.floor(row.p[2])));
   const broken=[one,two].find(m=>m.qcVillageBerth?.foot[0]===second[0]);
   const head=qc15BedPair(second,48);
   setBlock(...head,0,true);tick(20);const brokenWoke=!broken?.qcVillageSleeping;
   const occupant=[one,two].find(m=>m.qcVillageBerth?.foot[0]===first[0]);
   qcVillageReleaseBedForPlayer(first);qc15Sleeping={foot:first};tick(100);
   const yielded=!occupant?.qcVillageSleeping;
   qc15Sleeping=null;tick(130);
   isNight=false;tick(12);
   const woke=[one,two].every(m=>!m.qcVillageSleeping&&Math.abs(m.mesh.rotation.x)<.01&&!m.qcVillageBerth&&qcVillageFeet(Math.floor(m.x),Math.floor(m.y),Math.floor(m.z)));
   return {single,sleeperCount,faceUp,sync,remoteSync,returnPoints,brokenWoke,yielded,woke,profession:one.qcProfession==='farmer'&&two.qcProfession==='librarian'&&one.mesh===farmerMesh&&two.mesh===librarianMesh};
  })()`);
  assert.deepEqual(sleep,{single:true,sleeperCount:2,faceUp:true,sync:true,remoteSync:true,returnPoints:true,brokenWoke:true,yielded:true,woke:true,profession:true});
  console.log('PASS villagers reserve beds, lie face-up, sync sleep, save safe positions, and wake safely without losing professions');
  assert.deepEqual(log,[]);
  process.exitCode=0;
 } else {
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
 await run("$('new-cancel').click();$('worlds-create').click();$('world-title').value='Flat camp';$('world-type').value='flat';$('seed-in').value='555';$('new-go').click(); if(!qcWorldLoading)throw Error('Creation did not start'); Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))");
 await poll(()=>run("qcWorldPendingPlay && !qcWorldLoading && worldLoaded && !!load(qc15SlotKey(qc15Slot))"));
 assert(await run("!playing && $('menu').classList.contains('hide') && !document.querySelector('#qc-world-load-error')"),'background creation should not return to menu');
 await run("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))");
 await poll(()=>run("playing && !qcWorldPendingPlay && worldLoaded && seed===555 && qc15SlotRow().name==='Flat camp'"));
 assert(await run("qc15Slots.length===3 && generatorVersion===qcGeneratorForSave(null) && worldConfig.allowCheats===false"));
 assert(await run("(()=>{const before=worldTime;runCmd('/time set midnight');return worldTime===before})()"));
 console.log('PASS background world creation resumes on visibility return, with reachable landscape CTA');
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
 // Keep this fixed four-house fixture on its original layout.
 await run("(async()=>{pause();const original=qcGeneratorForSave;qcGeneratorForSave=s=>s?original(s):17;try{await start(true,null,41853,'creative',{type:'biome',biome:'Plains',structures:true})}finally{qcGeneratorForSave=original}})()");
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
 console.log('PASS legacy villages, paths and accessible homes/workstations; same seed/save reproducibility; unchanged v14 and structures-off behavior');

 }
 await run("start(true,null,68271,'creative',{type:'biome',biome:'Winter',structures:true})");
 const igloo=await run(`(()=>{
  const row=qcIglooVillagers[0];if(!row)return null;
  const [px,y,pz]=row.p,x=px-2.5,z=pz-.5,ground=y+11,k=idx(x-3,y,z-2),loot=qcChestAt(k);
  const fixture={
   id:row.id,window:get(x+4,ground+2,z),snow:get(x,ground+5,z),torch:get(x+3,ground+2,z),
   cage:get(x+1,y,z),ladder:get(x,ground-1,z-2),hatch:get(x,ground,z-2),kind:qcGeneratedLoot.get(k)?.kind,
   version:generatorVersion,secondCage:get(x-1,y,z),lights:[get(x-3,y,z+1),get(x+3,y,z+1),get(x,y,z+2)],
   residents:mobs.filter(m=>m.qcVillageId?.startsWith(row.id)).map(m=>[m.qcVillageId,m.kind,m.x,m.y,m.z]),
   golden:loot.filter(slot=>slot?.[0]===QC_GOLD_APPLE).reduce((total,slot)=>total+slot[1],0),
   extra:loot.filter(Boolean).length-1,tileUsage:Object.keys(T).filter(id=>T[id]?.includes(QC_SNOW_BRICKS_TILE)).map(Number)
  };
  stepIceHeat(10);fixture.afterHeat=get(x+4,ground+2,z);return fixture;
 })()`);
 assert(igloo,'Winter test seed has no igloo');
 assert.deepEqual([igloo.window,igloo.snow,igloo.torch,igloo.cage,igloo.ladder,igloo.hatch,igloo.kind,igloo.golden,igloo.afterHeat],[56,15360,1656,111,8972,1832,'igloo',1,56]);
 assert(igloo.extra>=1);assert.deepEqual(igloo.tileUsage,[15360]);
 assert.equal(igloo.version,await run("qcGeneratorForSave(null)"));
 assert.equal(igloo.secondCage,111);assert.deepEqual(igloo.lights,[35,35,35]);
 assert.deepEqual(igloo.residents.map(row=>row.slice(0,2)),[[igloo.id,'zombie-villager'],[igloo.id+'-villager','villager']]);
 assert.equal(igloo.residents[0][2]-igloo.residents[1][2],5);
 const restored=await run(`(async()=>{
  const row=qcIglooVillagers[0], [x,y,z]=row.p;
  const p=[P.x,P.y,P.z], mode=gameMode, night=isNight;
  P.x=x>N/2?5:N-5;P.y=H-5;P.z=z>N/2?5:N-5;
  isNight=true;gameMode='survival';qcStepNaturalHostiles(20);
  [P.x,P.y,P.z]=p;gameMode=mode;isNight=night;
  const alive=()=>mobs.filter(m=>m.qcVillageId?.startsWith(row.id)&&m.hp>0&&!m.dead);
  if(alive().length!==2)return false;
  const saved=window.iglooFixture=JSON.parse(JSON.stringify(worldPayload()));
  await start(false,saved);
  if(alive().length!==2||!alive().some(m=>m.kind==='villager'))return false;
  await start(false,{...saved,qcVillagers:saved.qcVillagers.filter(m=>m.qcVillageId!==row.id+'-villager')});
  return alive().length===1&&alive()[0].kind==='zombie-villager';
 })()`);
 assert(restored,'Persistent resident records changed or a dead resident respawned');
 await run("start(false,{...iglooFixture,generatorVersion:16,qcVillagers:undefined,edits:{}})");
 const old=await run(`(async()=>{
  const row=qcIglooVillagers[0],[px,y,pz]=row.p,x=px-2.5,z=pz-.5;
  const before=[get(x-1,y,z),get(x-3,y+1,z-1),qcGeneratedLoot.get(idx(x-3,y,z+1))?.kind];
  const count=mobs.filter(m=>m.qcVillageId?.startsWith(row.id)).length;
  setBlock(x-1,y,z,3,true);
  const edited=JSON.parse(JSON.stringify(worldPayload()));
  await start(false,edited);
  return {version:generatorVersion,before,count,edit:get(x-1,y,z)};
 })()`);
 assert.deepEqual(old,{version:16,before:[0,1656,'igloo'],count:1,edit:3});
 await run("start(false,{...iglooFixture,generatorVersion:15,qcVillagers:undefined,edits:{}})");
 assert(await run("generatorVersion===15 && qcIglooVillagers.length===0 && ![...qcGeneratedLoot.values()].some(info=>info.kind==='igloo')"));
 console.log('PASS v17 two persistent neighboring igloo residents, ordinary basement torches, ice-safe upstairs lighting, no resurrection; v16 layout and player edits preserved, v15 unchanged');
 assert.deepEqual(log,[]);
 }
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:3,retryDelay:150}).catch(()=>{});
}
