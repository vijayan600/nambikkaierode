import { serve,body } from '../_shared/cors.ts';
import { admin,user,rpc,limit,env,razor } from '../_shared/admin.ts';
serve(async(req)=>{const u=await user(req);await limit(req,'checkout',5,u.id);const b=await body(req),address=b.shipping_address;
if(!address||['name','line1','city','state','postal_code','country','phone'].some(k=>typeof address[k]!=='string'||!address[k].trim()||address[k].length>300))throw new Error('Complete your shipping address');
if(address.country.trim().toLowerCase()!=='india')throw new Error('International shipping requires a hub quote; online checkout currently supports India');
if(!/^[1-9][0-9]{5}$/.test(address.postal_code.trim())||!/^\+?[0-9 ()-]{10,18}$/.test(address.phone.trim()))throw new Error('Enter a valid Indian PIN code and phone number');
if(!Array.isArray(b.items)||b.items.length<1||b.items.length>30||b.items.some((x:{product_id:unknown;qty:unknown})=>typeof x.product_id!=='string'||!Number.isInteger(x.qty)||Number(x.qty)<1||Number(x.qty)>99))throw new Error('Invalid cart');
const shipping=Number(env('SHIPPING_FEE_INR')),handling=Number(env('HANDLING_FEE_INR'));
if(!Number.isFinite(shipping)||shipping<0||!Number.isFinite(handling)||handling<0)throw new Error('Hub fee configuration is invalid');
const key=env('RAZORPAY_KEY_ID'),mode=Deno.env.get('RAZORPAY_MODE')||'test';if(!['test','live'].includes(mode)||!key.startsWith('rzp_'+mode+'_'))throw new Error('Razorpay key does not match RAZORPAY_MODE');env('RAZORPAY_KEY_SECRET');
if(mode==='live'){
 const {data:products,error}=await admin().from('products').select('id,sellers!inner(is_demo)').in('id',b.items.map((x:{product_id:string})=>x.product_id));
 if(error)throw new Error('Could not check product availability');
 if(products?.some((p:any)=>Array.isArray(p.sellers)?p.sellers.some((s:any)=>s.is_demo):p.sellers?.is_demo))throw new Error('Demo products support test checkout only. Remove demo items before a real payment.');
}
const quote=await rpc<{id:string;amount:number;subtotal:number;shipping:number;handling:number}>('prepare_order',{uid:u.id,cart:b.items,address,shipping,handling});
let providerOrder;
try{providerOrder=await razor('orders',{amount:quote.amount,currency:'INR',receipt:quote.id,notes:{nambikkai_order_id:quote.id}});}catch(e){await rpc('release_unissued_order',{oid:quote.id});throw e;}
const {error}=await admin().from('orders').update({razorpay_order_id:providerOrder.id}).eq('id',quote.id);
if(error)throw new Error('Order creation needs reconciliation. Contact support with order '+quote.id);
return {...quote,razorpay_order_id:providerOrder.id,key_id:key,mode};});
