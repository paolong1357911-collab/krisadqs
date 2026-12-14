import { createServerFn } from '@tanstack/react-start';
export const getPublicReviews = createServerFn({method:'GET'}).inputValidator((input: {productId: string | null; offset: number}) => {
 if (input.productId !== null && !/^[0-9a-f-]{36}$/i.test(input.productId)) throw new Error('ไม่พบสินค้า');
 return {productId:input.productId,offset:Math.max(0,Math.min(100000,Math.floor(input.offset) || 0))};
}).handler(async ({data}) => {
 const {publicClient} = await import('./catalog.server');
 const client = publicClient();
 const args = data.productId ? {_product_id:data.productId} : {};
 const [reviews, summary] = await Promise.all([client.rpc('public_reviews',{...args,_offset:data.offset}),client.rpc('review_summary',args)]);
 if (reviews.error || summary.error) throw new Error('ไม่สามารถโหลดรีวิวได้');
 return {reviews:reviews.data ?? [],total:Number(summary.data?.[0]?.total ?? 0),average:Number(summary.data?.[0]?.average ?? 0)};
});
