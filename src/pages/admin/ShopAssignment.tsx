import {useState} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {useRows} from '../../hooks/usePlaces';
import {supabase} from '../../lib/supabase';
import {Status,errorText} from '../../components/ui';
import type {Place,Seller} from '../../types';

export default function ShopAssignment(){
 const client=useQueryClient(), places=useRows<Place>('places',{published:true}), shops=useRows<Seller>('sellers',{is_demo:false});
 const owners=useQuery({queryKey:['approved-shop-owners'],queryFn:async()=>{
   const {data,error}=await supabase.rpc('approved_shop_owners');
   if(error) throw error;
   return data as {user_id:string;email:string}[];
 }});
 const [email,setEmail]=useState(''),[place,setPlace]=useState(''),[sid,setSid]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const owner=owners.data?.find(o=>o.email===email);
 const assigned=shops.data?.filter(s=>owner&&s.owner_id===owner.user_id)||[];
 const shop=shops.data?.find(s=>s.id===sid);
 const options=shops.data?.filter(s=>s.place_id===place&&(!s.owner_id||s.owner_id===owner?.user_id)&&['pending','verified'].includes(s.status));
 return <form className="form-card" onSubmit={async e=>{
  e.preventDefault();
  const auto=new FormData(e.currentTarget).get('mode')==='auto';
  setBusy(true);setMessage('');
  try {
   const {error}=await supabase.rpc('admin_assign_shop',{owner_email:email,place,sid:sid||null,auto_publish:auto});
   if(error)throw error;
   await client.invalidateQueries();
   setMessage(shop?.status==='verified'?'Assigned to the published shop.':auto?'Assigned. The shop will publish when the owner saves the profile.':'Assigned. Review the saved profile in Approvals.');
   setEmail('');setPlace('');setSid('');
  } catch(e){setMessage(errorText(e));}finally{setBusy(false);}
 }}>
 <h2>Assign a shop owner</h2>
 <Status error={places.error||owners.error||shops.error}/>
 <label>Approved owner email<select required value={email} onChange={e=>{
   const value=e.target.value,uid=owners.data?.find(o=>o.email===value)?.user_id;
   const existing=uid?shops.data?.find(s=>s.owner_id===uid):undefined;
   setEmail(value);setPlace(existing?.place_id||'');setSid(existing?.id||'');setMessage('');
 }}><option value="">Choose owner</option>{owners.data?.map(o=><option key={o.user_id}>{o.email}</option>)}</select></label>
 {assigned.length>1&&<p role="alert">Multiple assignments found. Remove extra assignments in Stories & shop assignments.</p>}
 <label>Place<select required value={place} disabled={!!assigned[0]?.place_id} onChange={e=>{setPlace(e.target.value);setSid('');}}>
 <option value="">Choose place</option>{places.data?.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <label>Shop<select value={sid} disabled={!!assigned.length} onChange={e=>setSid(e.target.value)}>
 <option value="">Create new shop</option>{options?.map(s=><option key={s.id} value={s.id}>{s.business_name}</option>)}</select></label>
 {shop?.status==='verified'?<p>This shop is already published.</p>:<fieldset className="publish-mode" key={email+sid+String(shop?.publish_on_save_by)}>
 <legend>After the owner saves shop details</legend>
 <label><input type="radio" name="mode" value="review" defaultChecked={!shop?.publish_on_save_by}/>Review before publishing</label>
 <label><input type="radio" name="mode" value="auto" defaultChecked={!!shop?.publish_on_save_by}/>Publish after owner saves, without another approval</label>
 </fieldset>}
 <button disabled={busy||!email||!place||shops.isPending||assigned.length>1||!!shop&&!['pending','verified'].includes(shop.status)}>{busy?'Saving…':assigned.length?'Update assignment':'Assign shop'}</button>
 {message&&<p className="notice" role="status">{message}</p>}
 </form>;
}
