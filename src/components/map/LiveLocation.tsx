import {useItinerary} from '../../hooks/useItinerary';
import {useJourney} from '../../hooks/useJourney';
import {Maximize2,Minimize2} from 'lucide-react';
import {Component,lazy,Suspense,useEffect,useRef,useState,type ReactNode} from 'react';
import {useLiveLocation} from '../../hooks/useLiveLocation';
import {useDrivingRoute} from '../../hooks/useDrivingRoute';
import {type Place} from '../../types';
import TamilNadu from './TamilNadu';

const GpsMap=lazy(()=>import('./GpsMap'));
class StreetBoundary extends Component<{children:ReactNode;fallback:ReactNode}> {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?this.props.fallback:this.props.children;}
}
export default function LiveLocation({place,plan=[]}:{place:Place;plan?:Place[]}){
 const {trip}=useItinerary();
 const saved=trip.stops.map(s=>s.place.id===place.id?place:s.place);
 const usePlan=plan.length>0||saved.some(s=>s.id===place.id);
 const stops=plan.length?[...plan]:usePlan?saved:[place];
 return <Journey key={JSON.stringify(stops.map(p=>p.id))} stops={stops} planned={usePlan}/>;
}

function Journey({stops,planned}:{stops:Place[];planned:boolean}){
 const {active,position,message,start,stop}=useLiveLocation();
 const [show,setShow]=useState(false);
 const [street,setStreet]=useState(false);
 const [navigate,setNavigate]=useState(false);
 const [full,setFull]=useState(false);
 const panel=useRef<HTMLElement>(null);
 const coords=position?.coords;
 const journey=useJourney(stops,position,navigate&&active);
 const {current,target,index,next,notice}=journey;
 const destination=navigate?target:null;
 const {route,updated,busy,recalculate}=useDrivingRoute(coords,destination);
 const road=route&&!route.approximate?route:null;
 const minutes=road?.minutes;
 useEffect(()=>{
  if(!active){setStreet(false);setNavigate(false);setFull(false);}
  if(!full&&(active||message))panel.current?.scrollIntoView?.({block:'nearest'});
 },[active,street,navigate,!!coords,!!message,full]);
 useEffect(()=>{
  if(!full)return;
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')setFull(false);};
  document.addEventListener('keydown',escape);
  return()=>document.removeEventListener('keydown',escape);
 },[full]);
 useEffect(()=>{
  if(active&&navigate&&!current){stop();setShow(false);}
 },[active,navigate,current]);
 const overview=<TamilNadu coords={coords} target={destination} road={road}/>;
 if(!current)return <section className="trip-finish" role="status"><strong>Journey complete</strong>
  <p>{notice}. All {stops.length} stops visited. Tracking is off.</p>
  <button onClick={journey.back}>Undo last arrival</button> <button className="secondary" onClick={journey.reset}>Start again</button></section>;
 return <section ref={panel} className={'live-location'+(full?' gps-full':'')} aria-label="Journey navigation">
  <div className="gps-actions">
   <button type="button" onClick={()=>{
    if(active){setShow(false);stop();return;}
    setShow(true);setNavigate(true);setStreet(!!target);start();
   }}>{active?'Stop tracking':index?'Resume trip':'Track me'}</button>
   {coords&&<button type="button" className="secondary" onClick={()=>setStreet(!street)}>{street?'Tamil Nadu':'Street map'}</button>}
   {show&&active&&<button type="button" className="secondary expand-gps" aria-label={full?'Exit full screen':'Full screen'} title={full?'Exit full screen':'Full screen'} onClick={()=>setFull(!full)}>{full?<Minimize2 size={18}/>:<Maximize2 size={18}/>}<span>{full?'Minimise':'Full screen'}</span></button>}
  </div>
  {!active&&<div className="route-preview"><strong>{planned?(index?'Resume at ':'First stop · '):'Destination · '}{current.name}</strong>
   <small>{planned?stops.length+' stops in plan order. ':''}Track me shares GPS and destination with OSRM for driving directions. Keep this page visible.</small></div>}
  {message&&<p role="status" className="gps-status">{message}{coords&&coords.accuracy>50?' · Weak GPS. Confirm arrival manually.':''}</p>}
  {show&&!active&&<button type="button" className="secondary" onClick={()=>setShow(false)}>Hide map</button>}
  {active&&navigate&&<div className="drive-summary">
   <div aria-live="polite"><small>{notice&&notice+' · '}Stop {index+1} of {stops.length}</small>
    <strong>{current.name}</strong>
    {next&&<small>Next · {next.name}</small>}
   </div>
   <progress value={index+1} max={stops.length} aria-label="Current stop"/>
   {!target?<p>No map pin for this stop. Confirm when you arrive.</p>:coords&&<>
    {road&&minutes!=null&&<p>{road.km.toFixed(1)} km · {Math.floor(minutes/60)>0?Math.floor(minutes/60)+' h ':''}{minutes%60} min · ETA {new Date(updated+minutes*60000).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</p>}
    {busy?<small>Updating road route…</small>:!road&&<small>Road route unavailable. Check your connection and retry.</small>}
   </>}
   <div className="gps-actions">
    <button type="button" onClick={journey.advance}>I’ve arrived</button>
    {index>0&&<button type="button" className="secondary" onClick={journey.back}>Previous</button>}
    {coords&&target&&<button type="button" className="secondary" disabled={busy} onClick={recalculate}>{road?'Refresh':'Retry'}</button>}
   </div>
   <small>Auto-advance within 100 m with accurate GPS. Driving estimates exclude traffic.</small>
  </div>}
  {show&&<div className="journey-map">{street&&coords?
   <StreetBoundary fallback={<><p>Street map unavailable. Showing Tamil Nadu.</p>{overview}</>}>
    <Suspense fallback={overview}><GpsMap target={destination} road={road} lat={coords.latitude} lng={coords.longitude} accuracy={coords.accuracy}/></Suspense>
   </StreetBoundary>:overview}</div>}
 </section>;
}
