import { serve,body } from '../_shared/cors.ts';
import { rpc,limit,hmac,env } from '../_shared/admin.ts';
serve(async(req)=>{await limit(req,'pin',30);const b=await body(req);if(!['place','seller'].includes(b.subject_type)||typeof b.subject_id!=='string'||typeof b.pin!=='string'||!/^\d{6,12}$/.test(b.pin))throw new Error('Invalid PIN or page');
const result=await rpc<{error?:string;version:string}>('check_edit_pin',{kind:b.subject_type,subject:b.subject_id,pin:b.pin,new_pin:b.new_pin||null});if(result.error)throw new Error(result.error);
const payload=btoa(JSON.stringify({kind:b.subject_type,id:b.subject_id,version:result.version,exp:Math.floor(Date.now()/1000)+1800}));return {token:payload+'.'+await hmac(payload,env('PIN_SIGNING_SECRET')),demo:Deno.env.get('DEMO_MODE')==='true'};});
