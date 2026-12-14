import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { kinguinSettingsSchema, kinguinProductSchema, kinguinEligible, kinguinRegion } from './kinguin';
import { assertKinguinAdmin, loadKinguinSettings, kinguinApi, importKinguin, syncKinguinPrice, fulfillKinguinOrder } from './kinguin.server';

export const getKinguinSettings = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await assertKinguinAdmin(context.supabase, context.userId);
  const settings = await loadKinguinSettings();
  return { ...settings, connected: Boolean(process.env['KINGUIN_API_KEY']), sandboxConnected: Boolean(process.env['KINGUIN_SANDBOX_API_KEY']) };
});
export const saveKinguinSettings = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => kinguinSettingsSchema.parse(input)).handler(async ({ data, context }) => {
  await assertKinguinAdmin(context.supabase, context.userId);
  const key = data.environment === 'sandbox' ? process.env['KINGUIN_SANDBOX_API_KEY'] : process.env['KINGUIN_API_KEY'];
  if (data.auto_order && !key) throw new Error('กรุณาเชื่อมต่อ API Key ก่อนเปิดสั่งซื้ออัตโนมัติ');
  const { error } = await context.supabase.from('kinguin_settings').update({ ...data, updated_at: new Date().toISOString() }).eq('id',1);
  if (error) throw new Error('บันทึกการตั้งค่าไม่สำเร็จ');
  return { ok: true };
});
export const getKinguinBalance = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await assertKinguinAdmin(context.supabase, context.userId);
  const settings = await loadKinguinSettings();
  const result = z.object({ balance: z.number().finite() }).parse(await kinguinApi('/v1/balance', settings.environment));
  return { balance: result.balance, environment: settings.environment };
});
export const searchKinguin = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ name: z.string().trim().min(3).max(120), page: z.number().int().min(1).max(10000), region: z.enum(['all','Global','ROW','SEA']) }).parse(input)).handler(async ({ data, context }) => {
  await assertKinguinAdmin(context.supabase, context.userId);
  const settings = await loadKinguinSettings();
  const params = new URLSearchParams({ name: data.name, page: String(data.page), limit:'25', platform:'Steam', isPreorder:'no', withText:'yes' });
  const raw = z.object({ results: z.array(z.unknown()), item_count: z.number() }).parse(await kinguinApi(`/v1/products?${params}`,settings.environment));
  const products = raw.results.flatMap(item => { const parsed = kinguinProductSchema.safeParse(item); return parsed.success && kinguinEligible(parsed.data) && (data.region === 'all' || kinguinRegion(parsed.data) === data.region) ? [parsed.data] : []; });
  return { products, total: raw.item_count, hasNext: data.page * 25 < raw.item_count, excluded: raw.results.length - products.length };
});
export const importKinguinProduct = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ id:z.number().int().positive() }).parse(input)).handler(async ({ data,context }) => {
  await assertKinguinAdmin(context.supabase,context.userId);
  return importKinguin(data.id);
});
export const syncKinguinProducts = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ ids:z.array(z.string().uuid()).min(1).max(20) }).parse(input)).handler(async ({ data,context }) => {
  await assertKinguinAdmin(context.supabase,context.userId);
  const results = [];
  for (const id of data.ids) {
    try { results.push({ ...await syncKinguinPrice(id), ok:true, error:'' }); }
    catch (error) { results.push({ productId:id, price:0, ok:false, error:error instanceof Error ? error.message : 'อัปเดตไม่สำเร็จ' }); }
  }
  return { results };
});
export const purchaseStoreProduct = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ productId:z.string().uuid(), requestId:z.string().uuid(), expectedPrice:z.number().finite().nonnegative(), paymentMethod:z.enum(['wallet','slip']), slipPath:z.string().max(300).nullable() }).parse(input)).handler(async ({ data,context }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: linked, error: lookupError } = await supabaseAdmin.from('kinguin_products').select('product_id').eq('product_id',data.productId).maybeSingle();
  if (lookupError) throw new Error('ตรวจข้อมูลสินค้าไม่สำเร็จ');
  if (!linked) {
    if (data.paymentMethod !== 'wallet') throw new Error('สินค้านี้ชำระผ่านกระเป๋าเงินเท่านั้น');
    const { data: orderId, error } = await context.supabase.rpc('purchase_product',{ _product_id:data.productId });
    if (error) throw error;
    return { orderId, status:'completed' };
  }
  const { data: orderId, error } = await context.supabase.rpc('reserve_kinguin_order', { _product_id:data.productId, _request_id:data.requestId, _expected_price:data.expectedPrice, _payment_method:data.paymentMethod, ...(data.slipPath ? { _slip_path: data.slipPath } : {}) });
  if (error || !orderId) throw new Error(error?.message ?? 'สร้างคำสั่งซื้อไม่สำเร็จ');
  if (data.paymentMethod === 'slip') return { orderId,status:'pending_payment' };
  return fulfillKinguinOrder(orderId);
});
export const refreshKinguinOrder = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ orderId:z.string().uuid() }).parse(input)).handler(async ({ data,context }) => {
  // Read through the caller's RLS before privileged delivery work.
  const order = await context.supabase.from('orders').select('id').eq('id',data.orderId).single();
  if (order.error || !order.data) throw new Error('คุณไม่มีสิทธิ์เข้าถึงคำสั่งซื้อนี้');
  return fulfillKinguinOrder(data.orderId);
});
export const approveKinguinSlip = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ orderId:z.string().uuid(), approve:z.boolean() }).parse(input)).handler(async ({ data,context }) => {
  await assertKinguinAdmin(context.supabase,context.userId);
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const changed = await supabaseAdmin.from('orders').update({ status:data.approve ? 'paid' : 'rejected' }).eq('id',data.orderId).eq('status','pending_payment').eq('payment_method','slip').select('id');
  if (changed.error || !changed.data?.length) throw new Error('คำขอนี้ถูกดำเนินการแล้ว');
  return data.approve ? fulfillKinguinOrder(data.orderId) : { orderId:data.orderId,status:'rejected' };
});