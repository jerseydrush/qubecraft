import { readFile,realpath } from 'node:fs/promises';
import { dirname,extname,resolve,relative,isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
const compress=promisify(gzip);
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),source=resolve(root,'src');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.wasm':'application/wasm','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.ogg':'audio/ogg','.wav':'audio/wav','.mp3':'audio/mpeg'};
const entries=new Set(['/index.html','/qc15-network.js','/qc15-session.js']);
function below(base,path){
 const rel=relative(base,path);
 return rel!==''&&rel!=='..'&&!rel.startsWith('..'+(process.platform==='win32'?'\\':'/'))&&!isAbsolute(rel);
}
function json(req,res,status,data,open=false){
 const body=JSON.stringify(data);
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Content-Length':Buffer.byteLength(body),...(open?{'Access-Control-Allow-Origin':'*'}:{})});
 res.end(req.method==='HEAD'?undefined:body);
}
export function createHttpHandler(options,discovery,describe){
 return async (req,res)=>{
  const head=req.method==='HEAD';
  if(req.method!=='GET'&&!head){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
  let requestPath;try{requestPath=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400).end();return;}
  if(requestPath==='/'){
   requestPath='/index.html';
  }else if(requestPath==='/health'){
   const {ready,version}=describe();json(req,res,ready?200:503,{ready,version},true);return;
  }else if(requestPath==='/info'){
   const {ready,...info}=describe();json(req,res,ready?200:503,info,true);return;
  }else if(requestPath==='/api/network'&&options.lan){
   json(req,res,200,discovery.status());return;
  }
  const filename=resolve(root,'.'+requestPath),extension=extname(filename);
  const isEntry=entries.has(requestPath);
  if(!mime[extension]||!isEntry&&(!requestPath.startsWith('/src/')||requestPath.includes('\\')||!below(source,filename))){
   res.writeHead(404).end();return;
  }
  try{
   const real=await realpath(filename);
   const sourceRoot=isEntry?null:await realpath(source);
   if(isEntry?real!==filename:!below(root,sourceRoot)||!below(sourceRoot,real)){res.writeHead(404).end();return;}
   if(options.dataDir&&below(resolve(options.dataDir),real)){res.writeHead(404).end();return;}
   let body=await readFile(real);
   const gz=options.compress&&body.length>=4096&&/^(text\/|application\/json)/.test(mime[extension])&&/(^|,)\s*gzip\s*(?:,|$|;.*q=(?:1(?:\.0*)?|0\.\d*[1-9])\s*(?:,|$))/i.test(req.headers['accept-encoding']||'');
   if(gz)body=await compress(body,{level:3});
   res.writeHead(200,{'Content-Type':mime[extension],'Content-Length':body.length,'Cache-Control':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',...(options.compress?{Vary:'Accept-Encoding'}:{}),...(gz?{'Content-Encoding':'gzip'}:{})});
   res.end(head?undefined:body);
  }catch(error){if(!res.headersSent)res.writeHead(error.code==='ENOENT'||error.code==='ENOTDIR'?404:500);res.end();}
 };
}
