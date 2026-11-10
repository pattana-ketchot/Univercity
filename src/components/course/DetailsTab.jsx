import { BookOpen, Briefcase, CalendarClock, CheckCircle2, Sparkles, UserCheck } from 'lucide-react'
import SectionCard from './SectionCard'
import EmptyState from './EmptyState'
import SourceNote from './SourceNote'
import { hasText } from '../../lib/courseDetail'

/** แท็บ "รายละเอียดหลักสูตร" — แต่ละบล็อกขึ้นเฉพาะเมื่อมีข้อมูลจริง */
const DetailsTab = ({ detail, qualifications, admissionConditions, highlights, careers }) => {
  const hasContent = hasText(detail.about) || qualifications.length > 0
    || admissionConditions.length > 0 || highlights.length > 0 || careers.length > 0

  if (!hasContent) {
    return <EmptyState icon={BookOpen} text="ยังไม่มีรายละเอียดหลักสูตรสำหรับสาขานี้" />
  }

  return (
    <>
      {hasText(detail.about) && (
        <SectionCard icon={BookOpen} title="เกี่ยวกับสาขา" bare>
          <p className="max-w-2xl text-sm leading-relaxed text-gray-700 lg:text-base">
            {detail.about}
          </p>
        </SectionCard>
      )}

      {(qualifications.length > 0 || admissionConditions.length > 0) && (
        <SectionCard icon={UserCheck} title="คุณสมบัติผู้สมัคร" bare>
          <div className="max-w-2xl space-y-2">
            {qualifications.map((item, index) => (
              <div key={index} className="flex items-start gap-2 text-sm text-gray-700 lg:text-base">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-pnru" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          {/* เงื่อนไขที่ผูกกับรอบรับสมัคร แยกหัวข้อจากคุณสมบัติทั่วไป
              เพราะส่วนนี้เปลี่ยนทุกรอบ ส่วนบนไม่เปลี่ยน */}
          {admissionConditions.length > 0 && (
            <div className="mt-4 max-w-2xl">
              <h4 className="mb-2 text-sm font-semibold text-gray-800">
                เงื่อนไขตามรอบรับสมัคร
              </h4>
              <div className="space-y-2">
                {admissionConditions.map((item, index) => (
                  <div key={index} className="flex items-start gap-2 text-sm text-gray-700 lg:text-base">
                    <CalendarClock className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <SourceNote detail={detail} />
        </SectionCard>
      )}

      {highlights.length > 0 && (
        <SectionCard icon={Sparkles} title="รายละเอียดหลักสูตร" bare>
          <div className="max-w-2xl space-y-3">
            {highlights.map((item, index) => {
              const title = typeof item === 'string' ? item : item?.title
              const desc = typeof item === 'string' ? null : item?.description
              return (
                <div key={index}>
                  <p className="text-sm leading-relaxed text-gray-700 lg:text-base">{title}</p>
                  {hasText(desc) && (
                    <p className="mt-0.5 text-xs leading-relaxed text-gray-500 lg:text-sm">{desc}</p>
                  )}
                </div>
              )
            })}
          </div>
        </SectionCard>
      )}

      {careers.length > 0 && (
        <SectionCard icon={Briefcase} title="อาชีพหลังจบ" bare>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {careers.map((career, index) => (
              <div key={index} className="flex items-start gap-2 text-sm text-gray-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-pnru" />
                <span>{career}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </>
  )
}

export default DetailsTab
