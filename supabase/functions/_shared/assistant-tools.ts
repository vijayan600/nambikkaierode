import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { env } from './admin.ts';
const db=()=>createClient(env('SUPABASE_URL'),Deno.env.get('SUPABASE_PUBLISHABLE_KEY')||env('SUPABASE_ANON_KEY'),{auth:{persistSession:false}});
const schema=(properties:Record<string,unknown>,required:string[]=[])=>({type:'object',properties,required});
const string={type:'string'};
export const definitions=[
{name:'search_places',description:'Search published Erode places by name. Empty query lists places.',parameters:schema({query:string})},
{name:'get_place',description:'Read one published place by its exact ID.',parameters:schema({id:string},['id'])},
{name:'list_sellers',description:'Read public sellers. Verification and GI membership are separate.',parameters:schema({query:string})},
{name:'get_product',description:'Read an active product from a verified seller by exact ID.',parameters:schema({id:string},['id'])},
{name:'get_travel_rates',description:'Get admin-entered estimated auto/car rates.',parameters:schema({})},
{name:'estimate_trip',description:'Estimate route between 2 to 8 published place IDs. No live traffic.',parameters:schema({place_ids:{type:'array',items:string}},['place_ids'])}
];
async function result(query:PromiseLike<{data:unknown;error:unknown}>){const {data,error}=await query;if(error)throw error;return data;}
const clean=(v:unknown)=>typeof v==='string'?v.replace(/[%_]/g,'').slice(0,150):'';
export async function execute(name:string,args:Record<string,unknown>):Promise<unknown>{
 const client=db();
 if(name==='search_places')return result(client.from('places').select('id,name,name_ta,category,summary,lat,lng').eq('published',true).ilike('name','%'+clean(args.query)+'%').limit(12));
 if(name==='get_place'){const data=await result(client.from('places').select('id,name,summary,timings,ticket,visitor_notes,visitor_notes_verified,address,lat,lng').eq('id',clean(args.id)).eq('published',true).maybeSingle()) as Record<string,unknown>|null;if(data&&!data.visitor_notes_verified)data.visitor_notes=null;return data;}
 if(name==='list_sellers')return result(client.from('sellers').select('id,slug,business_name,address,status,gi_authorized_user_no').ilike('business_name','%'+clean(args.query)+'%').limit(12));
 if(name==='get_product')return result(client.from('products').select('id,name,description,price,unit,price_updated_at,stock,seller_id').eq('id',clean(args.id)).eq('active',true).maybeSingle());
 if(name==='get_travel_rates')return result(client.from('travel_rates').select('mode,base_fare,per_km'));
 if(name==='estimate_trip'){
  const ids=args.place_ids;if(!Array.isArray(ids)||ids.length<2||ids.length>8||ids.some(id=>typeof id!=='string'))throw new Error('Choose 2 to 8 place IDs');
  const data=await result(client.from('places').select('id,lat,lng').in('id',ids).eq('published',true)) as {id:string;lat:number|null;lng:number|null}[];
  const points=ids.map(id=>data.find(p=>p.id===id));if(points.some(p=>!p||p.lat==null||p.lng==null))return {error:'Coordinates not available'};
  const response=await fetch('https://router.project-osrm.org/route/v1/driving/'+points.map(p=>p!.lng+','+p!.lat).join(';')+'?overview=false',{signal:AbortSignal.timeout(10000)});
  if(!response.ok)return {error:'Route estimate unavailable'};const route=(await response.json()).routes?.[0];if(!route)return {error:'Route estimate unavailable'};
  const rates=await result(client.from('travel_rates').select('mode,base_fare,per_km')) as {mode:string;base_fare:number;per_km:number}[];
  return {distance_km:route.distance/1000,duration_minutes:Math.ceil(route.duration/60),label:'Estimated, not live',costs:rates.map(r=>({mode:r.mode,inr:Math.round(Number(r.base_fare)+route.distance/1000*Number(r.per_km))}))};
 }
 throw new Error('Unknown read-only tool');
}
