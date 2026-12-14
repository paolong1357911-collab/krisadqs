import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, Gamepad2, KeyRound, MonitorPlay, Sparkles, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { discountPercent, formatTHB, type Product } from "@/data/products";
import { featuredProductsQuery } from "@/lib/catalog.queries";
import { featuredProductType } from "@/lib/featured-products";
import { cn } from "@/lib/utils";
import { BuyButton } from "./BuyButton";
import { FeaturedVideo } from "./FeaturedVideo";

function FeaturedSlide({ product, active }: { product: Product; active: boolean }) {
  const [hovered, setHovered] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const failVideo = useCallback(() => setVideoFailed(true), []);
  const offline = featuredProductType(product) === "steam_offline";
  const discount = discountPercent(product);
  const video = product.gameplayVideos?.[0];
  const showVideo = active && hovered && !preview && video && !videoFailed;
  const image = preview ?? product.cover;

  return (
    <article
      className={cn("grid overflow-hidden rounded-lg border border-border bg-featured shadow-card md:grid-cols-[65%_35%]", !active && "opacity-0")}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => { setHovered(false); setPreview(null); }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPreview(null); }}
      inert={!active} aria-hidden={!active}
    >
      <div className="relative aspect-video overflow-hidden bg-background md:aspect-auto md:min-h-[430px]" aria-label={`ภาพตัวอย่าง ${product.title}`}>
        {image ? <img src={image} alt={preview ? `เกมเพลย์ ${product.title}` : `ปกเกม ${product.title}`} className="absolute inset-0 size-full object-contain" loading={active ? "eager" : "lazy"} /> : <div className="absolute inset-0 grid place-items-center text-muted-foreground"><Gamepad2 className="size-16" /></div>}
        {showVideo && <FeaturedVideo video={video} onFailure={failVideo} />}
        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-sm border border-primary/30 bg-featured/90 px-2.5 py-1 text-xs font-medium text-primary"><Sparkles className="size-3.5" /> {product.sold > 0 ? "เกมขายดี" : "เกมแนะนำ"}</span>
        {showVideo && <span className="absolute bottom-4 right-4 rounded-sm bg-featured/90 p-2 text-foreground" aria-label="วิดีโอปิดเสียง"><VolumeX className="size-4" /></span>}
      </div>

      <div className="flex min-w-0 flex-col gap-4 p-5 lg:p-6">
        <div>
          <Link to="/product/$productId" params={{ productId: product.id }} className="hover:text-primary"><h3 className="line-clamp-2 min-h-[3.5rem] break-words text-xl font-semibold leading-7 lg:text-2xl">{product.title}</h3></Link>
          <span className={cn("mt-3 inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 text-xs font-medium", offline ? "border-product-offline/35 bg-product-offline/10 text-product-offline" : "border-product-key/35 bg-product-key/10 text-product-key")}>
            {offline ? <MonitorPlay className="size-3.5" /> : <KeyRound className="size-3.5" />} {offline ? "Steam Offline" : "Steam Key"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2" aria-label="รูปเกมเพลย์">
          {Array.from({ length: 4 }, (_, index) => {
            const gameplay = product.gameplayImages?.[index];
            return gameplay ? (
              <Button key={gameplay + index} variant="ghost" className={cn("aspect-video h-auto w-full overflow-hidden rounded-sm border p-0", preview === gameplay ? "border-primary" : "border-border hover:border-primary/70")}
                aria-label={`ดูรูปเกมเพลย์ ${index + 1} ของ ${product.title}`} onMouseEnter={() => setPreview(gameplay)} onMouseLeave={() => setPreview(null)} onFocus={() => setPreview(gameplay)} onBlur={() => setPreview(null)} onClick={() => setPreview(gameplay)}>
                <img src={gameplay} alt="" loading="lazy" className="size-full object-cover" />
              </Button>
            ) : <div key={index} className="grid aspect-video place-items-center rounded-sm border border-border/60 bg-surface/50 text-muted-foreground/40" aria-label="ยังไม่มีรูปเกมเพลย์"><Gamepad2 className="size-6" /></div>;
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          {product.thaiModInfo?.trim() && <span title={product.thaiModInfo} className="line-clamp-2 rounded-sm border border-primary/25 bg-primary/10 px-2 py-1 text-xs text-primary">{product.thaiModInfo}</span>}
          {product.available > 0 && <span className="rounded-sm bg-surface-raised px-2 py-1 text-xs text-muted-foreground">พร้อมส่งทันที</span>}
        </div>

        <div className="mt-auto border-t border-border pt-4">
          <div className="mb-3 flex items-center justify-end gap-3">
            {discount > 0 && <span className="rounded-sm bg-primary px-2 py-1.5 font-display text-xl font-semibold text-primary-foreground">-{discount}%</span>}
            <div className="text-right">
              {discount > 0 && <p className="text-xs text-muted-foreground line-through">{formatTHB(product.originalPrice)}</p>}
              <p className="font-display text-2xl font-semibold text-primary">{formatTHB(product.price)}</p>
            </div>
          </div>
          <BuyButton product={product} label="สั่งซื้อทันที" size="lg" className="w-full" />
        </div>
      </div>
    </article>
  );
}

export function FeaturedGames() {
  const { data: products } = useSuspenseQuery(featuredProductsQuery());
  const [viewportRef, api] = useEmblaCarousel({ loop: products.length > 1, align: "center", duration: 30 });
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!api) return;
    const update = () => setSelected(api.selectedScrollSnap());
    const start = () => setDragging(true);
    const end = () => setDragging(false);
    update();
    api.on("select", update).on("reInit", update).on("pointerDown", start).on("pointerUp", end);
    return () => { api.off("select", update).off("reInit", update).off("pointerDown", start).off("pointerUp", end); };
  }, [api]);

  useEffect(() => {
    if (!api || products.length < 2 || hovered || focused || dragging) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => { if (!document.hidden && !reducedMotion.matches) api.scrollNext(); }, 6500);
    return () => window.clearInterval(timer);
  }, [api, products.length, hovered, focused, dragging, selected]);

  if (!products.length) return null;
  return (
    <section className="overflow-hidden py-8 sm:py-10" aria-labelledby="featured-heading" aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={(event) => { if (event.key === "ArrowLeft") { event.preventDefault(); api?.scrollPrev(); } if (event.key === "ArrowRight") { event.preventDefault(); api?.scrollNext(); } }}>
      <div className="mx-auto mb-5 flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3"><Sparkles className="size-5 shrink-0 text-primary" /><div><h2 id="featured-heading" className="text-xl font-semibold sm:text-2xl">เกมแนะนำและโดดเด่น</h2><p className="mt-1 text-xs text-muted-foreground">Featured &amp; Recommended</p></div></div>
        <span className="shrink-0 font-display text-sm text-muted-foreground" aria-live="off">{selected + 1} / {products.length}</span>
      </div>
      <div className="relative mx-auto max-w-[1440px]">
        <div ref={viewportRef} className="overflow-hidden">
          <div className="flex touch-pan-y">
            {products.map((product, index) => <div key={product.id} className={cn("relative min-w-0 flex-[0_0_92%] px-1.5 transition-opacity duration-300 motion-reduce:transition-none sm:flex-[0_0_88%] sm:px-2.5", selected === index ? "opacity-100" : "opacity-30")}
              role="group" aria-roledescription="slide" aria-label={`${index + 1} จาก ${products.length}`} onClick={() => { if (selected !== index) api?.scrollTo(index); }}>
              {selected !== index && product.cover && <div className="absolute inset-y-0 left-1.5 right-1.5 overflow-hidden rounded-lg sm:left-2.5 sm:right-2.5" aria-hidden="true"><img src={product.cover} alt="" className="size-full object-cover" loading="lazy" /></div>}
              <FeaturedSlide product={product} active={selected === index} />
            </div>)}
          </div>
        </div>
        {products.length > 1 && <>
          <Button variant="glass" size="icon" title="เกมก่อนหน้า" aria-label="เกมก่อนหน้า" onClick={() => api?.scrollPrev()} className="absolute left-1 top-1/2 size-9 -translate-y-1/2 border-primary/25 bg-background/90 sm:left-4 sm:size-11"><ArrowLeft /></Button>
          <Button variant="glass" size="icon" title="เกมถัดไป" aria-label="เกมถัดไป" onClick={() => api?.scrollNext()} className="absolute right-1 top-1/2 size-9 -translate-y-1/2 border-primary/25 bg-background/90 sm:right-4 sm:size-11"><ArrowRight /></Button>
        </>}
      </div>
      <div className="mt-4 flex justify-center gap-1" aria-label="เลือกเกมแนะนำ">
        {products.map((product, index) => <Button key={product.id} variant="ghost" size="icon" title={product.title} aria-label={`ไปเกมแนะนำ ${index + 1}`} aria-current={selected === index ? "true" : undefined} onClick={() => api?.scrollTo(index)} className="size-8 rounded-sm"><span className={cn("h-1.5 w-5 rounded-sm transition-colors", index === selected ? "bg-primary" : "bg-muted-foreground/30")} /></Button>)}
      </div>
    </section>
  );
}