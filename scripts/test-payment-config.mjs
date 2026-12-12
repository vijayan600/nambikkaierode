import {razor} from '../supabase/functions/_shared/admin.ts';
Deno.test('Razorpay mode must match key; live only enabled explicitly; server auth stays server-side',async()=>{
 const originalFetch=globalThis.fetch;const keys=['RAZORPAY_KEY_ID','RAZORPAY_KEY_SECRET','RAZORPAY_MODE'];const old=Object.fromEntries(keys.map(k=>[k,Deno.env.get(k)]));let calls=0;
 globalThis.fetch=async(url,options)=>{calls++;if(!String(url).startsWith('https://api.razorpay.com/v1/'))throw new Error('Wrong endpoint');if(!options.headers.Authorization.startsWith('Basic '))throw new Error('Missing server auth');return new Response('{"id":"order_mock"}',{status:200,headers:{'Content-Type':'application/json'}});};
 try{Deno.env.set('RAZORPAY_KEY_SECRET','test-only-placeholder');Deno.env.set('RAZORPAY_KEY_ID','rzp_test_mock');Deno.env.delete('RAZORPAY_MODE');await razor('orders',{amount:100,currency:'INR'});
 Deno.env.set('RAZORPAY_KEY_ID','rzp_live_mock');let blocked=false;try{await razor('orders',{});}catch{blocked=true;}if(!blocked||calls!==1)throw new Error('Live key was accepted in default test mode');
 Deno.env.set('RAZORPAY_MODE','live');await razor('orders',{});if(calls!==2)throw new Error('Explicit live config failed');
 Deno.env.set('RAZORPAY_MODE','invalid');blocked=false;try{await razor('orders',{});}catch{blocked=true;}if(!blocked||calls!==2)throw new Error('Invalid config reached provider');
 }finally{globalThis.fetch=originalFetch;for(const k of keys){if(old[k]===undefined)Deno.env.delete(k);else Deno.env.set(k,old[k]);}}
});
