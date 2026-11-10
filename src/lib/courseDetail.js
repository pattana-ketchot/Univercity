// ตรรกะล้วนของหน้ารายละเอียดหลักสูตร — ไม่มี React อยู่ในไฟล์นี้
//
// แยกออกมาเพราะสามอย่างนี้เป็นการ "ตัดสินว่าจะแสดงค่าไหน" ไม่ใช่การวาดหน้าจอ
// และเป็นส่วนที่ผิดแล้วหน้าเว็บจะขึ้นว่า "ไม่ระบุ" ทั้งที่มีข้อมูลอยู่ จึงควรทดสอบได้
// โดยไม่ต้อง render อะไรเลย (ดู test/courseDetail.test.mjs)

// ใส่ .js ไว้ด้วยเพราะไฟล์นี้ถูก import จากชุดทดสอบที่รันบน node ตรง ๆ
// (node ไม่เติมนามสกุลให้เหมือน Vite) — แบบเดียวกับ lib/adminAuth.js
import { applyUrlFor } from './applyUrl.js'

export const hasText = (v) => v != null && String(v).trim() !== ''

/** ค่าแรกที่มีข้อความจริง — คืน 'ไม่ระบุ' เมื่อไม่มีสักค่า */
export const firstText = (...vals) => {
  for (const v of vals) if (hasText(v)) return String(v)
  return 'ไม่ระบุ'
}

/**
 * รวมข้อมูลจากเอกสารหลักสูตรเข้ากับข้อมูลที่ผู้ดูแลระบบกรอกไว้
 *
 * ของที่คนกรอกเองมาก่อนเสมอ เพราะเป็นข้อมูลที่ตั้งใจใส่และแก้ได้จากหน้าแอดมิน
 * ส่วนช่องที่ยังว่าง (ยังไม่มีใครกรอก) จึงเติมด้วยค่าที่สกัดจากเอกสาร
 * ไม่เขียนทับของเดิมในทุกกรณี
 */
export const withFacts = (detail, facts) => {
  const merged = { ...detail }
  for (const [key, value] of Object.entries(facts || {})) {
    const current = merged[key]
    const isEmpty = Array.isArray(current) ? current.length === 0 : !hasText(current)
    if (isEmpty) merged[key] = value
  }
  return merged
}

/** หัวข้อใน important_info ที่มีช่องของตัวเองอยู่แล้วในแถบข้อมูลสำคัญ */
const STANDARD_KEYWORDS = [
  'ระดับ',
  'ระยะเวลา',
  'ค่าเล่าเรียน',
  'ค่าเทอม',
  'ค่าธรรมเนียม',
  'ตลอดหลักสูตร',
  'หน่วยกิต',
  'ภาษา',
  'ปริญญา',
  'รูปแบบการเรียน'
]

/** หาค่าจาก important_info ด้วยคำในหัวข้อ — คืน null เมื่อไม่มีค่าใช้ได้ */
const findInfo = (infoList, includes, excludes = []) => {
  const hit = infoList.find(
    (i) =>
      i &&
      typeof i.label === 'string' &&
      includes.some((k) => i.label.includes(k)) &&
      !excludes.some((k) => i.label.includes(k))
  )
  return hit && hasText(hit.value) ? String(hit.value) : null
}

/**
 * แถวในกล่อง "ข้อมูลสำคัญ" — สี่หัวข้อมาตรฐาน ตามด้วยหัวข้ออื่นที่ผู้ดูแลกรอกเพิ่ม
 *
 * ต่อท้ายด้วยรายการที่ไม่เข้าเกณฑ์มาตรฐาน เพื่อไม่ให้ข้อมูลที่กรอกไว้หายไปจากหน้าจอ
 */
export const buildSidebarRows = (detail, infoList) => {
  const standard = [
    { label: 'ระดับการศึกษา', value: firstText(detail.level, findInfo(infoList, ['ระดับการศึกษา', 'ระดับ'])) },
    { label: 'ระยะเวลาศึกษา', value: firstText(detail.duration, findInfo(infoList, ['ระยะเวลา'])) },
    {
      label: 'ค่าเล่าเรียนต่อภาคการศึกษา',
      value: firstText(
        detail.tuition_per_semester,
        detail.tuition_per_term,
        detail.tuition,
        findInfo(infoList, ['ค่าเล่าเรียน', 'ค่าเทอม', 'ค่าธรรมเนียม'], ['ตลอด'])
      ),
      strong: true
    },
    {
      label: 'ค่าใช้จ่ายตลอดหลักสูตร',
      value: firstText(
        detail.tuition_total,
        detail.total_tuition,
        detail.total_cost,
        findInfo(infoList, ['ตลอดหลักสูตร', 'ตลอดหลัก'])
      ),
      strong: true
    }
  ]

  const extra = infoList
    .filter(
      (i) =>
        i &&
        typeof i.label === 'string' &&
        hasText(i.value) &&
        !STANDARD_KEYWORDS.some((k) => i.label.includes(k))
    )
    .map((i) => ({ label: i.label, value: String(i.value) }))

  return [...standard, ...extra]
}

/**
 * ลิงก์ใต้หัวข้อคุณสมบัติผู้สมัคร
 *
 * ลิงก์ประกาศรับสมัครมีเสมอ ส่วนอีกสองลิงก์ขึ้นเฉพาะเมื่อผู้ดูแลบันทึกไว้ —
 * ไม่เติมที่มาให้เองถ้าไม่มีข้อมูล
 */
export const buildNoteLinks = (detail) => {
  const fullConditionsUrl = hasText(detail.full_conditions_url)
    ? String(detail.full_conditions_url).trim()
    : ''
  const sourceUrl = hasText(detail.source_url) ? String(detail.source_url).trim() : ''
  return [
    fullConditionsUrl && { href: fullConditionsUrl, label: 'ดูเงื่อนไขฉบับเต็ม' },
    { href: applyUrlFor(detail), label: 'ประกาศรับสมัคร' },
    sourceUrl && { href: sourceUrl, label: 'ดูข้อมูลต้นทาง' }
  ].filter(Boolean)
}
