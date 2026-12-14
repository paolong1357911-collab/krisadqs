import { describe, expect, it } from "vitest";
import { discountPercent, formatTHB } from "@/data/products";

describe("product pricing", () => {
  it("shows -90% when a ฿1,890 game sells for ฿189", () => {
    expect(discountPercent({ price: 189, originalPrice: 1890 })).toBe(90);
  });

  it("shows no discount when the sale price is not lower", () => {
    expect(discountPercent({ price: 500, originalPrice: 500 })).toBe(0);
  });

  it("formats prices in Thai baht", () => {
    expect(formatTHB(1890)).toBe("฿1,890");
  });
});
