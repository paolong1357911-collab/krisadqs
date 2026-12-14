export interface StoreCategory {
  id: string;
  label: string;
  card_label: string;
  description: string;
  group_title: string;
  is_active: boolean;
  sort_order: number;
}
export interface StoreBanner {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  image_path: string | null;
  imageUrl?: string | null;
}
export interface StoreContact {
  id: number;
  line_text: string;
  line_url: string;
  email: string;
  facebook_text: string;
  facebook_url: string;
  hours: string;
  show_line: boolean;
  show_email: boolean;
  show_facebook: boolean;
  show_hours: boolean;
}
export interface StoreContent { categories: StoreCategory[]; banner: StoreBanner | null; contact: StoreContact | null }
export function contactSettingsError(lineUrl: string, email: string, facebookUrl: string): string | null {
  for (const [label, value] of [['ลิงก์ LINE', lineUrl], ['ลิงก์ Facebook', facebookUrl]] as const) {
    if (!value.trim()) continue;
    try {
      if (new URL(value.trim()).protocol !== 'https:') return `${label}ต้องขึ้นต้นด้วย https://`;
    } catch {
      return `${label}ไม่ถูกต้อง`;
    }
  }
  if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'รูปแบบอีเมลไม่ถูกต้อง';
  return null;
}
export function productTypeLabel(type: string | null | undefined) {
  return type === 'steam_offline' ? 'Steam Offline' : 'Steam Key';
}

export function validPrices(price: number, originalPrice: number) {
  return Number.isFinite(price) && Number.isFinite(originalPrice) && price >= 0 && originalPrice >= 0;
}
export function groupCategories(categories: StoreCategory[]) {
  const groups = new Map<string, StoreCategory[]>();
  for (const category of [...categories].filter(c => c.is_active).sort((a,b) => a.sort_order-b.sort_order)) {
    const heading = category.group_title.trim() || 'หมวดหมู่สินค้า';
    groups.set(heading, [...(groups.get(heading) ?? []), category]);
  }
  return [...groups.entries()];
}
export const LOW_STOCK_THRESHOLD = 3;

export function stockLevel(available: number): 'out' | 'low' | 'ready' {
  if (available <= 0) return 'out';
  return available <= LOW_STOCK_THRESHOLD ? 'low' : 'ready';
}

export function walletAdjustmentError(balance: number, amount: number, note: string): string | null {
  if (!Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 1_000_000) return 'จำนวนเงินต้องไม่เป็น 0 และไม่เกิน 1,000,000 บาท';
  if (!Number.isFinite(balance) || balance + amount < 0) return 'ยอดเงินคงเหลือหลังปรับต้องไม่ติดลบ';
  if (!note.trim()) return 'กรุณาระบุเหตุผลการปรับยอด';
  if (note.length > 500) return 'เหตุผลการปรับยอดต้องไม่เกิน 500 ตัวอักษร';
  return null;
}

/** Inclusive Thai calendar dates mapped to an exclusive UTC interval. */
export function salesDateRange(from: string, to: string) {
  const start = new Date(`${from}T00:00:00+07:00`);
  const end = new Date(`${to}T00:00:00+07:00`);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start > end) throw new Error('กรุณาเลือกช่วงวันที่ให้ถูกต้อง');
  end.setUTCDate(end.getUTCDate()+1);
  return { from: start.toISOString(), to: end.toISOString() };
}
