// Pages keeps the public connection same-origin; the upstream Worker still owns
// the origin allowlist, rate limits and the actual WebSocket/Durable Object.
export function onRequest({request,env}){
 const relay=env.QUBECRAFT_RELAY;
 const headers={'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'};
 if(!relay)return new Response(request.method==='HEAD'?null:'Qubecraft relay is not bound', {status:503,headers});
 if(request.method==='HEAD')return new Response(null,{status:204,headers:{...headers,'X-Qubecraft-Relay':'pages'}});
 if(request.method!=='GET')return new Response('Method not allowed',{status:405,headers:{...headers,Allow:'GET, HEAD'}});
 if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('WebSocket required',{status:426,headers});
 // Do not clone the 101 Response: that can drop its WebSocket attachment.
 return relay.fetch(request);
}
