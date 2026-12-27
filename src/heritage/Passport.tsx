import {useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {Stamp,Award} from 'lucide-react';
import {useQueryClient} from '@tanstack/react-query';
import {useAuth} from '../hooks/useAuth';
import {useCustomerAccess} from '../hooks/useCustomerAccess';
import {useRows,usePlaces} from '../hooks/usePlaces';
import {supabase} from '../lib/supabase';
import {Status,errorText} from '../components/ui';
import {useStories,useSettings,type Stamp as Mark,type Application} from './data';
export default function Passport(){
 const {user}=useAuth(),login=useCustomerAccess();
 return <main className="site-wrap threads"><div className="pass-cover"><small>THADAM · Erode</small><h1>Cultural passport</h1>
 <p>Scan a THADAM stamp QR using your phone camera at a participating stop. Each place counts once.</p></div>
 {user?<Book key={user.id} id={user.id}/>:<button onClick={()=>login.open('login')}>Sign in to open my passport</button>}</main>;
}
function Book({id}:{id:string}){
 const stamps=useRows<Mark>('passport_stamps',{user_id:id}),requests=useRows<Application>('heritage_requests',{user_id:id});
 const places=usePlaces(),stories=useStories(),cfg=useSettings(),s=cfg.data?.[0],cache=useQueryClient();
 const [params,change]=useSearchParams(),[message,set]=useState(''),[busy,wait]=useState(false);
 const list=stamps.data||[],count=list.length;
 return <>
 <Status loading={stamps.isPending||requests.isPending} error={stamps.error||requests.error||cfg.error}/>
 {s?.passport_open?<form className="claim-row" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;
 const token=String(new FormData(form).get('code')).trim();wait(true);
 try{const {data,error}=await supabase.rpc('claim_heritage_stamp',{token});if(error)throw error;set(data);change({},{replace:true});form.reset();await cache.invalidateQueries({queryKey:['passport_stamps']});}
 catch(err){set(errorText(err));}finally{wait(false);}}}>
 <label>Stamp code<input name="code" key={params.get('stamp')} defaultValue={params.get('stamp')||''} required placeholder="Scan a QR or paste its code"/></label>
 <button disabled={busy}>Collect stamp</button></form>:s&&<p>Stamp collection is paused.</p>}
 {message&&<p role="status">{message}</p>}
 <h2>{count} {count===1?'stamp':'stamps'} · {list.reduce((n,m)=>n+m.points,0)} points</h2>
 {s&&<div className="badge-track"><Award/><strong>{s.badge}</strong><progress max={s.milestone} value={count}/>{count>=s.milestone?'Earned':(s.milestone-count)+' more stamps'}</div>}
 <div className="weave">{list.map(m=><div key={m.place_id} className="seal"><Stamp/><strong>{places.data?.find(p=>p.id===m.place_id)?.name||m.place_id}</strong>
 <span>{new Date(m.earned_at).toLocaleDateString('en-IN')} · +{m.points}</span></div>)}</div>
 <h2>My visit requests</h2>
 {requests.data?.length===0&&<p>No requests yet. <Link to="/sellers">Discover workshops →</Link></p>}
 {requests.data?.slice().sort((a,b)=>b.created_at.localeCompare(a.created_at)).map(r=><article className="request" key={r.id}><strong>{stories.data?.find(x=>x.id===r.artisan_id)?.name||'Maker'} · {r.kind}</strong>
 <p>{r.visit_date} · {r.status}</p>{r.reply&&<p>{r.reply}</p>}</article>)}</>;
}