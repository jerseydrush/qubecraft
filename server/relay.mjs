import { randomBytes,randomInt } from 'node:crypto';
import { WebSocketServer,WebSocket } from 'ws';
import { VERSION,WIRE_LIMIT,GRACE_MS } from './config.mjs';
import addonSchema from '../src/app/addon-schema.mjs';
import {accepts as commandAllowed} from '../src/app/command-syntax.mjs';
import { allowConnection,authorized,cleanChat,decode,guestActionPayload,guestActions,messageBudget,nickname,originAllowed,plainObject,pose,roomCodePattern,skins,validCheckpoint } from './validation.mjs';

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const secret=()=>randomBytes(24).toString('base64url');
function sendEncoded(socket,data){
 if(socket?.readyState!==WebSocket.OPEN||socket.bufferedAmount>WIRE_LIMIT*2)return false;
 try{socket.send(data);return true;}catch{return false;}
}
const packet=(socket,message)=>sendEncoded(socket,JSON.stringify(message));
const online=room=>[...room.players.values()].filter(player=>player.socket);
function broadcast(room,message,except){
 const data=JSON.stringify(message);
 for(const player of room.players.values())if(player!==except)sendEncoded(player.socket,data);
}
function roster(room){
 broadcast(room,{type:'roster',players:online(room).map(({id,nick,skin,ping,ready})=>({id,nick,skin,ping,ready}))});
}
function sendJoin(room,player){
 if(!room.restoring)packet(room.host.socket,{type:'join',id:player.id,nick:player.nick});
}
function evaluateSleep(room){
 const live=online(room).filter(player=>player.ready),votes=live.filter(player=>player.sleep);
 if(!room.host.socket||!live.length||votes.length<Math.ceil(live.length/2))return;
 for(const player of room.players.values())player.sleep=false;
 broadcast(room,{type:'morning'});
}

export function createRelay(server,options,store,now=Date.now){
 const rooms=new Map(),attempts=new Map();
 let closing=false,restored=!store;
 const wss=new WebSocketServer({noServer:true,maxPayload:WIRE_LIMIT,
  // Opt in only; no context takeover, and never negotiate compression for
  // credentialed rooms. The inflated payload still obeys maxPayload.
  perMessageDeflate:options.compress&&!options.authToken?{clientNoContextTakeover:true,serverNoContextTakeover:true,serverMaxWindowBits:10,threshold:8192,concurrencyLimit:1,zlibDeflateOptions:{level:2}}:false
 });
 const ready=store?store.ready.then(saved=>{
  for(const [code,{meta,world}] of saved){
   if(!roomCodePattern.test(code)||!Array.isArray(meta.players))continue;
   const players=new Map();
   for(const item of meta.players.slice(0,64))if(/^[\w-]{16}$/.test(item?.id)&&/^[\w-]{32}$/.test(item.token||'')){
    const player={id:item.id,token:item.token,nick:nickname(item.nick),skin:skins.has(item.skin)?item.skin:'explorer',seq:Number.isSafeInteger(item.seq)&&item.seq>=0?item.seq:0,
     gone:now(),socket:null,ready:false,sleep:false,ping:0};
    players.set(player.id,player);
   }
   const host=players.get(meta.host);
   let requiredAddons;try{requiredAddons=addonSchema.wire(meta.requiredAddons)}catch{continue}
   if(host)rooms.set(code,{code,host,players,world,requiredAddons,name:cleanChat(meta.name).slice(0,48)||options.name,lan:options.lan&&meta.lan===true,restoring:false,serverRestarted:true});
  }
  restored=true;
 }):Promise.resolve();
 function persist(room,includesWorld=false){
  if(!store||closing||!room.world)return;
  const players=[...room.players.values()].map(({id,token,nick,skin,seq})=>({id,token,nick,skin,seq}));
  store.stage(room.code,{meta:{name:room.name,lan:room.lan,host:room.host.id,players,requiredAddons:room.requiredAddons},...(includesWorld?{world:room.world}:{})});
 }
 function detach(room,player,socket){
  if(player.socket!==socket)return;
  player.socket=null;player.ready=false;player.sleep=false;player.gone=now();
  roster(room);
  if(player===room.host){room.restoring=false;broadcast(room,{type:'host-paused'});}
  else {packet(room.host.socket,{type:'left',id:player.id});evaluateSleep(room);}
 }
 function upgrade(req,socket,head){
  if(closing||!restored){socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');return;}
  if(req.url!=='/ws'||!originAllowed(req.headers.origin,req.headers.host,options.origins)){
   socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;
  }
  if(!allowConnection(attempts,socket.remoteAddress||'',now())){
   socket.end('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');return;
  }
  wss.handleUpgrade(req,socket,head,client=>{
   client.qcOrigin=req.headers.origin;client.qcHost=req.headers.host;wss.emit('connection',client);
  });
 }
 server.on('upgrade',upgrade);
 wss.on('connection',socket=>{
  let room,player,alive=true;
  const budget=messageBudget(now);
  socket.on('pong',()=>{alive=true;if(player)player.ping=Math.max(0,now()-socket.qcPing);});
  const keep=setInterval(()=>{
   if(!alive){socket.terminate();return;}
   alive=false;socket.qcPing=now();socket.ping();
  },5000);
  const timeout=setTimeout(()=>{if(!player)socket.close(4000,'Handshake timed out');},8000);
  const reject=(code,message)=>{
   packet(socket,{type:'error',code,message,version:VERSION});socket.close(4000,message.slice(0,100));
  };
  socket.on('error',()=>{});
  socket.on('close',()=>{clearInterval(keep);clearTimeout(timeout);if(player)detach(room,player,socket);});
  socket.on('message',(raw,binary)=>{
   if(closing||player&&player.socket!==socket)return;
   if(binary){socket.close(1003,'JSON only');return;}
   if(!budget(raw.length)){socket.close(1008,'Rate exceeded');return;}
   const m=decode(raw);if(!m)return;
   if(!player){
    if(m.type!=='hello'||m.version!==VERSION){reject('version','Version mismatch: this server requires Qubecraft '+VERSION);return;}
    if(!authorized(m.auth,options.authToken)){reject('auth','Server password required or incorrect');return;}
    let availableAddons,requestedAddons;
    try{availableAddons=addonSchema.wire(m.availableAddons);requestedAddons=addonSchema.wire(m.requiredAddons)}catch{reject('addons','Invalid addon manifest negotiation');return}
    if(m.mode==='host'&&requestedAddons.some(id=>!availableAddons.includes(id))){reject('addons','Host does not have all required addons');return}
    if(m.mode==='host'&&!m.resume){
     if(rooms.size>=options.maxRooms){reject('capacity','Relay is full');return;}
     let code;do{code=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('');}while(rooms.has(code));
     room={code,name:cleanChat(m.world).slice(0,48)||options.name,lan:options.lan&&m.lan===true,players:new Map(),restoring:false,world:null,requiredAddons:requestedAddons,worldGenerator:Number.isInteger(m.worldGenerator)&&m.worldGenerator>=1&&m.worldGenerator<=64?m.worldGenerator:13};
     rooms.set(code,room);
    }else{
     const code=typeof m.code==='string'?m.code.toUpperCase():'';
     if(roomCodePattern.test(code))room=rooms.get(code);
     if(!room&&!code&&((m.lan===true&&options.lan&&new URL(socket.qcOrigin).host===socket.qcHost)||options.standalone&&m.mode==='join')){
      const choices=[...rooms.values()].filter(item=>item.host.socket&&(options.standalone||item.lan));
      if(choices.length===1)room=choices[0];
     }
     if(!room){reject('room',options.standalone&&!code?'Enter the room code if several rooms are available':'Room not found');return;}
     if(!room.host.socket&&!m.resume){reject('room','Host offline');return;}
    }
    const minGenerator=Math.max(room.world?.generatorVersion||13,room.worldGenerator||13);
    const maxGenerator=Number.isInteger(m.generatorMax)&&m.generatorMax>=1&&m.generatorMax<=64?m.generatorMax:13;
    if(minGenerator>maxGenerator){reject('generator','Update Qubecraft: the world uses generator v'+minGenerator);return;}
    const missing=room.requiredAddons.filter(id=>!availableAddons.includes(id));
    if(missing.length){reject('addons','Required addon: '+missing.map(id=>id.split('#')[0]).slice(0,3).join(', '));return;}
    if(m.mode==='host'&&m.resume&&requestedAddons.join()!==room.requiredAddons.join()){
     reject('addons','This room must reopen with the same required addons');return;
    }
    if(m.resume){
     player=typeof m.resume==='string'?[...room.players.values()].find(item=>item.token===m.resume):null;
     if(!player||(m.mode==='host')!==(player===room.host)){player=null;reject('resume','Session expired. Rejoin the room.');return;}
    }else{
     if(room.players.size>=options.maxPlayers){reject('capacity','Room is full');return;}
     const nick=nickname(m.nick);
     if([...room.players.values()].some(item=>item.nick.toLowerCase()===nick.toLowerCase())){reject('nick','Nickname already taken');return;}
     player={id:secret().slice(0,16),token:secret(),nick,skin:skins.has(m.skin)?m.skin:'explorer',seq:0,ping:0,sleep:false,ready:false};
     room.players.set(player.id,player);
     if(!room.host)room.host=player;
    }
    clearTimeout(timeout);
    const previous=player.socket;player.socket=socket;player.gone=0;
    if(previous&&previous!==socket)previous.close(4001,'Session moved');
    const isHost=player===room.host,disk=!!store&&m.disk===true;
    if(isHost)room.restoring=disk&&!!room.world;
    player.ready=isHost&&!room.restoring;
    persist(room);
    packet(socket,{type:'welcome',id:player.id,token:player.token,code:room.code,host:isHost,seq:player.seq,...(room.requiredAddons.length?{requiredAddons:room.requiredAddons}:{}),...(disk?{persistent:true,restoring:isHost&&room.restoring,serverRestarted:isHost&&room.serverRestarted===true}:{})});
    if(isHost&&room.restoring)packet(socket,{type:'room-state',data:room.world});
    roster(room);
    if(isHost){for(const other of online(room))if(other!==player)sendJoin(room,other);}
    else sendJoin(room,player);
    return;
   }
   const isHost=player===room.host;
   if(m.type==='room-ready'&&isHost&&room.restoring){
    room.restoring=false;room.serverRestarted=false;player.ready=true;roster(room);
    for(const other of online(room))if(other!==player)sendJoin(room,other);
    return;
   }
   if(m.type==='room-save'&&isHost&&store&&!room.restoring){
    // Data is already a complete authoritative checkpoint supplied by the host.
    // Leave enough payload headroom for the envelope when serving it on resume.
    if(raw.length<=WIRE_LIMIT-4096&&validCheckpoint(m.data)){
     try{const addons=addonSchema.requirements(m.data.worldConfig?.addons).map(addonSchema.key).sort();
      if(addons.join()===room.requiredAddons.join()){room.world=m.data;persist(room,true);}
     }catch{};
    }
    return;
   }
   if(m.type==='ping'){packet(socket,{type:'pong',time:m.time});return;}
   if(m.type==='skin'){
    if(skins.has(m.skin)){player.skin=m.skin;persist(room);roster(room);}
    return;
   }
   if(m.type==='command-audit'){
    if(!isHost||typeof m.command!=='string'||m.command.length>48)return;
    const name=m.command.toLowerCase(),args=m.data;
    if(!Array.isArray(args)||args.length>8||args.some(a=>typeof a!=='string'||a.length>128||/[\u0000-\u001f\u007f]/.test(a)))return;
    if(!commandAllowed({head:name,tokens:args},room.world?.worldConfig?.allowCheats!==false))return;
    (room.commandAudit??=[]).push({at:now(),host:player.nick,command:name});if(room.commandAudit.length>64)room.commandAudit.shift();return;
   }
   if(m.type==='chat'){
    const body=cleanChat(m.body);
    if(body&&now()-(player.chatAt||0)>200){player.chatAt=now();const style=m.style==='me'?'me':m.style==='say'&&isHost?'say':null;broadcast(room,{type:'chat',nick:player.nick,body,...(style?{style}:{})});}
    return;
   }
   if(m.type==='ready'&&!isHost){player.ready=true;roster(room);return;}
   if(m.type==='leave'){
    if(isHost){
     if(!store)rooms.delete(room.code);else persist(room);
     for(const member of online(room)){packet(member.socket,{type:'closed'});member.socket.close(4000,'Room closed');}
    }else socket.close(1000,'Left room');
    return;
   }
   if(m.type==='pose'&&pose(m.p)){
    if(isHost&&!room.restoring)broadcast(room,{type:'pose',id:player.id,p:m.p,held:m.held,bed:m.bed===true},player);
    else if(!isHost&&player.ready&&!room.restoring)packet(room.host.socket,{type:'pose-request',id:player.id,p:m.p});
    return;
   }
   if(!isHost){
    if(m.type==='action'&&player.ready&&!room.restoring&&guestActions.has(m.action)&&Number.isSafeInteger(m.seq)&&m.seq>player.seq&&m.seq<=player.seq+1024){
     const payload=guestActionPayload(m.action,m.data);if(m.action==='operator-command'&&!payload)return;
     if(packet(room.host.socket,{type:'action',id:player.id,seq:m.seq,action:m.action,data:payload})){player.seq=m.seq;persist(room);}
    }
    return;
   }
   if(room.restoring)return;
   if(['snapshot','inventory','move','notice','accepted-pose'].includes(m.type)){
    if(m.type==='accepted-pose'){
     const target=room.players.get(m.id);if(target?.ready)broadcast(room,{type:'pose',id:target.id,p:m.p,held:m.held,bed:target.sleep},target);
    }else packet(room.players.get(m.to)?.socket,{type:m.type,data:m.data});
   }else if(['patch','drops','clock','actors','objects'].includes(m.type))broadcast(room,{type:m.type,data:m.data},player);
   else if(m.type==='sleep'&&room.players.get(m.id)?.ready){room.players.get(m.id).sleep=m.value===true;evaluateSleep(room);}
  });
 });
 const cleanup=setInterval(()=>{
  for(const [ip,attempt] of attempts)if(now()-attempt.start>=60_000)attempts.delete(ip);
  for(const [code,room] of rooms){
   if((!store||!room.world)&&!room.host.socket&&now()-room.host.gone>GRACE_MS){
    rooms.delete(code);
    for(const player of online(room)){packet(player.socket,{type:'closed'});player.socket.close(4000,'Host disconnected');}
    continue;
   }
   let changed=false;
   for(const [id,player] of room.players)if(player!==room.host&&!player.socket&&now()-player.gone>GRACE_MS&&(!store||room.host.socket)){
    room.players.delete(id);changed=true;
   }
   if(changed)persist(room);
   roster(room);
  }
 },5000);
 const listRooms=()=>[...rooms.values()].filter(item=>item.lan&&item.host.socket&&!item.restoring).map(({code,name})=>({code,name}));
 const status=()=>({ready:restored&&!closing,online:[...rooms.values()].reduce((n,room)=>n+online(room).length,0),rooms:rooms.size});
 async function close(){
  if(closing)return;
  closing=true;clearInterval(cleanup);server.removeListener('upgrade',upgrade);
  for(const client of wss.clients)client.close(1001,'Server shutting down');
  const force=setTimeout(()=>{for(const client of wss.clients)client.terminate();},600);
  try{await new Promise(resolve=>wss.close(resolve));}finally{clearTimeout(force);}
 }
 return {ready,listRooms,status,close};
}
