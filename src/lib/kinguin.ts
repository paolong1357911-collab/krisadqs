import { z } from 'zod';

export const kinguinSettingsSchema = z.object({
  exchange_rate: z.number().finite().positive().max(1000),
  profit_mode: z.enum(['percent', 'fixed']),
  profit_value: z.number().finite().min(0).max(100000),
  environment: z.enum(['production', 'sandbox']),
  auto_order: z.boolean(),
});
export type KinguinSettings = z.infer<typeof kinguinSettingsSchema>;
export const kinguinProductSchema = z.object({
  kinguinId: z.number().int().positive(), productId: z.string().min(1), name: z.string(),
  price: z.number().finite().nonnegative(), qty: z.number().int().nonnegative().default(0),
  textQty: z.number().int().nonnegative().default(0), platform: z.string().default(''),
  regionalLimitations: z.string().default(''), countryLimitation: z.array(z.string()).optional(),
  isPreorder: z.boolean().default(false), steam: z.string().optional(), genres: z.array(z.string()).default([]),
  images: z.object({ cover: z.object({ url: z.string().optional() }).optional() }).optional(),
});
export type KinguinProduct = z.infer<typeof kinguinProductSchema>;
export function kinguinPrice(cost: number, settings: Pick<KinguinSettings, 'exchange_rate' | 'profit_mode' | 'profit_value'>) {
  if (!Number.isFinite(cost) || cost < 0 || !Number.isFinite(settings.exchange_rate) || settings.exchange_rate <= 0 || !Number.isFinite(settings.profit_value) || settings.profit_value < 0) throw new Error('กรุณาตั้งค่าเรทและกำไรให้ถูกต้อง');
  const base = cost * settings.exchange_rate;
  const price = settings.profit_mode === 'percent' ? base * (1 + settings.profit_value / 100) : base + settings.profit_value;
  return Math.ceil((price - 1e-9) * 100) / 100;
}
export function kinguinRegion(product: KinguinProduct): string | null {
  const region = product.regionalLimitations.trim().toLowerCase();
  if (['global', 'region free', 'region-free', 'worldwide'].includes(region)) return 'Global';
  if (['row', 'rest of world'].includes(region)) return 'ROW';
  if (['sea', 'south east asia', 'southeast asia', 'asia', 'thailand'].includes(region)) return 'SEA';
  return null;
}
export function kinguinEligible(product: KinguinProduct) {
  // Absence of excluded-country data is not evidence of Thai activation.
  const excluded = product.countryLimitation;
  return product.platform.toLowerCase() === 'steam' && !product.isPreorder && kinguinRegion(product) !== null
    && Array.isArray(excluded) && !excluded.some(code => ['TH', 'THA', 'THAILAND'].includes(code.toUpperCase()));
}
export const orderStatusLabel: Record<string, string> = {
  pending_payment: 'รออนุมัติสลิป', paid: 'ชำระแล้ว รอส่งคีย์', processing: 'กำลังรับคีย์จาก Kinguin',
  attention: 'รอแอดมินตรวจสอบ', completed: 'ส่งคีย์สำเร็จ', refunded: 'คืนเงินเข้ากระเป๋าแล้ว', rejected: 'ไม่อนุมัติสลิป',
};