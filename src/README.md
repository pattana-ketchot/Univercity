# src — โค้ดหน้าเว็บของนักเรียนและหน้าผู้ดูแล

เว็บนี้เป็น Vite + React + Tailwind · เส้นทางทั้งหมดประกาศไว้ที่ `App.jsx` ที่เดียว
(ไม่มี dynamic import เลย ทุกหน้า import แบบคงที่)

## แต่ละโฟลเดอร์เก็บอะไร

| โฟลเดอร์ | เก็บอะไร | ตัวอย่าง |
|---|---|---|
| `pages/` | หนึ่งไฟล์ = หนึ่งหน้าใน `App.jsx` · หน้าของผู้ดูแลอยู่ใน `pages/Admin/` | `CourseDetail.jsx`, `Admin/Dashboard.jsx` |
| `components/` | ชิ้นส่วนหน้าจอที่ใช้ซ้ำ · จัดกลุ่มย่อยตามหน้าที่ | `Header.jsx`, `course/`, `admin/` |
| `hooks/` | React hook ที่ห่อ state กับการอ่านข้อมูลของหน้าใดหน้าหนึ่ง | `useCourseDetail.js` |
| `lib/` | โค้ดที่ไม่มี React: ตัวเรียก API, ตรรกะล้วน, ที่เก็บข้อมูลฝั่งเบราว์เซอร์ | `siteCourses.js`, `courseDetail.js` |
| `data/` | ค่าคงที่ที่เขียนไว้ในโค้ด ไม่ได้มาจาก API | `programmeLinks.js` |

`api/` (นอก `src/`) คือ Vercel Functions ที่รันฝั่งเซิร์ฟเวอร์ · ตอน `npm run dev`
มี middleware ใน `vite.config.js` รันให้ในตัว จึงเรียก `/api/*` ได้โดยไม่ต้องมี `vercel dev`
ส่วนเส้นทาง `/api/site/*` กับ `/api/course-facts` เป็นของ backend คนละตัว (FastAPI)
ซึ่ง **ไม่มีในเครื่องตอน dev** หน้าที่ใช้ข้อมูลหลักสูตรจึงขึ้นสถานะผิดพลาดเวลารันในเครื่อง

## ข้อตกลงของโค้ดในโฟลเดอร์นี้

* ไฟล์คอมโพเนนต์และหน้าเป็น PascalCase (`CourseCard.jsx`) ส่วนไฟล์ใน `lib/` กับ `hooks/`
  เป็น camelCase (`siteCourses.js`, `useCourseDetail.js`)
* คอมโพเนนต์เดียวต่อไฟล์ใช้ `export default` ส่วนไฟล์ที่ export หลายอย่างใช้ named export
* ไฟล์ใน `lib/` ที่ถูกเรียกจากชุดทดสอบต้องใส่นามสกุล `.js` ใน import ของตัวเอง
  เพราะ node ไม่เติมให้เหมือน Vite (ดู `lib/adminAuth.js`, `lib/courseDetail.js`)
* คอมเมนต์เขียนเพื่อบอก **เหตุผล** ที่โค้ดเป็นแบบนี้ ไม่ใช่เล่าซ้ำสิ่งที่โค้ดบอกอยู่แล้ว

## คำสั่งที่ใช้บ่อย

```bash
npm run dev                      # เปิดที่ http://localhost:5173 พร้อม /api/* ในตัว
npm run build                    # build จริง (vite)
node --test test/*.test.mjs      # ชุดทดสอบทั้งหมด
```

> โปรเจกต์นี้ **ยังไม่มีคำสั่ง lint** และไม่มีไฟล์ตั้งค่า ESLint — `npm run build`
> กับชุดทดสอบคือด่านตรวจที่มีอยู่จริง
>
> `node --test test/` เฉย ๆ ใช้ไม่ได้ ต้องระบุไฟล์ด้วย `test/*.test.mjs`
> ไม่งั้น node จะหาโมดูลชื่อ `test` แล้วล้มโดยที่ไม่ได้รันข้อตรวจสักข้อ
