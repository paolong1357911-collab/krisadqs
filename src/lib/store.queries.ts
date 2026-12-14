import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { thaiError } from "./errors";
import { previewStoreImage } from "./store-upload";

export const ordersQuery = () => queryOptions({ queryKey: ["orders"], queryFn: async () => {
  const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error(thaiError(error));
  return data ?? [];
}});

export const topupsQuery = () => queryOptions({ queryKey: ["topups"], queryFn: async () => {
  const { data, error } = await supabase.from("topup_requests").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error(thaiError(error));
  return data ?? [];
}, refetchInterval: 30000 });

export const adminProductsQuery = () => queryOptions({ queryKey: ["admin-products"], queryFn: async () => {
  const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error(thaiError(error));
  return data ?? [];
}});

export const stockQuery = (id: string) => queryOptions({ queryKey: ["stock", id], queryFn: async () => {
  const { data, error } = await supabase.from("product_keys").select("*").eq("product_id", id).order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error(thaiError(error));
  return data ?? [];
}});

export const adminProductStatsQuery = () => queryOptions({ queryKey: ["admin-product-stats"], queryFn: async () => {
  const { data, error } = await supabase.rpc("product_stats");
  if (error) throw new Error(thaiError(error));
  return new Map((data ?? []).map((row) => [row.product_id, { available: row.available, sold: row.sold }]));
}});

export const profilesQuery = () => queryOptions({ queryKey: ["admin-profiles"], queryFn: async () => {
  const { data, error } = await supabase.from("profiles").select("id,email,balance,created_at").order("created_at", { ascending: false }).limit(1000);
  if (error) throw new Error(thaiError(error));
  return data ?? [];
}});

export const walletAdjustmentsQuery = (userId: string) => queryOptions({ queryKey: ["wallet-adjustments", userId], queryFn: async () => {
  if (!userId) return [];
  const { data, error } = await supabase.from("wallet_adjustments").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(50);
  if (error) throw new Error(thaiError(error));
  return data ?? [];
}});

export const adminProductImagesQuery = (productId: string) => queryOptions({ queryKey: ["admin-product-images", productId], queryFn: async () => {
  if (!productId) return [];
  const { data, error } = await supabase.from("product_images").select("*").eq("product_id", productId).order("sort_order").order("created_at").limit(50);
  if (error) throw new Error(thaiError(error));
  return Promise.all((data ?? []).map(async (image) => ({ ...image, previewUrl: await previewStoreImage(image.image_path) })));
}});

export const adminProductVideosQuery = (productId: string) => queryOptions({ queryKey: ["admin-product-videos", productId], queryFn: async () => {
  if (!productId) return [];
  const { data, error } = await supabase.from("product_videos").select("*").eq("product_id", productId).order("sort_order").order("created_at").limit(20);
  if (error) throw new Error(thaiError(error));
  return data ?? [];
}});
