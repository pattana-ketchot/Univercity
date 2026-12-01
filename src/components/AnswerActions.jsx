import { Link } from 'react-router-dom'
import { FileText, GraduationCap, Globe, Building2, ExternalLink } from 'lucide-react'
import { FACULTY_URL, resolveProgramme } from '../data/programmeLinks'
import { isFacultyUrl, webSourceLabel } from '../lib/answerSources'

// ปุ่ม "ข้อมูลเพิ่มเติม" ใต้คำตอบ AI — พาไปดูเอกสารต้นฉบับและข้อมูลสาขาต่อ
//
// กติกาที่ห้ามหลุด
// ---------------
// แสดงเฉพาะปุ่มที่มีข้อมูลจริงเท่านั้น
//   - ปุ่มเอกสาร ขึ้นเมื่อหลังบ้านส่ง document id ที่ยืนยันแล้วมาเท่านั้น
//   - ปุ่มหน้าเว็บต้นทาง (ข่าวของคณะ) ขึ้นเมื่อหลังบ้านส่ง URL ของเว็บคณะมาในรายการชนิด web เท่านั้น
//   - ปุ่มสาขาและเว็บไซต์สาขา ขึ้นเมื่อ resolve ชื่อหลักสูตรเป็นสาขาใน Supabase ได้เท่านั้น
//   - resolve ไม่ได้ = ไม่แสดง ไม่เดา ไม่เอาชื่อจากข้อความที่ AI ตอบมาใช้
// ถามเรื่องทั่วไปที่ไม่มีที่มา จะไม่มีปุ่มไหนขึ้นเลย และไม่แสดงกล่องนี้

const BASE =
  'inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors'

// เปิดที่หน้าที่อ้างถึงเลยถ้ารู้เลขหน้า ตัวอ่าน PDF ของเบราว์เซอร์รองรับ #page=
const pdfUrl = (documentId, page) =>
  `/api/documents/${documentId}/pdf${page ? `#page=${page}` : ''}`

// compact = อยู่ในหน้าต่างแชตลอยซึ่งแคบ จึงเรียงปุ่มลงมาแถวเดียวเสมอ ไม่แบ่งคอลัมน์ตามความกว้างจอ
const AnswerActions = ({ source, compact = false }) => {
  // คำตอบที่อ้างหลายฉบับส่ง sources มาทั้งรายการ ส่วนคำตอบฉบับเดียวยังใช้ค่าเดิม
  // รวมเป็นรายการเดียวกันตรงนี้ เพื่อให้ส่วนที่วาดปุ่มไม่ต้องรู้ว่ามาจากทางไหน
  //
  // ก่อนหน้านี้คำตอบที่อ้างสองฉบับไม่มีปุ่มเลยสักปุ่ม ทั้งที่ที่มาอยู่ในข้อความคำตอบครบ
  const listed = Array.isArray(source?.sources) ? source.sources : []
  const documents = listed.length
    ? listed.map((s) => ({
        id: String(s.id),
        page: Number.isInteger(s.page) && s.page > 0 ? s.page : null,
        title: s.file || '',
        programme: s.programme || ''
      }))
    : (source?.documentId
        ? [{
            id: source.documentId,
            page: source.page || null,
            title: source.title || '',
            programme: source.programme || ''
          }]
        : [])

  // ปุ่มสาขาใช้ชื่อหลักสูตรของฉบับแรก — ทุกฉบับที่อ้างถึงเป็นสาขาเดียวกัน ต่างกันแค่ปีที่ปรับปรุง
  const programme = resolveProgramme(source?.programme || documents[0]?.programme)

  // ที่มาชนิดหน้าเว็บ (ข่าวของคณะ) — แยกจาก documents เพราะไม่มีรหัสเอกสาร เปิดเป็นลิงก์ออกนอก
  // ตรวจ URL ซ้ำตรงนี้เพราะค่านี้กลายเป็น href โดยตรง
  const webSources = (Array.isArray(source?.webSources) ? source.webSources : [])
    .filter((w) => w && isFacultyUrl(w.url))

  // ไม่มีอะไรยืนยันได้เลยก็ไม่ต้องขึ้นกล่อง — เว็บไซต์คณะอย่างเดียวไม่คุ้มที่จะรบกวนสายตา
  if (documents.length === 0 && webSources.length === 0 && !programme) return null

  return (
    <div className="mt-3 border-t border-gray-200 pt-3">
      <p className="mb-2 text-xs font-semibold text-gray-500">ข้อมูลเพิ่มเติม</p>

      {/* มือถือเรียงลงมาทีละปุ่ม พอมีที่ค่อยแบ่งคอลัมน์ ปุ่มยืดเต็มช่องเพื่อให้ขอบตรงกัน */}
      <div className={compact ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4'}>
        {documents.map((doc) => (
          <a
            key={`${doc.id}-${doc.page || 0}`}
            href={pdfUrl(doc.id, doc.page)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${BASE} border-pnru/30 bg-[#E8F5F1] text-pnru hover:bg-[#d9ece5]`}
          >
            <FileText className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            {/* min-w-0 + break-words กันชื่อไฟล์ยาวดันกล่องจนจอเลื่อนซ้ายขวา */}
            <span className="min-w-0 break-words text-left">
              ดูเอกสารหลักสูตร
              {doc.title && (
                <span className="block text-xs font-normal text-pnru/70">
                  {doc.title}
                  {doc.page ? ` · หน้า ${doc.page}` : ''}
                </span>
              )}
            </span>
          </a>
        ))}

        {webSources.map((web) => (
          <a
            key={web.url}
            href={web.url}
            target="_blank"
            rel="noopener noreferrer"
            title={web.title || undefined}
            className={`${BASE} border-pnru/30 bg-[#E8F5F1] text-pnru hover:bg-[#d9ece5]`}
          >
            <ExternalLink className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words text-left">
              {webSourceLabel(web.title)}
              <span className="block text-xs font-normal text-pnru/70">
                เว็บไซต์คณะ
                {web.publishedText ? ` · เผยแพร่ ${web.publishedText}` : ''}
              </span>
            </span>
          </a>
        ))}

        {programme && (
          <Link
            to={`/courses/${programme.courseId}`}
            className={`${BASE} border-gray-200 bg-white text-gray-700 hover:border-pnru hover:text-pnru`}
          >
            <GraduationCap className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words text-left">
              ดูรายละเอียดสาขา
              <span className="block text-xs font-normal text-gray-500">{programme.courseTitle}</span>
            </span>
          </Link>
        )}

        {programme && (
          <a
            href={programme.pnruUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${BASE} border-gray-200 bg-white text-gray-700 hover:border-pnru hover:text-pnru`}
          >
            <Globe className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words text-left">เว็บไซต์สาขา PNRU</span>
          </a>
        )}

        <a
          href={FACULTY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`${BASE} border-gray-200 bg-white text-gray-700 hover:border-pnru hover:text-pnru`}
        >
          <Building2 className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words text-left">เว็บไซต์คณะ</span>
        </a>
      </div>
    </div>
  )
}

export default AnswerActions
