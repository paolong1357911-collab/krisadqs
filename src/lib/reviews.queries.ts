import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getPublicReviews } from './reviews.functions';
export const publicReviewsQuery = (productId: string | null = null,offset = 0) => queryOptions({queryKey:['public-reviews',productId,offset],queryFn:async() => {
  try { return await getPublicReviews({data:{productId,offset}}); }
  catch { return { reviews: [], total: 0, average: 0 }; }
}});
export const ownReviewsQuery = (userId: string) => queryOptions({queryKey:['own-reviews',userId],queryFn:async () => { const result = await supabase.from('reviews').select('id,order_id,scope,rating,body').eq('user_id',userId); if(result.error) throw new Error('โหลดรีวิวไม่สำเร็จ'); return result.data ?? []; }});
export const adminReviewsQuery = () => queryOptions({queryKey:['admin-reviews'],queryFn:async () => {const result = await supabase.from('reviews').select('*').order('created_at',{ascending:false}).limit(500);if(result.error)throw new Error('โหลดรีวิวไม่สำเร็จ');return result.data ?? [];}});
