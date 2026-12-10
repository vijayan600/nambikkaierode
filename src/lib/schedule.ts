import type { Trip,Leg,Place } from '../types';

import { timeMinutes } from './cost';
export function addStop(trip:Trip,place:Place):Trip {if(trip.stops.length>=30||trip.stops.some(s=>s.place.id===place.id))return trip;return {...trip,stops:[...trip.stops,{place,minutes:30}]};}
export function scheduleTrip(trip:Trip,legs:Leg[],hasStart:boolean,hasFinal:boolean){
 let cursor:number|null=timeMinutes(trip.departure);if(!Number.isFinite(cursor))cursor=null;
 const stops=trip.stops.map((stop,index)=>{const legIndex=index-(hasStart?0:1),leg=legs[legIndex];if(legIndex>=0)cursor=cursor==null||leg?.minutes==null?null:cursor+leg.minutes;
 const arrival=cursor;if(cursor!=null)cursor+=stop.minutes;return {arrival,departure:cursor,leg};});
 if(hasFinal){const leg=legs[trip.stops.length-(hasStart?0:1)];cursor=cursor==null||leg?.minutes==null?null:cursor+leg.minutes;}
 return {stops,finish:cursor,late:cursor!=null&&!!trip.arriveBy&&cursor>timeMinutes(trip.arriveBy)};
}
export function displayTime(minutes:number){const h=Math.floor(minutes/60)%24,m=Math.floor(minutes%60),day=Math.floor(minutes/1440);return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h>=12?'PM':'AM')+(day?' (+'+day+'d)':'');}
