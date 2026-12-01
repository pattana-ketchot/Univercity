// ปุ่มให้คะแนนคำตอบของหน้าแชต — ส่วนที่ไม่มี React จึงทดสอบได้โดยไม่ต้อง render
//
// สิ่งที่ส่งขึ้นหลังบ้านมีแค่สองอย่าง: "ช่วยได้หรือไม่ช่วย" และ "คำตอบนั้นอ้างเอกสารไหม"
// **ไม่ส่งคำถาม ไม่ส่งคำตอบ ไม่ส่งตัวระบุผู้ใช้** — หลักเดียวกับตัวนับของหลังบ้าน
// (db/migrations/008_llm_usage_counter.sql) ที่ตั้งใจไม่เก็บข้อมูลส่วนบุคคลเลย
//
// ที่แยก "อ้างเอกสาร/ไม่อ้าง" ออกมาด้วย เพราะคำถามที่ตอบได้จากเอกสารกับคำถามทั่วไป
// เป็นงานคนละแบบ ถ้านับรวมกันจะไม่รู้ว่าคำตอบที่ไม่มีที่มาถูกกดว่าไม่ช่วยบ่อยกว่าหรือไม่
// ซึ่งเป็นตัวเลขที่ชี้ได้ว่าควรเติมเอกสารเข้าคลังความรู้หรือควรแก้คำตอบ
//
// ถ้าวันหนึ่งอยากอ่าน "คำถามที่ถูกกดว่าไม่ช่วย" เป็นข้อความจริง ต้องเป็นงานรอบใหม่
// ที่คิดเรื่องการแจ้งผู้ใช้ อายุของข้อมูล และหน้าให้ผู้ดูแลอ่านไปพร้อมกัน

const ENDPOINT = '/api/site/answer-feedback'

/**
 * เหตุผลสำเร็จรูปที่ผู้ใช้เลือกได้หลังกดว่า "ไม่ช่วย"
 *
 * เป็นชุดปิดโดยตั้งใจ ไม่มีช่องพิมพ์อิสระในรอบนี้ — พอเก็บข้อความที่ผู้ใช้พิมพ์
 * ระบบจะกลายเป็นที่เก็บข้อมูลของคนอื่นทันที (ต้องมีอายุข้อมูล ต้องมีคนอ่านจริง
 * ต้องตัดสินใจว่าใครมีสิทธิ์อ่าน) ซึ่งยังไม่มีหลักฐานว่าจำเป็น
 *
 * ถ้าวันหนึ่ง "อื่น ๆ" ถูกเลือกเยอะผิดสังเกต แปลว่าสี่ข้อแรกไม่พอ ค่อยเพิ่มช่องพิมพ์
 * ตอนนั้นจะรู้ด้วยว่าควรถามอะไร แทนที่จะเดาเอาตอนนี้
 *
 * แต่ละเหตุผลนำไปสู่คนละการแก้ จึงไม่รวมเป็นข้อเดียว
 *   off_topic  -> ปัญหาการเข้าใจคำถาม
 *   wrong      -> ข้อมูลในคลังผิดหรือเก่า
 *   no_source  -> คลังความรู้ไม่มีเรื่องนั้น
 *   unclear    -> วิธีเรียบเรียงคำตอบ
 */
export const FEEDBACK_REASONS = [
  { key: 'off_topic', label: 'ไม่ตรงคำถาม' },
  { key: 'wrong', label: 'ข้อมูลไม่ถูกต้อง' },
  { key: 'no_source', label: 'ไม่มีที่มาอ้างอิง' },
  { key: 'unclear', label: 'อ่านไม่เข้าใจ' },
  { key: 'other', label: 'อื่น ๆ' }
]

const REASON_KEYS = FEEDBACK_REASONS.map((r) => r.key)

export const isReasonKey = (key) => REASON_KEYS.includes(key)

/**
 * คำตอบใบนี้อ้างเอกสารจริงไหม
 *
 * ใช้เกณฑ์เดียวกับ components/AnswerActions ที่ตัดสินว่าจะขึ้นปุ่มเอกสารหรือไม่
 * คือต้องมี id ของเอกสารที่หลังบ้านยืนยันมาแล้ว ไม่ใช่เดาจากข้อความที่ AI ตอบ
 *
 * ที่มาชนิดหน้าเว็บ (ข่าวของคณะ) นับด้วย — ต้องมี url ที่หลังบ้านส่งมาในช่อง webSources
 */
export const hasCitation = (source) => {
  const listed = Array.isArray(source?.sources) ? source.sources.filter((s) => s && s.id) : []
  const web = Array.isArray(source?.webSources)
    ? source.webSources.filter((w) => w && typeof w.url === 'string' && w.url !== '')
    : []
  return listed.length > 0 || web.length > 0 || Boolean(source?.documentId)
}

/**
 * ก้อนข้อมูลที่จะส่งขึ้นหลังบ้าน — แยกออกมาเพื่อให้ทดสอบได้ว่าไม่มีอะไรเกินนี้หลุดไป
 *
 * ส่งเหตุผลมาด้วยเมื่อผู้ใช้เลือกเหตุผลหลังกดว่าไม่ช่วย · หลังบ้านจะนับเฉพาะเหตุผล
 * ในคำขอนั้น ไม่นับ "ไม่ช่วย" ซ้ำอีกครั้ง (การกดหนึ่งครั้งต้องนับครั้งเดียว)
 * คีย์ที่ไม่รู้จักถูกตัดทิ้งตรงนี้เลย ไม่ปล่อยให้ไปถึงหลังบ้าน
 */
export const feedbackPayload = (source, helpful, reason, question) => ({
  helpful: Boolean(helpful),
  cited: hasCitation(source),
  ...(isReasonKey(reason) ? { reason } : {}),
  ...(missedQuestion(helpful, reason, question) ? { question: missedQuestion(helpful, reason, question) } : {})
})

/**
 * คำถามที่จะส่งไปเก็บ — ส่งเฉพาะตอนกดว่าไม่ช่วยครั้งแรก (ไม่ใช่คำขอเลือกเหตุผล)
 * เพื่อให้ผู้ดูแลรู้ว่าระบบพลาดเรื่องอะไร · กดว่าช่วยได้ไม่ส่งคำถามเลย
 */
export const missedQuestion = (helpful, reason, question) => {
  if (helpful || isReasonKey(reason) || typeof question !== 'string') return ''
  return question.trim().slice(0, 500)
}

/**
 * ส่งคะแนนขึ้นหลังบ้าน — **กลืนข้อผิดพลาดทั้งหมดโดยเจตนา**
 *
 * ปุ่มนี้เป็นของแถมของหน้าแชต ถ้าส่งไม่สำเร็จ (เน็ตหลุด หลังบ้านยังไม่มีเส้นทางนี้
 * หรือชนเพดานการเรียก) ผู้ใช้ไม่ควรเห็นข้อผิดพลาดอะไรเลย และห้ามทำให้หน้าแชตพัง
 *
 * คืนค่าเป็น true/false ไว้ให้ชุดทดสอบตรวจ ไม่ได้เอาไปแสดงบนหน้าจอ — หน้าจอขึ้น
 * คำขอบคุณทันทีที่กด ไม่รอผลจากเซิร์ฟเวอร์ เพราะการรอไม่ได้ช่วยให้ผู้ใช้ตัดสินใจอะไรต่อ
 */
export const sendAnswerFeedback = async (source, helpful, reason, fetchImpl, question) => {
  const send = fetchImpl || (typeof fetch === 'function' ? fetch : null)
  if (!send) return false
  try {
    const res = await send(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(feedbackPayload(source, helpful, reason, question))
    })
    return Boolean(res && res.ok)
  } catch {
    return false
  }
}
