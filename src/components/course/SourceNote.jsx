import { Info } from 'lucide-react'
import { buildNoteLinks, hasText } from '../../lib/courseDetail'

/**
 * ที่มาของคุณสมบัติผู้สมัคร
 *
 * คุณสมบัติที่รับสมัครเปลี่ยนได้ทุกปีการศึกษา คนอ่านต้องเห็นว่าข้อความชุดนี้มาจากไหน
 * และตรวจไว้เมื่อไร ไม่งั้นอ่านปีถัดไปก็ไม่รู้ว่ายังใช้ได้อยู่หรือเปล่า
 * แสดงวันที่ตรวจเฉพาะเมื่อผู้ดูแลบันทึกไว้ — ไม่เติมให้เองถ้าไม่มีข้อมูล
 */
const SourceNote = ({ detail }) => {
  const sourceCheckedAt = hasText(detail.source_checked_at)
    ? String(detail.source_checked_at).trim()
    : ''
  const qualificationsNote = hasText(detail.qualifications_note)
    ? String(detail.qualifications_note).trim()
    : ''
  const noteLinks = buildNoteLinks(detail)

  return (
    <div className="mt-4 max-w-2xl border-t border-gray-100 pt-3 text-xs leading-relaxed text-gray-500">
      {qualificationsNote && (
        <p className="mb-2 flex items-start gap-1.5 text-gray-600">
          <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
          <span>{qualificationsNote}</span>
        </p>
      )}
      <p>
        {noteLinks.map((link, index) => (
          <span key={link.label}>
            {index > 0 && ' · '}
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-pnru"
            >
              {link.label}
            </a>
          </span>
        ))}
        {sourceCheckedAt && ` · ตรวจข้อมูลเมื่อ ${sourceCheckedAt}`}
      </p>
      <p className="mt-1">
        เงื่อนไขการรับสมัครอาจเปลี่ยนตามประกาศของมหาวิทยาลัยในแต่ละปีการศึกษา
      </p>
    </div>
  )
}

export default SourceNote
