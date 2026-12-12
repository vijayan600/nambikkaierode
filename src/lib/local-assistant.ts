import type {Place,Leg,Trip} from '../types';
import {tripTotals} from './transport';
import {money} from './cost';
export function localReply(message:string,places:Place[],trip:Trip,legs:Leg[]):string{
 const q=message.toLowerCase();
 if(/plan|trip|cost|time|price|fare|neram|selavu|பயண|நேர|செலவ/.test(q)){
  if(!trip.stops.length)return 'Add places from the Erode map to start your plan. Auto is selected by default. You can choose Bus or Bike taxi between each pair of stops.';
  const total=tripTotals(legs,trip.stops.reduce((s,p)=>s+p.minutes,0));
  return trip.stops.map((s,i)=>(i+1)+'. '+s.place.name).join('\n')+'\nTravel: '+(total.travel??'unknown')+' min. Visits: '+total.visits+' min. Overall: '+(total.total??'unknown')+' min. Travel cost: '+money(total.cost)+'. These are DEMO estimates, not live fares or schedules.';
 }
 const matches=places.filter(p=>q.includes(p.name.toLowerCase())||p.name.toLowerCase().split(/[ ,]+/).some(w=>w.length>4&&q.includes(w)));
 if(matches.length)return matches.map(p=>p.name+': '+(p.summary||'Published visitor details are not available yet.')).join('\n')+'\nSelect its map point to view details or add it to your plan.';
 if(/place|visit|temple|nature|erode|hello|hi|vanakkam|இட|ஈரோ|வணக்கம்/.test(q))return 'Erode reference places: '+places.map(p=>p.name).join(', ')+'. Choose a map point and tap Add to plan. Ask about your trip, travel time or cost.';
 return 'The AI service is not configured, so I can currently help with the Erode place list, your selected stops, vehicle choices and demo trip totals. Try “show my trip cost”.';
}
