import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import WebSocket from 'ws';
import { onRequest as pagesSocket } from '../functions/ws.js';
import { onRequest as pagesInfo } from '../functions/info.js';

test('Pages relay preserves the original upgrade and returns its response unchanged',async()=>{
 const request=new Request('https://game.example/ws',{headers:{Upgrade:'websocket',Origin:'https://game.example'}});
 // Node's Response does not support a 101 or webSocket attachment. Use a sentinel to show
 // the Function never rebuilds, redirects, or reads the real Workerd 101 Response.
 const upstream={status:101,webSocket:{}};
 const env={QUBECRAFT_RELAY:{fetch:forwarded=>{assert.equal(forwarded,request);return upstream}}};
 assert.equal(await pagesSocket({request,env}),upstream);
 assert.equal(pagesSocket({request,env:{}}).status,503);
 assert.equal(pagesSocket({request:new Request('https://game.example/ws'),env}).status,426);
 const probe=pagesSocket({request:new Request('https://game.example/ws',{method:'HEAD'}),env});
 assert.equal(probe.status,204);
 assert.equal(probe.headers.get('X-Qubecraft-Relay'),'pages');
 assert.equal(pagesSocket({request:new Request('https://game.example/ws',{method:'HEAD'}),env:{}}).status,503);
 assert.equal(pagesInfo({request:new Request('https://game.example/info'),env:{}}).status,503);
});

const origin=process.env.QC_TEST_PAGES_ORIGIN;
test('real local Pages and Worker binding create, join, and relay two WebSockets', {skip:!origin,timeout:15000},async t=>{
 const probe=await fetch(new URL('/ws',origin),{method:'HEAD'});
 assert.equal(probe.status,204);assert.equal(probe.headers.get('X-Qubecraft-Relay'),'pages');
 const info=await fetch(new URL('/info',origin));
 assert.equal(info.status,200);assert.equal((await info.json()).version,'1.5');
 assert.equal((await fetch(new URL('/ws',origin))).status,426);
 const endpoint=new URL('/ws',origin);endpoint.protocol=endpoint.protocol==='https:'?'wss:':'ws:';
 const dial=async()=>{
  const ws=new WebSocket(endpoint,{origin:new URL(origin).origin}),queue=[];
  t.after(()=>ws.terminate());
  ws.on('message',raw=>queue.push(JSON.parse(raw)));
  await once(ws,'open');
  return {
   send:packet=>ws.send(JSON.stringify(packet)),
   async take(match){
    const deadline=Date.now()+3000;
    do{
     const index=queue.findIndex(match);if(index>=0)return queue.splice(index,1)[0];
     await new Promise(resolve=>setTimeout(resolve,15));
    }while(Date.now()<deadline);
    assert.fail('Packet not received: '+queue.map(m=>m.type).join(', '));
   }
  };
 };
 const host=await dial(),guest=await dial();
 host.send({type:'hello',mode:'host',nick:'PagesTestHost',version:'1.5',worldGenerator:16,generatorMax:16});
 const room=await host.take(m=>m.type==='welcome');
 guest.send({type:'hello',mode:'join',nick:'PagesTestGuest',version:'1.5',code:room.code,generatorMax:16});
 const player=await guest.take(m=>m.type==='welcome');
 assert.equal(player.code,room.code);assert.notEqual(player.id,room.id);
 await host.take(m=>m.type==='join'&&m.id===player.id);
 guest.send({type:'ready'});
 guest.send({type:'chat',body:'Pages binding smoke'});
 assert.equal((await host.take(m=>m.type==='chat')).body,'Pages binding smoke');
 host.send({type:'notice',to:player.id,data:{sameOrigin:true}});
 assert.deepEqual((await guest.take(m=>m.type==='notice')).data,{sameOrigin:true});
});
