// ตรรกะล้วนของหน้าอ่านคะแนนคำตอบ — ไม่มี React จึงทดสอบได้โดยไม่ต้อง render
//
// แยกออกมาเพราะสามอย่างนี้คือจุดที่ "แสดงผิดแล้วคนอ่านตัดสินใจผิด" ไม่ใช่เรื่องการวาดจอ
//   - สัดส่วนที่ยังไม่มีข้อมูล ต้องเป็นขีดกลาง ไม่ใช่ 0% (0% แปลว่าแย่ที่สุด คนละเรื่องกัน)
//   - วันที่ต้องเป็น พ.ศ. แบบเดียวกับหน้าอื่นของระบบ
//   - บรรทัดสรุปต้องบอกช่วงเวลาเสมอ ไม่งั้นตัวเลขลอยไม่มีบริบท

const TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

/**
 * สัดส่วน 0–1 เป็นข้อความเปอร์เซ็นต์
 *
 * null/undefined = ยังไม่มีใครกดในกลุ่มนั้น -> ขีดกลาง ห้ามแสดง 0%
 */
export const percentText = (rate) => {
  if (rate === null || rate === undefined || Number.isNaN(Number(rate))) return '—'
  return `${Math.round(Number(rate) * 100)}%`
}

/** '2026-11-10' -> '10 พ.ย. 2569' (ค่าที่อ่านไม่ออกคืนตามเดิม ไม่ใช่ Invalid Date) */
export const formatFeedbackDay = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''))
  if (!m) return String(iso || '—')
  const [, y, mo, d] = m
  const month = TH_MONTHS[Number(mo) - 1]
  if (!month) return String(iso)
  return `${Number(d)} ${month} ${Number(y) + 543}`
}

/**
 * เหตุผลที่ผู้ใช้เลือก พร้อมสัดส่วนของแต่ละข้อ
 *
 * ตัวหารคือ "จำนวนครั้งที่เลือกเหตุผล" (`answered`) ไม่ใช่จำนวนครั้งที่กดว่าไม่ช่วย
 * เพราะการเลือกเหตุผลไม่บังคับ ถ้าใช้ยอดไม่ช่วยเป็นตัวหาร ทุกข้อจะดูน้อยกว่าความจริง
 * และผลรวมจะไม่เป็น 100% ซึ่งอ่านแล้วสับสนโดยไม่จำเป็น
 */
export const reasonRows = (reasons, labelOf) => {
  const answered = reasons?.answered ?? 0
  const items = Array.isArray(reasons?.items) ? reasons.items : []
  return items
    .filter((item) => (item?.n ?? 0) > 0)
    .map((item) => ({
      key: item.key,
      label: labelOf ? labelOf(item.key) : item.key,
      n: item.n,
      share: answered ? item.n / answered : null
    }))
}

/** บรรทัดสรุปใต้ตาราง — บอกจำนวนครั้งและช่วงเวลาเสมอ */
export const summaryLine = (report) => {
  const all = report?.total?.all ?? 0
  const days = report?.days ?? 0
  const activeDays = Array.isArray(report?.daily) ? report.daily.length : 0
  return `กดทั้งหมด ${all} ครั้ง ใน ${activeDays} วันที่มีการกด จากช่วง ${days} วันล่าสุด`
}
