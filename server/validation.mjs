import { timingSafeEqual } from 'node:crypto';
import {plainObject,validSeed,worldEnvelope,decodeWire} from '../src/app/schema.mjs';
export {plainObject,validSeed};
import { WIRE_LIMIT } from './config.mjs';

export const roomCodePattern=/^[A-HJ-NP-Z2-9]{6}$/;
export const skins=new Set(['explorer','ranger','miner','diver']);
export const guestActions=new Set(['use','hit','drop','offhand','select','craft','release','equip','sleep','wake','pick','jump','chest-open','chest-close','chest-deposit','chest-take','village-trade','villager-cure','operator-command']);


// Transport bounds only; authority and command semantics always belong to the room host.
export function guestActionPayload(action,data){
 if(action!=='operator-command')return data;
 const line=data?.line;
 if(typeof line!=='string'||line.length>512||!/^\/[a-z]/i.test(line)||/[\u0000-\u001f\u007f]/u.test(line))return null;
 return {line};
}
export const nickname=value=>String(typeof value==='string'?value:'Player').trim().slice(0,24).replace(/[^\p{L}\p{N}_-]/gu,'')||'Player';
export const cleanChat=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,240):'';
export const pose=value=>Array.isArray(value)&&value.length===5&&value.every(Number.isFinite);
export function originAllowed(origin,host,more){
 if(typeof origin!=='string'||origin.length>300)return false;
 try{const url=new URL(origin);return ['http:','https:'].includes(url.protocol)&&(url.host===host||more.includes(url.origin));}catch{return false;}
}
export function authorized(value,token){
 if(!token)return true;
 if(typeof value!=='string'||value.length>512)return false;
 const supplied=Buffer.from(value),expected=Buffer.from(token);
 return supplied.length===expected.length&&timingSafeEqual(supplied,expected);
}
export function decode(raw){
 return decodeWire(raw.toString(),WIRE_LIMIT);
}
export function validCheckpoint(world,seed=null){
 if(!worldEnvelope(world)||seed!==null&&world.seed!==seed)return false;
 const keys=Object.keys(world.edits);if(keys.length>1600000)return false;
 for(const key of keys){
  const index=Number(key),id=world.edits[key];
  if(!Number.isSafeInteger(index)||String(index)!==key||index<0||index>=16777216||!Number.isSafeInteger(id)||id<0||id>65535)return false;
 }
 return true;
}
export function allowConnection(attempts,address,now){
 const bucket=attempts.get(address)||{count:0,start:now};
 if(now-bucket.start>=60_000){bucket.count=0;bucket.start=now;}
 if(!attempts.has(address)&&attempts.size>=8192)return false;
 attempts.set(address,bucket);
 return ++bucket.count<=100;
}
export function messageBudget(now){
 let at=now(),bytes=0,messages=0;
 return length=>{
  const time=now();
  if(time-at>=1000){at=time;bytes=messages=0;}
  bytes+=length;return ++messages<=100&&bytes<=WIRE_LIMIT*2;
 };
}
