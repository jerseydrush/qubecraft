'use strict';
const cfg=Object.assign({dist:56,sens:1,snd:true,vol:1,amb:.6,fog:true,lang:defLang,hbar:9},load('qc_cfg'));
if(!I18N[cfg.lang])cfg.lang='en';cfg.hbar=Math.max(5,Math.min(9,Number(cfg.hbar)||9))|0;
const tr=()=>I18N[cfg.lang];
const qcHotbarPortrait=matchMedia('(orientation: portrait)');
const qcVisibleSlots=()=>touch?(qcHotbarPortrait.matches?5:9):cfg.hbar;
 cfg.music=Number.isFinite(cfg.music)?Math.max(0,Math.min(1,cfg.music)):.65;cfg.captions=cfg.captions===true;
const qcSettingNumber=(v,def,min,max)=>Number.isFinite(Number(v))&&v!==null?Math.max(min,Math.min(max,Number(v))):def;
cfg.fov=qcSettingNumber(cfg.fov,75,45,110);
cfg.sprintFov=cfg.sprintFov!==false;
cfg.captureMouse=cfg.captureMouse!==false;
cfg.smoothLighting=cfg.smoothLighting!==false;
cfg.showClouds=cfg.showClouds!==false;
cfg.fastChunks=cfg.fastChunks!==false;
const qcFastChunkPointer=matchMedia('(pointer:coarse)');
const qcFastChunkDevice=()=>touch&&(qcFastChunkPointer.matches||['android','android_x','ios'].includes(tg?.platform));
cfg.touchButtonText=cfg.touchButtonText===true;
let qcQualityProfile=null,qcQualityDpr=1.5,qcVisualScale=1;
 const qcQualityDevice={get devicePixelRatio(){return window.devicePixelRatio||1},deviceMemory:navigator.deviceMemory,hardwareConcurrency:navigator.hardwareConcurrency};
 const qcQualityMotion=matchMedia('(prefers-reduced-motion: reduce)');
 if((qcQualityDevice.deviceMemory||4)<=2||(qcQualityDevice.hardwareConcurrency||4)<=3){qcQualityDpr=1.1;qcVisualScale=.65;document.documentElement.dataset.qcQuality='low'}
 import(new URL('src/app/quality.mjs',document.baseURI).href).then(({createQualityProfile})=>{
  qcQualityProfile=createQualityProfile(qcQualityDevice,{touch,reducedMotion:qcQualityMotion.matches,apply:profile=>{
   qcQualityDpr=profile.dpr;qcVisualScale=profile.effectsScale;
   const root=document.documentElement;root.dataset.qcQuality=profile.name;root.classList.toggle('qc-light-hud',profile.simplify);
   if(typeof qcQueueGameViewport==='function')qcQueueGameViewport();
  }});
  const update=()=>qcQualityProfile.reducedMotion(qcQualityMotion.matches);
  if(qcQualityMotion.addEventListener)qcQualityMotion.addEventListener('change',update);else qcQualityMotion.addListener?.(update);
 }).catch(()=>{if(qcQualityMotion.matches)document.documentElement.classList.add('qc-light-hud')});
const qcDesktopPointer=!touch||matchMedia('(any-pointer:fine)').matches||['tdesktop','weba','webk','macos'].includes(tg?.platform);
const qcTouchSettings=['jx','jy','ax','ay'];
const qcDefaultTouch=()=>({jx:0,jy:0,ax:0,ay:0});
cfg.touchLayout=Object.fromEntries(qcTouchSettings.map(k=>[k,qcSettingNumber(cfg.touchLayout?.[k],0,k.endsWith('x')?0:-35,k.endsWith('x')?80:100)]));
