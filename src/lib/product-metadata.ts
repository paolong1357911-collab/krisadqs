import type { Product } from '@/data/products';
export const GAME_GENRES = ['Single Player','Action','RPG','Adventure','Indie','Simulation','Horror','Co-op','Multiplayer','Strategy','FPS/TPS','Racing','Sport'] as const;
export function matchesGenres(genres: readonly string[], selected: readonly string[]) { return selected.length === 0 || selected.some(g => genres.includes(g)); }
export function isSteamKey(product: Pick<Product,'category'|'categoryName'|'productType'>) { return product.productType !== 'steam_offline' && (product.category === 'steam-cdkey' || /steam.*(key|คีย์)/i.test(product.categoryName ?? '')); }
export function automaticDeliveryMessage(product: Pick<Product,'category'|'productType'>) {
 return product.productType === 'steam_offline' || product.category === 'steam-offline'
  ? 'รับบัญชี Steam + รหัส Steam Guard อัตโนมัติทันทีหลังชำระ'
  : 'ส่งคีย์อัตโนมัติทันทีหลังชำระ';
}
export function activationLabel(region: string, status: string) { const zone = region.trim(); return status === 'supported' && zone ? `🇹🇭 ใช้ได้ในไทย (${zone})` : status === 'unsupported' ? `ไม่รองรับบัญชีประเทศไทย${zone ? ` (${zone})` : ''}` : `ยังไม่ยืนยันการใช้ในไทย${zone ? ` (${zone})` : ''}`; }
export function steamGenres(genres: Array<{id?: string}>, categories: Array<{id?: number}>) {
 const mapping: Record<string,string> = {'1':'Action','2':'Strategy','3':'RPG','4':'Simulation','9':'Racing','18':'Sport','23':'Indie','25':'Adventure'};
 const modes: Record<number,string> = {2:'Single Player',1:'Multiplayer',9:'Co-op',38:'Co-op',39:'Co-op',36:'Multiplayer',37:'Multiplayer'};
 return [...new Set([...genres.flatMap(g => g.id && mapping[g.id] ? [mapping[g.id] as string] : []),...categories.flatMap(c => c.id !== undefined && modes[c.id] ? [modes[c.id] as string] : [])])];
}
export function validReview(rating: number, body: string, name: string) { return Number.isInteger(rating) && rating >= 1 && rating <= 5 && body.trim().length > 0 && body.trim().length <= 2000 && name.trim().length > 0 && name.trim().length <= 60; }
