import ImageUpload from '../components/ImageUpload';
import {useState,type FormEvent} from 'react';
import {useSearchParams,Link} from 'react-router-dom';
import {useQueryClient} from '@tanstack/react-query';
import {useRows,usePlaces,useSellers} from '../hooks/usePlaces';
import {Status,errorText} from '../components/ui';
import {supabase} from '../lib/supabase';
import {downloadQR} from '../lib/qr';
import {useSettings,type Story,type Trail,type Station,type Stamp,type Application} from './data';

const tabs=['Overview','Artisans','Trails','Requests','Passport','Settings'];
export default function Control(){
 const [params,setParams]=useSearchParams(),tab=params.get('view')||'Overview';
 const places=usePlaces(),shops=useSellers(),cfg=useSettings(),settings=cfg.data?.[0];
 const stories=useRows<Story>('artisan_stories'),routes=useRows<Trail>('cultural_trails'),jobs=useRows<Application>('heritage_requests'),stations=useRows<Station>('stamp_stations'),stamps=useRows<Stamp>('passport_stamps');
 const [message,set]=useState(''),[busy,wait]=useState(false),cache=useQueryClient();
 const name=(id:string)=>places.data?.find(x=>x.id===id)?.name||id;
 const options=places.data?.map(p=><option key={p.id} value={p.id}>{p.name}</option>);
 const open=(view:string)=>{set('');setParams({view});};
 async function save(table:string,values:Record<string,unknown>,id?:string){
   wait(true);set('');
   try{
     const db=supabase.from(table);
     const {error}=await (id?db.update(values).eq(table==='stamp_stations'?'place_id':'id',id):db.insert(values)).select('*').single();
     if(error)throw error;await cache.invalidateQueries({queryKey:[table]});set('Saved successfully.');return true;
   }catch(e){set(errorText(e));return false;}finally{wait(false);}
 }
 function fields(e:FormEvent<HTMLFormElement>){e.preventDefault();return new FormData(e.currentTarget);}
 function story(a?:Story){return <details key={a?.id||'new'}><summary>{a?a.name+' · '+(a.published?'Published':'Draft'):'+ Add an artisan'}</summary>
 <form onSubmit={async e=>{
 const form=e.currentTarget,f=fields(e),published=f.has('published'),consent=f.has('consent');
 if(published&&!consent&&!a?.is_demo){set('Record the maker’s consent before publishing.');return;}
 const ok=await save('artisan_stories',{...Object.fromEntries(f),seller_id:f.get('seller_id')||null,learners:f.get('learners')||null,apprentice:f.has('apprentice'),published,consent},a?.id);
 if(ok&&!a)form.reset();
 }}>
 <label>Maker name<input required name="name" defaultValue={a?.name}/></label>
 <label>Traditional skill<input required name="craft" defaultValue={a?.craft}/></label>
 <label>Visit location<select required name="place_id" defaultValue={a?.place_id}><option value="">Choose place</option>{options}</select></label>
 <label>Published shop<select name="seller_id" defaultValue={a?.seller_id||''}><option value="">No shop linked</option>{shops.data?.map(x=><option key={x.id} value={x.id}>{x.business_name}</option>)}</select></label>
 <label>Story and technique<textarea name="story" required defaultValue={a?.story}/></label>
 <ImageUpload title="Artisan portrait" name="photo" initial={a?.photo}/>
 <label>Recording URL<input name="video" type="url" pattern="https://.+" defaultValue={a?.video}/></label>
 <label>Workshop details (leave empty to close requests)<textarea name="workshop" defaultValue={a?.workshop}/></label>
 <label>Current learners (leave blank if unknown)<input name="learners" type="number" min="0" defaultValue={a?.learners??''}/></label>
 <label><input type="checkbox" name="apprentice" defaultChecked={a?.apprentice}/>Accept apprentices</label>
 {a?.is_demo?<p>Illustrated demo. Keep the “Demo · ” name prefix. Add real makers separately.</p>:<label><input type="checkbox" name="consent" defaultChecked={a?.consent}/>Maker consent recorded for this story and media</label>}
 <label><input type="checkbox" name="published" defaultChecked={a?.published}/>Publish publicly</label>
 <button disabled={busy}>Save artisan</button>{a?.published&&<Link to={'/artisans/'+a.id}>View story</Link>}</form></details>}
 return <main className="page threads control"><div className="pass-cover"><small>THADAM · Admin</small><h1>Living heritage</h1></div>
 <nav className="place-chips">{tabs.map(t=><button key={t} className={tab===t?'':'secondary'} onClick={()=>open(t)}>{t}</button>)}</nav>
 <Status loading={cfg.isPending} error={[places,shops,cfg,stories,routes,jobs,stations,stamps].find(q=>q.error)?.error}/>
 {message&&<div className="notice" role="status">{message}<button className="secondary" onClick={()=>set('')}>Dismiss</button></div>}
 {tab==='Overview'&&<><h2>Activity</h2>{[stamps,jobs,stories,routes].some(q=>q.data?.length===1000)&&<p>Showing the first 1,000 records per list. Counts may be incomplete.</p>}<div className="weave">
 {([['Published artisans',stories.data?.filter(a=>a.published).length,'Artisans'],['Learners reported',stories.data?.reduce((sum,a)=>sum+(a.learners||0),0),'Artisans'],['Published trails',routes.data?.filter(r=>r.published).length,'Trails'],['Open requests',jobs.data?.filter(j=>j.status==='Requested').length,'Requests'],['Completed visits',jobs.data?.filter(j=>j.status==='Completed').length,'Requests'],['Stamps collected',stamps.data?.length,'Passport']] as const).map(([label,count,key])=><button key={label} className="secondary" onClick={()=>open(key)}>{label} · {count??'–'}</button>)}</div>
 <h2>Skills and learners</h2><p>Counts are reported by makers. A blank count means the number is unknown.</p>
 {stories.data?.map(a=><p key={a.id}>{a.craft} · {a.name} · {name(a.place_id)} · {a.learners??'Unknown'} learners</p>)}
 <h2>Manage THADAM</h2><div className="place-chips"><Link to="/admin?section=sellers">Shops & products</Link><Link to="/admin?section=places">Places</Link><Link to="/admin/qr">QR codes & PINs</Link><Link to="/admin?section=reports">Reports</Link><Link to="/admin?section=notifications">Notifications</Link></div><div className="place-chips"><Link to="/admin">Approvals</Link><Link to="/admin/content">Place guides & shops</Link><Link to="/admin?section=rates">Travel rates</Link><Link to="/hub">Orders</Link><Link to="/">Visitor home</Link></div></>}
 {tab==='Artisans'&&<>{story()}{stories.data?.map(a=>story(a))}</>}
 {tab==='Trails'&&<>{[undefined,...routes.data||[]].map(r=><details key={r?.id||'new'}><summary>{r?r.title+' · '+(r.published?'Published':'Draft'):'+ New trail'}</summary>
 <form onSubmit={async e=>{const form=e.currentTarget,f=fields(e),stops=f.getAll('stop').filter(Boolean);
 if(stops.length<2||new Set(stops).size!==stops.length){set('Choose at least two different stops without repeats.');return;}
 if(await save('cultural_trails',{title:f.get('title'),description:f.get('description'),stops,published:f.has('published')},r?.id)&&!r)form.reset();}}>
 <label>Trail title<input name="title" required defaultValue={r?.title}/></label>
 <label>What visitors can do<textarea required name="description" defaultValue={r?.description}/></label>
 {Array.from({length:Math.min(12,Math.max(2,places.data?.length||0,r?.stops.length||0))},(_,i)=><label key={i}>Stop {i+1}<select name="stop" defaultValue={r?.stops[i]||''}><option value="">Skip</option>{options}</select></label>)}
 <label><input type="checkbox" name="published" defaultChecked={r?.published}/>Publish trail</label><button disabled={busy}>Save trail</button></form></details>)}</>}
 {tab==='Requests'&&<>{!jobs.data?.length&&<p>No requests yet.</p>}{jobs.data?.slice().sort((a,b)=>b.created_at.localeCompare(a.created_at)).map(j=><details key={j.id}><summary>{j.status} · {j.kind} · {j.visit_date} · {stories.data?.find(a=>a.id===j.artisan_id)?.name}</summary>
 <form onSubmit={e=>void save('heritage_requests',Object.fromEntries(fields(e)),j.id)}><p>Visitor contact · {j.contact}</p>
 <label>Decision<select name="status" defaultValue={j.status}>{['Requested','Confirmed','Declined','Completed','Cancelled'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Reply in visitor’s passport<textarea name="reply" defaultValue={j.reply}/></label><button disabled={busy}>Update request</button></form></details>)}</>}
 {tab==='Passport'&&<><p>Print each stamp QR at its location. Rotating a code invalidates old prints. Scans can be shared and do not verify physical presence.</p>
 {places.data?.map(p=>{const station=stations.data?.find(x=>x.place_id===p.id);return <details key={p.id}><summary>{p.name} · {station?.enabled?'Active':'Off'} · {stamps.data?.filter(s=>s.place_id===p.id).length} stamps</summary>
 <div className="place-chips"><button disabled={busy} onClick={()=>void save('stamp_stations',station?{enabled:!station.enabled}:{place_id:p.id},station?.place_id)}>{station?.enabled?'Pause':'Enable'}</button>
 {station?.enabled&&<><button onClick={()=>void downloadQR('/passport?stamp='+station.code,p.id+'-passport','png')}>Download stamp QR</button>
 <button className="secondary" disabled={busy} onClick={()=>{if(confirm('Invalidate the old QR code?'))void save('stamp_stations',{code:crypto.randomUUID()},p.id)}}>Rotate code</button><code>{station.code}</code></>}</div></details>})}</>}
 {tab==='Settings'&&settings&&<form className="request" onSubmit={e=>{const f=fields(e);void save('heritage_settings',{...Object.fromEntries(f),passport_open:f.has('passport_open'),requests_open:f.has('requests_open')},'1')}}>
 <label>Homepage title<input name="headline" defaultValue={settings.headline} required/></label>
 <label>Introduction<textarea name="intro" defaultValue={settings.intro} required/></label>
 <ImageUpload title="Homepage cover" name="cover" initial={settings.cover}/>
 <label>Badge name<input required name="badge" defaultValue={settings.badge}/></label>
 <label>Stamps to earn badge<input type="number" name="milestone" required min="1" max="100" defaultValue={settings.milestone}/></label>
 <label>Points per future stamp<input type="number" name="points" required min="1" max="1000" defaultValue={settings.points}/></label>
 <label><input type="checkbox" name="passport_open" defaultChecked={settings.passport_open}/>Allow new stamps</label>
 <label><input type="checkbox" name="requests_open" defaultChecked={settings.requests_open}/>Accept new visit requests</label><button disabled={busy}>Save settings</button></form>}</main>;
}