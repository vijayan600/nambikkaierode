import {useRows} from '../hooks/usePlaces';
import type {Place} from '../types';
export type Story={is_demo?:boolean;id:string;name:string;craft:string;place_id:string;seller_id:string|null;story:string;photo:string;video:string;workshop:string;apprentice:boolean;learners:number|null;consent:boolean;published:boolean};
export type Trail={id:string;title:string;description:string;stops:string[];published:boolean};
export type Station={place_id:string;enabled:boolean;code:string};
export type Stamp={place_id:string;points:number;earned_at:string;user_id:string};
export type Application={id:string;artisan_id:string;contact:string;visit_date:string;kind:string;status:string;reply:string;created_at:string};
export type Settings={headline:string;intro:string;cover:string;badge:string;points:number;milestone:number;passport_open:boolean;requests_open:boolean};
export const useSettings=()=>useRows<Settings>('heritage_settings');
export const useStories=()=>useRows<Story>('artisan_stories',{published:true});
export const safeLink=(url:string)=>/^https:\/\//i.test(url||'')?url:'';
export const located=(p:Place)=>Number.isFinite(p.lat)&&Number.isFinite(p.lng);
export function km(a:Place,b:Place){
 const r=Math.PI/180;
 return 12742*Math.asin(Math.min(1,Math.sqrt(Math.sin((a.lat!-b.lat!)*r/2)**2+Math.cos(a.lat!*r)*Math.cos(b.lat!*r)*Math.sin((a.lng!-b.lng!)*r/2)**2)));
}
export function suggestions(stops:Place[],places:Place[],stories:Story[]){
 if(!stops.length||!stops.every(located))return [];
 return places.filter(p=>located(p)&&!stops.some(s=>s.id===p.id)&&stories.some(a=>a.place_id===p.id)).map(place=>{
   const options=stops.map((s,i)=>({place,index:i+1,distance:km(s,place)+(stops[i+1]?km(place,stops[i+1])-km(s,stops[i+1]):0)}));
   return options.sort((a,b)=>a.distance-b.distance)[0];
 }).sort((a,b)=>a.distance-b.distance);
}