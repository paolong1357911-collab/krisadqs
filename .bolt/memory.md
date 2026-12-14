# Project memory

## Product intent & audience

- Vite + React project: เว็บไซต์ร้านเกม (game store) — มีหน้าแรก, รายการสินค้า, และหน้าสินค้า
- ภาษาที่ใช้สื่อสารกับผู้ใช้: ภาษาไทย

## Brand personality & voice

- (ยังไม่มีข้อมูลเพิ่มเติม — สรุปจากบริบท: โทนการตอบผู้ใช้เป็นมิตร กระชับ)

## Visual design & UX direction

- (ยังไม่มีการระบุสไตล์/สี/ฟอนต์เฉพาะเจาะจง)

## Decisions, constraints & rationale

- ใช้ bun ตามไฟล์ lock แต่กระบวนการติดตั้ง npm อาจล้มเหลวจากปัญหาภายในของ package manager — เคยแก้ด้วยการติดตั้งใหม่โดยลดการตรวจ peer dependencies แบบเข้มงวด
- Dev server (vite) รันตรงๆ ในสภาพแวดล้อมนี้ไม่ได้ — Bolt Preview จะรันเซิร์ฟเวอร์ให้เองเมื่อเปิดหน้า Preview; ใช้การ build เพื่อตรวจสอบว่าโปรเจกต์พร้อมแสดงผล

## Open questions & assumptions

- สมมติว่าเป็นร้านเกมที่มีโครงสร้างหน้า (home, product list, product detail) อยู่แล้ว — ยังไม่ยืนยันขอบเขตฟีเจอร์เต็ม (เช่น ตะกร้า, ชำระเงิน)
- ยังไม่ทราบว่าผู้ใช้ต้องการปรับแต่งดีไซน์หรือฟังก์ชันเพิ่มหรือไม่