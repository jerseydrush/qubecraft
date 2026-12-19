import { VERSION,WIRE_LIMIT,GRACE_MS } from '../server/config.mjs';
import { authorized,cleanChat,guestActionPayload,guestActions,messageBudget,nickname,pose,roomCodePattern,skins } from '../server/validation.mjs';
import addonSchema from '../src/app/addon-schema.mjs';
import { accepts as commandAllowed } from '../src/app/command-syntax.mjs';

const ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const READY=1,HELLO_TIMEOUT=8000,MAX_PENDING=30;
const stateFields=new Set(['patch','drops','clock','actors','objects']);
const directed=new Set(['snapshot','inventory','move','notice']);
const utf8=new TextEncoder();
const number=(value,fallback,min,max)=>Number.isSafeInteger(Number(value))?Math.max(min,Math.min(max,Number(value))):fallback;
const bytes=number=>crypto.getRandomValues(new Uint8Array(number));
const token=()=>btoa(String.fromCharCode(...bytes(24))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const cleanWorld=value=>cleanChat(value).slice(0,48);
const generator=value=>Number.isSafeInteger(value)&&value>0&&value<=65535?value:null;
const tagFor=(room,player)=>({code:room.code,id:player.id,seq:player.seq,ready:player.ready,sleep:player.sleep,ping:player.ping});

export function cloudConfig(env={}){
 return {name:cleanWorld(env.SERVER_NAME)||'Qubecraft Relay',auth:env.AUTH_TOKEN||'',maxRooms:number(env.MAX_ROOMS,8,1,48),
  maxPlayers:number(env.MAX_PLAYERS_PER_ROOM,8,1,24),origins:(env.ALLOWED_ORIGINS||'https://qubecraft.pages.dev,https://jerseydrush.github.io').split(',').map(s=>s.trim()).filter(Boolean)};
}
const online=room=>[...room.players.values()].filter(player=>player.socket?.readyState===READY);
function safeClose(socket,code=1000,reason=''){
 if(socket.readyState===3)return;
 try{if(code===1005||code===1006||code===1015)socket.close();else socket.close(code,reason.slice(0,100));}catch{}
}
function sendEncoded(socket,body){
 if(socket?.readyState!==READY||(socket.bufferedAmount||0)>WIRE_LIMIT*2)return false;
 try{socket.send(body);return true;}catch{return false;}
}
const send=(socket,packet)=>sendEncoded(socket,JSON.stringify(packet));
function broadcast(room,packet,except){
 const body=JSON.stringify(packet);
 for(const player of online(room))if(player!==except)sendEncoded(player.socket,body);
}
function roster(room){
 broadcast(room,{type:'roster',players:online(room).map(({id,nick,skin,ready,ping})=>({id,nick,skin,ready,ping}))});
}
function evaluateSleep(room){
 const live=online(room).filter(player=>player.ready),votes=live.filter(player=>player.sleep);
 if(room.host.socket?.readyState!==READY||!live.length||votes.length<Math.ceil(live.length/2))return;
 for(const player of room.players.values()){
  player.sleep=false;
  if(player.socket)player.socket.serializeAttachment(tagFor(room,player));
 }
 broadcast(room,{type:'morning'});
}

export class RelayProtocol {
 constructor({config,store,sockets=[],now=Date.now}){
  this.config=config;this.store=store;this.now=now;this.rooms=new Map();this.bySocket=new Map();this.pending=new Map();
  this.limits=new WeakMap();
  for(const raw of store.load()){
   if(!roomCodePattern.test(raw.code)||!Array.isArray(raw.players))continue;
   const players=new Map(raw.players.map(player=>[player.id,{...player,socket:null,ready:false,sleep:false,ping:0,expires:player.expires||now()+GRACE_MS}]));
   const host=players.get(raw.hostId);
   if(host)this.rooms.set(raw.code,{...raw,players,host,hints:[]});
  }
  for(const socket of sockets){
   const saved=socket.deserializeAttachment();
   if(saved?.pending){this.pending.set(socket,saved.pending);continue;}
   const room=this.rooms.get(saved?.code),player=room?.players.get(saved?.id);
   if(!player)continue;
   if(player.socket&&player.socket!==socket){safeClose(socket,4001,'Session moved');continue;}
   Object.assign(player,{socket,ready:saved.ready===true,sleep:saved.sleep===true,seq:Math.max(player.seq,saved.seq||0),ping:saved.ping||0,expires:0});
   this.bySocket.set(socket,{room,player});
  }
 }
 accept(socket){
  if(this.pending.size>=MAX_PENDING)return false;
  const deadline=this.now()+HELLO_TIMEOUT;
  socket.serializeAttachment({pending:deadline});
  this.pending.set(socket,deadline);
  return true;
 }
 persist(room){
  const {code,name,requiredAddons,worldGenerator,host}=room;
  const records=[...room.players.values()].map(({id,token,nick,skin,seq,expires})=>({id,token,nick,skin,seq,expires}));
  this.store.save({code,name,requiredAddons,worldGenerator,hostId:host.id,players:records});
  room.persistedAt=this.now();
 }
 allocate(){
  let code;
  do{code=Array.from(bytes(6),index=>ALPHABET.charAt(index&31)).join('');}while(this.rooms.has(code));
  return code;
 }
 welcome(socket,message){
  const reject=(code,text)=>{
   this.pending.delete(socket);
   send(socket,{type:'error',code,message:text,version:VERSION});safeClose(socket,4000,text);
  };
  if(message.type!=='hello'||message.version!==VERSION){reject('version','Version mismatch: this server requires Qubecraft '+VERSION);return;}
  if(!authorized(message.auth,this.config.auth)){reject('auth','Server password required or incorrect');return;}
  let available,requirements;
  try{available=addonSchema.wire(message.availableAddons);requirements=addonSchema.wire(message.requiredAddons);}
  catch{reject('addons','Invalid addon manifest negotiation');return;}
  const hosting=message.mode==='host',requestedGenerator=generator(message.worldGenerator),
   supports=generator(message.generatorMax)??13;
  let room,player,fresh=false;
  if(hosting&&!message.resume){
   if(this.rooms.size>=this.config.maxRooms){reject('capacity','Relay is full');return;}
   if(requirements.some(addon=>!available.includes(addon))){reject('addons','Host does not have all required addons');return;}
   if(requestedGenerator&&requestedGenerator>supports){reject('generator','Unsupported world generator');return;}
   room={code:this.allocate(),name:cleanWorld(message.world)||this.config.name,requiredAddons:requirements,
    worldGenerator:requestedGenerator,players:new Map(),hints:[]};
   fresh=true;
  }else{
   const code=typeof message.code==='string'?message.code.toUpperCase():'';
   if(roomCodePattern.test(code))room=this.rooms.get(code);
   if(!room){reject('room','Room not found');return;}
   if(room.host.socket?.readyState!==READY&&!message.resume){reject('room','Host offline');return;}
   const missing=room.requiredAddons.filter(addon=>!available.includes(addon));
   if(missing.length){reject('addons','Required addon: '+missing.map(addon=>addon.split('#')[0]).slice(0,3).join(', '));return;}
   if(hosting&&requirements.join()!==room.requiredAddons.join()){
    reject('addons','This room must reopen with the same required addons');return;
   }
   if(room.worldGenerator&&room.worldGenerator>supports){
    reject('generator','World generator '+room.worldGenerator+' requires a newer game');return;
   }
   if(hosting&&requestedGenerator&&requestedGenerator!==room.worldGenerator){
    reject('generator','This room must reopen with the same world generator');return;
   }
  }
  if(message.resume){
   player=typeof message.resume==='string'?[...room.players.values()].find(candidate=>candidate.token===message.resume):null;
   if(!player||hosting!==(player===room.host)){reject('resume','Session expired. Rejoin the room.');return;}
  }else{
   if(room.players.size>=this.config.maxPlayers){reject('capacity','Room is full');return;}
   const nick=nickname(message.nick);
   if([...room.players.values()].some(candidate=>candidate.nick.toLowerCase()===nick.toLowerCase())){
    reject('nick','Nickname already taken');return;
   }
   player={id:token().slice(0,16),token:token(),nick,skin:skins.has(message.skin)?message.skin:'explorer',
    seq:0,ping:0,sleep:false,ready:false};
   room.players.set(player.id,player);
   if(fresh){room.host=player;this.rooms.set(room.code,room);}
  }
  this.pending.delete(socket);
  if(player.socket&&player.socket!==socket){this.bySocket.delete(player.socket);safeClose(player.socket,4001,'Session moved');}
  Object.assign(player,{socket,expires:0,ready:player===room.host,sleep:false});
  this.bySocket.set(socket,{room,player});
  socket.serializeAttachment(tagFor(room,player));
  // Persist before acknowledging; initial identities can survive hibernation.
  this.persist(room);
  const host=player===room.host;
  send(socket,{type:'welcome',id:player.id,token:player.token,code:room.code,host,seq:player.seq,
   ...(room.requiredAddons.length?{requiredAddons:room.requiredAddons}:{}),
   ...(room.worldGenerator?{worldGenerator:room.worldGenerator}:{})});
  roster(room);
  if(host){
   for(const other of online(room))if(other!==player)send(socket,{type:'join',id:other.id,nick:other.nick});
  }else send(room.host.socket,{type:'join',id:player.id,nick:player.nick});
 }
 update(room,player){
  player.socket?.serializeAttachment(tagFor(room,player));
 }
 message(socket,raw){
  const joined=this.bySocket.get(socket);
  if(!joined&&!this.pending.has(socket))return;
  if(!joined&&this.pending.get(socket)<=this.now()){
   this.pending.delete(socket);safeClose(socket,4000,'Handshake timed out');return;
  }
  if(typeof raw!=='string'){safeClose(socket,1003,'JSON only');return;}
  if(raw.length>WIRE_LIMIT){safeClose(socket,1009,'Message too large');return;}
  let rate=this.limits.get(socket);
  if(!rate){rate=messageBudget(this.now);this.limits.set(socket,rate);}
  const length=raw.length<256?utf8.encode(raw).length:(/^[\x00-\x7F]*$/.test(raw)?raw.length:utf8.encode(raw).length);
  if(length>WIRE_LIMIT){safeClose(socket,1009,'Message too large');return;}
  if(!rate(length)){safeClose(socket,1008,'Rate exceeded');return;}
  let m;try{m=JSON.parse(raw);}catch{return;}
  if(!m||typeof m.type!=='string'||m.type.length>32||Array.isArray(m))return;
  if(!joined){this.welcome(socket,m);return;}
  const {room,player}=joined,isHost=room.host===player;
  if(player.socket!==socket)return;
  const now=this.now();
  if(!room.lastProbe||now-room.lastProbe>5000){
   room.lastProbe=now;
   broadcast(room,{type:'probe',at:now});
   roster(room);
  }
  if(m.type==='probe-reply'){
   if(Number.isSafeInteger(m.at)&&m.at===room.lastProbe&&now-m.at>=0){
    player.ping=Math.min(5000,now-m.at);this.update(room,player);
   }
   return;
  }
  if(m.type==='ping'){send(socket,{type:'pong',time:m.time});return;}
  if(m.type==='skin'){
   if(skins.has(m.skin)&&player.skin!==m.skin){player.skin=m.skin;this.persist(room);roster(room);}
   return;
  }
  if(m.type==='command-audit'){
   if(!isHost||typeof m.command!=='string'||m.command.length>48)return;
   const command=m.command.toLowerCase(),args=m.data;
   if(!Array.isArray(args)||args.length>8||args.some(arg=>typeof arg!=='string'||arg.length>128||/[\u0000-\u001f\u007f]/.test(arg)))return;
   if(commandAllowed({head:command,tokens:args},true)){
    room.hints.push({command,at:now});if(room.hints.length>32)room.hints.shift();
   }
   return;
  }
  if(m.type==='chat'){
   const body=cleanChat(m.body);
   if(body&&now-(player.chatAt||0)>200){
    player.chatAt=now;
    const style=m.style==='me'?'me':m.style==='say'&&isHost?'say':null;
    broadcast(room,{type:'chat',nick:player.nick,body,...(style?{style}:{})});
   }
   return;
  }
  if(m.type==='ready'&&!isHost){player.ready=true;this.update(room,player);roster(room);return;}
  if(m.type==='leave'){
   if(isHost)this.removeRoom(room,'Room closed');
   else safeClose(socket,1000,'Left room');
   return;
  }
  if(m.type==='pose'&&pose(m.p)){
   if(isHost)broadcast(room,{type:'pose',id:player.id,p:m.p,held:m.held,bed:m.bed===true},player);
   else if(player.ready)send(room.host.socket,{type:'pose-request',id:player.id,p:m.p});
   return;
  }
  if(!isHost){
   const payload=m.type==='action'?guestActionPayload(m.action,m.data):null;
   if(m.type==='action'&&(m.action!=='operator-command'||payload)&&player.ready&&guestActions.has(m.action)&&Number.isSafeInteger(m.seq)&&m.seq>player.seq&&m.seq<=player.seq+1024&&
      send(room.host.socket,{type:'action',id:player.id,seq:m.seq,action:m.action,data:payload})){
    player.seq=m.seq;this.update(room,player);
    if(now-(room.persistedAt||0)>=30_000)this.persist(room);
   }
   return;
  }
  if(directed.has(m.type)){
   send(room.players.get(m.to)?.socket,{type:m.type,data:m.data});
  }else if(m.type==='accepted-pose'&&pose(m.p)){
   const target=room.players.get(m.id);
   if(target?.ready)broadcast(room,{type:'pose',id:target.id,p:m.p,held:m.held,bed:target.sleep},target);
  }else if(stateFields.has(m.type)){
   broadcast(room,{type:m.type,data:m.data},player);
  }else if(m.type==='sleep'){
   const target=room.players.get(m.id);
   if(target?.ready){target.sleep=m.value===true;this.update(room,target);evaluateSleep(room);}
  }
 }
 disconnect(socket,code,reason){
  this.pending.delete(socket);
  const session=this.bySocket.get(socket);
  this.bySocket.delete(socket);
  if(session&&session.player.socket===socket&&this.rooms.has(session.room.code)){
   const {room,player}=session;
   Object.assign(player,{socket:null,ready:false,sleep:false,expires:this.now()+GRACE_MS});
   this.persist(room);roster(room);
   if(room.host===player)broadcast(room,{type:'host-paused'});
   else{send(room.host.socket,{type:'left',id:player.id});evaluateSleep(room);}
  }
  safeClose(socket,code,reason);
 }
 removeRoom(room,reason){
  this.rooms.delete(room.code);this.store.remove(room.code);
  for(const player of online(room)){
   this.bySocket.delete(player.socket);
   send(player.socket,{type:'closed'});safeClose(player.socket,4000,reason);
  }
 }
 expire(){
  const now=this.now();
  for(const [socket,time] of this.pending)if(time<=now){
   this.pending.delete(socket);safeClose(socket,4000,'Handshake timed out');
  }
  for(const room of this.rooms.values()){
   if(!room.host.socket&&room.host.expires<=now){this.removeRoom(room,'Host disconnected');continue;}
   let changed=false;
   for(const [id,player] of room.players){
    if(player!==room.host&&!player.socket&&player.expires<=now){room.players.delete(id);changed=true;}
   }
   if(changed)this.persist(room);
  }
 }
 nextExpiry(){
  let next=Infinity;
  for(const time of this.pending.values())next=Math.min(time,next);
  for(const room of this.rooms.values())for(const player of room.players.values())if(!player.socket)next=Math.min(player.expires,next);
  return Number.isFinite(next)?next:null;
 }
 info(){
  return {name:this.config.name,version:VERSION,online:[...this.rooms.values()].reduce((count,room)=>count+online(room).length,0),
   rooms:this.rooms.size,requiresPassword:!!this.config.auth,worldSeed:null,persistent:false};
 }
}
