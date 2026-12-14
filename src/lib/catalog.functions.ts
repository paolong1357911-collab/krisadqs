import { createServerFn } from "@tanstack/react-start";
import type { Product } from "@/data/products";
import type { StoreContent } from "./store-management";
import { normalizeCatalogFilters, type CatalogFilters, type CatalogPage } from "./catalog-pagination";

export const getStoreContent = createServerFn({ method: "GET" }).handler(async (): Promise<StoreContent> => {
  const { loadStoreContent } = await import("./catalog.server");
  return loadStoreContent();
});

export const listProducts = createServerFn({ method: "GET" }).handler(async (): Promise<Product[]> => {
  const { listActiveProducts } = await import("./catalog.server");
  return listActiveProducts();
});

export const listProductPage = createServerFn({ method: "GET" })
  .inputValidator((input: { filters: CatalogFilters; offset: number }) => ({
    filters: normalizeCatalogFilters(input.filters),
    offset: Number.isSafeInteger(input.offset) && input.offset >= 0 ? input.offset : 0,
  }))
  .handler(async ({ data }): Promise<CatalogPage> => {
    const { loadCatalogPage } = await import("./catalog.server");
    return loadCatalogPage(data.filters, data.offset);
  });

export const listFeatured = createServerFn({ method: "GET" }).handler(async (): Promise<Product[]> => {
  const { listFeaturedProducts } = await import("./catalog.server");
  return listFeaturedProducts();
});

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator((input: { id: string }) => {
    if (!/^[0-9a-f-]{36}$/i.test(input.id)) return { id: "" };
    return { id: input.id };
  })
  .handler(async ({ data }): Promise<Product | null> => {
    if (!data.id) return null;
    const { getActiveProduct } = await import("./catalog.server");
    return getActiveProduct(data.id);
  });
