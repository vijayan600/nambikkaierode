import { serve,body } from '../_shared/cors.ts';
import { admin,user,hmac,equal,env,razor,rpc,limit } from '../_shared/admin.ts';
serve(async(req)=>{const u=await user(req);await limit(req,'verify-payment',60,u.id);const b=await body(req);if(typeof b.razorpay_payment_id!=='string'||!/^pay_[a-zA-Z0-9]+$/.test(b.razorpay_payment_id)||typeof b.razorpay_signature!=='string')throw new Error('Invalid payment response');
const {data:order,error}=await admin().from('orders').select('id,total,razorpay_order_id').eq('id',b.order_id).eq('user_id',u.id).single();if(error||!order)throw new Error('Order not found');
if(order.razorpay_order_id!==b.razorpay_order_id||!equal(await hmac(order.razorpay_order_id+'|'+b.razorpay_payment_id,env('RAZORPAY_KEY_SECRET')),b.razorpay_signature))throw new Error('Payment signature mismatch');
const payment=await razor('payments/'+b.razorpay_payment_id);if(payment.order_id!==order.razorpay_order_id||payment.currency!=='INR'||payment.amount!==Math.round(Number(order.total)*100))throw new Error('Payment does not match order');if(payment.status!=='captured')return {paid:false};
await rpc('capture_payment',{provider_order:payment.order_id,payment:payment.id,amount_paise:payment.amount});return {paid:true};});
