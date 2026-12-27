import {Link} from 'react-router-dom';
import {Store, MapPin, Package, CircleAlert, Pencil, Plus, ArrowUpRight, Boxes, LayoutDashboard, ExternalLink, Clock3} from 'lucide-react';
import type {ReactNode} from 'react';
import {useAuth} from '../../hooks/useAuth';
import {useRows} from '../../hooks/usePlaces';
import type {Seller,Product} from '../../types';
import type {ShopDetails} from '../../types/content';
import {Status} from '../../components/ui';

export function ShopShell({shop,section,children}:{shop:Seller;section:string;children:ReactNode}){
  const base='/s/'+shop.slug+'/manage';
  const {role}=useAuth();
  const nav=[
    ['home',role==='admin'?'Admin':'Overview',LayoutDashboard,role==='admin'?'/admin?section=sellers':'/seller'],
    ['details','Shop details',Store,base],
    ['products','Products',Package,base+'?tab=products'],
    ['add','Add product',Plus,base+'?tab=add']
  ] as const;
  const live=shop.status==='verified';
  const state=live?'Published':shop.status==='pending'?(shop.review_requested_at?'Awaiting approval':'Draft'):shop.status;
  return <main className="owner-workspace shop-desk">
    <aside>
      <h2><Store size={20}/>My shop</h2>
      <nav aria-label="Shop management">{nav.map(([id,title,Icon,to])=>
        <Link key={id} to={to} aria-current={section===id?'page':undefined}><Icon size={18}/>{title}</Link>)}</nav>
    </aside>
    <div className="desk-body">
      <div className="desk-head">
        <div><span className="eyebrow">THADAM · Shop owner</span>
        <h1>{shop.business_name==='Shop details pending'?'Set up your shop':shop.business_name}</h1>
        {shop.place_id&&<Link to={'/p/'+shop.place_id+(live?'#shop-'+shop.id:'#place-shops')}><MapPin size={15}/>{shop.place_id.replaceAll('-',' ')}<ArrowUpRight size={15}/></Link>}</div>
        <span className={'desk-state '+(live?'live':'')}>{state}</span>
      </div>
      {children}
    </div>
  </main>;
}

export function ProductRows({items,base}:{items:Product[];base:string}){
  return items.length===0?<div className="desk-empty"><Package/>No products yet. Add your first product to start your catalogue.</div>:
  <ul className="desk-items">{items.map(p=><li key={p.id}>
    <div className="desk-icon"><Package size={20}/>{p.images?.[0]&&<img src={p.images[0]} alt="" onError={e=>e.currentTarget.hidden=true}/>}</div>
    <div><strong>{p.name}</strong><small>{p.price==null?'Price pending':'₹'+Number(p.price).toLocaleString('en-IN')}{p.unit?' / '+p.unit:''}</small></div>
    <span className={'desk-stock '+(!p.active?'hidden-item':p.stock?'live':'')}>{!p.active?'Hidden · '+p.stock:p.stock?p.stock+' in stock':'Out of stock'}</span>
    <Link aria-label={'Edit '+p.name} to={base+'?tab=products&edit='+encodeURIComponent(p.id)}><Pencil size={15}/>Edit</Link>
  </li>)}</ul>;
}

function Overview({shop}:{shop:Seller}){
  const products=useRows<Product>('products',{seller_id:shop.id});
  const details=useRows<ShopDetails>('seller_details',{seller_id:shop.id});
  const info=details.data?.[0],items=products.data,base='/s/'+shop.slug+'/manage';
  return <ShopShell shop={shop} section="home">
    <div className="desk-stats">
      <Link to={base+'?tab=products'}><Package/><span>Products<strong>{items?.length??'–'}</strong></span></Link>
      <Link to={base+'?tab=products&filter=stock'}><Boxes/><span>In stock<strong>{items?.filter(p=>p.stock>0).length??'–'}</strong></span></Link>
      <Link to={base+'?tab=products&filter=empty'}><CircleAlert/><span>Out of stock<strong>{items?.filter(p=>!p.stock).length??'–'}</strong></span></Link>
    </div>
    <section className="desk-panel">
      <div className="desk-row"><h2><Store/>Shop details</h2><Link to={base}><Pencil size={15}/>Edit details</Link></div>
      <Status loading={details.isPending} error={details.error}/>
      <div className="desk-info">
        {info?.images?.[0]?.url&&<img src={info.images[0].url} alt="" onError={e=>e.currentTarget.hidden=true}/>}
        <div>{info?.description&&<p>{info.description}</p>}
        <p><MapPin size={16}/>{shop.address||'Add your shop address'}</p>
        <p><Clock3 size={16}/>{info?.hours||'Add opening hours'}</p>
        {shop.status==='verified'?<Link to={'/s/'+shop.slug}>View public shop <ExternalLink size={15}/></Link>:
         shop.status==='pending'&&<p>{shop.review_requested_at?'Your listing is waiting for admin approval.':shop.publish_on_save_by?'Your shop will be published when you save your details.':'Save your details to send the shop for review.'}</p>}</div>
      </div>
    </section>
    <section className="desk-panel">
      <div className="desk-row"><h2><Package/>Products</h2><Link className="desk-primary" to={base+'?tab=add'}><Plus size={17}/>Add product</Link></div>
      <Status loading={products.isPending} error={products.error}/>
      {items&&<ProductRows items={items.slice(0,4)} base={base}/>}
      {items&&items.length>4&&<Link to={base+'?tab=products'}>View all products →</Link>}
    </section>
  </ShopShell>;
}
export default function SellerDashboard(){
  const {user}=useAuth(),shops=useRows<Seller>('sellers',{owner_id:user!.id,is_demo:false});
  if(shops.data?.length===1)return <Overview key={shops.data[0].id} shop={shops.data[0]}/>;
  return <main className="owner-workspace shop-desk desk-wait">
    <div className="desk-head"><div><span className="eyebrow">THADAM · Shop owner</span><h1>My shop</h1></div></div>
    <Status loading={shops.isPending} error={shops.error}/>
    {shops.data&&<section className="desk-panel"><h2><Store/>{shops.data.length?'Multiple assignments found':'Waiting for a shop assignment'}</h2>
    <p>{shops.data.length?'Ask the admin to keep only your correct shop.':'Your shop will appear here when the admin assigns it to your approved account.'}</p></section>}
  </main>;
}
