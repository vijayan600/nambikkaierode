import type { Rate } from '../types';
export function estimateCost(km: number, rate?: Rate) { return rate && Number.isFinite(km) && km >= 0 && Number(rate.per_km) >= 0 && Number(rate.base_fare) >= 0 ? Math.round((Number(rate.base_fare) + km * Number(rate.per_km)) * 100) / 100 : null; }
export const money = (value: number | null | undefined) => value == null ? 'Not available yet' : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);
export function clockTime(minutes: number) { const day = Math.floor(minutes / 1440); return String(Math.floor(minutes / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(minutes % 60)).padStart(2, '0') + (day ? ' (+' + day + 'd)' : ''); }
export const timeMinutes = (value: string) => { const [h, m] = value.split(':').map(Number); return h * 60 + m; };
