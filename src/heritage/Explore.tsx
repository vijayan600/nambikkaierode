import {useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {ArrowUpRight,Store,Route,Stamp,Scissors,MapPin} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {useRows,usePlaces,useSellers} from '../hooks/usePlaces';
import {useAuth} from '../hooks/useAuth';
import {useItinerary} from '../hooks/useItinerary';
import {useCustomerAccess} from '../hooks/useCustomerAccess';
import {supabase} from '../lib/supabase';
import {Status,errorText} from '../components/ui';
import {addStop} from '../lib/schedule';
import {useSettings,useStories,safeLink,suggestions,type Trail} from './data';

function Cover({url}:{url?:string}){
 const [failed,set]=useState(false);
 return <div className="loom">{url&&!failed?<img src={url} alt="" onError={()=>set(true)}/>:<span className="knot" aria-hidden="true">✦</span>}</div>;
}
export function ArtisanList({place,seller,query=''}:{place?:string;seller?:string;query?:string}){
 const stories=useStories(),places=usePlaces();
 const list=stories.data?.filter(a=>(!place||place===a.place_id)&&(!seller||seller===a.seller_id)&&[a.name,a.craft,a.place_id.replaceAll('-',' ')].join(' ').toLowerCase().includes(query.toLowerCase()));
 if(!list?.length&&(place||seller))return null;
 return <section className="threads"><h2>The Last Artisan</h2>
 <Status loading={stories.isPending} error={stories.error}/>
 {list?.length===0&&<p>{query?'No matching stories.':'Artisan stories will appear here as makers share their work.'}</p>}
 <div className="weave">{list?.map(a=><Link className="swatch" key={a.id} to={'/artisans/'+a.id}>
 <Cover url={a.is_demo&&/^\/heritage\/[a-z]+[.]jpg$/.test(a.photo)?a.photo:safeLink(a.photo)}/><div><small>{a.craft}</small><h3>{a.name} ↗</h3>
 <span>{places.data?.find(p=>p.id===a.place_id)?.name}</span>
 {a.workshop&&<p>Workshop available</p>}{a.apprentice&&<p>Open to apprentices</p>}</div></Link>)}</div></section>;
}
export function Directory(){
 const [search,set]=useState(''),shops=useSellers(),places=usePlaces();
 const result=shops.data?.filter(s=>[s.business_name,s.address,s.place_id?.replaceAll('-',' ')].join(' ').toLowerCase().includes(search.toLowerCase()));
 return <main className="threads site-wrap"><div className="thread-row"><h1>Meet the makers</h1><Link className="button" to="/login?staff=1">I make or supply</Link></div>
 <input type="search" placeholder="Search by maker, craft or town" aria-label="Find a maker" value={search} onChange={e=>set(e.target.value)}/>
 <ArtisanList query={search}/><h2>Local shops</h2><Status loading={shops.isPending} error={shops.error}/>
 {!result?.length&&!shops.isPending&&<p>No matching shops yet.</p>}
 <div className="weave">{result?.map(s=><article className="swatch" key={s.id}><div><small>{places.data?.find(p=>p.id===s.place_id)?.name||s.address}</small>
 <h3><Link to={'/s/'+s.slug}>{s.business_name} ↗</Link></h3><Link to={'/products?seller='+s.id}>View products →</Link></div></article>)}</div></main>;
}
export function Artisan(){
 const {id}=useParams(),stories=useStories(),a=stories.data?.find(x=>x.id===id),places=usePlaces(),shops=useSellers();
 const settings=useSettings().data?.[0],{user}=useAuth(),access=useCustomerAccess(),{add,trip}=useItinerary();
 const [message,set]=useState(''),[busy,wait]=useState(false);
 const p=places.data?.find(x=>x.id===a?.place_id),shop=shops.data?.find(x=>x.id===a?.seller_id);
 if(!a)return <main className="threads site-wrap"><Status loading={stories.isPending} error={stories.error} empty={!stories.isPending}/><Link to="/sellers">All makers</Link></main>;
 return <main className="site-wrap threads"><Link to="/sellers">← All makers</Link><div className="story-layout"><article><Cover url={a.is_demo&&/^\/heritage\/[a-z]+[.]jpg$/.test(a.photo)?a.photo:safeLink(a.photo)}/>
 {a.is_demo&&<p className="notice">Illustrated demo · Use test contact details only. No real appointment.</p>}<small>{a.craft}</small><h1>{a.name}</h1><p style={{whiteSpace:'pre-line'}}>{a.story}</p>
 {safeLink(a.video)&&<a href={a.video} target="_blank" rel="noreferrer">Watch the maker’s recording ↗</a>}
 {a.learners!==null&&<p>Current learners · {a.learners}</p>}
 {shop&&<Link className="button" to={'/s/'+shop.slug}>Shop from {shop.business_name}</Link>}</article>
 <aside><h2>Plan a visit</h2>{p&&<><Link to={'/p/'+p.id}>{p.name} ↗</Link>
 {trip.stops.some(s=>s.place.id===p.id)?<Link className="button" to="/plan">View my plan</Link>:<button onClick={()=>add(p)}>Add this place to my plan</button>}</>}
 <p>{a.workshop}</p>{a.apprentice&&<strong>Accepting apprenticeship enquiries</strong>}
 {settings?.requests_open&&(a.workshop||a.apprentice)?user?<form onSubmit={async e=>{
 e.preventDefault();const data=new FormData(e.currentTarget);wait(true);set('');
 try{const {error}=await supabase.from('heritage_requests').insert({artisan_id:a.id,...Object.fromEntries(data)});if(error)throw error;set('Request sent. Check your passport for confirmation.');}
 catch(err){set((err as {code?:string}).code==='23505'?'Already requested for this date.':errorText(err));}finally{wait(false);}
 }}><label>Request<select name="kind">{a.workshop&&<option>Workshop</option>}{a.apprentice&&<option>Apprenticeship</option>}</select></label>
 <label>Preferred date<input type="date" required name="visit_date" min={new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'})}/></label>
 <label>Email or phone for the coordinator<input name="contact" required minLength={3} maxLength={160} defaultValue={user.email?.endsWith('.invalid')?'':user.email}/></label>
 <p>The admin will review your date. This request does not take payment.</p><button disabled={busy}>Send request</button>
 {message&&<p role="status">{message}</p>}<Link to="/passport">My requests →</Link></form>:<button onClick={()=>access.open('login')}>Sign in to request a visit</button>:<p>Visit requests are closed.</p>}</aside></div></main>;
}

export function Detour(){
 const {trip,setTrip}=useItinerary(),places=usePlaces(),stories=useStories();
 const best=suggestions(trip.stops.map(s=>s.place),places.data||[],stories.data||[])[0];
 if(!best||trip.stops.length>=30)return null;
 const a=stories.data!.find(x=>x.place_id===best.place.id)!;
 return <aside className="detour"><div><Link to={'/artisans/'+a.id}>{a.craft} · {best.place.name} ↗</Link>
 <p>After {trip.stops[best.index-1].place.name} · +{best.distance.toFixed(1)} km straight-line estimate. Road distance varies.</p></div>
 <button onClick={()=>{const stops=trip.stops.slice();stops.splice(best.index,0,{place:best.place,minutes:30});setTrip({...trip,stops});}}>Insert stop</button></aside>;
}
export default function Explore(){
 const settings=useSettings(),cfg=settings.data?.[0],places=usePlaces(),routes=useRows<Trail>('cultural_trails',{published:true});
 const {trip,setTrip,ready}=useItinerary(),{user}=useAuth(),access=useCustomerAccess(),go=useNavigate(),{t}=useTranslation();
 const journeys=routes.data?.filter(r=>r.stops.every(id=>places.data?.some(p=>p.id===id)));
 return <main className="threads site-wrap"><section className="thread-hero"><div><small>THADAM · Erode, Tamil Nadu</small>
 <h1>{t(cfg?.headline||'Follow the makers of Erode')}</h1><p>{t(cfg?.intro||'Meet local artisans, plan a cultural trail and collect a stamp at each participating stop.')}</p>
 <Link className="button" to="/plan">{t('Plan a trip')} <ArrowUpRight size={18}/></Link></div>
 <Cover url={safeLink(cfg?.cover||'')||places.data?.find(p=>p.images?.[0])?.images[0]}/></section>
 <nav className="thread-actions">{([['/sellers','Local makers',Scissors],['/#trails','Cultural trails',Route],['/products','Local marketplace',Store],['/passport','Passport',Stamp]] as const).map(([url,title,Icon])=>url==='/#trails'?<a href="#trails" key={url} onClick={e=>{e.preventDefault();document.getElementById('trails')?.scrollIntoView()}}><Icon/>{t(title)}</a>:<Link to={url} key={url}><Icon/>{t(title)}</Link>)}</nav>
 <section id="trails"><h2>{t('Cultural trails')}</h2><p>Choose a trail to add new stops to your plan. Then adjust the order and travel mode.</p>
 <Status loading={routes.isPending} error={routes.error||settings.error||places.error}/>
 <div className="weave">{journeys?.map(r=>{
 const next=r.stops.map(id=>places.data!.find(p=>p.id===id)!);
 const missing=next.filter(p=>!trip.stops.some(s=>s.place.id===p.id));
 return <article key={r.id} className="swatch"><div><small>{next.length} stops</small><h3>{r.title}</h3><p>{r.description}</p>
 <ol>{next.map(p=><li key={p.id}><Link to={'/p/'+p.id}>{p.name}</Link></li>)}</ol>
 {!user?<button onClick={()=>access.open('plan')}>Sign in to add trail</button>:missing.length+trip.stops.length>30?<p>Remove stops to stay within 30 places.</p>:<button disabled={!ready} onClick={()=>{setTrip(next.reduce(addStop,trip));go('/plan');}}>{!ready?'Waiting for plan access':missing.length?'Add '+missing.length+(missing.length===1?' stop':' stops'):'Open my plan'}</button>}</div></article>})}</div>
 {!journeys?.length&&<div className="place-chips">{places.data?.map(p=><Link to={'/p/'+p.id} key={p.id}><MapPin size={16}/>{p.name}</Link>)}</div>}</section>
 <ArtisanList/><Link to="/sellers">All makers and shops →</Link></main>;
}