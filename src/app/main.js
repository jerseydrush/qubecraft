'use strict';
qcCBInstall();qcSetupControls();view();applyLang();qcStartLanternIndex();qcProfileInit();
const preview=new THREE.Scene();preview.background=new THREE.Color('#8fc7f0');preview.fog=new THREE.Fog('#8fc7f0',13,34);
const previewCamera=new THREE.PerspectiveCamera(59,1,.1,105),previewMeshes=[],previewClouds=[];
let previewY=32,previewTargetY=20,previewTargetX=48,previewTargetZ=48,previewWaterFound=false,qcPreviewMaterials=[],qcPreviewJob=null;
let qcPreviewHeights=null,qcPreviewRevision=0,qcPreviewDrawn=-1,qcPreviewLastDraw=-Infinity,qcPreviewDrawAspect=0,qcPreviewDrawFov=0;
function qcDisposePanorama(){
 const geometries=new Set(),materials=new Set(qcPreviewMaterials);
 preview.traverse(obj=>{if(obj.geometry)geometries.add(obj.geometry);if(obj.material)for(const m of Array.isArray(obj.material)?obj.material:[obj.material])materials.add(m)});
 for(const geo of geometries)geo.dispose();for(const mat of materials)mat.dispose();
 preview.clear();previewMeshes.length=previewClouds.length=qcPreviewMaterials.length=0;
}
// Preview renders the current overworld surface, without underground decoration or save metadata.
function* qcPanoramaSteps(){
 const heights=yield* generateTerrain(true);
 // Aim for the closest cluster of visible water on this fixed terrain, not
 // the highest hill or tree; the map and its seed are unchanged.
 qcPreviewHeights=heights;
 let best=-Infinity;
 for(let x=30;x<=65;x+=2)for(let z=30;z<=65;z+=2){
  if(get(x,17,z)!==9||get(x,18,z))continue;
  let water=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(get(x+a,17,z+b)===9&&!get(x+a,18,z+b))water++;
  const score=water-Math.hypot(x-48,z-48)*.48;
  if(score>best){best=score;previewTargetX=x+.5;previewTargetZ=z+.5;}
 }
 previewWaterFound=Number.isFinite(best);
 const gx=Math.floor(previewTargetX),gz=Math.floor(previewTargetZ);
 previewTargetY=previewWaterFound?18:Math.max(17,heights[gx+gz*N])+1;
 previewY=Math.max(28,previewTargetY+9);
 const order=[];
 for(let x=1;x<=4;x++)for(let z=1;z<=4;z++)order.push([x,z]);
 order.sort(([ax,az],[bx,bz])=>Math.max(Math.abs(ax-2.5),Math.abs(az-2.5))-Math.max(Math.abs(bx-2.5),Math.abs(bz-2.5)));
 for(const [x,z] of order){
  // Only the open-air shell matters for a background shot. Include enough
  // depth along cliffs and shores for the exposed faces and water sides.
  const columns=new Map();
  for(let a=0;a<C;a++)for(let b=0;b<C;b++){
   const xx=x*C+a,zz=z*C+b,h=heights[xx+zz*N];
   const base=Math.max(0,Math.min(h,heights[xx-1+zz*N],heights[xx+1+zz*N],heights[xx+(zz-1)*N],heights[xx+(zz+1)*N])-4);
   const peak=Math.min(H-1,Math.max(h,17)+14);
   columns.set(a*C+b,Array.from({length:peak-base+1},(_,i)=>base+i));
  }
  const geometry=yield* qcBuildMeshRows(x,z,null,true,true,columns,false,true);
  qcInstallChunkMesh(x,z,preview,previewMeshes,qcPreviewMaterials,geometry);qcPreviewRevision++;yield;
 }
 const cloudMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.78});
 for(const [x,offset,z,w] of [[30,7,27,13],[57,7,25,11],[71,8,46,14],[22,5,55,12],[48,8,72,14]]){
  const cloud=new THREE.Mesh(new THREE.BoxGeometry(w,.95,5),cloudMat);
  cloud.position.set(x,previewY+offset,z);cloud.visible=cfg.showClouds;preview.add(cloud);previewClouds.push([cloud,x]);
 }
}
let qcPreviewData;
const qcPreviewAxes=new Map(),qcPreviewGrass=new Map(),qcPreviewWater=new Map(),qcPreviewPearl=new Map();
const qcPreviewTerrainConfig={type:'normal',biome:'Plains'};
const qcPreviewVersion=21; // Keep the fixed-height menu scene on its original generator.
function qcStepPanorama(){
 if(!qcPreviewJob||document.hidden)return;
 const saved={data,seed,edits,generatorVersion,worldConfig,N,H,MIN_Y,CHUNKS,qcDimName,qcFlatTerrain,
  qcWarmOceansEnabled,qcFancyOakEnabled,qcDeepPowderEnabled,qcNativeOakAxes,grassTint,waterTint,qcPearlBiomeTints,qcMeshLighting};
 try{
  data=qcPreviewData;seed=68539;edits={};generatorVersion=qcPreviewVersion;worldConfig=qcPreviewTerrainConfig;
  N=128;H=64;MIN_Y=0;CHUNKS=N/C;qcDimName='overworld';qcFlatTerrain=false;
  qcWarmOceansEnabled=qcFancyOakEnabled=qcDeepPowderEnabled=true;qcNativeOakAxes=qcPreviewAxes;
  grassTint=qcPreviewGrass;waterTint=qcPreviewWater;qcPearlBiomeTints=qcPreviewPearl;
  qcMeshLighting=qcPreviewLight;
  const stop=performance.now()+2.5;
  do{if(qcPreviewJob.next().done){qcPreviewJob=null;break}}while(performance.now()<stop);
  qcPreviewData=qcPreviewJob?data:undefined;
 }catch(error){qcPreviewJob=null;qcPreviewData=undefined;console.warn('Panorama unavailable',error)}
 finally{({data,seed,edits,generatorVersion,worldConfig,N,H,MIN_Y,CHUNKS,qcDimName,qcFlatTerrain,
  qcWarmOceansEnabled,qcFancyOakEnabled,qcDeepPowderEnabled,qcNativeOakAxes,grassTint,waterTint,qcPearlBiomeTints,qcMeshLighting}=saved)}
 if(!qcPreviewJob){qcPreviewAxes.clear();qcPreviewGrass.clear();qcPreviewWater.clear();qcPreviewPearl.clear();for(const cache of Object.values(qcPreviewLight))cache.clear()}
}
const qcPreviewLight={sky:new Map(),faces:new Map(),ambient:new Map(),soft:new Map(),torches:new Map()};
qcPreviewMaterials=mats.map(material=>material.clone());
qcPreviewJob=qcPanoramaSteps();
addEventListener('pagehide',event=>{if(!event.persisted)qcDisposePanorama()});
const savedPreview=load('qc_world');
if(savedPreview){try{validateWorld(savedPreview);hasStarted=true;applyLang()}catch{}}
function qcPanoramaEyeHeight(x,z,baseEye){
 const heights=qcPreviewHeights;
 if(!heights)return baseEye;
 const size=128,radius=7;
 let eye=baseEye;
 // Fade into nearby ridges before the camera reaches them. Keeping full
 // clearance throughout each column prevents interpolation through a cliff.
 for(let bx=Math.max(0,Math.floor(x-radius));bx<=Math.min(size-1,Math.floor(x+radius));bx++)
  for(let bz=Math.max(0,Math.floor(z-radius));bz<=Math.min(size-1,Math.floor(z+radius));bz++){
   const peak=heights[bx+bz*size]+6;
   if(peak<=baseEye)continue;
   const dx=Math.max(bx-x,0,x-bx-1),dz=Math.max(bz-z,0,z-bz-1);
   const distanceSq=dx*dx+dz*dz;
   if(distanceSq>=radius*radius)continue;
   const weight=1-Math.sqrt(distanceSq)/radius;
   const fade=weight*weight*(3-2*weight);
   eye=Math.max(eye,baseEye+(peak-baseEye)*fade);
  }
 return eye;
}
function renderPanorama(t){
 const fov=qc15FovUntil>performance.now()&&!$('settings').classList.contains('hide')?cfg.fov:59;
 if(previewCamera.aspect!==camera.aspect||previewCamera.fov!==fov){previewCamera.aspect=camera.aspect;previewCamera.fov=fov;previewCamera.updateProjectionMatrix()}
 const forced=qcPreviewDrawn!==qcPreviewRevision||qcPreviewDrawAspect!==previewCamera.aspect||qcPreviewDrawFov!==fov;
 const cadence=reducedMotion.matches?110:qcQualityProfile?.name==='low'?46:32;
 if(!forced&&t-qcPreviewLastDraw<cadence)return;
 qcPreviewLastDraw=t;qcPreviewDrawn=qcPreviewRevision;qcPreviewDrawAspect=previewCamera.aspect;qcPreviewDrawFov=fov;
 const ms=reducedMotion.matches?0:t,a=.9+ms*.000061;
 const x=previewTargetX+Math.cos(a)*14,z=previewTargetZ+Math.sin(a)*14;
 const eye=qcPanoramaEyeHeight(x,z,previewY+Math.sin(a)*.65);
 previewCamera.position.set(x,eye,z);
 previewCamera.lookAt(previewTargetX,Math.min(eye-4,previewTargetY),previewTargetZ);
 for(const [cloud,origin] of previewClouds){
  cloud.visible=cfg.showClouds;
  if(cloud.visible)cloud.position.x=18+wrap(origin-18+ms*.00055,0,66);
 }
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
qcMountRegister();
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
let prevT=0,qcTitleWasVisible=false;
function qcPrepareTitlePanorama(){
 // The menu owns a separate scene but shares the canvas and audio context.
 // Clear the world's transient visuals and silence its sources on entry only.
 qcLeaveWorldAudio();
 weather.visible=false;wMat.opacity=0;
 if(qc14Bolt||qc14Flash)qc14ClearLightning();
 renderer.domElement.style.filter='';
 hurtFlash=0;$('hurt-overlay').style.background='';
 qcPreviewDrawn=-1;
}
function qcGameFrame(t){
 qcQualityProfile?.step(t,!document.hidden&&!qcWorldLoading&&playing);
 qcTickGameViewport(t);
 if(qcWorldLoading){
  qcMountJumpHUD(false);qcStopWorldAudio();qcBackdropTick('off');
  if(gameMode==='creative')qcFrozenHud();
  prevT=t;return;
 }
 const dt=Math.max(0,Math.min(.05,(t-prevT)/1000));prevT=t;qcBowUpdate();qc14TickPointer(dt);qcTickSpyglass(dt);
 if(dt>0)fps=Math.round(fps*.9+.1/dt);
 const inMenu=['menu','worlds','world-create','settings','qc15-network','qc-profile-screen','qc-language-screen'].some(id=>$(id)&&!$(id).classList.contains('hide'));
 if(!worldLoaded&&playing){show(false);panoramaMenu=true;qcWorldError();}
 const title=!worldLoaded||panoramaMenu;
 if(title&&!qcTitleWasVisible)qcPrepareTitlePanorama();
 qcTitleWasVisible=title;
 if(canvas.classList.contains('qc-menu-view')!==(title||inMenu))canvas.classList.toggle('qc-menu-view',title||inMenu);
 qcMountJumpHUD(playing&&!title&&!inMenu&&!qcHudHidden()&&!qcChatOpen());
 qcTickCaptions(title||inMenu);qcTickAudio(dt,title||inMenu);qcBossUI(!title&&!inMenu&&worldLoaded&&!qcHudHidden());
 if(title){qcHeatVisual(true);qcStepPanorama();renderPanorama(t);return}
 qcPreviewDrawn=-1;
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('item-toast').classList.remove('show')}
 const simDt=qcTickDuration(dt);
 qc15NetTick(dt,simDt);qcFoodTick(t);
 // Freeze world time, not a player's local controls or personal movement.
 if(qcTickFrozen&&dt>0&&playing&&(!qc15Guest()||qc15Room.ready)&&!qc15Room?.awaitingDisk&&!qc15Room?.restoringDisk)physics(dt,true);
 // Held use is player input; only projectile movement/lifetime belong to the world clock.
 qcRepeatHeldThrow(t);
 const finished=qcTickSubsteps(simDt,step=>{
  qcTickClock+=step*1000;
  if(playing&&qc15Guest()&&qc15Room.ready){physics(step);updateMining(step);qcStepPlayerArrows(step);if(P.qcWitherTime>0)P.qcWitherTime=Math.max(0,P.qcWitherTime-step);}
  if(!qc15Guest()&&(playing||qc15Room?.host)&&!qc15Room?.awaitingDisk&&!qc15Room?.restoringDisk){
   qcLeadBegin();
   if(playing){if(qcStepDimension(step))return false;physics(step)}
   else qcStepEmptyBoats(step);
   updateMobs(step);qcLeadStep(step);qcTransportStep(step);qcStandPhysics(step);updateDrops(step);qcStepFishing(step);stepWater(step);
   qcStepLavaDrips(step);qcStepRainCauldrons(step);qcStepFrostWalk(step);stepIceHeat(step);qcStepLampParticles(step);stepLava(step);
   stepFall(step);updateFalling(step);qcCampfireTick(step);decayLeaves(step*gamerules.randomTickSpeed);
   qcStepGroundFire(step);qcStepChorusSupport();qcStepNaturalGrowth(step);qcCoralTick(step);updateFuses(step);
   updateShots(step);qcTridentTick(step);qcTickStuckBolts(step);qcStepPlayerArrows(step);updateMining(step);
   qcRepeatPlacement(step);updateSurvival(step);updateEnvironment(step);
  }
  if(inMenu)return;
  qc14StepOreGlow(step);
  if(!qc15Guest()){
   stepFurnaces(step);qcStepBrewing(step);qcStepCopper(step);
   if(playing||qcBookDialog||qc15Room?.host||qcChestOpen?.id===QC_TRAPPED_CHEST||qcRSTrappedSignals.size)qcRedstoneTick(step);
  }
  qcCampfireSmoke(step);qcNetherMotes(step);updateParticles(step);qcStepEffectBubbles(step);
  return !qcTickFrozen;
 });
 if(!finished&&qcWorldLoading)return;
 if(worldLoaded&&(!panoramaMenu||playing)){qcAnimateLiquids(qcTickClock);qcAnimatePortals(qcTickClock)}
 if(gameMode==='creative')qcFrozenHud();
 qcEffectUiRender(t,!inMenu&&worldLoaded);
 if(inMenu)updateEnvironment(reducedMotion.matches?0:dt,true);
 qcTickStoneSaw(t);qcTickTableBook(t);qcVillageBellTick(t);qcDragonJawTick(t);qcGearGlowTick(t);
 for(const m of mobs)qcRenderMobTint(m);
 qcLightProjectiles();
 for(const b of qcBoats)qcShadeBoat(b);
 qcTransportCartFlashes(t);
 qcStandLighting(t);
 for(const f of falling)qcShadeFalling(f,dt);
 for(const d of drops)if(QC_BOAT_TYPES.has(d.id))d.m.material.color.setScalar(qcEntityLight(d.x,d.y,d.z));
 if(!inMenu)renderer.domElement.style.filter=P.qcNightVision>0&&P.hp>0?'brightness(1.55) contrast(.86)':'';
 if(!qc15Guest())qcCommandFlush();
 flushChunks();
 hurtFlash=Math.max(0,hurtFlash-dt);$('hurt-overlay').style.background='rgba(255,0,0,'+hurtFlash+')';const targetEye=qcRidingBoat||qcTransportRiding!==null ? .94 : playerHeight()-.2;eyeOffset=mix(eyeOffset,targetEye,1-Math.exp(-dt*18));if(eyeOffset>targetEye)eyeOffset=targetEye;qcRenderPlayerView(inMenu,t,dt);qcUpdateCloudField(inMenu&&reducedMotion.matches?0:simDt);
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
 if(mark.visible){
  const [x,y,z]=h.c;
  if(qcLadders.has(get(x,y,z))){
   const [a,b,c,d,e,f]=qcLadderPickShape(x,y,z)[0];
   mark.position.set(x+(a+d)/32,y+(b+e)/32,z+(c+f)/32);
   mark.scale.set((d-a)/16,(e-b)/16,(f-c)/16);
  }else{mark.position.set(x+.5,y+.5,z+.5);mark.scale.set(1,1,1);}
 }
 qcDrawMiningDecal(hit,!inMenu&&hudShown);
 qcProjectCrosshair(h,inMenu);
 qcHeightLimitNotice(playing&&!inMenu&&hudShown&&!qcChatOpen(),t);
 qcTickTeleportBadge(playing&&!inMenu&&hudShown&&!qcChatOpen()&&!qcHardcore&&gameMode!=='spectator',hit,t);
 if(showF3){
  const bm=getBiome(P.x|0,P.z|0);
  const nowWeather=!isRaining?'Clear':bm==='Winter'||bm==='Mountains'&&P.y>=39+qcOverworldReliefShift()?(isThunder?'Thunder snow':'Snow'):bm==='Desert'?(isThunder?'Thunder sandstorm':'Sandstorm'):isThunder?'Thunderstorm':'Rain';
  const changed=Object.entries(gamerules).filter(([k,v])=>DEFAULT_RULES[k]!==v).map(([k,v])=>k+'='+v);
  const layer=MIN_Y<0&&P.y<0?qc13Text('Deepslate','Глубинный сланец','Глибинний сланець','Pizarra profunda')+' · ':'';
  $('f3').textContent=`Qubecraft v1.6.2 | FPS: ${fps}\n${qcDebugText("Biome")}: ${qcDebugText(qcDimensionBiome(P.x|0,P.z|0))}\nXYZ: ${P.x.toFixed(1)} / ${P.y.toFixed(1)} / ${P.z.toFixed(1)}\n${qcDebugText("Layer")}: ${layer}Y ${MIN_Y}…${H-1}\n${qcDebugText("Seed")}: ${seed}\n${qcDebugText("Weather")}: ${qcDebugText(nowWeather)}\n${qcDebugText("Time")}: ${qcWorldTick()} / 24000\n${qcDebugText("Gamerules changed")}: ${changed.join(', ')||qcDebugText('None')}\n${qcDebugText("Mode")}: ${({survival:tr().surv,creative:tr().crea,spectator:tr().spec,adventure:qcWorldT("adventure")})[gameMode]||gameMode} | UA: ${navigator.userAgent.slice(0,35)}\n${qcDebugText("Errors")}: ${jsErrors.length?jsErrors.slice(-2).join('; ') :qcDebugText('None')}`;
 }
 const waterMedium=qcCameraWater();qcWaterViewSide(waterMedium);
 qcLeadRender(inMenu,t);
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
}
renderer.setAnimationLoop(t=>{
 try{qcGameFrame(t)}catch(error){
  if(!worldLoaded||qcWorldLoading)throw error;
  console.error('World frame failed; existing save kept',error);
  worldLoaded=false;
  if(qc15Room)void qc15Close(false).catch(e=>console.error(e));
  show(false);panoramaMenu=true;qcWorldError();
 }
});
