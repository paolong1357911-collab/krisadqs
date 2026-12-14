import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { Product } from "@/data/products";
import { ProductCard } from "./ProductCard";
import { SectionHeading } from "./SectionHeading";

export function ProductGrid({ products, sidebar = false }: { products: Product[]; sidebar?: boolean }) {
  return (
    <div className={sidebar ? "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4" : "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5"}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

export function ProductSection({
  title,
  icon,
  products,
}: {
  title: string;
  icon: ReactNode;
  products: Product[];
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <SectionHeading
        title={title}
        icon={icon}
        action={
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            ดูทั้งหมด <ChevronRight className="size-4" />
          </Link>
        }
      />
      <ProductGrid products={products} />
    </section>
  );
}
