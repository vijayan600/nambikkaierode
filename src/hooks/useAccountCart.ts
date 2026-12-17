import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { CartLine } from './useCart';

const guestKey = 'thadam-guest-cart';
function merge(items: CartLine[], lines: CartLine[]) {
  const quantities = new Map(items.map(i => [i.product_id, i.qty]));
  for (const { product_id, qty } of lines)
    quantities.set(product_id, Math.min(99, (quantities.get(product_id) || 0) + qty));
  return Array.from(quantities, ([product_id, qty]) => ({ product_id, qty }));
}
function readGuest(): CartLine[] {
  try {
    return JSON.parse(sessionStorage.getItem(guestKey) || '[]').filter((i: CartLine) =>
      typeof i.product_id === 'string' && Number.isInteger(i.qty) && i.qty > 0);
  } catch { return []; }
}
type State = { id: string | null; items: CartLine[]; loading?: boolean; error?: string; saving?: boolean };
export function useAccountCart(id: string | null, initializing: boolean, approved: boolean) {
  const [state, render] = useState<State>({ id: null, items: [], loading: true });
  const current = useRef(state);
  const queue = useRef(Promise.resolve());
  const guest = useRef<{id?:string; items:CartLine[]} | undefined>(undefined);
  const [reload, retry] = useState(0);
  function show(next: State) {
    current.current = next;
    render(next);
  }
  function save(items: CartLine[]) {
    if (current.current.id !== id || current.current.loading) return;
    if (!id) {
      try { sessionStorage.setItem(guestKey, JSON.stringify(items)); } catch { /* memory only */ }
      show({ id, items });
      return;
    }
    if (!approved) return;
    const pending = { id, items, saving: true };
    show(pending);
    queue.current = queue.current.then(async () => {
      try {
        const { error } = await supabase.from('user_carts').upsert({ user_id: id, items });
        if (error) throw error;
        if (current.current === pending) show({ id, items });
      } catch {
        if (current.current === pending) show({ id, items, error: 'Cart changes are not saved. Check your connection and retry.' });
      }
    });
  }
  useEffect(() => {
    try { localStorage.removeItem('nambikkai-cart-v1'); } catch { /* legacy shared cart */ }
    if (initializing) return;
    if (!id) {
      guest.current = undefined;
      show({ id, items: readGuest() });
      return;
    }
    if (guest.current?.id !== id) {
      guest.current = { id, items: current.current.id === null && !current.current.loading ? current.current.items : readGuest() };
      try { sessionStorage.removeItem(guestKey); } catch { /* memory only */ }
    }
    show({ id, items: [], loading: true });
    if (!approved) return;
    let live = true;
    async function load() {
      try {
        await queue.current;
        if (!live) return;
        const { data, error } = await supabase.from('user_carts').select('items').eq('user_id', id!).maybeSingle();
        if (error) throw error;
        if (!live) return;
        const items = data?.items || [];
        const extra = guest.current?.items || [];
        guest.current = { id: id!, items: [] };
        show({ id, items });
        if (extra.length) save(merge(items, extra));
      } catch {
        if (live) show({ id, items: [], loading: true, error: 'Could not load your saved cart.' });
      }
    }
    void load();
    return () => { live = false; };
  }, [id, initializing, approved, reload]);
  const visible: State = state.id === id && !initializing && (!id || approved)
    ? state : { id, items: [], loading: true };
  return { ...visible, setItems: save,
    retry: () => visible.loading ? retry(x => x + 1) : save(visible.items),
    add: (product_id: string) => save(merge(current.current.items, [{ product_id, qty: 1 }])) };
}
