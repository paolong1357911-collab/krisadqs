import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getStoreContent } from './catalog.functions';
export const storeContentQuery = () => queryOptions({queryKey:['store-content'], queryFn:()=>getStoreContent(),staleTime:30_000});
export const adminCategoriesQuery = () => queryOptions({queryKey:['admin-categories'],queryFn:async()=>{
  const {data,error}=await supabase.from('categories').select('*').order('sort_order').order('id').limit(200);
  if(error)throw error;return data??[];
}});
export const adminBannerQuery = () => queryOptions({queryKey:['admin-banner'],queryFn:async()=>{
  const {data,error}=await supabase.from('store_banner').select('*').eq('id',1).single();
  if(error)throw error;return data;
}});
export const adminContactQuery = () => queryOptions({queryKey:['admin-contact'],queryFn:async()=>{
  const {data,error}=await supabase.from('store_contact').select('*').eq('id',1).single();
  if(error)throw error;return data;
}});
