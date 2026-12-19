'use strict';
(function(scope){
 const aliases=Object.freeze({teleport:'tp',gm:'gamemode'});
 const modes=Object.freeze({s:'survival',survival:'survival','0':'survival',c:'creative',creative:'creative','1':'creative',a:'adventure',adventure:'adventure',sp:'spectator',spectator:'spectator','2':'spectator','3':'spectator'});
 const readOnly=new Set(['list','help','seed','say','me']);
 const known=new Set(['help','list','seed','say','me','tp','setworldspawn','spawnpoint','gamerule','time','weather','give','clear','summon','kill','effect','tick','gamemode','setblock','fill','difficulty','locate','dimension','enchant','op','unop']);
 function parse(input,limit=512){
  if(typeof input!=='string'||input.length>Math.min(4097,limit)||/[\u0000-\u001f\u007f]/u.test(input))return null;
  const pattern=/^\/([a-z][a-z0-9_-]*(?::[a-z][a-z0-9_-]*)?)(?: +([\s\S]*))?$/iu,raw=input.trim(),lead=pattern.exec(raw);
  if(!lead)return null;
  const source=lead[1].toLowerCase(),head=aliases[source]||source,body=lead[2]||'',tokens=[];
  let value='',quote='',started=false,selector=false,selectorQuote='';
  for(let index=0;index<body.length;index++){
   const char=body[index];
   if(quote){
    if(char===quote){quote='';continue}
    if(char==='\\'&&(body[index+1]===quote||body[index+1]==='\\')){value+=body[++index];continue}
    value+=char;continue;
   }
   if(selector){
    value+=char;
    if(selectorQuote){
     if(char==='\\'&&(body[index+1]===selectorQuote||body[index+1]==='\\')){value+=body[++index];continue}
     if(char===selectorQuote)selectorQuote='';
    }else if(char==='"'||char==="'")selectorQuote=char;
    else if(char===']')selector=false;
    continue;
   }
   if(char==='['&&/^@[sapren]$/iu.test(value)){value+=char;selector=true;continue}
   if(char===' '){if(started){tokens.push(value);value='';started=false;}continue}
   if((char==='"'||char==="'")&&!started){quote=char;started=true;continue}
   value+=char;started=true;
  }
  if(quote||selectorQuote)return null;
  if(started)tokens.push(value);
  if(tokens.length>32&&!(limit>512&&head==='say'))return null;
  return {head,source,tokens,body,raw};
 }
 function isPublic(command){
  return readOnly.has(command.head)||(command.head==='time'&&command.tokens[0]?.toLowerCase()==='query')||
   (command.head==='gamerule'&&command.tokens.length<=1)||(command.head==='difficulty'&&!command.tokens.length);
 }
 function accepts(command,allowCheats){
  return !!command&&(known.has(command.head)||command.head.includes(':'))&&(allowCheats!==false||isPublic(command)||command.head.includes(':'));
 }
 function auditArguments(command){
  // For the legacy /ws audit packet, the relay uses arity and "time query" for permissions.
  return command.tokens.slice(0,8).map((arg,index)=>
   command.head==='time'&&index===0&&arg.toLowerCase()==='query'?'query':'');
 }
 function cuboid(first,last,maximum){
  if(!first?.every(Number.isSafeInteger)||!last?.every(Number.isSafeInteger)||first.length!==3||last.length!==3)return null;
  const min=first.map((number,index)=>Math.min(number,last[index])),max=first.map((number,index)=>Math.max(number,last[index]));
  const length=min.reduce((n,number,index)=>n*(max[index]-number+1),1);
  return length<=maximum?{min,max,length}:null;
 }
 scope.QCCommandSyntax=Object.freeze({aliases,modes,known,parse,isPublic,accepts,auditArguments,cuboid});
})(globalThis);