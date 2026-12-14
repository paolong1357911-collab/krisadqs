import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getStoreContent } from './catalog.functions';
import { CATEGORIES } from '@/data/products';
import type { StoreContent } from './store-management';

const localStoreContent: StoreContent = {
  categories: CATEGORIES.map((category, index) => ({ id: category.id, label: category.label, card_label: category.cardLabel, description: category.description, group_title: 'หมวดหมู่สินค้า', is_active: true, sort_order: index })),
  banner: null,
  contact: null,
};

export const storeContentQuery = () => queryOptions({queryKey:['store-content'], queryFn:async()=>{
  try { return await getStoreContent(); } catch { return localStoreContent; }
},staleTime:30_000});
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
