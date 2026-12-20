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
const game=mode==='private'?(await import('../server/standalone.mjs')).createStandaloneServer({dataDir:disk,worldSeed:47402,lan:false}):createGameServer({lan:false});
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
const root=await mkdtemp(join(tmpdir(),'qubecraft-touch-icons-chrome-'));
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
 async function page(mobile=true){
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
  if(mobile){
   await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true},sessionId);
   await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3},sessionId);
  }
  await cdp('Page.navigate',{url:base},sessionId);
  await poll(()=>run('typeof THREE==="object" && !!P && typeof qc15NetTick==="function" && typeof qc15Translate==="function" && !!document.getElementById("qc15-tab")'));
  const installHudCenter=()=>run(()=>{
   window.qcTestHudCenter=icons=>{
    const buttons=[...document.querySelectorAll('#top-btns button.qc-hud-glyph')].filter(el=>el.getClientRects().length);
    const close=(a,b)=>Math.abs(a-b)<.55,offset=(value,size)=>value.endsWith('%')?parseFloat(value)*size/100:parseFloat(value);
    return buttons.length>=6&&buttons.every(el=>{
     const symbol=el.querySelector('.qc-hud-symbol'),rect=el.getBoundingClientRect();
     if(!symbol)return false;
     if(!icons){
      const ink=symbol.getBoundingClientRect();
      return ink.width>0&&close(ink.x+ink.width/2,rect.x+rect.width/2)&&close(ink.y+ink.height/2,rect.y+rect.height/2);
     }
     const icon=getComputedStyle(el,'::before'),translation=new DOMMatrixReadOnly(icon.transform);
     return getComputedStyle(symbol).display==='none'&&icon.position==='absolute'&&
      close(offset(icon.left,el.clientWidth)+translation.m41+parseFloat(icon.width)/2,el.clientWidth/2)&&
      close(offset(icon.top,el.clientHeight)+translation.m42+parseFloat(icon.height)/2,el.clientHeight/2);
    });
   };
  });
  await installHudCenter();
  return {run,installHudCenter,dispatch:(type,touchPoints)=>cdp('Input.dispatchTouchEvent',{type,touchPoints},sessionId),reload:()=>cdp('Page.reload',{},sessionId),resize:(width,height)=>cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:true},sessionId)};
 }







 const desktop=await page(false);
 const desktopState=await desktop.run(async()=>{
  const pick=el=>getComputedStyle(el,'::before').backgroundImage.startsWith('url("data:image/svg');
  $('settings').classList.remove('hide');
  const toggle=$('qc-touch-button-text'),sample=$('qc-hud-style-sample'),buttons=Object.keys(QC_HUD_ICONS).map(id=>$(id));
  const chooserVisible=!touch&&toggle.getClientRects().length>0&&sample.getClientRects().length>0;
  const icons=[...buttons,...sample.children].every(pick);
  const labels=buttons.every(b=>!!b.getAttribute('aria-label'));
  const unique=new Set(buttons.map(b=>getComputedStyle(b,'::before').backgroundImage)).size;
  toggle.click();
  const legacy=toggle.checked&&[...buttons,...sample.children].every(el=>!pick(el)&&!!el.textContent);
  toggle.click();
  if(!await qcEnterWorld([true,null,17717,'creative',{type:'flat',structures:false}],'overworld'))throw Error('Desktop world failed');
  $('settings').classList.add('hide');show(true);renderBar();
  const slot=()=>document.querySelector('#bar .qc-offhand-slot');
  const empty=slot()?.getBoundingClientRect();
  if(!empty||!empty.width||qcOffHand)throw Error('Missing initial empty off-hand slot');
  const label=slot().getAttribute('aria-label');qcCreativeAcquire(15,1);qcSetOffHand(15,0);renderBar();
  const filled=slot()?.getBoundingClientRect(),hasApple=qcOffHand?.[0]===15&&!!slot().querySelector('canvas');
  qcSetOffHand(0,0);renderBar();
  const cleared=slot()?.getBoundingClientRect(),stableOffhand=hasApple&&filled.width===empty.width&&cleared.width===empty.width&&slot().getAttribute('aria-label')===label;
  $('btn-f3').click();const debug=showF3&&!$('f3').classList.contains('hide');
  $('qc-hud-toggle').click();const hid=$('hud').classList.contains('qc-hud-hidden')&&$('qc-hud-toggle').getClientRects().length===1;
  $('qc-hud-toggle').click();const actions=debug&&hid&&!$('hud').classList.contains('qc-hud-hidden');
  const centeredIcons=window.qcTestHudCenter(true);toggle.click();
  const centeredLegacy=window.qcTestHudCenter(false);toggle.click();
  return {chooserVisible,icons,labels,unique,legacy,stableOffhand,actions,centeredIcons,centeredLegacy};
 });
 assert.deepEqual(desktopState,{chooserVisible:true,icons:true,labels:true,unique:8,legacy:true,stableOffhand:true,actions:true,centeredIcons:true,centeredLegacy:true});
 console.log('PASS desktop HUD buttons, eight pixel icons and legacy setting, empty/filled/empty off-hand slot and shortcuts');
 const {run,dispatch,reload,resize,installHudCenter}=await page();
 const styles=await run(()=>{
  if(!touch)throw Error('touch emulation required');
  $('settings').classList.remove('hide');$('touch-layout').open=true;
  const toggle=$('qc-touch-button-text'),jump=$('jump'),sample=$('qc-touch-style-sample');
  const rendersIcon=el=>getComputedStyle(el,'::before').backgroundImage.startsWith('url("data:image/svg');
  const hud=Array.from(document.querySelectorAll('#top-btns button.qc-hud-glyph, #qc-hud-style-sample > span'));
  const original=!toggle.checked&&hud.length===16&&hud.every(rendersIcon)&&rendersIcon(jump)&&rendersIcon(sample.firstElementChild)&&jump.getAttribute('aria-label')===tr().jump;
  const sprint=$('sprint-btn');
  qcPreviewTouch();
  const isCompact=el=>el.textContent===''&&rendersIcon(el)&&el.getBoundingClientRect().width===46&&el.getBoundingClientRect().height===44;
  const sprintIcon=isCompact($('qc-touch-preview').querySelector('.qc-preview-sprint-btn'))&&sprint.getAttribute('aria-label')===(qcActionLabels[cfg.lang]||qcActionLabels.en)[6];
  toggle.click();
  const liveText=toggle.checked&&hud.every(el=>!rendersIcon(el))&&!rendersIcon(jump)&&!rendersIcon(sample.firstElementChild)&&sample.firstElementChild.textContent===tr().jump;
  const overlay=$('qc-touch-preview');
  const placementPreview=!overlay.hidden&&!!overlay.querySelector('.qc-preview-jump');
  return {original,liveText,placementPreview,sprintIcon,sprintText:sprint.textContent.endsWith(sprint.getAttribute('aria-label'))&& !rendersIcon(sprint)};
 });
 assert.deepEqual(styles,{original:true,liveText:true,placementPreview:true,sprintIcon:true,sprintText:true});
 await run("globalThis.qcTestBeforeReload=true");
 await reload();
 await poll(()=>run('!globalThis.qcTestBeforeReload && typeof qcSetupControls==="function" && typeof qcEnterWorld==="function" && document.getElementById("qc-touch-button-text")?.checked'));
 await installHudCenter();
 const pos=await run(async()=>{
  if(!await qcEnterWorld([true,null,14592,'creative',{type:'flat',structures:false}], 'overworld'))throw Error('world');
  $('settings').classList.add('hide');show(true);hasStarted=true;
  $('qc-touch-button-text').click();
  const jump=$('jump'),r=jump.getBoundingClientRect();
  if(!r.width||!r.height||!$('touch').classList.contains('qc-touch-icons'))throw Error('missing visible icon button');
  return {x:r.x+r.width/2,y:r.y+r.height/2};
 });
 await dispatch('touchStart',[pos]);
 assert.equal(await run('jumping'),true);
 await dispatch('touchEnd',[]);
 assert.equal(await run('jumping'),false);
 for(const [width,height] of [[390,844],[844,390]]){
  await resize(width,height);
  await poll(()=>run('innerWidth==='+width+' && innerHeight==='+height));
  const top=await run(()=>Array.from(document.querySelectorAll('#top-btns button')).filter(el=>el.getClientRects().length).map(el=>[el.id,el.getBoundingClientRect().top,el.getBoundingClientRect().height]));
  const pauseButton=top.find(([id])=>id==='pause');
  assert.ok(pauseButton&&top.length>=3,JSON.stringify(top));
  const centered=await run(()=>{
   const icons=window.qcTestHudCenter(true),option=$('qc-touch-button-text');option.click();
   const legacy=window.qcTestHudCenter(false);option.click();
   return {icons,legacy};
  });
  assert.deepEqual(centered,{icons:true,legacy:true});
  for(const [,y,height] of top)assert.deepEqual([y,height],pauseButton.slice(1),JSON.stringify(top));
  const sprint=await run(()=>{
   const el=$('sprint-btn'),r=el.getBoundingClientRect(),icon=getComputedStyle(el,'::before');
   return {width:r.width,height:r.height,icon:icon.height,label:el.textContent,x:r.x+r.width/2,y:r.y+r.height/2};
  });
  assert.deepEqual([sprint.width,sprint.height,sprint.icon,sprint.label],[46,44,width>height?'21px':'24px','']);
  await dispatch('touchStart',[{x:sprint.x,y:sprint.y}]);
  await dispatch('touchEnd',[]);
  const pressed=width<height;
  await poll(()=>run('touchSprint==='+pressed+' && $("sprint-btn").getAttribute("aria-pressed")==="'+pressed+'"'));
 }
 for(const [width,height] of [[390,844],[844,390]]){
  await resize(width,height);
  await poll(()=>run('innerWidth==='+width+' && innerHeight==='+height));
  const stick=await run(()=>{
   const r=$('joy').getBoundingClientRect(),b=$('sprint-btn').getBoundingClientRect();
   return {x:r.x+r.width/2,y:r.y+r.height/2,unit:r.width*.375,button:{x:b.x+b.width/2,y:b.y+b.height/2}};
  });
  const point=(x,y)=>({x:stick.x+x*stick.unit,y:stick.y+y*stick.unit});
  await run('qcResetJoyForward(); P.fly=false; P.yaw=0; P.pitch=0');
  await dispatch('touchStart',[point(0,0)]);
  await dispatch('touchMove',[point(0,-.65)]);
  await poll(()=>run('joy.y<-.55 && joy.y>-.75 && !qcSprintLens && P.vz<-1'));
  await dispatch('touchMove',[point(0,-1.05)]);
  await poll(()=>run('joy.y<-.97 && !touchSprint && !qcSprintLens && P.vz<-4 && P.vz>-5'));
  await dispatch('touchMove',[point(1.05,0)]);
  await poll(()=>run('joy.x>.97 && !qcSprintLens && P.vx>2'));
  await dispatch('touchMove',[point(0,1.05)]);
  await poll(()=>run('joy.y>.97 && !qcSprintLens && P.vz>2'));
  await dispatch('touchEnd',[]);

  await poll(()=>run('joy.x===0 && joy.y===0 && !qcSprintLens'));
  // Two forward touches must not defeat the OFF toggle either.
  for(let i=0;i<2;i++){
   await dispatch('touchStart',[point(0,0)]);
   await dispatch('touchMove',[point(0,-1.05)]);
   assert(await run('joy.y<-.97 && !touchSprint && !qcSprintLens'));
   await dispatch('touchEnd',[]);
  }
  const toggleSprint=async(pressed)=>{
   await dispatch('touchStart',[stick.button]);await dispatch('touchEnd',[]);
   await poll(()=>run('touchSprint==='+pressed+' && $("sprint-btn").getAttribute("aria-pressed")==="'+pressed+'"'));
  };
  await toggleSprint(true);
  await dispatch('touchStart',[point(0,0)]);
  await dispatch('touchMove',[point(0,-1.05)]);
  await poll(()=>run('joy.y<-.97 && touchSprint && qcSprintLens && P.vz<-5.5'));
  await dispatch('touchEnd',[]);
  await toggleSprint(false);
  await dispatch('touchStart',[point(0,0)]);
  await dispatch('touchMove',[point(0,-1.05)]);
  await poll(()=>run('joy.y<-.97 && !touchSprint && !qcSprintLens && P.vz<-4 && P.vz>-5'));
  await dispatch('touchEnd',[]);
 }
 const horseJump=await run(()=>{
  qcResetJoyForward();const m=qcAddMob('horse',[18.5,31,19.5],{tame:true,qcSaddle:true,hp:22,egg:QC_HORSE_EGG});
  if(!m)throw Error('horse fixture');
  for(let x=17;x<=20;x++)for(let z=18;z<=23;z++){
   setBlock(x,30,z,3);
   for(let y=31;y<=35;y++)setBlock(x,y,z,0);
  }
  qcSetTravelPoint([m.x,31,m.z+2]);
  P.yaw=0;eyeOffset=STAND_HEIGHT-.2;P.pitch=Math.atan2(1.1-eyeOffset,2);
  activeSlot=8;qcSetHotStack(8,0,0);
  if(!act(true,false)||qcMountForPlayer()!==m)throw Error('mobile mount action failed');
  const r=$('jump').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
 });
 await dispatch('touchStart',[horseJump]);
 try{
  await poll(()=>run("jumping&&qcMountForPlayer()?.qcMountJumpCharge>.55&&!$('qc-horse-jump').hidden"));
  assert(await run('!P.fly&&Math.abs(qcMountForPlayer().y-31)<.08'));
 }finally{await dispatch('touchEnd',[])}
 await poll(()=>run("!jumping&&qcMountForPlayer()?.y>33&&$('qc-horse-jump').hidden"));
 console.log('PASS real mobile touch jump holds to charge and launches the horse on release');
 const playerHud=await page();
 const {run:runHud,resize:resizeHud,dispatch:tapHud}=playerHud;
 await runHud(async()=>{
  if(!await qcEnterWorld([true,null,9921,'creative',{type:'flat',structures:false}],'overworld'))throw Error('HUD room world failed');
  show(true);hasStarted=true;
  if($('qc-players-button').getClientRects().length)throw Error('Players visible before joining');
  qc15ShowNet();qc15SetMode('relay');qc15Nick.value='Mobile HUD';qc15RelayUrl.value=location.origin.replace('http','ws');void qc15ConnectUI(true);
 });
 await poll(()=>runHud("qc15Room?.ready && !!$('qc-players-button').getClientRects().length"));
 for(const [width,height] of [[320,700],[390,844],[844,390]]){
  await resizeHud(width,height);
  await poll(()=>runHud('innerWidth==='+width+' && innerHeight==='+height));
  const res=await runHud(()=>{
   const button=$('qc-players-button'),o=$('qc-touch-button-text'),bounds=()=>button.getBoundingClientRect();
   const visible=[...$('top-btns').children].filter(el=>el.getClientRects().length);
   const leftmost=visible[0]===button&&visible.every(el=>el.getBoundingClientRect().left>=bounds().left);
   const icon=getComputedStyle(button,'::before').backgroundImage.startsWith('url("data:image/svg');
   const preview=[...$('qc-hud-style-sample').children].find(el=>el.dataset.action===button.id);
   o.click();
   const labelVisible=getComputedStyle(button.firstElementChild).display!=='none'&&button.textContent==='Players';
   const oldModeFits=bounds().left>=0&&[...visible].every(el=>el.getBoundingClientRect().right<=innerWidth);
   const previewLabel=preview.textContent==='Players'&&getComputedStyle(preview,'::before').backgroundImage==='none';
   o.click();
   const b=bounds(),iconFits=b.left>=0&&b.right<=innerWidth;
   return {leftmost,icon,labelVisible,oldModeFits,previewLabel,iconFits,x:b.x+b.width/2,y:b.y+b.height/2};
  });
  const {x,y,...checks}=res;
  assert.deepEqual(checks,{leftmost:true,icon:true,labelVisible:true,oldModeFits:true,previewLabel:true,iconFits:true},width+'x'+height);
  await tapHud('touchStart',[{x,y}]);await tapHud('touchEnd',[]);
  await poll(()=>runHud("!$('qc15-tab').hidden && $('qc-players-button').getAttribute('aria-expanded')==='true'"));
  await tapHud('touchStart',[{x,y}]);await tapHud('touchEnd',[]);
  await poll(()=>runHud("$('qc15-tab').hidden && $('qc-players-button').getAttribute('aria-expanded')==='false'"));
 }
 await runHud("qc15Close(true)");
 assert(await runHud("$('qc-players-button').getClientRects().length===0"));
 console.log('PASS mobile multiplayer Players button, leftmost fit, shared icon setting and real touch in all viewports');
 assert.deepEqual(log,[]);
 console.log('PASS mobile SVG controls, localized accessible label, live text option and preview, persisted mode, real touch jump, and compact sprint toggle, full-forward walk with sprint OFF, sprint only when ON, and sideways/backward walk in both orientations');
} finally {
 ws?.close();child.kill();await game.close();
 await rm(root,{recursive:true,force:true,maxRetries:7,retryDelay:200});
}
