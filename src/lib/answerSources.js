// ที่มาของคำตอบที่หลังบ้านส่งต่อท้ายสตรีม — ส่วนที่ไม่มี React จึงทดสอบได้ตรง ๆ
//
// ทำไมที่มาต้องมาท้ายสตรีม ไม่ใช่ header
// -------------------------------------
// header ของคำตอบออกไปพร้อมไบต์แรก แต่หลังบ้านรู้ว่า "หน้าไหนรองรับคำตอบ" ก็ต่อเมื่อ
// โมเดลเขียนจบแล้ว คำตอบที่มาจากการค้นเอกสารจึงไม่เคยมี header ที่มาเลย ผลคือ
// บรรทัด "ที่มา: cs61.pdf หน้า 129" อยู่ในข้อความ แต่ไม่มีปุ่มให้กดเปิดเอกสาร
// (เจอบนเว็บจริงเมื่อ 11 พ.ย. 2569)
//
// หลังบ้านจึงส่งรายการเดียวกันนั้นต่อท้ายสตรีมเมื่อหน้าเว็บขอมา (`want_sources`)
// ไฟล์นี้ตัดส่วนนั้นออกก่อนแสดง แล้วแปลงเป็นรูปที่ AnswerActions ใช้ทำปุ่มได้
//
// **ไม่อ่านชื่อไฟล์จากข้อความที่ AI เขียน** ปุ่มเอกสารขึ้นจากรหัสเอกสารที่หลังบ้าน
// ยืนยันแล้วเท่านั้น ข้อความในคำตอบไม่เคยถูกใช้สร้างที่มา

export const SOURCES_MARK = '<<<SCI_SOURCES:'

/**
 * ตัดท้ายสตรีมออกจากข้อความที่จะแสดง
 *
 * ต้องทนกับกรณีที่ตัวคั่นถูกแบ่งมาหลายก้อน — สตรีมส่งมาทีละชิ้น ชิ้นสุดท้ายอาจได้แค่
 * `<<<SCI_` มาก่อน ถ้าไม่ตัดส่วนที่ "กำลังจะเป็นตัวคั่น" ออกด้วย ผู้ใช้จะเห็นขยะแวบหนึ่ง
 */
export const stripSourcesTrailer = (text) => {
  const raw = String(text ?? '')
  const at = raw.indexOf(SOURCES_MARK)
  if (at >= 0) return raw.slice(0, at).trimEnd()

  // ตัวคั่นมาไม่ครบ — ตัดหางที่เป็นคำนำหน้าของตัวคั่นทิ้งไว้ก่อน
  for (let n = SOURCES_MARK.length - 1; n > 0; n -= 1) {
    const tail = SOURCES_MARK.slice(0, n)
    if (raw.endsWith(tail)) return raw.slice(0, raw.length - n).trimEnd()
  }
  return raw
}

/** ถอด base64 ของ UTF-8 — รูปแบบเดียวกับ header ภาษาไทยที่หลังบ้านส่งอยู่แล้ว */
const decodeUtf8Base64 = (value) => {
  const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
  return new TextDecoder('utf-8').decode(bytes)
}

/** รายการดิบจากท้ายสตรีม — อ่านไม่ออกคืนรายการว่าง ไม่โยนข้อผิดพลาด */
const trailerItems = (text) => {
  const raw = String(text ?? '')
  const at = raw.indexOf(SOURCES_MARK)
  if (at < 0) return []
  const rest = raw.slice(at + SOURCES_MARK.length)
  const end = rest.indexOf('>>>')
  if (end < 0) return []
  try {
    const parsed = JSON.parse(decodeUtf8Base64(rest.slice(0, end)))
    return Array.isArray(parsed?.sources) ? parsed.sources : []
  } catch {
    return []
  }
}

/**
 * อ่านรายการที่มาจากท้ายสตรีม — คืนรูปเดียวกับ header X-Sources ที่ AnswerActions ใช้อยู่
 *
 * อ่านไม่ออกก็คืนรายการว่าง ไม่โยนข้อผิดพลาด เพราะที่มาเป็นของเสริมของคำตอบ
 * ถ้าทำให้หน้าแชตพังก็ไม่คุ้มกันเลย
 */
export const parseSourcesTrailer = (text) =>
  // ต้องมีรหัสเอกสารเท่านั้นจึงจะเอาไปทำปุ่มได้ — ไม่มีรหัส = เปิดไม่ได้ = ไม่ใช่ที่มา
  // รายการชนิดหน้าเว็บไม่มีวันเป็นปุ่มเอกสาร แม้จะมีช่อง id หลุดมา (ดู parseWebSourcesTrailer)
  trailerItems(text)
    .filter((s) => s && s.type !== 'web' && typeof s.id === 'string' && s.id.trim() !== '')
    .map((s) => ({
      id: s.id,
      page: Number.isInteger(s.page) && s.page > 0 ? s.page : null,
      file: typeof s.file === 'string' ? s.file : '',
      programme: typeof s.programme === 'string' ? s.programme : '',
      // ที่อยู่ต้นทางของ "ไฟล์" ไม่ใช่แหล่งของเนื้อหาที่ตอบ — เก็บไว้เป็นข้อมูลประกอบ
      // ห้ามเอาไปแสดงแทนปุ่มเอกสาร (ดูรายงาน ANSWER_SOURCE_DOCUMENT_WEB_REVIEW)
      originUrl: typeof s.origin_url === 'string' ? s.origin_url : '',
      originPageUrl: typeof s.origin_page_url === 'string' ? s.origin_page_url : ''
    }))

// ที่มาชนิดหน้าเว็บเปิดได้เฉพาะหน้าของเว็บคณะ — มี / ปิดท้ายกันโฮสต์อย่าง sci.pnru.ac.th.evil.example
// หลังบ้านกรองด่านเดียวกันนี้มาแล้ว (web_compat._trailer_items) ตรวจซ้ำเพราะค่านี้กลายเป็น href
export const FACULTY_SITE_PREFIX = 'https://sci.pnru.ac.th/'

export const isFacultyUrl = (url) => typeof url === 'string' && url.startsWith(FACULTY_SITE_PREFIX)

/**
 * อ่านที่มาชนิดหน้าเว็บ (ข่าวของคณะ) จากท้ายสตรีม — แยกรายการจากเอกสารโดยเจตนา
 *
 * รายการชนิดนี้ **ไม่มีรหัสเอกสาร** ถ้าปนไปกับรายการเอกสารจะกลายเป็นลิงก์เปิด PDF ที่เปิดไม่ได้
 * URL มาจากแถวในฐานข้อมูลของหลังบ้าน ไม่ใช่จากข้อความที่ AI เขียน
 */
export const parseWebSourcesTrailer = (text) =>
  trailerItems(text)
    .filter((s) => s && s.type === 'web' && isFacultyUrl(s.url))
    .map((s) => ({
      url: s.url,
      title: typeof s.title === 'string' ? s.title : '',
      publishedText: typeof s.published_text === 'string' ? s.published_text : ''
    }))

/** ข้อความบนปุ่มของที่มาชนิดหน้าเว็บ — ชื่อข่าวยาวได้มาก จึงตัดให้พอดีปุ่ม */
export const webSourceLabel = (title, max = 60) => {
  const clean = String(title ?? '').trim()
  if (!clean) return 'ดูหน้าเว็บต้นทาง'
  return clean.length > max ? `${clean.slice(0, max).trimEnd()}…` : clean
}

/**
 * รวมที่มาที่ได้จาก header (คำตอบจากฐานข้อมูลหลักสูตร) กับที่ได้จากท้ายสตรีม
 * (คำตอบจากการค้นเอกสาร) ให้เหลือชุดเดียวที่ AnswerActions ใช้
 *
 * ท้ายสตรีมมาทีหลังและเป็นผลของการคัดหน้าที่รองรับคำตอบจริง จึงชนะเมื่อมีทั้งสองทาง
 * ที่มาชนิดหน้าเว็บอยู่ในช่อง webSources แยกจาก sources ซึ่งเป็นของปุ่มเอกสารเท่านั้น
 */
export const mergeAnswerSources = (headerSource, trailerSources, webSources) => {
  const listed = Array.isArray(trailerSources) ? trailerSources : []
  const web = Array.isArray(webSources) ? webSources : []
  if (listed.length === 0 && web.length === 0) return headerSource
  return {
    ...(headerSource || {}),
    ...(listed.length > 0
      ? {
          sources: listed.map((s) => ({
            id: s.id,
            page: s.page,
            file: s.file,
            programme: s.programme
          })),
          // เก็บรายการเต็ม (รวมที่อยู่ต้นทางของไฟล์) ไว้ให้ส่วนอื่นใช้ต่อได้โดยไม่กระทบปุ่ม
          sourceDetails: listed
        }
      : {}),
    ...(web.length > 0 ? { webSources: web } : {})
  }
}
