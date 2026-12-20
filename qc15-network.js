/* Qubecraft 1.5: local world slots and host-authoritative network sessions. */
'use strict';
const QC15_PROTOCOL='1.5',QC15_SLOTS='qc_world_slots_v1';
const qc15SlotKey=id=>id==='legacy'?'qc_world':'qc_world_slot_'+id;
const qc15SlotDirectory=load(QC15_SLOTS);
let qc15Slots=(Array.isArray(qc15SlotDirectory)?qc15SlotDirectory:[]).filter(r=>r&&typeof r.id==='string'&&/^(legacy|[a-z0-9-]{8,64})$/.test(r.id)&&typeof r.name==='string');
if(load('qc_world')&&!qc15Slots.some(r=>r.id==='legacy'))qc15Slots.unshift({id:'legacy',name:'',open:false});
let qc15Slot=qc15Slots.find(r=>r.id===load('qc_world_current_v1'))?.id||qc15Slots[0]?.id||null,qc15LoadedSlot=null;
const qc15NewId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);
const qc15Text=(en,ru,uk=en,es=en)=>qc13Text(en,ru,uk,es);
const qc15WorldName=r=>r?.name||qc15Text('Saved world','Сохранённый мир','Збережений світ','Mundo guardado');
const qc15SlotRow=()=>qc15Slots.find(r=>r.id===qc15Slot);
function qc15PersistSlots(){if(!store(QC15_SLOTS,qc15Slots))return false;store('qc_world_current_v1',qc15Slot);return true}
function qc15LoadSlot(){return qc15Slot&&load(qc15SlotKey(qc15Slot))}
function qc15StoreSlot(){
 if(qc15Guest()||qc15Acting||qc15Room?.awaitingDisk||qc15Room?.restoringDisk)return true;
 if(!qc15Slot){qc15Slot=qc15NewId();qc15Slots.unshift({id:qc15Slot,name:'',open:false});}
 const payload=worldPayload();
 if(qc15Room?.host)payload.qc15Players=qc15ArchivePlayers(qc15Room);
 else if(qc15RoomArchive)payload.qc15Players=qc15RoomArchive;
 if(!store(qc15SlotKey(qc15Slot),payload))return false;
 qc15LoadedSlot=qc15Slot;const row=qc15SlotRow();if(row)row.meta=qcWorldMetadata(payload);
 qcWorldMetaCache.delete(qc15Slot);return qc15PersistSlots();
}
function qc15NewSlot(name,open){
 const previous=qc15Slot,id=qc15NewId();qc15Slot=id;qc15Slots.unshift({id,name:name.trim().slice(0,48),open});
 return ()=>{qc15Slots=qc15Slots.filter(r=>r.id!==id);qc15Slot=previous};
}
function qc15PickSlot(id){
 if(qc15Room||qcWorldLoading)return false;
 if(worldLoaded&&!save())return false;
 qc15Slot=id;
 if(qc15LoadedSlot!==id){worldLoaded=false;qc15RoomArchive=null}
 qc15PersistSlots();qc15WorldList();return true;
}
let qc15Room=null,qc15RoomArchive=null,qc15Acting=null,qc15Applying=false,qc15ApplyingSnapshot=false,qc15ReturnWorld=null;
let qc15Roster=[],qc15TableVisible=false,qc15LastLan=null,qc15Mode='relay',qc15DropSerial=0;
const qc15Avatars=new Map(),qc15ActorModels=new Map(),qc15MobIds=new WeakMap();
const qc15Guest=()=>!!qc15Room&&!qc15Room.host;
const qc15Remote=()=>!!qc15Acting;
const qc15SessionKey=r=>'qc15_resume:'+(r.host?'host:'+qc15Slot:r.code)+':'+r.url+':'+r.nick.toLowerCase();
const qc15ResumeRead=r=>safe(()=>JSON.parse(sessionStorage.getItem(qc15SessionKey(r))));
function qc15ResumeStore(r){safe(()=>sessionStorage.setItem(qc15SessionKey(r),JSON.stringify({token:r.token,code:r.code})))}
const qc15Send=(m,r=qc15Room)=>{
 if(r?.ws?.readyState!==WebSocket.OPEN||r.ws.bufferedAmount>8*1024*1024)return false;
 r.ws.send(JSON.stringify(m));return true;
};
function qc15Make(tag,parent,label){
 const el=document.createElement(tag);if(label)el.textContent=label;
 if(parent)parent.append(el);return el;
}
const qc15I18n=[];
function qc15Label(el,en,ru,uk,es){qc15I18n.push([el,en,ru,uk,es]);el.textContent=qc15Text(en,ru,uk,es);return el}
function qc15Button(parent,en,ru,fn){
 const b=qc15Label(qc15Make('button',parent),en,ru);b.type='button';b.onclick=fn;return b;
}
const qc15Net=qc15Make('div',document.body);qc15Net.id='qc15-network';qc15Net.className='screen hide';
const qc15Panel=qc15Make('div',qc15Net);qc15Panel.className='panel';qc15Panel.setAttribute('role','dialog');
qc15Label(qc15Make('h2',qc15Panel),'Multiplayer','Сетевая игра');
const qc15ProfileButton=qc15Button(qc15Panel,'Player','Игрок',()=>qcProfileOpen(qc15Net));
const qc15QuickHint=qc15Make('p',qc15Panel);qc15QuickHint.className='note';
const qc15Advanced=qc15Make('details',qc15Panel);qc15Advanced.className='qc-online-advanced';
qc15Label(qc15Make('summary',qc15Advanced),'Server settings / LAN','Адрес сервера / LAN','Адреса сервера / LAN','Dirección / LAN');
const qc15Modes=qc15Make('div',qc15Advanced);qc15Modes.className='qc15-row';
const qc15LAN=qc15Button(qc15Modes,'Direct IP / LAN','Прямой IP / LAN',()=>qc15SetMode('lan'));
const qc15Relay=qc15Button(qc15Modes,'Room code / Relay','Код комнаты / Relay',()=>qc15SetMode('relay'));
const qc15PrivateButton=qc15Button(qc15Modes,'Custom server','Свой сервер',()=>qc15SetMode('private'));
function qc15Input(root,en,ru,value,max){
 const line=qc15Make('label',root);qc15Label(qc15Make('span',line),en,ru);
 const input=qc15Make('input',line);input.value=value||'';input.maxLength=max;input.autocomplete='off';return input;
}
const qc15Nick=qc15Input(qc15Advanced,'Nickname','Ник',qcProfileName(),24);qc15Nick.closest('label').hidden=true;
const qc15DirectBlock=qc15Make('div',qc15Advanced),qc15RelayBlock=qc15Make('div',qc15Advanced);
const qc15Direct=qc15Input(qc15DirectBlock,'Address','Адрес',location.protocol==='http:'?location.host:'',250);
qc15Direct.placeholder='192.168.1.10:3000';
const qc15Code=qc15Input(qc15Panel,'Room code','Код комнаты','',6);qc15Code.autocapitalize='characters';qc15Code.spellcheck=false;qc15Code.placeholder='ABC234';
const qc15RelayUrl=qc15Input(qc15RelayBlock,'Relay address','Адрес релея',load('qc15_relay'),250);qc15RelayUrl.placeholder='wss://relay.example.com/ws';
qc15Advanced.before(qc15Code.closest('label'));
const qc15PrivateBlock=qc15Make('div',qc15Advanced);qc15PrivateBlock.id='qc15-private';
const qc15PrivateUrl=qc15Input(qc15PrivateBlock,'Server address','Адрес сервера',load('qc15_custom_server'),250);
qc15PrivateUrl.placeholder='wss://server.example/ws';qc15PrivateUrl.spellcheck=false;qc15PrivateUrl.autocapitalize='none';
const qc15AuthBlock=qc15Make('div',qc15Panel);
const qc15Auth=qc15Input(qc15AuthBlock,'Room key (optional)','Ключ комнаты (необязательно)','',1024);qc15Auth.type='password';qc15Auth.autocomplete='new-password';
qc15Label(qc15Make('p',qc15PrivateBlock),'Use a room code if the server has several worlds.','Если на сервере несколько миров, введи код комнаты.');
const qc15Presets=qc15Make('div',qc15PrivateBlock);qc15Presets.className='qc15-row';
qc15Button(qc15Presets,'Common relay','Общий релей',qc15CommonRelay);
qc15Button(qc15Presets,'Server info','Информация о сервере',qc15CheckServer);
const qc15ServerHistory=qc15Make('div',qc15PrivateBlock);qc15ServerHistory.className='qc15-results';
const qc15ServerInfo=qc15Make('p',qc15PrivateBlock);qc15ServerInfo.className='note';qc15ServerInfo.setAttribute('role','status');
qc15PrivateUrl.oninput=()=>{qc15InfoAttempt++;qc15ServerInfo.textContent=qc15BlockedSocket(qc15PrivateUrl.value)?qc15MixedContentHelp():''};
qc15Button(qc15DirectBlock,'Find LAN worlds','Найти миры в LAN',qc15Discover);
const qc15Results=qc15Make('div',qc15DirectBlock);qc15Results.className='qc15-results';
const qc15CheatsLabel=qc15Make('label',qc15Panel);
qc15CheatsLabel.className='qc15-row qc15-cheats-toggle';
const qc15CheatsCheck=qc15Make('input',qc15CheatsLabel);qc15CheatsCheck.type='checkbox';qc15CheatsCheck.id='qc15-room-cheats';
qc15Label(qc15Make('span',qc15CheatsLabel),'Allow cheats (host setting)','Разрешить читы (настройка хоста)','Дозволити чити (налаштування хоста)','Permitir trucos (ajuste del anfitrión)');
let qc15NextHostCheats=null;
function qc15SyncCheatsControl(){
 qc15CheatsLabel.hidden=!!qc15Room&&!qc15Room.host;
 qc15CheatsCheck.disabled=qcWorldLoading||worldLoaded&&qcHardcore;
 const slotWorld=worldLoaded?null:qc15LoadSlot();
 const base=worldLoaded?worldConfig.allowCheats!==false:!!slotWorld&&slotWorld.worldConfig?.allowCheats!==false;
 qc15CheatsCheck.checked=!qc15CheatsCheck.disabled&&(qc15NextHostCheats??base);
}
qc15CheatsCheck.onchange=()=>{
 if(qc15Guest()||qcWorldLoading||worldLoaded&&qcHardcore){qc15SyncCheatsControl();return;}
 const enabled=qc15CheatsCheck.checked;
 if(!worldLoaded){qc15NextHostCheats=enabled;return;}
 const previous=worldConfig.allowCheats;
 worldConfig.allowCheats=enabled;dirty=true;
 if(!save()){
  worldConfig.allowCheats=previous;qc15Status.textContent=tr().saveFail;qc15SyncCheatsControl();return;
 }
 qc15Status.textContent=qc15Text(enabled?'Cheats enabled. Use /op nickname to give a guest command permissions.':'Cheats disabled for everyone.',
  enabled?'Читы включены. /op ник выдаёт гостю права на команды.':'Читы отключены для всех.',
  enabled?'Чити ввімкнено. /op нік надає гостю права на команди.':'Чити вимкнено для всіх.',
  enabled?'Trucos activados. /op nombre concede permisos.':'Trucos desactivados para todos.');
 if(qc15Room?.host&&typeof qc15NotifyPermissions==='function')qc15NotifyPermissions();
};
const qc15Controls=qc15Make('div',qc15Panel);qc15Controls.className='qc15-row';
const qc15HostButton=qc15Button(qc15Controls,'Create room','Создать комнату',()=>qc15ConnectUI(true));
const qc15Join=qc15Button(qc15Controls,'Join','Войти',()=>qc15ConnectUI(false));
const qc15Copy=qc15Button(qc15Controls,'Copy address / invite','Копировать приглашение',qc15CopyInvite);
const qc15Leave=qc15Button(qc15Controls,'Leave room','Покинуть комнату',()=>qc15Close(true));
qc15Button(qc15Controls,'Back','Назад',qc15HideNet);
const qc15Status=qc15Make('p',qc15Panel);qc15Status.className='note';qc15Status.setAttribute('role','status');
const qc15NetButton=qc15Button($('menu').querySelector('.panel'),'Multiplayer','Мультиплеер',()=>qc15ShowNet({preset:true}));
qc15NetButton.id='qc15-multiplayer-menu';
$('worlds-btn').insertAdjacentElement('afterend',qc15NetButton);
const qc15Tab=qc15Make('div',$('hud'));qc15Tab.id='qc15-tab';qc15Tab.hidden=true;
const qc15TabButton=$('qc-players-button');qc15TabButton.onclick=()=>qc15ShowTab(!qc15TableVisible);
const qc15NetBanner=qc15Make('div',$('hud'));qc15NetBanner.id='qc15-net-banner';qc15NetBanner.hidden=true;qc15NetBanner.setAttribute('role','status');
function qc15Translate(){
 for(const [el,...words] of qc15I18n)el.textContent=qc15Text(...words);
 qcWorldMenuTranslate();qc15RenderTab();qcProfileTranslate();qc15UpdateQuickHint();
}
let qc15SameOriginRelay=false,qc15RelayProbe=null;
const qc15OfficialValue=()=>globalThis.QC_OFFICIAL_RELAY||document.querySelector('meta[name=qc-official-relay]')?.content||'';
function qc15ConfiguredAddress(){
 const value=qc15OfficialValue();
 if(value==='/ws')return qc15SameOriginRelay||location.hostname.endsWith('.pages.dev')?qc15Address(location.origin,false):null;
 return typeof value==='string'?qc15Address(value.trim(),false):null;
}
function qc15ProbePagesRelay(){
 if(qc15OfficialValue()!=='/ws'||!['http:','https:'].includes(location.protocol)||qc15ConfiguredAddress()||
  location.hostname.endsWith('.github.io'))return Promise.resolve(qc15ConfiguredAddress());
 return qc15RelayProbe??=(async()=>{
  const controller=typeof AbortController==='function'?new AbortController():null;
  const timer=controller&&setTimeout(()=>controller.abort(),1800);
  try{
   const response=await fetch('/ws',{method:'HEAD',cache:'no-store',signal:controller?.signal});
   qc15SameOriginRelay=response.status===204&&response.headers.get('X-Qubecraft-Relay')==='pages';
  }catch{}finally{clearTimeout(timer)}
  return qc15ConfiguredAddress();
 })();
}
function qc15UpdateQuickHint(){
 const endpoint=qc15ConfiguredAddress();
 qc15QuickHint.textContent=qc15Room?.code?qc15Text('Room code: ','Код комнаты: ')+qc15Room.code:endpoint&&qc15Mode==='relay'?qc15Text('Create a room and share its code or invite link.','Создай комнату и отправь код или ссылку другу.'):qc15Mode==='lan'?qc15Text('Play on the same network or VPN.','Игра в одной сети или через VPN.'):qc15Mode==='private'?qc15Text('Enter your server address to create or join a room.','Укажи адрес своего сервера, чтобы создать комнату или войти.'):qc15Text('No common relay configured. You can enter your server address below.','Общий релей ещё не настроен. Свой адрес можно указать ниже.');
}
function qc15SetMode(mode){
 qc15Mode=mode;qc15DirectBlock.hidden=mode!=='lan';qc15RelayBlock.hidden=mode!=='relay';
 qc15PrivateBlock.hidden=mode!=='private';
 qc15PrivateButton.setAttribute('aria-pressed',String(mode==='private'));
 if(mode==='private'){qc15PaintServerHistory();qc15PrivateUrl.oninput()}
 qc15LAN.setAttribute('aria-pressed',String(mode==='lan'));qc15Relay.setAttribute('aria-pressed',String(mode==='relay'));qc15UpdateQuickHint();
 if(mode==='lan'&&!qc15Net.classList.contains('hide'))qc15Discover();
}
function qc15ShowNet({preset=false}={}){
 const endpoint=qc15ConfiguredAddress();
 if(!qc15Room){
  // On the public site, menu entries always start at the common relay.
  // An explicit invitation or local LAN is not overridden by this preset.
  if(preset){
   qc15Advanced.open=false;
   if(endpoint&&(location.protocol==='https:'||endpoint.http===location.origin)){
    qc15RelayUrl.value=endpoint.ws;qc15SetMode('relay');
   }else if(location.protocol==='http:'){
    qc15SetMode('lan');qc15Advanced.open=true;
   }else{
    qc15SetMode('relay');qc15Advanced.open=true;
   }
  }
  if(qc15Mode==='relay'&&endpoint&&!qc15RelayUrl.value)qc15RelayUrl.value=endpoint.ws;
 }
 qc15Code.closest('label').hidden=!!qc15Room;qc15SyncCheatsControl();
 qc15Nick.value=qcProfileName();
 $('menu').classList.add('hide');qc15Net.classList.remove('hide');qc15Status.textContent=qc15Room?.code||'';
 qc15HostButton.disabled=qc15Join.disabled=!!qc15Room;qc15Leave.hidden=qc15Copy.hidden=!qc15Room;qc15Translate();
 if(qc15Mode==='private')qc15PaintServerHistory();
 if(!endpoint&&!qc15Room){
  const startingMode=qc15Mode,startingValue=qc15RelayUrl.value;
  void qc15ProbePagesRelay().then(address=>{
   if(!address||qc15Room||qc15Net.classList.contains('hide')||qc15Mode!==startingMode||qc15RelayUrl.value!==startingValue)return;
   if(preset||qc15Mode==='relay'&&!startingValue){qc15RelayUrl.value=address.ws;qc15SetMode('relay');if(preset)qc15Advanced.open=false}
  });
 }
}
function qc15HideNet(){qc15Net.classList.add('hide');$('menu').classList.remove('hide')}
const qc15LanHelp=()=>qc15Text('LAN requires the local Qubecraft server. Open its address in this browser.','Для LAN открой в браузере адрес локального сервера Qubecraft.');
const qc15NetError=()=>qc15Text('No connection. Check the server, address and network.','Нет связи. Проверь сервер, адрес и сеть.');
async function qc15Discover(){
 qc15Results.replaceChildren();let j;
 const abort=typeof AbortController==='function'?new AbortController():null;
 const timer=abort&&setTimeout(()=>abort.abort(),2500);
 try{const res=await fetch('/api/network',{cache:'no-store',signal:abort?.signal});if(res.ok)j=await res.json()}catch{}finally{clearTimeout(timer)}
 if(!j?.addresses){
  qc15Results.textContent=qc15LanHelp()+' ';
  const a=qc15Make('a',qc15Results,'localhost:3000');a.href='http://localhost:3000/';a.target='_blank';a.rel='noopener';return;
 }
 qc15LastLan=j;
 const preferred=j.addresses.find(a=>a.kind==='local'&&!a.address.startsWith('169.254.'));
 if(preferred&&['localhost','127.0.0.1'].includes(location.hostname)&&qc15Direct.value===location.host)qc15Direct.value=preferred.address+':'+j.port;
 for(const a of j.addresses){
  const b=qc15Make('button',qc15Results,a.kind+' · '+a.name+' · '+a.address+':'+j.port);b.type='button';
  b.onclick=()=>{qc15Direct.value=a.address+':'+j.port;if(qc15Room)qc15CopyInvite()};
 }
 for(const a of [...(j.rooms||[]).map(r=>({...r,address:location.hostname,port:j.port})),...(j.peers||[])]){
  const b=qc15Make('button',qc15Results,a.name+' · '+a.address+':'+a.port);b.type='button';
  b.onclick=()=>{qc15Direct.value=a.address+':'+a.port;qc15Code.value=a.code};
 }
 if(!j.rooms?.length&&!j.peers?.length)qc15Make('p',qc15Results,qc15Text('No LAN rooms found.','Миры в LAN не найдены.'));
}
const QC15_SERVER_HISTORY='qc15_servers_v1';
const qc15MixedContentHelp=()=>qc15Text('This HTTPS page cannot open ws://. Use WSS through a TLS reverse proxy, Cloudflare Tunnel or ngrok. For LAN, open the local HTTP page.','Эта HTTPS-страница не может открыть ws://. Используй WSS через HTTPS-прокси, Cloudflare Tunnel или ngrok. Для LAN открой локальную HTTP-страницу.');
const qc15BlockedSocket=(value,protocol=location.protocol)=>protocol==='https:'&&/^(?:ws|http):\/\//i.test(value.trim());
function qc15History(){
 const entries=load(QC15_SERVER_HISTORY);if(!Array.isArray(entries))return [];
 return entries.filter(x=>x&&typeof x.url==='string'&&qc15Address(x.url,false)).slice(0,8);
}
function qc15RememberServer(r){
 if(!r.custom)return;
 const entries=qc15History().filter(x=>x.url!==r.url);
 store(QC15_SERVER_HISTORY,[{url:r.url,lastUsed:Date.now()},...entries].slice(0,8));
 store('qc15_custom_server',r.url);qc15PaintServerHistory();
}
function qc15PaintServerHistory(){
 qc15ServerHistory.replaceChildren();
 const rows=qc15History();if(!rows.length)return;
 qc15Make('p',qc15ServerHistory,qc15Text('Recent servers','Недавние серверы'));
 for(const {url} of rows){
  const b=qc15Make('button',qc15ServerHistory,url);b.type='button';b.onclick=()=>{qc15PrivateUrl.value=url;qc15PrivateUrl.oninput()};
 }
}
function qc15CommonRelay(){
 const address=qc15ConfiguredAddress();
 if(!address){qc15ServerInfo.textContent=qc15Text('No common relay is configured for this build. Enter a server address.','В этой сборке общий релей не настроен. Введи адрес сервера.');return;}
 qc15PrivateUrl.value=address.ws;qc15PrivateUrl.oninput();
}
let qc15InfoAttempt=0;
async function qc15MetadataJson(response){
 const maxBytes=16384,declared=Number(response.headers.get('content-length'));
 if(declared>maxBytes)return null;
 if(!response.body?.getReader||typeof TextDecoder!=='function'){
  const body=await response.text();return body.length<=maxBytes?JSON.parse(body):null;
 }
 const reader=response.body.getReader(),decoder=new TextDecoder();let text='',size=0;
 try{
  while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>maxBytes){await reader.cancel();return null;}text+=decoder.decode(chunk.value,{stream:true});}
  return JSON.parse(text+decoder.decode());
 }finally{reader.releaseLock()}
}
async function qc15ReadServerInfo(addr){
 const abort=typeof AbortController==='function'?new AbortController():null;
 const timer=abort&&setTimeout(()=>abort.abort(),4000);
 try{
  const res=await fetch(addr.http+'/info',{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:abort?.signal});
  if(!res.ok)return null;const info=await qc15MetadataJson(res);
  if(!info||typeof info.name!=='string'||typeof info.version!=='string'||!Number.isInteger(info.online)||info.online<0)return null;
  return info;
 }catch{return null}finally{clearTimeout(timer)}
}
async function qc15CheckServer(){
 const value=qc15PrivateUrl.value.trim(),current=++qc15InfoAttempt;
 if(qc15BlockedSocket(value)){qc15ServerInfo.textContent=qc15MixedContentHelp();return;}
 const addr=qc15Address(value,false);if(!addr){qc15ServerInfo.textContent=qc15Text('Enter a server address.','Укажи адрес сервера.');return;}
 qc15ServerInfo.textContent=qc15Text('Checking server…','Проверка сервера…');
 const info=await qc15ReadServerInfo(addr);
 if(current!==qc15InfoAttempt||value!==qc15PrivateUrl.value.trim())return;
 qc15ServerInfo.textContent=info?info.name.slice(0,80)+' · v'+info.version.slice(0,16)+' · '+qc15Text('Online: ','В сети: ')+info.online+(info.requiresPassword?' · '+qc15Text('Key required','Нужен ключ'):'')+(Number.isSafeInteger(info.worldSeed)?' · '+qc15Text('Seed for new worlds: ','Сид для новых миров: ')+info.worldSeed:''):qc15Text('Server metadata unavailable. You can still try to connect.','Сведения о сервере недоступны. Можно попробовать подключиться.');
}
async function qc15OpenHostWorld(custom,addr){
 if(worldLoaded)return true;
 if(qc15LoadSlot())return qcEnterWorld([false],null);
 if(!custom)return false;
 qc15Status.textContent=qc15Text('Checking server…','Проверка сервера…');
 const info=await qc15ReadServerInfo(addr);
 if(!info?.persistent||info.version!==QC15_PROTOCOL||!Number.isSafeInteger(info.worldSeed)||info.worldSeed<1||info.worldSeed>2147483646||qc15Room||qcWorldLoading)return false;
 const title=info.name.trim().slice(0,48)||qc15Text('Server world','Мир сервера');
 const rollback=qc15NewSlot(title,true);
 // Bootstrap a dedicated server without changing its legacy defaults or disk settings.
 if(await qcEnterWorld([true,null,info.worldSeed,'survival',{type:'normal',structures:true,biome:'Plains',difficulty:'normal'},DEFAULT_RULES],'overworld'))return true;
 rollback();return false;
}
function qc15Address(value,lan){
 try{
  if(!value)return null;
  const u=new URL(/^[a-z]+:\/\//i.test(value)?value:(lan?'http://':'wss://')+value);
  if(u.username||u.password||!['http:','https:','ws:','wss:'].includes(u.protocol))return null;
  const secure=u.protocol==='https:'||u.protocol==='wss:';
  if(!lan&&!secure&&location.protocol==='https:')return null;
  return {http:(secure?'https:':'http:')+'//'+u.host,ws:(secure?'wss:':'ws:')+'//'+u.host+'/ws'};
 }catch{return null}
}
function qc15Invite(code,http,ws,custom=false){
 const u=new URL(http||location.href);u.hash=new URLSearchParams({room:code,...(ws?{relay:ws,...(custom?{server:'1'}:{})}:{lan:'1'})}).toString();return u.href;
}
async function qc15CopyInvite(){
 const r=qc15Room;if(!r?.code)return;
 const value=r.lan?qc15Invite(r.code,qc15Address(qc15Direct.value,true)?.http||location.origin):qc15Invite(r.code,location.href,r.url,r.custom);
 try{await navigator.clipboard.writeText(value);qc15Status.textContent=qc15Text('Copied','Скопировано')}
 catch{
  qc15Status.replaceChildren();const input=qc15Make('input',qc15Status);input.readOnly=true;input.value=value;input.select();
  if(document.execCommand('copy'))qc15Status.textContent=qc15Text('Copied','Скопировано');
 }
}
async function qc15ConnectUI(host){
 if(qc15Room||qcWorldLoading)return;
 const lan=qc15Mode==='lan',custom=qc15Mode==='private',code=host?'':qc15Code.value.trim().toUpperCase();
 const value=(lan?qc15Direct.value||location.host:custom?qc15PrivateUrl.value:qc15RelayUrl.value||qc15ConfiguredAddress()?.ws||'').trim();
 if(!lan&&qc15BlockedSocket(value)){qc15Status.textContent=qc15MixedContentHelp();return;}
 const addr=qc15Address(value,lan);
 if(!addr){qc15Status.textContent=lan?qc15LanHelp():qc15Text('Enter a relay address.','Укажи адрес релея.');return}
 if(lan&&host){if(!qc15LastLan)await qc15Discover();if(!qc15LastLan){qc15Status.textContent=qc15LanHelp();return}}
 if(!host&&((!lan&&!custom)||code)&&!/^[A-HJ-NP-Z2-9]{6}$/.test(code)){qc15Status.textContent=qc15Text('Enter a room code.','Введи код комнаты.');return}
 if(lan&&!host&&addr.http!==location.origin){location.assign(qc15Invite(code,addr.http));return}
 if(host&&!worldLoaded&&!qc15LoadSlot()&&!lan&&!custom&&qc15ConfiguredAddress()?.ws===addr.ws){
  const undo=qc15NewSlot(qc15Text('Online world','Сетевой мир'),true);
  const fresh=await qcEnterWorld([true,null,qcNewSeed(),'survival',{type:'normal',structures:true,biome:'Plains',difficulty:'normal',allowCheats:false}],'overworld');
  if(!fresh)undo();
 }
 if(host&&!await qc15OpenHostWorld(custom,addr)){
  qc15Status.textContent=qc15Text('Open a local world first.','Сначала открой локальный мир.');return;
 }
 const pendingHostCheats=qc15NextHostCheats;
 const priorCheats=worldLoaded?worldConfig.allowCheats:undefined;
 if(host&&worldLoaded&&!qcHardcore&&pendingHostCheats!==null)worldConfig.allowCheats=pendingHostCheats;
 if(worldLoaded&&!save()){
  if(host&&pendingHostCheats!==null)worldConfig.allowCheats=priorCheats;
  qc15Status.textContent=tr().saveFail;return;
 }
 qc15NextHostCheats=null;
 const nick=qcProfileClean(qc15Nick.value)||qcProfileName();qcProfileSave(nick);
 if(!lan&&!custom)store('qc15_relay',addr.ws);
 if(host){const row=qc15SlotRow();if(row){row.open=true;qc15PersistSlots()}}
 else qc15ReturnWorld=worldLoaded?structuredClone({...worldPayload(),qc15Players:qc15RoomArchive}):null;
 const accounts=new Map(Object.entries(qc15RoomArchive||{}));
 qc15Room={host,lan,custom,auth:qc15Auth.value,guestMode:['creative','adventure'].includes(qcCurrentMode())?qcCurrentMode():'survival',url:(lan&&host?qc15Address(location.origin,true).ws:addr.ws),code,nick,ready:false,seq:0,attempt:0,accounts,
  snapshotIds:new Set(),patch:new Map(),poseAt:0,dataAt:0,saveAt:Date.now()+45000,dim:null,counter:0};
 if(host&&qcHardcore){qc15Room=null;qc15Status.textContent=qc15Text('Hardcore worlds are single-player in this version.','Хардкор в этой версии доступен только в одиночном режиме.');return;}
 const resume=qc15ResumeRead(qc15Room);
 if(resume?.code&&typeof resume.token==='string'){qc15Room.token=resume.token;qc15Room.code=resume.code;qc15Room.resumeFresh=true;}
 qc15Auth.value='';qc15Status.textContent=qc15Text('Connecting…','Подключение…');qc15HostButton.disabled=qc15Join.disabled=true;
 qc15Dial(qc15Room);
}
function qc15SetBanner(message=''){qc15NetBanner.textContent=message;qc15NetBanner.hidden=!message}
function qc15Dial(r){
 if(r!==qc15Room)return;let ws;
 try{ws=new WebSocket(r.url)}catch{return qc15Close(false,qc15NetError())}
 r.ws=ws;let verified=false;
 const timeout=setTimeout(()=>{if(!verified&&ws===r.ws){ws.close();if(!r.token&&r===qc15Room)qc15Close(false,qc15NetError())}},8000);
 ws.onopen=()=>qc15Send({type:'hello',version:QC15_PROTOCOL,generatorMax:qcGeneratorForSave(null),...(r.host?{worldGenerator:Math.max(generatorVersion,qcGeneratorForSave(null))}:{}),mode:r.host?'host':'join',resume:r.token,code:r.code,lan:r.lan,...(r.auth?{auth:r.auth}:{}),...(r.custom&&r.host?{disk:true}:{}),...qcAddonHandshake(r),
  nick:r.nick,world:qc15WorldName(qc15SlotRow()),skin:typeof qc15SelectedSkinId==='function'?qc15SelectedSkinId():'explorer'},r);
 ws.onmessage=e=>{
  if(r!==qc15Room||ws!==r.ws||typeof e.data!=='string'||e.data.length>8*1024*1024)return;
  let m;try{m=JSON.parse(e.data)}catch{return}
  if(!m||typeof m!=='object'||Array.isArray(m)||typeof m.type!=='string')return;
  if(m.type==='welcome'){verified=true;clearTimeout(timeout)}
  Promise.resolve(qc15Receive(r,m)).catch(error=>{console.error('Qubecraft network',error);qc15Close(false,qc15NetError())});
 };
 ws.onclose=e=>{
  clearTimeout(timeout);if(r!==qc15Room||ws!==r.ws)return;
  if(e.code===4001){qc15Close(false,qc15Text('Session moved to another tab','Сессия открылась в другой вкладке'));return;}
  if(!r.token)return qc15Close(false,qc15NetError());
  qc15PresenceReset(r);r.ready=false;qc15Roster=[];qc15RenderTab();qc15SetBanner(qc15Text('Reconnecting…','Переподключение…'));
  if(!r.until)r.until=Date.now()+110000;
  if(Date.now()>r.until)return qc15Close(false,qc15Text('Room closed','Комната закрыта'));
  r.retry=setTimeout(()=>qc15Dial(r),Math.min(10000,700*2**r.attempt++));
 };
}
async function qc15Close(send,message=''){
 const r=qc15Room;if(!r){qc15Status.textContent=message;return}
 if(r.host&&(!r.persistent||r.canSave)){if(send&&r.persistent)qc15SaveRoom(r);save();qc15RoomArchive=qc15ArchivePlayers(r)}
 if(send){qc15Send({type:'leave'},r);if(!r.persistent||!r.host)safe(()=>sessionStorage.removeItem(qc15SessionKey(r)))}
 qc15PresenceReset(r);qc15Room=null;qc15CancelSleep();clearTimeout(r.retry);r.ws?.close();qc15Roster=[];qc15ClearRemote();qc15SetBanner();qc15ShowTab(false);
 if(typeof qc15CancelSleep==='function')qc15CancelSleep();
 if(!r.host){
  if(qcChestOpen){qcChestOpen=null;$('qc-chest-panel').classList.add('hide')}
  if(qcInventoryOpen())$('inv').classList.add('hide');
  show(false);const prior=qc15ReturnWorld;qc15ReturnWorld=null;
  if(prior)await qcEnterWorld([false,prior],prior.dimension);else worldLoaded=false;
  panoramaMenu=true;$('to-main').classList.add('hide');$('play').classList.add('hide');$('worlds-btn').classList.remove('hide');
 }
 qc15HostButton.disabled=qc15Join.disabled=false;qc15Copy.hidden=qc15Leave.hidden=true;
 qc15TabButton.classList.add('hide');qc15Code.closest('label').hidden=false;if(!r.host&&message)qc15ShowNet();qc15Status.textContent=message;
}
function qc15RenderTab(){
 qc15Tab.replaceChildren();qc15Make('strong',qc15Tab,qc15Text('Players','Игроки'));
 if(!qc15Roster.length)qc15Make('p',qc15Tab,qc15Text('Nobody online','Никого нет в сети'));
 for(const p of qc15Roster){
  const row=qc15Make('div',qc15Tab);row.className='qc15-player';
  const cv=qc15Make('canvas',row);cv.width=cv.height=24;
  if(typeof qc15DrawSkinHead==='function')qc15DrawSkinHead(cv,p.skin);
  qc15Make('span',row,p.nick);qc15Make('span',row,Math.floor(p.ping||0)+' ms');
 }
}
function qc15ShowTab(on){qc15TableVisible=!!on;qc15Tab.hidden=!on;qc15TabButton.setAttribute('aria-expanded',String(!!on));qc15RenderTab()}
addEventListener('keydown',e=>{
 if(e.code==='Tab'&&playing&&qc15Room&&!qcChatOpen()){e.preventDefault();e.stopImmediatePropagation();qc15ShowTab(true)}
 if(e.code==='Escape'&&!qc15Net.classList.contains('hide')){e.preventDefault();e.stopImmediatePropagation();qc15HideNet()}
},true);
addEventListener('keyup',e=>{if(e.code==='Tab'&&qc15TableVisible&&!touch)qc15ShowTab(false)},true);
addEventListener('blur',()=>qc15ShowTab(false));
qc15SetMode(location.protocol==='http:'?'lan':'relay');
qc15Translate();
const qc15Hash=new URLSearchParams(location.hash.slice(1));
if(qc15Hash.has('room')){
 qc15Code.value=qc15Hash.get('room').slice(0,6);
 if(qc15Hash.get('lan')==='1')qc15SetMode('lan');else if(qc15Hash.get('server')==='1'){qc15SetMode('private');qc15PrivateUrl.value=qc15Hash.get('relay')||'';qc15PrivateUrl.oninput()}
 else {qc15SetMode('relay');qc15RelayUrl.value=qc15Hash.get('relay')||''}
 qc15Advanced.open=qc15Mode!=='relay';
 qc15ShowNet();
}