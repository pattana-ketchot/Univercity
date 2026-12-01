# ไฟล์โปรเจกต์ A.I.D.A. PNRU อยู่ที่ไหน

ตรวจเมื่อ 30 พ.ย. 2569 จากคำสั่ง `git worktree list`, `git branch -r --contains` และสถานะบนเซิร์ฟเวอร์จริง

## สรุปสั้น

- โปรเจกต์ไม่ได้อยู่โฟลเดอร์เดียว มี 2 คลัง git ใน `D:\workspace`: backend และ frontend
- โค้ดที่ production ใช้จริงตอนนี้ **ไม่ได้อยู่ในโฟลเดอร์หลักของสองคลังนั้น** แต่อยู่ใน branch release ของโฟลเดอร์ worktree แยก
- งานของวันที่ 30 พ.ย. ทั้งหมด **ยังไม่ได้ push ขึ้น GitHub** มีอยู่ในเครื่องนี้เครื่องเดียว

## 1. คลังหลัก

| โฟลเดอร์ | เนื้อหา | branch ที่เปิดอยู่ | commit |
|---|---|---|---|
| `D:\workspace\course-advisor-system` | Backend: FastAPI, pipeline, migration, eval, เอกสาร | `mko-phase1` | `842334f` |
| `D:\workspace\LastProject` | Frontend: หน้าเว็บ React + Vite | `ui/aida-logo-2569-11-30` | `867471b` |

โฟลเดอร์สำคัญใน backend

| โฟลเดอร์ | เก็บอะไร |
|---|---|
| `backend\app` | โค้ด API (routes, services, models) |
| `backend\tests` | ชุดทดสอบ รันทีละไฟล์ด้วย `python tests/<ชื่อ>.py` |
| `db\migrations` | ไฟล์ migration และไฟล์ย้อนใน `rollback\` |
| `pipeline` | อ่าน PDF แบ่งชิ้น ทำ embedding |
| `llm` | ตัวเชื่อม Gemini และ Ollama |
| `eval` | ชุดประเมินคำตอบ |
| `docs` | รายงานและชุดปล่อยของแต่ละรอบ (`docs\raw\`) |

โฟลเดอร์สำคัญใน frontend

| โฟลเดอร์ | เก็บอะไร |
|---|---|
| `src\pages` | หน้าเว็บ รวมหน้าแอดมินใน `src\pages\Admin` |
| `src\components` | ส่วนประกอบของหน้า |
| `src\lib` | โค้ดที่ไม่มี React ทดสอบได้ตรง ๆ |
| `test` | ชุดทดสอบ รันด้วย `node --test test/*.test.mjs` |
| `public\assets` | โลโก้ ภาพ hero ภาพหลักสูตร |
| `api` | webapi (Node) ที่ production ใช้เสิร์ฟ `/api/admin/*` และข่าว |

## 2. โค้ดที่ตรงกับ production ตอนนี้

| ส่วน | โฟลเดอร์ | branch | commit | ของที่รันบนเซิร์ฟเวอร์ |
|---|---|---|---|---|
| Backend | `D:\workspace\cas-missed-questions` | `release/missed-questions-2569-11-30` | `0645ea5` | อิมเมจ `course-advisor-system-backend:missed-questions-2569-11-30` |
| Frontend | `D:\workspace\lastproject-rel-aida-brand` | `release/missed-questions-web-2569-11-30` | `1263614` | bundle `index-BP4C5LIl.js` + `index-COrAJgX0.css` |
| ฐานข้อมูล | ไฟล์ `db\migrations\013_missed_questions.sql` ใน branch backend ข้างบน | | | ตาราง `public.missed_questions` |

หมายเหตุ: โฟลเดอร์ `lastproject-rel-aida-brand` เปิด branch `feature/missed-questions-2569-11-30` อยู่ ซึ่งชี้ commit เดียวกับ branch release (`1263614`)

## 3. สายพัฒนา

| โฟลเดอร์ | branch | commit | สถานะ |
|---|---|---|---|
| `D:\workspace\course-advisor-system\.claude\worktrees\keen-haslett-a77a4b` | `experiment/findmajor-fill-published` | `cf8033d` | สายพัฒนา backend มีงานที่ยังไม่ปล่อยหลายอย่าง |
| `D:\workspace\LastProject` | `ui/aida-logo-2569-11-30` | `867471b` | สายพัฒนา frontend **ขาด** ปุ่มเอกสารท้ายสตรีม และส่วนคำถามที่ตอบพลาด |
| `D:\workspace\course-advisor-system-mko2` | `mko-phase2` | `3bb052a` | สาย mko-phase2 |

สายพัฒนากับสาย production ยังไม่ได้ merge เข้าหากัน งานที่อยู่บน production แต่ไม่อยู่ในสายพัฒนา frontend:

- `276dc80` + `7b1668d` ปุ่มเอกสารจากท้ายสตรีม (สาย production ใช้ hash `b1c6a79` + `c274c19`)
- `1263614` ส่งคำถามไปกับ 👎 และส่วน "คำถามที่ระบบตอบพลาด"

## 4. Worktree ของรอบก่อน

Backend

| โฟลเดอร์ | branch | commit |
|---|---|---|
| `D:\workspace\cas-rel-source-trailer` | `release/source-trailer-2569-11-30` | `30936e6` |
| `D:\workspace\cas-rel-cache-source` | `release/cache-source-2569-11-12` | `7e4db94` |
| `D:\workspace\cas-rel-answer-feedback` | `release/answer-feedback-2569-11-11` | `048251b` |
| `D:\workspace\cas-rev-source` | `review/cache-source-2569-11-12` | `db07f83` |
| `D:\workspace\cas-rel-sitesync` | (detached) | `131db49` |

Frontend

| โฟลเดอร์ | branch | commit |
|---|---|---|
| `D:\workspace\lastproject-rel-admin-ui` | `release/admin-feedback-ui-2569-11-11` | `19a0d2c` |
| `D:\workspace\lastproject-rel-answer-feedback` | `release/answer-feedback-2569-11-11` | `ee1d52b` |
| `D:\workspace\lastproject-rev-source` | `review/answer-source-2569-11-11` | `7b1668d` |
| `D:\workspace\lastproject-rel-sitesync`, `-footer`, และ `-rel-<hash>` อีก 10 โฟลเดอร์ | (detached) | ชุดปล่อยรุ่นเก่า |

Branch release ของ frontend ที่ไม่มีโฟลเดอร์ของตัวเอง (อยู่ในคลังเดียวกัน เรียกดูด้วย `git log <ชื่อ branch>`):

- `release/aida-brand-2569-11-30` (`7597391`) โลโก้ ชื่อ และภาพ hero
- `release/source-trailer-web-2569-11-30` (`b891b7c`) ปุ่มเอกสาร error boundary และชื่อ A.I.D.A.

## 5. บนเซิร์ฟเวอร์ production

เครื่อง `ubuntu@161.118.237.37` เว็บ `https://stpnru-advisor.duckdns.org`

| ที่อยู่ | เก็บอะไร |
|---|---|
| `/home/ubuntu/course-advisor-system` | โฟลเดอร์ของระบบ และไฟล์ `.env` |
| `/home/ubuntu/course-advisor-system/web` | หน้าเว็บที่ Caddy เสิร์ฟ (`index.html` + `assets/`) |
| `/home/ubuntu/release-missed-questions-2569-11-30` | ชุดปล่อยล่าสุด: migration, backend, frontend พร้อมสคริปต์ย้อน |
| `/home/ubuntu/release-source-trailer-2569-11-30` | ชุดปล่อยปุ่มเอกสาร |
| `/home/ubuntu/release-aida-brand-2569-11-30` | ชุดปล่อยโลโก้และภาพ hero |
| `/home/ubuntu/release-*` อื่น ๆ | ชุดปล่อยของรอบก่อน |

คอนเทนเนอร์: `course-advisor-system-backend-1`, `course-advisor-system-postgres-1` (ชื่อซ้ำกับในเครื่อง ต้องดูว่าสั่งผ่าน ssh หรือไม่)

## 6. GitHub

| คลัง | remote | ที่อยู่ |
|---|---|---|
| Backend | `fresh` | `https://github.com/pattana-ketchot/Project-Chataipnru.git` |
| Frontend | `mine` | `https://github.com/pattana-ketchot/Univercity.git` |
| Frontend | `origin` | `https://github.com/FoMake/Univercity.git` |

ตรวจด้วย `git branch -r --contains <commit>` แล้วได้ 0 ทุกตัว แปลว่า commit เหล่านี้ไม่อยู่บน remote ใดเลย:

- Backend `0645ea5` (ที่ production ใช้) และ `cf8033d` (สายพัฒนา)
- Frontend `1263614` (ที่ production ใช้) และ `867471b` (สายพัฒนา)

ข้อมูล remote ในเครื่องอาจเก่า เพราะรอบนี้ไม่ได้ `git fetch`

## 7. ไฟล์ที่ยังไม่ได้คอมมิต

| ไฟล์ | อยู่ที่ |
|---|---|
| `docs\WEBSITE_SOURCE_DESIGN_2569-11-30.md` (เอกสารออกแบบข้อมูลเว็บคณะ) | `D:\workspace\course-advisor-system\.claude\worktrees\keen-haslett-a77a4b` |
| `PROJECT_FILE_LOCATIONS_2569-11-30.md` (ไฟล์นี้) | `D:\workspace\LastProject` |
| โฟลเดอร์ `release-set\` ของแต่ละรอบ | ใน worktree release แต่ละตัว ตั้งใจไม่คอมมิต |

## 8. สิ่งที่ยังไม่ได้ตรวจ

- ไม่ได้เปิดดูโฟลเดอร์ `D:\workspace\ProjectPnru` และไฟล์ `SCI_Advisor_*` ใน `D:\workspace` ว่ายังใช้อยู่หรือเป็นของเก่า
- ไม่ได้ `git fetch` จึงไม่รู้ว่า GitHub มี commit ใหม่กว่าที่เครื่องนี้เห็นหรือไม่
- รายการโฟลเดอร์บนเซิร์ฟเวอร์มาจากคำสั่งที่รันระหว่าง deploy วันนี้ ไม่ได้ไล่ดูทั้งเครื่อง

## อัปเดต 1 ธ.ค. 2569

- เครื่อง Oracle `STPNRU` ถูกหยุดตั้งแต่ 30 พ.ย. เพราะเครดิตทดลองหมด ลิงก์ `stpnru-advisor.duckdns.org` เข้าไม่ได้ หัวข้อ 2 และ 5 ข้างบนจึงเป็นสถานะก่อนเครื่องถูกหยุด
- ระบบย้ายมารันบนคอมเครื่องนี้ที่ `D:\workspaceida-local` สำเนาไฟล์ตั้งค่าอยู่ในคลัง backend ที่ `deploy/local-pc/`
- branch ของงานวันที่ 30 พ.ย. ขึ้น GitHub แล้วทั้งสองคลัง (ตรวจด้วย `git ls-remote` เมื่อ 1 ธ.ค.) ข้อความในหัวข้อ 6 ที่ว่ายังไม่อยู่บน remote จึงไม่จริงแล้ว
