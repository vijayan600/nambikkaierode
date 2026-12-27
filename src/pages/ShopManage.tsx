import ImageUpload from '../components/ImageUpload';
import {useEffect,useState} from 'react';
import {ShopShell,ProductRows} from './seller/SellerDashboard';
import {Store,Package,Plus} from 'lucide-react';
import {Link,useParams,useSearchParams,useLocation} from 'react-router-dom';
import {useQueryClient} from '@tanstack/react-query';
import {useRows} from '../hooks/usePlaces';
import {useAuth} from '../hooks/useAuth';
import {supabase} from '../lib/supabase';
import type {Seller,Product} from '../types';
import type {ShopDetails,Slide} from '../types/content';
import {Page,Status,errorText} from '../components/ui';
export default function ShopManage(){const {slug=''}=useParams(),q=useRows<Seller>('sellers',{slug,is_demo:false}),{user,role}=useAuth(),s=q.data?.[0];if(s&&(s.owner_id===user?.id||role==='admin'))return <ShopEditor key={s.id} shop={s}/>;return <Page title="Your shop workspace"><Status loading={q.isPending} error={q.error} empty={!q.isPending&&!s}/>{s&&<p className="notice">This account is not assigned to this shop. Ask the admin to link your registered email to the shop.</p>}</Page>;}
function ShopEditor({shop:s}:{shop:Seller}){const details=useRows<ShopDetails>('seller_details',{seller_id:s.id}),products=useRows<Product>('products',{seller_id:s.id}),client=useQueryClient(),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[params,setParams]=useSearchParams(),d=details.data?.[0];
const {state}=useLocation();
const tab=params.get('tab'),section=tab==='products'||tab==='add'?tab:'details';
const edit=section==='products'?params.get('edit'):null;
const selected=products.data?.find(p=>p.id===edit);
const base='/s/'+s.slug+'/manage',filter=params.get('filter');
const filtered=products.data?.filter(p=>filter==='stock'?p.stock>0:filter==='empty'?!p.stock:true);

useEffect(()=>{setMessage('');},[section,edit]);
async function save(work:()=>Promise<void>,product=false){setBusy(true);setMessage('');try{await work();await client.invalidateQueries();if(product){setParams({tab:'products'},{replace:true,state:{saved:true}});return;}const fresh=client.getQueryData<Seller[]>(['sellers',{slug:s.slug,is_demo:false},'*'])?.[0]||s;
setMessage(fresh.status==='verified'?'Saved and published on the assigned place page.':fresh.review_requested_at?'Saved. Your shop is waiting for admin approval.':fresh.status==='pending'?'Saved. Complete the shop profile to submit it.':'Saved privately. Contact the admin about this listing.');}catch(e){setMessage(errorText(e));}finally{setBusy(false);}}
return <ShopShell shop={s} section={section}>
{(message||state?.saved)&&<p className="notice" role="status">{message||'Product saved.'}</p>}
{section==='details'?<>
<Status loading={details.isPending} error={details.error}/>
{!details.isPending&&!details.error&&<form key={JSON.stringify(d)} className="form-card" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save(async()=>{const images=String(f.get('images')).split('\n').map(x=>x.trim()).filter(Boolean).map(url=>({url,title:s.business_name} satisfies Slide));if(images.some(x=>!/^https:\/\//.test(x.url)&&!/^\/demo-shops\/[a-z0-9-]+\.svg$/.test(x.url)))throw new Error('Use HTTPS photo URLs');const {error}=await supabase.rpc('save_shop_profile',{sid:s.id,details:{business_name:String(f.get('name')),address:String(f.get('address')),public_contact:String(f.get('contact')),description:String(f.get('description')),specialities:String(f.get('specialities')),hours:String(f.get('hours')),images}});if(error)throw error;});}}><div className="desk-row"><h2><Store/>Shop details</h2>{s.status==='verified'&&<Link to={'/s/'+s.slug}>View public shop ↗</Link>}</div>
{s.status==='pending'&&<p className="notice">{s.publish_on_save_by?'Your shop will be published when you save.':'Save your details to request an admin review.'}</p>}<label>Business name<input name="name" required defaultValue={s.business_name==='Shop details pending'?'':s.business_name}/></label><label>Description<textarea name="description" rows={5} defaultValue={d?.description||''}/></label><label>Specialities<input name="specialities" defaultValue={d?.specialities||''}/></label><label>Address<textarea name="address" defaultValue={s.address||''}/></label><label>Public contact<input name="contact" defaultValue={s.public_contact||''}/></label><label>Opening hours<input name="hours" defaultValue={d?.hours||''}/></label><ImageUpload title="Shop photos" name="images" multiple shop={s.id} initial={d?.images.map(i=>i.url).join('\n')||''}/><button disabled={busy}>Save shop details</button></form>}
</>:section==='products'&&!edit?<section className="desk-panel">
<div className="desk-row"><h2><Package/>Products</h2><Link className="desk-primary" to={base+'?tab=add'}><Plus size={16}/>Add product</Link></div>
<nav className="desk-filters" aria-label="Stock filters">{[['all','All'],['stock','In stock'],['empty','Out of stock']].map(([key,label])=><Link key={key} aria-current={(filter||'all')===key?'page':undefined} to={base+'?tab=products&filter='+key}>{label}</Link>)}</nav>
<Status loading={products.isPending} error={products.error}/>
{filtered&&(filtered.length===0&&filter&&filter!=='all'?<p className="desk-empty">No products match this filter.</p>:<ProductRows items={filtered} base={base}/>)}
</section>:edit&&!selected?<section className="desk-panel"><Status loading={products.isPending} error={products.error}/>{!products.isPending&&!products.error&&<p>Product unavailable.</p>}<Link to={base+'?tab=products'}>Back to products</Link></section>:
<form className="form-card" key={selected?.id||'new'} onSubmit={e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form);void save(async()=>{const price=Number(f.get('price')),stock=Number(f.get('stock'));if(price<=0||!Number.isFinite(price)||stock<0||!Number.isInteger(stock))throw new Error('Enter a positive price and whole stock count');const payload={seller_id:s.id,category:String(f.get('category')).trim()||null,name:String(f.get('name')),description:String(f.get('description')),price,stock,unit:String(f.get('unit')),images:String(f.get('images')).split('\n').map(x=>x.trim()).filter(Boolean),active:f.get('active')==='on',price_updated_at:new Date().toISOString()};if(payload.images.some(x=>!/^https:\/\//.test(x)))throw new Error('Use HTTPS photo URLs');const {error}=selected?await supabase.from('products').update(payload).eq('id',selected.id).eq('seller_id',s.id):await supabase.from('products').insert(payload);if(error)throw error;form.reset();},true);}}><h2><Package/>{selected?'Edit product':'Add a product'}</h2><label>Name<input name="name" required defaultValue={selected?.name}/></label><label>Description<textarea name="description" defaultValue={selected?.description||''}/></label><div className="form-row"><label>Price (₹)<input name="price" required type="number" min=".01" step=".01" defaultValue={selected?.price??''}/></label><label>Stock<input name="stock" required type="number" min="0" step="1" defaultValue={selected?.stock??0}/></label></div><label>Product shelf<input name="category" placeholder="e.g. Handloom" defaultValue={selected?.category||''}/></label><label>Unit<input name="unit" required defaultValue={selected?.unit||'piece'}/></label><ImageUpload title="Product photos" name="images" multiple shop={s.id} initial={selected?.images.join('\n')||''}/><label className="check"><input name="active" type="checkbox" defaultChecked={selected?.active??true}/>Available for sale</label><button disabled={busy}>Save product</button><Link to={base+'?tab=products'}>Cancel</Link></form>}
</ShopShell>;}
