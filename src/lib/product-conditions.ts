import type { Product } from "@/data/products";

export const OFFLINE_WARRANTY_DAYS = 90;
export const STEAM_GUARD_ROUNDS = 3;

export function productConditions(product: Pick<Product, "productType">) {
  if (product.productType === "steam_offline") {
    return [
      { title: "เงื่อนไขการรับประกันสินค้า", lines: [`รับประกัน ${OFFLINE_WARRANTY_DAYS} วัน`, `โควตา Steam Guard ${STEAM_GUARD_ROUNDS} รอบ`] },
      { title: "เงื่อนไขก่อนสั่งซื้อ", lines: ["เล่นโหมด Offline เท่านั้น", "บัญชีแชร์ร่วมกัน", "ห้ามล้างเครื่อง / ลง Windows ใหม่"] },
    ];
  }
  return [{ title: "การรับประกันคีย์", lines: ["รับประกันคีย์แท้ 100% เปิดใช้งานถาวรบนบัญชีของคุณเอง (ไม่สามารถคืนเงินได้หากเปิดดูรหัสคีย์แล้ว)"] }];
}