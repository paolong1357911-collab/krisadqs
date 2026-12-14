import { queryOptions } from "@tanstack/react-query";
import { getProduct, listProducts, listFeatured, listProductPage } from "./catalog.functions";
import type { CatalogFilters } from "./catalog-pagination";
import type { Product } from "@/data/products";
import { newestProducts } from "@/data/products";

const localProducts: Product[] = [];

export const catalogPageQuery = (filters: CatalogFilters) =>
  queryOptions({ queryKey: ["products", "page", filters], queryFn: async () => {
    try {
      return await listProductPage({ data: { filters, offset: 0 } });
    } catch {
      const products = localProducts.filter((product) => !filters.cat || product.category === filters.cat).filter((product) => !filters.q || product.title.toLowerCase().includes(filters.q.toLowerCase()));
      return { products, total: products.length, genreCounts: {}, nextOffset: null };
    }
  }, staleTime: 30_000 });

export const featuredProductsQuery = () =>
  queryOptions({ queryKey: ["products", "featured"], queryFn: async () => {
    try {
      return await listFeatured();
    } catch {
      return newestProducts(localProducts, 3);
    }
  }, staleTime: 30_000 });

export const productsQuery = () =>
  queryOptions({ queryKey: ["products"], queryFn: async () => {
    try {
      return await listProducts();
    } catch {
      return localProducts;
    }
  }, staleTime: 30_000 });

export const productQuery = (id: string) =>
  queryOptions({ queryKey: ["products", id], queryFn: () => getProduct({ data: { id } }), staleTime: 30_000 });
