import { addStop } from '../lib/schedule';
import { validateDraft } from '../lib/trip';
import { useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import { AuthContext } from '../hooks/useAuth';
import { TripContext, emptyTrip } from '../hooks/useItinerary';
import { CartContext, type CartLine } from '../hooks/useCart';
import { supabase } from '../lib/supabase';
import { type Role, type Trip } from '../types';
import '../lib/i18n';
const client = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 60000, refetchOnWindowFocus: false } } });
function read<T>(key: string, fallback: T): T { try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; } catch { return fallback; } }
function write(key: string, data: unknown) { try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* Storage may be disabled. */ } }
export default function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null), [role, setRole] = useState<Role>('customer'), [loading, setLoading] = useState(true);
  const [trip, setTrip] = useState<Trip>(() => { return validateDraft(read<Trip>('nambikkai-trip-v1', emptyTrip())); });
  const [items, setItems] = useState<CartLine[]>(() => { const value = read<CartLine[]>('nambikkai-cart-v1', []); return Array.isArray(value) ? value.filter(x => typeof x.product_id === 'string' && Number.isInteger(x.qty) && x.qty > 0) : []; });
  const [notice, setNotice] = useState('');
  useEffect(() => { let live = true; const { data } = supabase.auth.onAuthStateChange((_event, session) => { if (live) { setUser(session?.user || null); setLoading(false); client.clear(); } }); return () => { live = false; data.subscription.unsubscribe(); }; }, []);
  useEffect(() => { let live = true; setRole('customer'); if (user) supabase.from('profiles').select('role').eq('id', user.id).single().then(({ data }) => { if (live && data) setRole(data.role); }); return () => { live = false; }; }, [user]);
  useEffect(() => write('nambikkai-trip-v1', trip), [trip]);
  useEffect(() => write('nambikkai-cart-v1', items), [items]);
  useEffect(() => { const timer = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(timer); }, [notice]);
  return <QueryClientProvider client={client}><AuthContext.Provider value={{ user, role, loading }}><TripContext.Provider value={{ trip, setTrip, notice, add: place => {
    setTrip(current => addStop(current, place)); setNotice(place.name + ' added to your plan');
  } }}><CartContext.Provider value={{ items, setItems, add: id => setItems(current => current.some(x => x.product_id === id) ? current.map(x => x.product_id === id ? { ...x, qty: Math.min(99, x.qty + 1) } : x) : [...current, { product_id: id, qty: 1 }]) }}><BrowserRouter>{children}</BrowserRouter></CartContext.Provider></TripContext.Provider></AuthContext.Provider></QueryClientProvider>;
}