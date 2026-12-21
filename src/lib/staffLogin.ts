import { supabase } from './supabase';

export function staffDestination(profile: { role: string; account_kind: string }, next?: string | null) {
  if (profile.role === 'admin') {
    return next && /^\/admin(?:\/|\?|$)/.test(next) && !next.includes('\\') ? next : '/admin';
  }
  if (profile.account_kind === 'owner') return '/seller';
  return null;
}

export async function staffLoginTarget(id: string, next?: string | null) {
  const { data, error } = await supabase.from('profiles')
    .select('role,account_kind').eq('id', id).single();
  if (error) throw error;
  const target = staffDestination(data, next);
  if (!target) {
    await supabase.auth.signOut({ scope: 'local' });
    throw new Error('Use a shop owner or admin account. New owners can choose Create an account.');
  }
  return target;
}
