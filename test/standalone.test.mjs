import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp,readFile,appendFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import WebSocket from 'ws';
import { createStandaloneServer } from '../server/standalone.mjs';
import { serverConfig } from '../server/config.mjs';

const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function service(t){
 const dir=await mkdtemp(join(tmpdir(),'qc-standalone-'));
 const started=[];
 const launch=async()=>{
  const app=createStandaloneServer({dataDir:dir,authToken:'testing-only-secret',name:'Test Qubecraft',worldSeed:431,
   maxRooms:1,maxPlayers:2,lan:false});
  started.push(app);
  await app.ready;app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
  const base='http://127.0.0.1:'+app.server.address().port;
  async function socket(){
   const ws=new WebSocket(base.replace('http','ws')+'/ws',{origin:base});
   const inbox=[];
   ws.on('message',bytes=>inbox.push(JSON.parse(bytes.toString())));
   await once(ws,'open');
   return {ws,inbox,send:msg=>ws.send(JSON.stringify(msg)),async receive(predicate,ms=2300){
    const end=Date.now()+ms;
    do{
     const index=inbox.findIndex(predicate);
     if(index!==-1)return inbox.splice(index,1)[0];
     await delay(10);
    }while(Date.now()<end);
    throw Error('Missing message; got '+JSON.stringify(inbox));
   }};
  }
  async function hello(message){
   const client=await socket();
   client.send({type:'hello',version:'1.5',auth:'testing-only-secret',nick:'Host',disk:true,...message});
   return [client,await client.receive(item=>item.type==='welcome'||item.type==='error')];
  }
  return {app,base,hello};
 };
 t.after(async()=>{for(const app of started)await app.close();await rm(dir,{recursive:true,force:true});});
 return {dir,launch};
}
async function barrier(client,time=123){
 client.send({type:'ping',time});await client.receive(item=>item.type==='pong'&&item.time===time);
}
test('CLI/env limits, /info metadata and password gate without changing the wire version',async t=>{
 const config=serverConfig({PORT:'4567',MAX_ROOMS:'3',MAX_PLAYERS_PER_ROOM:'10',HOST:'127.0.0.1',AUTH_TOKEN:'x'},['--world-seed=431','--server-name','My Room','--port','3456'],true);
 assert.equal(config.port,3456);assert.equal(config.maxRooms,3);assert.equal(config.maxPlayers,10);assert.equal(config.worldSeed,431);assert.equal(config.name,'My Room');
 assert.throws(()=>serverConfig({},['--port=abc']),/PORT/);
 const f=await service(t),run=await f.launch();
 const info=await fetch(run.base+'/info',{headers:{Origin:'https://qubecraft.pages.dev'}});
 assert.equal(info.headers.get('access-control-allow-origin'),'*');
 const publicFields=await info.json();
 assert.deepEqual(publicFields,{name:'Test Qubecraft',version:'1.5',online:0,rooms:0,requiresPassword:true,worldSeed:431,persistent:true});
 assert(!JSON.stringify(publicFields).includes('testing-only-secret'));
 assert.equal((await fetch(run.base+'/health')).status,200);
 assert.equal((await fetch(run.base+'/server/config.mjs')).status,404);
 assert.equal((await fetch(run.base+'/info',{method:'POST'})).status,405);
 const [,challenge]=await run.hello({mode:'host',auth:'wrong'});
 assert.equal(challenge.code,'auth');
 const [,version]=await run.hello({mode:'host',version:'1.4.4'});
 assert.equal(version.code,'version');
 const [,host]=await run.hello({mode:'host'});assert(host.persistent&&!host.restoring);assert.equal(host.serverRestarted,false);
 const [,join]=await run.hello({mode:'join',code:'',nick:'Guest'});assert.equal(join.code,host.code);
 const [,roomOver]=await run.hello({mode:'host',nick:'OtherHost'});assert.equal(roomOver.code,'capacity');
 const [,playersOver]=await run.hello({mode:'join',nick:'OtherGuest',code:host.code});assert.equal(playersOver.code,'capacity');
});
test('standalone recovers complete disk state and session after restart; ignores guest authority',async t=>{
 const f=await service(t),first=await f.launch();
 const [host,h]=await first.hello({mode:'host'});
 const [guest,g]=await first.hello({mode:'join',code:h.code,nick:'Guest'});
 guest.send({type:'ready'});
 await host.receive(item=>item.type==='roster'&&item.players.length===2&&item.players.every(row=>row.ready));
 guest.send({type:'action',seq:1,action:'drop',data:{slot:0}});
 assert.equal((await host.receive(item=>item.type==='action')).id,g.id);
 const edits=Object.fromEntries(Array.from({length:4000},(_,i)=>[String(i+20),2]));
 host.send({type:'room-save',data:{v:'1.5',seed:431,dimension:'overworld',generatorVersion:12,edits,inv:{31:2},drops:[]}});
 await barrier(host);await first.app.flush();
 const changed={...edits,1234:3};
 delete changed[1222];
 const expected={v:'1.5',seed:431,dimension:'overworld',generatorVersion:12,edits:changed,inv:{31:1},drops:[{id:31,count:1}]};
 host.send({type:'room-save',data:expected});await barrier(host);await first.app.flush();
 guest.send({type:'room-save',data:{...expected,inv:{31:64}}});await barrier(guest);
 await first.app.close();
 const journal=join(f.dir,h.code+'.journal'),content=await readFile(journal,'utf8');
 const records=content.trim().split('\n').map(line=>JSON.parse(line));
 assert(records.some(row=>row.delta&&row.delta.edits.removed.includes('1222')));
 // Simulate a process interruption between writes before this record's newline.
 await appendFile(journal,'{"schema":1,"seq":999,"world":{"seed":431,"ed');
 const second=await f.launch();
 const [retainedGuest,newG]=await second.hello({mode:'join',code:h.code,nick:'Guest',resume:g.token});
 assert.equal(newG.id,g.id);assert.equal(newG.seq,1);
 const [retainedHost,newH]=await second.hello({mode:'host',code:h.code,resume:h.token});
 assert.equal(newH.id,h.id);assert(newH.restoring);assert.equal(newH.serverRestarted,true);
 const state=await retainedHost.receive(item=>item.type==='room-state');
 assert.deepEqual(state.data,expected);
 await barrier(retainedHost);
 assert(!retainedHost.inbox.some(item=>item.type==='join'));
 retainedHost.send({type:'room-ready'});
 assert.equal((await retainedHost.receive(item=>item.type==='join')).id,g.id);
 retainedGuest.send({type:'ready'});
 retainedGuest.send({type:'action',seq:1,action:'drop',data:{slot:0}});
 retainedGuest.send({type:'action',seq:2,action:'offhand',data:{slot:0}});
 assert.equal((await retainedHost.receive(item=>item.type==='action')).seq,2);
});
