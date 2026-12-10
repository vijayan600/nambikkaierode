export function cors(req: Request): Record<string,string> {
 const origin=req.headers.get('origin')||'';
 const allowed=(Deno.env.get('ALLOWED_ORIGINS')||'http://localhost:5173').split(',').map(x=>x.trim());
 return {'Access-Control-Allow-Origin':allowed.includes(origin)?origin:allowed[0],'Vary':'Origin','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
}
export function json(req:Request,data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{...cors(req),'Content-Type':'application/json'}});}
export function serve(handler:(req:Request)=>Promise<unknown>){
 Deno.serve(async(req)=>{if(req.method==='OPTIONS')return new Response('ok',{headers:cors(req)});if(req.method!=='POST')return json(req,{error:'POST required'},405);
 try{return json(req,await handler(req));}catch(e){const err=e as Error&{status?:number};console.error(err.name,err.message);return json(req,{error:err.message||'Request failed'},err.status||400);}});
}
export async function body(req:Request){const text=await req.text();if(text.length>40000)throw new Error('Request too large');return JSON.parse(text);}
