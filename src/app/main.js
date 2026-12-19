'use strict';
qcSetupControls();view();applyLang();qcStartLanternIndex();qcProfileInit();
const preview=new THREE.Scene();preview.background=new THREE.Color('#8fc7f0');preview.fog=new THREE.Fog('#8fc7f0',13,34);
const previewCamera=new THREE.PerspectiveCamera(59,1,.1,105),previewMeshes=[],previewClouds=[];
let previewY=37,qcPreviewMaterials=[];
function qcDisposePanorama(){
 const geometries=new Set(),materials=new Set(qcPreviewMaterials);
 preview.traverse(obj=>{if(obj.geometry)geometries.add(obj.geometry);if(obj.material)for(const m of Array.isArray(obj.material)?obj.material:[obj.material])materials.add(m)});
 for(const geo of geometries)geo.dispose();for(const mat of materials)mat.dispose();
 preview.clear();previewMeshes.length=previewClouds.length=qcPreviewMaterials.length=0;
}
function buildPanorama(){
 if(preview.children.length)qcDisposePanorama();previewY=37;
 const saved={data,seed,edits,generatorVersion,worldConfig},brightMats=mats.map(m=>m.clone());qcPreviewMaterials=brightMats;
 try{
  seed=68539;edits={};worldConfig={type:'normal',biome:'Plains'};generatorVersion=3;
  generate();grassTint.clear();waterTint.clear();qcPearlBiomeTints.clear();
  for(let x=32;x<65;x++)for(let z=32;z<65;z++)for(let y=H-2;y>=previewY-3;y--)if(get(x,y,z)){previewY=Math.max(previewY,y+4);break}
  for(let cx=1;cx<=4;cx++)for(let cz=1;cz<=4;cz++)build(cx,cz,preview,previewMeshes,brightMats);
 }finally{({data,seed,edits,generatorVersion,worldConfig}=saved);grassTint.clear();waterTint.clear();qcPearlBiomeTints.clear()}
 const cloudMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.78});
 for(const [x,y,z,w] of [[30,43,27,13],[57,43,25,11],[71,44,46,14],[22,41,55,12],[48,44,72,14]]){
  const c=new THREE.Mesh(new THREE.BoxGeometry(w,.95,5),cloudMat);c.position.set(x,y,z);preview.add(c);previewClouds.push([c,x]);
 }
}
buildPanorama();
addEventListener('pagehide',event=>{if(!event.persisted)qcDisposePanorama()});
const savedPreview=load('qc_world');
if(savedPreview){try{validateWorld(savedPreview);hasStarted=true;applyLang()}catch{}}
function renderPanorama(t){
 const fov=qc15FovUntil>performance.now()&&!$('settings').classList.contains('hide')?cfg.fov:59;
 if(previewCamera.aspect!==camera.aspect||previewCamera.fov!==fov){previewCamera.aspect=camera.aspect;previewCamera.fov=fov;previewCamera.updateProjectionMatrix()}
 const ms=reducedMotion.matches?0:t,a=.9+ms*.000085;
 previewCamera.position.set(48+Math.cos(a)*13,previewY+Math.sin(a)*.9,48+Math.sin(a)*13);
 previewCamera.lookAt(48,20,48);
 for(const [cloud,x] of previewClouds)cloud.position.x=18+wrap(x-18+ms*.0008,0,66);
 renderer.render(preview,previewCamera);
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function qcAnimateFire(frame){
  for(const tile of [259,260]){
   if(qcPackTiles.has(tile))continue;
   const blue=tile===260,t=frame*.85,base=tile*16;
   cx.clearRect(base,0,16,16);
   for(let x=0;x<16;x++)for(let y=0;y<16;y++){
    const up=15-y,drift=Math.sin(t+up*.38)*(.8+up*.09),dx=x-7.5-drift;
    const flameHeight=7+5*Math.sin((x+1)*.58+t*.95)**2+3*Math.cos(x*.98-t)**2;
    if(up>flameHeight||Math.abs(dx)>7.2-up*.31)continue;
    const core=up<7+1.6*Math.sin(x*.8+t)&&Math.abs(dx)<4.3;
    const spark=Math.sin(x*2+up*1.7-t*2)>.57;
    cx.fillStyle=blue?(core?(spark?'#e3ffff':'#a9f3ff'):spark?'#63dafa':'#378ce8'):
     (core?(spark?'#fff4ac':'#ffd264'):spark?'#ff9129':'#e34a20');
    cx.fillRect(base+x,y,1,1);
   }
  }
 }
 let qcLiquidFrame=-1,qcPortalAnimFrame=-1;
const qcPortalPalettes=[[130,['#321064','#7132b9','#a64ef0','#d991ff']],[133,['#080d25','#22264d','#4a43a8','#99d9ff']],[134,['#183666','#397dad','#70c8dc','#d6feff']]];
function qcAnimatePortals(ms){
 if(reducedMotion.matches||!qcPortalCells.size)return;
 const frame=Math.floor(ms/(qcQualityProfile?.name==='low'?175:100));if(frame===qcPortalAnimFrame)return;qcPortalAnimFrame=frame;
 const p=(frame%312)*Math.PI/156;
 for(const [tile,colors] of qcPortalPalettes){
  if(qcPackTiles.has(tile))continue;
  const x0=tile*16;cx.clearRect(x0,0,16,16);
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){
   const u=x*Math.PI/8,v=y*Math.PI/8;
   const q=Math.sin(u+1.1*Math.cos(v-4*p)+2*p)+.6*Math.cos(2*v-u+5*p);
   cx.globalAlpha=q<-.8?.50:q<.1?.72:.92;
   cx.fillStyle=colors[q>1.02?3:q>.42?2:q>-.45?1:0];cx.fillRect(x0+x,y,1,1);
  }
  cx.globalAlpha=1;
 }
 tex.needsUpdate=true;
}
let qcWoodAtlasTick=-1;
function qcAnimateLiquids(ms){
 if(reducedMotion.matches)return;
 const frame=Math.floor(ms/(qcQualityProfile?.name==='low'?165:106));if(frame===qcLiquidFrame)return;qcLiquidFrame=frame;
 qcAnimateFire(frame);const phase=(frame%4096)*.28;
 const woodTick=Math.floor(ms/1200);if(woodTick!==qcWoodAtlasTick){qcWoodAtlasTick=woodTick;qcAnimateDimWoodEnds(woodTick*.54)}
 qcAnimateMagma(phase);
 QCFluids.paintFluidTiles(cx,phase,qcPackTiles);
 tex.needsUpdate=true;
}
let qcSpyglassActive=false;
function qcTickSpyglass(dt,immediate=false){
 if(!playing||hotbar[activeSlot]!==QC_SPYGLASS||!$('chat-box').classList.contains('hide'))qcSpyglassActive=false;
 $('qc-spyglass').classList.toggle('hide',!qcSpyglassActive);
 const sprinting=cfg.sprintFov&&!reducedMotion.matches&&qcLiveInput()&&qcSprintLens;
 const target=qcSpyglassActive?Math.max(15,cfg.fov*.34):cfg.fov+(sprinting?6:0);
 const f=immediate?target:mix(camera.fov,target,1-Math.exp(-Math.max(dt,0)*(qcSpyglassActive?16:12)));
 if(Math.abs(camera.fov-target)>.075){camera.fov=Math.abs(f-target)<.08?target:f;camera.updateProjectionMatrix()}
}
// Charge natural growth only during active play, not while changing worlds or in the background.
const QC_GROWTH_ENTRY_GRACE=20;
let qcGrowthWorld=null,qcGrowthGrace=QC_GROWTH_ENTRY_GRACE;
function qcStepNaturalGrowth(dt){
 if(qcGrowthWorld!==data){
  qcGrowthWorld=data;qcGrowthGrace=QC_GROWTH_ENTRY_GRACE;growT=0;
 }
 if(!dt||document.hidden||!gamerules.randomTickSpeed)return;
 if(qcGrowthGrace>0){qcGrowthGrace=Math.max(0,qcGrowthGrace-dt);return}
 dt*=gamerules.randomTickSpeed;
 if(!dt)return;
 growSaplings(dt);qcStepCane(dt);qc14StepBamboo(dt);qcStepKelp(dt);updateVines(dt);qcTickNetherVines(dt);
 qcStepGrass(dt);qcStepFarm(dt);qcStepSpikeGrowth(dt);qcStepWart(dt);qcStepBerryGrowth(dt);qcTickChorus(dt);
}
// Keep the pumpkin faces at 392/393; only the spruce/jungle door art moves.
for(const [id,tile,source] of [[58,328,4],[59,329,13],[60,313,15],[113,323,54]]){
 if(!qcAtlasClaim(tile,"legacy-door/"+id,true))continue;
 qcPanelPaintTile(tile,source,true);
 T[id]=T[DOOR_OPEN.get(id)]=[tile,tile,tile];
}
tex.needsUpdate=true;
qcPackInit();
let prevT=0;
renderer.setAnimationLoop(t=>{
 qcQualityProfile?.step(t,!document.hidden&&!qcWorldLoading&&playing);
 qcTickGameViewport(t);
 if(qcWorldLoading){
  if(audio){
   if(qcWaterAudio)qcWaterEnvironmentAudio(0,false,audio.currentTime);
   if(ambGain)ambGain.gain.setTargetAtTime(0,audio.currentTime,.42);
   qcBackdropTick('off');updateRainSound(0);
  }
  if(gameMode==='creative')qcFrozenHud();
  prevT=t;return;
 }
 qcAnimateLiquids(t);qcAnimatePortals(t);
 const dt=Math.max(0,Math.min(.05,(t-prevT)/1000));prevT=t;qcBowUpdate();qc14TickPointer(dt);qcTickSpyglass(dt);
 if(dt>0)fps=Math.round(fps*.9+.1/dt);
 const inMenu=['menu','worlds','world-create','settings','qc15-network','qc-profile-screen','qc-language-screen'].some(id=>$(id)&&!$(id).classList.contains('hide'));
 if(canvas.classList.contains('qc-menu-view')!==inMenu)canvas.classList.toggle('qc-menu-view',inMenu);
 qcTickCaptions(inMenu);qcTickAudio(dt,inMenu);
 if(!worldLoaded||inMenu&&panoramaMenu){qcHeatVisual(true);renderPanorama(t);return}
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('item-toast').classList.remove('show')}
  qc15NetTick(dt);
  if(playing&&qc15Guest()){if(qc15Room.ready){physics(dt);updateMining(dt);qcStepPlayerArrows(dt)}}
  if(!qc15Guest()&&(playing||qc15Room?.host)&&!qc15Room?.awaitingDisk&&!qc15Room?.restoringDisk){if(playing){if(qcStepDimension(dt))return;physics(dt)}if(playing||qc15Room?.host)updateMobs(dt);updateDrops(dt);qcStepFishing(dt);stepWater(dt);qcStepLavaDrips(dt);qcStepFrostWalk(dt);stepIceHeat(dt);qcStepLampParticles(dt);stepLava(dt);stepFall(dt);updateFalling(dt);decayLeaves(dt*gamerules.randomTickSpeed);qcStepGroundFire(dt);qcStepChorusSupport();qcStepNaturalGrowth(dt);qcCoralTick(dt);updateFuses(dt);updateShots(dt);qcTridentTick(dt);qcTickStuckBolts(dt);qcStepPlayerArrows(dt);updateMining(dt);qcRepeatPlacement(dt);updateSurvival(dt);updateEnvironment(dt)}
 if(gameMode==='creative')qcFrozenHud();
 qcEffectUiRender(t,!inMenu&&worldLoaded);
 if(inMenu)updateEnvironment(reducedMotion.matches?0:dt,true);
 qcTickStoneSaw(t);qcTickTableBook(t);qcGearGlowTick(t);
 for(const m of mobs)qcRenderMobTint(m);
 qcLightProjectiles();
 for(const b of qcBoats)qcShadeBoat(b);
 for(const f of falling)qcShadeFalling(f,dt);
 for(const d of drops)if(QC_BOAT_TYPES.has(d.id))d.m.material.color.setScalar(qcEntityLight(d.x,d.y,d.z));
 if(!inMenu){if(!qc15Guest())stepFurnaces(dt);qc14StepOreGlow(dt);renderer.domElement.style.filter=P.qcNightVision>0&&P.hp>0?'brightness(1.55) contrast(.86)':'';if(!qc15Guest()){qcStepBrewing(dt);qcStepCopper(dt)}}
 if(!qc15Guest())qcCommandFlush();
 flushChunks();if(!inMenu){updateParticles(dt);qcStepEffectBubbles(dt)}
 hurtFlash=Math.max(0,hurtFlash-dt);$('hurt-overlay').style.background='rgba(255,0,0,'+hurtFlash+')';const targetEye=qcRidingBoat ? .94 : playerHeight()-.2;eyeOffset=mix(eyeOffset,targetEye,1-Math.exp(-dt*18));if(eyeOffset>targetEye)eyeOffset=targetEye;qcRenderPlayerView(inMenu,t,dt);
 chunks.forEach((ms,i)=>{
  const near=Math.hypot(i%CHUNKS*C+8-P.x,(i/CHUNKS|0)*C+8-P.z)<cfg.dist+12;ms.forEach(m=>m.visible=near);
 });
 const hudShown=!qcHudHidden();
 qcUpdateChunkBorders(!inMenu&&hudShown);qcUpdateEntityBounds(!inMenu&&hudShown);
 qcSpecialMarkers(playing&&!inMenu&&hudShown);
 const hit=playing&&ray(false,gameMode==='creative'&&qcIsLightTool(hotbar[activeSlot]));
 qcUpdateFrameLight(dt);
 const h=hit&&get(...hit.c)===QC_BARRIER&&!(gameMode==='creative'&&hotbar[activeSlot]===QC_BARRIER)?null:hit;
 mark.visible=hudShown&&!!h&&gameMode!=='spectator';
 if(mark.visible)mark.position.set(h.c[0]+.5,h.c[1]+.5,h.c[2]+.5);
 qcProjectCrosshair(h,inMenu);
 qcHeightLimitNotice(playing&&!inMenu&&hudShown&&!qcChatOpen(),t);
 qcTickTeleportBadge(playing&&!inMenu&&hudShown&&!qcChatOpen()&&!qcHardcore&&gameMode!=='spectator',hit,t);
 if(showF3){
  const bm=getBiome(P.x|0,P.z|0);
  const nowWeather=!isRaining?'Clear':bm==='Winter'||bm==='Mountains'&&P.y>=39?(isThunder?'Thunder snow':'Snow'):bm==='Desert'?(isThunder?'Thunder sandstorm':'Sandstorm'):isThunder?'Thunderstorm':'Rain';
  const changed=Object.entries(gamerules).filter(([k,v])=>DEFAULT_RULES[k]!==v).map(([k,v])=>k+'='+v);
  const layer=MIN_Y<0&&P.y<0?qc13Text('Deepslate','Глубинный сланец','Глибинний сланець','Pizarra profunda')+' · ':'';
  $('f3').textContent=`Qubecraft v1.5 | FPS: ${fps}\nBiome: ${getBiome(P.x|0,P.z|0)}\nXYZ: ${P.x.toFixed(1)} / ${P.y.toFixed(1)} / ${P.z.toFixed(1)}\nLayer: ${layer}Y ${MIN_Y}…${H-1}\nSeed: ${seed}\nWeather: ${nowWeather}\nTime: ${qcWorldTick()} / 24000\nGamerules changed: ${changed.join(', ')||'None'}\nMode: ${gameMode} | UA: ${navigator.userAgent.slice(0,35)}\nErrors: ${jsErrors.length?jsErrors.slice(-2).join('; '):'None'}`;
 }
 const waterMedium=qcCameraWater();qcWaterViewSide(waterMedium);
 const renderWorld=()=>{
  if(qcShotQueued&&playing&&!inMenu)qcShotCaptureFrame();else{if(qcShotQueued){qcShotQueued=false;qcShotBusy=false;}const lightningFrame=qc14Flash>0&&!inMenu&&!waterMedium&&qcDimension()==='overworld'&&!isLava(get(Math.floor(camera.position.x),Math.floor(camera.position.y),Math.floor(camera.position.z)))&&scene.background?.isColor;
 if(lightningFrame){qc14SkyWithoutFlash.copy(scene.background);scene.background.lerp(qc14LightningColor,qc14Flash)}
 qcRenderCameraWithPowder(!inMenu);
 if(lightningFrame)scene.background.copy(qc14SkyWithoutFlash);}
 };
 const insideOpaque=!inMenu&&qcCloseViewBlock(qcCloseViewAt(camera.position)),lavaVeil=qcHeatVisual(inMenu);
 const pearlVeil=$('qc-pearl-veil'),hidePearl=inMenu||insideOpaque||lavaVeil||waterMedium?.id!==210;
 if(pearlVeil.hidden!==hidePearl)pearlVeil.hidden=hidePearl;
 if(insideOpaque)renderWorld();
 else if(lavaVeil)qcRenderWithLavaFog(renderWorld);
 else if(waterMedium&&!inMenu)qcRenderWithWaterFog(renderWorld,waterMedium);
 else renderWorld();
 if(hudShown&&!insideOpaque)renderHand(t,dt);
});
