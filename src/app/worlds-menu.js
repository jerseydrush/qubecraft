/* The slot catalogue is separate from the engine's JSON world payload. */
'use strict';
const qcWorldLabels={
 worldIcon:['World icon','Иконка мира','Значок світу','Icono del mundo'],iconUpload:['Choose image','Выбрать изображение','Вибрати зображення','Elegir imagen'],iconReset:['Reset','Сбросить','Скинути','Restablecer'],
 iconHelp:['PNG or JPEG, up to 4 MB. Cropped to a square.','PNG или JPEG до 4 МБ. Изображение обрезается до квадрата.','PNG або JPEG до 4 МБ. Зображення обрізається до квадрата.','PNG o JPEG de hasta 4 MB. Se recorta en cuadrado.'],
 iconError:['Choose a valid PNG or JPEG up to 4 MB and 4096 pixels per side.','Нужно изображение PNG или JPEG до 4 МБ и 4096 пикселей на сторону.','Потрібне зображення PNG або JPEG до 4 МБ і 4096 пікселів на сторону.','Elige un PNG o JPEG válido de hasta 4 MB y 4096 píxeles por lado.'],
 worlds:['Worlds','Миры','Світи','Mundos'],create:['Create New World','Создать новый мир','Створити новий світ','Crear mundo nuevo'],
 createAction:['Create World','Создать мир','Створити світ','Crear mundo'],edit:['World settings','Настройки мира','Налаштування світу','Ajustes del mundo'],
 save:['Save settings','Сохранить настройки','Зберегти налаштування','Guardar ajustes'],back:['Back','Назад','Назад','Atrás'],
 cancel:['Cancel','Отмена','Скасувати','Cancelar'],import:['Import Backup','Импортировать копию','Імпортувати копію','Importar copia'],
 search:['Search worlds','Поиск миров','Пошук світів','Buscar mundos'],sort:['Sort by','Сортировка','Сортування','Ordenar por'],
 recent:['Last played','Последний вход','Останній вхід','Última partida'],name:['Name','Название','Назва','Nombre'],mode:['Game mode','Режим игры','Режим гри','Modo de juego'],version:['Version','Версия','Версія','Versión'],
 general:['General','Основное','Основне','General'],generation:['World generation','Генерация мира','Генерація світу','Generación'],
 random:['Random','Случайный','Випадковий','Aleatorio'],cheats:['Allow cheats','Разрешить читы','Дозволити чити','Permitir trucos'],
 multiplayer:['Multiplayer','Мультиплеер','Мультиплеєр','Multijugador'],
 adventure:['Adventure','Приключение','Пригода','Aventura'],type:['World type','Тип мира','Тип світу','Tipo de mundo'],biome:['Biome','Биом','Біом','Bioma'],
 normalWorld:['Normal','Обычный','Звичайний','Normal'],flat:['Flat','Плоский','Плаский','Plano'],single:['Single biome','Один биом','Один біом','Un solo bioma'],
 structures:['Generate structures','Генерировать структуры','Генерувати структури','Generar estructuras'],rules:['Game rules','Правила игры','Правила гри','Reglas del juego'],
 keep:['Keep inventory','Сохранять инвентарь','Зберігати інвентар','Conservar inventario'],speed:['Random tick speed','Скорость случайных тиков','Швидкість випадкових тактів','Velocidad de ticks aleatorios'],
 day:['Day/night cycle','Цикл дня и ночи','Цикл дня й ночі','Ciclo día/noche'],weather:['Weather cycle','Смена погоды','Зміна погоди','Ciclo del clima'],
 mob:['Mobs can change blocks','Мобы могут менять блоки','Моби можуть змінювати блоки','Las criaturas pueden cambiar bloques'],
 tnt:['TNT can break blocks','Динамит может ломать блоки','Динаміт може ламати блоки','La dinamita puede romper bloques'],
 fire:['Fire spreads','Огонь распространяется','Вогонь поширюється','El fuego se propaga'],pvp:['Player vs player','Игрок против игрока','Гравець проти гравця','Jugador contra jugador'],
 packs:['Resource packs','Ресурспаки','Пакети ресурсів','Paquetes de recursos'],inherit:['Use the global resource-pack stack','Использовать общий набор ресурспаков','Використовувати спільний набір пакунків','Usar la pila global de recursos'],
 addons:['Data add-ons','Моды данных','Модифікації даних','Complementos de datos'],noPacks:['No resource packs installed.','Нет установленных ресурспаков.','Немає встановлених пакунків ресурсів.','No hay paquetes instalados.'],
 addPack:['Install pack','Установить ресурспак','Встановити пакунок','Instalar paquete'],noAddons:['No data add-ons installed.','Моды данных не установлены.','Модифікації даних не встановлено.','No hay complementos instalados.'],
 missing:['Not installed','Не установлен','Не встановлено','No instalado'],raise:['Move up','Выше','Вище','Subir'],lower:['Move down','Ниже','Нижче','Bajar'],
 play:['Play','Играть','Грати','Jugar'],rename:['Rename','Переименовать','Перейменувати','Renombrar'],copy:['Duplicate','Дублировать','Дублювати','Duplicar'],
 copied:['copy','копия','копія','copia'],export:['Export','Экспортировать','Експортувати','Exportar'],delete:['Delete','Удалить','Видалити','Eliminar'],
 deleteDetail:['This removes the local world. An exported backup is not affected.','Локальный мир будет удалён. Экспортированная копия останется.','Локальний світ буде видалено. Експортована копія залишиться.','Se elimina el mundo local. La copia exportada se conserva.'],
 empty:['No saved worlds yet. Create a world or import a backup.','Пока нет сохранённых миров. Создай мир или импортируй копию.','Збережених світів немає. Створи світ або імпортуй копію.','Todavía no hay mundos. Crea uno o importa una copia.'],
 noResults:['No worlds match your search.','По запросу ничего не найдено.','За запитом нічого не знайдено.','Ningún mundo coincide con la búsqueda.'],
 unreadable:['Could not read save metadata','Не удалось прочитать сохранение','Не вдалося прочитати збереження','No se pudo leer la partida'],
 unknown:['Unknown','Неизвестно','Невідомо','Sin datos'],saved:['Saved','Сохранено','Збережено','Guardado'],imported:['Backup imported as a separate world.','Копия импортирована как отдельный мир.','Копію імпортовано як окремий світ.','Copia importada como un mundo separado.'],
 failed:['Could not save. Check available browser storage.','Не удалось сохранить. Проверь свободное место в браузере.','Не вдалося зберегти. Перевір вільне місце в браузері.','No se pudo guardar. Comprueba el almacenamiento del navegador.'],
 unavailable:['This action requires leaving the multiplayer room first.','Для этого сначала выйди из сетевой комнаты.','Спочатку вийди з мережевої кімнати.','Primero sal de la sala multijugador.'],
 invalid:['This file is not a supported Qubecraft save.','Этот файл не является поддерживаемым сохранением Qubecraft.','Цей файл не є підтримуваним збереженням Qubecraft.','Este archivo no es un guardado compatible.']
};
const qcWorldT=key=>qc13Text(...(qcWorldLabels[key]||[key]));
const qcWorldRuleControl={
 keepInventory:'rule-keep',doDaylightCycle:'rule-day',doWeatherCycle:'rule-weather',doFireTick:'rule-fire',
 mobGriefing:'rule-mob',tntGriefing:'rule-tnt',pvp:'rule-pvp'
};
const qcWorldListEl=$('qc15-world-list');
const qc15WorldTitle=$('world-title');
const qcWorldMetaCache=new Map();
let qcWorldEdited=null,qcWorldAction=null,qcWorldProfile=null,qcWorldAddons=[],qcWorldImportEpoch=0,qcWorldFormLock=false;
function qcWorldMenuTranslate(){
 for(const el of document.querySelectorAll('[data-world-label]'))el.textContent=qcWorldT(el.dataset.worldLabel);
 $('worlds-btn').textContent=qcWorldT('worlds');
 $('worlds-search').placeholder=qcWorldT('search');
 if($('world-create')&&!$('world-create').classList.contains('hide')){
  $('nw-title').textContent=qcWorldT(qcWorldEdited?'edit':'create');
  $('new-go').textContent=qcWorldT(qcWorldEdited?'save':'createAction');
 }
 if($('worlds')&&!$('worlds').classList.contains('hide'))qc15WorldList();
}
function qcWorldRaw(id){return safe(()=>localStorage.getItem(qc15SlotKey(id)))||null}
function qcWorldCanMutate(){
 if(qc15Room||qcWorldLoading||qcWorldFormLock){
  qcWorldStatus('worlds-status','unavailable');return false;
 }
 return true;
}
function qcWorldStatus(id,key){qcWorldMessage(id,key?qcWorldT(key):'')}
function qcWorldMessage(id,message){const el=$(id);el.hidden=!message;el.textContent=message||''}
function qcWorldProfileIds(value){
 if(!Array.isArray(value))return null;
 return [...new Set(value.filter(id=>typeof id==='string'&&id.length>0&&id.length<=128))].slice(0,48);
}
function qcWorldMetadata(data){
 if(!data||!Number.isInteger(data.seed))return null;
 const gen=qcGeneratorForSave(data),baseline=gen>=4?128:96;
 const dimension=['overworld','nether','end','sift'].includes(data.dimension)?data.dimension:'overworld';
 const minY=data.qcDepthVersion===1||qcTallOverworld(gen,dimension)?qcDimensionMinY(dimension,gen):0;
 return {
  mode:data.hardcore?'survival':(['creative','adventure','spectator'].includes(data.mode)?data.mode:'survival'),
  difficulty:qc15DifficultyKey(data.hardcore?'hardcore':data.worldConfig?.difficulty),
  type:['normal','flat','biome'].includes(data.worldConfig?.type)?data.worldConfig.type:'normal',
  dimension,
  width:baseline,height:qcDimensionHeight(dimension,gen)-minY,gen,
  version:typeof data.v==='string'?data.v.slice(0,24):null
 };
}
function qcWorldSlotMeta(slot){
 if(slot.meta&&Number.isInteger(slot.meta.width))return slot.meta;
 if(qcWorldMetaCache.has(slot.id))return qcWorldMetaCache.get(slot.id);
 const data=load(qc15SlotKey(slot.id)),meta=qcWorldMetadata(data);
 qcWorldMetaCache.set(slot.id,meta);return meta;
}
function qcWorldMarkPlayed(slot=qc15SlotRow()){
 if(!slot)return;slot.lastPlayed=Date.now();
 slot.meta=qcWorldMetadata(worldPayload());
 qcWorldMetaCache.delete(slot.id);
 qc15PersistSlots();
}
function qcWorldModeLabel(mode){
 return mode==='adventure'?qcWorldT('adventure'):mode==='creative'?tr().crea:mode==='spectator'?tr().spec:tr().surv;
}
function qcWorldFormatDate(n){
 if(!Number.isFinite(n)||n<1||n>Date.now()+86400000)return qcWorldT('unknown');
 const date=new Date(n);return safe(()=>date.toLocaleString(cfg.lang,{dateStyle:'medium',timeStyle:'short'}))||date.toLocaleString();
}
function qcWorldIcon(meta,icon){
 const wrapper=document.createElement('div');wrapper.className='qc-world-icon';wrapper.dataset.kind=meta?.type||'normal';wrapper.setAttribute('aria-hidden','true');
 if(qcWorldIconData(icon)){
  const image=document.createElement('img');image.alt='';
  image.onerror=()=>wrapper.replaceChildren(...qcWorldIcon(meta).childNodes);
  image.src=icon;wrapper.append(image);return wrapper;
 }
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');
 const path=document.createElementNS(svg.namespaceURI,'path');
 path.setAttribute('d',meta?.type==='flat'?'M2 10 12 4l10 6-10 6zm0 3 10 6 10-6v3l-10 6-10-6z':meta?.type==='biome'?'M12 2c5 3 9 6 9 11a9 9 0 1 1-18 0c0-5 4-8 9-11Zm0 5v13c4-2 6-4 6-7 0-2-2-4-6-6Z':'M12 2 22 8l-10 6L2 8zm-10 8 9 5.4v6.4L2 16zm20 0v6l-9 5.8v-6.4z');
 svg.append(path);wrapper.append(svg);return wrapper;
}
function qcWorldButton(key,action,style=''){
 const b=document.createElement('button');b.type='button';b.textContent=qcWorldT(key);if(style)b.className=style;
 b.addEventListener('click',()=>{haptic();qcUiClick();action()});return b;
}
function qc15WorldList(){
 if(typeof qc15Slots==='undefined')return;
 qcWorldListEl.replaceChildren();
 const search=$('worlds-search').value.trim().toLocaleLowerCase(cfg.lang),order=$('worlds-sort').value;
 const rows=qc15Slots.map(slot=>({slot,meta:qcWorldSlotMeta(slot)})).filter(({slot,meta})=>
  !search||[qc15WorldName(slot),meta&&qcWorldModeLabel(meta.mode),meta?.version].some(v=>typeof v==='string'&&v.toLocaleLowerCase(cfg.lang).includes(search)));
 const byName=(a,b)=>qc15WorldName(a.slot).localeCompare(qc15WorldName(b.slot),cfg.lang);
 rows.sort((a,b)=>(order==='name'?byName(a,b):order==='mode'?qcWorldModeLabel(a.meta?.mode).localeCompare(qcWorldModeLabel(b.meta?.mode),cfg.lang)||byName(a,b):
  order==='version'?(b.meta?.version||'').localeCompare(a.meta?.version||'',cfg.lang,{numeric:true})||byName(a,b):
  (b.slot.lastPlayed||0)-(a.slot.lastPlayed||0)||byName(a,b)));
 if(!rows.length){
  const p=document.createElement('p');p.className='note';p.textContent=qcWorldT(search?'noResults':'empty');qcWorldListEl.append(p);return;
 }
 for(const {slot,meta} of rows){
  const card=document.createElement('article');card.className='qc-world-card';card.dataset.worldId=slot.id;
  const details=document.createElement('div'),title=document.createElement('h3'),sub=document.createElement('p'),date=document.createElement('p');
  title.textContent=qc15WorldName(slot);sub.className=date.className='qc-world-meta';
  const labels=meta&&QC15_DIFFICULTIES[meta.difficulty];
  sub.textContent=meta?[qcWorldModeLabel(meta.mode),labels?.[cfg.lang]||labels?.en||qcWorldT('unknown'),
   [meta.width,meta.height,meta.width].join('×'),meta.version?'v'+meta.version:'Gen '+meta.gen].join(' · '):qcWorldT('unreadable');
  date.textContent=qcWorldT('recent')+': '+qcWorldFormatDate(slot.lastPlayed);
  details.append(title,sub,date);
  const actions=document.createElement('div');actions.className='qc-world-card-actions';
  const play=qcWorldButton('play',()=>void qcWorldPlay(slot),'main');play.disabled=!meta;
  const edit=qcWorldButton('edit',()=>qcWorldOpenForm(slot));edit.disabled=!meta;
  actions.append(play);
  if(meta&&meta.difficulty!=='hardcore')actions.append(qcWorldButton('multiplayer',()=>void qcWorldPlay(slot,true),'qc-world-online'));
  actions.append(edit,qcWorldButton('rename',()=>qcWorldCheckAction('rename',slot)),qcWorldButton('copy',()=>qcWorldDuplicate(slot)),
   qcWorldButton('export',()=>void qcWorldExport(slot)),qcWorldButton('delete',()=>qcWorldCheckAction('delete',slot),'qc-world-remove'));
  card.append(qcWorldIcon(meta,slot.icon),details,actions);qcWorldListEl.append(card);
 }
}
function qcWorldShowList(){
 if(!qcWorldCanMutate())return;
 qcLeaveWorldAudio();
 $('world-create').classList.add('hide');$('menu').classList.add('hide');
 $('worlds').classList.remove('hide');qcWorldStatus('worlds-status',null);qcWorldMenuTranslate();
}
function qcWorldReturnToMain(){
 if(qcWorldLoading||qcWorldFormLock)return;
 qcLeaveWorldAudio();
 $('world-create').classList.add('hide');$('worlds').classList.add('hide');
 $('menu').classList.remove('hide');$('play').classList.add('hide');$('worlds-btn').classList.remove('hide');
 panoramaMenu=true;
}
function qcWorldOfferNetwork(){
 show(false);hasStarted=true;
 for(const id of ['play','save','pause-export','to-main'])$(id).classList.remove('hide');
 $('worlds-btn').classList.add('hide');$('play').textContent=tr().cont;
 qc15ShowNet({preset:true});
}
async function qcWorldPlay(slot,multiplayer=false){
 if(!qcWorldCanMutate())return;
 const data=load(qc15SlotKey(slot.id));
 if(!qcWorldMetadata(data)){qcWorldStatus('worlds-status','unreadable');return;}
 const addonError=typeof qcAddonCheckProfile==='function'?qcAddonCheckProfile(data?.worldConfig):'';
 if(addonError){qcWorldMessage('worlds-status',addonError);return;}
 if(!qc15PickSlot(slot.id)){qcWorldStatus('worlds-status','failed');return}
 if(!worldLoaded&&!await qcEnterWorld([false],null)){qcWorldStatus('worlds-status','unreadable');return}
 qcWorldMarkPlayed(slot);
 $('worlds').classList.add('hide');$('qc-world-load-error')?.remove();
 dirty=true;hasStarted=true;
 if(multiplayer)qcWorldOfferNetwork();else qcWorldShowWhenVisible(true);
}
function qcWorldWriteNew(name,data,copyMeta=null,icon=null){
 const id=qc15NewId(),key=qc15SlotKey(id);
 const row={id,name:name.trim().slice(0,48),open:false,lastPlayed:null,meta:copyMeta||qcWorldMetadata(data)};
 if(qcWorldIconData(icon))row.icon=icon;
 if(!store(key,data))return null;
 qc15Slots.unshift(row);
 if(!qc15PersistSlots()){
  qc15Slots=qc15Slots.filter(s=>s!==row);safe(()=>localStorage.removeItem(key));return null;
 }
 return row;
}
function qcWorldDuplicate(slot){
 if(!qcWorldCanMutate())return;
 if(qc15LoadedSlot===slot.id&&worldLoaded&&!save()){qcWorldStatus('worlds-status','failed');return}
 const data=load(qc15SlotKey(slot.id)),suffix=' ('+qcWorldT('copied')+')';
 if(!qcWorldMetadata(data)){qcWorldStatus('worlds-status','unreadable');return}
 const row=qcWorldWriteNew(qc15WorldName(slot).slice(0,48-suffix.length)+suffix,data,qcWorldSlotMeta(slot),slot.icon);
 if(row){qcWorldStatus('worlds-status','saved');qc15WorldList()}else qcWorldStatus('worlds-status','failed');
}
async function qcWorldExport(slot=qc15SlotRow()){
 if(!slot||qcWorldLoading||qc15Guest())return;
 if(qc15LoadedSlot===slot.id&&worldLoaded&&!save()){qcWorldStatus('worlds-status','failed');return}
 const raw=qcWorldRaw(slot.id);if(!raw){qcWorldStatus('worlds-status','unreadable');return}
 let serialized=raw;
 try{
  const data=JSON.parse(raw);
  if(QCSchema.worldEnvelope(data))serialized=JSON.stringify({...data,qcMenuInfo:{name:qc15WorldName(slot),lastPlayed:slot.lastPlayed||null,...(qcWorldIconData(slot.icon)?{icon:slot.icon}:{})}});
 }catch{} // Preserve and export a damaged raw save rather than discarding bytes.
 const filename=(qc15WorldName(slot).replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,48)||'qubecraft-world')+'.qubecraft';
 const file=new File([serialized],filename,{type:'application/json'});
 if(touch&&navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return}catch(e){if(e?.name==='AbortError')return;}
 }
 const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),3000);
}
async function qcWorldImport(file){
 if(!file||!qcWorldCanMutate())return;
 const generation=++qcWorldImportEpoch;
 try{
  if(file.size>32*1024*1024)throw Error('world backup too large');
  const data=QCSchema.jsonRecord(await file.text());
  if(generation!==qcWorldImportEpoch||qc15Room||qcWorldLoading)return;
  if(!QCSchema.worldEnvelope(data))throw Error('invalid world envelope');
  if(typeof qcAddonCheckProfile!=='function'||!qcAddonCheckProfile(data.worldConfig))validateWorld(data);
  // A backup from a different installation stays a raw save even if its add-ons are not installed yet.
  const name=typeof data.qcMenuInfo?.name==='string'&&data.qcMenuInfo.name.trim()?data.qcMenuInfo.name:file.name.replace(/\.(?:json|qubecraft)$/i,'');
  const menuInfo=data.qcMenuInfo,icon=qcWorldIconData(menuInfo?.icon);delete data.qcMenuInfo;
  const row=qcWorldWriteNew(name||qcWorldT('worlds'),data,null,icon);
  if(row){
   const n=menuInfo?.lastPlayed;
   if(Number.isFinite(n)&&n>=1&&n<=Date.now()+86400000){row.lastPlayed=n;qc15PersistSlots()}
  }
  qcWorldStatus('worlds-status',row?'imported':'failed');qc15WorldList();
 }catch{if(generation===qcWorldImportEpoch)qcWorldStatus('worlds-status','invalid')}
}
function qcWorldCheckAction(kind,slot){
 if(!qcWorldCanMutate())return;
 qcWorldAction={kind,slot,focus:document.activeElement};
 $('world-action-title').textContent=qcWorldT(kind)+' · '+qc15WorldName(slot);
 $('world-action-text').textContent=kind==='delete'?qcWorldT('deleteDetail'):'';
 $('world-action-name-row').hidden=kind!=='rename';$('world-action-name').value=qc15WorldName(slot);
 const go=$('world-action-go');go.textContent=qcWorldT(kind);go.classList.toggle('qc-world-danger',kind==='delete');
 qcWorldStatus('world-action-status',null);
 $('worlds').inert=true;$('worlds').setAttribute('aria-hidden','true');$('world-action').classList.remove('hide');
 $(kind==='rename'?'world-action-name':'world-action-cancel').focus();
}
function qcWorldCloseAction(){
 const focus=qcWorldAction?.focus;qcWorldAction=null;
 $('world-action').classList.add('hide');$('worlds').inert=false;$('worlds').removeAttribute('aria-hidden');focus?.focus();
}
function qcWorldTakeAction(){
 const action=qcWorldAction;if(!action||!qcWorldCanMutate())return;
 const {slot,kind}=action;if(!qc15Slots.includes(slot))return qcWorldCloseAction();
 if(kind==='rename'){
  const name=$('world-action-name').value.trim().slice(0,48);if(!name)return $('world-action-name').focus();
  const previous=slot.name;slot.name=name;
  if(!qc15PersistSlots()){slot.name=previous;qcWorldStatus('world-action-status','failed');return}
 }else if(kind==='delete'){
  const oldSlots=qc15Slots,oldSelected=qc15Slot,oldRaw=qcWorldRaw(slot.id);
  qc15Slots=qc15Slots.filter(s=>s!==slot);
  if(qc15Slot===slot.id)qc15Slot=qc15Slots[0]?.id||null;
  const removed=qc15PersistSlots()&&safe(()=>{localStorage.removeItem(qc15SlotKey(slot.id));return true});
  if(!removed){
   qc15Slots=oldSlots;qc15Slot=oldSelected;qc15PersistSlots();
   if(oldRaw!==null&&!qcWorldRaw(slot.id))safe(()=>localStorage.setItem(qc15SlotKey(slot.id),oldRaw));
   qcWorldStatus('world-action-status','failed');return;
  }
  if(qc15LoadedSlot===slot.id){worldLoaded=false;qc15LoadedSlot=null;qc15RoomArchive=null}
  qcWorldMetaCache.delete(slot.id);
 }
 qcWorldCloseAction();qcWorldStatus('worlds-status','saved');qc15WorldList();
}
function qcWorldPackPaint(){
 const container=$('world-pack-options');container.replaceChildren();
 const enabled=$('world-pack-inherit').checked;
 if($('qc-pack-file'))container.append(qcWorldButton('addPack',()=>$('qc-pack-file').click()));
 if(enabled)return;
 const installed=typeof qcPackCatalog==='function'?qcPackCatalog():[],selected=qcWorldProfile||[];
 if(!installed.length&&!selected.length){const p=document.createElement('p');p.className='note';p.textContent=qcWorldT('noPacks');container.append(p);return}
 const ids=[...new Set([...selected,...installed.map(row=>row.id)])];
 for(const id of ids){
  const pack=installed.find(row=>row.id===id),row=document.createElement('div'),label=document.createElement('label');
  label.className='qc-world-check';
  const check=document.createElement('input');check.type='checkbox';check.checked=selected.includes(id);
  const title=document.createElement('span');title.textContent=pack?.name||(id+' ('+qcWorldT('missing')+')');
  check.onchange=()=>{qcWorldProfile=check.checked?[...selected,id]:selected.filter(v=>v!==id);qcWorldPackPaint()};
  label.append(check,title);row.append(label);
  if(check.checked){
   const i=selected.indexOf(id),move=delta=>{const next=selected.slice();[next[i],next[i+delta]]=[next[i+delta],next[i]];qcWorldProfile=next;qcWorldPackPaint()};
   const up=qcWorldButton('raise',()=>move(-1)),down=qcWorldButton('lower',()=>move(1));
   up.disabled=i<=0;down.disabled=i>=selected.length-1;row.append(up,down);
  }
  container.append(row);
 }
}
// Remember manual choices separately for the modes in one unsaved form.
const qcWorldNewCheatsByMode=new Map();
function qcWorldSyncCreateCheats(){
 if(qcWorldEdited||$('world-create').classList.contains('hide'))return;
 const mode=$('mode-in').value,cheats=$('world-cheats'),hardcore=$('qc-difficulty').value==='hardcore';
 cheats.disabled=hardcore;
 cheats.checked=!hardcore&&(qcWorldNewCheatsByMode.get(mode)??mode==='creative');
}
function qcWorldOpenForm(slot=null){
 if(!qcWorldCanMutate())return;
 if(slot&&qc15LoadedSlot===slot.id&&worldLoaded&&!save()){qcWorldStatus('worlds-status','failed');return}
 const payload=slot?load(qc15SlotKey(slot.id)):null;
 if(slot&&!qcWorldMetadata(payload)){qcWorldStatus('worlds-status','unreadable');return}
 qcWorldEdited=slot;qcWorldNewCheatsByMode.clear();qcWorldFormIcon=qcWorldIconData(slot?.icon);++qcWorldIconEpoch;qcWorldIconPending=false;
 const config=payload?.worldConfig||{},rules=payload?.gamerules||{};
 qc15WorldTitle.value=slot?qc15WorldName(slot):'';
 $('mode-in').value=payload?qcWorldMetadata(payload).mode:'survival';
 $('qc-difficulty').value=payload?qcWorldMetadata(payload).difficulty:'normal';
 $('mode-in').disabled=payload?.hardcore===true;$('qc-difficulty').disabled=payload?.hardcore===true;
 $('world-cheats').checked=payload?config.allowCheats!==false:false;
 $('world-cheats').disabled=payload?.hardcore===true;
 $('seed-in').value=payload?.seed||'';$('world-type').value=config.type||'normal';
 $('world-biome').value=config.biome||'Plains';$('world-structures').checked=config.structures!==false;
 $('world-generation').disabled=!!slot;
 $('world-pvp-row').hidden=!Object.hasOwn(DEFAULT_RULES,'pvp');
 const defaults=payload?DEFAULT_RULES:QC_NEW_WORLD_RULES;
 for(const [key,id] of Object.entries(qcWorldRuleControl))$(id).checked=typeof rules[key]==='boolean'?rules[key]:defaults[key]===true;
 $('rule-speed').value=Number.isFinite(rules.randomTickSpeed)?rules.randomTickSpeed:1;
 $('world-speed-value').textContent=$('rule-speed').value;
 qcWorldProfile=qcWorldProfileIds(config.resourcePacks);
 $('world-pack-inherit').checked=qcWorldProfile===null;qcWorldPackPaint();
 qcWorldAddons=Array.isArray(config.addons)?config.addons.slice():[];
 if(typeof qcAddonMount==='function')qcAddonMount($('world-addon-options'),qcWorldAddons,next=>{qcWorldAddons=next.slice()});
 else $('world-addon-options').textContent=qcWorldT('noAddons');
 qcWorldStatus('world-form-status',null);
 $('worlds').classList.add('hide');$('world-create').classList.remove('hide');
 $('world-create').querySelector('.qc-world-form').scrollTop=0;
 syncWorldBiome();qcSyncDifficulty();qcWorldSyncCreateCheats();qcWorldMenuTranslate();qcWorldPaintIcon();
 qcWorldFormBaseline=slot?JSON.stringify(qcWorldCollectForm(payload)):null;
}
function qcWorldCollectForm(payload=null){
 const original=payload?.worldConfig||{},mode=payload?.hardcore?'survival':$('mode-in').value,difficulty=payload?.hardcore?'hardcore':qc15DifficultyKey($('qc-difficulty').value);
 const type=payload?original.type:$('world-type').value;
 const biome=payload?original.biome:(type==='biome'?$('world-biome').value:'Plains');
 const config={...original,type:type||'normal',biome:biome||'Plains',
  structures:payload?original.structures!==false:$('world-structures').checked,
  difficulty,allowCheats:difficulty!=='hardcore'&&$('world-cheats').checked,
  resourcePacks:$('world-pack-inherit').checked?null:(qcWorldProfileIds(qcWorldProfile)||[]),addons:qcWorldAddons.slice()};
 const rules={...(payload?DEFAULT_RULES:QC_NEW_WORLD_RULES),...payload?.gamerules,randomTickSpeed:Number($('rule-speed').value)};
 for(const [key,id] of Object.entries(qcWorldRuleControl))if(Object.hasOwn(DEFAULT_RULES,key))rules[key]=$(id).checked;
 if(difficulty==='hardcore')rules.keepInventory=false;
 return {config,mode,rules,name:qc15WorldTitle.value.trim().slice(0,48)};
}
async function qcWorldSubmitForm(){
 if(!qcWorldCanMutate()||qcWorldIconPending||$('world-create').classList.contains('hide'))return;
 qcWorldFormLock=true;$('new-go').disabled=true;const slot=qcWorldEdited;
 try{
  if(slot){
   const data=load(qc15SlotKey(slot.id));if(!qcWorldMetadata(data))throw Error('unreadable');
   const selected=qcWorldCollectForm(data),{config,mode,rules,name}=selected;
   if(JSON.stringify(selected)===qcWorldFormBaseline){
    if(!qcWorldCommitIcon(slot,qcWorldFormIcon))throw Error('icon catalogue');
    $('world-create').classList.add('hide');$('worlds').classList.remove('hide');qcWorldStatus('worlds-status','saved');qc15WorldList();return;
   }
   const addonError=typeof qcAddonValidateTransition==='function'?qcAddonValidateTransition(data.worldConfig,config):'';
   if(addonError){qcWorldMessage('world-form-status',addonError);return;}
   const next={...data,worldConfig:config,mode,gamerules:rules},backup=qcWorldRaw(slot.id);
   const prior={name:slot.name,open:slot.open,meta:slot.meta,icon:slot.icon};
   if(!store(qc15SlotKey(slot.id),next))throw Error('save');
   slot.name=name;slot.meta=qcWorldMetadata(next);qcWorldSetSlotIcon(slot,qcWorldFormIcon);
   if(!qc15PersistSlots()){
    Object.assign(slot,prior);safe(()=>localStorage.setItem(qc15SlotKey(slot.id),backup));throw Error('catalogue');
   }
   if(qc15LoadedSlot===slot.id){worldLoaded=false;qc15LoadedSlot=null;qc15RoomArchive=null}
   qcWorldMetaCache.delete(slot.id);
   $('world-create').classList.add('hide');$('worlds').classList.remove('hide');
   qcWorldStatus('worlds-status','saved');qc15WorldList();return;
  }
  if(worldLoaded&&!save())throw Error('save');
  const {config,mode,rules,name}=qcWorldCollectForm(),seedValue=parseSeed($('seed-in').value);
  const addonError=typeof qcAddonCheckProfile==='function'?qcAddonCheckProfile(config):'';
  if(addonError){qcWorldMessage('world-form-status',addonError);return;}
  const rollback=qc15NewSlot(name||qc13Text('World ','Мир ','Світ ','Mundo ')+seedValue,false);
  const newID=qc15Slot;qcWorldSetSlotIcon(qc15SlotRow(),qcWorldFormIcon);
  if(!await qcEnterWorld([true,null,seedValue,mode,config,rules],'overworld')||!save()){
   rollback();safe(()=>localStorage.removeItem(qc15SlotKey(newID)));qc15PersistSlots();worldLoaded=false;qc15LoadedSlot=null;throw Error('create');
  }
  qcWorldMarkPlayed();$('world-create').classList.add('hide');dirty=true;hasStarted=true;
  qcWorldShowWhenVisible(true);
 }catch(error){console.error('World form:',error);qcWorldStatus('world-form-status','failed')}
 finally{qcWorldFormLock=false;$('new-go').disabled=false}
}
let qcWorldFormIcon=null,qcWorldIconEpoch=0,qcWorldIconPending=false,qcWorldFormBaseline=null;
function qcWorldIconData(value){
 if(typeof value!=='string'||value.length>10000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value))return null;
 try{
  const jpeg=Uint8Array.from(atob(value.slice(23)),c=>c.charCodeAt(0));
  const info=qcWorldImageInfo(jpeg);
  return info?.mime==='image/jpeg'&&info.width===64&&info.height===64&&jpeg.at(-2)===255&&jpeg.at(-1)===217?value:null;
 }catch{return null}
}
function qcWorldImageInfo(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length>=24&&view.getUint32(0)===0x89504e47&&view.getUint32(4)===0x0d0a1a0a&&view.getUint32(12)===0x49484452)
  return {mime:'image/png',width:view.getUint32(16),height:view.getUint32(20)};
 if(bytes.length<4||view.getUint16(0)!==0xffd8)return null;
 for(let i=2;i+4<=bytes.length;){
  if(bytes[i++]!==255)return null;
  while(bytes[i]===255)i++;
  const marker=bytes[i++];if(marker===0xda||marker===0xd9||i+2>bytes.length)return null;
  const size=view.getUint16(i);if(size<2||i+size>bytes.length)return null;
  if(marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker)&&size>=8)
   return {mime:'image/jpeg',width:view.getUint16(i+5),height:view.getUint16(i+3)};
  i+=size;
 }
 return null;
}
function qcWorldSetSlotIcon(slot,icon){if(icon)slot.icon=icon;else delete slot.icon}
function qcWorldCommitIcon(slot,icon){
 const previous=slot.icon;if((previous||null)===icon)return true;
 qcWorldSetSlotIcon(slot,icon);
 if(qc15PersistSlots())return true;
 qcWorldSetSlotIcon(slot,previous);return false;
}
function qcWorldPaintIcon(){
 $('world-icon-preview').replaceChildren(qcWorldIcon({type:$('world-type').value},qcWorldFormIcon));
 $('world-icon-reset').disabled=!qcWorldFormIcon&&!qcWorldIconPending;$('new-go').disabled=qcWorldIconPending||qcWorldFormLock;
}
async function qcWorldChooseIcon(file){
 const epoch=++qcWorldIconEpoch;qcWorldIconPending=true;qcWorldPaintIcon();let url;
 try{
  if(file.size>4*1024*1024)throw Error('size');
  const bytes=new Uint8Array(await file.arrayBuffer()),info=qcWorldImageInfo(bytes);
  if(!info||info.width<1||info.height<1||Math.max(info.width,info.height)>4096||info.width*info.height>8*1024*1024)throw Error('invalid image');
  url=URL.createObjectURL(new Blob([bytes],{type:info.mime}));
  const image=await new Promise((resolve,reject)=>{const element=new Image();element.onload=()=>resolve(element);element.onerror=reject;element.src=url});
  if(epoch!==qcWorldIconEpoch)return;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const context=canvas.getContext('2d'),side=Math.min(image.naturalWidth,image.naturalHeight);
  context.fillStyle='#233346';context.fillRect(0,0,64,64);context.imageSmoothingQuality='high';
  context.drawImage(image,(image.naturalWidth-side)/2,(image.naturalHeight-side)/2,side,side,0,0,64,64);
  const icon=qcWorldIconData(canvas.toDataURL('image/jpeg',.78));if(!icon)throw Error('invalid thumbnail');
  qcWorldFormIcon=icon;qcWorldStatus('world-form-status',null);
 }catch{if(epoch===qcWorldIconEpoch)qcWorldStatus('world-form-status','iconError')}
 finally{
  if(url)URL.revokeObjectURL(url);
  if(epoch===qcWorldIconEpoch){qcWorldIconPending=false;qcWorldPaintIcon()}
 }
}
function qcWorldMenuBind(){
 $('worlds-back').onclick=qcWorldReturnToMain;
 $('worlds-create').onclick=()=>qcWorldOpenForm();
 $('worlds-search').oninput=qc15WorldList;$('worlds-sort').onchange=qc15WorldList;
 $('import').onclick=()=>$('file').click();
 $('file').onchange=e=>{const file=e.target.files?.[0];e.target.value='';void qcWorldImport(file)};
 $('world-icon-upload').onclick=()=>$('world-icon-file').click();
 $('world-icon-file').onchange=e=>{const file=e.target.files?.[0];e.target.value='';if(file)void qcWorldChooseIcon(file)};
 $('world-icon-reset').onclick=()=>{++qcWorldIconEpoch;qcWorldIconPending=false;qcWorldFormIcon=null;qcWorldStatus('world-form-status',null);qcWorldPaintIcon()};
 $('world-type').addEventListener('change',qcWorldPaintIcon);
 $('mode-in').addEventListener('change',qcWorldSyncCreateCheats);
 $('qc-difficulty').addEventListener('change',qcWorldSyncCreateCheats);
 $('world-cheats').addEventListener('change',e=>{if(!qcWorldEdited&&!e.target.disabled)qcWorldNewCheatsByMode.set($('mode-in').value,e.target.checked)});
 $('new-cancel').onclick=()=>{++qcWorldIconEpoch;qcWorldIconPending=false;qcWorldShowList()};$('new-go').onclick=()=>void qcWorldSubmitForm();
 $('world-action-cancel').onclick=qcWorldCloseAction;$('world-action-go').onclick=qcWorldTakeAction;
 $('world-action-name').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();qcWorldTakeAction()}});
 $('world-action').addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.stopPropagation();qcWorldCloseAction()}
  if(e.key==='Tab'){
   const buttons=[...e.currentTarget.querySelectorAll('button,input')].filter(el=>!el.closest('[hidden]')&&!el.disabled);
   if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1)?.focus()}
   else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0]?.focus()}
  }
 });
 $('world-pack-inherit').onchange=e=>{if(!e.target.checked&&qcWorldProfile===null)qcWorldProfile=(typeof qcPackCatalog==='function'?qcPackCatalog():[]).filter(pack=>pack.enabled).map(pack=>pack.id);qcWorldPackPaint()};
 $('rule-speed').addEventListener('input',()=>{$('world-speed-value').textContent=$('rule-speed').value});
 document.addEventListener('qc-packs-change',()=>{if(!$('world-create').classList.contains('hide'))qcWorldPackPaint()});
 qcWorldMenuTranslate();
}
qcWorldMenuBind();