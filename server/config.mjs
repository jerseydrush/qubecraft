export const VERSION = '1.5';
export const WIRE_LIMIT = 8 * 1024 * 1024;
export const GRACE_MS = 120_000;
const defaultOrigins = 'https://qubecraft.pages.dev,https://jerseydrush.github.io';
const keys = {'port':'PORT','host':'HOST','max-rooms':'MAX_ROOMS','max-players-per-room':'MAX_PLAYERS_PER_ROOM','world-seed':'WORLD_SEED','server-name':'SERVER_NAME','auth-token':'AUTH_TOKEN','data-dir':'QC_DATA_DIR','lan':'QC_LAN','origins':'QC_ORIGINS','compress':'QC_COMPRESS'};
export function serverConfig(env=process.env,args=[],standalone=false){
 const configured={...env};
 if(args.includes('--help')||args.includes('-h'))return {help:true};
 for(let index=0;index<args.length;index++){
  const [flag,...inline]=args[index].split('='),key=keys[flag.replace(/^--/,'')];
  if(!flag.startsWith('--')||!key)throw Error('Unknown option '+flag);
  const value=inline.length?inline.join('='):args[++index];
  if(value===undefined||value.startsWith('--'))throw Error('Missing value for '+flag);
  configured[key]=value;
 }
 const number=(key,fallback,min,max)=>{
  const raw=configured[key];if(raw===undefined||raw==='')return fallback;
  if(!/^\d+$/.test(String(raw))||!Number.isSafeInteger(Number(raw))||Number(raw)<min||Number(raw)>max)throw Error('Invalid '+key+' (expected '+min+'…'+max+')');
  return Number(raw);
 };
 const authToken=configured.AUTH_TOKEN||'';
 if(typeof authToken!=='string'||authToken.length>512)throw Error('Invalid AUTH_TOKEN (max 512 characters)');
 return {
  standalone,port:number('PORT',3000,0,65535),host:configured.HOST||'0.0.0.0',
  maxRooms:number('MAX_ROOMS',48,1,128),maxPlayers:number('MAX_PLAYERS_PER_ROOM',12,1,64),
  worldSeed:number('WORLD_SEED',null,1,2147483646),name:String(configured.SERVER_NAME||'Qubecraft').trim().slice(0,64)||'Qubecraft',
  authToken,lan:configured.QC_LAN!=='0',origins:(configured.QC_ORIGINS??defaultOrigins).split(',').map(s=>s.trim()).filter(Boolean),
  discoveryPort:number('QC_DISCOVERY_PORT',38155,1,65535),compress:configured.QC_COMPRESS==='1',
  dataDir:standalone?(configured.QC_DATA_DIR||'.qubecraft-data'):null
 };
}
export const cliHelp='Options: --port, --host, --max-rooms, --max-players-per-room, --world-seed, --server-name, --auth-token, --data-dir, --lan, --origins, --compress. AUTH_TOKEN via environment is recommended.';
