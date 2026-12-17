import {useEffect,useRef,useState} from 'react';
import {directKm,routeLeg} from '../lib/osrm';
import type {Leg,Point} from '../types';

export function useDrivingRoute(coords:GeolocationCoordinates|undefined, destination:Point|null){
 const key=destination?destination.lat+','+destination.lng:'';
 const [result,setResult]=useState<{key:string;leg:Leg|null;at:number}|null>(null);
 const route=result?.key===key?result.leg:null;
 const setRoute=(leg:Leg|null)=>setResult({key,leg,at:Date.now()});
 const [busy,setBusy]=useState(false);
 const [retry,setRetry]=useState(0);
 const latest=useRef(coords);
 latest.current=coords;
 const lat=destination?.lat,lng=destination?.lng;
 useEffect(()=>{
  setRoute(null);
  setBusy(false);
  if(lat==null||lng==null||!latest.current)return;
  const controller=new AbortController();
  let last:Point|undefined, running=false;
  async function update(){
   const fix=latest.current;
   if(!fix||running||lat==null||lng==null)return;
   const here={lat:fix.latitude,lng:fix.longitude};
   if(last&&directKm(last,here)<0.05)return;
   running=true;
   setBusy(true);
   try{
    const leg=await routeLeg(here,{lat,lng},controller.signal);
    if(controller.signal.aborted)return;
    last=leg.approximate?undefined:here;
    setRoute(leg);
   }catch{
    if(!controller.signal.aborted)setRoute(null);
   }finally{
    running=false;
    if(!controller.signal.aborted)setBusy(false);
   }
  }
  void update();
  const timer=setInterval(update,20000);
  return ()=>{clearInterval(timer);controller.abort();};
 },[lat,lng,!!coords,retry]);
 return {route,updated:result?.at??Date.now(),busy,recalculate:()=>setRetry(x=>x+1)};
}
