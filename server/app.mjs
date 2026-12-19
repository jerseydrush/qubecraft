import { createServer } from 'node:http';
import { VERSION,serverConfig,cliHelp } from './config.mjs';
import { readFileSync } from 'node:fs';
import { createLanDiscovery } from './lan-discovery.mjs';
import { createHttpHandler } from './http.mjs';
import { createRelay } from './relay.mjs';
import { createRoomStore } from './persistence.mjs';

export function createGameServer(overrides={}){
 const options={...serverConfig(process.env,[],false),...overrides};
 const server=createServer({requestTimeout:15000,headersTimeout:7000,keepAliveTimeout:5000});
 const store=options.dataDir?createRoomStore(options.dataDir):null;
 const relay=createRelay(server,options,store,overrides.now||Date.now);
 const discovery=createLanDiscovery(options.lan,options.discoveryPort,relay.listRooms,overrides.now||Date.now);
 const status=()=>({name:options.name,version:VERSION,...relay.status(),requiresPassword:!!options.authToken,worldSeed:options.worldSeed,persistent:!!store});
 server.on('request',createHttpHandler(options,discovery,status));
 server.on('listening',()=>discovery.start(server.address().port));
 let shutDown;
 const close=()=>shutDown??=(async()=>{
  discovery.close();
  const http=new Promise(resolve=>server.close(resolve));
  server.closeIdleConnections?.();
  await relay.close();
  await Promise.all([http,store?.close()]);
 })();
 return {server,close,ready:relay.ready,status,flush:()=>store?.flush()??Promise.resolve()};
}
export async function runServer(standalone,args=process.argv.slice(2)){
 const options=serverConfig(process.env,args,standalone);
 if(options.help){console.log(cliHelp);return;}
 const release=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
 const service=createGameServer(options);
 let stopping=false;
 async function stop(){
  if(stopping)return;stopping=true;
  try{await service.close();}
  catch(error){console.error('Qubecraft shutdown:',error.message);process.exitCode=1;}
 }
 process.once('SIGINT',stop);process.once('SIGTERM',stop);
 try{
  await service.ready;
  if(stopping)return;
  await new Promise((resolve,reject)=>{
   service.server.once('error',reject);
   service.server.listen(options.port,options.host,()=>{
    service.server.removeListener('error',reject);
    console.log(options.name+' '+release+' (protocol '+VERSION+') on '+options.host+':'+service.server.address().port+(standalone?' (standalone)':' (relay)'));
    resolve();
   });
  });
 }catch(error){
  await stop();throw error;
 }
}
