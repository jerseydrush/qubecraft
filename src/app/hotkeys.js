'use strict';
const qcBaseKeys={forward:'KeyW',backward:'KeyS',left:'KeyA',right:'KeyD',jump:'Space',crouch:'ShiftLeft',sprint:'ControlLeft',inventory:'KeyE',drop:'KeyQ',chat:'KeyT',debug:'F3',pause:'KeyP',mouse:'KeyU',...Object.fromEntries(Array.from({length:9},(_,i)=>['slot'+(i+1),'Digit'+(i+1)]))};
const qcValidCode=code=>code!=='F1'&&code!=='F2'&&code!=='F5'&&typeof code==='string'&&/^(?:Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(?:Up|Down|Left|Right)|F(?:[1-9]|1[0-2])|Space|(?:Shift|Control|Alt)(?:Left|Right)|Enter|Backquote|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|Escape)$/.test(code);
const qcKeyNorm=c=>typeof c==='string'?c.replace(/^(Shift|Control|Alt)Right$/,'$1Left'):'';
const qcSavedKeys=cfg.hotkeys;
cfg.hotkeys={...qcBaseKeys};
const qcUsedKeys=new Set();
for(const k of Object.keys(qcBaseKeys)){
 let code=qcSavedKeys?.[k];
 // Migrate the old Esc default only when P is free.
 if(k==='pause'&&(!code||code==='Escape')){
  const pTaken=Object.keys(qcBaseKeys).some(action=>action!=='pause'&&qcSavedKeys?.[action]==='KeyP');
  code=pTaken?'Escape':'KeyP';
 }
 if(!qcValidCode(code)||k!=='pause'&&code==='Escape'||qcUsedKeys.has(qcKeyNorm(code)))code=qcBaseKeys[k];
 if(qcUsedKeys.has(qcKeyNorm(code))){cfg.hotkeys={...qcBaseKeys};break}
 qcUsedKeys.add(qcKeyNorm(code));cfg.hotkeys[k]=code;
}
const qcIsKey=(name,code)=>!!code&&qcKeyNorm(cfg.hotkeys[name])===qcKeyNorm(code);
const qcHeld=name=>{const c=cfg.hotkeys[name];return !!(keys[c]||(/^(Shift|Control|Alt)Left$/.test(c)&&keys[c.replace(/Left$/,'Right')]))};
const qcMenuText={
 en:['Field of view','Touch controls position','Joystick: inward','Joystick: upward','Buttons: inward','Buttons: upward','Keyboard shortcuts','Reset','Press a key (Esc to cancel)','This key is reserved.'],
 ru:['Угол обзора (FOV)','Положение сенсорного управления','Джойстик: к центру','Джойстик: вверх','Кнопки: к центру','Кнопки: вверх','Горячие клавиши','Сбросить','Нажми клавишу (Esc для отмены)','Эта клавиша зарезервирована.'],
 uk:['Кут огляду (FOV)','Положення сенсорного керування','Джойстик: до центру','Джойстик: вгору','Кнопки: до центру','Кнопки: вгору','Гарячі клавіші','Скинути','Натисніть клавішу (Esc — скасувати)','Цю клавішу зарезервовано.'],
 es:['Campo de visión','Posición de los controles táctiles','Joystick: hacia el centro','Joystick: hacia arriba','Botones: hacia el centro','Botones: hacia arriba','Atajos de teclado','Restablecer','Pulsa una tecla (Esc para cancelar)','Esta tecla está reservada.']
};
const qcKeyLabel=code=>({Space:qc13Text('Space','Пробел','Пробіл','Espacio'),Escape:'Esc',Enter:qc13Text('Enter','Ввод','Введення','Intro'),ArrowUp:'\u2191',ArrowDown:'\u2193',ArrowLeft:'\u2190',ArrowRight:'\u2192',ControlLeft:'Ctrl'})[code]||code.replace(/^(Key|Digit)/,'').replace(/Left$/,'');
const qcActionLabels={
 en:['Forward','Back','Left','Right','Jump / Fly','Crouch','Sprint','Inventory','Drop','Chat','Debug','Pause','Mouse capture','Slot'],
 ru:['Вперёд','Назад','Влево','Вправо','Прыжок / Полёт','Присесть','Бег','Инвентарь','Выбросить','Чат','Отладка','Пауза','Захват мыши','Слот'],
 uk:['Вперед','Назад','Ліворуч','Праворуч','Стрибок / Політ','Присісти','Біг','Інвентар','Кинути','Чат','Налагодження','Пауза','Захоплення миші','Слот'],
 es:['Adelante','Atrás','Izquierda','Derecha','Saltar / Volar','Agacharse','Correr','Inventario','Soltar','Chat','Depuración','Pausa','Captura del ratón','Espacio']
};
let qcListening=null;
function qcRenderKeys(){
 const names=qcActionLabels[cfg.lang],list=$('qc-key-list');list.replaceChildren();
 Object.keys(qcBaseKeys).forEach((k,i)=>{
  const b=document.createElement('button');b.type='button';b.dataset.action=k;
  b.textContent=(i<13?names[i]:names[13]+' '+(i-12))+': '+qcKeyLabel(cfg.hotkeys[k]);
  if(k==='pause'&&cfg.hotkeys[k]!=='Escape')b.textContent+=' / Esc';
  b.classList.toggle('main',qcListening===k);
  b.onclick=()=>{qcListening=k;$('qc-key-status').textContent=qcMenuText[cfg.lang][8];qcRenderKeys()};
  list.append(b);
 });
}
function qcCaptureKey(e){
 if(!qcListening||$('settings').classList.contains('hide'))return false;
 e.preventDefault();e.stopPropagation();if(e.repeat)return true;
 const key=qcListening,code=qcKeyNorm(e.code);
 if(code==='Escape'){qcListening=null;$('qc-key-status').textContent='';qcRenderKeys();return true}
 if(!qcValidCode(code)){$('qc-key-status').textContent=qcMenuText[cfg.lang][9];return true}
 const conflict=Object.keys(qcBaseKeys).find(k=>k!==key&&qcIsKey(k,code));
 if(conflict)cfg.hotkeys[conflict]=cfg.hotkeys[key];
 cfg.hotkeys[key]=code;qcListening=null;resetControls();store('qc_cfg',cfg);
 $('qc-key-status').textContent='';qcRenderKeys();return true;
}
function qcApplyTouch(){
 const style=document.documentElement.style;
 for(const k of qcTouchSettings)style.setProperty('--qc-'+k,cfg.touchLayout[k]+'px');
}
const QC_TOUCH_ICONS={
 'jump':'<path fill="#9dadba" d="M2 18h20v4H2z"/><path fill="#82e479" d="M11 2h2v2h2v2h2v2h2v3h-5v5h-4v-5H5V8h2V6h2V4h2z"/>',
 'crouch-btn':'<path fill="#aebac2" d="M2 2h20v4H2z"/><path fill="#f8cd66" d="M10 8h4v5h5v3h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-3h5z"/>',
 'drop-btn':'<path fill="#c68854" d="M6 5l6-3 6 3v6l-6 3-6-3z"/><path fill="#ffce71" d="M11 14h2v3h4v2h-2v2h-2v2h-2v-2H9v-2H7v-2h4z"/>',
 'pick-btn':'<path fill="#a8ddff" d="M3 3h6v2H5v4H3zm12 0h6v6h-2V5h-4zM3 15h2v4h4v2H3zm16 0h2v6h-6v-2h4z"/><path fill="#ffc675" d="m12 7 4 2v6l-4 2-4-2V9z"/>',
 'break':'<path fill="#cf915c" d="M4 18h2v-2h2v-2h2v-2h2v-2h3v3h-2v2h-2v2H9v2H7v2H4z"/><path fill="#9fd1d8" d="M4 5h3V3h9v2h3v3h2v7h-3v-4h-2V8h-3V6H8v2H4z"/><path fill="#d9fbfb" d="M7 3h9v2H7zm9 2h3v3h-3z"/>',
 'place':'<path fill="#ab734e" d="m10 3 8 4v9l-8 5-8-5V7z"/><path fill="#84cc6e" d="m10 3 8 4-8 5-8-5z"/><path fill="#ffe590" d="M18 12h3v4h3v3h-3v4h-3v-4h-4v-3h4z"/>',
 'sprint-btn':'<path fill="#73c47a" d="M9 4h8v9h3v2h3v5H8v-4h2V9H9z"/><path fill="#d8f6ab" d="M9 4h8v2H9zM1 10h7v2H1zM3 14h5v2H3zM1 18h5v2H1z"/>'
};
const QC_HUD_ICONS={
 'qc-players-button':'<path fill="#284d5a" d="M13 3h7v2h2v7h-2v2h3v7H1v-7h3v-2H2V5h2V3h7v2h2z"/><path fill="#a9dbb0" d="M13 5h7v2h1v5h-8zM15 14h5v2h2v3h-7z"/><path fill="#84cadc" d="M4 5h7v2h2v5h-2v2H4v-2H2V7h2zM4 16h7v1h2v4H1v-4h3z"/><path fill="#3d6675" d="M5 8h2v2H5zm4 0h2v2H9zm6 0h2v2h-2zm4 0h1v2h-1z"/>',
 'btn-chat':'<path fill="#8672b9" d="M6 3h12v2h3v2h2v9h-3v2h-8l-5 4v-4H4v-2H2V7h2V5h2z"/><path fill="#d4c1fc" d="M6 5h12v2h3v8h-3v1h-7l-2 2v-2H6v-2H4V8h2z"/><path fill="#6b579a" d="M7 10h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z"/>',
 'btn-f3':'<path fill="#8bbbc0" d="M3 3h18v15H3zM10 18h4v2h4v2H6v-2h4z"/><path fill="#18323d" d="M5 5h14v11H5z"/><path fill="#86eab5" d="M7 7h2v2H7zm2 2h2v2H9zm-2 2h2v2H7zm5 1h5v2h-5z"/>',
 'qc-view-mode':'<path fill="#83d4a2" d="M3 3h6v2H5v4H3zm12 0h6v6h-2V5h-4zM3 15h2v4h4v2H3zm16 0h2v6h-6v-2h4z"/><path fill="#f2d39a" d="M9 7h6v6H9z"/><path fill="#6a9fc9" d="M8 14h8v4H8z"/><path fill="#7e563b" d="M9 7h6v2H9z"/>',
 'qc-mouse-toggle':'<path fill="#819bab" d="M8 2h8v2h3v3h2v10h-2v3h-3v2H8v-2H5v-3H3V7h2V4h3z"/><path fill="#d2e3eb" d="M8 4h3v7H5V7h3zm5 0h3v3h3v4h-6zM5 13h14v4h-3v3H8v-3H5z"/><path fill="#64d4a6" d="M11 5h2v4h-2z"/>',
 'qc-shot-button':'<path fill="#a7b7c6" d="M3 6h4V3h9l2 3h3v2h2v12H1V8h2z"/><path fill="#394d65" d="M3 8h18v10H3z"/><path fill="#70a9c5" d="M9 8h6v2h2v6h-2v2H9v-2H7v-6h2z"/><path fill="#b3eeec" d="M10 10h4v2h1v2h-1v2h-4v-2H9v-2h1z"/><path fill="#ffca78" d="M17 8h3v2h-3z"/>',
 'pause':'<path fill="#a66e3f" d="M5 3h6v18H5zm8 0h6v18h-6z"/><path fill="#ffe19a" d="M6 4h4v15H6zm8 0h4v15h-4z"/><path fill="#fff1c6" d="M6 4h2v14H6zm8 0h2v14h-2z"/>',
 'qc-hud-toggle':'<path fill="#91b4c9" d="M2 9h3V6h4V4h6v2h4v3h3v6h-3v3h-4v2H9v-2H5v-3H2z"/><path fill="#dce9eb" d="M4 10h3V8h3V6h4v2h3v2h3v4h-3v2h-3v2h-4v-2H7v-2H4z"/><path fill="#67b48a" d="M9 8h6v8H9z"/><path fill="#2c454d" d="M11 10h2v4h-2z"/>'
};
const QC_HUD_STYLE_NAMES={
 en:['Players','Chat','Debug (F3)','Change view','Mouse capture','Screenshot','Pause','HUD'],
 ru:['Игроки','Чат','Отладка (F3)','Сменить вид','Захват мыши','Снимок экрана','Пауза','Интерфейс'],
 uk:['Гравці','Чат','Налагодження (F3)','Змінити вигляд','Захоплення миші','Знімок екрана','Пауза','Інтерфейс'],
 es:['Jugadores','Chat','Depuración (F3)','Cambiar vista','Captura del ratón','Captura de pantalla','Pausa','Interfaz']
};
function qcSetButtonGlyph(el,path,group='qc-touch-glyph'){
 if(el.classList.contains(group))return;
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges">'+path+'</svg>';
 el.classList.add(group);el.style.setProperty('--qc-touch-glyph','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
}
function qcHudSymbol(el){
 let symbol=el.firstElementChild;
 if(!symbol?.classList.contains('qc-hud-symbol')){
  symbol=document.createElement('span');symbol.className='qc-hud-symbol';
  symbol.setAttribute('aria-hidden','true');symbol.textContent=el.textContent;el.replaceChildren(symbol);
 }
 return symbol;
}
function qcUpdateHudButtonStyle(){
 const toolbar=$('top-btns'),sample=$('qc-hud-style-sample');
 if(!toolbar||!sample)return;
 const names=QC_HUD_STYLE_NAMES[cfg.lang]||QC_HUD_STYLE_NAMES.en;
 const text=QC_TOUCH_STYLE_TEXT[cfg.lang]||QC_TOUCH_STYLE_TEXT.en;
 sample.setAttribute('aria-label',text[1]);
 for(const node of [toolbar,sample])node.classList.toggle('qc-touch-icons',!cfg.touchButtonText);
 Object.entries(QC_HUD_ICONS).forEach(([id,path],i)=>{
  const button=$(id),preview=sample.children[i];if(!button||!preview)return;
  qcSetButtonGlyph(button,path,'qc-hud-glyph');qcSetButtonGlyph(preview,path,'qc-hud-glyph');
  if(id==='qc-players-button')qcHudSymbol(button).textContent=names[i];
  if(['qc-players-button','btn-chat','btn-f3','pause'].includes(id)){button.title=names[i];button.setAttribute('aria-label',names[i]);}
  preview.title=names[i];preview.setAttribute('aria-label',names[i]);qcHudSymbol(preview).textContent=qcHudSymbol(button).textContent;
 });
}
const QC_TOUCH_STYLE_TEXT={
 en:['Show text on buttons','Button preview','Select block'],
 ru:['Подписи на кнопках','Предпросмотр кнопок','Выбрать блок'],
 uk:['Підписи на кнопках','Перегляд кнопок','Вибрати блок'],
 es:['Mostrar texto en los botones','Vista previa de botones','Seleccionar bloque']
};
function qcUpdateTouchButtonStyle(){
 qcUpdateHudButtonStyle();
 const option=$('qc-touch-button-text'),sample=$('qc-touch-style-sample');
 if(!option||!sample)return;
 const text=QC_TOUCH_STYLE_TEXT[cfg.lang]||QC_TOUCH_STYLE_TEXT.en,actions=qcActionLabels[cfg.lang]||qcActionLabels.en,t=tr();
 option.checked=cfg.touchButtonText;$('qc-touch-style-label').textContent=text[0];sample.setAttribute('aria-label',text[1]);
 const names=[t.jump,actions[5],t.drop,text[2],t.brk,t.plc,actions[6]];
 const layout=$('touch');layout.classList.toggle('qc-touch-icons',!cfg.touchButtonText);sample.classList.toggle('qc-touch-icons',!cfg.touchButtonText);
 Object.entries(QC_TOUCH_ICONS).forEach(([id,path],i)=>{
  const button=$(id),preview=sample.children[i];
  if(!button||!preview)return;
  if(!button.classList.contains('qc-touch-glyph')){
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges">'+path+'</svg>';
   const image='url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
   for(const el of [button,preview]){el.classList.add('qc-touch-glyph');el.style.setProperty('--qc-touch-glyph',image)}
  }
  button.setAttribute('aria-label',names[i]);preview.textContent=names[i];
  button.textContent=id==='sprint-btn'?(cfg.touchButtonText?'\u00bb '+names[i]:''):names[i];
 });
}
function qcSetupTouchButtonStyle(){
 const section=$('touch-layout');
 if(!$('qc-touch-button-text')){
  const label=document.createElement('label');label.className='qc-touch-style-option';
  const body=document.createElement('span'),option=document.createElement('input'),caption=document.createElement('span');
  option.type='checkbox';option.id='qc-touch-button-text';caption.id='qc-touch-style-label';
  body.append(option,caption);label.append(body);
  const sample=document.createElement('div');sample.id='qc-touch-style-sample';sample.setAttribute('role','group');
  for(const id of Object.keys(QC_TOUCH_ICONS)){const preview=document.createElement('span');preview.dataset.action=id;sample.append(preview)}
  const hudSample=document.createElement('div');hudSample.id='qc-hud-style-sample';hudSample.setAttribute('role','group');
  for(const id of Object.keys(QC_HUD_ICONS)){const preview=document.createElement('span');preview.dataset.action=id;hudSample.append(preview)}
  const chooser=document.createElement('div');chooser.className='qc-button-style';chooser.append(label,hudSample);
  section.before(chooser);
  section.querySelector('summary').after(sample);
  option.onchange=()=>{cfg.touchButtonText=option.checked;qcUpdateTouchButtonStyle();qcPreviewTouch();store('qc_cfg',cfg)};
 }
 qcUpdateTouchButtonStyle();
}
function qcApplyControlsLanguage(){
 qcUpdateTouchButtonStyle();
 const t=qcMenuText[cfg.lang],ids=['fov','touch-layout','jx','jy','ax','ay','key-settings'];
 ids.forEach((id,i)=>{$('lbl-'+id).textContent=t[i]});
 $('qc-reset-touch').textContent=$('qc-reset-keys').textContent=t[7];
 $('lbl-qc-sprint-fov').textContent=({en:'Wider FOV while sprinting',ru:'Расширять угол обзора при беге',uk:'Розширювати кут огляду під час бігу',es:'Ampliar el campo de visión al correr'})[cfg.lang];
 $('lbl-qc-show-clouds').textContent=({en:'Show clouds',ru:'Показывать облака',uk:'Показувати хмари',es:'Mostrar nubes'})[cfg.lang];
 $('lbl-qc-fast-chunks').textContent=({en:'Fast chunk loading',ru:'Быстрая подгрузка чанков',uk:'Швидке завантаження чанків',es:'Carga rápida de chunks'})[cfg.lang];
 $('lbl-qc-smooth-light').textContent=({en:'Smooth lighting',ru:'Мягкое освещение',uk:'М’яке освітлення',es:'Iluminación suave'})[cfg.lang];
 qcRenderKeys();qcUpdateMouseButton();
}
let qcPreviewTouchTimer=0,qc15FovTimer=0,qc15FovUntil=0;
function qc15RangeLabels(){
 for(const range of document.querySelectorAll('#settings input[type=range],#worlds input[type=range]')){
  if(!range.id)continue;
  let value=$('qc-value-'+range.id);
  if(!value){
   value=document.createElement('output');value.id='qc-value-'+range.id;value.htmlFor=range.id;value.className='qc-range-value';
   range.after(value);
   range.setAttribute('aria-describedby',[range.getAttribute('aria-describedby'),value.id].filter(Boolean).join(' '));
   range.addEventListener('input',qc15RangeLabels);
   range.addEventListener('change',qc15RangeLabels);
  }
  if(range.id==='hbar'&&touch){range.value=qcVisibleSlots();range.disabled=true}
  const suffix=range.id==='fov'?'°':/^qc-(jx|jy|ax|ay)$/.test(range.id)?' px':'';
  value.value=range.value+suffix;
  range.setAttribute('aria-valuetext',value.value);
 }
}
function qc15StopFovPreview(){
 clearTimeout(qc15FovTimer);qc15FovUntil=0;
 $('settings').classList.remove('qc-fov-demo');$('qc-fov-badge').hidden=true;
}
function qc15PreviewMenuFov(){
 if($('settings').classList.contains('hide')||worldLoaded&&!panoramaMenu)return;
 clearTimeout(qc15FovTimer);qc15FovUntil=performance.now()+2200;
 $('settings').classList.add('qc-fov-demo');
 const badge=$('qc-fov-badge');badge.textContent=qcMenuText[cfg.lang][0]+' · '+cfg.fov+'°';badge.hidden=false;
 qc15FovTimer=setTimeout(qc15StopFovPreview,2200);
}
function qcPreviewTouch(){
 if(!touch||$('settings').classList.contains('hide'))return;
 let p=$('qc-touch-preview');
 if(!p){p=document.createElement('div');p.id='qc-touch-preview';p.inert=true;p.setAttribute('aria-hidden','true');$('settings').querySelector('.panel').append(p)}
 const copy=$('touch').cloneNode(true);copy.removeAttribute('id');copy.classList.remove('hide');
 for(const el of copy.querySelectorAll('[id]')){el.classList.add('qc-preview-'+el.id);el.removeAttribute('id');if(!el.classList.contains('qc-touch-glyph'))el.removeAttribute('style')}
 p.replaceChildren(copy);p.hidden=false;clearTimeout(qcPreviewTouchTimer);
 qcPreviewTouchTimer=setTimeout(()=>{p.hidden=true},2400);
}
function qcSetupControls(){
 qcSetupTouchButtonStyle();
 $('qc-show-clouds').checked=cfg.showClouds;
 $('qc-show-clouds').onchange=e=>{
  cfg.showClouds=e.target.checked;store('qc_cfg',cfg);
  qcUpdateCloudField(0);qcPreviewRevision++;
 };
 const fastChunks=$('qc-fast-chunks');
 const syncFastChunks=()=>{
  const mobile=qcFastChunkDevice();
  fastChunks.closest('label').classList.toggle('hide',!mobile);
  fastChunks.checked=mobile&&cfg.fastChunks;
 };
 syncFastChunks();qcFastChunkPointer.onchange=syncFastChunks;
 fastChunks.onchange=e=>{cfg.fastChunks=e.target.checked;store('qc_cfg',cfg)};
 $('qc-smooth-light').checked=cfg.smoothLighting;
 $('qc-smooth-light').onchange=e=>{
  cfg.smoothLighting=e.target.checked;store('qc_cfg',cfg);
  // The existing frame-budgeted mesh queue refreshes nearby chunks first.
  chunks.forEach((group,k)=>{if(group)dirtyChunks.add(k)});
 };
 $('touch-layout').classList.toggle('hide',!touch);$('key-settings').classList.toggle('hide',touch&&matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches);
 const refresh=()=>{for(const k of qcTouchSettings)$('qc-'+k).value=cfg.touchLayout[k];qcApplyTouch();qc15RangeLabels()};
 for(const k of qcTouchSettings)$('qc-'+k).oninput=e=>{cfg.touchLayout[k]=Number(e.target.value);qcApplyTouch();qcPreviewTouch();store('qc_cfg',cfg)};
 $('qc-reset-touch').onclick=()=>{cfg.touchLayout=qcDefaultTouch();refresh();qcPreviewTouch();store('qc_cfg',cfg)};
 $('qc-reset-keys').onclick=()=>{cfg.hotkeys={...qcBaseKeys};qcListening=null;resetControls();$('qc-key-status').textContent='';qcRenderKeys();store('qc_cfg',cfg)};
 $('qc-sprint-fov').checked=cfg.sprintFov;
 $('qc-sprint-fov').onchange=e=>{cfg.sprintFov=e.target.checked;store('qc_cfg',cfg);if(!cfg.sprintFov)qcTickSpyglass(0,true)};
 $('fov').value=cfg.fov;$('fov').oninput=e=>{cfg.fov=qcSettingNumber(e.target.value,75,45,110);qcTickSpyglass(0,true);qc15PreviewMenuFov();store('qc_cfg',cfg)};
 refresh();
}
