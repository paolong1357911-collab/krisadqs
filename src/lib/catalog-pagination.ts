import { GAME_GENRES } from './product-metadata';
import type { Product } from '@/data/products';

export const CATALOG_PAGE_SIZE = 20;
export interface CatalogFilters { q: string; cat: string; genres: string[] }
export interface CatalogPage { products: Product[]; total: number; genreCounts: Record<string, number>; nextOffset: number | null }
export function normalizeCatalogFilters(input: { q?: unknown; cat?: unknown; genres?: unknown }): CatalogFilters {
  const values = Array.isArray(input.genres) ? input.genres : typeof input.genres === 'string' ? input.genres.split(',') : [];
  return {
    q: typeof input.q === 'string' ? input.q.trim().slice(0, 200) : '',
    cat: typeof input.cat === 'string' ? input.cat.trim().slice(0, 100) : '',
    genres: GAME_GENRES.filter(g => values.includes(g)),
  };
}
export function catalogPageRange(offset: number) {
  const start = Number.isSafeInteger(offset) && offset >= 0 ? offset : 0;
  return { start, end: start + CATALOG_PAGE_SIZE - 1 };
}
export function nextCatalogOffset(offset: number, received: number, total: number) {
  const next = offset + received;
  return received > 0 && next < total ? next : null;
}
export function literalTitlePattern(q: string) { return `%${q.replace(/[\\%_]/g, '\\$&')}%`; }
