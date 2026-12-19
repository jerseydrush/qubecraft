import { networkInterfaces } from 'node:os';
import { createSocket } from 'node:dgram';
import { VERSION } from './config.mjs';
import { cleanChat,roomCodePattern } from './validation.mjs';

function broadcastAddresses(){
 const addresses=new Set(['255.255.255.255']);
 for(const entries of Object.values(networkInterfaces()))for(const info of entries||[])if(info.family==='IPv4'&&!info.internal){
  const ip=info.address.split('.').map(Number),mask=info.netmask.split('.').map(Number);
  if(mask.some(n=>n!==255))addresses.add(ip.map((n,i)=>(n|(~mask[i]&255))).join('.'));
 }
 return addresses;
}
export function networkAddresses(){
 return Object.entries(networkInterfaces()).flatMap(([name,entries])=>(entries||[]).filter(item=>item.family==='IPv4').map(({address,internal})=>({
  name,address,kind:internal?'loopback':/radmin|vpn|virtual|hamachi|zerotier|tailscale/i.test(name)?'virtual':'local'
 })));
}
export function createLanDiscovery(enabled,discoveryPort,listRooms,now){
 let ipv4=[],udp,timer,port=0,closed=false;
 const peers=new Map();
 const status=()=>({addresses:ipv4,port,rooms:listRooms(),peers:[...peers.values()].filter(p=>now()-p.seen<9500)});
 const start=listenPort=>{
  if(closed)return;port=listenPort;ipv4=networkAddresses();if(!enabled)return;
  const socket=createSocket({type:'udp4',reuseAddr:true});udp=socket;
  function stop(){
   clearInterval(timer);
   if(udp===socket)udp=null;
   try{socket.close();}catch{}
  }
  socket.on('error',error=>{if(!closed)console.warn('LAN discovery:',error.message);stop();});
  socket.on('message',(bytes,remote)=>{
   if(bytes.length>1200)return;
   let value;try{value=JSON.parse(bytes.toString());}catch{return;}
   if(value?.magic!=='qubecraft-room-v1'||value.version!==VERSION||!Number.isInteger(value.port)||value.port<1||value.port>65535||typeof value.code!=='string'||!roomCodePattern.test(value.code))return;
   if(ipv4.some(a=>a.address===remote.address)&&port===value.port)return;
   if(peers.size>=128)peers.delete(peers.keys().next().value);
   peers.set(remote.address+':'+value.port+':'+value.code,{address:remote.address,port:value.port,code:value.code,name:cleanChat(value.name).slice(0,48),seen:now()});
  });
  socket.bind(discoveryPort,'0.0.0.0',()=>{
   if(closed||udp!==socket)return;
   try{socket.setBroadcast(true);}catch(error){console.warn('LAN broadcast:',error.message);stop();return;}
   function announce(){
    ipv4=networkAddresses();
    for(const room of listRooms()){
     const packet=Buffer.from(JSON.stringify({magic:'qubecraft-room-v1',version:VERSION,port,code:room.code,name:room.name}));
     for(const address of broadcastAddresses())socket.send(packet,discoveryPort,address,()=>{});
    }
   }
   announce();timer=setInterval(announce,2400);
  });
 };
 function close(){closed=true;clearInterval(timer);if(udp)try{udp.close();}catch{}udp=null;}
 return {start,status,close};
}
