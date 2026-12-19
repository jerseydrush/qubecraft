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
const root=await mkdtemp(join(tmpdir(),'qubecraft-bell-chrome-'));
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
  if(!await qcEnterWorld([true,null,63,'creative',{type:'flat',structures:false,allowCheats:true}],'overworld'))throw Error('world');
  show(true);gameMode='creative';cfg.lang='en';
  const groups=qcCreativeInventoryGroups(),ids=groups.flatMap(g=>g[3]),labels=new Map(groups.flatMap(g=>g[3].map(id=>[id,g[0]])));
  const check=(group,all)=>{
   for(const id of all)if(labels.get(id)!==group)throw Error((tr().items[id]||id)+' found in '+labels.get(id)+', expected '+group);
  };
  check('Music & lighting',Object.keys(QC_SONGS).map(Number));
  check('Doors & trapdoors',[...DOOR_CLOSED,QC_RS_IRON_DOOR,QC_RS_IRON_HATCH,...QC_HATCH_ITEMS]);
  check('Materials',[QC_RS_QUARTZ,323,QC14_GOLD_NUGGET,...(typeof QC_COPPER_NUGGET==='number'?[QC_COPPER_NUGGET]:[])]);
  check('Transport',[...QC_CART_TYPES,...QC_BOAT_TYPES.keys(),QC_HOPPER]);
  check('Fishing',[QC_ROD]);
  check('Wool & dyes',[QC_MAGENTA_DYE,QC_MAGENTA_WOOL,46]);
  check('Weapons',[...QC16_TIPPED.keys(),QC_TRIDENT]);
  check('Vines',[103,QC_BERRY_VINE]);
  check('Plants',[240,241]);
  check('Workstations',[29,30,QC15_SMOKER,QC15_BLAST_FURNACE,QC16_SMITH,QC16_FLETCH,QC16_CARTO,QC_STONECUTTER,QC_GRINDSTONE,QC_LOOM]);
  check('Chests',[QC_BARREL,QC_CHEST,QC_ENDER_CHEST,...(typeof QC_TRAPPED_CHEST==='number'?[QC_TRAPPED_CHEST]:[])]);

  const wood=groups.find(g=>g[0]==='Wood')[3];
  const shapes=new Set();
  for(const [log,planks] of QC_WOOD14_VARIANTS){
   const stairs=qcWoodStairItems.get(planks),slab=SLABS.find(row=>row[2]===planks)?.[0];
   check('Wood',[log,planks,stairs,slab]);
   if(wood.indexOf(stairs)!==wood.indexOf(planks)+1||wood.indexOf(slab)!==wood.indexOf(stairs)+1)throw Error('Wood order: '+planks);
   for(const [id,input,output] of [[stairs,6,4],[slab,3,6]]){
    if(!RECIPES.some(r=>r.out===id&&r.n===output&&r.req.length===1&&r.req[0][0]===planks&&r.req[0][1]===input))throw Error('Missing wood recipe '+id);
    const art=qcMakeItemIcon(id),pixels=art.getContext('2d').getImageData(0,0,32,32).data;
    const alpha=pixels.filter((_,i)=>i%4===3);if(!alpha.some(v=>v===0)||!alpha.some(v=>v===255))throw Error('Blank/flat wood icon '+id);
    shapes.add(art.toDataURL());
   }
   if(stairs!==49&&Array.from({length:8},(_,i)=>stairs+i).some(id=>qcStairs.get(id)?.block!==planks||!T[id]?.every((tile,i)=>tile===T[planks][i])))throw Error('Stair variants: '+planks);
  }
  if(shapes.size!==18)throw Error('Wood icons overlap: '+shapes.size);
  // Actual player physics: one occupied foot cell can be exited, two cannot.
  const x=45,y=36,z=43;
  show(false);gameMode='survival';
  setBlock(x,y-1,z,3);setBlock(x,y,z,5);
  const reset=()=>{Object.assign(P,{x:x+.5,y,z:z+.5,yaw:0,pitch:0,vx:0,vy:0,vz:0,fly:false,ground:true,hp:20,fallPeak:null});qcFootEscapeLayer=null;qcIceJumpCarry=false;bodyHeight=STAND_HEIGHT;};
  reset();jumping=true;
  for(let i=0;i<18;i++)physics(1/60);
  if(P.y<y+1||get(x,y,z)!==5)throw Error('Feet stayed trapped: '+P.y);
  setBlock(x,y+1,z,3);reset();jumping=true;
  for(let i=0;i<18;i++)physics(1/60);
  if(P.y!==y)throw Error('Jump passed through torso obstruction: '+P.y);
  jumping=false;
  // The same approach and headroom allow a longer leap from slippery ice.
  const jumpDistance=(floor,row,ceiling)=>{
   for(let a=20;a<=56;a++){
    setBlock(a,y-1,row,floor);
    if(ceiling)setBlock(a,y+2,row,56);
   }
   Object.assign(P,{x:23.5,y,z:row+.5,yaw:0,vx:0,vy:0,vz:0,ground:true,fly:false,hp:20,fallPeak:null});
   qcFootEscapeLayer=null;qcIceJumpCarry=false;bodyHeight=STAND_HEIGHT;joy.x=1;
   for(let i=0;i<68;i++)physics(1/60);
   const before=P.x;jumping=true;physics(1/60);jumping=false;
   for(let i=0;i<70&&!P.ground;i++)physics(1/60);
   joy.x=0;return P.x-before;
  };
  const ice=[jumpDistance(3,38,false),jumpDistance(56,40,false),jumpDistance(3,47,true),jumpDistance(56,49,true)];
  if(!(ice[1]>ice[0]*1.07&&ice[3]>ice[2]*1.05))throw Error('Ice jump distance: '+JSON.stringify(ice));

  for(let xx=68;xx<=80;xx++)for(let yy=35;yy<=39;yy++)for(let zz=52;zz<=58;zz++)setBlock(xx,yy,zz,9,true);
  const swimPlayer=(forward,pitched=0,jump=false)=>{
   Object.assign(P,{x:72.5,y:36.25,z:56.5,yaw:0,pitch:pitched,vx:0,vy:0,vz:0,fly:false,ground:false,fallPeak:null});
   gameMode='creative';qcResumeSwim=false;qcSwimming=false;joy.y=-forward;jumping=jump;
   physics(.05);joy.y=0;jumping=false;
   return [P.vz,P.vy];
  };
  const regular=swimPlayer(.8),fast=swimPlayer(1),up=swimPlayer(1,0,true);
  if(Math.abs(regular[0]+2.48)>.02||Math.abs(fast[0]+5)>.02||Math.abs(up[1]-2.643)>.02)throw Error('Player water pace '+JSON.stringify([regular,fast,up]));
  for(const kind of [QC_DROWNED_EGG,QC_DROWNED_SKELETON_EGG]){
   if(!spawnEggMob(kind,70.5,36.25,54.5))throw Error('Missing drowned mob '+kind);
   const mob=mobs.at(-1);
   mob.qcSwimGoal=[78.5,36.25,54.5];mob.timer=2;
   if(!qcDrownedSwim(mob,.1)||Math.abs(mob.x-70.633)>.015)throw Error('Drowned roaming pace '+mob.x);
   gameMode='survival';Object.assign(P,{x:78.5,y:mob.y-playerHeight()*.33+.36*qcMobAgeScale(mob),z:54.5});
   const before=mob.x;
   if(!qcDrownedSwim(mob,.1)||Math.abs(mob.x-before-.265)>.015)throw Error('Drowned chase pace '+kind);
   gameMode='creative';
  }

  // Leave creative search fixture in its starting state.
  show(true);gameMode='creative';
  if(!matchCreativeItem(LAVA_SOURCE,'лава')||!matchCreativeItem(LAVA_SOURCE,'блок лавы')||matchCreativeItem(LAVA_SOURCE,'ведро лавы'))throw Error('Lava block search');
  for(const fluid of [LAVA_SOURCE,LAVA_FLOW]){
   setBlock(41,36,56,fluid,true);Object.assign(P,{x:41.5,y:36,z:59.5,yaw:0,pitch:-.42});
   pickBlock();if(hotbar[activeSlot]!==LAVA_SOURCE)throw Error('Pick lava '+fluid);
   const hit=ray(false,false,false,true);
   if(get(...hit.c)!==fluid)throw Error('Aim at lava '+fluid);
   qcPlaceBlock(3,hit,fluid);
   if(get(41,36,56)!==3||lavaSources.has(idx(41,36,56)))throw Error('Solid did not replace lava '+fluid);
  }

  // Dropping a whole stack from a full inventory frees room immediately.
  const originalInv=P.inv,originalBar=hotbar.slice(),originalSlot=activeSlot,originalStacks=qcStackSave(),originalRefs=qcHotStackRefs.map(r=>r?.slice()??null);
  try{
   P.inv={4:64*QC_INVENTORY_CAP};hotbar.fill(0);activeSlot=0;
   qcLoadStacks(null);qcSetHotStack(0,4,0);
   if(qcInventoryUsed()!==QC_INVENTORY_CAP||qcInventoryRoom(LAVA_SOURCE)!==0)throw Error('Full inventory fixture');
   dropHeldItem(false);
   if(qcInventoryUsed()!==QC_INVENTORY_CAP)throw Error('Dropping one item freed a non-empty stack');
   dropHeldItem(true);
   if(qcInventoryUsed()!==QC_INVENTORY_CAP-1||!qcCreativeAcquire(LAVA_SOURCE,1))throw Error('Dropped stack did not free a slot');
  }finally{
   P.inv=originalInv;hotbar=originalBar;activeSlot=originalSlot;qcLoadStacks({invStacks:originalStacks,hotStacks:originalRefs});
  }


  // Aimed flow blocks pickup of a real source farther down the same ray.
  const levelY=42,pos=[92,levelY,63],far=[92,levelY,61];
  setBlock(...far,9,true);flow(...pos,1,9);
  Object.assign(P,{x:92.5,y:41.6,z:65.5,yaw:0,pitch:-.47});eyeOffset=1.62;
  const hit=qcBucketTrace();
  if(hit?.source!==false||hit.pos.join()!==pos.join()||qcBucketRay()||qcUseBucket(true,QC_BUCKET))throw Error('Bucket collected or looked past flow: '+JSON.stringify(hit));
  if(!qcUseBucket(true,QC_WATER_BUCKET)||waterHeight(...pos)!==waterHeight(...far)||waterHeight(...pos)!==16||!qcWaterSourceAt(...pos,9))
   throw Error('Poured source has a lower surface');
  if(!qcUseBucket(true,QC_BUCKET)||get(...pos)!==0||get(...far)!==9)throw Error('The bucket did not take the aimed source');
  // Restore a real two-layer section drained by an actual sponge.
  const pond=[101,40,90],px=pond[0],py=pond[1],pz=pond[2];
  for(let dx=-6;dx<=6;dx++)for(let dz=-6;dz<=6;dz++){
   const ax=px+dx,az=pz+dz,wall=Math.abs(dx)===6||Math.abs(dz)===6;
   setBlock(ax,py-2,az,3,true);
   setBlock(ax,py-1,az,wall?3:9,true);setBlock(ax,py,az,wall?3:9,true);
  }
  if(!qcSpongeAbsorb(pond,9)||get(...pond)!==0||get(px,py-1,pz)!==0)throw Error('Sponge fixture did not drain');
   for(let i=0;i<16;i++)stepWater(.53);
  if(get(...pond)||get(px,py-1,pz))throw Error('Quiet ocean immediately undid the sponge');
  qcPourWaterSource(px,py-1,pz,9);
  if(get(...pond)!==0)throw Error('Pouring water made it climb upwards');
  for(let i=0;i<220&&!qcWaterSourceAt(...pond,9);i++)stepWater(.53);
  if(!qcWaterSourceAt(...pond,9)||waterHeight(...pond)!==16)throw Error('Drained ocean did not regenerate');
  const single=[114,43,92];
  setBlock(single[0],single[1]-1,single[2],3,true);qcPourWaterSource(...single,9);
  for(let i=0;i<12;i++)stepWater(.53);
  if(get(single[0],single[1]+1,single[2])!==0||qcWaterSourceAt(single[0]+1,single[1],single[2],9))throw Error('Single water source replicated or rose');


  const pearl=[88,42,84];
  setBlock(88,41,84,3,true);setBlock(87,41,84,3,true);setBlock(89,41,84,3,true);
  qcPourWaterSource(87,42,84,210);qcPourWaterSource(89,42,84,9);flow(...pearl,1,210);
  for(let i=0;i<15;i++)stepWater(.53);
  if(get(...pearl)!==210||qcWaterSourceAt(...pearl,210))throw Error('Different waters formed a new pearl source');
  qcPourWaterSource(89,42,84,210);
  for(let i=0;i<40&&!qcWaterSourceAt(...pearl,210);i++)stepWater(.53);
  if(!qcWaterSourceAt(...pearl,210)||waterHeight(...pearl)!==16)throw Error('Pearl sources did not refill the gap');
  const pearlFlow=[92,42,63];flow(...pearlFlow,1,210);
  Object.assign(P,{x:92.5,y:41.6,z:65.5,yaw:0,pitch:-.47});eyeOffset=1.62;
  if(qcUseBucket(true,QC_BUCKET)||!qcUseBucket(true,QC_PEARL_BUCKET)||!qcWaterSourceAt(...pearlFlow,210))throw Error('Pearl bucket source/flow behavior');

  const queries=[['White Disc','Music & lighting',QC_GHAST_DISC],['Незерский кварц','Materials',QC_RS_QUARTZ],['Iron Nugget','Materials',323],['Magenta Dye','Wool & dyes',QC_MAGENTA_DYE]];
  openInv(false,false);
  for(const [query,group,id] of queries){
   $('inv-search').value=query;openInv(false);
   const node=$('inv-grid').querySelector('[data-qc-inv-item="'+id+'"]');
   if(!node)throw Error('Search lost '+query);
   let head=node.previousElementSibling;while(head&&!head.classList.contains('inv-heading'))head=head.previousElementSibling;
   if(head?.textContent!==group)throw Error('Search heading for '+query+' is '+head?.textContent);
  }
  return {groups:groups.length,count:ids.length,duplicates:ids.length-new Set(ids).size,invalid:ids.filter(id=>!validItem(id)).length};
 });
 assert.equal(result.duplicates,0);assert.equal(result.invalid,0);assert(result.count>700);
 assert.deepEqual(log,[]);
 console.log('PASS actual creative catalogue groups, all unique/valid, music/blocks/Tools/transport and language search',result);
} finally {
 if(ws?.readyState===1)ws.send(JSON.stringify({id:99999999,method:'Browser.close'}));
 if(child.exitCode===null)await Promise.race([once(child,'exit'),pause(1500)]).catch(()=>{});
 ws?.terminate();if(child.exitCode===null)child.kill();game.server.closeAllConnections?.();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 if(disk)await rm(disk,{recursive:true,force:true,maxRetries:4,retryDelay:150}).catch(()=>{});
}
