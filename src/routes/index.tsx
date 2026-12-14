import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Flame, Sparkles } from "lucide-react";
import { HeroBanner } from "@/components/store/HeroBanner";
import { ProductSection } from "@/components/store/ProductSection";
import { CategoriesSection } from "@/components/store/CategoriesSection";
import { FeaturedGames } from "@/components/store/FeaturedGames";
import { bestSellers, newestProducts } from "@/data/products";
import { productsQuery, featuredProductsQuery } from "@/lib/catalog.queries";
import { STORE } from "@/lib/store-config";
import { storeContentQuery } from "@/lib/management.queries";


const title = `${STORE.name} — ร้านเกม & คีย์ซอฟต์แวร์อัตโนมัติ 24 ชม.`;
const description =
  "ซื้อ Steam CD-Key, เกม Steam Offline, บัญชี Steam มือ 1 และ Key Windows แท้ ราคาถูก รับสินค้าอัตโนมัติทันที 24 ชั่วโมง";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const [, , content] = await Promise.all([
      context.queryClient.ensureQueryData(productsQuery()),
      context.queryClient.ensureQueryData(featuredProductsQuery()),
      context.queryClient.ensureQueryData(storeContentQuery()),
    ]);
    return { bannerImageUrl: content.banner?.imageUrl ?? null };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(loaderData?.bannerImageUrl?.startsWith("https://") ? [{ property: "og:image", content: loaderData.bannerImageUrl }, { name: "twitter:image", content: loaderData.bannerImageUrl }] : []),
    ],
  }),
  component: HomePage,
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center" role="alert">
      <p className="text-lg font-semibold">ไม่สามารถโหลดรายการสินค้าได้</p>
      <p className="mt-1 text-sm text-muted-foreground">{error instanceof Error ? error.message : String(error)}</p>
    </div>
  ),
  notFoundComponent: () => <div className="py-16 text-center text-muted-foreground">ไม่พบหน้านี้</div>,
});

function HomePage() {
  const { data: products } = useSuspenseQuery(productsQuery());

  return (
    <>
      <HeroBanner />
      <FeaturedGames />
      <CategoriesSection />
      <ProductSection title="สินค้ามาใหม่" icon={<Sparkles />} products={newestProducts(products)} />
      <ProductSection title="สินค้าขายดี" icon={<Flame />} products={bestSellers(products)} />
    </>
  );
}
