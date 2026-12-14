import type { Product } from "@/data/products";

/** Weighted shuffle without duplicates: popular games and ready stock appear more often. */
export function selectFeaturedProducts(products: Product[], random = Math.random): Product[] {
  return products
    .filter((product) => product.isActive && (
      ["steam-cdkey", "steam-offline"].includes(product.category) ||
      /^(steam\s*(cd[ -]?key|key|offline))$/i.test(product.categoryName?.trim() ?? "")
    ))
    .map((product) => ({ product, priority: product.available > 0 || product.sold > 0 ? 1 : 0,
      score: -Math.log(Math.max(Number.EPSILON, random())) / (1 + Math.log1p(Math.max(0, product.sold)) * 3 + (product.available > 0 ? 2 : 0)) }))
    .sort((a, b) => b.priority - a.priority || a.score - b.score)
    .slice(0, 8)
    .map(({ product }) => product);
}

export function featuredProductType(product: Product): "steam_key" | "steam_offline" {
  return product.category === "steam-offline" || /steam\s*offline/i.test(product.categoryName ?? "") || product.productType === "steam_offline"
    ? "steam_offline" : "steam_key";
}