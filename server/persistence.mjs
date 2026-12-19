import { mkdir,open,readdir,readFile,rename,truncate } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { plainObject,roomCodePattern,validCheckpoint } from './validation.mjs';
import { WIRE_LIMIT } from './config.mjs';

const schema=1;
const maxFile=WIRE_LIMIT*3;
const fileSafetyMargin=64*1024;
const compactAfter=32;
const owns=(object,key)=>Object.hasOwn(object,key);
// Only complete, authoritative host transactions enter the journal. A voxel patch
// streamed to live guests is deliberately not a durable inventory transaction.
function objectDelta(oldObject,newObject){
 const changed=[],removed=[];
 for(const key of Object.keys(oldObject))if(!owns(newObject,key))removed.push(key);
 for(const [key,value] of Object.entries(newObject)){
  if(!owns(oldObject,key)||oldObject[key]!==value&&JSON.stringify(oldObject[key])!==JSON.stringify(value))changed.push([key,value]);
 }
 return {changed,removed};
}
function applyDelta(base,{changed,removed}){
 const copy=Object.assign(Object.create(null),base);
 for(const key of removed)delete copy[key];
 for(const [key,value] of changed)copy[key]=value;
 return copy;
}
function worldTransaction(oldWorld,world){
 if(!oldWorld||oldWorld.seed!==world.seed||oldWorld.dimension!==world.dimension||oldWorld.generatorVersion!==world.generatorVersion)return {world};
 const {edits:oldEdits,...old}=oldWorld,{edits:newEdits,...updated}=world;
 const fields=objectDelta(old,updated),edits=objectDelta(oldEdits,newEdits);
 const delta={fields,edits};
 return JSON.stringify(delta).length<JSON.stringify(world).length?{delta}:{world};
}
function validObjectDelta(change){
 return plainObject(change)&&Array.isArray(change.changed)&&Array.isArray(change.removed)&&
  change.changed.every(row=>Array.isArray(row)&&row.length===2&&typeof row[0]==='string')&&change.removed.every(key=>typeof key==='string');
}
function applyRecord(state,record){
 if(!plainObject(record)||record.schema!==schema||!Number.isSafeInteger(record.seq)||record.seq<=state.seq)return state;
 const next={...state,seq:record.seq};
 if(plainObject(record.meta))next.meta=record.meta;
 if(owns(record,'world')){
  if(record.world!==null&&!validCheckpoint(record.world))throw Error('Invalid checkpoint');
  next.world=record.world;
 }else if(record.delta&&next.world){
  if(!validObjectDelta(record.delta.fields)||!validObjectDelta(record.delta.edits))throw Error('Invalid journal entry');
  const edits=applyDelta(next.world.edits,record.delta.edits);
  next.world=applyDelta(next.world,record.delta.fields);
  next.world.edits=edits;
  if(!validCheckpoint(next.world))throw Error('Invalid checkpoint delta');
 }
 return next;
}
async function readOptional(path){
 try{return await readFile(path,'utf8');}catch(error){if(error.code==='ENOENT')return '';throw error;}
}
async function writeSynced(path,flags,body){
 const file=await open(path,flags,0o600);
 try{await file.writeFile(body,'utf8');await file.sync();}finally{await file.close();}
}
async function replaceFile(path,body){
 const tmp=path+'.tmp';
 await writeSynced(tmp,'w',body);
 await rename(tmp,path);
}
export function createRoomStore(directory,{onError=error=>console.error('Qubecraft room save:',error.message)}={}){
 const dir=resolve(directory);
 const saved=new Map(),pending=new Map();
 let queue=Promise.resolve(),timer,closed=false;
 const snapshot=code=>join(dir,code+'.snapshot.json'),journal=code=>join(dir,code+'.journal');
 const ready=(async()=>{
  await mkdir(dir,{recursive:true,mode:0o700});
  const files=await readdir(dir);
  const codes=new Set(files.map(name=>name.replace(/\.(?:snapshot\.json|journal)$/,'')).filter(code=>roomCodePattern.test(code)));
  for(const code of codes){
   let state={seq:0,meta:null,world:null},entries=0;
   try{
    const snapshotText=await readOptional(snapshot(code));
    if(Buffer.byteLength(snapshotText)>maxFile)throw Error('Snapshot too large');
    if(snapshotText)state=applyRecord(state,JSON.parse(snapshotText));
   }catch(error){onError(new Error(code+' snapshot: '+error.message));}
   try{
    const journalText=await readOptional(journal(code));
    if(Buffer.byteLength(journalText)>maxFile)throw Error('Journal too large');
    const lines=journalText.split('\n');
    let goodLength=0;
    // No newline means the last write may have been interrupted. Drop the whole
    // record rather than recovering a partial inventory or voxel update.
    for(const line of lines.slice(0,-1)){
     if(line){
      try{state=applyRecord(state,JSON.parse(line));entries++;}
      catch(error){onError(new Error(code+' journal: '+error.message));break;}
     }
     goodLength+=Buffer.byteLength(line)+1;
    }
    if(goodLength!==Buffer.byteLength(journalText))await truncate(journal(code),goodLength);
    if(state.meta)saved.set(code,{...state,entries,bytes:goodLength});
   }catch(error){onError(new Error(code+' journal: '+error.message));if(state.meta)saved.set(code,{...state,entries:compactAfter,bytes:0});}
  }
  return new Map([...saved].map(([code,state])=>[code,{meta:state.meta,world:state.world}]));
 })();
 function stage(code,update){
  if(closed||!roomCodePattern.test(code))return;
  const previous=pending.get(code)||{};
  pending.set(code,{...previous,...update});
  if(!timer){timer=setTimeout(()=>{timer=null;void flush().catch(onError);},500);timer.unref();}
 }
 function flush(){
  if(timer){clearTimeout(timer);timer=null;}
  const write=async()=>{
   await ready;
   const batch=[...pending];pending.clear();
   for(const [code,update] of batch){
    try{
     const current=saved.get(code)||{seq:0,meta:null,world:null,entries:0,bytes:0};
     const record={schema,seq:current.seq+1,...(update.meta?{meta:update.meta}:{})};
     if(update.world)Object.assign(record,worldTransaction(current.world,update.world));
     const next={...current,seq:record.seq,meta:update.meta||current.meta,world:update.world||current.world};
     const line=JSON.stringify(record)+'\n',bytes=Buffer.byteLength(line)+current.bytes;
     if(current.entries>=compactAfter||bytes>maxFile-fileSafetyMargin){
      await replaceFile(snapshot(code),JSON.stringify({schema,seq:next.seq,meta:next.meta,world:next.world}));
      await replaceFile(journal(code),'');
      saved.set(code,{...next,entries:0,bytes:0});
     }else{
      await writeSynced(journal(code),'a',line);
      saved.set(code,{...next,entries:current.entries+1,bytes});
     }
    }catch(error){
     // Allow a later tick or shutdown to retry the latest complete state.
     pending.set(code,{...update,...pending.get(code)});
     onError(error);
    }
   }
  };
  const result=queue.then(write,write);queue=result.catch(()=>{});
  return result;
 }
 async function close(){closed=true;await flush();if(pending.size)await flush();if(pending.size)throw Error('Some room checkpoints could not be written');}
 return {ready,stage,flush,close};
}
