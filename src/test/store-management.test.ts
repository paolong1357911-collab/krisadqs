import { describe, expect, it } from "vitest";
import { LOW_STOCK_THRESHOLD, stockLevel, walletAdjustmentError } from "@/lib/store-management";

describe("stock warnings", () => {
  it("marks zero stock as out", () => {
    expect(stockLevel(0)).toBe("out");
  });

  it("marks three remaining items as low stock", () => {
    expect(LOW_STOCK_THRESHOLD).toBe(3);
    expect(stockLevel(3)).toBe("low");
  });

  it("does not warn when more than three items remain", () => {
    expect(stockLevel(4)).toBe("ready");
  });
});

describe("wallet adjustments", () => {
  it("allows a positive adjustment with a reason", () => {
    expect(walletAdjustmentError(100, 50, "เติมเงินชดเชย")).toBeNull();
  });

  it("allows a deduction that leaves zero", () => {
    expect(walletAdjustmentError(100, -100, "คืนเงินให้ลูกค้า")).toBeNull();
  });

  it("rejects a deduction below zero", () => {
    expect(walletAdjustmentError(100, -100.01, "หักยอด")).not.toBeNull();
  });

  it("rejects zero and missing reasons", () => {
    expect(walletAdjustmentError(100, 0, "ทดสอบ")).not.toBeNull();
    expect(walletAdjustmentError(100, 50, " ")).not.toBeNull();
  });
});
