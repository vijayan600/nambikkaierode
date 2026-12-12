import type { Place } from '../types';
// These are diagram positions, NOT latitude/longitude or routing data.
// Static diagram reference labels; published details are fetched from Supabase.
export const landmarks=[
{id:'bannari-amman-temple',name:'Bannari Amman Temple',category:'Temple',x:31,y:25},
{id:'bhavanisagar-dam',name:'Bhavanisagar Dam',category:'Nature / Dam',x:22,y:43},
{id:'kodiveri-dam',name:'Kodiveri Dam',category:'Nature / Dam',x:43,y:42},
{id:'bhavani-sangameshwarar-temple',name:'Sangameshwarar Temple, Bhavani',category:'Temple',x:69,y:46},
{id:'govt-museum-erode',name:'Government Museum, Erode',category:'Museum',x:72,y:63},
{id:'thindalmalai-murugan-temple',name:'Thindalmalai Murugan Temple',category:'Temple',x:52,y:66},
{id:'vellode-bird-sanctuary',name:'Vellode Bird Sanctuary',category:'Nature',x:62,y:81},
{id:'chennimalai-murugan-temple',name:'Chennimalai Murugan Temple',category:'Temple',x:36,y:86}
];
export function mapPlaces(published:Place[]):Place[]{return [...landmarks.map(l=>published.find(p=>p.id===l.id)||{id:l.id,name:l.name,name_ta:null,category:l.category,summary:null,visitor_notes:null,address:null,distance_note:null,lat:null,lng:null,timings:null,ticket:null,images:[],source:null,published:false,updated_at:'',mapReference:true}),...published.filter(p=>!landmarks.some(l=>l.id===p.id))];}
export function diagramPoint(id:string,index=0){const known=landmarks.find(l=>l.id===id);return known?{x:known.x,y:known.y}:{x:14+(index%4)*22,y:92};}
