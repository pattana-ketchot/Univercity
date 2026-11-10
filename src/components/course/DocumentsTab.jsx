import { FileText } from 'lucide-react'
import SectionCard from './SectionCard'
import EmptyState from './EmptyState'
import { hasText } from '../../lib/courseDetail'

/** แท็บ "เอกสารหลักสูตร" — รายการที่ไม่มีลิงก์ยังแสดงชื่อไว้ แต่กดไม่ได้ */
const DocumentsTab = ({ documents }) => {
  if (documents.length === 0) {
    return <EmptyState icon={FileText} text="ยังไม่มีเอกสารหลักสูตรสำหรับสาขานี้" />
  }

  return (
    <SectionCard icon={FileText} title="เอกสารหลักสูตร">
      <div className="space-y-3">
        {documents.map((doc, index) => {
          const content = (
            <>
              <FileText className="h-5 w-5 flex-shrink-0 text-pnru" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-900">{doc.name}</p>
                {(hasText(doc.type) || hasText(doc.size)) && (
                  <p className="text-xs text-gray-500">
                    {[doc.type, doc.size].filter(hasText).join(' • ')}
                  </p>
                )}
              </div>
            </>
          )

          return doc.url ? (
            <a
              key={index}
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-lg border border-gray-200 p-4 transition-colors hover:border-pnru hover:bg-[#E8F5F1]"
            >
              {content}
            </a>
          ) : (
            <div key={index} className="flex items-center gap-3 rounded-lg border border-gray-200 p-4">
              {content}
            </div>
          )
        })}
      </div>
    </SectionCard>
  )
}

export default DocumentsTab
