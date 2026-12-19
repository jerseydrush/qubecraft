export function onRequest({request,env}){
 if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}});
 const relay=env.QUBECRAFT_RELAY;
 if(!relay)return Response.json({error:'Qubecraft relay is not bound'},{status:503,headers:{'Cache-Control':'no-store'}});
 return relay.fetch(request);
}
