import { describe, expect, it } from 'vitest';
import { CATALOG_PAGE_SIZE, catalogPageRange, nextCatalogOffset, normalizeCatalogFilters, literalTitlePattern } from '../lib/catalog-pagination';
describe('20-product database pagination', () => {
  it('requests 20 first rows and 20 next rows', () => {
    expect(CATALOG_PAGE_SIZE).toBe(20);
    expect(catalogPageRange(0)).toEqual({start:0,end:19});
    expect(catalogPageRange(20)).toEqual({start:20,end:39});
  });
  it('hides load more exactly when the final batch is reached', () => {
    expect(nextCatalogOffset(0,20,45)).toBe(20);
    expect(nextCatalogOffset(20,20,45)).toBe(40);
    expect(nextCatalogOffset(40,5,45)).toBeNull();
    expect(nextCatalogOffset(0,20,20)).toBeNull();
    expect(nextCatalogOffset(0,0,0)).toBeNull();
  });
  it('keeps category, search and selected genres in distinct canonical filter keys', () => {
    const first = normalizeCatalogFilters({q:' Game ',cat:'steam-cdkey',genres:['RPG','Action']});
    expect(first).toEqual({q:'Game',cat:'steam-cdkey',genres:['Action','RPG']});
    expect(normalizeCatalogFilters({q:'Other',cat:'steam-cdkey',genres:['RPG','Action']})).not.toEqual(first);
    expect(normalizeCatalogFilters({...first,cat:'steam-offline'})).not.toEqual(first);
    expect(normalizeCatalogFilters({...first,genres:['Action']})).not.toEqual(first);
  });
  it('escapes wildcard characters in customer title searches', () => {
    expect(literalTitlePattern('100%_Game')).toBe('%100\\%\\_Game%');
  });
});
