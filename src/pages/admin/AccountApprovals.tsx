import {RefreshCw, Store, UserRoundCheck, Bell, Package, ArrowUpRight, CircleCheck, UserRoundPlus} from 'lucide-react';
import { Link } from 'react-router-dom';
import ShopAssignment from './ShopAssignment';
import type { Seller } from '../../types';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { Status, errorText } from '../../components/ui';
type Account = { user_id: string; email: string; full_name: string; role: string; status: string; requested_at: string; review_note: string };
export default function AccountApprovals() {
  const client = useQueryClient(), [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  const accounts = useQuery({ queryKey: ['admin-accounts'], refetchInterval: 15000, queryFn: async () => {
    const { data, error } = await supabase.rpc('admin_list_accounts');
    if (error) throw error;
    return data as Account[];
  }});
  async function review(id: string, decision: string, note: string) {
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.rpc('admin_review_account', { target: id, decision, note });
      if (error) throw error;
      await client.invalidateQueries(); setMessage(decision === 'approved' ? 'Account approved. You can now assign this owner to a shop below.' : 'Account rejected.');
    } catch (e) { setMessage(errorText(e)); } finally { setBusy(false); }
  }
  const shops=useQuery({queryKey:['sellers','review-inbox'],refetchInterval:15000,queryFn:async()=>{
    const {data,error}=await supabase.from('sellers').select('id,slug,business_name,owner_id,place_id,review_requested_at,gi_authorized_user_no,places(name),seller_details(description,hours)').eq('status','pending').eq('is_demo',false).not('review_requested_at','is',null).order('review_requested_at');
    if(error)throw error;
    return data as unknown as (Seller & {places?:{name:string};seller_details?:{description:string;hours:string}})[];
  }});
  const alerts=useQuery({queryKey:['admin-recent-alerts'],refetchInterval:15000,queryFn:async()=>{
    const {data,error}=await supabase.from('admin_notifications').select('id,event_key,subject,created_at').order('created_at',{ascending:false}).limit(4);
    if(error)throw error;
    return data;
  }});
  const [history,setHistory]=useState(false);
  const pending=accounts.data?.filter(a=>a.status==='pending')||[];
  async function publish(shop:Seller) {
    setBusy(true);setMessage('');
    try {
      const {error}=await supabase.rpc('admin_review_seller',{sid:shop.id,new_status:'verified',note:'Approved via shop review',au:shop.gi_authorized_user_no||null});
      if(error) throw error;
      await client.invalidateQueries();
      setMessage(shop.business_name+' published.');
    } catch(e){setMessage(errorText(e));}finally{setBusy(false);}
  }
  const refreshing=accounts.isFetching||shops.isFetching||alerts.isFetching;
  return <section className="account-approvals">
    <div className="approval-title"><div><span className="eyebrow">THADAM · Admin workspace</span><h1>Approvals</h1></div><button disabled={refreshing} className="secondary" onClick={()=>{void accounts.refetch();void shops.refetch();void alerts.refetch();}}><RefreshCw className={refreshing?"spin":""} size={16}/>Refresh</button></div>
    <Status loading={accounts.isPending||shops.isPending} error={accounts.error||shops.error||alerts.error}/>
    {message&&<p className="notice" role="status">{message}</p>}
    <div className="review-links">
      <a href="#shop-requests"><Store/>Shop reviews <b>{shops.data?.length??'–'}</b></a>
      <a href="#owner-requests"><UserRoundCheck/>Owner requests <b>{accounts.data?pending.length:'–'}</b></a>
      <a href="#assign-owner"><UserRoundPlus/>Assign shop<ArrowUpRight/></a>
      <Link to="/hub"><Package/>Orders<ArrowUpRight/></Link>
    </div>
    <section className="admin-alerts" aria-live="polite">
      <div><h2><Bell size={19}/>Latest notifications</h2><Link to="/admin?section=notifications">View all →</Link></div>
      {alerts.data?.length===0&&<p>No notifications yet.</p>}
      {alerts.data?.slice(0,2).map(row=><Link key={row.id} to={/^(paid|assignment):/.test(row.event_key)?'/hub':row.event_key.startsWith('owner:')?'#owner-requests':row.event_key.startsWith('shop:')?'#shop-requests':'/admin?section=notifications'}>
        <span>{row.subject.replace(/^THADAM[: –-]+/i,'')}</span>
        <time dateTime={row.created_at}>{new Date(row.created_at).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})}</time>
      </Link>)}
    </section>
    <div className="approval-columns"><section id="shop-requests"><h2><Store size={19}/>Shop reviews</h2>
    {shops.data?.length===0&&<p className="queue-empty"><CircleCheck/>No shops awaiting review.</p>}
    {shops.data?.map(s=><article key={s.id} className="card catalog-card">
      <strong>{s.business_name}</strong><p>{s.places?.name||s.place_id}</p>
      <p>{accounts.data?.find(a=>a.user_id===s.owner_id)?.email}</p>
      <p>{s.seller_details?.description}</p><p>{s.seller_details?.hours}</p>
      <div className="button-row"><button disabled={busy} onClick={()=>void publish(s)}>Approve & publish</button>
      <Link to={'/s/'+s.slug+'/manage'}>Review details</Link></div>
    </article>)}</section>
    <section id="owner-requests"><h2><UserRoundCheck size={19}/>Owner requests</h2>
    {accounts.data&&!pending.length&&!history&&<p className="queue-empty"><CircleCheck/>No owners waiting for approval.</p>}
    <button aria-expanded={history} className="secondary" onClick={()=>setHistory(!history)}>{history?'Pending only':'Show all accounts'}</button>
    {(history?accounts.data||[]:pending).map(a => <form className="card catalog-card" key={a.user_id} onSubmit={e => { e.preventDefault(); const form = new FormData(e.currentTarget); const decision = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value'); if (decision) void review(a.user_id, decision, String(form.get('note') || '')); }}><h3>{a.email}</h3><p>{a.full_name || 'New account'} · {a.role}</p><p><span className={'badge status-'+a.status}>{a.status}</span> · {new Date(a.requested_at).toLocaleString()}</p>{a.role !== 'admin' && <><label>Admin note<input name="note" maxLength={1000} defaultValue={a.review_note}/></label><div className="button-row"><button name="decision" value="approved" disabled={busy || a.status === 'approved'}>Approve account</button><button name="decision" value="rejected" className="secondary" disabled={busy || a.status === 'rejected'}>Reject account</button></div></>}</form>)}</section></div><section id="assign-owner"><ShopAssignment/></section></section>;
}
