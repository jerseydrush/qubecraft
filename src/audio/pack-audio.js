'use strict';
// Qubecraft audio: pack-audio. Ordered compatibility script for the existing gameplay bindings.

// Resource pack audio is decoded locally before activating the pack. It never fetches a URL.
let qcPackAudioBuffers=new Map();
const qcPackAudioTracks=new Map(),qcPackAudioShots=new Set();
function qcPackAudioKeys(){
 return ['menu',...Object.keys(QC_SONGS).map(id=>'record-'+id),'click','brk','plc','jump','hurt','eat','hit','step','hiss','craft','mob','thunder',
  'portal-nether','portal-end','portal-sift','mob-horse-hoof',...Object.keys(qcFootSounds).map(x=>'mob-horse-hoof-'+x),'rabbit','rabbit-hop','blab','blab-pet','bow','throw','step-water','step-soft','step-stone','land',
  ...Object.keys(qcFootSounds).map(x=>'step-'+x),...Object.keys(QC_BLOCK_TONES).flatMap(x=>['break-'+x,'place-'+x]),
  ...Object.keys(QC_MOB_VOICES).map(x=>'mob-'+x),...Object.keys({...QC_MOB_VOICES,...QC_MOB_HURT_EXTRAS}).filter(x=>x!=='villager').map(x=>'mob-'+x+'-hurt'),'mob-hurt','villager-hurt','villager-death','villager-trade','villager-greet','village-bell','tnt-blast','crystal-blast','fire-crackle','fire-soul','fluid-water','fluid-pearl','fluid-lava'].filter((k,i,a)=>a.indexOf(k)===i);
}
async function qcPackDecodeAudio(section){
 if(section===undefined)return new Map();
 if(!section||typeof section!=='object'||Array.isArray(section)||Object.getPrototypeOf(section)!==Object.prototype)throw Error('Invalid audio section');
 const valid=new Set(qcPackAudioKeys()),rows=Object.entries(section);
 if(rows.length>40)throw Error('Too many audio clips');
 const out=new Map();let sum=0,pcm=0,decoder;
 for(const [key,url] of rows){
  if(!valid.has(key)||typeof url!=='string'||url.length>2097250)throw Error('Invalid audio entry: '+key);
  const m=/^data:audio\/(wav|wave|x-wav|mpeg|mp3|ogg|opus);base64,([A-Za-z0-9+/]+={0,2})$/.exec(url);
  if(!m||m[2].length%4!==0)throw Error('Invalid embedded audio: '+key);
  const raw=atob(m[2]);sum+=raw.length;
  if(raw.length>1572864||sum>5242880)throw Error('Audio exceeds size limit');
  const wav=['wav','wave','x-wav'].includes(m[1]),ogg=['ogg','opus'].includes(m[1]),music=key==='menu'||key.startsWith('record-');
  if(wav?(raw.slice(0,4)!=='RIFF'||raw.slice(8,12)!=='WAVE'):ogg?raw.slice(0,4)!=='OggS':!(raw.startsWith('ID3')||raw.charCodeAt(0)===255&&(raw.charCodeAt(1)&224)===224))throw Error('Unrecognized audio format');
  const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
  if(wav&&bytes.length>=44){
   const h=new DataView(bytes.buffer);
   if(raw.slice(12,16)==='fmt '&&h.getUint16(22,true)>2)throw Error('Audio must be mono or stereo');
  }
  decoder ||= new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,24000);
  const buf=await new Promise((resolve,reject)=>{
   // Older WKWebViews only implement the callback form.
   const task=decoder.decodeAudioData(bytes.buffer,resolve,reject);
   if(task&&typeof task.then==='function')task.then(resolve,reject);
  });
  pcm+=buf.length*buf.numberOfChannels*4;
  if(buf.numberOfChannels>2||buf.duration<=0||buf.duration>(music?180:4)||pcm>50331648)throw Error('Audio decoded duration/size limit: '+key);
  out.set(key,buf);
 }
 return out;
}
function qcPackDisposeAudio(v,fade=false){
 if(!v)return;
 try{
  if(fade&&audio?.state==='running'){const t=audio.currentTime,life=typeof fade==='number'?fade:.11;v.g.gain.setTargetAtTime(0,t,life*.22);v.node.stop(t+life);return}
  v.node.stop();
 }catch{}
}
function qcPackSetAudio(buffers){
 for(const v of qcPackAudioTracks.values())qcPackDisposeAudio(v,true);
 for(const v of qcPackAudioShots)qcPackDisposeAudio(v,true);
 qcPackAudioTracks.clear();qcPackAudioShots.clear();
 qcPackAudioBuffers=buffers instanceof Map?buffers:new Map();
 qcAudio.menuOn=false;qcAudio.currentRecord=null;
}
function qcPackAudioSource(buffer,volume,loop,end,bus=audio.destination){
 const node=audio.createBufferSource(),g=audio.createGain(),v={node,g,finished:false};
 node.buffer=buffer;node.loop=loop;g.gain.value=volume;
 node.connect(g).connect(bus);
 node.onended=()=>{v.finished=true;node.disconnect();g.disconnect();if(end)end(v)};
 node.start();
 return v;
}
function qcPackFx(key,level,ui=false){
 const keys=typeof key==='string'?[key]:key;
 let buf;
 for(const k of keys){buf=qcPackAudioBuffers.get(k);if(buf)break}
 if(!buf)return false;
 const world=!ui;
 if(!cfg.snd||!(level>0)||world&&!qcWorldAudioLive()||qcPackAudioShots.size>=18)return true;
 if(!audio||audio.state!=='running')qcStartSound();
 if(audio?.state==='running')safe(()=>{
  const v=qcPackAudioSource(buf,Math.min(1,level)*.44,false,x=>qcPackAudioShots.delete(x),world?qcAudio.worldFxGain:audio.destination);
  v.world=world;qcPackAudioShots.add(v);
 });
 return true;
}
function qcPackLoop(lane,key,level,loop,identity=null){
 const old=qcPackAudioTracks.get(lane),buf=qcPackAudioBuffers.get(key);
 const on=buf&&cfg.snd&&level>0&&audio?.state==='running'&&(lane!=='record'||qcWorldAudioLive());
 if(old&&(!on||old.key!==key||old.buffer!==buf||old.identity!==identity)){
  qcPackDisposeAudio(old,lane==='menu'?.64:true);qcPackAudioTracks.delete(lane);
 }
 if(!buf)return false;
 if(!on)return true;
 safe(()=>{
  const current=qcPackAudioTracks.get(lane);
  if(current){if(!current.finished)current.g.gain.setTargetAtTime(level,audio.currentTime,.13);return}
  const v=qcPackAudioSource(buf,.0001,loop,null,lane==='record'?qcAudio.worldFxGain:audio.destination);
  Object.assign(v,{key,buffer:buf,identity});qcPackAudioTracks.set(lane,v);v.g.gain.setTargetAtTime(level,audio.currentTime,.13);
 });
 return true;
}
// Tiny original clips for the downloadable pack sample.
function qcPackAudioExample(key='click'){
 const isMenu=key==='menu',rate=12000,n=Math.round(rate*(isMenu?1.1:.095));
 const b=new Uint8Array(44+n*2),d=new DataView(b.buffer);
 const text=(at,s)=>{for(let j=0;j<s.length;j++)b[at+j]=s.charCodeAt(j)};
 const word=(at,v)=>d.setUint16(at,v,true),num=(at,v)=>d.setUint32(at,v,true);
 text(0,'RIFF');num(4,b.length-8);text(8,'WAVEfmt ');num(16,16);word(20,1);word(22,1);
 num(24,rate);num(28,rate*2);word(32,2);word(34,16);text(36,'data');num(40,n*2);
 for(let i=0;i<n;i++){
  const t=i/rate,k=isMenu?Math.min(4,Math.floor(t/.22)):0,u=isMenu?t-k*.22:t;
  const f=isMenu?[392,523,587,494,440][k]:720,env=Math.min(1,u/.008)*Math.max(0,1-u/(isMenu?.195:.095))**2;
  d.setInt16(44+i*2,Math.round(Math.sin(2*Math.PI*f*u)*env*11000),true);
 }
 let s='';for(let i=0;i<b.length;i+=4096)s+=String.fromCharCode(...b.subarray(i,i+4096));
 return 'data:audio/wav;base64,'+btoa(s);
}

