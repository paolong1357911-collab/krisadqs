import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Product } from "@/data/products";

const { products } = vi.hoisted(() => ({ products: [] as Product[] }));
vi.mock("@tanstack/react-query", () => ({ useSuspenseQuery: () => ({ data: products }) }));
vi.mock("@/lib/catalog.queries", () => ({ featuredProductsQuery: () => ({}) }));
vi.mock("embla-carousel-react", () => ({ default: () => [() => {}, undefined] }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock("@/components/store/BuyButton", () => ({ BuyButton: () => null }));
import { FeaturedGames } from "@/components/store/FeaturedGames";

afterEach(() => { cleanup(); products.length = 0; });
const game: Product = { id: "game", title: "Game", category: "steam-cdkey", price: 100, originalPrice: 200, isActive: true,
  cover: "https://example.com/cover.jpg", description: "", thaiModInfo: null, available: 1, sold: 1, createdAt: "2026-12-07",
  gameplayImages: ["https://example.com/gameplay.jpg"] };

describe("featured hover behavior", () => {
  it("changes the large image to the hovered gameplay image, then restores the cover", () => {
    products.push(game);
    render(<FeaturedGames />);
    const thumbnail = screen.getByRole("button", { name: "ดูรูปเกมเพลย์ 1 ของ Game" });
    fireEvent.mouseEnter(thumbnail);
    expect(screen.getByAltText("เกมเพลย์ Game")).toHaveAttribute("src", "https://example.com/gameplay.jpg");
    fireEvent.mouseLeave(thumbnail);
    expect(screen.getByAltText("ปกเกม Game")).toHaveAttribute("src", "https://example.com/cover.jpg");
  });
  it("keeps the cover when there is no trailer", () => {
    products.push(game);
    const { container } = render(<FeaturedGames />);
    const article = container.querySelector("article");
    if (!article) throw new Error("Missing game");
    fireEvent.mouseEnter(article);
    expect(container.querySelector("video")).toBeNull();
    expect(screen.getByAltText("ปกเกม Game")).toHaveAttribute("src", game.cover);
  });
  it("starts the first trailer muted and stops it when gameplay is hovered", () => {
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    products.push({ ...game, gameplayVideos: [{ id: "first", title: "First trailer", videoUrl: "https://example.com/first.mp4", thumbnailUrl: null }, { id: "second", title: "Second trailer", videoUrl: "https://example.com/second.mp4", thumbnailUrl: null }] });
    const { container } = render(<FeaturedGames />);
    const article = container.querySelector("article");
    if (!article) throw new Error("Missing game");
    fireEvent.mouseEnter(article);
    const video = container.querySelector("video");
    expect(video?.muted).toBe(true);
    expect(video?.autoplay).toBe(true);
    expect(video?.src).toBe("https://example.com/first.mp4");
    fireEvent.mouseEnter(screen.getByRole("button", { name: "ดูรูปเกมเพลย์ 1 ของ Game" }));
    expect(container.querySelector("video")).toBeNull();
    expect(screen.getByAltText("เกมเพลย์ Game")).toHaveAttribute("src", "https://example.com/gameplay.jpg");
  });
});