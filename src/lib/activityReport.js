// ตรรกะล้วนของหน้าประวัติการใช้งาน — ไม่มี React จึงทดสอบด้วย node --test ได้

// ชื่อเหตุการณ์ที่หลังบ้านนับไว้ใน llm_usage_daily -> ข้อความที่ผู้ดูแลอ่านได้
// เหตุการณ์ที่ไม่รู้จักแสดงชื่อดิบ ไม่ทิ้ง เพราะหลังบ้านเพิ่มชื่อใหม่ได้ก่อนหน้าเว็บ
const EVENT_LABELS = {
  gemini_ok: 'Gemini ตอบสำเร็จ',
  gemini_failed: 'Gemini ล้มเหลว',
  local_primary_attempt: 'เรียกโมเดลในเครื่อง',
  local_primary_ok: 'โมเดลในเครื่องตอบสำเร็จ',
  local_primary_failed: 'โมเดลในเครื่องล้มเหลว',
  fallback_local_attempt: 'สลับไปโมเดลสำรอง',
  fallback_local_ok: 'โมเดลสำรองตอบสำเร็จ',
  fallback_local_failed: 'โมเดลสำรองล้มเหลว',
  fallback_declined: 'ไม่สลับไปโมเดลสำรอง',
  stream_failed_midway: 'คำตอบขาดกลางทาง'
}

export const eventLabel = (event) => EVENT_LABELS[event] || String(event || '')

const isOk = (event) => /_ok$/.test(event)
const isFailed = (event) => /_failed(_midway)?$/.test(event)

/**
 * แถว {day, event, n} -> หนึ่งแถวต่อวัน ใหม่สุดก่อน
 *
 * ok / failed นับเฉพาะเหตุการณ์ที่ลงท้ายตามนั้น ส่วน *_attempt ไม่นับรวม
 * เพราะหนึ่งครั้งที่เรียกจะมี ok หรือ failed ตามมาอีกแถว นับด้วยจะได้สองเท่า
 */
export const usageByDay = (rows) => {
  const days = new Map()
  for (const row of rows || []) {
    const day = String(row?.day || '').slice(0, 10)
    const n = Number(row?.n) || 0
    if (!day || !row?.event) continue
    if (!days.has(day)) days.set(day, { day, ok: 0, failed: 0, events: [] })
    const entry = days.get(day)
    entry.events.push({ event: row.event, label: eventLabel(row.event), n })
    if (isOk(row.event)) entry.ok += n
    else if (isFailed(row.event)) entry.failed += n
  }
  return [...days.values()]
    .map((d) => ({ ...d, events: d.events.sort((a, b) => b.n - a.n) }))
    .sort((a, b) => (a.day < b.day ? 1 : -1))
}

const ACTION_LABELS = { approve: 'อนุมัติ', revert: 'ย้อนกลับ' }
export const actionLabel = (action) => ACTION_LABELS[action] || String(action || '')

/** เวลาแบบ พ.ศ. — ค่าที่อ่านไม่ออกคืนขีดกลาง ไม่ใช่ "Invalid Date" */
export const formatThaiDateTime = (iso) => {
  const d = new Date(iso)
  if (!iso || Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })
}
