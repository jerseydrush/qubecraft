import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode=process.env.QC_STATIONS_NET_MODE||'lan';
const relay=process.env.QC_STATIONS_NET_RELAY||'';
const three=process.env.QC_STATIONS_NET_THREE_FILE?await readFile(process.env.QC_STATIONS_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-stations-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_STATIONS_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-stations-chrome-'));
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






 const runCraft=await page();
 const craftReport=await runCraft(async()=>{
  if(!await qcEnterWorld([true,null,20262,'survival',{type:'flat',structures:false,allowCheats:true}],'overworld'))throw Error('world load failed');
  show(true);hasStarted=true;cfg.lang='ru';
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  const find=id=>document.querySelector('#craft-grid [data-qc-craft-output="'+id+'"]');
  const search=query=>{const field=$('craft-search');field.value=query;field.dispatchEvent(new Event('input'))};
  const kinds=['pick','axe','shovel','sword','hoe'];
  const ids=kinds.flatMap(kind=>[...QC_TOOL_IDS[kind].slice(0,5),QC_COPPER_TOOLS[kind],QC_PEARL_TOOLS[kind]]).concat(QC_ROD,92);
  openInv(false,false);$('tab-craft').click();
  for(const id of ids)assert(find(id)?.getClientRects().length,'missing visible recipe: '+id);
  for(const kind of kinds)assert(!find(QC_TOOL_IDS[kind][5]),'netherite still requires smithing');
  const pick=QC_TOOL_IDS.pick[0],axe=QC_TOOL_IDS.axe[0],shovel=QC_TOOL_IDS.shovel[0];
  for(const id of [pick,axe,shovel]){
   search(tr().items[id]);
   assert(!find(id).classList.contains('hide'),'search misses '+id);
   assert(find(id).textContent.includes(tr().items[id]),'no recipe label '+id);
  }
  search('');giveToHotbar(20,6);giveToHotbar(57,6);openInv(true);
  for(const id of ids)assert(find(id).disabled,'inventory must require workbench for '+id);
  giveToHotbar(31,3);giveToHotbar(95,1);openInv(true);
  assert(!find(37).disabled&&!find(79).disabled,'shears and flint and steel are hand recipes');
  const recipe=id=>RECIPES.findIndex(r=>r.out===id);
  const count=id=>P.inv[id]||0;
  const handBefore=[count(37),count(79),count(31),count(95)];
  find(37).click();qc15CraftRecipe(recipe(79));
  assert(count(37)===handBefore[0]+1&&count(79)===handBefore[1]+1&&count(31)===handBefore[2]-3&&count(95)===handBefore[3]-1,'both hand recipes craft and spend their ingredients');
  const stock=JSON.stringify(P.inv);qc15CraftRecipe(recipe(shovel));
  assert(JSON.stringify(P.inv)===stock,'host rejects a three-ingredient shovel without a workbench');
  assert(find(pick).textContent.includes('\u041d\u0443\u0436\u0435\u043d \u0432\u0435\u0440\u0441\u0442\u0430\u043a'),'no localized crafting-table hint');
  const before=[count(20),count(57),count(pick)];
  find(pick).click();assert(before.every((n,i)=>n===count([20,57,pick][i])),'inventory crafts a table-only tool');
  const x=32,y=MIN_Y+30,z=32;
  for(let dz=0;dz<4;dz++)setBlock(x,y,z+dz,0,true);
  setBlock(x,y,z,29,true);
  qcCloseInventory(false);
  Object.assign(P,{x:x+.5,y:y+.5-eyeOffset,z:z+2.7,yaw:0,pitch:0});
  assert(ray()?.c.join(',')===[x,y,z].join(','),'ray reaches crafting table');
  assert(act(true,false)&&!$('inv').classList.contains('hide'),'right-click opens table');
  assert(!find(pick).disabled&&!find(axe).disabled&&!find(pick).textContent.includes('\u041d\u0443\u0436\u0435\u043d \u0432\u0435\u0440\u0441\u0442\u0430\u043a'),'table unlocks recipes');
  find(pick).click();
  assert(count(pick)===before[2]+1&&count(20)===before[0]-3&&count(57)===before[1]-2,'crafting consumes three alternative planks and two sticks');
  qc15CraftRecipe(RECIPES.findIndex(r=>r.out===axe));
  assert(count(axe)===1&&count(20)===before[0]-6&&count(57)===before[1]-4,'network crafting uses the same ingredients');
  for(const id of [shovel,QC_TOOL_IDS.sword[0],QC_TOOL_IDS.hoe[0],QC_ROD,92]){
   for(const [ingredient,n] of RECIPES[recipe(id)].req){
    const material=ingredient===4?20:ingredient;
    if(count(material)<n)giveToHotbar(material,n-count(material));
   }
   openInv(true);const n=count(id);
   assert(!find(id).disabled,'workbench must unlock '+id);
   find(id).click();assert(count(id)===n+1,'workbench craft failed for '+id);
  }
  return ids.length;
 });
 assert.equal(craftReport,37);
 console.log('PASS 37 workbench recipes stay visible; shears and flint and steel craft in the inventory');
 const run=await page();
 const report=await run(async()=>{
  if(!await qcEnterWorld([true,null,20261,'survival',{type:'flat',structures:false,allowCheats:true}],'overworld'))throw Error('world load failed');
  show(true);hasStarted=true;
  const ensure=(ok,label)=>{if(!ok)throw Error(label)};
  const topY=H-1;
  const oldTop=get(10,topY,10);setBlock(10,topY,10,3);
  ensure(qc16MapColumn(10,10).y===topY,'survey samples the highest buildable block');
  setBlock(10,topY,10,oldTop);
  for(const id of [QC16_SMITH,QC16_FLETCH,QC16_CARTO,QC16_TEMPLATE,QC16_EMPTY_MAP,QC16_MAP])ensure(validItem(id),'station item registered');
  ensure(!RECIPES.some(r=>QC_NETHERITE_ARMOR.includes(r.out)||QC_TOOL_BY_ID.get(r.out)?.tier===5),'old netherite recipe still present');
  ensure(RECIPES.some(r=>r.out===QC16_TEMPLATE&&r.n===2&&r.req.some(([id,n])=>id===89&&n===7)),'template duplication');
  const diamond=QC_DIAMOND_ARMOR[0],nether=QC_NETHERITE_ARMOR[0];
  giveToHotbar(diamond,1,[{r:qcGearMax(diamond)-23,e:{protection:2}}]);giveToHotbar(QC_NETHERITE_INGOT,1);
  ensure(!qc16StationCommit(QC16_SMITH,{first:diamond,index:0}),'smith should require template');
  giveToHotbar(QC16_TEMPLATE,1);
  ensure(qc16StationCommit(QC16_SMITH,{first:diamond,index:0}),'smith commit');
  ensure(qcWearValue(nether,qcInvWear[nether][0])===qcGearMax(nether)-23&&qcEnchantments(qcInvWear[nether][0]).protection===2&&!P.inv[diamond]&&!P.inv[QC16_TEMPLATE]&&!P.inv[QC_NETHERITE_INGOT],'smith preserves wear + enchantments and consumes inputs');
  // The Creative catalogue uses this acquisition path rather than the empty-map action.
  gameMode='creative';P.x=16;P.z=16;
  const surveyY=MIN_Y+H-4;
  for(let u=0;u<8;u++)for(let v=0;v<16;v++)for(let d=0;d<5;d++)setBlock(u*2+1,surveyY-d,v*2+1,9,true);
  for(let u=8;u<16;u++)for(let v=0;v<16;v++)setBlock(u*2+1,surveyY,v*2+1,u<12?210:56,true);
  ensure(qcCreativeAcquire(QC16_MAP,1),'acquire a filled map directly from Creative');
  const survey=qcInvWear[QC16_MAP]?.[0]?.qcMap;
  ensure(survey?.cells[0]==='8'&&survey.cells[8]==='e'&&survey.cells[15]==='5','survey distinguishes deep water and snow: '+survey?.cells?.slice(0,16));
  ensure(qcSetHotStack(activeSlot,QC16_MAP,0),'hold Creative map');
  playing=true;qcViewMode=0;document.getElementById('chat-box').classList.add('hide');
  const target=new THREE.WebGLRenderTarget(256,192),prior=renderer.getRenderTarget(),aspect=handCam.aspect;
  try{
   renderer.setRenderTarget(target);renderer.clear();handCam.aspect=4/3;handCam.updateProjectionMatrix();
   renderHand(performance.now(),.016);
   const pixels=new Uint8Array(256*192*4);renderer.readRenderTargetPixels(target,0,0,256,192,pixels);
   let blue=0,snow=0;
   for(let i=0;i<pixels.length;i+=4){const [r,g,b]=pixels.subarray(i,i+3);
    if(b>g&&g>r&&b-r>8)blue++;
    if(r>170&&g>175&&b>175&&b>=r)snow++;
   }
   ensure(blue>40&&snow>40,'held map terrain is actually visible in WebGL: '+blue+' water, '+snow+' snow pixels');
  }finally{
   renderer.setRenderTarget(prior);target.dispose();handCam.aspect=aspect;handCam.updateProjectionMatrix();
  }
  delete qcInvWear[QC16_MAP];renderHand(performance.now(),.016);
  ensure(qcInvWear[QC16_MAP]?.[0]?.qcMap?.cells===survey.cells,'legacy blank filled map surveys terrain when held');
  qcTakeInvStack(QC16_MAP,0,1);gameMode='survival';
  giveToHotbar(QC16_EMPTY_MAP,2);
  P.x=16;P.z=16;ensure(qc16StationInteract(0,QC16_EMPTY_MAP),'use first map');
  P.x=48;P.z=16;ensure(qc16StationInteract(0,QC16_EMPTY_MAP),'use second map');
  const mapA=qcInvWear[QC16_MAP][0],mapB=qcInvWear[QC16_MAP][1];
  ensure(mapA.qcMap.x===0&&mapB.qcMap.x===32&&mapA.qcMap.cells.length===256&&!P.inv[QC16_EMPTY_MAP],'mapped two neighboring terrain areas');
  const mapSlot=activeSlot;
  hotbar.fill(0);qcHotStackRefs.fill(null);qcOffHand=null;
  ensure(qcSetHotStack(mapSlot,QC16_MAP,0),'bind first map');qcOffHand=[QC16_MAP,1];
  playing=true;qcViewMode=0;document.getElementById('chat-box').classList.add('hide');
  renderHand(performance.now(),.016);
  const firstMapArt=qcHeldSurveyMaps[1]?.mesh.material.map,secondMapArt=qcHeldSurveyMaps[0]?.mesh.material.map;
  ensure(firstMapArt?.image.width===36&&secondMapArt?.image.width===36&&firstMapArt!==secondMapArt,'both held maps render their own real pixels, without use');
  const expected=qc16MapCanvas(mapA);
  ensure(firstMapArt.image.toDataURL()===expected.toDataURL(),'visible map matches surveyed terrain');
  renderHand(performance.now(),.016);ensure(qcHeldSurveyMaps[1].mesh.material.map===firstMapArt,'unchanged map reuses texture');
  qcRenderHeldSurveyMaps(true);ensure(qcHeldSurveyMaps[0].mesh.parent===qcAvatarLeftArm&&qcHeldSurveyMaps[1].mesh.parent===qcAvatarRightArm,'F5 uses arm mounts');
  let disposed=0;for(const tex of [firstMapArt,secondMapArt])tex.addEventListener('dispose',()=>disposed++);
  qcOffHand=[0,0];hotbar[mapSlot]=0;qcRenderHeldSurveyMaps();ensure(disposed===2,'deselecting both maps disposes per-hand textures');
  ensure(qc16StationCommit(QC16_CARTO,{index:0,other:1}),'combine maps');
  const combined=qcInvWear[QC16_MAP][0];
  ensure(qcWearForSave(qcInvWear,P.inv)[QC16_MAP]?.[0]?.qcMap?.w===64,'save retains map inventory metadata');
  ensure(combined.qcMap.w===64&&P.inv[QC16_MAP]===1,'map merged without duplication');
  giveToHotbar(QC_ITEM_FRAME,1);
  const x=30,y=MIN_Y+22,z=30;
  for(let d=1;d<=4;d++)setBlock(x,y,z+d,0);
  setBlock(x,y,z,3);
  P.x=x+.5;P.y=y+.5-eyeOffset;P.z=z+3.2;P.yaw=0;P.pitch=0;
  ensure(qcFrameInteract(true,QC_ITEM_FRAME,false),'frame placement');
  ensure(qcFrameInteract(true,QC16_MAP,false,1),'actual frame insertion');
  const key=idx(x,y,z)*6+5,frame=qcFrames.get(key);
  ensure(frame?.item===QC16_MAP&&frame.wear[0].qcMap.w===64&&!!qcFrameMeshes.get(key)?.userData.mapArt&&!P.inv[QC16_MAP],'rendered saved map texture in frame');
  const payload=worldPayload();qcFrameRestore(payload);
  ensure(qcFrames.get(key)?.wear[0].qcMap.w===64&&!!qcFrameMeshes.get(key)?.userData.mapArt,'frame art restored');
  const chest=qcLootSlots(idx(x,y,z),{kind:'bastion'});ensure(chest.some(item=>item?.[0]===QC16_TEMPLATE),'Nether bastion template loot');
  const fletching=qc16StationFletchRecipes()[0];
  if(fletching){for(const [id,n] of fletching.req)giveToHotbar(id,n);ensure(qc16StationCommit(QC16_FLETCH,{first:fletching.out})&&P.inv[fletching.out]>=fletching.n,'fletching result');}
  qc16StationScreen(QC16_CARTO);ensure(!!document.querySelector('#qc16-station[role=dialog]'),'station interface present');document.querySelector('#qc16-station button:last-child').click();
  const grindRecipe=RECIPES.find(r=>r.out===QC_GRINDSTONE);
  ensure(grindRecipe?.n===1&&JSON.stringify(grindRecipe.req)===JSON.stringify([[57,2],[9013,1],[4,2]]),'canonical grindstone recipe');
  const grind=[x+5,y,z];for(let d=1;d<=5;d++){setBlock(grind[0],y,z+d,0);setBlock(grind[0],y+1,z+d,0);}setBlock(...grind,QC_GRINDSTONE);
  ensure(boxes(...grind,QC_GRINDSTONE).length>=8&&qcMakeItemIcon(QC_GRINDSTONE).getContext('2d').getImageData(0,0,32,32).data.some((v,i)=>i%4===3&&v>0),'visible 3D grindstone and inventory icon');
  const heldGrind=qcMakeHeld(QC_GRINDSTONE);ensure(heldGrind.children.some(n=>n.geometry?.attributes.position.count>24),'held model has multiple shapes');disposeMesh(heldGrind,false);
  const pick=QC_TOOL_IDS.pick[2],max=qcGearMax(pick);
  giveToHotbar(pick,2,[{r:40,e:{efficiency:2}},{r:30,e:{unbreaking:1}}]);
  ensure(!qcGrindstonePlan({first:pick,index:0,other:0}),'cannot combine one stack with itself');
  Object.assign(P,{x:grind[0]+.5,y:grind[1]+.6-eyeOffset,z:grind[2]+3.2,yaw:0,pitch:0});
  const grindHit=ray();ensure(grindHit&&get(...grindHit.c)===QC_GRINDSTONE,'aim ray reaches the 3D grindstone');
  ensure(act(true,false),'ordinary grindstone interaction');
  let dialog=document.querySelector('#qc16-station[role=dialog]');ensure(dialog?.getAttribute('aria-label')==='Grindstone','opened grindstone');
  const [input,second]=dialog.querySelectorAll('select');input.value=pick+':0';input.dispatchEvent(new Event('change'));second.value='1';second.dispatchEvent(new Event('change'));
  dialog.querySelector('button').click();
  ensure(P.inv[pick]===1&&qcWearValue(pick,qcInvWear[pick][0])===70+Math.floor(max*.05)&&Object.keys(qcEnchantments(qcInvWear[pick][0])).length===0&&!document.querySelector('#qc16-station'),'two damaged items combine with bonus and none of their enchantments');
  giveToHotbar(pick,1,[{r:max-3,e:{mending:1}}]);
  ensure(qc16StationCommit(QC_GRINDSTONE,{first:pick,index:1,other:null}),'disenchant one');
  ensure(qcWearValue(pick,qcInvWear[pick][1])===max-3&&!Object.keys(qcEnchantments(qcInvWear[pick][1])).length,'one-item disenchant preserves damage');
  ensure(qc16StationCommit(QC_GRINDSTONE,{first:pick,index:0,other:1})&&P.inv[pick]===1&&qcWearValue(pick,qcInvWear[pick]?.[0])===max,'repair capped at maximum');
  const book=QC_ENCHANT_BOOKS.keys().next().value;giveToHotbar(book,1);
  ensure(qc16StationCommit(QC_GRINDSTONE,{first:book,index:0,other:null})&&P.inv[QC_PLAIN_BOOK]===1&&!P.inv[book],'enchanted book becomes a regular book');
  const supportFace=[1,0,0,2,2,1],supportEdge=[0,0,16,0,16,16];
  for(let mount=0;mount<6;mount++){
   const offset=qcGrindstoneSupportOffsets[mount],pos=[40+mount*5,25,40],anchor=pos.map((v,i)=>v+offset[i]);
   for(let depth=-4;depth<=1;depth++)setBlock(...pos.map((v,i)=>v+offset[i]*depth),0,true);
   setBlock(...anchor,3,true);giveToHotbar(QC_GRINDSTONE,1);ensure(qcSetHotStack(activeSlot,QC_GRINDSTONE,0),'hold grindstone '+mount);
   Object.assign(P,{x:pos[0]+.5-offset[0]*2.7,y:pos[1]+.5-offset[1]*2.7-eyeOffset,z:pos[2]+.5-offset[2]*2.7,
    yaw:Math.atan2(-offset[0],-offset[2]),pitch:Math.asin(offset[1])});
   ensure(ray()?.c.join(',')===anchor.join(','),'ray reaches mount face '+mount);
   act(true,false);ensure(get(...pos)===QC_GRINDSTONE&&qcTorchMount(...pos)===mount,'place on face '+mount);
   const face=supportFace[mount]+(supportEdge[mount]===16?3:0);
   ensure(boxes(...pos,QC_GRINDSTONE).some(part=>part[face]===supportEdge[mount]),'visible bracket touches support face '+mount);
   const snapshot=worldPayload();qcRestoreBlockAxes(snapshot);
   ensure(qcTorchMount(...pos)===mount,'saved mount restored '+mount);
   const mountRay=ray();ensure(mountRay?.c.join(',')===pos.join(','),'ray reaches mounted model '+mount);
   ensure(act(true,false)&&document.querySelector('#qc16-station[role=dialog]')?.getAttribute('aria-label')==='Grindstone','mounted workstation opens '+mount);
   document.querySelector('#qc16-station button:last-child').click();
   const before=drops.filter(d=>d.id===QC_GRINDSTONE).length;
   setBlock(...anchor,0,true);setBlock(...anchor,3,true);setBlock(...anchor,0,true);
   ensure(!get(...pos)&&drops.filter(d=>d.id===QC_GRINDSTONE).length===before+1,'support removal drops exactly once '+mount);
  }
  gameMode='creative';ownedOnly=false;openInv(false,false);
  const ammoIds=[84,85,300,303,QC_TABLE_EGG],summonEgg=EGGS.keys().next().value;
  ensure(qcStackLimit(summonEgg)===64&&qcStackLimit(93)===64,'spawn eggs and ordinary arrows unchanged');
  for(const id of ammoIds){
   ensure(qcStackLimit(id)===16,'ammo stack limit: '+id);
   giveToHotbar(id,33);ensure(qcStackList(id).join(',')==='16,16,1','real inventory separates ammo above 16: '+id);
  }
  const beforeAmmo=worldPayload();qcLoadStacks(beforeAmmo);
  for(const id of ammoIds)ensure(qcStackList(id).join(',')==='16,16,1','persisted ammo stack boundaries '+id);
  qcLoadStacks({...beforeAmmo,invStacks:[[303,[33]]]});
  ensure(P.inv[303]===33&&qcStackList(303).join(',')==='16,16,1','legacy 33-item Eye is split with no loss');
  const storedAmmo=qcChestArray([[303,64],[303,64],[303,64],[303,64],[303,64]],5);
  ensure(storedAmmo.filter(Boolean).length===20&&storedAmmo.every(row=>row?.[1]===16),'overflowing transport storage splits all old stacks without loss');
  const account=qc15NewAccount();account.inv={303:64};account.invStacks=[[303,[64]]];
  qc15WithPlayer(account,()=>ensure(qcStackList(303).join(',')==='16,16,16,16','host-authoritative guest inventory normalizes old limit'));
  ensure(account.inv[303]===64&&account.invStacks.find(([id])=>id===303)?.[1].join(',')==='16,16,16,16','host persists the same 16-item boundaries');
  const ironSearch=[['en','iron chestplate','Iron Chestplate'],['ru','\u0436\u0435\u043b\u0435\u0437\u043d\u044b\u0439 \u043d\u0430\u0433\u0440\u0443\u0434\u043d\u0438\u043a','\u0416\u0435\u043b\u0435\u0437\u043d\u044b\u0439 \u043d\u0430\u0433\u0440\u0443\u0434\u043d\u0438\u043a'],['uk','\u0437\u0430\u043b\u0456\u0437\u043d\u0438\u0439 \u043d\u0430\u0433\u0440\u0443\u0434\u043d\u0438\u043a','\u0417\u0430\u043b\u0456\u0437\u043d\u0438\u0439 \u043d\u0430\u0433\u0440\u0443\u0434\u043d\u0438\u043a'],['es','peto de hierro','Peto de hierro']];
  for(const [locale,query,label] of ironSearch){cfg.lang=locale;const field=document.querySelector('#inv-search');field.value=query;field.dispatchEvent(new Event('input'));ensure(document.querySelector('#inv-grid [data-qc-inv-item="66"]')?.getAttribute('aria-label')?.startsWith(label),'creative iron search: '+locale);}
  cfg.lang='en';
  const materials=[['Leather',QC_LEATHER_ARMOR],['Wooden',QC_WOOD_ARMOR],['Stone',QC_STONE_ARMOR],['Copper',QC_COPPER_ARMOR],['Iron',[65,66,67,68]],['Golden',QC_GOLD_ARMOR],['Diamond',QC_DIAMOND_ARMOR],['Pearlescent',QC_PEARL_ARMOR],['Netherite',QC_NETHERITE_ARMOR]];
  for(const [label,items] of materials)for(const id of items)ensure(tr().items[id]?.startsWith(label+' '),'material-specific armor label: '+id);
  openInv(true,true);ensure(document.querySelector('#craft-grid [data-qc-craft-output="66"]')?.textContent.includes('Iron Chestplate'),'craft label');
  return {maps:true,frames:true,smithing:true,loot:true,fletching:!!fletching};
 });
 assert.deepEqual(report,{maps:true,frames:true,smithing:true,loot:true,fletching:true});
 console.log('PASS Creative and legacy maps show visible WebGL terrain; survival survey, merge and frame persistence; smithing, loot and fletching');
 console.log('PASS grindstone model, canonical recipe, real interaction, repair and disenchant');
 console.log('PASS iron armor creative search in four locales; all armor tiers and recipe use material names');
} finally {
 ws?.close();child.kill();await game.close();
 const tmp=await realpath(tmpdir());
 for(const candidate of [root,disk].filter(Boolean)){
  const resolved=await realpath(candidate).catch(()=>null);
  if(resolved&&dirname(resolved).toLowerCase()===tmp.toLowerCase()&&/qubecraft-stations-(chrome|disk)-[a-z0-9]+$/i.test(resolved))await rm(resolved,{recursive:true,force:true,maxRetries:8,retryDelay:150});
 }
}
