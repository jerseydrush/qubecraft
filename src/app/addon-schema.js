'use strict';
(function (scope) {
 const identifier=/^[a-z][a-z0-9_-]{0,23}:[a-z][a-z0-9_-]{0,23}$/;
 const slug=/^[a-z][a-z0-9_-]{0,23}$/;
 const version=/^(?:0|[1-9]\d{0,3})\.(?:0|[1-9]\d{0,3})\.(?:0|[1-9]\d{0,3})$/;
 const wireKey=/^[a-z][a-z0-9_-]{0,23}:[a-z][a-z0-9_-]{0,23}@(?:0|[1-9]\d{0,3})\.(?:0|[1-9]\d{0,3})\.(?:0|[1-9]\d{0,3})#[0-9a-f]{8}$/;
 const permissions=new Set(['blocks','items','recipes','commands','events']);
 const START=16384,SIZE=49151, MAX_MODS=24;
 const MAX_BYTES=131072;
 const isRecord=v=>v&&Object.getPrototypeOf(v)===Object.prototype;
 const text=(input,max)=>typeof input==='string'&&input.trim().length>0&&input.length<=max&&!/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(input);
 const ref=value=>Number.isInteger(value)&&value>0&&value<START||typeof value==='string'&&(/^[a-z][a-z0-9_-]{0,23}:[a-z][a-z0-9_-]{0,23}\/[a-z][a-z0-9_-]{0,23}$/.test(value)||slug.test(value));
 function assert(on,label){if(!on)throw Error(label)}
 function list(data,size){assert(Array.isArray(data)&&data.length<=size,'Invalid array');return data}
 function hash(s){
  let value=2166136261;for(let i=0;i<s.length;i++){value^=s.charCodeAt(i);value=Math.imul(value,16777619)}
  return (value>>>0).toString(16).padStart(8,'0');
 }
 const runtimeId=key=>START+Number.parseInt(hash(key),16)%SIZE;
 const key=(p)=>p.id+'@'+p.version+'#'+p.hash;
 const pair=x=>Array.isArray(x)&&x.length===2&&ref(x[0])&&Number.isInteger(x[1])&&x[1]>0&&x[1]<=64;
 function manifest(raw){
  if(typeof raw==='string'){assert(raw.length<=MAX_BYTES,'Manifest exceeds size limit');raw=JSON.parse(raw)}
  assert(isRecord(raw)&&raw.apiVersion===1&&typeof raw.id==='string'&&identifier.test(raw.id)&&typeof raw.version==='string'&&version.test(raw.version),'Invalid addon ID, version or API version');
  assert(text(raw.name,64),'Invalid addon name');
  const granted=list(raw.permissions||[],5).slice().sort();
  assert(granted.every(p=>permissions.has(p))&&new Set(granted).size===granted.length,'Unknown or duplicate permission');
  const dependencies=raw.dependencies??{};
  assert(isRecord(dependencies)&&Object.keys(dependencies).length<=12,'Invalid dependencies');
  const deps=Object.entries(dependencies).sort(([a],[b])=>a<b?-1:a>b?1:0);
  for(const [id,v] of deps)assert(identifier.test(id)&&id!==raw.id&&typeof v==='string'&&version.test(v),'Invalid dependency');
  const contents={};
  for(const name of permissions){
   contents[name]=list(raw[name]??[],name==='events'?8:32);
   assert(!contents[name].length||granted.includes(name),'Missing permission: '+name);
  }
  const things=new Set(),cmd=new Set();
  const blocks=contents.blocks.map(row=>{
   assert(isRecord(row)&&typeof row.id==='string'&&slug.test(row.id)&&!things.has(row.id)&&text(row.name,64)&&Number.isInteger(row.like)&&row.like>0&&row.like<START,'Invalid or duplicate block');
   things.add(row.id);return {id:row.id,name:row.name,like:row.like};
  });
  const items=contents.items.map(row=>{
   assert(isRecord(row)&&typeof row.id==='string'&&slug.test(row.id)&&!things.has(row.id)&&text(row.name,64)&&(row.icon===undefined||text(row.icon,8)),'Invalid or duplicate item');
   things.add(row.id);return {id:row.id,name:row.name,icon:row.icon??'◆'};
  });
  const recipes=contents.recipes.map(row=>{
   assert(isRecord(row)&&pair(row.result)&&Array.isArray(row.ingredients)&&row.ingredients.length>0&&row.ingredients.length<=9&&row.ingredients.every(pair),'Invalid recipe');
   return {result:row.result.slice(),ingredients:row.ingredients.map(p=>p.slice())};
  });
  const commands=contents.commands.map(row=>{
   assert(isRecord(row)&&typeof row.id==='string'&&slug.test(row.id)&&!cmd.has(row.id)&&text(row.message,240),'Invalid or duplicate command');
   cmd.add(row.id);return {id:row.id,message:row.message};
  });
  const events=contents.events.map(row=>{
   assert(isRecord(row)&&['world:load','block:change'].includes(row.on)&&text(row.message,180)&&(row.block===undefined||ref(row.block)),'Invalid event hook');
   return {on:row.on,message:row.message,...(row.block===undefined?{}:{block:row.block})};
  });
  const clean={id:raw.id,name:raw.name,version:raw.version,apiVersion:1,dependencies:Object.fromEntries(deps),permissions:granted,blocks,items,recipes,commands,events};
  const serialized=JSON.stringify(clean);assert(serialized.length<=MAX_BYTES,'Manifest exceeds size limit');
  return {...clean,hash:hash(serialized)};
 }
 function wire(value){
  if(value===undefined)return [];
  assert(Array.isArray(value)&&value.length<=MAX_MODS&&value.every(v=>typeof v==='string'&&wireKey.test(v)),'Invalid addon list');
  assert(new Set(value).size===value.length,'Duplicate addon');
  return value.slice().sort();
 }
 function requirements(value){
  if(value===undefined)return [];
  const pairs=list(value,MAX_MODS);
  for(const entry of pairs)assert(isRecord(entry)&&typeof entry.id==='string'&&typeof entry.version==='string'&&typeof entry.hash==='string'&&wireKey.test(key(entry)),'Invalid addon requirement');
  assert(new Set(pairs.map(p=>p.id)).size===pairs.length,'Duplicate addon package');
  return pairs.map(({id,version,hash})=>({id,version,hash})).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 }
 function resolve(selection,catalog){
  const deps=requirements(selection),preferred=new Map(deps.map(x=>[x.id,x])),active=new Map(),visiting=new Set();
  function visit(entry){
   const installed=catalog.get(key(entry));
   assert(installed,'Missing addon: '+entry.id+' @ '+entry.version);
   assert(!visiting.has(entry.id),'Circular dependency: '+entry.id);
   if(active.has(entry.id)){assert(key(active.get(entry.id))===key(entry),'Conflicting addon versions: '+entry.id);return;}
   visiting.add(entry.id);
   for(const [id,wanted] of Object.entries(installed.dependencies)){
    const locked=preferred.get(id);
    const match=locked||(Array.from(catalog.values()).find(p=>p.id===id&&p.version===wanted));
    assert(match&&match.version===wanted,'Missing dependency: '+id+' @ '+wanted);
    visit(match);
   }
   visiting.delete(entry.id);active.set(entry.id,installed);
  }
  for(const entry of deps)visit(entry);
  return Array.from(active.values()).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 }
 scope.QCAddonSchema=Object.freeze({manifest,hash,key,runtimeId,wire,requirements,resolve,START,MAX_MODS,MAX_BYTES});
})(globalThis);