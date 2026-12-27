import {ArtisanList} from '../heritage/Explore';
import LiveLocation from '../components/map/LiveLocation';
import {useState,useEffect} from 'react';
import PinModal from '../components/place/PinModal';
import {useParams,Link} from 'react-router-dom';
import {useRows} from '../hooks/usePlaces';
import {useItinerary} from '../hooks/useItinerary';
import {type Place,type Seller} from '../types';
import type {PlaceGuide,ShopDetails} from '../types/content';
import {Status,Photo,safeUrl} from '../components/ui';
import PlaceInfo from '../components/place/PlaceInfo';
import PhotoCarousel from '../components/place/PhotoCarousel';
import Reviews from '../components/place/Reviews';
export default function PlacePage(){
 const [editing,setEditing]=useState(false);
 const {slug=''}=useParams(),query=useRows<Place>('places',{id:slug,published:true}),guide=useRows<PlaceGuide>('place_guides',{place_id:slug,published:true}),sellers=useRows<Seller & {seller_details?:ShopDetails}>('sellers',{place_id:slug,status:'verified',is_demo:false},'id,slug,place_id,status,business_name,seller_type,is_demo,address,public_contact,seller_details(*)'),{add,trip}=useItinerary();
 const p=query.data?.[0],g=guide.data?.[0],shops=sellers.data?.filter(s=>!s.is_demo&&s.place_id===slug&&s.status==='verified')||[];
 useEffect(()=>{
   if(typeof window==='undefined'||!p||!sellers.data)return;
   const id=window.location.hash.slice(1);
   if(id==='place-shops'||shops.some(s=>id==='shop-'+s.id))document.getElementById(id)?.scrollIntoView({block:'center'});
 },[p?.id,sellers.data]);
 return <main className="page experience-page"><div className="experience-toolbar"><Link to="/plan">← Back to Erode map</Link><a className="button secondary" href="#place-shops">Browse local shops ↓</a></div><Status loading={query.isPending} error={query.error}/>{!query.isPending&&!query.error&&!p&&<div className="notice">This place is not published yet. Its guide will appear after the Supabase content update is applied.</div>}{p&&<>
 <PhotoCarousel key={p.id} title={p.name} subtitle={g?.tagline||p.category} slides={g?.slides?.length?g.slides:p.images.map(url=>({url,title:p.name}))}/>
 <div className="experience-meta"><span>{p.category}</span><span>{p.address||'Erode district, Tamil Nadu'}</span><a href="#visitor-reviews">Visitor reviews ↓</a></div>
 <div className="button-row"><button disabled={trip.stops.some(s=>s.place.id===p.id)} onClick={()=>add(p)}>{trip.stops.some(s=>s.place.id===p.id)?'Added to plan':'Add to plan'}</button><Link className="button secondary" to="/plan">Open my plan</Link></div><LiveLocation key={'gps-'+p.id} place={p}/>
 <Status error={guide.error}/><div className="experience-intro"><span className="eyebrow">THE THADAM GUIDE</span><h2>A little closer to {p.name}</h2><p>{g?.intro||p.summary||'The local guide is being prepared.'}</p></div>
 {g?.sections?.map((s,i)=><section className={'story-section '+(i%2?'reverse':'')} key={i}><div><span className="eyebrow">{String(i+1).padStart(2,'0')} · DISCOVER</span><h2>{s.title}</h2>{s.body.split('\n').filter(Boolean).map((paragraph,j)=><p key={j}>{paragraph}</p>)}</div>{s.image&&<figure><Photo src={safeUrl(s.image)} alt={s.title}/>{s.credit&&<figcaption><a href={safeUrl(s.source_url)} target="_blank" rel="noreferrer">{s.credit}</a>{s.license_url&&<> · <a href={safeUrl(s.license_url)} target="_blank" rel="noreferrer">Licence</a></>} · Cropped to fit</figcaption>}</figure>}</section>)}
 <section className="visit-guidelines"><span className="eyebrow">BEFORE YOU GO</span><h2>A thoughtful visit</h2>{g?.guidelines?.length?<ul>{g.guidelines.map((line,i)=><li key={i}>{line}</li>)}</ul>:<p>Confirm current opening hours, access and ticket prices with the venue.</p>}</section>
 <details className="practical-details"><summary>Practical information & source</summary><button className="secondary" onClick={()=>setEditing(true)}>Place editor PIN</button><PlaceInfo place={p}/>{safeUrl(g?.source_url)&&<a href={safeUrl(g?.source_url)} target="_blank" rel="noreferrer">Read the district tourism source</a>}</details>
 <section id="place-shops" className="nearby-shops"><span className="eyebrow">MEET THE LOCAL MAKERS</span><h2>Shops around {p.name}</h2><p>Explore shops linked to this place.</p><Status loading={sellers.isPending} error={sellers.error}/>{!shops.length&&!sellers.isPending&&<p className="notice">No verified shops have been linked to this place yet. Shop owners can register for review.</p>}<div className="card-grid">{shops.map(s=>{const detail=s.seller_details;return <article id={'shop-'+s.id} className="card" key={s.id}><Photo src={safeUrl(detail?.images?.[0]?.url)} alt={s.business_name}/><div className="card-body"><span className="eyebrow">{s.seller_type||'Local shop'}</span><h3>{s.business_name}</h3><div className="shop-summary">{detail?.specialities&&<strong>{detail.specialities}</strong>}{detail?.description&&<p>{detail.description}</p>}{s.address&&<span>{s.address}</span>}{detail?.hours&&<span>Hours · {detail.hours}</span>}{s.public_contact&&<span>Contact · {s.public_contact}</span>}</div><Link className="button secondary" to={'/s/'+s.slug}>Visit shop & products →</Link></div></article>;})}</div></section>
 {editing&&<PinModal type="place" id={p.id} slug={p.id} onClose={()=>setEditing(false)}/>}<ArtisanList place={p.id}/><div id="visitor-reviews"><Reviews key={p.id} placeId={p.id} name={p.name}/></div></>}</main>;
}