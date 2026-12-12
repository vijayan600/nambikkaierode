import type {Leg,Trip} from '../types';
import {landmarks} from './erode-map';
export const transportModes=['auto','bus','bike_taxi'] as const;
export type TransportMode=typeof transportModes[number];
export const transportLabels={auto:'Auto',bus:'Bus',bike_taxi:'Bike taxi'};
// USER-APPROVED DEMO SCENARIOS. Not measured distances, fares or bus schedules.
const demoKm=[[0,18,25,55,70,72,80,85],[18,0,20,52,65,67,75,80],[25,20,0,32,45,44,50,55],[55,52,32,0,16,22,30,40],[70,65,45,16,0,6,15,28],[72,67,44,22,6,0,12,24],[80,75,50,30,15,12,0,20],[85,80,55,40,28,24,20,0]];
export function planningKm(key:string,road?:Leg):number|null {if(road&&Number.isFinite(road.km))return road.km;const [a,b]=key.split('>'),i=landmarks.findIndex(p=>p.id===a),j=landmarks.findIndex(p=>p.id===b);return i>=0&&j>=0?demoKm[i][j]:null;}
export function selectedMode(trip:Trip,key:string):TransportMode {const mode=trip.legModes?.[key];return transportModes.includes(mode as TransportMode)?mode as TransportMode:'auto';}
export function modeMinutes(trip:Trip,key:string,mode:TransportMode,road?:Leg):number|null {
 const manual=trip.vehicleMinutes?.[key]?.[mode]??(mode==='auto'?trip.travelMinutes?.[key]:undefined);
 if(typeof manual==='number'&&Number.isFinite(manual)&&manual>=0&&manual<=1440)return manual;
 const km=planningKm(key,road);if(km==null)return null;if(km===0)return 0;
 // Explicit demo model: Auto 30 km/h; Bus 25 km/h + 8 min wait; Bike 40 km/h + 2 min pickup.
 return Math.ceil(km/(mode==='auto'?30:mode==='bus'?25:40)*60)+(mode==='bus'?8:mode==='bike_taxi'?2:0);
}
export function modeCost(trip:Trip,key:string,mode:TransportMode,road?:Leg):number|null {
 const manual=trip.vehicleCosts?.[key]?.[mode];if(typeof manual==='number'&&Number.isFinite(manual)&&manual>=0)return manual;
 const km=planningKm(key,road);if(km==null)return null;if(km===0)return 0;
 // Demo INR per leg. Bus is one passenger; auto/bike represent one booking.
 return Math.round(mode==='auto'?30+18*km:mode==='bus'?10+2.5*km:20+10*km);
}
export function transportLeg(trip:Trip,key:string,road:Leg):Leg {const mode=selectedMode(trip,key);return {...road,mode,km:planningKm(key,road)??NaN,minutes:modeMinutes(trip,key,mode,road),cost:modeCost(trip,key,mode,road),demo:true,manual:trip.vehicleMinutes?.[key]?.[mode]!=null||(mode==='auto'&&trip.travelMinutes?.[key]!=null)};}
export function tripTotals(legs:Leg[],visits:number){const travelComplete=legs.every(l=>l.minutes!=null),costComplete=legs.every(l=>l.cost!=null);const travel=legs.reduce((s,l)=>s+(l.minutes??0),0);return {travel:travelComplete?travel:null,visits,total:travelComplete?travel+visits:null,cost:costComplete?legs.reduce((s,l)=>s+(l.cost??0),0):null};}
