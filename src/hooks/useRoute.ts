import {transportLeg} from '../lib/transport';
import { useQuery } from '@tanstack/react-query';
import { usePlaces } from './usePlaces';
import { useItinerary } from './useItinerary';
import { routeLeg } from '../lib/osrm';
import { hasCoordinates,type Leg } from '../types';
export function useRoute(){
 const {trip}=useItinerary(),{data:places=[]}=usePlaces();
 const start=places.find(p=>p.id===trip.startId),final=places.find(p=>p.id===trip.finalId);
 const stops=trip.stops.map(s=>places.find(p=>p.id===s.place.id)||s.place);
 const points=[...(start?[start]:[]),...stops,...(final?[final]:[])];
 const query=useQuery({queryKey:['route',points.map(p=>[p.id,p.lat,p.lng])],enabled:points.length>=2,staleTime:300000,queryFn:async({signal})=>Promise.all(points.slice(1).map((p,i)=>hasCoordinates(points[i])&&hasCoordinates(p)?routeLeg(points[i] as {lat:number;lng:number},p,signal):Promise.resolve<Leg>({km:NaN,minutes:null,coordinates:[],approximate:true})))});
 const roadLegs=points.slice(1).map((_,i)=>query.data?.[i]||{km:NaN,minutes:null,coordinates:[],approximate:true});
 const legs=points.slice(1).map((p,i)=>transportLeg(trip,points[i].id+'>'+p.id,roadLegs[i]));
 return {...query,legs,roadLegs,points,start,final};
}