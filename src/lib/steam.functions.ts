import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { cleanSteamGameTitle, findExactSteamAppId, preferredSteamMovieUrl, type SteamSearchItem } from "./steam-search";

import { steamGenres } from "./product-metadata";
import { preferredSteamCover } from "./steam-cover";
import { steamGameDetails, steamReadableText } from "./steam-details";

export interface SteamTrailerDraft {
  title: string;
  videoUrl: string;
  thumbnailUrl: string | null;
}

export interface SteamProductDraft {
  appId: string;
  title: string;
  description: string;
  headerImage: string | null;
  screenshots: string[];
  trailers: SteamTrailerDraft[];
  genres: string[];
  minimumRequirements: string;
  recommendedRequirements: string;
  aboutTheGame: string;
  steamFeatures: string[];
}

export interface SteamMediaSyncResult {
  productId: string;
  productTitle: string;
  cleanedTitle: string;
  appId: string | null;
  status: "synced" | "no_match" | "no_media" | "already_has_videos" | "error";
  videoCount: number;
  imageCount: number;
  message?: string;
}

type Client = SupabaseClient<Database>;

function validAppId(value: unknown): value is string {
  return typeof value === "string" && /^\d{1,10}$/.test(value);
}

function validProductId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value);
}

function steamImageUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    if (url.hostname !== "steamstatic.com" && !url.hostname.endsWith(".steamstatic.com")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function steamVideoUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    if (url.hostname !== "steamstatic.com" && !url.hostname.endsWith(".steamstatic.com")) return null;
    if (!/\.(m3u8|mp4|webm)$/i.test(url.pathname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

interface SteamApiEntry {
  success?: boolean;
  data?: {
    genres?: Array<{ id?: string }>;
    categories?: Array<{ id?: number; description?: string }>;
    pc_requirements?: { minimum?: string; recommended?: string } | unknown[];
    about_the_game?: string;
    name?: string;
    short_description?: string;
    detailed_description?: string;
    header_image?: string;
    screenshots?: Array<{ path_full?: string }>;
    movies?: Array<{
      name?: string;
      thumbnail?: string;
      hls_h264?: string;
      mp4?: { max?: string; "480"?: string } | null;
      webm?: { max?: string; "480"?: string } | null;
    }>;
  };
}

async function assertAdmin(client: Client, userId: string) {
  const { data: isAdmin, error } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !isAdmin) throw new Error("คุณไม่มีสิทธิ์ใช้งานส่วนนี้");
}

async function findSteamAppId(productTitle: string): Promise<string | null> {
  const cleanedTitle = cleanSteamGameTitle(productTitle);
  if (!cleanedTitle) return null;
  const params = new URLSearchParams({ term: cleanedTitle, l: "thai", cc: "th" });
  const response = await fetch(`https://store.steampowered.com/api/storesearch/?${params}`, {
    signal: AbortSignal.timeout(20_000),
    redirect: "manual",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("ค้นหาเกมจาก Steam Store ไม่สำเร็จ กรุณาลองใหม่");
  const payload = (await response.json()) as { items?: SteamSearchItem[] };
  return findExactSteamAppId(cleanedTitle, payload.items ?? []);
}

async function loadSteamProduct(appId: string): Promise<SteamProductDraft> {
  const response = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}&l=thai&cc=th`, {
    signal: AbortSignal.timeout(20_000),
    redirect: "manual",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("เชื่อมต่อ Steam Store ไม่สำเร็จ กรุณาลองใหม่");
  const payload = (await response.json()) as Record<string, SteamApiEntry | undefined>;
  const entry = payload[appId];
  if (!entry?.success || !entry.data) throw new Error("ไม่พบเกมจาก Steam App ID นี้");

  const screenshots = (entry.data.screenshots ?? [])
    .map((image) => steamImageUrl(image.path_full))
    .filter((url): url is string => Boolean(url))
    .slice(0, 6);
  const trailers: SteamTrailerDraft[] = (entry.data.movies ?? [])
    .flatMap((movie) => {
      const videoUrl = steamVideoUrl(preferredSteamMovieUrl(movie));
      return videoUrl ? [{ title: movie.name?.trim() || "วิดีโอตัวอย่างเกม", videoUrl, thumbnailUrl: steamImageUrl(movie.thumbnail) }] : [];
    })
    .slice(0, 6);

  return {
    appId,
    title: entry.data.name?.trim() ?? "",
    description: steamReadableText(entry.data.short_description || entry.data.detailed_description),
    headerImage: await preferredSteamCover(appId, steamImageUrl(entry.data.header_image)),
    screenshots,
    trailers,
    genres: steamGenres(entry.data.genres ?? [], entry.data.categories ?? []),
    ...steamGameDetails(entry.data),
  };
}

async function downloadSteamImage(url: string): Promise<{ bytes: ArrayBuffer; contentType: string }> {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000), redirect: "manual" });
  if (!response.ok) throw new Error("ดาวน์โหลดรูปจาก Steam ไม่สำเร็จ");
  const contentType = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
    throw new Error("Steam ส่งไฟล์ที่ไม่ใช่รูปภาพที่รองรับ");
  }
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength === 0 || bytes.byteLength > 10 * 1024 * 1024) {
    throw new Error("รูปจาก Steam ต้องมีขนาดไม่เกิน 10 MB");
  }
  return { bytes, contentType };
}

async function syncProductMedia(client: Client, productId: string): Promise<SteamMediaSyncResult> {
  const { data: product, error: productError } = await client
    .from("products")
    .select("id,title,steam_app_id,genres,cover_url")
    .eq("id", productId)
    .maybeSingle();
  if (productError || !product) throw new Error("ไม่พบสินค้าที่จะซิงค์สื่อจาก Steam");

  const base = {
    productId,
    productTitle: product.title,
    cleanedTitle: cleanSteamGameTitle(product.title),
    appId: product.steam_app_id,
    videoCount: 0,
    imageCount: 0,
  };
  const { data: existingVideos, error: videoCheckError } = await client
    .from("product_videos")
    .select("id")
    .eq("product_id", productId)
    .limit(1);
  if (videoCheckError) throw new Error("ตรวจสอบวิดีโอเดิมของสินค้าไม่สำเร็จ");
  if ((existingVideos ?? []).length > 0) return { ...base, status: "already_has_videos" };

  const appId = validAppId(product.steam_app_id) ? product.steam_app_id : await findSteamAppId(product.title);
  if (!appId) return { ...base, status: "no_match" };
  const draft = await loadSteamProduct(appId);

  if (!product.steam_app_id || product.genres.length === 0) {
    const { error } = await client.from("products").update({ steam_app_id: appId, genres: product.genres.length > 0 ? product.genres : draft.genres }).eq("id", productId);
    if (error) throw new Error("บันทึก Steam App ID ไม่สำเร็จ");
  }

  if (!product.cover_url && draft.headerImage) {
    const { bytes, contentType } = await downloadSteamImage(draft.headerImage);
    const path = `products/${productId}/${crypto.randomUUID()}`;
    const upload = await client.storage.from("covers").upload(path, bytes, { contentType });
    if (upload.error) throw new Error("บันทึกรูปปกจาก Steam ไม่สำเร็จ");
    const saved = await client.from("products").update({ cover_url: `storage://covers/${path}` }).eq("id", productId).is("cover_url", null).select("id");
    if (saved.error || !saved.data?.length) await client.storage.from("covers").remove([path]);
    if (saved.error) throw new Error("บันทึกรูปปกจาก Steam ไม่สำเร็จ");
  }

  const { data: existingImages, error: imageError } = await client
    .from("product_images")
    .select("image_path,sort_order")
    .eq("product_id", productId)
    .order("sort_order", { ascending: false })
    .limit(50);
  if (imageError) throw new Error("ตรวจสอบรูปเกมเพลย์เดิมไม่สำเร็จ");
  const knownImages = new Set((existingImages ?? []).map((image) => image.image_path));
  const availableImageSlots = Math.max(0, 12 - (existingImages ?? []).length);
  const newImages = draft.screenshots.filter((url) => !knownImages.has(url)).slice(0, availableImageSlots);
  const firstSortOrder = Math.max(-1, ...(existingImages ?? []).map((image) => image.sort_order)) + 1;
  if (newImages.length > 0) {
    const { error } = await client.from("product_images").insert(
      newImages.map((image_path, index) => ({ product_id: productId, image_path, sort_order: firstSortOrder + index })),
    );
    if (error) throw new Error("บันทึกรูปเกมเพลย์จาก Steam ไม่สำเร็จ");
  }

  const { data: recheckVideos, error: recheckError } = await client
    .from("product_videos")
    .select("id")
    .eq("product_id", productId)
    .limit(1);
  if (recheckError) throw new Error("ตรวจสอบวิดีโอก่อนบันทึกไม่สำเร็จ");
  let videoCount = 0;
  if ((recheckVideos ?? []).length === 0 && draft.trailers.length > 0) {
    const { error } = await client.from("product_videos").insert(
      draft.trailers.map((trailer, index) => ({
        product_id: productId,
        title: trailer.title,
        video_url: trailer.videoUrl,
        thumbnail_url: trailer.thumbnailUrl,
        sort_order: index,
      })),
    );
    if (error) throw new Error("บันทึกวิดีโอตัวอย่างจาก Steam ไม่สำเร็จ");
    videoCount = draft.trailers.length;
  }

  return {
    ...base,
    appId,
    status: draft.trailers.length + newImages.length === 0 ? "no_media" : "synced",
    videoCount,
    imageCount: newImages.length,
  };
}

export const fetchSteamProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { appId: string }) => {
    const appId = typeof input?.appId === "string" ? input.appId.trim() : "";
    if (!validAppId(appId)) throw new Error("กรุณากรอก Steam App ID เป็นตัวเลข");
    return { appId };
  })
  .handler(async ({ data, context }): Promise<SteamProductDraft> => {
    await assertAdmin(context.supabase, context.userId);
    return loadSteamProduct(data.appId);
  });

export const syncSteamMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { productId: string }) => {
    if (!validProductId(input?.productId)) throw new Error("ไม่พบสินค้าที่จะซิงค์สื่อ");
    return { productId: input.productId };
  })
  .handler(async ({ data, context }): Promise<SteamMediaSyncResult> => {
    await assertAdmin(context.supabase, context.userId);
    return syncProductMedia(context.supabase, data.productId);
  });

export const syncMissingSteamMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { limit?: number }) => {
    const requested = typeof input?.limit === "number" && Number.isInteger(input.limit) ? input.limit : 5;
    return { limit: Math.min(10, Math.max(1, requested)) };
  })
  .handler(async ({ data, context }): Promise<{ results: SteamMediaSyncResult[] }> => {
    await assertAdmin(context.supabase, context.userId);
    const { data: products, error } = await context.supabase
      .from("products")
      .select("id,title")
      .in("category", ["steam-cdkey", "steam-offline"])
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("โหลดรายการสินค้าสำหรับซิงค์ไม่สำเร็จ");
    const ids = (products ?? []).map((product) => product.id);
    const { data: videos, error: videosError } = ids.length > 0
      ? await context.supabase.from("product_videos").select("product_id").in("product_id", ids).limit(1000)
      : { data: [], error: null };
    if (videosError) throw new Error("ตรวจสอบสินค้าที่มีวิดีโอแล้วไม่สำเร็จ");
    const withVideos = new Set((videos ?? []).map((video) => video.product_id));
    const missing = (products ?? []).filter((product) => !withVideos.has(product.id)).slice(0, data.limit);

    const results: SteamMediaSyncResult[] = [];
    for (const product of missing) {
      try {
        results.push(await syncProductMedia(context.supabase, product.id));
      } catch (error) {
        results.push({
          productId: product.id,
          productTitle: product.title,
          cleanedTitle: cleanSteamGameTitle(product.title),
          appId: null,
          status: "error",
          videoCount: 0,
          imageCount: 0,
          message: error instanceof Error ? error.message : "ซิงค์สื่อจาก Steam ไม่สำเร็จ",
        });
      }
    }
    return { results };
  });

export const importSteamImages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { productId: string; coverUrl: string | null; screenshotUrls: string[] }) => {
    if (!validProductId(input?.productId)) throw new Error("ไม่พบสินค้าที่จะบันทึกรูป");
    const coverUrl = input.coverUrl ? steamImageUrl(input.coverUrl) : null;
    if (input.coverUrl && !coverUrl) throw new Error("ลิงก์รูปปกจาก Steam ไม่ถูกต้อง");
    if (!Array.isArray(input.screenshotUrls) || input.screenshotUrls.length > 6) {
      throw new Error("เลือกรูปเกมเพลย์จาก Steam ได้ไม่เกิน 6 รูป");
    }
    const screenshotUrls = input.screenshotUrls.map(steamImageUrl);
    if (screenshotUrls.some((url) => !url)) throw new Error("ลิงก์รูปเกมเพลย์จาก Steam ไม่ถูกต้อง");
    return { productId: input.productId, coverUrl, screenshotUrls: screenshotUrls as string[] };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const uploadedPaths: string[] = [];
    try {
      const uploadOne = async (url: string) => {
        const { bytes, contentType } = await downloadSteamImage(url);
        const path = `products/${data.productId}/${crypto.randomUUID()}`;
        const { error } = await context.supabase.storage.from("covers").upload(path, bytes, { contentType });
        if (error) throw error;
        uploadedPaths.push(path);
        return `storage://covers/${path}`;
      };

      const [coverPath, imagePaths] = await Promise.all([
        data.coverUrl ? uploadOne(data.coverUrl) : Promise.resolve(null),
        Promise.all(data.screenshotUrls.map(uploadOne)),
      ]);

      if (coverPath) {
        const { error } = await context.supabase.from("products").update({ cover_url: coverPath }).eq("id", data.productId);
        if (error) throw error;
      }

      if (imagePaths.length > 0) {
        const { data: lastImage, error: lastError } = await context.supabase
          .from("product_images")
          .select("sort_order")
          .eq("product_id", data.productId)
          .order("sort_order", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (lastError) throw lastError;
        const start = (lastImage?.sort_order ?? -1) + 1;
        const { error } = await context.supabase.from("product_images").insert(
          imagePaths.map((image_path, index) => ({ product_id: data.productId, image_path, sort_order: start + index })),
        );
        if (error) throw error;
      }

      return { coverPath, imageCount: imagePaths.length };
    } catch (error) {
      if (uploadedPaths.length > 0) await context.supabase.storage.from("covers").remove(uploadedPaths);
      throw error;
    }
  });
