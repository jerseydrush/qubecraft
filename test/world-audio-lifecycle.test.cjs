const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const path=require('node:path'),root=path.join(__dirname,'..');
const get=s=>fs.readFileSync(path.join(root,s),'utf8').replaceAll('\r\n','\n');
const extract=(s,name)=>{const i=s.indexOf('function '+name+'(');return s.slice(i,s.indexOf('\n}',i)+2)};
const bus=()=>({connect(){},disconnect(){this.disconnected=true},gain:{value:.2,cancelScheduledValues(){},setTargetAtTime(v){this.value=v}}});
const game=get('src/app/gameplay.js'),music=get('src/audio/music.js');
const doc={hidden:false,addEventListener(){}};
const weather={master:bus(),filter:{frequency:{setTargetAtTime(){}}},rain:bus(),snow:bus(),sand:bus()};
const w={isRaining:true,playing:true,worldLoaded:true,panoramaMenu:false,qcWorldLoading:false,document:doc,$:()=>null,
 cfg:{snd:true,vol:1,amb:.65,music:.7},audio:{currentTime:1,state:'running',createGain:bus},qcAudio:{recordGain:bus(),menuGain:bus(),worldMusicGain:bus(),worldFxGain:bus(),worldOutput:bus()},
 ambGain:bus(),qcWeatherAudio:weather,qcWaterAudio:{bed:{gain:bus()},current:{gain:bus()}},qcBackdrop:{mode:'world',current:{tick:.3,bars:[],root:132},at:100,wait:0},
 qcPackLoop(){},qcCaption(){},qcPackAudioShots:new Set(),qcPackAudioBuffers:new Map(),weatherOpen:1,wetView:1,snowView:0,sandView:0,thunderView:0,qcDimName:'overworld',
 safe:f=>f(),qcWeatherExposure:x=>x,clamp:x=>x,qcWeatherCaption(){},QC_BACKDROP_SCORES:[{tick:.3,bars:[],root:88},{tick:.3,bars:[],root:99}]};
vm.createContext(w);
const evalJS=s=>vm.runInContext(s,w),ok=(name,value)=>{assert.ok(value,name);console.log('PASS '+name)};

const synth=get('src/audio/synth.js');
evalJS(synth.slice(synth.indexOf('// Single local playback boundary'),synth.indexOf('const QC_SYNTH_TONES'))+'\n'+extract(game,'updateRainSound')+'\n'+extract(music,'qcBackdropTick'));
evalJS('panoramaMenu=true;updateRainSound()');
ok('patched panorama gate prevents rain even with stale host state',weather.master.gain.value===0);
evalJS('panoramaMenu=false;updateRainSound()');ok('rain plays back in world',weather.master.gain.value>0);
evalJS('isRaining=false;updateRainSound()');ok('stale wet visuals cannot play a rain burst in clear weather',weather.master.gain.value===0);
evalJS('isRaining=true;updateRainSound()');
evalJS('var ticks=[]; qcStepFoleyIndex=paused=>ticks.push(["index",paused]); qcFluidAmbience=()=>ticks.push(["fluid"]); qcFireFoley=(_,paused)=>ticks.push(["fire",paused]); qcMobFoley=(_,paused)=>ticks.push(["mobs",paused]);');
evalJS(extract(music,'qcTickAudio'));
evalJS('var qc15Room={token:"joined"};playing=false;qcTickAudio(.1,true)');
ok('multiplayer overlay keeps rain, fluid, fire and mob ambience active',weather.master.gain.value>0&&evalJS('JSON.stringify(ticks)===JSON.stringify([["index",false],["fluid"],["fire",false],["mobs",false]])'));
evalJS('qc15Room=null;ticks=[];qcTickAudio(.1,true)');
ok('leaving a multiplayer room under an overlay mutes ambience and stops fluid work',weather.master.gain.value===0&&evalJS('JSON.stringify(ticks)===JSON.stringify([["index",true],["fire",true],["mobs",true]])'));
evalJS('playing=true;qcTickAudio(.1,false);');
evalJS('playing=false;qcStopWorldAudio(true);qcBackdropTick("world")');
ok('pause keeps score while cutting rain, other ambient, underwater and effects',w.qcBackdrop.current?.root===132&&w.qcAudio.worldMusicGain.gain.value>0&&weather.master.gain.value===0&&w.ambGain.gain.value===0&&w.qcAudio.worldFxGain.gain.value===0&&w.qcWaterAudio.bed.gain.gain.value===0);
evalJS('playing=true;qcBackdropTick("world");qcBackdropTick("world")');
ok('quick resume keeps the same world score and never activates the menu bus',w.qcBackdrop.current?.root===132&&w.qcAudio.menuGain.gain.value===0);
evalJS('var windowOldFx=qcAudio.worldFxGain;qcLeaveWorldAudio();playing=true;updateRainSound();qcBackdropTick("menu")');
ok('main menu gets separate music, no world score, rain, ambience or jukebox',w.qcBackdrop.current?.root!==132&&w.qcAudio.menuGain.gain.value>0&&w.qcAudio.worldMusicGain.gain.value===0&&weather.master.gain.value===0&&w.qcAudio.recordGain.gain.value===0);
ok('main exit disconnects queued world one-shots and hard-mutes their master',evalJS('windowOldFx.disconnected&&qcAudio.worldFxGain!==windowOldFx&&qcAudio.worldOutput.gain.value===0'));
const pack=get('src/audio/pack-audio.js');
evalJS(extract(synth,'sfx')+'\n'+extract(pack,'qcPackFx'));
evalJS(`qcPackAudioBuffers.set('click',{});var heard=[];qcPackAudioSource=(b,v,l,end,dest)=>{heard.push(dest);return {}};sfx('click');qcPackFx('click',1);sfx('click',null,true)`);
ok('automatic native and packed gameplay clicks are silent while the intentional UI click plays',evalJS('heard.length===1'));
evalJS('qcAudioExited=false;qcWorldLoading=true;updateRainSound()');ok('dimension or world load cannot restart rain',weather.master.gain.value===0);
evalJS('qcWorldLoading=false;document.hidden=true;updateRainSound()');ok('hidden page stays quiet',weather.master.gain.value===0);
