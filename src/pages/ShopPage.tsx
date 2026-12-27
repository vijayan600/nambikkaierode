import {ArtisanList} from '../heritage/Explore';
import {Link,useParams} from 'react-router-dom';
import {useRows,useProducts,useSellers} from '../hooks/usePlaces';
import type {Seller} from '../types';
import type {ShopDetails} from '../types/content';
import {Page,Status} from '../components/ui';
import PhotoCarousel from '../components/place/PhotoCarousel';
import Reviews from '../components/place/Reviews';
import ProductCard from '../components/product/ProductCard';
import GiBadge from '../components/product/GiBadge';
export function Sellers(){const q=useSellers();return <Page title="Meet the local makers"><Status loading={q.isPending} error={q.error}/>{q.data?.length===0&&<p className="notice">No shops have been published yet.</p>}<div className="card-grid">{q.data?.filter(s=>s.status==='verified').map(s=><article className="card catalog-card" key={s.id}><span className="eyebrow">{s.seller_type?.replaceAll('_',' ')}</span><h2><Link to={'/s/'+s.slug}>{s.business_name}</Link></h2><p>{s.address}</p><span className="badge">{s.status==='verified'?'Verified by THADAM admin':'Awaiting verification'}</span></article>)}</div></Page>;}
export default function ShopPage(){const {slug=''}=useParams(),q=useRows<Seller>('sellers',{slug,status:'verified',is_demo:false}),s=q.data?.[0];return <main className="page experience-page"><div className="experience-toolbar"><Link to={s?.place_id?'/p/'+s.place_id:'/sellers'}>← Back to local places</Link></div><Status loading={q.isPending} error={q.error} empty={!q.isPending&&!q.error&&!s}/>{s&&<ShopContent shop={s}/>}</main>;}
function ShopContent({shop:s}:{shop:Seller}){const details=useRows<ShopDetails>('seller_details',{seller_id:s.id}),products=useProducts(),d=details.data?.[0],items=products.data?.filter(p=>p.seller_id===s.id)||[];return <>
<PhotoCarousel title={s.business_name} subtitle={d?.specialities||s.seller_type||'Local shop'} slides={d?.images||[]}/>
<div className="experience-meta"><span>{s.status==='verified'?'Verified by THADAM admin':'Awaiting verification'}</span><span>{s.address}</span><span>{d?.hours||'Contact the shop for opening hours'}</span></div><Status error={details.error}/><div className="experience-intro"><span className="eyebrow">THE PEOPLE BEHIND THE PRODUCTS</span><h2>Welcome to {s.business_name}</h2><p>{d?.description||'The owner has not added a shop story yet.'}</p>{s.public_contact&&<p>Contact: {s.public_contact}</p>}<GiBadge id={s.gi_record_id}/></div>
<section><span className="eyebrow">SHOP LOCAL</span><h2>Products & prices</h2><Status loading={products.isPending} error={products.error} empty={!products.isPending&&!products.error&&!items.length}/><div className="card-grid">{items.map(p=><ProductCard key={p.id} product={p}/>)}</div><Link className="button" to="/cart">View cart & checkout →</Link></section><ArtisanList seller={s.id}/><Reviews sellerId={s.id} name={s.business_name}/></>;}
