import { Polyline } from 'react-leaflet';
import type { Leg } from '../../types';
export default function RouteLayer({legs}:{legs:Leg[]}) { return <>{legs.map((leg,i)=><Polyline key={i} positions={leg.coordinates} pathOptions={{color:leg.approximate?'#b27b31':'#20594e',weight:5,opacity:.85,dashArray:leg.approximate?'8 10':undefined}}/>)}</>; }