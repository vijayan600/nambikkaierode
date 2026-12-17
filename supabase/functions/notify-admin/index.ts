import {serve} from '../_shared/cors.ts';
import {admin,env,equal,user,limit} from '../_shared/admin.ts';
serve(async(req)=>{
 const supplied=req.headers.get('x-notification-secret')||'',scheduled=Deno.env.get('NOTIFICATION_DISPATCH_SECRET')||'';
 const db=admin();
 if(!scheduled||!equal(supplied,scheduled)){
  const account=await user(req),profile=await db.from('profiles').select('role').eq('id',account.id).single();
  if(profile.error||profile.data?.role!=='admin')throw new Error('Admin required');
  await limit(req,'admin-email-dispatch',30,account.id);
 }
 const key=env('RESEND_API_KEY'),from=env('NOTIFICATION_FROM_EMAIL'),to=env('ADMIN_NOTIFICATION_EMAIL');
 const {data,error}=await db.rpc('claim_admin_notifications');if(error)throw error;
 let sent=0,failed=0;
 for(const row of data||[]){
  try{
   const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'thadam-'+row.id},body:JSON.stringify({from,to:[to],subject:row.subject,text:row.message}),signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw new Error('Email provider rejected delivery (HTTP '+response.status+'). Check sender domain, API key and account limits.');
   const result=await db.from('admin_notifications').update({status:'sent',sent_at:new Date().toISOString(),locked_until:null,last_error:null}).eq('id',row.id);if(result.error)throw result.error;sent++;
  }catch(e){failed++;await db.from('admin_notifications').update({status:'failed',last_error:e instanceof Error?e.message:'Email delivery failed',locked_until:new Date(Date.now()+300000).toISOString()}).eq('id',row.id);}
 }
 return {sent,failed};
});
