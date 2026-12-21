import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import type { Place, Seller, Product, CatalogItem, GIRecord, Rate } from '../types';
export function useRows<T>(table: string, filters: Record<string, string | boolean> = {}, columns = '*') {
  return useQuery({ queryKey: [table, filters, columns], queryFn: async () => {
    let query = supabase.from(table).select(columns);
    for (const [key, value] of Object.entries(filters)) query = query.eq(key, value);
    const { data, error } = await query.limit(1000); if (error) throw error;
    return data as unknown as T[];
  }});
}
export const usePlaces = () => useRows<Place>('places', { published: true });
export const useSellers = () => useRows<Seller>('sellers', {is_demo:false,status:'verified'}, 'id,slug,owner_id,business_name,seller_type,address,place_id,lat,lng,gi_record_id,gi_authorized_user_no,status,public_contact,updated_at,is_demo');
export const useProducts = () => useRows<Product>('products', { active: true, 'sellers.is_demo':false,'sellers.status':'verified' }, '*,sellers!inner(is_demo,status)');
export const useCatalog = () => useRows<CatalogItem>('catalog_items');
export const useGI = () => useRows<GIRecord>('gi_records');
export const useRates = () => useRows<Rate>('travel_rates');
