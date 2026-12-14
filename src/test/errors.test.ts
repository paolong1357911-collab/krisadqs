import { describe, expect, it } from "vitest";
import { thaiError } from "@/lib/errors";

describe("thaiError", () => {
  it("maps SELF_APPROVAL_FORBIDDEN to a Thai message", () => {
    expect(thaiError(new Error("SELF_APPROVAL_FORBIDDEN"))).toBe(
      "ไม่สามารถอนุมัติคำขอเติมเงินของตัวเองได้",
    );
  });
});