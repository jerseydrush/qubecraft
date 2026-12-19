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
  b.textContent=(i<13?names[i]:names[13]+' '+(i-12))+': '+cfg.hotkeys[k].replace(/^(Key|Digit)/,'').replace(/Left$/,'');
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
function qcApplyControlsLanguage(){
 const t=qcMenuText[cfg.lang],ids=['fov','touch-layout','jx','jy','ax','ay','key-settings'];
 ids.forEach((id,i)=>{$('lbl-'+id).textContent=t[i]});
 $('qc-reset-touch').textContent=$('qc-reset-keys').textContent=t[7];
 $('lbl-qc-sprint-fov').textContent=({en:'Wider FOV while sprinting',ru:'Расширять угол обзора при беге',uk:'Розширювати кут огляду під час бігу',es:'Ampliar el campo de visión al correr'})[cfg.lang];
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
 for(const el of copy.querySelectorAll('[id]')){el.classList.add('qc-preview-'+el.id);el.removeAttribute('id');el.removeAttribute('style')}
 p.replaceChildren(copy);p.hidden=false;clearTimeout(qcPreviewTouchTimer);
 qcPreviewTouchTimer=setTimeout(()=>{p.hidden=true},2400);
}
function qcSetupControls(){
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
