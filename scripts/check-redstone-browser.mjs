import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';
import WebSocket from 'ws';
const mode='standalone-free';
const relay=process.env.QC_BED_NET_RELAY||'';
const three=process.env.QC_BED_NET_THREE_FILE?await readFile(process.env.QC_BED_NET_THREE_FILE):null;
const disk=mode==='private'?await mkdtemp(join(tmpdir(),'qubecraft-bed-disk-')):null;
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:mode==='lan'});
await game.ready;
game.server.listen(Number(process.env.QC_BED_NET_HTTP_PORT)||0,'127.0.0.1');
await once(game.server,'listening');
const base='http://127.0.0.1:'+game.server.address().port;
const log=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,ms=30000){
 const until=Date.now()+ms;let error;
 do{try{const v=await fn();if(v)return v}catch(e){error=e}await pause(85)}while(Date.now()<until);
 throw error||new Error('Timed out waiting for browser state');
}
const root=await mkdtemp(join(tmpdir(),'qubecraft-redstone-chrome-'));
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






 const host=await page();
 await host(async()=>await start(true,null,59104,'creative',{type:'flat',biome:'Plains',difficulty:'peaceful',allowCheats:true,structures:false}));
 await host("cfg.captureMouse=false;show(true);$('worlds').classList.add('hide');$('world-create').classList.add('hide');$('qc-profile-screen').classList.add('hide');$('qc-language-screen').classList.add('hide');");
 const dustArt=await host(()=>{
  const atlasColors=signal=>{
   const tile=T[QC_RS_WIRE+signal][0],x=qcAtlasTileX(tile),y=qcAtlasPixelY(tile);
   const pixels=cx.getImageData(x,y,16,16).data,colors=new Set();let light=0,opaque=0;
   for(let i=0;i<pixels.length;i+=4){
    colors.add([pixels[i],pixels[i+1],pixels[i+2]].join(','));
    light+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
    opaque+=+(pixels[i+3]===255);
   }
   return {shades:colors.size,light:light/256,opaque};
  };
  const art=document.createElement('canvas');art.width=art.height=32;
  const pen=art.getContext('2d');qcPaintItem(pen,QC_REDSTONE_DUST);
  const sprite=pen.getImageData(0,0,32,32).data,spriteColors=new Set();let coverage=0;
  for(let i=0;i<sprite.length;i+=4)if(sprite[i+3]){coverage++;spriteColors.add(sprite[i]);}
  return [atlasColors(0),atlasColors(15),coverage,spriteColors.size];
 });
 assert(dustArt[0].shades>=4&&dustArt[1].shades>=4&&dustArt[0].opaque===256&&dustArt[1].opaque===256);
 assert(dustArt[1].light>dustArt[0].light*1.65&&dustArt[2]>160&&dustArt[2]<340&&dustArt[3]===4);
 console.log('PASS granular dust tiles keep powered/unpowered contrast; matching transparent inventory sprite');
 const first=await host(()=>{
  const y=31,z=20;P.x=25.5;P.y=y;P.z=24.5;
  for(let x=10;x<28;x++)setBlock(x,y-1,z,3);
  const hit={c:[11,y-1,z],prev:[11,y,z],hitY:y,dy:-1};
  qcPlaceBlock(QC_REDSTONE_DUST,hit,3);
  setBlock(12,y,z,QC_RS_WIRE);setBlock(13,y,z,3);setBlock(13,y+1,z,QC_RS_WIRE);setBlock(14,y+1,z,QC_RS_LAMP);
  setBlock(10,y,z,QC_REDSTONE_TORCH);
  for(let i=0;i<15;i++)qcRedstoneTick(.05);
  return [get(11,y,z),get(12,y,z),get(13,y+1,z),get(14,y+1,z),QC_RS_WIRE,QC_RS_LAMP, qcRSBoxes(12,y,z,get(12,y,z)).length];
 });
 assert.deepEqual(first.slice(0,4),[first[4]+15,first[4]+14,first[4]+13,first[5]+1]);assert(first[6]>2);
 assert.equal(await host(()=>{setBlock(10,31,20,0);for(let i=0;i<30;i++)qcRedstoneTick(.05);return get(14,32,20)===QC_RS_LAMP&&get(13,32,20)===QC_RS_WIRE}),true);
 console.log('PASS placed dust, torch, ascending terrain, signal attenuation and lamp turning off');
 assert.equal(await host(()=>{
  const y=31,z=28;
  for(let x=10;x<=16;x++)setBlock(x,y-1,z,3);
  setBlock(10,y,z,QC_REDSTONE_BLOCK);setBlock(11,y,z,QC_RS_REPEATER+3+4);setBlock(12,y,z,QC_RS_WIRE);
  setBlock(13,y,z,QC_RS_COMPARATOR+3);setBlock(14,y,z,QC_RS_WIRE);
  for(let i=0;i<20;i++)qcRedstoneTick(.05);
  return get(12,y,z)===QC_RS_WIRE+15&&get(14,y,z)===QC_RS_WIRE+15;
 }),true);
 console.log('PASS directional repeater and comparator');
 assert.equal(await host(()=>{
  const y=31,z=34;
  setBlock(10,y,z,QC15_LECTERN);qc15Lecterns.set(idx(10,y,z),{id:QC_WRITTEN_BOOK,wear:{book:{pages:['a','b','c']}}});
  const p=[10,y,z];qcRSLecternChanged(p,0);const a=qcRSOutput(p,[11,y,z]);qcRSLecternChanged(p,1);const b=qcRSOutput(p,[11,y,z]);qcRSLecternChanged(p,2);const c=qcRSOutput(p,[11,y,z]);
  return a===1&&b===8&&c===15;
 }),true);
 console.log('PASS lectern analog signal 1 / 8 / 15');
 assert.deepEqual(await host(()=>{
  const y=33,z=40;
  setBlock(16,y,z,QC_RS_OBSERVER+3);setBlock(15,y,z,QC_RS_LAMP);
  setBlock(17,y,z,3);
  const trace=[];for(let i=0;i<8;i++){qcRedstoneTick(.05);trace.push([get(16,y,z),get(15,y,z),!!qcRSPulses.get(idx(16,y,z))])}
  const seen=trace.some(q=>q[1]===QC_RS_LAMP+1);
  for(let i=0;i<30;i++)qcRedstoneTick(.05);
  const cleared=get(15,y,z)===QC_RS_LAMP;
  setBlock(17,y,z,0);setBlock(16,y,z,QC_RS_TARGET);
  const from=new THREE.Vector3(18,y+.5,z+.5),to=new THREE.Vector3(16.6,y+.5,z+.5),vel=new THREE.Vector3(-4,0,0);
  qcBoltImpact(93,from,to,vel);qcRedstoneTick(.05);
  const target=get(16,y,z)===QC_RS_TARGET+15&&get(15,y,z)===QC_RS_LAMP+1;
  for(let i=0;i<30;i++)qcRedstoneTick(.05);
  return {pass:[seen,cleared,target,get(15,y,z)===QC_RS_LAMP],trace};
 }).then(r=>{if(r.pass.some(x=>!x))console.log(r.trace);return r.pass}),[true,true,true,true]);
 console.log('PASS observer pulse and arrow target impact/decay');
 assert.equal(await host(()=>{
  const y=31,z=47;
  setBlock(11,y,z,QC_RS_PISTON+3);setBlock(12,y,z,3);setBlock(10,y,z,QC_REDSTONE_BLOCK);
  for(let i=0;i<4;i++)qcRedstoneTick(.05);
  const pushed=get(13,y,z)===3&&get(12,y,z)===QC_RS_HEAD+3;
  setBlock(10,y,z,0);for(let i=0;i<4;i++)qcRedstoneTick(.05);
  const plain=get(12,y,z)===0&&get(13,y,z)===3;
  setBlock(11,y,z,QC_RS_STICKY+3);setBlock(12,y,z,3);setBlock(13,y,z,0);setBlock(10,y,z,QC_REDSTONE_BLOCK);qcRedstoneTick(.05);
  setBlock(10,y,z,0);for(let i=0;i<4;i++)qcRedstoneTick(.05);
  const sticky=get(12,y,z)===3&&get(13,y,z)===0;
  for(const block of [11,OBSIDIAN_ID,QC_REINFORCED_DEEPSLATE,239]){
   setBlock(12,y,z,block);setBlock(10,y,z,QC_REDSTONE_BLOCK);for(let i=0;i<3;i++)qcRedstoneTick(.05);
   if(get(12,y,z)!==block||get(11,y,z)!==QC_RS_STICKY+3||get(13,y,z)!==0)return false;
   setBlock(10,y,z,0);qcRedstoneTick(.05);
  }
  return pushed&&plain&&sticky;
 }),true);
 console.log('PASS piston pushes, sticky pulls, bedrock/obsidian/reinforced slate/portal protected');
 assert.equal(await host(()=>{
  const y=31,z=55;
  setBlock(11,y,z,QC_RS_DROPPER+3);qcChestAt(idx(11,y,z))[0]=[31,2];
  setBlock(10,y,z,QC_REDSTONE_BLOCK);for(let i=0;i<10;i++)qcRedstoneTick(.05);
  if(qcChestAt(idx(11,y,z))[0][1]!==1||!drops.some(q=>q.id===31&&q.x>11))return false;
  setBlock(10,y,z,0);qcRedstoneTick(.05);setBlock(11,y,z,QC_RS_DISPENSER+3);qcChestAt(idx(11,y,z))[0]=[93,1];
  setBlock(10,y,z,QC_REDSTONE_BLOCK);qcRedstoneTick(.05);
  return shots.some(q=>q.kind==='arrow'&&q.v.x>0)&&qcChestAt(idx(11,y,z))[0]===null;
 }),true);
 console.log('PASS dropper single edge and dispenser shoots arrow');
 assert.equal(await host(()=>{
  const y=31,z=63;
  for(let x=10;x<16;x++)setBlock(x,y-1,z,3);
  setBlock(11,y,z,QC_RS_IRON_DOOR);setBlock(11,y+1,z,QC_RS_IRON_DOOR+4);setBlock(10,y,z,QC_RS_LEVER);
  qcRSUse([10,y,z],QC_RS_LEVER);for(let i=0;i<4;i++)qcRedstoneTick(.05);
  const door=get(11,y,z)===QC_RS_IRON_DOOR+8&&get(11,y+1,z)===QC_RS_IRON_DOOR+12;
  qcRSUse([10,y,z],QC_RS_LEVER+1);for(let i=0;i<4;i++)qcRedstoneTick(.05);
  const closed=get(11,y,z)===QC_RS_IRON_DOOR;
  setBlock(11,y,z,QC_RS_IRON_HATCH);setBlock(10,y,z,QC_RS_BUTTON);qcRSUse([10,y,z],QC_RS_BUTTON);for(let i=0;i<4;i++)qcRedstoneTick(.05);
  const hatch=get(11,y,z)===QC_RS_IRON_HATCH+8;
  for(let i=0;i<25;i++)qcRedstoneTick(.05);
  const timeout=get(11,y,z)===QC_RS_IRON_HATCH&&get(10,y,z)===QC_RS_BUTTON;
  setBlock(10,y,z,QC_RS_STONE_PLATE);P.x=10.5;P.y=y;P.z=z+.5;for(let i=0;i<4;i++)qcRedstoneTick(.05);
  return door&&closed&&hatch&&timeout&&get(11,y,z)===QC_RS_IRON_HATCH+8;
 }),true);
 console.log('PASS lever, timed button, pressure plate, two-block iron door and iron trapdoor');

 assert.equal(await host(()=>{
  const y=31,z=70;
  P.x=25.5;P.y=y;P.z=z+.5;P.fly=false;
  setBlock(19,y,z,3);
  const wooden=qcRSExtraButtons[0],hit={c:[19,y,z],prev:[20,y,z],hitY:y+.5,dy:0};
  if(!qcPlaceBlock(wooden,hit,3)||get(20,y,z)!==wooden||qcTorchMount(20,y,z)!==1)return false;
  gameMode='spectator';
  if(!qcRSSpectatorUse({c:[20,y,z]})||get(20,y,z)!==wooden+1||qcTorchMount(20,y,z)!==1)return false;
  setBlock(21,y,z,QC_RS_IRON_HATCH);if(qcRSSpectatorUse({c:[21,y,z]})||get(21,y,z)!==QC_RS_IRON_HATCH)return false;
  const woodHatch=QC_HATCH_ITEMS[0];setBlock(21,y,z,woodHatch);
  if(!qcRSSpectatorUse({c:[21,y,z]})||get(21,y,z)!==woodHatch+8)return false;
  if(qcRSSpectatorUse({c:[19,y,z]})||get(19,y,z)!==3)return false;
  gameMode='creative';
  setBlock(22,y-1,z,3);setBlock(22,y,z,QC_RS_GOLD_PLATE);
  const pos=[22,y,z];drops.push({x:22.5,y,z:z+.5},{x:22.5,y,z:z+.5});
  qcRedstoneTick(.05);const light=qcRSOutput(pos,[23,y,z]);
  setBlock(22,y,z,QC_RS_IRON_PLATE);qcRedstoneTick(.05);const heavy=qcRSOutput(pos,[23,y,z]);
  drops.splice(-2,2);
  setBlock(22,y,z,QC_RS_STONE_PLATE);gameMode='spectator';P.fly=true;P.x=22.5;P.z=z+.5;P.y=y+.4;
  qcRedstoneTick(.05);const above=qcRSOutput(pos,[23,y,z]);
  P.y=y+.08;qcRedstoneTick(.05);const contact=qcRSOutput(pos,[23,y,z]);
  return light===2&&heavy===1&&above===0&&contact===15&&[...qcRSExtraButtons,...qcRSExtraPlates].every(id=>validItem(id)&&RECIPES.some(r=>r.out===id));
 }),true);
 console.log('PASS all ten extra button recipes, mounted button, spectator allowlist, weighted gold/iron plates and spectator pressure contact');

 assert.deepEqual(await host(()=>{
  const y=31,z=77,p=[11,y,z];gameMode='creative';P.x=30.5;P.y=y;P.z=z+.5;
  for(const [x,Z] of [[11,z],[12,z],[13,z],[14,z],[15,z],[11,z-1]])setBlock(x,y-1,Z,3);
  setBlock(...p,221);setBlock(12,y,z,QC_RS_COMPARATOR+3);setBlock(13,y,z,QC_RS_WIRE);
  setBlock(11,y,z-1,QC_RS_WIRE);
  const tick=()=>{for(let i=0;i<12;i++)qcRedstoneTick(.05)};
  const values=[];
  for(const disc of [320,321,322,QC_GHAST_DISC]){
   qcUseMusicBlock(p,221,disc);tick();
   values.push(qcRSOutput([12,y,z],[13,y,z]),get(13,y,z)-QC_RS_WIRE,get(11,y,z-1)-QC_RS_WIRE);
   qcUseMusicBlock(p,221,0);tick();values.push(get(13,y,z)-QC_RS_WIRE);
  }
  // A solid spacer still allows the comparator to see the jukebox.
  setBlock(12,y,z,3);setBlock(13,y,z,QC_RS_COMPARATOR+3);setBlock(14,y,z,QC_RS_WIRE);
  qcUseMusicBlock(p,221,QC_GHAST_DISC);tick();values.push(get(14,y,z)-QC_RS_WIRE);
  setBlock(...p,0);tick();values.push(get(14,y,z)-QC_RS_WIRE);
  return values;
 }),[1,1,0,0,2,2,0,0,3,3,0,0,4,4,0,0,4,0]);
 console.log('PASS four jukebox disc strengths, comparator-only output, eject, spacer and block removal');

 assert.deepEqual(await host(()=>{
  gameMode='creative';P.x=30.5;P.y=31;P.z=83.5;
  const step=()=>{for(let i=0;i<10;i++)qcRedstoneTick(.05)};
  const result=[];
  for(const [i,id] of [QC_RS_PISTON+3,QC_RS_DROPPER+3,QC_RS_DISPENSER+3].entries()){
   const p=[11,31,84+i*5],source=[11,32,p[2]+1],update=[10,31,p[2]],head=[12,31,p[2]];
   setBlock(...p,id);if(i)qcChestAt(idx(...p))[0]=[31,3];
   step();setBlock(...source,QC_REDSTONE_BLOCK);step();
   const state=()=>i?qcChestAt(idx(...p))[0]?.[1]:get(...p)===id+6&&get(...head)===QC_RS_HEAD+3;
   result.push(state()=== (i?3:false));
   setBlock(...update,3);step();result.push(state()===(i?2:true));
   // A second adjacent update on the same rising edge may not eject again.
   setBlock(...update,23);step();result.push(state()===(i?2:true));
   setBlock(...source,0);step();result.push(state()===(i?2:true));
   setBlock(...update,0);step();result.push(state()===(i?2:false));
   if(i){setBlock(...source,QC_REDSTONE_BLOCK);step();setBlock(...update,3);step();result.push(state()===1);setBlock(...source,0);}
  }
  return result;
 }),Array(17).fill(true));
 console.log('PASS piston, dropper and dispenser quasi-power wait for adjacent updates on rising and falling edges');
 assert.deepEqual(await host(()=>{
  gameMode='creative';P.x=35.5;P.y=34;P.z=102.5;
  const y=34,z=102,p=[11,y,z],power=[10,y,z];
  const step=()=>{for(let i=0;i<8;i++)qcRedstoneTick(.05)};
  setBlock(...p,QC_RS_STICKY+3);setBlock(12,y,z,QC_SLIME_BLOCK);setBlock(12,y,z+1,8,true,1);
  setBlock(12,y,z-1,QC_HONEY_BLOCK);setBlock(12,y+1,z,3);
  setBlock(...power,QC_REDSTONE_BLOCK);step();
  const extended=get(13,y,z)===QC_SLIME_BLOCK&&get(13,y,z+1)===8&&get(13,y+1,z)===3&&get(12,y,z-1)===QC_HONEY_BLOCK;
  const axis=qcBlockAxes.get(idx(13,y,z+1))===1;
  setBlock(...power,0);step();
  const pulled=get(12,y,z)===QC_SLIME_BLOCK&&get(12,y,z+1)===8&&get(12,y+1,z)===3&&get(13,y,z)===0;
  const p2=[11,y,z+6],s2=[10,y,z+6];setBlock(...p2,QC_RS_PISTON+3);
  setBlock(12,y,z+6,QC_HONEY_BLOCK);setBlock(12,y,z+7,3);setBlock(12,y,z+5,QC_SLIME_BLOCK);
  setBlock(...s2,QC_REDSTONE_BLOCK);step();
  const honey=get(13,y,z+6)===QC_HONEY_BLOCK&&get(13,y,z+7)===3&&get(12,y,z+5)===QC_SLIME_BLOCK;
  const p3=[11,y,z+12],s3=[10,y,z+12];setBlock(...p3,QC_RS_PISTON+3);
  setBlock(12,y,z+12,QC_SLIME_BLOCK);setBlock(12,y,z+13,3);setBlock(13,y,z+13,OBSIDIAN_ID);
  setBlock(...s3,QC_REDSTONE_BLOCK);step();
  const blocked=get(...p3)===QC_RS_PISTON+3&&get(12,y,z+12)===QC_SLIME_BLOCK&&get(12,y,z+13)===3&&get(13,y,z+12)===0;
  const p4=[11,y,z+19],s4=[10,y,z+19];setBlock(...p4,QC_RS_PISTON+3);
  for(let x=12;x<=24;x++)setBlock(x,y,z+19,3);
  setBlock(...s4,QC_REDSTONE_BLOCK);step();
  const cap=get(...p4)===QC_RS_PISTON+3&&get(12,y,z+19)===3&&get(24,y,z+19)===3&&get(25,y,z+19)===0;
  const p5=[11,y,z+25],s5=[10,y,z+25];setBlock(...p5,QC_RS_PISTON+3);
  setBlock(12,y,z+25,QC_CHEST);qcChestAt(idx(12,y,z+25))[0]=[31,1];
  setBlock(...s5,QC_REDSTONE_BLOCK);step();
  const chest=get(...p5)===QC_RS_PISTON+3&&get(12,y,z+25)===QC_CHEST&&qcChestAt(idx(12,y,z+25))[0][0]===31;
  return [extended,axis,pulled,honey,blocked,cap,chest];
 }),Array(7).fill(true));
 console.log('PASS slime/honey adhesion, sticky pulls, log axes, no mutual stick, branch atomicity, 12-block cap and chest contents');
 assert.deepEqual(await host(()=>{
  gameMode='creative';
  const result=[];
  for(const [i,device] of [QC_RS_LEVER,QC_RS_BUTTON,QC_RS_STONE_PLATE].entries()){
   const p=[43,32,39+i*4],adj=[44,32,p[2]];
   setBlock(adj[0],adj[1]-1,adj[2],3);setBlock(...p,78);setBlock(...adj,device);
   if(i===2){P.x=adj[0]+.5;P.y=adj[1]+.05;P.z=adj[2]+.5;P.fly=false;}
   else qcRSUse(adj,device);
   for(let j=0;j<25;j++)qcRedstoneTick(.05);
   result.push(fuses.filter(f=>f.x===p[0]&&f.y===p[1]&&f.z===p[2]).length===1);
  }
  return result;
 }),[true,true,true]);
 console.log('PASS lever, button and pressure plate each ignite TNT with exactly one fuse');
 assert.deepEqual(await host(()=>{
  const ids=[QC_RS_LEVER,QC_RS_BUTTON,...qcRSExtraButtons];
  const sample=id=>{
   const icon=qcMakeItemIcon(id).getContext('2d').getImageData(0,0,32,32).data;
   const palette=new Set();
   for(let i=0;i<icon.length;i+=4)if(icon[i+3])palette.add(icon.slice(i,i+3).join(','));
   const model=qcMakeHeld(id),kind=model.userData.kind,count=model.userData.partCount;
   disposeMesh(model);
   return [palette.size>5,kind==='voxel',count>=2];
  };
  const base=[67,32,38];
  setBlock(...base,QC_RS_LEVER);
  const floor=qcRSBoxes(...base,QC_RS_LEVER);
  const on=qcRSBoxes(...base,QC_RS_LEVER+1);
  const geometry=floor.length===6&&floor[0][6]!==floor.at(-1)[6]&&floor.at(-1)[0]<on.at(-1)[0];
  const materials=new Set(qcRSExtraButtons.map(id=>qcRSControlParts(id)[1][6]));
  const states=ids.slice(1).every(id=>qcRSControlParts(id)[1][4]>qcRSControlParts(id+1)[1][4]&&qcRSControlParts(id)[1][6]===qcRSControlParts(id+1)[1][6]);
  return [ids.every(id=>sample(id).every(Boolean)),geometry,materials.size===qcRSExtraButtons.length,states];
 }),[true,true,true,true]);
 console.log('PASS lever and every button share 3D model parts across world, inventory and held views');
 assert.deepEqual(await host(()=>{
  const p=[69,41,41],next=[70,41,41];
  setBlock(...p,QC_REDSTONE_BLOCK);
  const hard=qcNearbyNetherLight(...next),soft=qcNearbyNetherLight(...next,true),held=qcHeldEmissivePower(QC_REDSTONE_BLOCK);
  const shade=id=>{
   const tile=T[id][1],pixels=cx.getImageData(qcAtlasTileX(tile),qcAtlasPixelY(tile),16,16).data;
   let total=0;for(let k=0;k<pixels.length;k+=4)total+=pixels[k]+pixels[k+1]+pixels[k+2];return total;
  };
  setBlock(...p,0);
  return [hard>0&&hard<.45,soft>0&&soft<.45,held>0&&held<.4,qcNearbyNetherLight(...next)===0,shade(QC_RS_LAMP+1)>shade(QC_RS_LAMP)*1.3];
 }),[true,true,true,true,true]);
 console.log('PASS redstone block has weak removable soft/hard light and held emission, separate lamp art');
 assert.deepEqual(await host(()=>{
  const tick=(n=5)=>{for(let i=0;i<n;i++)qcRedstoneTick(.05)};
  const z=73,y=32,legacy=[52,y,z],modern=[56,y,z],hatch=[60,y,z],above=p=>[p[0],p[1]+1,p[2]],side=p=>[p[0]+1,p[1],p[2]];
  const lever=side(above(legacy)),button=side(above(modern)),plate=side(hatch);
  for(const p of [legacy,modern,hatch,lever,button,plate])setBlock(p[0],p[1]-1,p[2],3);
  setBlock(...legacy,58);setBlock(...above(legacy),58);
  setBlock(...modern,QC_END_DOOR+1);setBlock(...above(modern),QC_END_DOOR+5);
  setBlock(...hatch,QC_END_HATCH+2);
  setBlock(...lever,QC_RS_LEVER);setBlock(...button,QC_RS_BUTTON);setBlock(...plate,QC_RS_STONE_PLATE);
  tick();
  qcRSSpectatorUse({c:legacy});tick();
  const manualOpen=get(...legacy)===72&&get(...above(legacy))===72;
  qcRSSpectatorUse({c:legacy});tick();
  const manualClosed=get(...legacy)===58;
  qcRSUse(lever,QC_RS_LEVER);qcRSUse(button,QC_RS_BUTTON);
  P.x=plate[0]+.5;P.y=y+.05;P.z=z+.5;P.fly=false;tick();
  const opened=[get(...legacy)===72&&get(...above(legacy))===72,get(...modern)===QC_END_DOOR+9&&get(...above(modern))===QC_END_DOOR+13,get(...hatch)===QC_END_HATCH+10];
  qcRSUse(lever,get(...lever));P.x=48.5;tick(30);
  const closed=[get(...legacy)===58&&get(...above(legacy))===58,get(...modern)===QC_END_DOOR+1&&get(...above(modern))===QC_END_DOOR+5,get(...hatch)===QC_END_HATCH+2];
  const source=side(hatch);setBlock(...hatch,0);setBlock(...source,QC_REDSTONE_BLOCK);tick();
  setBlock(...hatch,QC_END_HATCH+2);tick();
  return [manualOpen,manualClosed,...opened,...closed,get(...hatch)===QC_END_HATCH+10];
 }),[true,true,true,true,true,true,true,true,true]);
 console.log('PASS wood doors and trapdoors follow redstone edges but retain manual operation without power');
 assert.deepEqual(await host(()=>{
  const ids=[QC_RS_PISTON,QC_RS_STICKY,QC_RS_DROPPER,QC_RS_DISPENSER,QC_RS_REPEATER,QC_RS_COMPARATOR,QC_RS_OBSERVER];
  const icons=ids.map(id=>qcMakeItemIcon(id).toDataURL());
  const held=ids.map(id=>{const model=qcMakeHeld(id),kind=model.userData.kind;disposeMesh(model);return kind});
  const y=37,z=71,base=[63,y,z],head=[64,y,z],trigger=[62,y,z];
  setBlock(...base,QC_RS_STICKY+3);setBlock(...trigger,QC_REDSTONE_BLOCK);
  const tick=()=>{for(let i=0;i<8;i++)qcRedstoneTick(.05)};tick();
  const headId=get(...head),stickySkin=faceTile(headId,...head,[1,0,0]),socketSkin=faceTile(get(...base),...base,[1,0,0]);
  setBlock(...trigger,0);tick();setBlock(...base,QC_RS_PISTON+3);setBlock(...trigger,QC_REDSTONE_BLOCK);tick();
  const woodSkin=faceTile(get(...head),...head,[1,0,0]);
  const rep=[72,y,z];setBlock(rep[0],y-1,z,3);setBlock(...rep,QC_RS_REPEATER);
  const delays=[],postZ=[];
  for(let i=0;i<5;i++){const id=get(...rep);delays.push(qcRSForm(id).delay);postZ.push(qcRSGateParts(id).at(-1)[2]);qcRSUse(rep,id);}
  const comp=[77,y,z];setBlock(comp[0],y-1,z,3);setBlock(...comp,QC_RS_COMPARATOR+3);
  setBlock(comp[0]-1,y,z,QC_REDSTONE_BLOCK);setBlock(comp[0],y,z-1,QC_REDSTONE_BLOCK);tick();
  const normal=get(...comp),normalSignal=qcRSOutput(comp,[78,y,z]),normalFront=qcRSGateParts(normal)[2][6];
  qcRSUse(comp,normal);tick();
  const subtract=get(...comp),subtractSignal=qcRSOutput(comp,[78,y,z]),subtractFront=qcRSGateParts(subtract)[2][6];
  return [new Set(icons).size===ids.length,held.every(kind=>kind==='voxel'),
   headId===QC_RS_HEAD+3&&stickySkin===qcRSTile(14)&&woodSkin===qcRSTile(13)&&socketSkin===qcRSTile(23),
   delays.join('')==='01230'&&new Set(postZ.slice(0,4)).size===4,
   qcRSForm(normal).mode===0&&qcRSForm(subtract).mode===1&&normalSignal===15&&subtractSignal===0&&normalFront!==subtractFront,
   qcRSFace(QC_RS_OBSERVER,[0,0,1])!==qcRSFace(QC_RS_OBSERVER,[0,0,-1])&&qcRSFace(QC_RS_OBSERVER+6,[0,0,-1])!==qcRSFace(QC_RS_OBSERVER,[0,0,-1])];
 }),[true,true,true,true,true,true]);
 console.log('PASS seven machine icons and held models; green extended head, four visible repeater delays, comparator modes and observer faces');
 assert.deepEqual(await host(()=>{
  const door=QC_RS_IRON_DOOR,hatch=QC_RS_IRON_HATCH,woodDoor=QC_END_DOOR,woodHatch=QC_END_HATCH;
  const doorIcon=qcMakeItemIcon(door),hatchIcon=qcMakeItemIcon(hatch);
  const extent=icon=>{
   const rgba=icon.getContext('2d').getImageData(0,0,32,32).data;
   let x0=32,y0=32,x1=0,y1=0;
   for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(rgba[(y*32+x)*4+3]){x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1);}
   return [x1-x0,y1-y0];
  };
  const sizes=[extent(doorIcon),extent(hatchIcon)];
  const models=[qcMakeHeld(door),qcMakeHeld(hatch)];
  const heldKinds=models.map(o=>o.userData.kind).join(',');
  for(const o of models)disposeMesh(o);
  const canonicalPos=[79,35,75],directions=[[-1,0,0],[1,0,0],[0,0,-1],[0,0,1]].map(d=>qcPanelDirection(canonicalPos,{c:qcRSVec(canonicalPos,d)}));
  const orient=base=>new Set(directions.map(d=>QC_PANEL_FORMS.get(base+d+(QC_PANEL_FORMS.get(base).door?0:8)).shape.join(','))).size===4;
  const topBottom=[hatch,woodHatch].every(id=>QC_PANEL_FORMS.get(id+4).shape[1]===13&&QC_PANEL_FORMS.get(id).shape[1]===0);
  setBlock(...canonicalPos,hatch);
  return [sizes[0][1]>sizes[0][0]&&sizes[1][1]===sizes[1][0],heldKinds==='door,voxel',
   faceTile(door,...canonicalPos,[0,0,1])===qcRSTile(18)&&faceTile(hatch,...canonicalPos,[0,1,0])===qcRSTile(19),
   [door,hatch,woodDoor,woodHatch].every(orient)&&topBottom,!qcRSSpectatorUse({c:canonicalPos})&&get(...canonicalPos)===hatch];
 }),[true,true,true,true,true]);
 console.log('PASS distinct iron door/hatch icon silhouettes and held shapes, metal-only power and modern panel orientations');

 assert.deepEqual(await host(()=>{
  playing=false;
  qcWorldMeshQueue.clear();dirtyChunks.clear();qc15ClearMeshJobs();
  const x=53,z=69,y=33,key=qc15OverlayKey(x,z);
  build(key%CHUNKS,Math.floor(key/CHUNKS));
  Object.assign(P,{x:x+.5,y,z:z+3.5});
  const lower=[x,y,z],upper=[x,y+1,z],source=[x+1,y+1,z];
  setBlock(x,y-1,z,3);
  qc15ConfirmedMeshEdits.clear();
  const cases=[[58,58,72,72],[QC_END_DOOR,QC_END_DOOR+4,QC_END_DOOR+8,QC_END_DOOR+12],[QC_RS_IRON_DOOR,QC_RS_IRON_DOOR+4,QC_RS_IRON_DOOR+8,QC_RS_IRON_DOOR+12]];
  return cases.map(([closed,before,opened,after])=>{
   setBlock(...source,0);setBlock(...lower,0);setBlock(...upper,0);
   if(typeof qcRSPowered!=='undefined'){qcRSPowered.delete(idx(...lower));qcRSPowered.delete(idx(...upper))}
   setBlock(...lower,closed);setBlock(...upper,before);setBlock(...source,QC_REDSTONE_BLOCK);
   qc15ConfirmedMeshEdits.clear();
   qcRSRunOne(idx(...lower),lower);
   const hostAtomic=get(...lower)===opened&&get(...upper)===after&&qc15DoorMeshMate(...lower)===y+1;
   // Render batch from the host, then the same two cells closing in one received patch.
   let calls=[];
   const paint=qc15PatchInteractiveMesh;
   qc15PatchInteractiveMesh=(...args)=>{const ok=paint(...args);calls.push({args,ok});return ok};
   try{
    qc15PaintConfirmedMeshes(Infinity);
    const batched=()=>calls.length===1&&calls[0].ok&&[calls[0].args[1],calls[0].args[4]].sort((a,b)=>a-b).join()===y+','+(y+1);
    const host=batched();calls=[];
    qc15ConfirmedMeshEdits.clear();
    qc15ApplyPatch([[...lower,closed,0,null,null,null,null],[...upper,before,0,null,null,null,null]]);
    qc15PaintConfirmedMeshes(Infinity);
    const cells=qc15MeshOverlays.get(key)?.cells;
    return hostAtomic&&host&&batched()&&cells?.has(qc15OverlayOwner(...lower))&&cells?.has(qc15OverlayOwner(...upper))&&
     get(...lower)===closed&&get(...upper)===before&&!qc15ConfirmedMeshEdits.size;
   }finally{qc15PatchInteractiveMesh=paint;}
  });
 }),[true,true,true]);
 console.log('PASS legacy, modern and iron door halves render in one atomic host and received-patch update');

  assert.deepEqual(log,[]);
}finally{
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:6,retryDelay:150}).catch(()=>{});
}
