'use strict';
/* Definitions shared by the ordered browser scripts and native Node modules.
   Domain-specific block IDs, pack media, and gameplay rules remain at their owners. */
(function(scope){
 function plainObject(value){return !!value&&typeof value==='object'&&!Array.isArray(value)}
 function validSeed(value){return Number.isSafeInteger(value)&&value>=1&&value<=2147483646}
 function worldEnvelope(value){return plainObject(value)&&validSeed(value.seed)&&plainObject(value.edits)}
 function jsonRecord(text,maxLength=Infinity){
  if(typeof text!=='string'||text.length>maxLength)return null;
  try{const value=JSON.parse(text);return plainObject(value)?value:null}catch{return null}
 }
 function decodeWire(text,maxLength=8*1024*1024){
  const value=jsonRecord(text,maxLength);
  return value&&typeof value.type==='string'&&value.type.length>0&&value.type.length<=32?value:null;
 }
 scope.QCSchema=Object.freeze({plainObject,validSeed,worldEnvelope,jsonRecord,decodeWire});
})(globalThis);