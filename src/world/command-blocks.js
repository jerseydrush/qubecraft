'use strict';
// Saved command block configuration uses the existing in-game command dispatcher.
// Only this independent parser entry point accepts long commands; chat / room limits stay intact.
const QC_CB_IDS=[13460,13466,13472],QC_CB_CART_ID=13478,QC_CB_MAX=4096,QC_CB_MAX_BLOCKS=128,QC_CB_TICK_BUDGET=16;
const QC_CB_KINDS=['impulse','chain','repeating'];
const QC_CB_NAMES=[
 ['Command Block','Командный блок','Командний блок','Bloque de comandos'],
 ['Chain Command Block','Цепной командный блок','Ланцюговий командний блок','Bloque de comandos en cadena'],
 ['Repeating Command Block','Повторяющий командный блок','Повторювальний командний блок','Bloque de comandos repetitivo']
];
const qcCBRows=new Map(),qcCBForms=new Map();
for(const [index,base] of QC_CB_IDS.entries())for(let dir=0;dir<6;dir++)qcCBForms.set(base+dir,{base,dir,kind:QC_CB_KINDS[index]});
let qcCBOrigin=null,qcCBExec=null,qcCBLastChat=-Infinity,qcCBBudgetAt=-1,qcCBBudgetWorld=null,qcCBBudget=0,qcCBCursor=0,qcCBDialog=null;
const qcCBItem=id=>qcCBForms.has(id)||id===QC_CB_CART_ID;
const qcCBHost=()=>worldLoaded&&worldConfig.allowCheats!==false&&!(typeof qc15Guest==='function'&&qc15Guest())&&!(typeof qc15Remote==='function'&&qc15Remote());
const qcCBCanEdit=()=>qcCBHost()&&gameMode==='creative'&&P.hp>0;
function qcCBInstall(){
 const colors=[['#a55c37','#d5925b'],['#376b56','#66aa85'],['#64508d','#9a77c6']];
 const occupied=new Set(qcAtlasTileRegistry.inspect(T).claims.map(([tile])=>tile));
 for(const tiles of Object.values(T))for(const tile of tiles)occupied.add(tile);
 const slots=[];
 for(let tile=3*TILES-1;tile>=2*TILES&&slots.length<6;tile--)if(!occupied.has(tile))slots.push(tile);
 if(slots.length!==6)throw Error('Not enough command block atlas slots');
 for(const [i,base] of QC_CB_IDS.entries()){
  const [body,light]=colors[i],side=slots[i*2],front=slots[i*2+1];
  for(const [tile,face] of [[side,false],[front,true]]){
   qcAtlasClaim(tile,'command-block/'+i+'/'+Number(face));COL[tile]=body;
   const X=qcAtlasTileX(tile),Y=qcAtlasPixelY(tile);
   const tileFill=(color,x,y,w,h)=>{cx.fillStyle=color;cx.fillRect(X+x,Y+y,w,h)};
   tileFill('#41313c',0,0,16,16);tileFill(body,1,1,14,14);tileFill(light,2,2,12,1);
   tileFill('#41313c',3,4,10,8);tileFill('#262c39',4,5,8,6);
   if(face){tileFill(light,6,7,4,2);tileFill(light,8,6,2,4);tileFill('#fff2c2',9,7,2,2)}
   else for(const [x,y,color] of [[5,6,'#f5af77'],[8,6,'#83c7b5'],[10,7,'#e4837d'],[6,9,'#9085c6'],[9,9,'#e8d39e']])tileFill(color,x,y,1,1);
   for(const [x,y] of [[2,2],[13,2],[2,13],[13,13]])tileFill('#f5ca9a',x,y,1,1);
  }
  for(let dir=0;dir<6;dir++){
   const id=base+dir;T[id]=[side,front,side];
   qcRSForms.set(id,{kind:'commandBlock',base,item:base,dir,commandFront:front,commandSide:side});
  }
  qcNameItem(base,QC_CB_NAMES[i]);
 }
 tex.needsUpdate=true;
}
function qcCBParse(input){
 if(typeof input!=='string'||input.length>QC_CB_MAX||/[\u0000-\u001f\u007f]/u.test(input))return null;
 const trimmed=input.trim();if(!trimmed)return {raw:'',head:''};
 const raw=trimmed.startsWith('/')?trimmed:'/'+trimmed;
 const entry=QCCommandSyntax.parse(raw,QC_CB_MAX);
 if(!entry||!QCCommandSyntax.known.has(entry.head)||['op','unop','dimension','me','tick'].includes(entry.head))return null;
 return entry;
}
function qcCBClean(input){return qcCBParse(input)?input.trim():null}
function qcCBReport(ok){if(qcCBExec)qcCBExec.ok=Boolean(ok);return ok}
function qcCBCapture(message){
 if(!qcCBExec)return false;
 qcCBExec.output=String(message).slice(0,QC_CB_MAX);return true;
}
function qcCBExecute(input,origin){
 if(!qcCBHost()||qcCBExec||!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isFinite))return {ok:false,output:''};
 const entry=qcCBParse(input);
 if(!entry?.head)return {ok:false,output:entry?'':'Invalid or disallowed command'};
 if(qcCBBudgetWorld!==data||qcCBBudgetAt!==qcRSTime){qcCBBudgetWorld=data;qcCBBudgetAt=qcRSTime;qcCBBudget=0}
 if(qcCBBudget>=QC_CB_TICK_BUDGET)return {ok:false,output:'',skipped:true};
 qcCBBudget++;
 const result={ok:false,output:''};
 qcCBOrigin=origin;qcCBExec=result;
 try{
  if(entry.head==='say'){
   result.ok=!!entry.body.trim();if(result.ok)addChat(entry.body);
  }else qcDispatchGameCommand(entry);
 }catch(error){console.warn('Command block dispatch failed',entry.head,error);result.ok=false;result.output='Command failed.'}
 finally{qcCBOrigin=null;qcCBExec=null}
 // Save their last result immediately, but avoid dispatching repeat-clock spam
 // into the chat renderer and sessionStorage at twenty messages per second.
 if(result.output&&gamerules.commandBlockOutput!==false&&qcRSTime-qcCBLastChat>=.25){
  qcCBLastChat=qcRSTime;addChat('['+qc13Text('Command Block','Командный блок','Командний блок','Bloque de comandos')+'] '+result.output);
 }
 return result;
}
const qcCBEmpty=kind=>({command:'',always:kind==='chain',conditional:false,output:'',powered:false,ok:false});
function qcCBSave(){
 return [...qcCBRows].flatMap(([key,{command,always,conditional}])=>qcCBForms.has(data[key])?[[key,command,always,conditional]]:[]);
}
function qcCBRestore(s){
 qcCBRows.clear();qcCBCursor=0;qcCBBudgetWorld=null;qcCBLastChat=-Infinity;
 for(const row of (Array.isArray(s?.qcCommandBlocks)?s.qcCommandBlocks:[]).slice(0,QC_CB_MAX_BLOCKS)){
  if(!Array.isArray(row)||!Number.isInteger(row[0])||row[0]<0||row[0]>=data.length)continue;
  const form=qcCBForms.get(data[row[0]]),command=qcCBClean(row[1]);if(!form||command===null)continue;
  qcCBRows.set(row[0],{...qcCBEmpty(form.kind),command,always:row[2]===true,conditional:row[3]===true});
 }
}
function qcCBChanged(k,was,id){
 if(qcCBForms.has(was)&&!qcCBForms.has(id)||qcCBForms.get(was)?.base!==qcCBForms.get(id)?.base)qcCBRows.delete(k);
}
function qcCBRunLine(key){
 const row=qcCBRows.get(key),form=qcCBForms.get(data[key]);if(!row||!form)return;
 const p=qcRSPos(key),ahead=QC_RS_DIR[form.dir];
 const prior=qcRSKey(qcRSVec(p,ahead,-1));
 const result=row.conditional&&!qcCBRows.get(prior)?.ok?{ok:false,output:''}:
  qcCBExecute(row.command,[p[0]+.5,p[1]+.5,p[2]+.5]);
 if(!result.skipped){row.ok=result.ok;row.output=result.output}
 return result;
}
function qcCBTick(){
 if(!qcCBHost()||!qcCBRows.size)return;
 const rows=[...qcCBRows.keys()],start=qcCBCursor%rows.length;
 for(let i=0;i<rows.length;i++){
  const key=rows[(start+i)%rows.length],form=qcCBForms.get(data[key]),row=qcCBRows.get(key);
  if(!form||!row||form.kind==='chain')continue;
  const p=qcRSPos(key),powered=row.always||qcRSDirect(p,data[key]);
  if(!powered){row.powered=false;continue}
  if(form.kind==='impulse'&&row.powered)continue;
  const first=qcCBRunLine(key);if(first?.skipped){qcCBCursor=start+i;return}
  row.powered=true;
  let head=p,dir=form.dir;const seen=new Set([key]);
  for(let n=1;n<QC_CB_TICK_BUDGET;n++){
   const next=qcRSVec(head,QC_RS_DIR[dir]),k=qcRSKey(next),target=qcCBForms.get(data[k]),config=qcCBRows.get(k);
   if(target?.kind!=='chain'||seen.has(k))break;
   if(config&&(config.always||qcRSDirect(next,data[k]))){
    const result=qcCBRunLine(k);if(result?.skipped)break;
   }else if(config)config.ok=false;
   seen.add(k);head=next;dir=target.dir;
  }
 }
 qcCBCursor=(start+1)%rows.length;
}
function qcCBEditor(config,saveFn,currentFn,title,{modes=true,kind=null}={}){
 if(qcCBDialog||!qcCBCanEdit()||!currentFn())return false;
 const restart=playing,labels=qc13Text(['Command','Always active','Conditional','Previous output','Done','Cancel','Invalid command or configuration limit reached. Room operator changes, dimension travel and add-on commands cannot run here.'],
  ['Команда','Всегда активен','Условный','Предыдущий результат','Готово','Отмена','Недопустимая команда или достигнут лимит блоков.'],
  ['Команда','Завжди активний','Умовний','Попередній результат','Готово','Скасувати','Недійсна команда або досягнуто ліміт блоків.'],
  ['Comando','Siempre activo','Condicional','Resultado anterior','Listo','Cancelar','Comando no válido o límite de bloques alcanzado.']);
 resetControls();playing=false;qc14ReleaseMouse();
 const cover=document.createElement('div');cover.id='qc-cb-dialog';cover.setAttribute('role','dialog');cover.setAttribute('aria-modal','true');cover.setAttribute('aria-label',title);
 cover.style.cssText='position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:12px;background:#071324cb;touch-action:auto';
 const form=document.createElement('form');form.style.cssText='box-sizing:border-box;width:min(580px,100%);max-height:calc(100dvh - 24px);overflow:auto;display:grid;gap:9px;padding:14px;border:1px solid #758ba8;border-radius:12px;background:#213049;color:white;touch-action:pan-y';
 const heading=document.createElement('strong');heading.textContent=title;
 const field=document.createElement('label');field.textContent=labels[0];
 const input=document.createElement('textarea');input.maxLength=QC_CB_MAX;input.rows=4;input.value=config.command||'';
 input.spellcheck=false;input.autocapitalize='off';input.wrap='soft';input.style.cssText='display:block;width:100%;box-sizing:border-box;resize:vertical;padding:8px;font:16px monospace;user-select:text;-webkit-user-select:text;touch-action:pan-y';
 input.setAttribute('aria-label',labels[0]);field.append(input);
 const options=(label,value)=>{const wrap=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=!!value;wrap.append(check,' '+label);return [wrap,check]};
 const [active,always]=options(labels[1],config.always),[condition,conditional]=options(labels[2],config.conditional);
 const typeLabel=document.createElement('label'),select=document.createElement('select');
 typeLabel.textContent=qc13Text('Block type','Тип блока','Тип блока','Tipo de bloque')+' ';
 select.setAttribute('aria-label',typeLabel.textContent.trim());
 select.style.cssText='max-width:100%;font:inherit;padding:5px;background:#243653;color:white;border:1px solid #758ba8;border-radius:6px';
 if(modes&&QC_CB_KINDS.includes(kind)){
  for(const [i,base] of QC_CB_IDS.entries()){
   const option=document.createElement('option');option.value=QC_CB_KINDS[i];option.textContent=tr().items[base]||QC_CB_NAMES[i][0];select.append(option);
  }
  select.value=kind;typeLabel.append(select);
 }
 const previous=document.createElement('output');previous.textContent=labels[3]+': '+(config.output||'');previous.style.cssText='overflow-wrap:anywhere;max-height:18dvh;overflow:auto';
 const status=document.createElement('span');status.setAttribute('aria-live','polite');
 const buttons=document.createElement('div');buttons.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';
 const done=document.createElement('button'),cancel=document.createElement('button');done.type='submit';done.textContent=labels[4];cancel.type='button';cancel.textContent=labels[5];
 const close=()=>{cover.remove();qcCBDialog=null;resetControls();playing=restart&&worldLoaded;if(playing)lock()};
 cancel.onclick=close;
 cover.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}});
 cover.addEventListener('keyup',e=>e.stopPropagation());
 form.onsubmit=e=>{
  e.preventDefault();
  if(!qcCBCanEdit()||!currentFn()){close();return}
  const command=qcCBClean(input.value);
  if(command===null||saveFn({command,always:always.checked,conditional:conditional.checked,...(select.value?{kind:select.value}:{})})===false){status.textContent=labels[6];return}
  dirty=true;save();close();
 };
 buttons.append(done,cancel);form.append(heading);if(select.value)form.append(typeLabel);form.append(field);if(modes)form.append(active,condition);form.append(previous,status,buttons);cover.append(form);
 document.body.append(cover);qcCBDialog=cover;input.focus();return true;
}
function qcCBUse(p,id){
 const form=qcCBForms.get(id);if(!form||sneakDown())return false;
 if(!qcCBCanEdit()){
  if(!qc15Remote())showItemToast(qc13Text('Creative mode with cheats is required.','Нужен творческий режим с читами.','Потрібен творчий режим із читами.','Requiere modo creativo con trucos.'));
  return true;
 }
 const key=idx(...p),world=data,initial=qcCBRows.get(key)||qcCBEmpty(form.kind);
 qcCBEditor(initial,row=>{
  if(!qcCBRows.has(key)&&qcCBRows.size>=QC_CB_MAX_BLOCKS)return false;
  const {kind,...config}=row,base=QC_CB_IDS[QC_CB_KINDS.indexOf(kind)]??form.base,next=base+form.dir;
  if(next!==id){setBlock(...p,next,true);if(get(...p)!==next)return false}
  qcCBRows.set(key,{...initial,...config,powered:false,ok:false});return true;
 },()=>world===data&&get(...p)===id&&Math.hypot(P.x-p[0]-.5,P.y+eyeOffset-p[1]-.5,P.z-p[2]-.5)<=7,tr().items[form.base],{kind:form.kind});
 return true;
}
