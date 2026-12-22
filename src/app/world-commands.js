'use strict';
let qcAdventure=false;
let qcCustomWorldSpawn=null;
const qcCommandJobs=[];
const qcCommandAudit=[];
const QC_COMMAND_FILL_MAX=4096;
const qcCurrentMode=()=>qcAdventure?'adventure':gameMode;
function qcCommandSay(en,ru,uk,es){addChat(qc13Text(en,ru,uk,es))}
function qcCommandAuditEntry(entry,status){
 // Local, bounded, session-only history. Do not copy message bodies or command arguments into either audit.
 const head=entry.head;
 qcCommandAudit.push({at:Date.now(),command:'/'+head,status});
 if(qcCommandAudit.length>64)qcCommandAudit.shift();
 if(status==='submitted'&&typeof qc15Room!=='undefined'&&qc15Room?.host)
  qc15Send({type:'command-audit',command:head,data:QCCommandSyntax.auditArguments(entry)});
 if(qcChatAuditView&&qcChatOpen())qcShowChatLog();
}
function qcCommandAuditLines(){
 const labels={
  submitted:qc13Text('Submitted','Выполнен вызов','Викликано','Enviado'),
  cheats:qc13Text('Blocked: cheats disabled','Заблокировано: читы выключены','Заблоковано: чити вимкнено','Bloqueado: trucos desactivados'),
  host:qc13Text('Blocked: host only','Заблокировано: только для хоста','Заблоковано: лише для хоста','Bloqueado: solo anfitrión'),
  world:qc13Text('Blocked: no world','Заблокировано: мир не открыт','Заблоковано: світ не відкрито','Bloqueado: sin mundo'),
  unknown:qc13Text('Unknown command','Неизвестная команда','Невідома команда','Comando desconocido')
 };
 return qcCommandAudit.map(({at,command,status})=>new Date(at).toLocaleTimeString()+'  '+command+' · '+labels[status]);
}
function qcCommandAccess(entry){
 if(!QCCommandSyntax.accepts(entry,true))return 'unknown';
 if(entry.head==='op'||entry.head==='unop'){
  if(typeof qc15Room==='undefined'||!qc15Room?.host)return 'host';
  if(entry.head==='unop')return 'submitted';
 }
 if(entry.head==='say'&&typeof qc15Room!=='undefined'&&qc15Room&&!qc15Room.host){
  if(!qc15CanOperate())return 'host';
  return worldConfig.allowCheats===false?'cheats':'submitted';
 }
 if(!QCCommandSyntax.accepts(entry,worldLoaded?worldConfig.allowCheats:true))return 'cheats';
 if(typeof qc15Room!=='undefined'&&qc15Room&&!qc15Room.host&&!QCCommandSyntax.isPublic(entry)&&!entry.head.includes(':')&&!qc15CanOperate())return 'host';
 if(!worldLoaded&&!['help','list','say','me'].includes(entry.head))return 'world';
 return 'submitted';
}
function qcParseGameCommand(raw){
 const command=QCCommandSyntax.parse(raw);
 if(!command){qcCommandSay('Invalid command or unclosed quote.','Неверная команда или незакрытая кавычка.');return null}
 const access=qcCommandAccess(command);
 if(access!=='submitted')qcCommandAuditEntry(command,access);
 if(access==='unknown'){qcCommandSay('Unknown command. Try /help.','Неизвестная команда. Попробуй /help.');return null}
 if(access==='cheats'){
  qcCommandSay('Commands are disabled for this world.','Читы отключены в настройках этого мира.');return null;
 }
 if(access==='host'){
  qcCommandSay('Only the host can run that command.','Эта команда доступна только хосту.');return null;
 }
 if(access==='world'){qcCommandSay('Open a world first.','Сначала открой мир.');return null}
 return command;
}
function qcCommandItem(token,block=false){
 if(token==null)return null;
 const lower=token.toLowerCase();
 if(lower==='air'||lower==='minecraft:air'||lower==='qubecraft:air'||Number(lower)===0&&/^\d+$/.test(lower))return block?0:null;
 const addon=typeof qcAddonFindItem==='function'?qcAddonFindItem(lower):null;
 const raw=lower.replace(/^(?:minecraft|qubecraft):/,'').replaceAll('_',' ');
 const by=lower.startsWith('#')||/^\d+$/.test(raw)?Number(raw.replace(/^#/,'')):null;
 const aliases={grass_block:1,dirt:2,stone:3,oak_planks:4,glass:7,obsidian:197};
 const id=addon??by??aliases[raw.replaceAll(' ','_')]??qcClearFindItem(raw).filter(id=>!block||Object.hasOwn(T,id))[0];
 if(qcCBItem(id)&&!qcCBCanEdit())return null;
 if(!Number.isSafeInteger(id)||block&&(!Object.hasOwn(T,id)||id===LAVA_FLOW)||!block&&!validItem(id))return null;
 return id;
}
function qcCommandPosition(args,block=true,origin){
 origin=qcCBOrigin||origin;
 if(args.length!==3)return null;
 const coords=origin?args.map((part,i)=>{
  const rel=part.startsWith('~'),raw=rel?part.slice(1):part;
  return rel&&!raw?origin[i]:qcCommandDecimal.test(raw)?(rel?origin[i]:0)+Number(raw):NaN;
 }):qcCommandCoordinates(args);
 if(!coords.every(Number.isFinite))return null;
 if(block)return inside(...coords.map(Math.floor))?coords.map(Math.floor):null;
 return qcCommandInWorld(coords)?coords:null;
}
function qcCommandFlush(){
 const task=qcCommandJobs[0];
 if(!task)return;
 if(task.world!==data){qcCommandJobs.shift();return}
 const deadline=performance.now()+1.65;
 let count=0;
 const xWidth=task.max[0]-task.min[0]+1,zWidth=task.max[2]-task.min[2]+1;
 do{
  const i=task.index++,x=task.min[0]+i%xWidth,z=task.min[2]+Math.floor(i/xWidth)%zWidth,y=task.min[1]+Math.floor(i/(xWidth*zWidth));
  if(get(x,y,z)!==task.id&&(!task.filter&&task.filter!==0||get(x,y,z)===task.filter)){
   setBlock(x,y,z,task.id);task.changed++;
  }
 }while(task.index<task.length&&++count<48&&performance.now()<deadline);
 if(task.index>=task.length){qcCommandJobs.shift();save();if(!task.fromBlock||gamerules.commandBlockOutput!==false)qcCommandSay('Blocks changed: '+task.changed,'Изменено блоков: '+task.changed,'Змінено блоків: '+task.changed,'Bloques modificados: '+task.changed)}
}
function qcCommandBlock(entry){
 const fill=entry.head==='fill',tokens=entry.tokens,a=qcCommandPosition(tokens.slice(0,3)),b=fill?qcCommandPosition(tokens.slice(3,6)):a;
 const id=qcCommandItem(tokens[fill?6:3],true),mode=tokens[fill?7:4]||'replace';
 const usage=fill?'/fill x y z x y z block [replace [filter] | keep]':'/setblock x y z block [replace | keep]';
 const max=fill?9:5;
 if(!a||!b||id===null||tokens.length>max||!['replace','keep'].includes(mode)){addChat(usage);return}
 const filter=mode==='keep'?0:fill&&tokens.length===9?qcCommandItem(tokens[8],true):undefined;
 if(filter===null||mode==='keep'&&tokens.length>8){addChat(usage);return}
 const area=QCCommandSyntax.cuboid(a,b,QC_COMMAND_FILL_MAX);
 if(!area){qcCommandSay('Fill size limit: '+QC_COMMAND_FILL_MAX,'Лимит /fill: '+QC_COMMAND_FILL_MAX+' блоков','Ліміт /fill: '+QC_COMMAND_FILL_MAX+' блоків','Límite de /fill: '+QC_COMMAND_FILL_MAX+' bloques');return}
 if(!fill){if(mode==='keep'&&get(...a))return;if(qcCBExec&&get(...a)===id)return;setBlock(...a,id);save();qcCBReport(true);qcCommandSay('Block updated.','Блок обновлён.');return}
 if(qcCommandJobs.length>=2){qcCommandSay('Wait for the current fill to finish.','Подожди завершения предыдущего /fill.');return}
 qcCommandJobs.push({...area,id,filter,index:0,changed:0,world:data,fromBlock:!!qcCBExec});qcCBReport(true);
}
function qcCommandRespawn(entry){
 const globalSpawn=entry.head==='setworldspawn',args=entry.tokens.slice();
 let target;
 if(!globalSpawn&&args.length!==3&&args.length&&args[0]!=='~'){
  const ref=args.shift();
  if(!['@s','player'].includes(ref.toLowerCase())){
   const roster=typeof qc15Roster!=='undefined'?qc15Roster:[],user=roster.find(p=>p.nick.toLowerCase()===ref.toLowerCase());
   if(user&&user.id!==qc15Room?.id)target=qc15Room?.accounts.get(user.id);
   if(!user||user.id!==qc15Room?.id&&!target){qcCommandSay('Player not found.','Игрок не найден.');return}
  }
 }
 if(qcDimName!=='overworld'){qcCommandSay('Set spawn in the Overworld.','Точку возрождения можно задать в обычном мире.');return}
 const pos=args.length?qcCommandPosition(args,false,target?.p):target?.p.slice(0,3)||[P.x,P.y,P.z];
 if(!pos){addChat(globalSpawn?'/setworldspawn [x y z]':'/spawnpoint [player] [x y z]');return}
 const safePoint=[qcCommandEdge(pos[0]),pos[1],qcCommandEdge(pos[2])];
 if(collides(...safePoint,STAND_HEIGHT)){qcCommandSay('That spawn is obstructed.','В этой точке нет места для возрождения.');return}
 if(globalSpawn){qcCustomWorldSpawn=safePoint;qcCompassSpawn=safePoint.slice();}
 else if(target){target.sp=safePoint;target.qcSiftSpawn=null;qc15SendInventory(target.netId,target)}
 else {P.spawn=safePoint;P.qcSiftSpawn=null;qcCommandPlayerSpawn=safePoint.slice();}qcCBReport(true);
 dirty=true;save();addChat((globalSpawn?'World spawn: ':'Spawn point: ')+safePoint.map(v=>Math.floor(v)).join(' '));
}
// Generation records only actual built sites, without persisting extra fields or rescanning chests.
const qcLocatorSites=new WeakMap();
function qcRememberStructure(id,position){
 if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||!inside(...position.map(Math.floor)))return;
 let records=qcLocatorSites.get(data);if(!records){records=new Map();qcLocatorSites.set(data,records)}
 let sites=records.get(id);if(!sites){sites=[];records.set(id,sites)}
 const point=position.map(Math.floor);
 if(!sites.some(p=>p.every((value,index)=>value===point[index])))sites.push(point);
}
const QC_LOCATE_STRUCTURES=Object.freeze({
 mineshaft:{dimension:'overworld',name:['Abandoned mineshaft','Заброшенная шахта','Покинута шахта','Mina abandonada'],aliases:['abandoned_mineshaft','shaft','шахта','заброшенная_шахта']},
 village:{dimension:'overworld',name:['Village','Деревня','Село','Aldea'],aliases:['деревня']},
 igloo:{dimension:'overworld',name:['Igloo','Иглу','Іглу','Iglú'],aliases:['иглу','іглу']},
 ocean_ruins:{dimension:'overworld',name:['Ocean ruins','Подводные руины','Підводні руїни','Ruinas oceánicas'],aliases:['ocean_ruin','underwater_ruins','подводные_руины']},
 treasure_room:{dimension:'overworld',name:['Dungeon','Сокровищница','Скарбниця','Mazmorra'],aliases:['dungeon','treasure','monster_room','сокровищница','данж']},
 fortress:{dimension:'nether',name:['Nether fortress','Крепость Незера','Фортеця Незеру','Fortaleza del Nether'],aliases:['blaze','nether_fortress','крепость_незера']},
 bastion:{dimension:'nether',name:['Bastion','Бастион','Бастіон','Bastión'],aliases:['piglin','bastion_remnant','бастион']},
 stronghold:{dimension:'overworld',name:['End stronghold','Крепость с порталом в Энд','Фортеця з порталом у Край','Fortaleza del End'],aliases:['end','end_portal','end_vault','крепость_энда']},
 sift:{dimension:'overworld',name:['Deep Dark chamber','Камера Сифта','Камера Сіфту','Cámara de Sift'],aliases:['dark','deepdark','deep_dark','underground_sift','sift_vault','сифт']}
});
const qcLocateKey=name=>String(name??'').trim().toLowerCase().replace(/^(?:minecraft|qubecraft):/u,'').replace(/[\s-]+/gu,'_');
function qcLocateStructureId(name){
 const key=qcLocateKey(name);
 return Object.keys(QC_LOCATE_STRUCTURES).find(id=>id===key||QC_LOCATE_STRUCTURES[id].aliases.includes(key))||null;
}
function qcLocateStructurePoints(id){
 const def=QC_LOCATE_STRUCTURES[id];
 if(!def||!qcStructuresEnabled()||qcDimension()!==def.dimension)return [];
 if(id==='village')return qcVillageSites.map(site=>site.center);
 if(id==='igloo')return qcIglooVillagers.filter(row=>row.surface||row.kind!=='villager').map(row=>row.surface||row.p);
 return qcLocatorSites.get(data)?.get(id)||[];
}
function qcLocateNearest(points){
 let result=null,dist=Infinity,vertical=Infinity;
 for(const p of points){
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||!inside(...p.map(Math.floor)))continue;
  const range=(p[0]+.5-P.x)**2+(p[2]+.5-P.z)**2,level=Math.abs(p[1]-P.y);
  if(range>dist||range===dist&&level>=vertical)continue;
  result=p;dist=range;vertical=level;
 }
 return result?.map(Math.floor)||null;
}
const QC_LOCATE_SURFACE_BIOMES=['Plains','Jungle','Swamp','Winter','Desert','Ocean','Warm Ocean','Taiga','Mountains','Nether Wastes',
 'Soul Sand Valley','Basalt Deltas','Warped Forest','Crimson Forest','Pearl Shoals','Crimson Isles','Turquoise Groves',
 'End Barrens','Violet Groves'];
const QC_LOCATE_CAVE_BIOMES=Object.freeze({
 cave:'Cave',moss_caves:'Moss',lush_caves:'Moss',dripstone_caves:'Dripstone',ice_caves:'Ice',sulfur_caves:'Sulfur',deep_dark:'Dark'
});
const qcLocateBiomeKey=name=>({snowy_plains:'winter',snowy_biome:'winter',cold_ocean:'ocean',old_growth_taiga:'taiga'}[qcLocateKey(name)]||qcLocateKey(name));
function qcLocateTerrainBiome(name){
 const wanted=qcLocateBiomeKey(name),cave=QC_LOCATE_CAVE_BIOMES[wanted];
 let best=Infinity,point=null;
 if(cave&&(qcDimension()!=='overworld'||worldConfig.type==='flat'||!qcAzaleaSurfaceHeights))return null;
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const dist=(x+.5-P.x)**2+(z+.5-P.z)**2;
  if(dist>=best)continue;
  if(cave){
   const limit=Math.min(H-2,qcAzaleaSurfaceHeights[x+z*N]-4,34);
   for(let y=Math.max(MIN_Y+2,-48);y<=limit;y++){
    const score=dist+(y-P.y)**2;
    if(score>=best||get(x,y,z)!==0||get(x,y+1,z)!==0||!qcSolid(get(x,y-1,z))||qcCaveAt(x,y,z)!==cave)continue;
    point=[x,y,z];best=score;
   }
  }else if(qcLocateKey(qcDimensionBiome(x,z))===wanted){
   if(qcDimension()==='end'||qcDimension()==='sift'){
    let land=false;for(let y=H-2;y>=4;y--)if(qcSolid(get(x,y,z))){land=true;break}
    if(!land)continue;
   }
   point=[x,z];best=dist;
  }
 }
 return point;
}
function qcLocateCompletions(raw){
 const typed=String(raw).trimStart().toLowerCase(),mode=/^(structure|biome)\s+([\s\S]*)$/u.exec(typed);
 if(!mode)return ['structure','biome',...Object.keys(QC_LOCATE_STRUCTURES),'end','deep_dark','blaze','piglin']
  .filter(name=>name.startsWith(typed)).map(name=>'/locate '+name);
 const keys=mode[1]==='structure'?Object.keys(QC_LOCATE_STRUCTURES):
  [...QC_LOCATE_SURFACE_BIOMES.map(qcLocateKey),...Object.keys(QC_LOCATE_CAVE_BIOMES)];
 return [...new Set(keys)].filter(name=>name.startsWith(qcLocateKey(mode[2]))).map(name=>'/locate '+mode[1]+' '+name);
}
function qcLocateCommand(args){
 const kind=qcLocateKey(args[0]),name=(kind==='structure'||kind==='biome'?args.slice(1):args).join(' ').trim();
 const say=(...lines)=>addChat(qc13Text(...lines));
 if(!name){addChat(qc13Text('Usage: ','Использование: ','Використання: ','Uso: ')+'/locate structure <name> | /locate biome <name>');return}
 if(kind==='biome'){
  const point=qcLocateTerrainBiome(name);
  if(!point){say('No matching biome in this dimension.','В этом измерении такого биома нет.','У цьому вимірі такого біому немає.','No hay un bioma coincidente en esta dimensión.');return}
  const coords=point.length===3?'X '+point[0]+', Y '+point[1]+', Z '+point[2]:'X '+point[0]+', Z '+point[1];
  addChat(qc13Text('Biome','Биом','Біом','Bioma')+' '+qcDebugText(name)+': '+coords);return;
 }
 const id=qcLocateStructureId(name);
 if(!id){say('Unknown structure. Try /locate structure <name>.','Неизвестная структура. Используйте /locate structure <название>.','Невідома споруда. Використайте /locate structure <назва>.','Estructura desconocida. Usa /locate structure <nombre>.');return}
 if(!qcStructuresEnabled()){qcStructuresOffMessage();return}
 const def=QC_LOCATE_STRUCTURES[id],label=qc13Text(...def.name);
 if(qcDimension()!==def.dimension){
  const dim=def.dimension==='nether'?qc13Text('the Nether','Незере','Незері','el Nether'):qc13Text('the Overworld','обычном мире','звичайному світі','el mundo principal');
  say('Search for this structure in '+dim+'.','Ищите эту структуру в '+dim+'.','Шукайте цю споруду в '+dim+'.','Busca esta estructura en '+dim+'.');return;
 }
 const point=qcLocateNearest(qcLocateStructurePoints(id));
 if(!point){
  say('No generated structure of this type in this world.','В этом мире такая структура не сгенерировалась.','У цьому світі така споруда не згенерувалася.','No se generó una estructura de este tipo en este mundo.');return;
 }
 addChat(label+': X '+point[0]+', Y '+point[1]+', Z '+point[2]);
}


function qcPlayerTargetRef(raw){
 const value=String(raw??'').trim();
 if(!value)return null;
 if(!value.startsWith('@'))return {name:value.toLowerCase()};
 const match=/^@([sapr])(?:\[([^\[\]]*)\])?$/iu.exec(value);
 if(!match)return null;
 const selector=match[1].toLowerCase(),q={selector},used=new Set();
 if(match[2]===undefined||!match[2].trim())return q;
 const parts=match[2].match(/(?:[^,"']|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')+/gu);
 if(!parts||parts.join(',')!==match[2])return null;
 for(const part of parts){
  const eq=/^([a-z]+)\s*=\s*(.+)$/iu.exec(part.trim());
  if(!eq)return null;
  const field=eq[1].toLowerCase(),value=eq[2].trim();
  if(used.has(field))return null;used.add(field);
  if(field==='name'||field==='gamemode'){
   const neg=value.startsWith('!'),text=qcClearUnquote((neg?value.slice(1):value).trim()).toLowerCase();
   if(!text||field==='gamemode'&&!Object.hasOwn(QCCommandSyntax.modes,text))return null;
   q[field]={neg,text:field==='gamemode'?QCCommandSyntax.modes[text]:text};
  }else if(field==='limit'){
   const n=Number(value);if(!/^\d+$/u.test(value)||!Number.isSafeInteger(n)||n<1||n>64)return null;q.limit=n;
  }else if(field==='sort'){
   if(!['nearest','furthest','random','arbitrary'].includes(value))return null;q.sort=value;
  }else if(field==='distance'){
   const n=/^(\d+(?:\.\d+)?)?(?:\.\.(\d+(?:\.\d+)?)?)?$/u.exec(value);
   if(!n||!n[1]&&!n[2]&&value!=='0'||value==='..')return null;
   const lo=n[1]===undefined?0:Number(n[1]),hi=value.includes('..')?(n[2]===undefined?Infinity:Number(n[2])):lo;
   if(!Number.isFinite(lo)||lo>hi)return null;q.distance=[lo,hi];
  }else return null;
 }
 return q;
}
function qcPlayerTargetRows(ref='@s',issuer=null){
 const q=qcPlayerTargetRef(ref);if(!q)return null;
 const r=typeof qc15Room==='undefined'?null:qc15Room;
 const host=(!r||r.host)?{id:r?.id??null,nick:(r&&qc15Roster.find(p=>p.id===r.id)?.nick)||qcProfileName(),p:[P.x,P.y,P.z,P.yaw,P.pitch],mode:qcCurrentMode(),account:null}:null;
 const guests=r?.host&&r.ready?qc15Roster.filter(p=>p.ready&&p.id!==r.id).map(p=>{
  const account=r.accounts.get(p.id);
  return account?{id:p.id,nick:p.nick,p:account.p,mode:qc15AccountMode(account,r),account}:null;
 }).filter(Boolean):[];
 const rows=[...(host?[host]:[]),...guests],self=issuer?rows.find(p=>p.account===issuer):host;
 if(!self)return [];
 if(!q.selector){
  const named=rows.filter(p=>p.nick.toLowerCase()===q.name);
  return named.length===1?named:!named.length&&q.name==='player'?[self]:[];
 }
 const origin=(typeof qcCBOrigin!=='undefined'&&Array.isArray(qcCBOrigin)?qcCBOrigin:self.p)?.slice(0,3);
 const distance=p=>p.p?.slice(0,3).every(Number.isFinite)&&origin?.every(Number.isFinite)?Math.hypot(...p.p.slice(0,3).map((v,i)=>v-origin[i])):Infinity;
 let selected=(q.selector==='s'?(typeof qcCBOrigin!=='undefined'&&Array.isArray(qcCBOrigin)?[]:[self]):rows).filter(p=>
  (!q.name||q.name.neg!==(p.nick.toLowerCase()===q.name.text))&&
  (!q.gamemode||q.gamemode.neg!==(p.mode===q.gamemode.text))&&
  (!q.distance||distance(p)>=q.distance[0]&&distance(p)<=q.distance[1]));
 const sort=q.sort??(q.selector==='r'?'random':q.selector==='p'?'nearest':'arbitrary');
 if(sort==='nearest'||sort==='furthest')selected.sort((a,b)=>sort==='nearest'?distance(a)-distance(b):distance(b)-distance(a));
 else if(sort==='random')for(let i=selected.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[selected[i],selected[j]]=[selected[j],selected[i]]}
 return selected.slice(0,q.limit??(['p','r'].includes(q.selector)?1:64));
}
function qcLooksLikePlayerTarget(token){
 if(!token)return false;
 const raw=token.toLowerCase(),room=typeof qc15Room==='undefined'?null:qc15Room;
 return raw.startsWith('@')||raw==='player'||raw===String(qcProfileName()).toLowerCase()||
  !!room&&qc15Roster.some(p=>p.ready&&p.nick.toLowerCase()===raw);
}
function qcPlayerCommandChoices(prefix=''){
 const room=typeof qc15Room==='undefined'?null:qc15Room,all=['@s','@a','@p','@r','@a[limit=1]','@a[distance=..10]',qcProfileName(),...(room?qc15Roster.filter(p=>p.ready).map(p=>p.nick):[])];
 return [...new Set(all.filter(Boolean))].filter(v=>v.toLowerCase().startsWith(prefix.replace(/^["']/u,'').toLowerCase()))
  .map(n=>/\s/u.test(n)?JSON.stringify(n):n);
}
function qcCommandPlayerTargetArgs(entry){
 const {head,tokens}=entry,[first,second]=tokens,lower=v=>v?.toLowerCase(),effect=lower(first),mark=v=>v?.startsWith('@');
 if(head==='give')return mark(first)||tokens.length>=3||qcLooksLikePlayerTarget(first)&&qcCommandItem(first)===null&&tokens.length>=2?0:-1;
 if(head==='clear')return mark(first)||qcLooksLikePlayerTarget(first)&&(tokens.length>1||!qcClearFindItem(first).length)?0:-1;
 if(head==='effect'){
  const at=effect==='give'||effect==='clear'?1:0,target=tokens[at];
  return mark(target)||qcLooksLikePlayerTarget(target)&&!qcEffectKey(target)?at:-1;
 }
 if(head==='gamemode')return second!==undefined?1:-1;
 if(head==='spawnpoint')return tokens.length===1||tokens.length===4?0:-1;
 if(head==='enchant')return mark(first)||qcLooksLikePlayerTarget(first)&&!!second&&!qcFindCommandEnchant(first)?0:-1;
 if(head==='tp')return tokens.length===4&&qcLooksLikePlayerTarget(first)?0:-1;
 return -1;
}
function qcDispatchPlayerCommand(entry,issuer=null){
 const {head,tokens}=entry,at=qcCommandPlayerTargetArgs(entry),room=typeof qc15Room==='undefined'?null:qc15Room;
 const origin=issuer?.p??(typeof qcCBOrigin!=='undefined'&&Array.isArray(qcCBOrigin)?qcCBOrigin:[P.x,P.y,P.z,P.yaw,P.pitch]),issuerMode=issuer?qc15AccountMode(issuer,room):qcCurrentMode();
 const forbidden=()=>qcCommandSay('Command unavailable in this mode.','Команда недоступна в этом режиме.');
 const empty=()=>qcCommandSay('No matching player, or invalid selector.','Игрок не найден или селектор неверный.');
 const action=(row,fn)=>{
  if(!row.account)return fn();
  const result=qc15WithPlayer(row.account,fn);if(head!=='gamemode')qc15SendInventory(row.id,row.account,head==='effect');
  return result;
 };
 const move=(row,point)=>{
  if(row.account){
   row.account.p=[...point,...(row.account.p?.slice(3,5)??[0,0])];
   row.account.poseSeen=false;row.account.fallTop=null;
   qc15Send({type:'move',to:row.id,data:row.account.p},room);
  }else qcSetTravelPoint(point);
 };
 // Player-to-player teleport allows a group source but exactly one destination.
 if(head==='tp'&&tokens.length<=2&&tokens.length>0&&qcLooksLikePlayerTarget(tokens.at(-1))&&
    (tokens.length===1||qcLooksLikePlayerTarget(tokens[0]))){
  if(qcHardcore||issuerMode==='spectator'||!worldLoaded||(issuer?.hp??P.hp)<=0){forbidden();return true}
  const from=qcPlayerTargetRows(tokens.length===1?'@s':tokens[0],issuer),to=qcPlayerTargetRows(tokens.at(-1),issuer);
  if(!from?.length||to?.length!==1||!to[0].p){empty();return true}
  const [x,y,z]=to[0].p,point=qcSpectatorExitPoint(x+.75,y,z)||[x,y,z];
  for(const row of from)if(row.id!==to[0].id)move(row,point);
  dirty=true;save();qcCommandSay('Player teleported.','Игрок телепортирован.');return true;
 }
 if(at<0){
  if(!issuer||!['give','clear','effect','gamemode','enchant','spawnpoint'].includes(head))return false;
 }
 const rows=qcPlayerTargetRows(at<0?'@s':tokens[at],issuer);
 if(!rows?.length){empty();return true}
 if(qcHardcore&&['give','clear','enchant','effect','tp'].includes(head)||
    issuerMode==='spectator'&&['give','clear','enchant','tp'].includes(head)||
    head==='tp'&&(!worldLoaded||(issuer?.hp??P.hp)<=0)){forbidden();return true}
 const tail=tokens.filter((_,i)=>i!==at),body=tail.join(' '),sub={...entry,tokens:tail,body,raw:'/'+head+(body?' '+body:'')};
 if(head==='give'){const item=qcCommandItem(tail[0]);if(item!==null&&qcCreativeOnly(item)&&issuerMode!=='creative'){forbidden();return true}}
 if(head==='tp'){
  const point=qcCommandPosition(tail,false,origin);
  if(!point){addChat('/tp <player> <x> <y> <z>');return true}
  const safe=[qcCommandEdge(point[0]),point[1],qcCommandEdge(point[2])];
  if(collides(...safe,STAND_HEIGHT)){qcCommandSay('That destination is blocked.','В месте назначения нет места.');return true}
  for(const row of rows)move(row,safe);
  dirty=true;save();qcCBReport(true);qcCommandSay('Players teleported: '+rows.length,'Игроков телепортировано: '+rows.length,'Телепортовано гравців: '+rows.length,'Jugadores teletransportados: '+rows.length);return true;
 }
 if(head==='spawnpoint'){
  if(qcDimName!=='overworld'){qcCommandSay('Set spawn in the Overworld.','Точку возрождения можно задать только в обычном мире.');return true}
  if(tail.length!==0&&tail.length!==3){addChat('/spawnpoint [player] [x y z]');return true}
  let done=0;
  for(const row of rows){
   const pos=tail.length?qcCommandPosition(tail,false,origin):row.p?.slice(0,3);
   if(!pos)continue;
   const point=[qcCommandEdge(pos[0]),pos[1],qcCommandEdge(pos[2])];
   if(collides(...point,STAND_HEIGHT))continue;
   if(row.account){row.account.sp=point;row.account.qcSiftSpawn=null;row.account.commandSpawn=point;qc15SendInventory(row.id,row.account)}
   else{P.spawn=point;P.qcSiftSpawn=null;qcCommandPlayerSpawn=point.slice()}
   done++;
  }
  dirty=true;save();qcCBReport(done>0);qcCommandSay('Spawn points set: '+done,'Точек возрождения задано: '+done,'Задано точок відродження: '+done,'Puntos de aparición establecidos: '+done);return true;
 }
 if(head==='gamemode'){
  const mode=tail.length===1&&QCCommandSyntax.modes[tail[0].toLowerCase()];if(!mode){addChat('/gamemode <mode> [player]');return true}
  let changed=false;
  for(const row of rows){
   if(!row.account){changed=qcSetMode13(mode,true)||changed;continue}
   const a=row.account,old=qc15AccountMode(a,room);if(old===mode)continue;
   if(action(row,()=>qcSetMode13(mode,true))){
    changed=true;a.mode=mode;a.operatorMode=mode!==room.guestMode;
    a.draw=a.shield=a.mine=null;
    if(mode==='spectator'&&a.fishing){disposeMesh(a.fishing.mesh);a.fishing=null}
    qc15SendInventory(row.id,a);
    qc15Send({type:'move',to:row.id,data:a.p},room);
   }
  }
  qcCBReport(changed);
 }else{
  // Existing single-player restrictions and action implementations apply to each recipient.
  for(const row of rows)action(row,()=>qcDispatchGameCommand(sub,true));
 }
 dirty=true;save();renderBar();updateStatsUI();return true;
}


const QC_TICK_DEFAULT=20,QC_TICK_MAX=100,QC_TICK_STEP=.05;
let qcTickRate=QC_TICK_DEFAULT,qcTickFrozen=false,qcTickClock=0;
function qcTickRestore(rate,frozen){
 qcTickRate=Number.isInteger(rate)&&rate>=1&&rate<=QC_TICK_MAX?rate:QC_TICK_DEFAULT;
 qcTickFrozen=frozen===true;
}
function qcTickDuration(dt){
 return qcTickFrozen?0:Math.min(QC_TICK_STEP,Math.max(0,dt))*qcTickRate/QC_TICK_DEFAULT;
}
function qcTickSubsteps(seconds,update,maxSteps=6){
 // A fast world may do up to five ordinary steps per frame, never one giant physics step.
 for(let i=0;i<maxSteps&&seconds>1e-8;i++){
  const step=Math.min(QC_TICK_STEP,seconds);seconds-=step;
  if(update(step)===false)return false;
 }
 return true;
}
function qcTickCommand(args){
 const mode=args[0]?.toLowerCase(),n=args[1];
 const status=()=>qc13Text('Simulation: '+qcTickRate+' TPS'+(qcTickFrozen?' (frozen)':''),
  'Симуляция: '+qcTickRate+' TPS'+(qcTickFrozen?' (заморожена)':''),
  'Симуляція: '+qcTickRate+' TPS'+(qcTickFrozen?' (заморожена)':''),'Simulación: '+qcTickRate+' TPS'+(qcTickFrozen?' (congelada)':''));
 if(!args.length||args.length===1&&(mode==='query'||mode==='rate')){addChat(status());return}
 if(typeof qcCBExec!=='undefined'&&qcCBExec)return;
 if(args.length===1&&(mode==='freeze'||mode==='unfreeze'))qcTickFrozen=mode==='freeze';
 else if(args.length===2&&mode==='rate'&&/^\d+$/u.test(n)&&Number(n)>=1&&Number(n)<=QC_TICK_MAX)qcTickRate=Number(n);
 else{addChat('/tick freeze | unfreeze | query | rate [1–'+QC_TICK_MAX+']');return}
 if(typeof qc15Room!=='undefined'&&qc15Room?.host){qc15Room.clockAt=0;qc15Room.dataAt=0}
 dirty=true;save();addChat(status());
}

function qcModernCommand(entry){
 const {head,tokens,body}=entry;
 if(head==='tick'){qcTickCommand(tokens);return true}
 if(head==='op'||head==='unop'){
  if(tokens.length!==1){addChat('/'+head+' <nickname>');return true;}
  const grant=head==='op',result=qc15SetOperator(tokens[0],grant);
  if(result===true||result==='ok'||result?.ok)qcCommandSay((grant?'Operator granted: ':'Operator removed: ')+tokens[0],(grant?'Права оператора выданы: ':'Права оператора отозваны: ')+tokens[0],(grant?'Права оператора надано: ':'Права оператора відкликано: ')+tokens[0],(grant?'Permisos de operador concedidos: ':'Permisos de operador retirados: ')+tokens[0]);
  else if(result==='host'||result?.reason==='host')qcCommandSay('Only the room host can manage operators.','Только хост может управлять операторами.');
  else if(result==='disabled'||result?.reason==='disabled')qcCommandSay('Enable cheats in the Multiplayer menu first.','Сначала включи читы в меню мультиплеера.');
  else qcCommandSay('No unique online guest with that nickname.','Гость с таким ником не найден или ник неоднозначен.');
  return true;
 }
 if(typeof qcAddonCommand==='function'&&head.includes(':'))return qcAddonCommand(entry.raw);
 if(head==='locate'){qcLocateCommand(tokens);return true}
 if(head==='fill'||head==='setblock'){qcCommandBlock(entry);return true}
 if(head==='spawnpoint'||head==='setworldspawn'){qcCommandRespawn(entry);return true}
 if(head==='list'){
  const peers=typeof qc15Room!=='undefined'&&qc15Room?qc15Roster.map(p=>p.nick):[];
  addChat(peers.length?peers.length+': '+peers.join(', '):qc13Text('1: You','1: Ты','1: Ти','1: Tú'));return true;
 }
 if(head==='say'||head==='me'){
  if(head==='say'&&typeof qc15Room!=='undefined'&&qc15Room&&!qc15Room.host){qcCommandSay('Only the host can broadcast.','Команда /say доступна только хосту.');return true}
  if(!body.trim()){addChat('/'+head+' <message>');return true}
  if(typeof qc15Room!=='undefined'&&qc15Room)qc15Send({type:'chat',body,style:head});
  else addChat(head==='me'?'* '+qcProfileName()+' '+body:'[World] '+body);
  return true;
 }
 if(head==='give'){
  if(qcHardcore||gameMode==='spectator'){qcCommandSay('Unavailable in this mode.','Недоступно в этом режиме.');return true}
  const args=tokens;
  const id=qcCommandItem(args[0]),count=args[1]===undefined?1:Number(args[1]);
  if(id===null||args.length>2||!Number.isInteger(count)||count<1||count>2304||qcCreativeOnly(id)&&gameMode!=='creative'){addChat('/give [player] <item> [count]');return true}
  const got=giveToHotbar(id,count,undefined,false);dirty=true;save();
  qcCBReport(got>0);addChat(got?'+'+got+' × '+qcClearName(id):qc13Text('Inventory full','Инвентарь заполнен','Інвентар заповнений','Inventario lleno'));return true;
 }
 if(head==='help'){
  addChat(qc13Text('Commands: /tp (/teleport), /setworldspawn, /spawnpoint, /gamerule, /tick, /time set|add|query, /weather, /give, /clear, /summon, /kill, /effect give|clear, /gamemode, /setblock, /fill, /difficulty, /locate structure|biome <name>, /list, /seed, /say, /me. Room host: /op and /unop.',
  'Команды: /tp (/teleport), /setworldspawn, /spawnpoint, /gamerule, /tick, /time set|add|query, /weather, /give, /clear, /summon, /kill, /effect give|clear, /gamemode, /setblock, /fill, /difficulty, /locate structure|biome <name>, /list, /seed, /say, /me. Для хоста: /op и /unop.'));
  return true;
 }
 return false;
}
function qcExtraCommandChoices(raw){
 const words=raw.trimStart().split(/ +/),alias=words[0]?.toLowerCase();
 const slot=words.at(-1)||'',head=QCCommandSyntax.aliases[alias?.slice(1)]||alias?.slice(1);
 if(words.length===1){
  const extra=['/tick','/teleport','/setworldspawn','/spawnpoint','/setblock','/fill','/list','/say','/me','/op','/unop'];
  if(typeof qcAddonAliases==='function')extra.push(...qcAddonAliases());
  return extra.filter(cmd=>cmd.toLowerCase().startsWith(raw.toLowerCase()));
 }
 const start=words.slice(0,-1).join(' ')+' ',match=choices=>choices.filter(item=>item.startsWith(slot.toLowerCase())).map(item=>start+item);
 const mode=Object.hasOwn(QCCommandSyntax.modes,words[1]?.toLowerCase());
 const playerSlot=['give','clear','enchant','spawnpoint'].includes(head)&&words.length===2||
  head==='tp'&&(words.length===2||words.length===3&&qcLooksLikePlayerTarget(words[1]))||
  head==='gamemode'&&words.length===3&&mode||head==='effect'&&words.length===3&&['give','clear'].includes(words[1]);
 if(playerSlot){
  const targets=qcPlayerCommandChoices(slot).map(v=>start+v);
  if(targets.length&&(slot.startsWith('@')||!['give','effect'].includes(head)))return targets;
  if(targets.length&&head==='give')return [...targets,...match(['stone','dirt','oak_planks','glass'])];
  if(targets.length&&head==='effect')return [...targets,...match(Object.keys(QC_EFFECTS))];
 }
 if((head==='op'||head==='unop')&&words.length===2&&qc15Room?.host)return qc15Roster.filter(p=>p.id!==qc15Room.id&&p.ready&&p.nick.toLowerCase().startsWith(slot.toLowerCase())).map(p=>start+p.nick);
 if(head==='tick'){
  if(words.length===2)return match(['freeze','unfreeze','query','rate']);
  if(words.length===3&&words[1]==='rate')return match(['1','5','10','20','40','60','100']);
 }
 if(head==='time'){
  if(words.length===2)return match(['set','add','query']);
  if(words.length===3&&words[1]==='query')return match(['day','daytime','gametime','night','noon','midnight']);
  if(words.length===3&&words[1]==='add')return match(['100','1000','6000','12000']);
 }
 if(head==='effect'&&words.length===2)return match(['give','clear']);
 if(head==='effect'&&words[1]==='give'){
  if(words.length===3)return match(['@s',...Object.keys(QC_EFFECTS)]);
  if(words.length===4&&qcLooksLikePlayerTarget(words[2]))return match(Object.keys(QC_EFFECTS));
 }
 if(head==='gamemode'&&words.length===2)return match(['survival','creative','adventure','spectator']);
 if(head==='gamerule'&&words.length===2)return ['pvp','commandBlockOutput'].filter(k=>k.toLowerCase().startsWith(slot.toLowerCase())).map(k=>start+k);
 if(head==='gamerule'&&['pvp','commandblockoutput'].includes(words[1]?.toLowerCase()))return match(['true','false']);
 if((head==='fill'&&words.length>=2&&words.length<=8)||(head==='setblock'&&words.length>=2&&words.length<=5)){
  const at=head==='fill'?8:5;
  if(words.length<at)return match(['~','~1','~-1','0']);
  const names=['air','stone','dirt','grass_block','oak_planks','glass'];return match(names);
 }
 if(head==='give'&&words.length<=3&&slot.length){
  const query=foldItemName(slot),options=[];
  for(const [id,name] of Object.entries(I18N.en.items)){
   if(!name||!validItem(+id))continue;
   const clean=foldItemName(name).replaceAll(' ','_');
   if(clean.replaceAll('_',' ').startsWith(query))options.push(clean);
   if(options.length>=12)break;
  }
  return [...new Set(options)].map(item=>start+item);
 }
 if(head==='teleport'||head==='tp'&&alias==='/teleport')return qcClearCompletions('/tp'+raw.slice(alias.length)).map(cmd=>cmd.replace(/^\/tp/,'/teleport'));
 return [];
}

let qcCommandPlayerSpawn=null,qcCommandAge=0,qcCommandDay=0;
function qcCommandSafeStored(value){
 if(!Array.isArray(value)||value.length!==3||!value.every(Number.isFinite))return null;
 const [x,y,z]=value;
 return x>=.3&&x<=N-.3&&z>=.3&&z<=N-.3&&y>=MIN_Y&&y<=H+79?value.slice():null;
}
function qcCommandWorldAge(dt,before,after){
 qcCommandAge+=Math.max(0,dt)*20;
 if(after<before)qcCommandDay++;
}
function qcTimeCommandNext(args){
 const [action,value]=args,preset=QC_TIME_PRESETS.get(value);
 if(action==='query'&&args.length===2){
  const labels={day:qcCommandDay,daytime:qcWorldTick(),gametime:Math.floor(qcCommandAge),
   night:isNight?1:0,noon:6000,midnight:18000};
  if(Object.hasOwn(labels,value)){qcCBReport(true);addChat(value+' = '+labels[value]);return}
 }
 const n=preset??(/^\d+$/u.test(value||'')?Number(value):NaN);
 if(args.length!==2||!['set','add'].includes(action)||!Number.isSafeInteger(n)||n<0||n>1000000000){
  addChat('/time set <time> | /time add <ticks> | /time query day|daytime|gametime');return;
 }
 const absolute=(action==='add'?qcWorldTick():0)+n;
 if(action==='add')qcCommandDay+=Math.floor(absolute/QC_DAY_TICKS);
 else if(n>=QC_DAY_TICKS)qcCommandDay=Math.floor(n/QC_DAY_TICKS);
 worldTime=(absolute%QC_DAY_TICKS)*QC_DAY_TIME/QC_DAY_TICKS;
 if(qcDimName==='overworld'){isNight=qcWorldIsNight(worldTime);weatherVisualReady=false;updateEnvironment(0);}
 dirty=true;save();qcCBReport(true);addChat(qcDebugText('Time')+': '+qcWorldTick());
}
