/** Store-wide branding and contact info. Change the name here to rebrand every page. */
export const STORE = {
  name: "WaysKeyShop",
  tagline: "ร้านขายเกม & คีย์ซอฟต์แวร์ดิจิทัล อัตโนมัติ 24 ชม.",
  lineId: "@wayskeyshop",
  email: "support@wayskeyshop.com",
  facebook: "WaysKeyShop Official",
  hours: "ระบบอัตโนมัติ 24 ชม. · แอดมินออนไลน์ 10:00–24:00 น.",
} as const;

export const NAV_LINKS = [
  { to: "/", label: "หน้าแรก" },
  { to: "/products", label: "สินค้าทั้งหมด" },
  { to: "/topup", label: "เติมเงิน" },
  { to: "/contact", label: "ติดต่อเรา" },
] as const;
