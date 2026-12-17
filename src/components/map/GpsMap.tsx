import {useEffect,useState} from 'react';
import {MapContainer,TileLayer,CircleMarker,Circle,Polyline,useMap} from 'react-leaflet';
import type {Point,Leg} from '../../types';
import 'leaflet/dist/leaflet.css';

type View={lat:number;lng:number;target:Point|null;road:Leg|null};
function Camera({lat,lng,target,road}:View){
 const map=useMap();
 const [mode,setMode]=useState(target?'route':'follow');
 const [revision,setRevision]=useState(0);
 useEffect(()=>{setMode(target?'route':'follow');},[target?.lat,target?.lng]);
 useEffect(()=>{
  map.invalidateSize();
  if(mode==='route'&&target)map.fitBounds([[lat,lng],[target.lat,target.lng],...(road?.coordinates||[])],{padding:[24,24],maxZoom:16,animate:false});
  if(mode==='follow')map.setView([lat,lng],16,{animate:false});
 },[mode,map,mode==='follow'?lat:null,mode==='follow'?lng:null,target?.lat,target?.lng,!!road,revision]);
 useEffect(()=>{
  const manual=()=>setMode('free');
  map.on('dragstart',manual);
  const size=new ResizeObserver(()=>{map.invalidateSize();setRevision(x=>x+1);});
  size.observe(map.getContainer());
  return ()=>{map.off('dragstart',manual);size.disconnect();};
 },[map]);
 return <div className="drive-camera">
  <button type="button" onClick={()=>{setMode('follow');setRevision(x=>x+1);}}>Follow me</button>
  {target&&<button type="button" onClick={()=>{setMode('route');setRevision(x=>x+1);}}>Full route</button>}
 </div>;
}
export default function GpsMap({lat,lng,accuracy,target,road}:View&{accuracy:number}){
 const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{if(loaded)return;const timer=setTimeout(()=>setFailed(true),12000);return()=>clearTimeout(timer);},[loaded]);
 if(failed)throw new Error('Street tiles unavailable');
 return <div className="live-map">
  {!loaded&&<p role="status">Loading street map…</p>}
  <MapContainer center={[lat,lng]} zoom={15} style={{height:'100%',width:'100%'}}>
   <TileLayer eventHandlers={{tileload:()=>setLoaded(true),tileerror:()=>setFailed(true)}} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'/>
   {road&&<Polyline positions={road.coordinates} pathOptions={{color:'#2854cc',weight:5,opacity:0.9}}/>}
   {target&&<CircleMarker center={[target.lat,target.lng]} radius={9} pathOptions={{color:'#fff',fillColor:'#bd4029',fillOpacity:1}}/>}
   <Circle center={[lat,lng]} radius={accuracy}/>
   <CircleMarker center={[lat,lng]} radius={8} pathOptions={{color:'#fff',fillColor:'#2563eb',fillOpacity:1}}/>
   <Camera lat={lat} lng={lng} target={target} road={road}/>
  </MapContainer>
 </div>;
}
