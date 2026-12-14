import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { type Product, type ProductType } from "@/data/products";
import type { StoreContent } from "./store-management";
import { selectFeaturedProducts } from "./featured-products";
import { catalogPageRange, literalTitlePattern, nextCatalogOffset, type CatalogFilters, type CatalogPage } from "./catalog-pagination";
import { GAME_GENRES } from "./product-metadata";

const COLUMNS = "id, title, category, price, original_price, cover_url, description, thai_mod_info, product_type, steam_app_id, play_instructions, is_active, created_at, key_region, thailand_activation, genres";
const DETAIL_COLUMNS = `${COLUMNS}, pc_requirements_minimum, pc_requirements_recommended, about_the_game, steam_features`;
const COVER_PREFIX = "storage://covers/";

type Row = Pick<
  Database["public"]["Tables"]["products"]["Row"],
  | "id"
  | "title"
  | "category"
  | "price"
  | "original_price"
  | "cover_url"
  | "description"
  | "thai_mod_info"
  | "product_type"
  | "steam_app_id"
  | "play_instructions"
  | "is_active"
  | "created_at"
  | "key_region"
  | "thailand_activation"
  | "genres"
>;

export function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) throw new Error("ไม่สามารถเชื่อมต่อร้านได้");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

function toProduct(row: Row, stats: Map<string, { available: number; sold: number }>): Product {
  const productStats = stats.get(row.id);
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    cover: row.cover_url,
    price: Number(row.price),
    originalPrice: Number(row.original_price),
    description: row.description,
    thaiModInfo: row.thai_mod_info,
    productType: row.product_type === "steam_offline" ? "steam_offline" as ProductType : "steam_key" as ProductType,
    steamAppId: row.steam_app_id,
    playInstructions: row.play_instructions,
    isActive: row.is_active,
    createdAt: row.created_at,
    available: productStats?.available ?? 0,
    sold: productStats?.sold ?? 0,
    keyRegion: row.key_region,
    thailandActivation: row.thailand_activation,
    genres: row.genres,
    gameplayImages: [],
    gameplayVideos: [],
  };
}

async function loadStats(client: ReturnType<typeof publicClient>) {
  const { data, error } = await client.rpc("product_stats");
  if (error) throw new Error("ไม่สามารถโหลดข้อมูลสต็อกได้");
  return new Map((data ?? []).map((row) => [row.product_id, { available: row.available, sold: row.sold }]));
}

/** Signs short-lived URLs strictly for already-fetched active product assets. */
async function resolveProductAssets(products: Product[]): Promise<Product[]> {
  const paths = [...new Set(products.flatMap((product) => [product.cover, ...(product.gameplayImages ?? [])])
    .map((path) => path?.startsWith(COVER_PREFIX) && !path.includes("..") ? path.slice(COVER_PREFIX.length) : "")
    .filter((path) => path.length > 0))];
  if (paths.length === 0) return products;

  const { data } = await supabaseAdmin.storage.from("covers").createSignedUrls(paths, 3600);
  const serverOrigin = process.env["SUPABASE_URL"]?.replace(/\/+$/, "");
  const publicOrigin = (import.meta.env["VITE_SUPABASE_URL"] || process.env["SUPABASE_URL"])?.replace(/\/+$/, "");
  const signed = new Map<string, string>();
  for (const item of data ?? []) {
    if (!item.path || !item.signedUrl) continue;
    const url = serverOrigin && publicOrigin && serverOrigin !== publicOrigin && item.signedUrl.startsWith(serverOrigin)
      ? publicOrigin + item.signedUrl.slice(serverOrigin.length)
      : item.signedUrl;
    signed.set(COVER_PREFIX + item.path, url);
  }
  const resolve = (path: string | null) => path ? signed.get(path) ?? path : null;
  return products.map((product) => ({
    ...product,
    cover: resolve(product.cover),
    gameplayImages: (product.gameplayImages ?? []).map((path) => resolve(path)).filter((path): path is string => Boolean(path)),
  }));
}

export async function listActiveProducts(): Promise<Product[]> {
  const client = publicClient();
  const [{ data, error }, stats, content] = await Promise.all([
    client.from("products").select(COLUMNS).eq("is_active", true).order("created_at", { ascending: false }).limit(200),
    loadStats(client),
    loadStoreContent(),
  ]);
  if (error) {
    console.error(error);
    throw new Error("ไม่สามารถโหลดรายการสินค้าได้");
  }
  return resolveProductAssets((data ?? []).map((row) => ({
    ...toProduct(row, stats),
    categoryName: content.categories.find((category) => category.id === row.category)?.card_label || content.categories.find((category) => category.id === row.category)?.label || row.category,
  })));
}

export async function loadCatalogPage(filters: CatalogFilters, offset: number): Promise<CatalogPage> {
  const client = publicClient();
  const filtered = (genres: string[], countOnly = false) => {
    let query = countOnly
      ? client.from("products").select(COLUMNS, { count: "exact", head: true })
      : client.from("products").select(COLUMNS, { count: "exact" });
    query = query.eq("is_active", true);
    if (filters.cat) query = query.eq("category", filters.cat);
    if (filters.q) query = query.ilike("title", literalTitlePattern(filters.q));
    if (genres.length > 0) query = query.overlaps("genres", genres);
    return query;
  };
  const { start, end } = catalogPageRange(offset);
  const [result, content, counts] = await Promise.all([
    filtered(filters.genres).order("created_at", { ascending: false }).order("id", { ascending: false }).range(start, end),
    loadStoreContent(),
    offset === 0 ? Promise.all(GAME_GENRES.map(async genre => {
      const count = await filtered([genre], true);
      if (count.error) throw new Error("ไม่สามารถโหลดจำนวนสินค้าในแนวเกมได้");
      return [genre, count.count ?? 0] as const;
    })) : Promise.resolve([]),
  ]);
  if (result.error) throw new Error("ไม่สามารถโหลดรายการสินค้าได้");
  const rows = result.data ?? [];
  const ids = rows.map(row => row.id);
  const stock = ids.length > 0 ? await client.rpc("product_stats").in("product_id", ids) : { data: [], error: null };
  if (stock.error) throw new Error("ไม่สามารถโหลดข้อมูลสต็อกได้");
  const stats = new Map((stock.data ?? []).map(row => [row.product_id, { available: row.available, sold: row.sold }]));
  const products = await resolveProductAssets(rows.map(row => ({
    ...toProduct(row, stats),
    categoryName: content.categories.find(c => c.id === row.category)?.card_label || content.categories.find(c => c.id === row.category)?.label || row.category,
  })));
  const total = result.count ?? 0;
  return { products, total, genreCounts: Object.fromEntries(counts), nextOffset: nextCatalogOffset(start, rows.length, total) };
}

export async function getActiveProduct(id: string): Promise<Product | null> {
  const client = publicClient();
  const [{ data: row, error }, stats, content] = await Promise.all([
    client.from("products").select(DETAIL_COLUMNS).eq("id", id).eq("is_active", true).maybeSingle(),
    loadStats(client),
    loadStoreContent(),
  ]);
  if (error) {
    console.error(error);
    throw new Error("ไม่สามารถโหลดสินค้าได้");
  }
  if (!row) return null;
  const [imagesResult, videosResult] = await Promise.all([
    client.from("product_images").select("image_path").eq("product_id", id).order("sort_order").order("created_at").limit(20),
    client.from("product_videos").select("id,title,video_url,thumbnail_url").eq("product_id", id).order("sort_order").order("created_at").limit(20),
  ]);
  if (imagesResult.error) throw new Error("ไม่สามารถโหลดรูปเกมเพลย์ได้");
  if (videosResult.error) throw new Error("ไม่สามารถโหลดวิดีโอตัวอย่างเกมได้");
  const product = {
    ...toProduct(row, stats),
    minimumRequirements: row.pc_requirements_minimum,
    recommendedRequirements: row.pc_requirements_recommended,
    aboutTheGame: row.about_the_game,
    steamFeatures: row.steam_features,
    categoryName: content.categories.find((category) => category.id === row.category)?.card_label || content.categories.find((category) => category.id === row.category)?.label || row.category,
    gameplayImages: (imagesResult.data ?? []).map((image) => image.image_path),
    gameplayVideos: (videosResult.data ?? []).map((video) => ({ id: video.id, title: video.title, videoUrl: video.video_url, thumbnailUrl: video.thumbnail_url })),
  };
  const [resolved] = await resolveProductAssets([product]);
  return resolved ?? null;
}

export async function listFeaturedProducts(): Promise<Product[]> {
  const selected = selectFeaturedProducts(await listActiveProducts());
  if (selected.length === 0) return [];
  const client = publicClient();
  const ids = selected.map((product) => product.id);
  const [images, videos] = await Promise.all([
    client.from("product_images").select("product_id,image_path").in("product_id", ids).order("sort_order").order("created_at"),
    client.from("product_videos").select("product_id,id,title,video_url,thumbnail_url").in("product_id", ids).order("sort_order").order("created_at"),
  ]);
  if (images.error || videos.error) throw new Error("ไม่สามารถโหลดเกมแนะนำได้");
  return resolveProductAssets(selected.map((product) => ({
    ...product,
    gameplayImages: (images.data ?? []).filter((image) => image.product_id === product.id).slice(0, 4).map((image) => image.image_path),
    gameplayVideos: (videos.data ?? []).filter((video) => video.product_id === product.id).slice(0, 1).map((video) => ({ id: video.id, title: video.title, videoUrl: video.video_url, thumbnailUrl: video.thumbnail_url })),
  })));
}

export async function loadStoreContent(): Promise<StoreContent> {
  const client = publicClient();
  const [categories, banner, contact] = await Promise.all([
    client.from("categories").select("*").eq("is_active", true).order("sort_order").order("id").limit(200),
    client.from("store_banner").select("*").eq("id", 1).maybeSingle(),
    client.from("store_contact").select("*").eq("id", 1).maybeSingle(),
  ]);
  if (categories.error || banner.error || contact.error) throw new Error("ไม่สามารถโหลดข้อมูลร้านได้");
  let imageUrl: string | null = null;
  const path = banner.data?.image_path;
  if (path?.startsWith(COVER_PREFIX) && !path.includes("..")) {
    const { data } = await supabaseAdmin.storage.from("covers").createSignedUrl(path.slice(COVER_PREFIX.length), 3600);
    const serverOrigin = process.env["SUPABASE_URL"]?.replace(/\/+$/, "");
    const browserOrigin = import.meta.env["VITE_SUPABASE_URL"]?.replace(/\/+$/, "");
    const url = data?.signedUrl;
    imageUrl = url && serverOrigin && browserOrigin && url.startsWith(serverOrigin) ? browserOrigin + url.slice(serverOrigin.length) : url ?? null;
  }
  return { categories: categories.data ?? [], banner: banner.data ? { ...banner.data, imageUrl } : null, contact: contact.data ?? null };
}
