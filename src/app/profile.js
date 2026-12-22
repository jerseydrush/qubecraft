'use strict';
const QC_PROFILE_KEY='qc_player_profile_v1';
const qcProfileClean=value=>String(value??'').trim().replace(/[^\p{L}\p{N}_-]/gu,'').slice(0,24);
let qcProfileSaved=qcProfileClean(load(QC_PROFILE_KEY)?.nick||load('qc15_nick'));
const qcProfileName=()=>qcProfileSaved||'Player';
function qcProfileSave(value){
 const clean=qcProfileClean(value);if(!clean)return false;
 qcProfileSaved=clean;store(QC_PROFILE_KEY,{nick:clean});store('qc15_nick',clean);
 if(typeof qc15Nick!=='undefined')qc15Nick.value=clean;
 if(typeof qcProfileTranslate==='function')qcProfileTranslate();
 return true;
}
let qcProfileScreen=null,qcLanguageScreen=null,qcProfileField=null,qcProfileBack=null,qcProfileNext=null,qcProfilePrevious=null;
let qcProfileMenuButton=null,qcLanguageMenuButton=null;
const qcProfileRows=[];
function qcProfileLabel(el,names){qcProfileRows.push([el,names]);el.textContent=qc13Text(...names);return el}
function qcProfileElt(parent,tag){const el=document.createElement(tag);parent?.append(el);return el}
function qcProfileButton(parent,names,handler){
 const btn=qcProfileLabel(qcProfileElt(parent,'button'),names);btn.type='button';btn.onclick=handler;return btn;
}
function qcProfileTranslate(){
 for(const [el,words] of qcProfileRows)el.textContent=qc13Text(...words);
 if(qcProfileMenuButton)qcProfileMenuButton.textContent=qc13Text('Profile','Профиль','Профіль','Perfil')+' · '+qcProfileName();
 if(typeof qc15ProfileButton!=='undefined')qc15ProfileButton.textContent=qc13Text('Player','Игрок','Гравець','Jugador')+': '+qcProfileName();
 if(qcProfileField){qcProfileField.placeholder=qc13Text('Player','Игрок','Гравець','Jugador');qcProfileField.setAttribute('aria-label',qc13Text('Nickname','Ник','Нік','Apodo'));}
 if(qcLanguageScreen){const select=qcLanguageScreen.querySelector('select');if(select)select.value=cfg.lang;}
}
function qcProfileOpen(from=$('menu'),next=null){
 if(!qcProfileScreen)return;
 qcProfilePrevious=from;qcProfileNext=next;qcProfileField.value=qcProfileSaved;
 qcProfileField.setCustomValidity('');
 from?.classList.add('hide');qcProfileScreen.classList.remove('hide');qcProfileTranslate();
 if(!touch)qcProfileField.focus({preventScroll:true});
}
function qcProfileClose(saveValue=false){
 if(!qcProfileScreen)return;
 if(saveValue&&!qcProfileSave(qcProfileField.value||qcProfileName())){
  qcProfileField.setCustomValidity(qc13Text('Use letters, numbers, underscore or hyphen.','Используй буквы, цифры, нижнее подчёркивание или дефис.','Використай літери, цифри, підкреслення або дефіс.','Usa letras, números, guion o subrayado.'));
  qcProfileField.reportValidity();return;
 }
 const next=saveValue?qcProfileNext:null,from=qcProfilePrevious;
 qcProfileNext=null;qcProfilePrevious=null;qcProfileScreen.classList.add('hide');
 (from||$('menu')).classList.remove('hide');if(next)next();
}
function qcProfileInit(){
 if(qcProfileScreen)return;
 const menu=$('menu').querySelector('.panel'),section=qcProfileElt(document.body,'div');
 qcProfileScreen=section;section.id='qc-profile-screen';section.className='screen hide';
 const panel=qcProfileElt(section,'div');panel.className='panel';panel.setAttribute('role','dialog');
 qcProfileLabel(qcProfileElt(panel,'h2'),['Player profile','Профиль игрока','Профіль гравця','Perfil del jugador']);
 const form=qcProfileElt(panel,'form');form.className='qc-profile-form';
 const label=qcProfileElt(form,'label');
 qcProfileLabel(qcProfileElt(label,'span'),['Nickname','Ник','Нік','Apodo']);
 qcProfileField=qcProfileElt(label,'input');qcProfileField.type='text';qcProfileField.maxLength=24;qcProfileField.autocomplete='nickname';
 qcProfileField.autocapitalize='none';qcProfileField.spellcheck=false;qcProfileField.placeholder='Player';
 qcProfileField.oninput=()=>qcProfileField.setCustomValidity('');
 form.onsubmit=event=>{event.preventDefault();qcProfileClose(true)};
 const hint=qcProfileElt(panel,'p');hint.className='note';
 qcProfileLabel(hint,['Your nickname is used in solo and online worlds.','Этот ник используется и в одиночной игре, и в сети.','Цей нік використовується в одиночній і мережевій грі.','Tu apodo se usa tanto en solitario como en línea.']);
 const skin=$('qc-skin');if(skin){panel.append(skin);skin.open=true}
 const row=qcProfileElt(panel,'div');row.className='row';
 const save=qcProfileButton(row,['Save','Сохранить','Зберегти','Guardar'],()=>qcProfileClose(true));save.classList.add('main');
 qcProfileBack=qcProfileButton(row,['Back','Назад','Назад','Atrás'],()=>qcProfileClose(false));
 qcLanguageScreen=qcProfileElt(document.body,'div');qcLanguageScreen.id='qc-language-screen';qcLanguageScreen.className='screen hide';
 const langPanel=qcProfileElt(qcLanguageScreen,'div');langPanel.className='panel';langPanel.setAttribute('role','dialog');
 const languageTitle=qcProfileLabel(qcProfileElt(langPanel,'h2'),['Language','Язык','Мова','Idioma']);
 languageTitle.id='qc-language-title';langPanel.setAttribute('aria-labelledby',languageTitle.id);
 const languages=qcProfileElt(langPanel,'select');languages.id='lang';languages.setAttribute('aria-labelledby',languageTitle.id);
 for(const [code,name] of [['en','English'],['uk','Українська'],['ru','Русский'],['es','Español']])languages.add(new Option(name,code));
 const langBack=()=>{qcLanguageScreen.classList.add('hide');$('menu').classList.remove('hide')};
 languages.onchange=()=>{if(!Object.hasOwn(I18N,languages.value)||cfg.lang===languages.value)return;cfg.lang=languages.value;store('qc_cfg',cfg);applyLang()};
 qcProfileButton(langPanel,['Back','Назад','Назад','Atrás'],langBack);
 const actions=qcProfileElt(menu,'div');actions.className='qc-profile-actions';
 $('opts').insertAdjacentElement('beforebegin',actions);
 qcLanguageMenuButton=qcProfileButton(actions,['Language','Язык','Мова','Idioma'],()=>{$('menu').classList.add('hide');qcProfileTranslate();qcLanguageScreen.classList.remove('hide')});
 qcProfileMenuButton=qcProfileButton(actions,['Profile','Профиль','Профіль','Perfil'],()=>qcProfileOpen());
 qcProfileTranslate();
 document.addEventListener('click',event=>{
  if(!event.isTrusted||qcProfileSaved||!event.target.closest?.('#worlds-btn,#play,#qc15-multiplayer-menu'))return;
  const button=event.target.closest('button');if(!button)return;
  event.preventDefault();event.stopImmediatePropagation();qcProfileOpen($('menu'),()=>button.click());
 },true);
 addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  if(!qcProfileScreen.classList.contains('hide')){event.preventDefault();event.stopImmediatePropagation();qcProfileClose(false)}
  else if(!qcLanguageScreen.classList.contains('hide')){event.preventDefault();event.stopImmediatePropagation();langBack()}
 },true);
}
let qcOwnNameSprite=null,qcOwnNameText='';
function qcProfileDrawName(){
 if(typeof qc15Sprite!=='function')return;
 const name=qcProfileName();
 if(name!==qcOwnNameText||!qcOwnNameSprite){
  if(qcOwnNameSprite){qcWorldAvatar.remove(qcOwnNameSprite);qcOwnNameSprite.material.map?.dispose();qcOwnNameSprite.material.dispose()}
  qcOwnNameText=name;qcOwnNameSprite=qc15Sprite(name);qcWorldAvatar.add(qcOwnNameSprite);
 }
 qcOwnNameSprite.position.y=qc15Sleeping?.85:2.20;
}
