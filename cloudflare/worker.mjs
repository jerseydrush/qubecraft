import { DurableObject } from 'cloudflare:workers';
import { VERSION } from '../server/config.mjs';
import { allowConnection,originAllowed } from '../server/validation.mjs';
import { RelayProtocol,cloudConfig } from './protocol.mjs';

const lobby='relay-v1.5';
const json=(value,status=200)=>new Response(JSON.stringify(value),{
 status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff'}
});
export default {
 fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==='/health'&&['GET','HEAD'].includes(request.method)){
   if(request.method==='HEAD')return new Response(null,{status:200,headers:{'Cache-Control':'no-store'}});
   return json({ready:true,version:VERSION});
  }
  if(url.pathname==='/info'&&request.method==='GET'){
   return env.RELAY.get(env.RELAY.idFromName(lobby)).fetch(request);
  }
  if(url.pathname!=='/ws'||request.method!=='GET')return json({error:'Not found'},404);
  if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({error:'WebSocket required'},426);
  if(!originAllowed(request.headers.get('Origin'),url.host,cloudConfig(env).origins))return json({error:'Origin not allowed'},403);
  return env.RELAY.get(env.RELAY.idFromName(lobby)).fetch(request);
 }
};

export class QubecraftRelay extends DurableObject {
 constructor(ctx,env){
  super(ctx,env);
  const sql=ctx.storage.sql;
  sql.exec('CREATE TABLE IF NOT EXISTS room_registry (code TEXT PRIMARY KEY, meta TEXT NOT NULL)');
  const store={
   load:()=>[...sql.exec('SELECT meta FROM room_registry')].flatMap(row=>{
    try{return [JSON.parse(row.meta)];}catch{return [];}
   }),
   save:row=>sql.exec('INSERT INTO room_registry (code, meta) VALUES (?,?) ON CONFLICT(code) DO UPDATE SET meta=excluded.meta',row.code,JSON.stringify(row)),
   remove:code=>sql.exec('DELETE FROM room_registry WHERE code=?',code)
  };
  this.config=cloudConfig(env);
  this.engine=new RelayProtocol({config:this.config,store,sockets:ctx.getWebSockets()});
  this.attempts=new Map();
  ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}','{"type":"pong"}'));
 }
 async fetch(request){
  const url=new URL(request.url);
  this.engine.expire();
  if(url.pathname==='/info')return json(this.engine.info());
  if(url.pathname!=='/ws'||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({error:'WebSocket required'},426);
  if(!originAllowed(request.headers.get('Origin'),url.host,this.config.origins))return json({error:'Origin not allowed'},403);
  const now=Date.now(),address=request.headers.get('CF-Connecting-IP')||'local';
  // Discard a bounded number of stale buckets before admitting a connection.
  for(const [ip,bucket] of this.attempts){if(now-bucket.start>=60_000)this.attempts.delete(ip);else break;}
  if(!allowConnection(this.attempts,address,now)||this.engine.pending.size>=30)return json({error:'Too many connections'},429);
  const pair=new WebSocketPair();
  const [client,server]=Object.values(pair);
  this.ctx.acceptWebSocket(server);
  this.engine.accept(server);
  await this.schedule();
  return new Response(null,{status:101,webSocket:client});
 }
 webSocketMessage(socket,message){this.engine.message(socket,message);}
 async webSocketClose(socket,code,reason){
  this.engine.disconnect(socket,code,reason);
  await this.schedule();
 }
 async webSocketError(socket){
  this.engine.disconnect(socket,1011,'Connection error');
  await this.schedule();
 }
 async alarm(){
  this.engine.expire();
  await this.schedule();
 }
 async schedule(){
  const wanted=this.engine.nextExpiry();
  if(wanted===null)return;
  const current=await this.ctx.storage.getAlarm();
  if(current===null||wanted<current)await this.ctx.storage.setAlarm(Math.max(Date.now()+1,wanted));
 }
}
