import { createClient } from '@supabase/supabase-js';
const url = import.meta.env?.VITE_SUPABASE_URL;
const key = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key);
export const supabase = createClient(url || 'https://unconfigured.supabase.co', key || 'unconfigured', { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
export async function invoke<T>(name: string, body: unknown): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body: body as object });
  if (error) { if(error.name==='FunctionsFetchError') throw new Error('Payment or server service could not be reached. Check your connection and try again.'); const detail = await error.context?.json?.().catch(() => null); throw new Error(detail?.error || error.message); }
  if (data?.error) throw new Error(data.error);
  return data as T;
}