import { queryOptions } from "@tanstack/react-query";
import { getProduct, listProducts, listFeatured, listProductPage } from "./catalog.functions";
import type { CatalogFilters } from "./catalog-pagination";

export const catalogPageQuery = (filters: CatalogFilters) =>
  queryOptions({ queryKey: ["products", "page", filters], queryFn: () => listProductPage({ data: { filters, offset: 0 } }), staleTime: 30_000 });

export const featuredProductsQuery = () =>
  queryOptions({ queryKey: ["products", "featured"], queryFn: () => listFeatured(), staleTime: 30_000 });

export const productsQuery = () =>
  queryOptions({ queryKey: ["products"], queryFn: () => listProducts(), staleTime: 30_000 });

export const productQuery = (id: string) =>
  queryOptions({ queryKey: ["products", id], queryFn: () => getProduct({ data: { id } }), staleTime: 30_000 });
