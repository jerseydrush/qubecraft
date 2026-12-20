'use strict';
// Qubecraft audio: synth. Ordered compatibility script for the existing gameplay bindings.

/* WebAudio synthesizer + gentle ambient */
let audio,ambStarted=false,ambGain,noise,qcAudioGesture=false;
function startAmbient(){qcStartSound()}
// Single local playback boundary; a multiplayer host may continue simulating behind the menu.
let qcAudioExited=false;
const QC_AUDIO_MENU_IDS=['menu','worlds','world-create','settings','qc15-network','qc-profile-screen','qc-language-screen'];
function qcWorldAudioLive(inMenu){
 if(qcAudioExited||!worldLoaded||panoramaMenu||qcWorldLoading||document.hidden)return false;
 // A joined room continues running behind its local UI. Keep reconnects in the same world audible.
 if(typeof qc15Room!=='undefined'&&qc15Room?.token)return true;
 return playing&&!(inMenu??QC_AUDIO_MENU_IDS.some(id=>$(id)&&!$(id).classList.contains('hide')));
}
function qcAudioGainTarget(bus,value,fade){
 if(!bus||!audio||fade===null)return;
 const p=bus.gain,t=audio.currentTime;
 if(typeof p.cancelAndHoldAtTime==='function')p.cancelAndHoldAtTime(t);
 else p.cancelScheduledValues(t);
 if(value===0&&typeof p.linearRampToValueAtTime==='function')p.linearRampToValueAtTime(0,t+fade*3);
 else p.setTargetAtTime(value,t,fade);
}
function qcStopWorldAudio(preserveMusic=false){
 qcAudio.worldActive=false;
 if(!audio)return;
 for(const bus of [ambGain,qcWeatherAudio?.master,qcWaterAudio?.bed.gain,qcWaterAudio?.current.gain,qcAudio.recordGain,preserveMusic?null:qcAudio.worldMusicGain])qcAudioGainTarget(bus,0,.025);
 for(const bus of [qcAudio.worldFxGain,qcAudio.worldOutput])if(bus){bus.gain.cancelScheduledValues(0);bus.gain.value=0;}
 // AudioBuffer source is stopped, not just hidden, so an old record is never resumed in another world.
 qcPackLoop('record',null,0,false);
 qcAudio.currentRecord=null;qcAudio.scanTime=0;qcAudio.profile=null;
}
function qcLeaveWorldAudio(){
 const alreadyExited=qcAudioExited;qcAudioExited=true;qcStopWorldAudio();qcBackdropTick('off');
 // Music is wired separately so solo pause can keep it, but exiting the world cuts it immediately.
 const music=qcAudio.worldMusicGain?.gain;
 if(music){music.cancelScheduledValues(0);music.value=0}
 if(!alreadyExited&&qcAudio.worldFxGain){
  // A queued thunder/clink must not become audible in the next loaded world.
  qcAudio.worldFxGain.disconnect();const bus=audio.createGain();bus.gain.value=0;
  bus.connect(qcAudio.worldOutput);qcAudio.worldFxGain=bus;
  for(const shot of qcPackAudioShots)if(shot.world){qcPackDisposeAudio(shot);qcPackAudioShots.delete(shot)}
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){qcStopWorldAudio();qcBackdropTick('off')}});
const QC_SYNTH_TONES={
   click:['square',520,520,.05,.07],brk:['sawtooth',160,90,.08,.11],plc:['square',300,360,.06,.08],
   jump:['sine',240,480,.05,.12],hurt:['sawtooth',140,60,.12,.18],
   drink:['triangle',420,620,.07,.12],hit:['square',210,110,.08,.1],step:['triangle',110,80,.02,.04],hiss:['sawtooth',600,200,.1,.35],
   craft:['sine',440,660,.07,.15],thunder:['sawtooth',90,35,.45,.9]
  };
Object.assign(QC_SYNTH_TONES,{
   'portal-nether':['triangle',110,73,.075,.8],
   'portal-end':['sine',227,113,.08,.72],
   'portal-sift':['sine',493,620,.071,.62],
   'step-water':['sine',570,240,.042,.128],
   'step-soft':['triangle',175,68,.035,.087],
   'step-stone':['triangle',375,155,.04,.073],
   rabbit:['sine',950,530,.042,.10],
   'rabbit-hop':['triangle',275,125,.027,.067],
   'wood-open':['triangle',160,286,.075,.12], 'wood-close':['square',205,103,.060,.10],
   'iron-open':['sawtooth',144,355,.060,.105], 'iron-close':['square',302,117,.082,.13],
   bow:['triangle',1230,146,.052,.115],
   throw:['sine',620,195,.035,.095]
  });
let qcEatCrunch=null;
function qcBakeEatCrunch(context){
 const rate=context.sampleRate,duration=.15,buffer=context.createBuffer(1,Math.ceil(rate*duration),rate);
 const out=buffer.getChannelData(0),pulses=[[0,.034,1],[.033,.038,.72],[.074,.057,.44]];
 let low=0,slow=0,state=472908311;
 for(let i=0;i<out.length;i++){
  const t=i/rate;state=(Math.imul(state,1664525)+1013904223)>>>0;
  const white=state/2147483648-1;
  low+=(white-low)*.34;slow+=(low-slow)*.042;
  let e=0;
  for(const [at,length,weight] of pulses){
   const u=(t-at)/length;
   if(u>=0&&u<1)e+=weight*Math.min(1,u*17)*Math.pow(1-u,2.3);
  }
  // A rough dry bite with a little low body, no pitched UI chirp.
  out[i]=e*((low-slow)*.68+slow*.68+(white-low)*.20);
 }
 return buffer;
}
function qcPlayEatCrunch(ui){
 startAmbient();if(!cfg.vol||audio?.state!=='running')return;
 safe(()=>{
  const src=audio.createBufferSource(),gain=audio.createGain();
  src.buffer=qcEatCrunch??=qcBakeEatCrunch(audio);
  src.playbackRate.value=.90+Math.random()*.24;
  gain.gain.value=.47*cfg.vol;
  src.connect(gain).connect(ui?audio.destination:qcAudio.worldFxGain);
  src.onended=()=>{src.disconnect();gain.disconnect()};
  src.start();
 });
}
function qcUiClick(){sfx('click',null,true)}
function sfx(type,src,ui=false){
 if(!ui&&!qcWorldAudioLive())return;
 if(type==='mob'&&qcMobVoice(src))return;
 qcCaption(type,src);if(!cfg.snd)return;
 if(qcPackFx(type,cfg.vol,ui))return;
 if(type==='eat'&&!src?.qcDrink){qcPlayEatCrunch(ui);return}
 if(type==='blab'||type==='blab-pet'){qcBlabTone(type,src);return}
 startAmbient();if(!cfg.vol)return;
 safe(()=>{
  if(!audio||audio.state!=='running')return;
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  const [tp,f1,f2,vol,dur]=type==='mob'?['triangle',180+Math.random()*140,120+Math.random()*80,.04,.12]:QC_SYNTH_TONES[type==='eat'?'drink':type]||QC_SYNTH_TONES.click;
  o.type=tp;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(Math.max(.001,vol*cfg.vol),t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(ui?audio.destination:qcAudio.worldFxGain);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+dur+.01);
 });
}

function qcStartSound(){
 if(!qcAudioGesture||!cfg.snd||document.hidden)return;
 safe(()=>{
  audio=audio||new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{});
  if(qcAudio.voices)return;
  const master=audio.createGain(),bed=audio.createGain(),wind=audio.createGain(),filter=audio.createBiquadFilter(),recordGain=audio.createGain(),menuGain=audio.createGain(),worldMusicGain=audio.createGain(),worldFxGain=audio.createGain(),worldOutput=audio.createGain();
  qcAudio.voices=[audio.createOscillator(),audio.createOscillator()];
  qcAudio.voices.forEach((o,i)=>{o.type='sine';o.frequency.value=i?165:110;o.connect(bed);o.start()});
  const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),samples=buf.getChannelData(0);
  for(let i=0,prev=0;i<samples.length;i++){prev=.33*(Math.random()*2-1)+.67*prev;samples[i]=prev}
  const source=audio.createBufferSource();source.buffer=buf;source.loop=true;filter.type='lowpass';filter.frequency.value=530;
  master.gain.value=bed.gain.value=wind.gain.value=recordGain.gain.value=menuGain.gain.value=worldMusicGain.gain.value=0;
  worldFxGain.gain.value=worldOutput.gain.value=qcWorldAudioLive()?1:0;
  source.connect(filter).connect(wind).connect(master);bed.connect(master);master.connect(worldOutput);recordGain.connect(worldOutput);menuGain.connect(audio.destination);worldMusicGain.connect(audio.destination);worldFxGain.connect(worldOutput);worldOutput.connect(audio.destination);source.start();
  qcAudio.bed=bed;qcAudio.wind=wind;qcAudio.filter=filter;qcAudio.recordGain=recordGain;qcAudio.menuGain=menuGain;qcAudio.worldMusicGain=worldMusicGain;qcAudio.worldFxGain=worldFxGain;qcAudio.worldOutput=worldOutput;
  ambGain=master;ambStarted=true;
 });
}
function qcChime(f,h=.29,v=.06,delay=0,shape='sine',dest=null){
 if(!audio||audio.state!=='running'||!cfg.snd)return;
 if(dest!==qcAudio.menuGain&&dest!==qcAudio.worldMusicGain&&!qcWorldAudioLive())return;
 const t=audio.currentTime+Math.max(0,delay),o=audio.createOscillator(),g=audio.createGain();
 o.type=shape;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.0001,t);
 g.gain.linearRampToValueAtTime(Math.max(.001,v),t+.016);
 g.gain.exponentialRampToValueAtTime(.0001,t+h);
 o.connect(g).connect(dest||qcAudio.worldFxGain);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+h+.024);
}

function qcNoiseBuffer(){
 if(!noise){
  noise=audio.createBuffer(1,audio.sampleRate/2,audio.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 }
 return noise;
}

