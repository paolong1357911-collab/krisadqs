import { queryOptions } from '@tanstack/react-query';
import { getKinguinSettings, getKinguinBalance } from './kinguin.functions';
import { supabase } from '@/integrations/supabase/client';
export const kinguinSettingsQuery = () => queryOptions({ queryKey:['kinguin-settings'], queryFn:() => getKinguinSettings(), staleTime:30000 });
export const kinguinBalanceQuery = () => queryOptions({ queryKey:['kinguin-balance'], queryFn:() => getKinguinBalance(), staleTime:30000, retry:false });
export const kinguinLinksQuery = () => queryOptions({ queryKey:['kinguin-links'], queryFn:async () => {
  const { data,error } = await supabase.from('kinguin_products').select('product_id,kinguin_id,cost_eur,environment,synced_at').order('synced_at',{ascending:false}).limit(1000);
  if(error) throw new Error('โหลดข้อมูล Kinguin ไม่สำเร็จ'); return data ?? [];
} });