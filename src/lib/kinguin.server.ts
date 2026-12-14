import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { kinguinEligible, kinguinPrice, kinguinProductSchema, kinguinRegion, kinguinSettingsSchema, type KinguinSettings } from './kinguin';
import { steamReadableText } from './steam-details';
import { GAME_GENRES } from './product-metadata';

export async function assertKinguinAdmin(client: SupabaseClient<Database>, userId: string) {
  const { data, error } = await client.rpc('has_role', { _user_id: userId, _role: 'admin' });
  if (error || data !== true) throw new Error('คุณไม่มีสิทธิ์จัดการ Kinguin');
}
export async function loadKinguinSettings() {
  const { data, error } = await supabaseAdmin.from('kinguin_settings').select('*').eq('id', 1).single();
  if (error) throw new Error('โหลดการตั้งค่า Kinguin ไม่สำเร็จ');
  return kinguinSettingsSchema.parse(data);
}
export async function kinguinApi(path: string, environment: string, body?: object): Promise<unknown> {
  const key = environment === 'sandbox' ? process.env['KINGUIN_SANDBOX_API_KEY'] : process.env['KINGUIN_API_KEY'];
  if (!key) throw new Error(environment === 'sandbox' ? 'ยังไม่ได้เชื่อมต่อ API Key ของ Kinguin Sandbox' : 'ยังไม่ได้เชื่อมต่อ Kinguin API Key');
  const base = environment === 'sandbox' ? 'https://gateway.sandbox.kinguin.net/esa/api' : 'https://gateway.kinguin.net/esa/api';
  const response = await fetch(base + path, {
    method: body ? 'POST' : 'GET', headers: { 'X-Api-Key': key, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), redirect: 'manual', signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) {
    // Never propagate provider bodies: they can include credentials or key serials.
    console.error('Kinguin request failed', response.status);
    throw new Error(`Kinguin ตอบกลับ ${response.status}: ${response.status === 401 ? 'กรุณาตรวจ API Key' : response.status === 403 ? 'กรุณาตรวจสิทธิ์บัญชี Kinguin' : 'กรุณาตรวจยอดเงินหรือสถานะบริการแล้วลองอีกครั้ง'}`);
  }
  return response.json();
}
export async function getKinguinProduct(id: number, environment: string) {
  return kinguinProductSchema.parse(await kinguinApi(`/v1/products/${id}`, environment));
}
export async function importKinguin(id: number) {
  const settings = await loadKinguinSettings();
  const product = await getKinguinProduct(id, settings.environment);
  if (!kinguinEligible(product)) throw new Error('สินค้านี้ไม่ใช่ Steam โซนที่ยืนยันว่าไม่จำกัดประเทศไทย หรือเป็นสินค้าพรีออเดอร์');
  const price = kinguinPrice(product.price, settings);
  const { data: existing, error: lookupError } = await supabaseAdmin.from('kinguin_products').select('product_id').eq('environment', settings.environment).eq('kinguin_product_id', product.productId).maybeSingle();
  if (lookupError) throw new Error('ตรวจสินค้าซ้ำไม่สำเร็จ');
  if (existing) return { productId: existing.product_id, existing: true };
  const { data: row, error } = await supabaseAdmin.from('products').insert({ title: product.name, category: 'steam-cdkey', product_type: 'steam_key', price, original_price: price,
    key_region: kinguinRegion(product) ?? '', thailand_activation: 'supported', steam_app_id: product.steam && /^\d+$/.test(product.steam) ? product.steam : null,
    genres: product.genres.filter(genre => GAME_GENRES.some(item => item === genre)), description: steamReadableText(product.name), is_active: false,
  }).select('id').single();
  if (error) throw new Error('บันทึกสินค้า Kinguin ไม่สำเร็จ');
  const linked = await supabaseAdmin.from('kinguin_products').insert({ product_id: row.id, kinguin_product_id: product.productId, kinguin_id: product.kinguinId, cost_eur: product.price,
    region: kinguinRegion(product) ?? '', environment: settings.environment, supplier_stock: Math.min(product.qty, product.textQty),
  });
  if (linked.error) { await supabaseAdmin.from('products').delete().eq('id', row.id); throw new Error('สินค้านี้ถูกนำเข้าแล้ว หรือบันทึกข้อมูล Kinguin ไม่สำเร็จ'); }
  // Provider covers are validated and copied privately; never let an arbitrary URL reach fetch.
  const cover = product.images?.cover?.url;
  if (cover) {
    try {
      const url = new URL(cover);
      if (url.protocol === 'https:' && (url.hostname.endsWith('.kinguin.net') || url.hostname === 'kinguin.net')) {
        const image = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: 'manual' });
        const contentType = image.headers.get('content-type')?.split(';')[0] ?? '';
        if (image.ok && ['image/jpeg','image/png','image/webp'].includes(contentType)) {
          const bytes = await image.arrayBuffer();
          if (bytes.byteLength > 0 && bytes.byteLength <= 10 * 1024 * 1024) {
            const path = `products/${row.id}/${crypto.randomUUID()}`;
            const uploaded = await supabaseAdmin.storage.from('covers').upload(path, bytes, { contentType });
            if (!uploaded.error) { const saved = await supabaseAdmin.from('products').update({ cover_url: `storage://covers/${path}` }).eq('id', row.id); if (saved.error) await supabaseAdmin.storage.from('covers').remove([path]); }
          }
        }
      }
    } catch { /* Product remains a hidden draft; Steam sync or manual cover can complete it. */ }
  }
  return { productId: row.id, existing: false };
}
export async function syncKinguinPrice(productId: string) {
  const settings = await loadKinguinSettings();
  const { data: link, error } = await supabaseAdmin.from('kinguin_products').select('*').eq('product_id', productId).single();
  if (error) throw new Error('ไม่พบข้อมูล Kinguin ของสินค้า');
  if (link.environment !== settings.environment) throw new Error('สภาพแวดล้อมสินค้าต่างจากการตั้งค่าปัจจุบัน');
  const product = await getKinguinProduct(link.kinguin_id, link.environment);
  if (product.productId !== link.kinguin_product_id || !kinguinEligible(product)) {
    await supabaseAdmin.from('kinguin_products').update({ supplier_stock: 0 }).eq('product_id', productId);
    throw new Error('สินค้าหรือโซนเปลี่ยนไป ระบบหยุดจำหน่ายรายการนี้');
  }
  const price = kinguinPrice(product.price, settings);
  const updated = await supabaseAdmin.from('products').update({ price }).eq('id', productId);
  if (updated.error) throw new Error('อัปเดตราคาขายไม่สำเร็จ');
  const saved = await supabaseAdmin.from('kinguin_products').update({ cost_eur: product.price, supplier_stock: Math.min(product.qty, product.textQty), synced_at: new Date().toISOString() }).eq('product_id', productId);
  if (saved.error) throw new Error('อัปเดตราคาทุนไม่สำเร็จ');
  return { productId, price };
}
export async function fulfillKinguinOrder(orderId: string) {
  const { data: order, error } = await supabaseAdmin.from('orders').select('id,status,price').eq('id', orderId).single();
  if (error) throw new Error('ไม่พบคำสั่งซื้อ');
  if (['completed','refunded','rejected','pending_payment'].includes(order.status)) return { orderId, status: order.status };
  const { data: link, error: linkError } = await supabaseAdmin.from('kinguin_orders').select('*').eq('order_id', orderId).single();
  if (linkError) throw new Error('ไม่พบข้อมูลคำสั่งซื้อ Kinguin');
  let supplierId = link.supplier_order_id;
  if (order.status === 'paid' && !link.attempted_at) {
    try {
      const settings = await loadKinguinSettings();
      if (!settings.auto_order || settings.environment !== link.environment) throw new Error('ระบบสั่งซื้อ Kinguin ถูกปิดไว้');
      const result = await kinguinApi(`/v1/products?productId=${encodeURIComponent(link.supplier_product_id)}&limit=1`, link.environment) as { results?: unknown[] };
      const product = kinguinProductSchema.parse(result.results?.[0]);
      if (product.productId !== link.supplier_product_id || !kinguinEligible(product) || Math.min(product.qty, product.textQty) < 1 || product.price * link.exchange_rate > Number(order.price)) throw new Error('สินค้าหมดหรือทุนล่าสุดสูงกว่าราคาที่ชำระ');
      const balance = await kinguinApi('/v1/balance', link.environment) as { balance?: number };
      if (typeof balance.balance !== 'number' || balance.balance < product.price) throw new Error('ยอดเงินทุน Kinguin ไม่เพียงพอ');
      const costSaved = await supabaseAdmin.from('kinguin_orders').update({ cost_eur: product.price }).eq('order_id', orderId);
      if (costSaved.error) throw new Error('บันทึกทุนไม่สำเร็จ');
      const claimed = await supabaseAdmin.rpc('claim_kinguin_order', { _order_id: orderId });
      if (claimed.error) throw new Error('ล็อกคำสั่งซื้อไม่สำเร็จ');
      if (!claimed.data) return { orderId, status: 'processing' };
    } catch (error) {
      await supabaseAdmin.from('kinguin_orders').update({ error_message: error instanceof Error ? error.message : 'ตรวจข้อมูลก่อนสั่งซื้อไม่สำเร็จ' }).eq('order_id', orderId);
      const refunded = await supabaseAdmin.rpc('refund_kinguin_order', { _order_id: orderId });
      return { orderId, status: refunded.error ? 'attention' : (await supabaseAdmin.from('orders').select('status').eq('id', orderId).single()).data?.status ?? 'attention' };
    }
    // A durable claim precedes POST. Any timeout after this point is ambiguous: never POST again.
    try {
      const placed = await kinguinApi('/v2/order', link.environment, { products: [{ productId: link.supplier_product_id, qty: 1, price: (await supabaseAdmin.from('kinguin_orders').select('cost_eur').eq('order_id', orderId).single()).data?.cost_eur, keyType: 'text' }], orderExternalId: orderId }) as { orderId?: string };
      if (!placed.orderId) throw new Error('Kinguin ยังไม่ส่งเลขคำสั่งซื้อ');
      supplierId = placed.orderId;
      const saved = await supabaseAdmin.from('kinguin_orders').update({ supplier_order_id: supplierId }).eq('order_id', orderId);
      if (saved.error) throw new Error('บันทึกเลขคำสั่งซื้อไม่สำเร็จ');
    } catch {
      await supabaseAdmin.from('orders').update({ status: 'attention' }).eq('id', orderId).eq('status','processing');
      return { orderId, status: 'attention' };
    }
  }
  if (!supplierId && link.attempted_at) {
    const found = await kinguinApi(`/v1/order?orderExternalId=${encodeURIComponent(orderId)}&limit=10`, link.environment) as { results?: Array<{ orderId?: string; orderExternalId?: string }> };
    const exact = found.results?.filter(item => item.orderExternalId === orderId);
    if (exact?.length === 1 && exact[0]?.orderId) {
      supplierId = exact[0].orderId;
      const saved = await supabaseAdmin.from('kinguin_orders').update({ supplier_order_id: supplierId }).eq('order_id', orderId);
      if (saved.error) throw new Error('บันทึกเลขคำสั่งซื้อไม่สำเร็จ');
    }
  }
  if (!supplierId) return { orderId, status: 'attention' };
  try {
    const keys = await kinguinApi(`/v2/order/${encodeURIComponent(supplierId)}/keys`, link.environment) as Array<{ productId?: string; type?: string; serial?: string }>;
    const key = Array.isArray(keys) ? keys.find(item => item.productId === link.supplier_product_id && item.type === 'text/plain' && item.serial?.trim()) : undefined;
    if (!key?.serial) return { orderId, status: 'processing' };
    const completed = await supabaseAdmin.rpc('complete_kinguin_order', { _order_id: orderId, _supplier_order_id: supplierId, _key: key.serial });
    if (completed.error) throw new Error('บันทึกคีย์ไม่สำเร็จ');
    return { orderId, status: 'completed' };
  } catch { return { orderId, status: 'processing' }; }
}