import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import WebSocket from 'ws';
import { createGameServer } from '../server.mjs';

async function fixture(t){
 const game=createGameServer({lan:false});
 game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
 t.after(()=>game.close());
 const base='http://127.0.0.1:'+game.server.address().port;
 const clients=[];
 async function open(){
  const ws=new WebSocket(base.replace('http','ws')+'/ws',{origin:base});
  const seen=[];
  ws.on('message',raw=>seen.push(JSON.parse(raw)));
  clients.push(ws);await once(ws,'open');
  function send(m){ws.send(JSON.stringify(m))}
  async function until(pred,ms=1700){
   const end=Date.now()+ms;
   do{const i=seen.findIndex(pred);if(i>=0)return seen.splice(i,1)[0];await new Promise(r=>setTimeout(r,10))}while(Date.now()<end);
   throw Error('Expected packet not received: '+seen.map(x=>x.type).join(', '));
  }
  return {ws,send,until,seen};
 }
 t.after(()=>{for(const ws of clients)ws.terminate()});
 async function hello(mode,nick,code,resume){
  const c=await open();c.send({type:'hello',version:'1.5',mode,nick,code,resume});
  c.w=await c.until(m=>m.type==='welcome');
  return c;
 }
 const wait=(ms=100)=>new Promise(r=>setTimeout(r,ms));
 return {base,open,hello,wait};
}
test('version mismatch is rejected before a room/session is made',async t=>{
 const f=await fixture(t),c=await f.open();
 c.send({type:'hello',version:'1.4.4',mode:'host'});
 const e=await c.until(m=>m.type==='error');
 assert.equal(e.code,'version');assert.equal(e.version,'1.5');assert(!c.seen.some(m=>m.type==='welcome'));
 for(const asset of ['/','/qc15-network.js','/qc15-session.js','/health'])assert.equal((await fetch(f.base+asset)).status,200);
});
test('empty/one-player TAB roster, nickname and relay room check',async t=>{
 const f=await fixture(t),h=await f.hello('host','Host');
 const initial=await h.until(m=>m.type==='roster');
 assert.deepEqual(initial.players.map(p=>p.nick),['Host']);
 const g=await f.hello('join','Guest',h.w.code);
 g.send({type:'ready'});
 const joined=await h.until(m=>m.type==='roster'&&m.players.length===2&&m.players.every(p=>p.ready));
 assert(joined.players.every(p=>typeof p.ping==='number'&&p.skin==='explorer'));
 g.send({type:'chat',body:'hello'});
 assert.deepEqual(await h.until(m=>m.type==='chat'),{type:'chat',nick:'Guest',body:'hello'});
});
test('disconnecting a non-sleeper changes threshold and clears old votes',async t=>{
 const f=await fixture(t),h=await f.hello('host','Host');
 const a=await f.hello('join','Alice',h.w.code),b=await f.hello('join','Bob',h.w.code);
 a.send({type:'ready'});b.send({type:'ready'});
 await h.until(m=>m.type==='roster'&&m.players.length===3&&m.players.every(p=>p.ready));
 h.send({type:'sleep',id:h.w.id,value:true});
 await f.wait();assert(!h.seen.some(m=>m.type==='morning'));
 b.ws.terminate();
 await h.until(m=>m.type==='morning');await f.wait();
 assert(!h.seen.some(m=>m.type==='morning'));
 assert.equal((await h.until(m=>m.type==='roster'&&m.players.length===2)).players.length,2);
});
test('a sleeping disconnect does not keep its vote',async t=>{
 const f=await fixture(t),h=await f.hello('host','Host');
 const a=await f.hello('join','Alice',h.w.code),b=await f.hello('join','Bob',h.w.code),c=await f.hello('join','Cat',h.w.code);
 for(const k of [a,b,c])k.send({type:'ready'});
 await h.until(m=>m.type==='roster'&&m.players.length===4&&m.players.every(p=>p.ready));
 h.send({type:'sleep',id:a.w.id,value:true});await f.wait();a.ws.terminate();
 await h.until(m=>m.type==='left'&&m.id===a.w.id);
 h.send({type:'sleep',id:h.w.id,value:true});await f.wait();
 assert(!h.seen.some(m=>m.type==='morning'));
 h.send({type:'sleep',id:b.w.id,value:true});await h.until(m=>m.type==='morning');
});
test('resumed session does not replay actions or accept guest state',async t=>{
 const f=await fixture(t),h=await f.hello('host','Host'),g=await f.hello('join','Guest',h.w.code);
 g.send({type:'ready'});await h.until(m=>m.type==='roster'&&m.players.length===2&&m.players.every(p=>p.ready));
 g.send({type:'inventory',to:h.w.id,data:{inv:{31:64}}});
 g.send({type:'drops',data:[[7,31,1,1,1,64]]});
 g.send({type:'action',seq:1,action:'drop',data:{slot:0}});
 assert.equal((await h.until(m=>m.type==='action')).id,g.w.id);
 g.ws.terminate();await h.until(m=>m.type==='left');
 const resumed=await f.hello('join','Guest',h.w.code,g.w.token);
 assert.equal(resumed.w.seq,1);assert.equal(resumed.w.id,g.w.id);
 resumed.send({type:'ready'});resumed.send({type:'action',seq:1,action:'drop',data:{slot:0}});
 resumed.send({type:'action',seq:2,action:'offhand',data:{slot:0}});
 assert.equal((await h.until(m=>m.type==='action')).seq,2);await f.wait();
 assert(!h.seen.some(m=>['inventory','drops','action'].includes(m.type)));
 h.send({type:'inventory',to:g.w.id,data:{inv:{31:1}}});
 assert.deepEqual((await resumed.until(m=>m.type==='inventory')).data.inv,{31:1});
});

test('generator v17 and authoritative village intents use the unchanged 1.5 WebSocket envelope',async t=>{
 const f=await fixture(t),host=await f.open(),legacy=await f.open(),guest=await f.open();
 host.send({type:'hello',version:'1.5',mode:'host',nick:'Host',worldGenerator:17,generatorMax:17});
 const room=await host.until(m=>m.type==='welcome');
 legacy.send({type:'hello',version:'1.5',mode:'join',nick:'Old',code:room.code,generatorMax:16});
 assert.equal((await legacy.until(m=>m.type==='error')).code,'generator');
 guest.send({type:'hello',version:'1.5',mode:'join',nick:'Guest',code:room.code,generatorMax:17});
 const member=await guest.until(m=>m.type==='welcome');
 assert.equal(member.code,room.code);
 guest.send({type:'ready'});
 await host.until(m=>m.type==='roster'&&m.players.some(p=>p.id===member.id&&p.ready));
 const intent={type:'action',action:'village-trade',seq:1,data:{id:'v-12-34',trade:0}};
 guest.send(intent);
 assert.deepEqual(await host.until(m=>m.type==='action'),{...intent,id:member.id});
 guest.send(intent);
 const cure={type:'action',action:'villager-cure',seq:2,data:{id:'v-12-34'}};
 guest.send(cure);
 assert.deepEqual(await host.until(m=>m.type==='action'),{...cure,id:member.id});
 guest.send(cure);
 guest.send({type:'actors',data:[[0,0,0,0,0,0,null,0,false,null,{id:'v-12-34',role:'farmer',stock:[99]}]]});
 guest.send({type:'notice',to:room.id,data:{villageTrade:{ok:true}}});
 host.send({type:'notice',to:member.id,data:{villageTrade:{ok:false,reason:'sold'}}});
 assert.deepEqual((await guest.until(m=>m.type==='notice')).data.villageTrade,{ok:false,reason:'sold'});
 await f.wait();
 assert(!host.seen.some(m=>['action','actors','notice'].includes(m.type)));
});

test('operator transport bounds intents and does not forward forged permission notices',async t=>{
 const f=await fixture(t),host=await f.hello('host','OpHost'),guest=await f.hello('join','OpGuest',host.w.code);
 guest.send({type:'ready'});
 await host.until(m=>m.type==='roster'&&m.players.some(p=>p.id===guest.w.id&&p.ready));
 guest.send({type:'notice',to:host.w.id,data:{operatorPermission:{operator:true,allowCheats:true}}});
 const send=(line)=>guest.send({type:'action',action:'operator-command',seq:1,data:{line,operator:true,id:host.w.id}});
 send('/give '+ '1'.repeat(600));send('/say bad\nline');send('/give 31 2');
 assert.deepEqual(await host.until(m=>m.type==='action'),{type:'action',id:guest.w.id,seq:1,action:'operator-command',data:{line:'/give 31 2'}});
 send('/give 31 2');
 await f.wait();assert(!host.seen.some(m=>['action','notice'].includes(m.type)));
 host.send({type:'notice',to:guest.w.id,data:{operatorPermission:{operator:true,allowCheats:true}}});
 assert.deepEqual((await guest.until(m=>m.type==='notice')).data.operatorPermission,{operator:true,allowCheats:true});
});
