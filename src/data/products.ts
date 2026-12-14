export type CategoryId = string;
export type ProductType = "steam_key" | "steam_offline";

export interface Category {
  id: CategoryId;
  label: string;
  /** Short label shown on product cards. */
  cardLabel: string;
  description: string;
}

export const CATEGORIES: Category[] = [
  { id: "steam-cdkey", label: "Steam CD-Key", cardLabel: "Steam CD-Key", description: "คีย์แท้ ผูกบัญชีถาวร" },
  { id: "steam-offline", label: "Steam Offline", cardLabel: "Steam Offline", description: "เล่นออฟไลน์ ราคาประหยัด" },
  { id: "steam-account", label: "บัญชี Steam มือ 1", cardLabel: "Steam Account", description: "บัญชีใหม่ เปลี่ยนข้อมูลได้" },
  { id: "windows-key", label: "Key Windows แท้", cardLabel: "Windows Key", description: "ลิขสิทธิ์แท้ ใช้งานถาวร" },
  { id: "topup-card", label: "บัตรเติมเงิน", cardLabel: "Top-up Card", description: "Steam Wallet & อื่นๆ" },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as string[];

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === "string" && CATEGORY_IDS.includes(value);
}

export interface ProductVideo {
  id: string;
  title: string;
  videoUrl: string;
  thumbnailUrl: string | null;
}

/** A product as shown in the storefront (plain, serializable). */
export interface Product {
  id: string;
  title: string;
  category: CategoryId;
  categoryName?: string;
  cover: string | null;
  price: number;
  originalPrice: number;
  description: string;
  thaiModInfo: string | null;
  isActive: boolean;
  createdAt: string;
  available: number;
  sold: number;
  productType?: ProductType;
  steamAppId?: string | null;
  playInstructions?: string | null;
  keyRegion?: string;
  thailandActivation?: string;
  genres?: string[];
  minimumRequirements?: string;
  recommendedRequirements?: string;
  aboutTheGame?: string;
  steamFeatures?: string[];
  gameplayImages?: string[];
  gameplayVideos?: ProductVideo[];
}

/** Percentage off the original price, rounded to the nearest whole number. */
export function discountPercent(product: Pick<Product, "price" | "originalPrice">): number {
  if (product.originalPrice <= 0 || product.price >= product.originalPrice) return 0;
  return Math.round((1 - product.price / product.originalPrice) * 100);
}

export function categoryLabel(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.cardLabel ?? id;
}

export function formatTHB(amount: number): string {
  return `฿${amount.toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;
}

export function newestProducts(products: Product[], limit = 5): Product[] {
  return [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

export function bestSellers(products: Product[], limit = 5): Product[] {
  return [...products]
    .sort((a, b) => b.sold - a.sold || b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

/** Whether a wallet balance covers the product price. */
export function canAfford(balance: number, price: number): boolean {
  return balance >= price;
}

/**
 * Splits pasted stock into one item per non-empty line, trimmed, without duplicates.
 * Account credentials go on a single line, e.g. "user | pass | email".
 */
export function parseStockLines(input: string): string[] {
  const seen = new Set<string>();
  for (const line of input.split(/\r?\n/)) {
    const item = line.trim();
    if (item) seen.add(item);
  }
  return [...seen];
}
