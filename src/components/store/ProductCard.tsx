import { Link } from "@tanstack/react-router";
import { Gamepad2, Zap } from "lucide-react";
import { categoryLabel, discountPercent, formatTHB, type Product } from "@/data/products";
import { BuyButton } from "./BuyButton";

import { RegionBadge } from "./RegionBadge";

export function ProductCard({ product }: { product: Product }) {
  const discount = discountPercent(product);

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-glow">
      <Link
        to="/product/$productId"
        params={{ productId: product.id }}
        className="relative block aspect-[2/3] shrink-0 overflow-hidden bg-background"
        aria-label={product.title}
      >
        {product.cover ? (
          <img
            src={product.cover}
            alt={`ปกเกม ${product.title}`}
            loading="lazy"
            width={600}
            height={900}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-surface-raised text-muted-foreground">
            <Gamepad2 className="size-12" />
          </div>
        )}

        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-auto px-2 py-0.5 text-[11px] font-bold tracking-wide text-auto-foreground">
          <Zap className="size-3" strokeWidth={3} /> AUTO
        </span>
        {discount > 0 && (
          <span className="absolute right-2 top-2 rounded-md bg-sale px-2 py-0.5 text-xs font-bold text-sale-foreground">
            -{discount}%
          </span>
        )}
        {product.available <= 0 && (
          <span className="absolute inset-x-0 bottom-2 mx-auto w-fit rounded-md bg-background/85 px-2 py-0.5 text-xs font-semibold text-muted-foreground">
            สินค้าหมดชั่วคราว
          </span>
        )}
      </Link>

      <div className="grid shrink-0 grid-rows-[24px_48px_48px_48px] gap-2 p-3 sm:p-4">
        <div className="min-w-0 overflow-hidden"><span className="inline-block max-w-full truncate rounded-md border border-border bg-surface-raised px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {product.categoryName || categoryLabel(product.category)}
        </span></div>
        <div className="min-w-0 overflow-hidden [&>span]:line-clamp-2 [&>span]:max-w-full"><RegionBadge product={product} /></div>
        <h3 className="line-clamp-2 min-w-0 break-words text-sm font-medium leading-6 sm:text-base">
          <Link to="/product/$productId" params={{ productId: product.id }} className="hover:text-primary">
            {product.title}
          </Link>
        </h3>

        <div className="flex min-w-0 items-end justify-between gap-1 pt-1">
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="h-4 text-xs text-muted-foreground line-through">{discount > 0 ? formatTHB(product.originalPrice) : ""}</span>
            <span className="font-display text-lg font-semibold text-primary sm:text-xl">{formatTHB(product.price)}</span>
          </div>
          <BuyButton product={product} />
        </div>
      </div>
    </article>
  );
}
