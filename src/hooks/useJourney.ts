import {useEffect,useRef,useState} from 'react';
import {directKm} from '../lib/osrm';
import {hasCoordinates,type Place} from '../types';

export function useJourney(stops:Place[],fix:GeolocationPosition|null,enabled:boolean){
 const [index,setIndex]=useState(0);
 const [notice,setNotice]=useState('');
 const firstNear=useRef<number|null>(null);
 const lastFix=useRef(-1);
 const current=stops[index];
 const target=current&&hasCoordinates(current)?current:null;
 function move(next:number,announcement:string){
  firstNear.current=null;
  lastFix.current=fix?.timestamp??-1;
  setNotice(announcement);
  setIndex(next);
 }
 function advance(){if(current)move(index+1,'Reached '+current.name);}
 useEffect(()=>{
  if(!enabled||!target||!fix){firstNear.current=null;return;}
  if(fix.timestamp<=lastFix.current)return;
  lastFix.current=fix.timestamp;
  const {accuracy,latitude,longitude}=fix.coords;
  if(!(accuracy<=50)||directKm({lat:latitude,lng:longitude},target)>0.1){
   firstNear.current=null;
   return;
  }
  const first=firstNear.current;
  if(first===null||fix.timestamp-first>30000)firstNear.current=fix.timestamp;
  else if(fix.timestamp-first>=5000)advance();
 },[fix,enabled,index,target?.lat,target?.lng]);
 return {index,current,target,next:stops[index+1],notice,advance,
  back:()=>move(Math.max(0,index-1),'Previous stop selected'),
  reset:()=>move(0,'')};
}
