const MESSAGES: Record<string, string> = {
  NOT_AUTHENTICATED: "กรุณาเข้าสู่ระบบก่อน",
  PRODUCT_NOT_FOUND: "ไม่พบสินค้านี้ หรือสินค้าถูกปิดการขายแล้ว",
  PROFILE_NOT_FOUND: "ไม่พบข้อมูลบัญชีของคุณ",
  INSUFFICIENT_BALANCE: "ยอดเงินในกระเป๋าไม่พอ กรุณาเติมเงินก่อน",
  OUT_OF_STOCK: "ขออภัย สินค้าหมดสต็อกชั่วคราว",
  SELF_APPROVAL_FORBIDDEN: "ไม่สามารถอนุมัติคำขอเติมเงินของตัวเองได้",
  FORBIDDEN: "คุณไม่มีสิทธิ์ทำรายการนี้",
  NOT_PENDING: "รายการนี้ถูกดำเนินการไปแล้ว",
  ORDER_NOT_FOUND: "ไม่พบคำสั่งซื้อนี้",
  INVALID_DELIVERY_CONTENT: "กรุณากรอกคีย์หรือข้อมูลที่จะส่งให้ลูกค้า",
  INVALID_WALLET_AMOUNT: "จำนวนเงินไม่ถูกต้อง",
  INVALID_WALLET_NOTE: "กรุณาระบุเหตุผลการปรับยอดไม่เกิน 500 ตัวอักษร",
  INVALID_WALLET_BALANCE: "ยอดเงินหลังปรับไม่ถูกต้อง",
  "Invalid login credentials": "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  "User already registered": "อีเมลนี้สมัครสมาชิกแล้ว กรุณาเข้าสู่ระบบ",
};

/** Turns a backend error into a Thai message for the customer. */
export function thaiError(error: unknown, fallback = "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง"): string {
  const message =
    error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message) : "";
  for (const [code, text] of Object.entries(MESSAGES)) {
    if (message.includes(code)) return text;
  }
  if (/password/i.test(message) && /(weak|pwned|leaked|known)/i.test(message))
    return "รหัสผ่านนี้ไม่ปลอดภัย กรุณาตั้งรหัสผ่านใหม่ที่เดายากกว่านี้";
  if (/at least 6/i.test(message)) return "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร";
  return fallback;
}
