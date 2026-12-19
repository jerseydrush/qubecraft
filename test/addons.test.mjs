import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import WebSocket from 'ws';
import schema from '../src/app/addon-schema.mjs';
import {createGameServer} from '../server.mjs';

const entry=(id='qc:workshop',v='1.0.0',other={})=>({id,version:v,apiVersion:1,name:'Workshop',...other});
const requirements=(...mods)=>mods.map(({id,version,hash})=>({id,version,hash}));
const manifest=()=>schema.manifest(entry('qc:workshop','1.0.0',{
 permissions:['items','blocks','recipes','commands','events'],
 items:[{id:'hinge',name:'Hinge',icon:'◆'}],
 blocks:[{id:'box',name:'Oak box',like:4}],
 recipes:[{ingredients:[[4,2],['hinge',1]],result:['box',1]}],
 commands:[{id:'about',message:'Workshop installed'}],
 events:[{on:'world:load',message:'Welcome to your workshop'}]
}));

test('addon IDs are namespaced, deterministic and avoid vanilla IDs',()=>{
 const add=manifest(),fromSave=schema.manifest(JSON.stringify(add));
 assert.equal(fromSave.hash,add.hash);assert.equal(schema.key(add),schema.key(fromSave));
 const block=schema.runtimeId(add.id+'/box'),item=schema.runtimeId(add.id+'/hinge');
 assert(block>=16384&&block<65535);
 assert(item>=16384&&item<65535);
 assert.notEqual(block,item);
 assert.deepEqual(schema.requirements(),[]);
});
test('isolates invalid manifests and does not accept executable hooks',()=>{
 const catalog=new Map();
 const add=manifest();catalog.set(schema.key(add),add);
 assert.throws(()=>schema.manifest(entry('qc:notgranted','1.0.0',{commands:[{id:'run',message:'hello'}]})),/Missing permission/);
 assert.throws(()=>schema.manifest(entry('qc:unsafe','1.0.0',{permissions:['execute-js']})),/permission/);
 assert.throws(()=>schema.manifest(entry('qc:unsafe','1.0.0',{permissions:['events'],events:[{on:'eval',message:'hello'}]})),/hook/);
 assert.throws(()=>schema.manifest('{not JSON'));
 assert.equal(catalog.get(schema.key(add)).blocks[0].id,'box');
});
test('pins versions and hashes, resolves required dependencies, and rejects cycles',()=>{
 const extra=schema.manifest(entry('qc:extra','2.1.0',{dependencies:{'qc:workshop':'1.0.0'}})),add=manifest();
 const catalog=new Map([[schema.key(extra),extra],[schema.key(add),add]]);
 assert.deepEqual(schema.resolve(requirements(extra),catalog).map(x=>x.id),['qc:extra','qc:workshop']);
 assert.throws(()=>schema.resolve(requirements(extra),new Map([[schema.key(extra),extra]])),/Missing dependency/);
 assert.throws(()=>schema.resolve([{...requirements(add)[0],hash:'01234567'}],catalog),/Missing addon/);
 const cycleA=schema.manifest(entry('qc:a','1.0.0',{dependencies:{'qc:b':'1.0.0'}}));
 const cycleB=schema.manifest(entry('qc:b','1.0.0',{dependencies:{'qc:a':'1.0.0'}}));
 assert.throws(()=>schema.resolve(requirements(cycleA),new Map([[schema.key(cycleA),cycleA],[schema.key(cycleB),cycleB]])),/Circular/);
});

test('modded /ws 1.5 room refuses missing or different versions before joining',async t=>{
 const svc=createGameServer({lan:false});await svc.ready;
 svc.server.listen(0,'127.0.0.1');await once(svc.server,'listening');
 const origin='http://127.0.0.1:'+svc.server.address().port,clients=new Set();
 t.after(async()=>{for(const ws of clients)ws.terminate();await svc.close()});
 async function hello(payload){
  const ws=new WebSocket(origin.replace('http:','ws:')+'/ws',{origin});clients.add(ws);
  await once(ws,'open');ws.send(JSON.stringify({version:'1.5',type:'hello',...payload}));
  const [raw]=await once(ws,'message');return JSON.parse(raw);
 }
 const required=schema.key(manifest());
 const host=await hello({mode:'host',nick:'Host',availableAddons:[required],requiredAddons:[required]});
 assert.equal(host.type,'welcome');assert.deepEqual(host.requiredAddons,[required]);
 assert.deepEqual((await hello({mode:'join',nick:'Vanilla',code:host.code})).code,'addons');
 const wrong=required.replace('@1.0.0','@1.0.1');
 const mismatch=await hello({mode:'join',nick:'WrongVersion',code:host.code,availableAddons:[wrong]});
 assert.equal(mismatch.code,'addons');assert.match(mismatch.message,/qc:workshop @?|\bqc:workshop@1\.0\.0\b/);
 const good=await hello({mode:'join',nick:'Matching',code:host.code,availableAddons:[required,wrong]});
 assert.equal(good.type,'welcome');assert.deepEqual(good.requiredAddons,[required]);
});