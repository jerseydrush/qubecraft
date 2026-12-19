'use strict';
let qcAdventure=false;
let qcCustomWorldSpawn=null;
const qcCommandJobs=[];
const qcCommandAudit=[];
const QC_COMMAND_FILL_MAX=4096;
const qcCurrentMode=()=>qcAdventure?'adventure':gameMode;
function qcCommandSay(en,ru){addChat(qc13Text(en,ru,en,en))}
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
 if(!Number.isSafeInteger(id)||block&&(!Object.hasOwn(T,id)||id===LAVA_FLOW)||!block&&!validItem(id))return null;
 return id;
}
function qcCommandPosition(args,block=true,origin){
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
 if(task.index>=task.length){qcCommandJobs.shift();save();qcCommandSay('Blocks changed: '+task.changed,'Изменено блоков: '+task.changed)}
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
 if(!area){qcCommandSay('Fill size limit: '+QC_COMMAND_FILL_MAX,'Лимит /fill: '+QC_COMMAND_FILL_MAX+' блоков');return}
 if(!fill){if(mode==='keep'&&get(...a))return;setBlock(...a,id);save();qcCommandSay('Block updated.','Блок обновлён.');return}
 if(qcCommandJobs.length>=2){qcCommandSay('Wait for the current fill to finish.','Подожди завершения предыдущего /fill.');return}
 qcCommandJobs.push({...area,id,filter,index:0,changed:0,world:data});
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
 else if(target){target.sp=safePoint;qc15SendInventory(target.netId,target)}
 else {P.spawn=safePoint;qcCommandPlayerSpawn=safePoint.slice();}
 dirty=true;save();addChat((globalSpawn?'World spawn: ':'Spawn point: ')+safePoint.map(v=>Math.floor(v)).join(' '));
}
function qcModernCommand(entry){
 const {head,tokens,body}=entry;
 if(head==='op'||head==='unop'){
  if(tokens.length!==1){addChat('/'+head+' <nickname>');return true;}
  const grant=head==='op',result=qc15SetOperator(tokens[0],grant);
  if(result===true||result==='ok'||result?.ok)qcCommandSay((grant?'Operator granted: ':'Operator removed: ')+tokens[0],(grant?'Права оператора выданы: ':'Права оператора отозваны: ')+tokens[0]);
  else if(result==='host'||result?.reason==='host')qcCommandSay('Only the room host can manage operators.','Только хост может управлять операторами.');
  else if(result==='disabled'||result?.reason==='disabled')qcCommandSay('Enable cheats in the Multiplayer menu first.','Сначала включи читы в меню мультиплеера.');
  else qcCommandSay('No unique online guest with that nickname.','Гость с таким ником не найден или ник неоднозначен.');
  return true;
 }
 if(typeof qcAddonCommand==='function'&&head.includes(':'))return qcAddonCommand(entry.raw);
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
  const args=tokens.slice();if(args[0]?.toLowerCase()==='@s')args.shift();
  const id=qcCommandItem(args[0]),count=args[1]===undefined?1:Number(args[1]);
  if(id===null||args.length>2||!Number.isInteger(count)||count<1||count>2304||qcCreativeOnly(id)&&gameMode!=='creative'){addChat('/give [@s] <item> [count]');return true}
  const got=giveToHotbar(id,count,undefined,false);dirty=true;save();
  addChat(got?'+'+got+' × '+qcClearName(id):qc13Text('Inventory full','Инвентарь заполнен','Інвентар заповнений','Inventario lleno'));return true;
 }
 if(head==='help'){
  addChat(qc13Text('Commands: /tp (/teleport), /setworldspawn, /spawnpoint, /gamerule, /time set|add|query, /weather, /give, /clear, /summon, /kill, /effect give|clear, /gamemode, /setblock, /fill, /difficulty, /list, /seed, /say, /me. Room host: /op and /unop.',
  'Команды: /tp (/teleport), /setworldspawn, /spawnpoint, /gamerule, /time set|add|query, /weather, /give, /clear, /summon, /kill, /effect give|clear, /gamemode, /setblock, /fill, /difficulty, /list, /seed, /say, /me. Для хоста: /op и /unop.'));
  return true;
 }
 return false;
}
function qcExtraCommandChoices(raw){
 const words=raw.trimStart().split(/ +/),alias=words[0]?.toLowerCase();
 const slot=words.at(-1)||'',head=QCCommandSyntax.aliases[alias?.slice(1)]||alias?.slice(1);
 if(words.length===1){
  const extra=['/teleport','/setworldspawn','/spawnpoint','/setblock','/fill','/list','/say','/me','/op','/unop'];
  if(typeof qcAddonAliases==='function')extra.push(...qcAddonAliases());
  return extra.filter(cmd=>cmd.toLowerCase().startsWith(raw.toLowerCase()));
 }
 const start=words.slice(0,-1).join(' ')+' ',match=choices=>choices.filter(item=>item.startsWith(slot.toLowerCase())).map(item=>start+item);
 if((head==='op'||head==='unop')&&words.length===2&&qc15Room?.host)return qc15Roster.filter(p=>p.id!==qc15Room.id&&p.ready&&p.nick.toLowerCase().startsWith(slot.toLowerCase())).map(p=>start+p.nick);
 if(head==='time'){
  if(words.length===2)return match(['set','add','query']);
  if(words.length===3&&words[1]==='query')return match(['day','daytime','gametime','night','noon','midnight']);
  if(words.length===3&&words[1]==='add')return match(['100','1000','6000','12000']);
 }
 if(head==='effect'&&words.length===2)return match(['give','clear']);
 if(head==='effect'&&words[1]==='give'){
  if(words.length===3)return match(['@s',...Object.keys(QC_EFFECTS)]);
  if(words.length===4&&words[2]==='@s')return match(Object.keys(QC_EFFECTS));
 }
 if(head==='gamemode'&&words.length===2)return match(['survival','creative','adventure','spectator']);
 if(head==='gamerule'&&words.length===2&&'pvp'.startsWith(slot.toLowerCase()))return [start+'pvp'];
 if(head==='gamerule'&&words[1]==='pvp')return match(['true','false']);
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
  if(Object.hasOwn(labels,value)){addChat(value+' = '+labels[value]);return}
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
 dirty=true;save();addChat('Time: '+qcWorldTick());
}
