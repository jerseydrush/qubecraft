import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { RelayProtocol,cloudConfig } from '../cloudflare/protocol.mjs';
import { GRACE_MS } from '../server/config.mjs';

class FakeSocket {
 constructor(){this.readyState=1;this.inbox=[];this.attachment=null;}
 send(raw){this.inbox.push(JSON.parse(raw));}
 close(code,reason){this.readyState=3;this.closed={code,reason};}
 serializeAttachment(value){this.attachment=structuredClone(value);}
 deserializeAttachment(){return structuredClone(this.attachment);}
 take(type){const at=this.inbox.findIndex(packet=>packet.type===type);return at<0?null:this.inbox.splice(at,1)[0];}
}
function instantiate(overrides={}){
 const rows=new Map(), sockets=new Set();
 let now=1_000_000;
 const store={load:()=>Array.from(rows.values(),v=>structuredClone(v)),save:r=>rows.set(r.code,structuredClone(r)),remove:c=>rows.delete(c)};
 const config=cloudConfig(overrides);
 let relay;const reload=()=>relay=new RelayProtocol({store,config,sockets:[...sockets].filter(s=>s.readyState===1),now:()=>now});
 reload();
 return {
  get relay(){return relay;},reload,advance:ms=>{now+=ms;relay.expire();},
  send:(socket,packet)=>relay.message(socket,JSON.stringify(packet)),
  join(hello){
   const socket=new FakeSocket();sockets.add(socket);
   assert(relay.accept(socket));relay.message(socket,JSON.stringify({type:'hello',version:'1.5',...hello}));
   return {socket,welcome:socket.take('welcome'),error:socket.take('error')};
  },
  drop(socket,code=1006){relay.disconnect(socket,code,'lost connection');}
 };
}
test('Wrangler declares a free-tier SQLite Durable Object migration',async()=>{
 const config=JSON.parse(await readFile(new URL('../cloudflare/wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(config.main,'worker.mjs');
 assert.equal(config.durable_objects.bindings[0].class_name,'QubecraftRelay');
 assert.deepEqual(config.migrations[0].new_sqlite_classes,['QubecraftRelay']);
 assert.equal(config.workers_dev,false);
 assert.equal(config.preview_urls,false);
});
test('1.5 handshake preserves auth, addon requirements, room code and generator gating',()=>{
 const f=instantiate({AUTH_TOKEN:'test-key',MAX_ROOMS:'1'});
 assert.equal(f.join({mode:'host',auth:'wrong'}).error.code,'auth');
 assert.equal(f.join({mode:'host',auth:'test-key',version:'1.4.4'}).error.code,'version');
 const addon='qc:tools@1.0.0#12345678';
 const {welcome:host}=f.join({mode:'host',auth:'test-key',nick:'Host',worldGenerator:14,generatorMax:14,availableAddons:[addon],requiredAddons:[addon]});
 assert(host?.host);assert.deepEqual(host.requiredAddons,[addon]);
 assert.equal(f.join({mode:'join',auth:'test-key',code:host.code,nick:'Guest'}).error.code,'addons');
 assert.equal(f.join({mode:'join',auth:'test-key',code:host.code,nick:'Guest',availableAddons:[addon]}).error.code,'generator');
 const {welcome:guest}=f.join({mode:'join',auth:'test-key',code:host.code,nick:'Guest',availableAddons:[addon],generatorMax:14});
 assert.equal(guest.host,false);assert.equal(guest.code,host.code);
 assert.equal(f.join({mode:'host',auth:'test-key'}).error.code,'capacity');assert.equal(f.relay.info().online,2);
 assert(!JSON.stringify(f.relay.info()).includes('test-key'));
});
test('host authority, legacy chat/probe and action sequence survive WebSocket hibernation and reconnect',()=>{
 const f=instantiate();
 const h=f.join({mode:'host',nick:'Host'}),g=f.join({mode:'join',code:h.welcome.code,nick:'Guest'});
 assert.equal(h.socket.take('join').id,g.welcome.id);
 f.send(g.socket,{type:'ready'});
 f.send(g.socket,{type:'snapshot',to:h.welcome.id,data:{forged:true}});
 assert.equal(h.socket.take('snapshot'),null);
 f.send(h.socket,{type:'snapshot',to:g.welcome.id,data:{seed:941}});
 assert.deepEqual(g.socket.take('snapshot').data,{seed:941});
 f.send(g.socket,{type:'chat',style:'say',body:'  hello  '});
 assert.deepEqual(h.socket.take('chat'),{type:'chat',nick:'Guest',body:'hello'});
 const probe=g.socket.take('probe');
 f.advance(55);f.send(g.socket,{type:'probe-reply',at:probe.at});
 assert.equal(g.socket.attachment.ping,55);
 f.send(g.socket,{type:'action',seq:1,action:'chest-take',data:{slot:0}});
 assert.equal(h.socket.take('action').seq,1);
 f.reload(); // No close handlers: healthy sockets are recovered from attachments.
 f.send(g.socket,{type:'action',seq:1,action:'chest-take',data:{slot:0}});
 assert.equal(h.socket.take('action'),null);
 f.send(g.socket,{type:'action',seq:2,action:'drop',data:{slot:0}});
 assert.equal(h.socket.take('action').seq,2);
 f.drop(g.socket);assert.equal(h.socket.take('left').id,g.welcome.id);
 const resumed=f.join({mode:'join',code:h.welcome.code,resume:g.welcome.token});
 assert.equal(resumed.welcome.id,g.welcome.id);assert.equal(resumed.welcome.seq,2);
});
test('disconnect clears sleep votes and expired disconnected rooms are removed',()=>{
 const f=instantiate();
 const h=f.join({mode:'host',nick:'Host'}),g=f.join({mode:'join',code:h.welcome.code,nick:'Guest'}),
  third=f.join({mode:'join',code:h.welcome.code,nick:'Third'});
 f.send(g.socket,{type:'ready'});f.send(third.socket,{type:'ready'});
 f.send(h.socket,{type:'sleep',id:h.welcome.id,value:true});
 assert.equal(h.socket.take('morning'),null);
 f.drop(third.socket);assert.equal(h.socket.take('morning').type,'morning');
 f.drop(h.socket);assert.equal(g.socket.take('host-paused').type,'host-paused');
 f.advance(GRACE_MS+1);assert.equal(g.socket.take('closed').type,'closed');assert.equal(f.relay.info().rooms,0);
});

test('v17 village trade and cure route as host-only inventory and actor flow without protocol bump',()=>{
 const f=instantiate(),h=f.join({mode:'host',nick:'VillageHost',worldGenerator:17,generatorMax:17});
 assert(h.welcome);
 assert.equal(f.join({mode:'join',code:h.welcome.code,generatorMax:16}).error?.code,'generator');
 const g=f.join({mode:'join',nick:'VillageGuest',code:h.welcome.code,generatorMax:17});
 assert.equal(g.welcome?.worldGenerator,17);
 f.send(g.socket,{type:'ready'});
 const intent={type:'action',seq:1,action:'village-trade',data:{id:'v-12-34',trade:0}};
 f.send(g.socket,intent);
 assert.deepEqual(h.socket.take('action'),{...intent,id:g.welcome.id});
 f.reload();
 f.send(g.socket,intent);
 assert.equal(h.socket.take('action'),null);
 const cure={type:'action',seq:2,action:'villager-cure',data:{id:'v-12-34'}};
 f.send(g.socket,cure);
 assert.deepEqual(h.socket.take('action'),{...cure,id:g.welcome.id});
 f.send(g.socket,cure);
 assert.equal(h.socket.take('action'),null);
 f.send(g.socket,{type:'notice',to:h.welcome.id,data:{villageTrade:{ok:true}}});
 assert.equal(h.socket.take('notice'),null);
 f.send(h.socket,{type:'notice',to:g.welcome.id,data:{villageTrade:{ok:false,reason:'range'}}});
 assert.deepEqual(g.socket.take('notice').data,{villageTrade:{ok:false,reason:'range'}});
});

test('Worker bounds operator intents, derives sender and rejects guest permission notices',()=>{
 const f=instantiate(),host=f.join({mode:'host',nick:'OpHost'}),guest=f.join({mode:'join',code:host.welcome.code,nick:'OpGuest'});
 f.send(guest.socket,{type:'ready'});
 f.send(guest.socket,{type:'notice',to:host.welcome.id,data:{operatorPermission:{operator:true,allowCheats:true}}});
 const send=line=>f.send(guest.socket,{type:'action',seq:1,action:'operator-command',data:{line,operator:true,id:host.welcome.id}});
 send('/give '+ '1'.repeat(600));send('/say bad\nline');
 assert.equal(host.socket.take('action'),null);
 send('/give 31 2');
 assert.deepEqual(host.socket.take('action'),{type:'action',id:guest.welcome.id,seq:1,action:'operator-command',data:{line:'/give 31 2'}});
 f.reload();send('/give 31 2');
 assert.equal(host.socket.take('action'),null);
 assert.equal(host.socket.take('notice'),null);
});
