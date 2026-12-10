import type {Leg,Trip} from '../types';
export const transportModes=['auto','bus','bike_taxi'] as const;
export type TransportMode=typeof transportModes[number];
export const transportLabels={auto:'Auto',bus:'Bus',bike_taxi:'Bike taxi'};
export function selectedMode(trip:Trip,key:string):TransportMode {const mode=trip.legModes?.[key];return transportModes.includes(mode as TransportMode)?mode as TransportMode:'auto';}
export function modeMinutes(trip:Trip,key:string,mode:TransportMode,road?:Leg):number|null{
 const value=trip.vehicleMinutes?.[key]?.[mode]??(mode==='auto'?trip.travelMinutes?.[key]:undefined);
 if(typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1440)return value;
 return mode==='auto'&&road?.minutes!=null?road.minutes:null;
}
export function transportLeg(trip:Trip,key:string,road:Leg):Leg{const mode=selectedMode(trip,key);return {...road,mode,minutes:modeMinutes(trip,key,mode,road),manual:trip.vehicleMinutes?.[key]?.[mode]!=null||(mode==='auto'&&trip.travelMinutes?.[key]!=null)};}
