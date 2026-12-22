'use strict';
const QC_ADDON_STORE='qc_addons_v1';
const qcAddonInstalled=new Map();
const qcAddonInitial=load(QC_ADDON_STORE);
if(Array.isArray(qcAddonInitial))for(const candidate of qcAddonInitial.slice(0,QCAddonSchema.MAX_MODS)){
 try{
  const checked=QCAddonSchema.manifest(candidate);
  qcAddonInstalled.set(QCAddonSchema.key(checked),checked);
 }catch{}
}
let qcAddonActive=null,qcAddonHookAt=0,qcAddonLastError='';
const qcAddonCatalog=()=>Array.from(qcAddonInstalled.values());
const qcAddonSelection=config=>QCAddonSchema.requirements(config?.addons);
const qcAddonAvailable=()=>Array.from(qcAddonInstalled.keys()).sort();
const qcAddonHandshake=room=>{const availableAddons=qcAddonAvailable(),requiredAddons=room.host?qcAddonWorldWire():[];return {...(availableAddons.length?{availableAddons}:{}),...(requiredAddons.length?{requiredAddons}:{})}};
const qcAddonWorldWire=()=>qcAddonSelection(typeof worldConfig==='undefined'?null:worldConfig).map(QCAddonSchema.key).sort();
const qcAddonFindItem=name=>qcAddonActive?.byName.get(String(name).toLowerCase())?.id??null;
const qcAddonAliases=()=>Array.from(qcAddonActive?.commands.keys()||[]);
const qcAddonItemIds=()=>Array.from(qcAddonActive?.byId.keys()||[]);
function qcAddonPlan(config){
 const packages=QCAddonSchema.resolve(qcAddonSelection(config),qcAddonInstalled);
 const byName=new Map(),byId=new Map(),commands=new Map(),recipes=[],events=[];
 for(const addon of packages){
  for(const [kind,registry] of [['block',addon.blocks],['item',addon.items]])for(const row of registry){
   const name=addon.id+'/'+row.id,id=QCAddonSchema.runtimeId(name);
   if(byId.has(id)||((Object.hasOwn(T,id)||Object.hasOwn(ITEM_EMOJI,id))&&!qcAddonActive?.byId.has(id)))throw Error('Addon ID collision: '+name+(byId.has(id)?' ↔ '+byId.get(id).name:''));
   if(kind==='block'&&(!Object.hasOwn(T,row.like)||SHAPED.has(row.like)||soft(row.like)||QC_GLASS.has(row.like)||isLeaf(row.like)))throw Error('Only vanilla full cubes can supply block textures: '+name);
   const entry={id,name,row,kind};byName.set(name,entry);byId.set(id,entry);
  }
 }
 const lookup=(source,addon)=>{
  if(typeof source==='number'){if(validItem(source))return source;throw Error('Unknown vanilla item '+source)}
  const name=source.includes('/')?source:addon.id+'/'+source,entry=byName.get(name);
  if(!entry||!name.startsWith(addon.id+'/')&&!Object.hasOwn(addon.dependencies,name.split('/')[0]))throw Error('Unknown or undeclared addon item: '+name);
  return entry.id;
 };
 for(const addon of packages){
  for(const record of addon.recipes){
   const [out,count]=record.result;
   const consumed=new Map();
   for(const [source,n] of record.ingredients){const id=lookup(source,addon);consumed.set(id,n+(consumed.get(id)||0))}
   if([...consumed.values()].some(n=>n>64))throw Error('Recipe ingredient exceeds stack limit: '+addon.id);
   recipes.push({out:lookup(out,addon),n:count,req:[...consumed],qcAddon: true});
  }
  for(const row of addon.commands)commands.set('/'+addon.id+'/'+row.id,row.message);
  for(const row of addon.events)events.push({...row,block:row.block===undefined?null:lookup(row.block,addon)});
 }
 return {packages,byName,byId,commands,recipes,events};
}
function qcAddonCheckProfile(config){try{qcAddonPlan(config);return ''}catch(e){return e.message}}
function qcAddonValidateTransition(before,after){
 try{
  const old=qcAddonSelection(before).map(QCAddonSchema.key),next=qcAddonPlan(after).packages.map(QCAddonSchema.key);
  if(old.some(required=>!next.includes(required)))return qc13Text('Existing worlds cannot remove or replace required addons. Duplicate or start another world instead.','В существующем мире нельзя убрать или заменить обязательный мод.');
  return '';
 }catch(e){return e.message}
}
function qcAddonActivate(plan){
 const entries=QCAddonSchema.requirements(plan.packages.map(({id,version,hash})=>({id,version,hash})));
 const signature=entries.map(QCAddonSchema.key).join(',');
 if(qcAddonActive?.signature===signature)return entries;
 if(qcAddonActive){
  for(const {id} of qcAddonActive.byId.values()){
   qcAddonDiscardItemView(id);
   delete T[id];delete ITEM_EMOJI[id];
   for(const language of Object.values(I18N))delete language.items[id];
  }
  for(let i=RECIPES.length-1;i>=0;i--)if(RECIPES[i].qcAddon===true)RECIPES.splice(i,1);
 }
 plan.signature=signature;qcAddonActive=plan;qcAddonHookAt=0;
 for(const {id,row,kind} of plan.byId.values()){
  if(kind==='block')T[id]=T[row.like].slice();else ITEM_EMOJI[id]=row.icon;
  for(const language of Object.values(I18N))language.items[id]=row.name;
 }
 RECIPES.push(...plan.recipes);
 return entries;
}
function qcAddonDiscardItemView(id){
 qcItemArt.delete(id);
 const texture=qcDropTextures.get(id);if(texture){texture.dispose();qcDropTextures.delete(id)}
 for(const cache of [qcDropModels,qcHeldModels,qcOffModels]){
  const model=cache.get(id);if(!model)continue;
  disposeMesh(model,model.geometry===handCard);cache.delete(id);
 }
 const card=handMaterials.get('item'+id);
 if(card){card.map?.dispose();card.dispose();handMaterials.delete('item'+id)}
 if(handId===id){handId=null;handItem=null}
 if(qcOffModelKey===id){qcOffModelKey=null;qcOffModel=null}
}
function qcAddonCommand(raw){
 const message=qcAddonActive?.commands.get(String(raw).trim().toLowerCase());
 if(!message)return false;
 addChat(message);return true;
}
function qcAddonEvent(event,block=null){
 if(!qcAddonActive?.events.length)return;
 const now=performance.now();
 if(event!=='world:load'&&now-qcAddonHookAt<1250)return;
 let count=0;for(const x of qcAddonActive.events)if(x.on===event&&(x.block===null||x.block===block)){
  addChat(x.message);if(++count===3)break;
 }
 if(count)qcAddonHookAt=now;
}
function qcAddonInstall(raw){
 const parsed=QCAddonSchema.manifest(raw),handle=QCAddonSchema.key(parsed);
 const same=qcAddonCatalog().find(p=>p.id===parsed.id&&p.version===parsed.version);
 if(same&&same.hash!==parsed.hash)throw Error('This ID/version already exists with different content. Increase the version.');
 if(!qcAddonInstalled.has(handle)&&qcAddonInstalled.size>=QCAddonSchema.MAX_MODS)throw Error('Addon library limit reached');
 const next=new Map(qcAddonInstalled);next.set(handle,parsed);
 if(!store(QC_ADDON_STORE,Array.from(next.values())))throw Error('Not enough browser storage for the addon');
 qcAddonInstalled.set(handle,parsed);return parsed;
}
function qcAddonMount(container,selection,onChange){
 let chosen=qcAddonSelection({addons:selection});
 const list=document.createElement('div'),status=document.createElement('div'),input=document.createElement('input');
 status.className='note';status.setAttribute('role','status');
 input.type='file';input.accept='.json,.qcaddon,application/json';
 function render(){
  list.replaceChildren();
  for(const addon of qcAddonCatalog().sort((a,b)=>a.name.localeCompare(b.name)||a.version.localeCompare(b.version))){
   const entry={id:addon.id,version:addon.version,hash:addon.hash};
   const label=document.createElement('label'),box=document.createElement('input');box.type='checkbox';
   box.checked=chosen.some(p=>QCAddonSchema.key(p)===QCAddonSchema.key(entry));
   label.append(box,document.createTextNode(addon.name+' · '+addon.id+' @ '+addon.version));
   box.onchange=()=>{
    const next=chosen.filter(p=>p.id!==entry.id);if(box.checked)next.push(entry);
    chosen=qcAddonSelection({addons:next});status.textContent=qcAddonCheckProfile({addons:chosen});onChange(chosen.slice());render();
   };
   list.append(label);
  }
  for(const entry of chosen)if(!qcAddonInstalled.has(QCAddonSchema.key(entry))){
   const need=document.createElement('p');need.className='note';need.textContent=qc13Text('Missing addon: ','Отсутствует дополнение: ','Відсутнє доповнення: ','Falta el complemento: ')+entry.id+' @ '+entry.version;list.append(need);
  }
  if(!list.children.length)list.textContent=qc13Text('No data addons installed. Import a manifest below.','Дата-моды не установлены. Импортируй JSON-манифест ниже.');
 }
 input.onchange=async()=>{
  const file=input.files?.[0];input.value='';if(!file)return;
  try{
   if(file.size>QCAddonSchema.MAX_BYTES)throw Error('Manifest exceeds size limit');
   const addon=qcAddonInstall(await file.text());
   status.textContent=addon.name+' · '+addon.version;render();
  }catch(error){status.textContent=error.message;}
 };
 const title=document.createElement('p');title.className='note';
 title.textContent=qc13Text('Data only: no scripts, URLs or executable mods.','Только данные: без скриптов и исполняемых модов.');
 container.replaceChildren(title,list,input,status);render();
}
