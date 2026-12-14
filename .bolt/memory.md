# Project memory

## Product intent & audience

- Vite + React project: เว็บไซต์ร้านเกม (game store) — มีหน้าแรก, รายการสินค้า, และหน้าสินค้า
- ภาษาที่ใช้สื่อสารกับผู้ใช้: ภาษาไทย

## Brand personality & voice

- (ยังไม่มีข้อมูลเพิ่มเติม — โทนการตอบผู้ใช้เป็นมิตร กระชับ)

## Visual design & UX direction

- (ยังไม่มีการระบุสไตล์/สี/ฟอนต์เฉพาะเจาะจง)

## Decisions, constraints & rationale

- ใช้ bun ตามไฟล์ lock แต่ npm install เคยล้มเหลวจาก peer dependencies — แก้ด้วยการติดตั้งใหม่โดยผ่อนการตรวจ peer dependencies
- Dev server (vite) รันตรงๆ ในสภาพแวดล้อมนี้ไม่ได้ — Bolt Preview รันเซิร์ฟเวอร์ให้เอง; ใช้ build เพื่อตรวจสอบว่าโปรเจกต์พร้อมแสดงผล
- โปรเจกต์เชื่อมต่อ Supabase: มีไฟล์ `.env` ที่สร้างจากค่าที่ผู้ใช้ให้ (เก็บไว้ในไฟล์เท่านั้น ไม่บันทึกค่าใดๆ ไว้ใน memory) — ประกอบด้วย project id, publishable key, และ URL ทั้งแบบมี/ไม่มี prefix `VITE_` (ฝั่ง client และ server)
- Publishable key เป็น public key ใช้เรียกจากเบราว์เซอร์ได้; `SUPABASE_SERVICE_ROLE_KEY` ยังไม่มีใน `.env` — ฟีเจอร์ฝั่งเซิร์ฟเวอร์ที่ต้องใช้สิทธิ์แอดมิน (เช่น หน้าจัดการร้าน) ยังใช้งานไม่ได้จนกว่าจะเพิ่มค่านี้
- `SUPABASE_URL` ที่ใช้เป็น public URL; ผู้ใช้อาจเปลี่ยนเป็น internal URL ของ Supabase สำหรับฝั่งเซิร์ฟเวอร์ในอนาคต

## Open questions & assumptions

- สมมติว่าเป็นร้านเกมที่มีโครงสร้างหน้า (home, product list, product detail) อยู่แล้ว — ยังไม่ยืนยันขอบเขตฟีเจอร์เต็ม (เช่น ตะกร้า, ชำระเงิน)
- ยังไม่ทราบว่าผู้ใช้ต้องการปรับแต่งดีไซน์หรือฟังก์ชันเพิ่มหรือไม่
- ยังไม่ชัดว่า Supabase ถูกใช้ทำอะไรบ้าง (เช่น ฐานข้อมูลสินค้า, auth, storage) และโค้ดฝั่งเซิร์ฟเวอร์ใดบ้างที่ต้องพึ่ง service role key