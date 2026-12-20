'use strict';
// Qubecraft audio: music. Ordered compatibility script for the existing gameplay bindings.

const qcAudio = {voices:null, bed:null, wind:null, filter:null, eventTime:0, scanTime:0, profile:null, currentRecord:null, recordGain:null, queueAt:0, step:0, finished:false, menuGain:null, menuOn:false, menuAt:0, menuStep:0};
const QC_HUSH={base:110, wind:320, bed:.009, air:.002, interval:11, notes:[0,7,12,14]};
const QC_ATMO={
 Plains:{base:110,wind:560,bed:.008,air:.004,interval:7,notes:[0,7,12,16]},
 Ocean:{base:82,wind:290,bed:.01,air:.016,interval:6,notes:[0,5,9,14]},
 'Warm Ocean':{base:104,wind:430,bed:.009,air:.013,interval:6.7,notes:[0,4,7,11,16]},
 Jungle:{base:126,wind:980,bed:.007,air:.009,interval:4.2,notes:[0,4,7,12,17]},
 Swamp:{base:70,wind:390,bed:.012,air:.005,interval:5,notes:[0,2,5,7]},
 Winter:{base:138,wind:520,bed:.006,air:.015,interval:8,notes:[0,5,12,19]},
 Desert:{base:96,wind:395,bed:.01,air:.018,interval:7,notes:[0,3,7,10]},
 Mountains:{base:102,wind:760,bed:.009,air:.018,interval:5.3,notes:[0,5,7,12]},
 Cave:{base:65,wind:430,bed:.015,air:.007,interval:5.8,notes:[0,3,7,10]},
 Moss:{base:72,wind:510,bed:.012,air:.008,interval:4.8,notes:[0,4,9,12]},
 Dripstone:{base:58,wind:385,bed:.014,air:.007,interval:4.3,notes:[0,7,10,18]},
 Ice:{base:93,wind:510,bed:.012,air:.008,interval:4.8,notes:[0,5,12,17]},
 Sulfur:{base:50,wind:265,bed:.019,air:.016,interval:5.7,notes:[0,2,6,11]},
 Dark:{base:46,wind:175,bed:.02,air:.015,interval:4.2,notes:[0,1,5,8]},
 nether:{base:54,wind:240,bed:.021,air:.035,interval:5.5,notes:[0,3,6,8]},
 end:{base:74,wind:230,bed:.015,air:.008,interval:7,notes:[0,6,11,16]},
 sift:{base:116,wind:730,bed:.015,air:.013,interval:3.8,notes:[0,2,7,9,14]}
};
const QC_SONGS={
 320:{beat:.4,key:196,seq:[0,7,12,7,2,9,14,9,4,11,16,11,2,9,14,7],bass:[0,2,4,2],voice:'triangle'},
 321:{beat:.31,key:146.83,seq:[0,3,7,10,7,5,3,0,6,10,13,10,3,7,8,5],bass:[0,0,6,3],voice:'sine'},
 322:{beat:.50,key:233.08,seq:[0,4,9,16,7,null,11,4,5,9,12,17,12,9,7,null],bass:[0,7,5,0],voice:'sine'}
};

function qcCurrentAtmo(){
 const dim=typeof qcDimension==='function'?qcDimension():'overworld';
 if(dim!=='overworld'){
  const p=QC_ATMO[dim]||QC_HUSH,bm=typeof qcDimensionBiome==='function'?String(qcDimensionBiome(P.x|0,P.z|0)):'';
  return {...p,...(QC_DIM_SOUND[bm]||{}),dimension:dim};
 }
 const cave=!hasSky(P.x|0,Math.floor(P.y),P.z|0);
 let name=cave?'Cave':getBiome(P.x|0,P.z|0);
 if(cave&&typeof qcCaveAt==='function')name=qcCaveAt(P.x|0,Math.floor(P.y),P.z|0)||name;
 if(!cave&&isNight)return {base:82,wind:420,bed:.012,air:.007,interval:5.2,notes:[0,2,5,9]};
 return QC_ATMO[name]||QC_HUSH;
}

// Original 8-bar loop: square-wave sparkle, triangle lead, and quiet rising arpeggios.
const QC_MENU_SCORE=[
 {chord:[0,4,7,14], melody:[12,14,null,19,17,null,14,9]},
 {chord:[-3,0,4,7], melody:[11,null,14,16,null,18,16,14]},
 {chord:[-7,-3,0,4], melody:[12,16,17,null,19,null,21,17]},
 {chord:[-5,0,2,7], melody:[16,null,14,9,11,14,null,16]},
 {chord:[0,4,7,11], melody:[19,18,16,null,14,16,14,11]},
 {chord:[4,7,11,16], melody:[12,null,16,21,19,16,null,14]},
 {chord:[-7,-3,0,4], melody:[17,19,16,12,null,9,11,14]},
 {chord:[-5,-1,2,7], melody:[14,null,11,9,7,null,11,null]}
];
// Original, sparse variations for the title screen and occasional in-world music.
const qcScoreBar=(chord,melody)=>({chord,melody});
const QC_BACKDROP_SCORES=[
 {root:146.83,tick:.260,bars:QC_MENU_SCORE},
 {root:130.81,tick:.335,bars:[
  qcScoreBar([0,4,7,11],[12,null,16,null,19,16,null,14]),
  qcScoreBar([-3,0,4,7],[12,11,null,7,null,11,14,null]),
  qcScoreBar([-7,-3,0,4],[9,null,12,16,null,14,12,null]),
  qcScoreBar([-5,0,2,7],[7,null,12,14,19,null,17,14]),
  qcScoreBar([0,4,7,14],[16,null,19,null,24,null,19,16]),
  qcScoreBar([-3,0,4,7],[14,null,11,16,null,12,11,null]),
  qcScoreBar([-5,-1,2,7],[7,null,11,null,14,12,7,null]),
  qcScoreBar([0,4,7,11],[12,null,7,null,4,null,0,null])]},
 {root:164.81,tick:.307,bars:[
  qcScoreBar([0,3,7,14],[7,12,null,15,19,null,15,null]),
  qcScoreBar([3,7,10,14],[17,null,14,15,null,10,7,null]),
  qcScoreBar([-4,0,3,7],[12,null,15,19,null,14,12,null]),
  qcScoreBar([-2,2,5,9],[10,null,14,17,14,null,10,null]),
  qcScoreBar([0,3,7,14],[7,null,15,19,null,24,19,15]),
  qcScoreBar([3,7,10,14],[17,null,15,14,null,10,7,null]),
  qcScoreBar([-2,2,5,9],[9,null,14,null,12,10,null,7]),
  qcScoreBar([0,3,7,14],[7,12,null,15,null,14,12,null])]},
 {root:110.00,tick:.355,bars:[
  qcScoreBar([0,4,7,11],[16,null,19,23,null,21,19,null]),
  qcScoreBar([4,7,11,14],[16,18,null,19,null,16,14,null]),
  qcScoreBar([2,5,9,12],[14,null,17,21,null,17,14,null]),
  qcScoreBar([-5,-1,2,7],[14,11,null,7,null,11,14,null]),
  qcScoreBar([0,4,7,14],[12,null,16,19,24,null,21,19]),
  qcScoreBar([4,7,11,14],[16,null,19,23,null,21,16,null]),
  qcScoreBar([-5,-1,2,7],[14,null,11,14,null,9,7,null]),
  qcScoreBar([0,4,7,11],[12,null,16,null,19,null,12,null])]}
];
const qcBackdrop={last:-1,current:null,step:0,at:0,wait:null,mode:'off'};
function qcBackdropTick(mode,dt=0){
 if(!qcAudio.menuGain||!audio)return;
 const t=audio.currentTime,enabled=cfg.snd&&cfg.music>0&&!document.hidden&&audio.state==='running';
 if(!enabled)mode='off';
 const pack=mode==='menu'&&qcPackAudioBuffers.has('menu');
 qcPackLoop('menu',pack?'menu':null,.27*cfg.music,true);
 const g=mode==='world'?qcAudio.worldMusicGain:qcAudio.menuGain;
 if(qcBackdrop.mode!==mode||qcBackdrop.pack!==pack){
  qcAudioGainTarget(qcAudio.worldMusicGain,0,mode==='world'?null:.06);
  qcAudioGainTarget(qcAudio.menuGain,0,(mode!=='menu'||pack) ? .12 : null);
  qcBackdrop.pack=pack;
 }
 if(qcBackdrop.mode!==mode){
  qcBackdrop.mode=mode;qcBackdrop.current=null;qcBackdrop.at=t;
  if(mode==='world')qcBackdrop.wait=22+Math.random()*32;
 }
 if(mode==='off'||pack)return;
 const duck=mode==='world'&&qcAudio.recordGain?.gain.value>.045?.46:1;
 g.gain.setTargetAtTime((mode==='menu'?.29:.21)*cfg.music*duck,t,.38);
 if(!qcBackdrop.current){
  if(mode==='world'){qcBackdrop.wait=(qcBackdrop.wait??(22+Math.random()*32))-dt;if(qcBackdrop.wait>0)return}
  else if(qcBackdrop.at>t+.18)return;
  const count=QC_BACKDROP_SCORES.length,roll=Math.floor(Math.random()*(count-(qcBackdrop.last>=0?1:0)));
  const index=qcBackdrop.last>=0&&roll>=qcBackdrop.last?roll+1:roll;
  qcBackdrop.current=QC_BACKDROP_SCORES[index];qcBackdrop.last=index;qcBackdrop.step=0;qcBackdrop.at=t+.09;
 }
 if(qcBackdrop.at<t-.17)qcBackdrop.at=t+.035;
 const song=qcBackdrop.current,hz=n=>song.root*2**(n/12);
 while(qcBackdrop.at<t+.145){
  const i=qcBackdrop.step++,j=i%8,bar=song.bars[Math.floor(i/8)],delay=qcBackdrop.at-t;
  if(!bar){qcBackdrop.current=null;qcBackdrop.wait=55+Math.random()*65;qcBackdrop.at+=1.6;break}
  const note=bar.melody[j],length=song.tick;
  if(note!==null){
   qcChime(hz(note),length*2.05,.12,delay,'triangle',g);
   qcChime(hz(note+12),length*1.3,.018,delay+.014,'sine',g);
  }
  if(j===0||j===4)qcChime(hz(bar.chord[0]-12),length*3.0,.095,delay,'sine',g);
  qcChime(hz(bar.chord[[1,2,3,2,1,3,2,3][j]]),length*1.8,.053,delay,'sine',g);
  qcBackdrop.at+=length*(j%2===0?1.065:.935);
 }
}

function qcTickAudio(dt,inMenu){
 const active=qcWorldAudioLive(inMenu);
 qcStepFoleyIndex(!active);
 if(active!==qcAudio.worldActive){qcAudio.worldActive=active;if(!active)qcStopWorldAudio(inMenu&&!panoramaMenu);else{qcAudioGainTarget(qcAudio.worldOutput,1,.055);qcAudioGainTarget(qcAudio.worldFxGain,1,.055);}}
 updateRainSound(active?wetView:0);
 if(active)qcFluidAmbience(dt);
 qcFireFoley(dt,!active);qcMobFoley(dt,!active);
 if(!audio||!qcAudio.voices)return;
 const t=audio.currentTime,live=cfg.snd&&active;
 qcTickRecord(live);qcBackdropTick(!panoramaMenu&&!qcAudioExited&&(live||inMenu&&!qcWorldLoading)?'world':inMenu&&!active?'menu':'off',dt);
 const submerged=qcWaterEnvironmentAudio(dt,live,t);
 if(ambGain)ambGain.gain.setTargetAtTime(live?cfg.amb*(submerged?.33:1):0,t,live?.24:.42);
 qcAudio.scanTime-=dt;
 if(live&&qcAudio.scanTime<=0){
  qcAudio.scanTime=.46;const next=qcCurrentAtmo();
  if(qcAudio.profile?.dimension!==next.dimension)qcAudio.eventTime=.65;
  qcAudio.profile=next;
  const p=qcAudio.profile;
  qcAudio.voices[0].frequency.setTargetAtTime(p.base,t,.42);qcAudio.voices[1].frequency.setTargetAtTime(p.base*(getBiome(P.x|0,P.z|0)==='Winter'?1.496:1.501),t,.48);
  qcAudio.bed.gain.setTargetAtTime(p.bed,t,.52);qcAudio.wind.gain.setTargetAtTime(p.air,t,.62);qcAudio.filter.frequency.setTargetAtTime(p.wind,t,.61);
 }
 if(live&&!submerged&&cfg.amb>.02){
  qcAudio.eventTime-=dt;
  if(qcAudio.eventTime<=0){
   const p=qcAudio.profile||QC_HUSH;
   qcAudio.eventTime=p.interval*(.54+Math.random()*.94);
   const pick=()=>p.notes[Math.random()*p.notes.length|0],f=p.base*(p.base<80?5:7)*2**(pick()/12);
   if(p.dimension)qcDimensionTone(p,f,pick);
   else {qcChime(f,.21+Math.random()*.26,.013,0,Math.random()<.7?'sine':'triangle',ambGain);
   if(Math.random()<.5)qcChime(f*2**((3+pick())/24),.24,.008,.16,'sine',ambGain);}
  }
 }
}
const qcNotePitches=new Map(),qcRecords=new Map();
/* Original WebAudio voicings: stable tuning; a substrate only changes the instrument. */
const QC_NOTE_BLOCKS={
 bass:new Set([4,8,19,20,21,22,29,49,53,54,58,59,60,100,101,175,176,177,178,179,180,181,182,203,204,243,251,252,253]),
 kick:new Set([3,6,11,23,24,25,26,30,50,174,197,199,200,207,245,246,247,248,250]),
 snare:new Set([5,198,230]),
 bell:new Set([454]),
 flute:new Set([456])
};
function qcNoteInstrument(pos){
 const id=pos?get(pos[0],pos[1]-1,pos[2]):0;
 if(id===7||(typeof QC_GLASS!=='undefined'&&QC_GLASS.has(id)))return 'glass';
 for(const name in QC_NOTE_BLOCKS)if(QC_NOTE_BLOCKS[name].has(id))return name;
 return 'harp';
}
function qcSubstrateTone(name,f,v){
 switch(name){
 case 'bass':qcChime(f*.5,.25,v,0,'triangle');qcChime(f,.13,v*.23);break;
 case 'kick':qcChime(f*.38,.19,v,0,'sine');qcChime(f*.67,.052,v*.65,0,'triangle');break;
 case 'snare':qcChime(f*2.73,.075,v*.38,0,'square');qcChime(f*4.27,.095,v*.29,.006,'triangle');break;
 case 'glass':qcChime(f*2,.55,v*.58);qcChime(f*4.62,.25,v*.28);qcChime(f*6.3,.15,v*.16);break;
 case 'bell':qcChime(f,.85,v*.6);qcChime(f*2.76,.53,v*.38,0,'triangle');qcChime(f*4.08,.22,v*.22);break;
 case 'flute':qcChime(f*2,.46,v*.72);qcChime(f*4,.28,v*.12,.032);break;
 default:qcChime(f,.36,v,0,'triangle');qcChime(f*2,.15,v*.22);break;
 }
}
const QC_DIM_SOUND={
 'Nether Wastes':{base:54,wind:237,air:.034,interval:4.6,cue:'embers'},
 'Soul Sand Valley':{base:43,wind:165,air:.043,interval:5.4,notes:[0,1,7],cue:'wind'},
 'Basalt Deltas':{base:48,wind:510,air:.047,interval:3.5,notes:[0,3,6],cue:'basalt'},
 'Warped Forest':{base:65,wind:355,air:.019,interval:4.5,notes:[0,2,7,13],cue:'echo'},
 'Crimson Forest':{base:58,wind:306,air:.029,interval:4.2,notes:[0,3,7,10],cue:'spores'},
 'End Barrens':{base:59,wind:184,air:.005,bed:.011,interval:8.3},
 'Pearl Shoals':{base:112,wind:455,air:.02,interval:3.8,notes:[0,5,9,12]},
 'Crimson Isles':{base:103,wind:660,air:.012,interval:4.8,notes:[0,4,7,11]},
 'Turquoise Groves':{base:121,wind:815,air:.01,interval:4.4,notes:[0,2,7,9]}
};
function qcNetherAirCue(from,to,duration,amp,delay,bus){
 const t=audio.currentTime+delay,source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 source.buffer=qcNoiseBuffer();source.loop=true;filter.type='bandpass';filter.Q.value=.9;
 filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+duration);
 gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(amp,t+duration*.26);
 gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
 source.connect(filter).connect(gain).connect(bus);
 source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect()};
 source.start(t,Math.random()*.35);source.stop(t+duration+.02);
}
function qcDimensionTone(p,f,pick){
 const amp=.021*cfg.amb,bus=ambGain;
 // Events route through the existing live-world fade bus. Radically different registers and envelopes.
 if(p.dimension==='nether'){
  const vary=.85+Math.random()*.30;
  switch(p.cue){
  case 'wind':
   qcNetherAirCue(220*vary,450*vary,1.18,amp*2,0,bus);
   qcChime(117*vary,.95,amp*.74,.12,'sine',bus);break;
  case 'basalt':
   for(let i=0;i<3;i++)qcNetherAirCue((620-i*110)*vary,190,.11+i*.03,amp*(2-i*.4),i*.096,bus);
   qcChime(62*vary,.36,amp*1.4,.15,'triangle',bus);break;
  case 'echo':
   qcChime(f*.81*vary,.77,amp*1.45,0,'sine',bus);
   qcChime(f*1.23*vary,.94,amp*.75,.23,'sine',bus);
   qcChime(f*.81*vary,.62,amp*.44,.44,'triangle',bus);break;
  case 'spores':
   qcNetherAirCue(790*vary,405,.72,amp*1.65,0,bus);
   qcChime(f*.43*vary,.56,amp*.94,.11,'triangle',bus);
   qcNetherAirCue(1050*vary,820,.14,amp*.95,.28,bus);break;
  default:
   qcChime(p.base*1.64*vary,.75,amp*1.55,0,'triangle',bus);
   qcNetherAirCue(1060*vary,390,.27,amp*1.65,.11,bus);
   qcNetherAirCue(820*vary,330,.15,amp*1.15,.34,bus);break;
  }
 }else if(p.dimension==='end'){
  qcChime(f*.65,1.43,amp*1.5,0,'sine',bus);
  qcChime(f*.65*1.008,1.34,amp,.09,'sine',bus);
  qcChime(f*.325,1.21,amp*.82,.29,'sine',bus);
 }else{
  const root=f*.88,seq=[1,2**((5+pick()%3)/12),2];
  seq.forEach((r,i)=>{
   qcChime(root*r,.54,amp*1.42,i*.15,'sine',bus);
   qcChime(root*r*2.02,.24,amp*.57,i*.15,'triangle',bus);
  });
 }
}
let qcBlabIdleAt=0;
function qcBlabTone(type,src){
 qcStartSound();if(!cfg.vol)return;
 const d=src?Math.hypot(P.x-src.x,P.y-src.y,P.z-src.z):0;
 const v=.07*cfg.vol*Math.max(0,1-d/13);if(v<=.002)return;
 const happy=type==='blab-pet',f=520*(.95+Math.random()*.1);
 (happy?[1,1.33,1.63,1.49]:[1,1.31,.88]).forEach((r,i)=>{
  qcChime(f*r,i===0?.10:.15,v*(1-i*.12),i*.078,'sine');
  qcChime(f*r*1.98,.071,v*.19,i*.078+.006,'triangle');
 });
}

const QC_NOTE_COLORS=['#ff7575','#ffbd53','#ffeb6e','#90ef6e','#5fe6d5','#79adff','#bb91ff','#ff9ad7'];
let qcRecordNoteAt=0,qcRecordNoteKey=null,qcRecordNoteStep=0;
function qcMusicBlockIcon(ctx,id){
 if(id!==220&&id!==221)return false;
 const fill=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 if(id===220){
  fill(2,3,28,26,'#3b201a');fill(4,5,24,22,'#9d5932');fill(5,7,22,2,'#cf874c');
  fill(5,11,22,15,'#633322');fill(7,12,18,11,'#392323');
  for(let y=13;y<23;y+=3)for(let x=8;x<24;x+=3)fill(x,y,2,1,'#bd8851');
  fill(5,25,22,2,'#b36d3d');
 }else{
  fill(2,5,28,23,'#392728');fill(3,6,26,20,'#a96643');
  fill(4,6,24,15,'#c78e60');fill(4,22,24,4,'#6d3f31');fill(5,24,22,1,'#9e5c43');
  fill(8,10,14,8,'#241f31');fill(10,8,10,12,'#241f31');fill(11,10,8,8,'#3d3a51');
  fill(13,12,4,4,'#ef9a50');fill(15,13,1,2,'#30293b');
  fill(24,7,2,10,'#dfc8a8');fill(21,16,5,2,'#aaa1aa');fill(24,18,2,1,'#674d4b');
 }
 return true;
}
function qcMusicParticle(pos,pitch){
 if(!pos||!qcWorldAudioLive()||(P.x-pos[0]-.5)**2+(P.y-pos[1])**2+(P.z-pos[2]-.5)**2>20**2)return;
 qcParticleEffect(5,pos[0]+.5,pos[1]+1.1,pos[2]+.5,QC_NOTE_COLORS[pitch%QC_NOTE_COLORS.length]);
}
function qcRecordParticle(key,t){
 if(key!==qcRecordNoteKey){qcRecordNoteKey=key;qcRecordNoteAt=t;qcRecordNoteStep=0}
 if(t<qcRecordNoteAt)return;
 qcRecordNoteAt=t+(qcVisualScale<.8?.9:.52);
 qcMusicParticle([key%N,qcIndexY(key),(key/N|0)%N],qcRecordNoteStep++);
}
function qcNoteTone(pitch,pos){
 if(!qcWorldAudioLive()||(P.x-pos[0]-.5)**2+(P.y-pos[1])**2+(P.z-pos[2]-.5)**2>20**2)return;
 qcMusicParticle(pos,pitch);
 qcCaption('note');qcStartSound();
 const f=155.56*2**(pitch/12),v=.105*cfg.vol;
 if(v>0)qcSubstrateTone(qcNoteInstrument(pos),f,v);
}
function qcSaveAudioBlocks(){
 return {notes:[...qcNotePitches].slice(0,4096),records:[...qcRecords].slice(0,4096)};
}
function qcLoadAudioBlocks(info){
 qcNotePitches.clear();qcRecords.clear();qcAudio.currentRecord=null;qcAudio.finished=false;qcRecordNoteKey=null;
 if(!info||typeof info!=='object')return;
 for(const [rows,map,block] of [[info.notes,qcNotePitches,220],[info.records,qcRecords,221]]){
  if(!Array.isArray(rows))continue;
  for(const tuple of rows.slice(0,4096)){
   if(!Array.isArray(tuple)||tuple.length!==2)continue;
   const [k,val]=tuple;
   if(!Number.isInteger(k)||k<0||k>=data.length||data[k]!==block)continue;
   if(block===220&&Number.isInteger(val)&&val>=0&&val<25)map.set(k,val);
   if(block===221&&val&&Object.hasOwn(QC_SONGS,val.id))map.set(k,{id:+val.id,returnable:val.returnable===true});
  }
 }
}
function qcTickRecord(live){
 const t=audio.currentTime,g=qcAudio.recordGain;
 let key=null,vol=0;
 if(live){
  for(const [k,r] of qcRecords){
   if(data[k]!==221)continue;
   const x=k%N,z=(k/N|0)%N,y=qcIndexY(k),d=Math.hypot(P.x-x-.5,P.z-z-.5,(P.y-y)*1.1);
   const v=Math.max(0,1-d/19);
   if(v>vol){key=k;vol=v}
  }
 }
 const audioKey=key===null?null:'record-'+qcRecords.get(key).id;
 if(qcPackLoop('record',audioKey,vol*.24*cfg.vol,false,key)){if(key!==null&&qcPackAudioTracks.has('record')&&!qcPackAudioTracks.get('record').finished)qcRecordParticle(key,t);g.gain.setTargetAtTime(0,t,.06);return;}
 g.gain.setTargetAtTime(vol*.24*cfg.vol,t,.20);
 if(key===null)return;
 if(key!==qcAudio.currentRecord){
  qcAudio.currentRecord=key;qcAudio.queueAt=t+.04;qcAudio.step=0;qcAudio.finished=false;
 }
 if(qcAudio.finished)return;
 qcRecordParticle(key,t);
 if(qcAudio.queueAt<t-.12)qcAudio.queueAt=t+.03;
 const song=QC_SONGS[qcRecords.get(key).id];
 while(qcAudio.queueAt<t+.15){
  const i=qcAudio.step++,note=song.seq[i%song.seq.length],delay=qcAudio.queueAt-t;
  if(note!==null)qcChime(song.key*2**(note/12),song.beat*.75,.20,delay,song.voice,g);
  if(i%4===0)qcChime(song.key*.5*2**(song.bass[(i/4|0)%song.bass.length]/12),song.beat*2.2,.16,delay,'sine',g);
  qcAudio.queueAt+=song.beat;
  if(qcAudio.step>=64){qcAudio.finished=true;break}
 }
}
function qcPlayNoteBlock(pos,tune=false){
 if(get(...pos)!==220)return false;
 const k=idx(...pos);let note=qcNotePitches.get(k)||0;
 if(tune&&!(typeof qcOnNote==='function'&&qcOnNote(pos,note)===true)){
  note=(note+1)%25;qcNotePitches.set(k,note);dirty=true;
  const label={en:'Note',ru:'Нота',uk:'Нота',es:'Nota'}[cfg.lang]||'Note';
  showItemToast(label+' '+(note+1)+'/25');
 }
 qcNoteTone(note,pos);
 if(typeof qc16NetworkMusicBlock==='function')qc16NetworkMusicBlock('note',pos,note);
 return true;
}
function qcUseMusicBlock(pos,block,item,faceCell=null){
 if(block!==220&&block!==221)return false;
 const k=idx(...pos);
 if(block===220)return qcPlayNoteBlock(pos,true);
 if(qcRecords.has(k)){qcEjectRecord(k,pos,faceCell,true);return true}
 if(!Object.hasOwn(QC_SONGS,item))return true;
 if(!(P.inv[item]>0)&&gameMode!=='creative')return true;
 const had=gameMode!=="creative"&&P.inv[item]>0;
 if(had){qcTakeInvStack(item,qcHeldStack(item),1);renderBar()}
 qcRecords.set(k,{id:item,returnable:had});qcAudio.currentRecord=null;qcRecordNoteKey=null;
 if(typeof qc16NetworkMusicBlock==='function')qc16NetworkMusicBlock('record',pos,item);
 if(typeof qcRSJukeboxChanged==='function')qcRSJukeboxChanged(pos);
 qcCaption('record');qcStartSound();showItemName(item);dirty=true;return true;
}
function qcRecordEjectCell(pos,faceCell,clicked){
 const [x,y,z]=pos;
 const open=p=>{
  if(!inside(...p))return false;
  const id=get(...p);return !qcSolid(id)&&!isLava(id)&&id!==61;
 };
 const above=[x,y+1,z];
 const front=Array.isArray(faceCell)&&faceCell.length===3&&faceCell.every(Number.isSafeInteger)&&
  Math.abs(faceCell[0]-x)+Math.abs(faceCell[1]-y)+Math.abs(faceCell[2]-z)===1&&faceCell[1]>=y&&open(faceCell)?faceCell:null;
 if(!clicked&&open(pos))return pos;
 if(open(above))return above;
 if(front)return front;
 for(const p of [[x+1,y,z],[x-1,y,z],[x,y,z+1],[x,y,z-1]])if(open(p))return p;
 const feet=[Math.floor(P.x),Math.floor(P.y),Math.floor(P.z)];
 return clicked&&open(feet)?feet:null;
}
function qcRecordStopped(k){
 if(qcAudio.currentRecord===k){
  qcAudio.currentRecord=null;qcAudio.finished=false;
  if(audio&&qcAudio.recordGain)qcAudio.recordGain.gain.setTargetAtTime(0,audio.currentTime,.07);
 }
 if(qcPackAudioTracks.get('record')?.identity===k)qcPackLoop('record',null,0,false);
 if(qcRecordNoteKey===k)qcRecordNoteKey=null;
}
function qcEjectRecord(k,pos,faceCell=null,clicked=false){
 const r=qcRecords.get(k);if(!r)return false;
 const cell=r.returnable?qcRecordEjectCell(pos,faceCell,clicked):null;
 if(r.returnable&&clicked&&!cell)return false;
 qcRecords.delete(k);if(typeof qcRSJukeboxChanged==='function')qcRSJukeboxChanged(pos);
 if(typeof qc16NetworkMusicBlock==='function')qc16NetworkMusicBlock('stop',pos,0);
 qcRecordStopped(k);
 if(r.returnable){
  const [x,y,z]=cell||pos,dx=Math.sign(P.x-(x+.5)),dz=Math.sign(P.z-(z+.5));
  spawnDrop(x+.5,y+.05,z+.5,r.id,dx*.34,1.6,dz*.34,.8);
 }
 dirty=true;return true;
}

