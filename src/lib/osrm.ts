import type { Point, Leg } from '../types';
export function directKm(a: Point, b: Point) { const rad = Math.PI / 180; const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2; return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h))); }
export function fallbackKm(a:Point,b:Point){return directKm(a,b)*1.3;}
export async function routeLeg(a: Point, b: Point, signal?: AbortSignal): Promise<Leg> {
  if (a.lat === b.lat && a.lng === b.lng) return { km: 0, minutes: 0, coordinates: [[a.lat, a.lng], [b.lat, b.lng]], approximate: false };
  try {
    const res = await fetch('https://router.project-osrm.org/route/v1/driving/' + a.lng + ',' + a.lat + ';' + b.lng + ',' + b.lat + '?overview=full&geometries=geojson', { signal: AbortSignal.any([signal || new AbortController().signal, AbortSignal.timeout(12000)]) });
    if (!res.ok) throw new Error('Routing unavailable');
    const data = await res.json(); const route = data.routes?.[0]; if (!route || !Number.isFinite(route.distance) || !Number.isFinite(route.duration)) throw new Error('No road route');
    return { km: route.distance / 1000, minutes: Math.ceil(route.duration / 60), coordinates: route.geometry.coordinates.map(([lng, lat]: number[]) => [lat, lng]), approximate: false };
  } catch (error) {
    if (signal?.aborted) throw error;
    return { km: fallbackKm(a, b), minutes: null, coordinates: [[a.lat, a.lng], [b.lat, b.lng]], approximate: true };
  }
}
