import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { PageHeader } from '@/components/store/PageHeader';
import { ProductGrid } from '@/components/store/ProductSection';
import { Button } from '@/components/ui/button';
import { catalogPageQuery } from '@/lib/catalog.queries';
import { listProductPage } from '@/lib/catalog.functions';
import { normalizeCatalogFilters, type CatalogFilters, type CatalogPage } from '@/lib/catalog-pagination';
import { storeContentQuery } from '@/lib/management.queries';
import { STORE } from '@/lib/store-config';
import { cn } from '@/lib/utils';
import { GAME_GENRES } from '@/lib/product-metadata';

interface ProductsSearch { q?: string | undefined; cat?: string | undefined; genres?: string[] | undefined }
const title = `สินค้าทั้งหมด | ${STORE.name}`;
const description = 'รวมเกม Steam Key, Steam Offline, บัญชี Steam และ Key Windows แท้ ทั้งหมดในร้าน ส่งอัตโนมัติ 24 ชม.';
const chip = 'rounded-full border border-border px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground';
const chipActive = 'border-primary bg-primary/15 text-primary';

export const Route = createFileRoute('/products')({
  validateSearch: (search: Record<string, unknown>): ProductsSearch => {
    const filters = normalizeCatalogFilters(search);
    return { q: filters.q || undefined, cat: filters.cat || undefined, genres: filters.genres.length ? filters.genres : undefined };
  },
  loaderDeps: ({ search }) => normalizeCatalogFilters(search),
  loader: ({ context, deps }) => Promise.all([
    context.queryClient.ensureQueryData(catalogPageQuery(deps)),
    context.queryClient.ensureQueryData(storeContentQuery()),
  ]),
  head: () => ({ meta: [
    { title }, { name: 'description', content: description },
    { property: 'og:title', content: title }, { property: 'og:description', content: description },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: ProductsPage,
  errorComponent: ({ error }) => <div className="mx-auto max-w-2xl px-4 py-16 text-center" role="alert"><p className="text-lg font-semibold">ไม่สามารถโหลดรายการสินค้าได้</p><p className="mt-1 text-sm text-muted-foreground">{error instanceof Error ? error.message : String(error)}</p></div>,
  notFoundComponent: () => <div className="py-16 text-center text-muted-foreground">ไม่พบสินค้า</div>,
});

function ProductsPage() {
  const filters = normalizeCatalogFilters(Route.useSearch());
  return <FilteredCatalog key={JSON.stringify(filters)} filters={filters} />;
}

function FilteredCatalog({ filters }: { filters: CatalogFilters }) {
  const navigate = Route.useNavigate();
  const { data: firstPage } = useSuspenseQuery(catalogPageQuery(filters));
  const { data: content } = useSuspenseQuery(storeContentQuery());
  const [extraPages, setExtraPages] = useState<CatalogPage[]>([]);
  const getPage = useServerFn(listProductPage);
  const products = [firstPage, ...extraPages].flatMap(page => page.products);
  const lastPage = extraPages.at(-1) ?? firstPage;
  const loadMore = useMutation({
    mutationFn: async () => {
      if (lastPage.nextOffset === null) throw new Error('แสดงสินค้าครบแล้ว');
      return getPage({ data: { filters, offset: lastPage.nextOffset } });
    },
    onSuccess: page => setExtraPages(pages => [...pages, page]),
  });
  const category = content.categories.find(c => c.id === filters.cat);
  const showGenres = !!filters.cat && (/^เกม/.test(category?.group_title ?? '') || /steam/i.test(category?.label ?? '') && !/wallet|บัตร/i.test(category?.label ?? ''));
  const updateGenres = (genres: string[]) => navigate({ search: { q: filters.q || undefined, cat: filters.cat || undefined, genres: genres.length ? genres : undefined }, resetScroll: false });

  return <>
    <PageHeader title="สินค้าทั้งหมด" subtitle={filters.q ? `ผลการค้นหา "${filters.q}" · ${firstPage.total} รายการ` : `${firstPage.total} รายการ พร้อมส่งอัตโนมัติ`} />
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap gap-2">
        <Link to="/products" search={{ q: filters.q || undefined, cat: undefined, genres: undefined }} className={cn(chip, !filters.cat && chipActive)}>ทั้งหมด</Link>
        {content.categories.map(c => <Link key={c.id} to="/products" search={{ q: filters.q || undefined, cat: c.id, genres: undefined }} className={cn(chip, filters.cat === c.id && chipActive)}>{c.label}</Link>)}
      </div>
      <div className={showGenres ? 'grid items-start gap-6 md:grid-cols-[210px_minmax(0,1fr)]' : ''}>
        {showGenres && <aside className="border-b border-border pb-5 md:border-b-0 md:border-r md:pr-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">แนวเกม</h2>{filters.genres.length > 0 && <Button variant="ghost" size="sm" onClick={() => updateGenres([])}>ล้าง</Button>}</div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-1">{GAME_GENRES.map(g => <label key={g} className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="accent-primary" checked={filters.genres.includes(g)} onChange={e => updateGenres(e.target.checked ? [...filters.genres, g] : filters.genres.filter(v => v !== g))}/><span className="flex-1">{g}</span><span className="text-xs text-muted-foreground">{firstPage.genreCounts[g] ?? 0}</span></label>)}</div>
        </aside>}
        <div className="min-w-0">
          {products.length ? <ProductGrid products={products} sidebar={showGenres}/> : <div className="rounded-xl border border-dashed border-border py-20 text-center"><p className="text-lg font-medium">ไม่พบสินค้าที่ค้นหา</p><p className="mt-1 text-sm text-muted-foreground">ลองเปลี่ยนคำค้นหาหรือเลือกหมวดหมู่อื่น</p></div>}
          {loadMore.isError && <p className="mt-6 text-center text-sm text-destructive" role="alert">โหลดสินค้าเพิ่มเติมไม่สำเร็จ กรุณาลองอีกครั้ง</p>}
          {lastPage.nextOffset !== null && <div className="mt-8 flex flex-col items-center gap-3"><Button variant="secondary" size="lg" disabled={loadMore.isPending} onClick={() => loadMore.mutate()}>{loadMore.isPending ? <Loader2 className="animate-spin"/> : <Plus/>}แสดงเพิ่มเติม</Button><p className="text-xs text-muted-foreground" aria-live="polite">แสดง {products.length} จาก {firstPage.total} รายการ</p></div>}
        </div>
      </div>
    </div>
  </>;
}
