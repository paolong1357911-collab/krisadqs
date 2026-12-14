import { describe, expect, it } from "vitest";
import { steamGameDetails, steamReadableText } from "@/lib/steam-details";
import { productConditions } from "@/lib/product-conditions";

describe("Steam game details", () => {
  it("keeps minimum and recommended requirements distinct", () => {
    const result = steamGameDetails({ pc_requirements: { minimum: "<strong>OS:</strong> Windows 10<br>RAM: 8 GB", recommended: "<ul><li>RAM: 16 GB</li></ul>" } });
    expect(result.minimumRequirements).toBe("OS: Windows 10\nRAM: 8 GB");
    expect(result.recommendedRequirements).toBe("• RAM: 16 GB");
  });
  it("extracts named Steam features and readable game paragraphs", () => {
    const result = steamGameDetails({ categories: [{ id: 2, description: "Single-player" }, { id: 22, description: "Steam Achievements" }], about_the_game: "<h2>เนื้อเรื่อง</h2><p>สำรวจโลก &amp; ต่อสู้</p><ul><li>ภารกิจใหม่</li></ul>" });
    expect(result.steamFeatures).toEqual(["Single-player", "Steam Achievements"]);
    expect(result.aboutTheGame).toContain("เนื้อเรื่อง\n\nสำรวจโลก & ต่อสู้");
    expect(result.aboutTheGame).toContain("• ภารกิจใหม่");
  });
  it("ignores executable markup and tolerates missing Steam fields", () => {
    expect(steamReadableText('<script>alert(1)</script><p onclick="bad()">Safe</p>')).toBe("Safe");
    expect(steamGameDetails({ pc_requirements: [] })).toEqual({ minimumRequirements: "", recommendedRequirements: "", aboutTheGame: "", steamFeatures: [] });
  });
});

describe("product purchase terms", () => {
  it("sets offline warranty to 90 days", () => {
    expect(productConditions({ productType: "steam_offline" })[0]?.lines).toContain("รับประกัน 90 วัน");
  });
  it("sets Steam Guard quota to three rounds", () => {
    expect(productConditions({ productType: "steam_offline" })[0]?.lines).toContain("โควตา Steam Guard 3 รอบ");
  });
  it("restricts offline products to shared offline play without reinstalling Windows", () => {
    expect(productConditions({ productType: "steam_offline" })[1]?.lines).toEqual(["เล่นโหมด Offline เท่านั้น", "บัญชีแชร์ร่วมกัน", "ห้ามล้างเครื่อง / ลง Windows ใหม่"]);
  });
  it("replaces offline terms with permanent key and refund conditions for keys", () => {
    const terms = productConditions({ productType: "steam_key" });
    expect(terms).toHaveLength(1);
    expect(terms[0]?.lines).toEqual(["รับประกันคีย์แท้ 100% เปิดใช้งานถาวรบนบัญชีของคุณเอง (ไม่สามารถคืนเงินได้หากเปิดดูรหัสคีย์แล้ว)"]);
    expect(JSON.stringify(terms)).not.toContain("Steam Guard");
  });
});