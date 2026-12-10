import { admin,hmac,equal,env,rpc } from '../_shared/admin.ts';
Deno.serve(async(req)=>{if(req.method!=='POST')return new Response('POST required',{status:405});try{const raw=await req.text();if(raw.length>100000)throw new Error('Payload too large');const signature=req.headers.get('x-razorpay-signature')||'';if(!equal(await hmac(raw,env('RAZORPAY_WEBHOOK_SECRET')),signature))return new Response('Invalid signature',{status:401});const event=JSON.parse(raw);
if(['payment.captured','order.paid'].includes(event.event)){const p=event.payload?.payment?.entity;if(!p||p.status!=='captured'||p.currency!=='INR')throw new Error('Invalid captured payment');
const {data:order,error}=await admin().from('orders').select('id').eq('razorpay_order_id',p.order_id).maybeSingle();if(error)throw error;
if(!order){const local=event.payload?.order?.entity?.notes?.nambikkai_order_id;if(local){const {error:updateError}=await admin().from('orders').update({razorpay_order_id:p.order_id}).eq('id',local).is('razorpay_order_id',null).eq('status','created');if(updateError)throw updateError;}}
await rpc('capture_payment',{provider_order:p.order_id,payment:p.id,amount_paise:p.amount});}
return new Response('ok');}catch(e){console.error('Webhook processing failed',e instanceof Error?e.message:'Unknown error');return new Response('Retry required',{status:500});}});
