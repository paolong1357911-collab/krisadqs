import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Gamepad2, Info, Languages, PackageCheck, Zap } from "lucide-react";
import { BuyButton } from "@/components/store/BuyButton";
import { ProductGallery } from "@/components/store/ProductGallery";
import { ProductInformation } from "@/components/store/ProductInformation";
import { discountPercent, formatTHB } from "@/data/products";
import { productQuery } from "@/lib/catalog.queries";
import { automaticDeliveryMessage } from "@/lib/product-metadata";
import { productTypeLabel } from "@/lib/store-management";
import { STORE } from "@/lib/store-config";

import { RegionBadge } from "@/components/store/RegionBadge";
import { ReviewsSection } from "@/components/store/ReviewsSection";
import { publicReviewsQuery } from "@/lib/reviews.queries";

export const Route = createFileRoute("/product/$productId")({
  loader: async ({ context, params }) => {
    const product = await context.queryClient.ensureQueryData(productQuery(params.productId));
    if (!product) throw notFound();
    await context.queryClient.ensureQueryData(publicReviewsQuery(params.productId));
    return product;
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} | ${STORE.name}` : `ไม่พบสินค้า | ${STORE.name}`;
    const description = loaderData?.description || STORE.tagline;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData?.cover?.startsWith("https://") ? [{ property: "og:image", content: loaderData.cover }, { name: "twitter:image", content: loaderData.cover }] : []),
      ],
    };
  },
  component: ProductDetailPage,
  errorComponent: ({ error }) => <div className="mx-auto max-w-2xl px-4 py-16 text-center" role="alert"><p className="text-lg font-semibold">ไม่สามารถโหลดข้อมูลสินค้าได้</p><p className="mt-1 text-sm text-muted-foreground">{error instanceof Error ? error.message : String(error)}</p></div>,
  notFoundComponent: () => <div className="mx-auto max-w-2xl px-4 py-20 text-center"><h1 className="text-2xl font-semibold">ไม่พบสินค้านี้</h1><p className="mt-2 text-sm text-muted-foreground">สินค้าอาจถูกลบหรือปิดการขายชั่วคราว</p><Link to="/products" className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"><ArrowLeft className="size-4" />กลับไปหน้าสินค้าทั้งหมด</Link></div>,
});

function ProductDetailPage() {
  const { productId } = Route.useParams();
  const { data: product } = useSuspenseQuery(productQuery(productId));
  if (!product) return null;
  const discount = discountPercent(product);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link to="/products" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" />กลับไปสินค้าทั้งหมด</Link>
      <div className="grid gap-8 md:grid-cols-[340px_1fr]">
        <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          {product.cover ? <img src={product.cover} alt={`ปกเกม ${product.title}`} width={600} height={900} className="h-full w-full object-contain" /> : <div className="grid h-full w-full place-items-center bg-surface-raised text-muted-foreground"><Gamepad2 className="size-16" /></div>}
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-md bg-auto px-2.5 py-1 text-xs font-bold text-auto-foreground"><Zap className="size-3.5" strokeWidth={3} />AUTO</span>
          {discount > 0 && <span className="absolute right-3 top-3 rounded-md bg-sale px-2.5 py-1 text-xs font-bold text-sale-foreground">-{discount}%</span>}
        </div>

        <div className="flex flex-col">
          {["steam-cdkey", "steam-offline"].includes(product.category) && <div className="flex flex-wrap gap-2"><span className="w-fit rounded-md border border-primary/35 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">{productTypeLabel(product.productType)}</span></div>}
          <div className="mt-3"><RegionBadge product={product}/></div>
          {(product.genres ?? []).length > 0 && <div className="mt-3 flex flex-wrap gap-2">{product.genres?.map(g => <span key={g} className="text-xs text-muted-foreground">{g}</span>)}</div>}
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{product.title}</h1>
          <div className="mt-5 flex flex-wrap items-baseline gap-3"><span className="font-display text-3xl font-bold text-primary">{formatTHB(product.price)}</span>{discount > 0 && <span className="text-base text-muted-foreground line-through">{formatTHB(product.originalPrice)}</span>}</div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground"><span className="inline-flex items-center gap-1.5"><PackageCheck className="size-4 text-primary" />{product.available > 0 ? `พร้อมส่ง ${product.available} ชิ้น` : "สินค้าหมดชั่วคราว"}</span><span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-primary" />{automaticDeliveryMessage(product)}</span></div>
          <div className="mt-6"><BuyButton product={product} size="xl" className="w-full sm:w-auto" label="ซื้อสินค้าตอนนี้" /></div>
          {product.thaiModInfo && <section className="mt-6 rounded-xl border border-primary/35 bg-primary/10 p-4"><h2 className="flex items-center gap-2 text-sm font-semibold text-primary"><Languages className="size-4" />ข้อมูลม็อดภาษาไทย / ภาษาไทยในเกม</h2><p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground">{product.thaiModInfo}</p></section>}
          {product.playInstructions && <section className="mt-4 rounded-xl border border-border bg-surface p-4"><h2 className="flex items-center gap-2 text-sm font-semibold"><Info className="size-4 text-primary" />วิธีเข้าเล่นและข้อมูลเสริม</h2><p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{product.playInstructions}</p></section>}
        </div>
      </div>
      <ProductGallery images={product.gameplayImages ?? []} videos={product.gameplayVideos ?? []} title={product.title} />
      <ProductInformation product={product} />
      <ReviewsSection productId={productId} />
    </div>
  );
}
