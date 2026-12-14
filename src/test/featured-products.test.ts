import { describe, expect, it } from "vitest";
import type { Product } from "@/data/products";
import { selectFeaturedProducts, featuredProductType } from "@/lib/featured-products";
import { discountPercent } from "@/data/products";

const game = (id: string, changes: Partial<Product> = {}): Product => ({
  id, title: id, category: "steam-cdkey", price: 189, originalPrice: 1890, cover: null,
  description: "", thaiModInfo: null, isActive: true, createdAt: "2026-12-07", available: 3, sold: 0, ...changes,
});

describe("featured game rules", () => {
  it("combines active Steam CD-Key and Steam Offline, excluding other categories and hidden products", () => {
    expect(selectFeaturedProducts([game("key"), game("offline", { category: "steam-offline" }), game("windows", { category: "windows-key" }), game("account", { category: "steam-account" }), game("hidden", { isActive: false })], () => 0.5).map((p) => p.id)).toEqual(["key", "offline"]);
  });
  it("caps each rotation at 8 distinct games and retains 6 when only 6 are available", () => {
    expect(selectFeaturedProducts(Array.from({ length: 12 }, (_, i) => game(String(i))))).toHaveLength(8);
    expect(selectFeaturedProducts(Array.from({ length: 6 }, (_, i) => game(String(i))))).toHaveLength(6);
  });
  it("prioritizes best sellers and available stock over games with neither", () => {
    expect(selectFeaturedProducts([game("empty", { available: 0 }), game("stock"), game("popular", { available: 0, sold: 100 })], () => 0.5).map((p) => p.id)).toEqual(["popular", "stock", "empty"]);
  });
  it("changes rotation order with random input without repeating games", () => {
    const games = [game("a"), game("b"), game("c")];
    let i = 0;
    const first = selectFeaturedProducts(games, () => [0.1, 0.5, 0.9][i++] ?? 0.5).map((p) => p.id);
    i = 0;
    const second = selectFeaturedProducts(games, () => [0.9, 0.5, 0.1][i++] ?? 0.5).map((p) => p.id);
    expect(first).not.toEqual(second);
    expect(new Set(first).size).toBe(3);
  });
  it("identifies offline games even when legacy product type defaults to key", () => {
    expect(featuredProductType(game("offline", { category: "steam-offline", productType: "steam_key" }))).toBe("steam_offline");
    expect(featuredProductType(game("key"))).toBe("steam_key");
  });
  it("uses live sale and original price to calculate the discount", () => {
    expect(discountPercent(game("priced", { price: 189, originalPrice: 1890 }))).toBe(90);
    expect(discountPercent(game("updated", { price: 945, originalPrice: 1890 }))).toBe(50);
  });
});