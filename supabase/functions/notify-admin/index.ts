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
 const enabled=Deno.env.get('TRANSACTIONAL_EMAILS_ENABLED')==='true';
 const testSender=/@resend[.]dev(?:>|$)/i.test(from.trim());
 const testMode=(Deno.env.get('RAZORPAY_MODE')||'test')!=='live';
 let sent=0,failed=0,delivered=0,rejected=0;
 async function dispatch(personal:boolean){
  const table=personal?'transactional_emails':'admin_notifications';
  const {data,error}=await db.rpc(personal?'claim_transactional_emails':'claim_admin_notifications');
  if(error)throw error;
  for(const row of data||[]){
   const recipient=personal?row.recipient:to;
   const demo=personal&&testMode&&row.event_key.startsWith('order:');
   const subject=(demo?'[TEST] ':'')+row.subject;
   const text=(demo?'Test checkout only. No real payment was taken.\\n\\n':'')+row.message;
   let issue:string|null=null;
   try{
    if(!recipient)throw new Error('Missing recipient');
    const response=await fetch('https://api.resend.com/emails',{
     method:'POST',
     headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'thadam-'+row.id},
     body:JSON.stringify({from,to:[recipient],subject,text}),signal:AbortSignal.timeout(8000)
    });
    await response.body?.cancel();
    if(!response.ok)issue='Email provider rejected delivery (HTTP '+response.status+'). Check sender domain, API key and account limits.';
   }catch{issue='Could not send email. Check the recipient and provider connectivity.';}
   const patch=issue
    ?{status:'failed',last_error:issue,locked_until:new Date(Date.now()+300000).toISOString()}
    :{status:'sent',sent_at:new Date().toISOString(),locked_until:null,last_error:null};
   const result=await db.from(table).update(patch).eq('id',row.id).eq('status','sending').eq('attempts',row.attempts);
   if(result.error)throw result.error;
   if(personal){if(issue)rejected++;else delivered++;}
   else if(issue)failed++;else sent++;
   await new Promise(resolve=>setTimeout(resolve,550));
  }
 }
 await dispatch(false);
 if(enabled&&!testSender)await dispatch(true);
 return {sent,failed,transactional:{enabled:enabled&&!testSender,sent:delivered,failed:rejected}};
});
