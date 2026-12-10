import { emptyTrip } from '../hooks/useItinerary';
import { type Trip } from '../types';
export function validateDraft(value:unknown):Trip{const base=emptyTrip();if(!value||typeof value!=='object')return base;const v=value as Trip;if(!Array.isArray(v.stops)||!/^\d{4}-\d{2}-\d{2}$/.test(v.date)||!/^\d{2}:\d{2}$/.test(v.departure))return base;return {...base,...v,stops:v.stops.filter(s=>s?.place&&typeof s.place.id==='string'&&typeof s.place.name==='string'&&Number.isFinite(s.minutes)&&s.minutes>=0&&s.minutes<=1440).slice(0,30)};}
