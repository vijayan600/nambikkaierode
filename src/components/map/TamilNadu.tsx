import type {Point,Leg} from '../../types';
import {outline,project} from '../../lib/tamil-nadu';

const towns = [
  ['Chennai',13.08,80.27], ['Villupuram',11.94,79.49], ['Erode',11.34,77.72],
  ['Coimbatore',11.01,76.96], ['Madurai',9.93,78.12], ['Kanyakumari',8.09,77.54],
  ['Tiruchirappalli',10.79,78.70], ['Salem',11.66,78.15], ['Vellore',12.92,79.13],
] as const;

export default function TamilNadu({coords,target,road}:{coords?:GeolocationCoordinates;target:Point|null;road:Leg|null}){
 const point=coords && project(coords.latitude,coords.longitude);
 const visible=point && point.x>=10 && point.x<=350 && point.y>=10 && point.y<=350;
 return <figure className="tn-overview">
  <svg viewBox="0 0 360 360" role="img" aria-label={visible?'Tamil Nadu with your current GPS location':'Tamil Nadu overview'}>
   <path d={outline} fill="#dcead7" stroke="#58866d" strokeWidth="1.3" fillRule="evenodd"/>
   {road&&<polyline fill="none" stroke="#2462ce" strokeWidth="2.5" points={road.coordinates.map(([lat,lng])=>{const {x,y}=project(lat,lng);return x+','+y;}).join(' ')}/>}
   {towns.map(([town,lat,lng])=>{
    const {x,y}=project(lat,lng);
    const left=town==='Erode'||town==='Vellore';
    return <g key={town}><circle cx={x} cy={y} r="2.6" fill="#175144"/>
     <text x={x+(left?-10:10)} y={town==='Tiruchirappalli'?y+10:y+4} textAnchor={left?'end':'start'} fontSize="11.5" fontWeight="600" fill="#153f37">{town}</text></g>;
   })}
   {target&&<circle cx={project(target.lat,target.lng).x} cy={project(target.lat,target.lng).y} r="5" stroke="white" strokeWidth="2" fill="#bd4029"/>}
   {visible&&point&&<g transform={`translate(${point.x} ${point.y})`}><circle r="12" fill="#2563eb" opacity=".2"/><circle r="6" fill="#2563eb" stroke="white" strokeWidth="2"/></g>}
  </svg>
  <figcaption>{visible?'● Your location · ':point?'Outside this view · Choose Street map · ':''}Tamil Nadu · Natural Earth</figcaption>
 </figure>;
}
