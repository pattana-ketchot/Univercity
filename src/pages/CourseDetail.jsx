import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { BookOpen, Clock, FileText, GraduationCap, Users } from 'lucide-react'
import { useCourseDetail } from '../hooks/useCourseDetail'
import { applyUrlFor } from '../lib/applyUrl'
import { buildSidebarRows, withFacts } from '../lib/courseDetail'
import ApplyBox from '../components/course/ApplyBox'
import DetailsTab from '../components/course/DetailsTab'
import DocumentsTab from '../components/course/DocumentsTab'
import FacultyTab from '../components/course/FacultyTab'
import ImportantInfoBox from '../components/course/ImportantInfoBox'

/* --- แท็บมีสามอันเสมอ ตามสเปค --- */
const TABS = [
  { id: 'details', label: 'รายละเอียดหลักสูตร', icon: BookOpen },
  { id: 'documents', label: 'เอกสารหลักสูตร', icon: FileText },
  { id: 'faculty', label: 'คณาจารย์', icon: Users }
]

const asList = (value) => (Array.isArray(value) ? value : [])

/**
 * หน้ารายละเอียดหลักสูตรหนึ่งสาขา
 *
 * ไฟล์นี้ทำสามอย่าง: จัดวางหัวหน้า แถบข้าง และแท็บ · เนื้อของแต่ละแท็บอยู่ใน
 * components/course/ ส่วนการอ่านข้อมูลอยู่ใน hooks/useCourseDetail และการตัดสินว่า
 * จะแสดงค่าไหนอยู่ใน lib/courseDetail
 */
const CourseDetail = () => {
  const { id } = useParams()
  const { course, facts, loading, notFound } = useCourseDetail(id)
  const [activeTab, setActiveTab] = useState('details')

  // เปลี่ยนสาขาแล้วต้องกลับมาที่แท็บแรกเสมอ ไม่ใช่ค้างอยู่แท็บเดิมของสาขาก่อนหน้า
  useEffect(() => { if (course) setActiveTab('details') }, [course])

  /* บนจอแคบแถบแท็บกว้างเกินที่มี แท็บท้าย ๆ เลยถูกตัดหายโดยไม่มีอะไรบอก
     จับสถานะการเลื่อนไว้ เพื่อโชว์เงาจาง ๆ ที่ขอบด้านที่ยังมีแท็บเหลืออยู่
     ต้องประกาศ hook ไว้เหนือ early return ทุกอัน ไม่งั้นลำดับ hook จะไม่เท่ากันทุกรอบ render */
  const tabsRef = useRef(null)
  const [tabsOverflow, setTabsOverflow] = useState({ left: false, right: false })

  const syncTabsOverflow = useCallback(() => {
    const el = tabsRef.current
    if (!el) return
    setTabsOverflow({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    })
  }, [])

  useEffect(() => {
    syncTabsOverflow()
    window.addEventListener('resize', syncTabsOverflow)
    return () => window.removeEventListener('resize', syncTabsOverflow)
  }, [syncTabsOverflow, course])

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-white text-gray-500">กำลังโหลด...</div>
  }

  if (notFound || !course) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 text-center">
        <GraduationCap className="mb-4 h-16 w-16 text-gray-300" />
        <h1 className="mb-2 text-xl font-semibold text-gray-700">ไม่พบหลักสูตรนี้</h1>
        <Link to="/courses" className="font-medium text-pnru hover:underline">
          กลับไปหน้าหลักสูตรทั้งหมด
        </Link>
      </div>
    )
  }

  // ค่าที่ผู้ดูแลระบบกรอกไว้มาก่อนเสมอ ส่วนช่องที่ยังว่างจึงเติมด้วยข้อมูลจากเอกสารหลักสูตร
  const detail = withFacts(course.detail || {}, facts)
  const careers = asList(course.careers).length > 0 ? course.careers : asList(facts.careers)
  const sidebarRows = buildSidebarRows(detail, asList(detail.important_info))

  /* --- header meta chips --- */
  const headerMeta = [
    detail.duration && { icon: Clock, text: detail.duration },
    detail.type && { icon: GraduationCap, text: detail.type }
  ].filter(Boolean)

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-10">

        {/* ---------- Breadcrumb ---------- */}
        <nav className="mb-5 text-sm text-gray-500 lg:mb-7">
          <Link to="/courses" className="hover:text-pnru">หลักสูตรทั้งหมด</Link>
          <span className="mx-2 text-gray-300">/</span>
          <span className="text-gray-700">{course.title}</span>
        </nav>

        {/* ---------- Course Header ---------- */}
        <div className="pb-6 lg:pb-8">
          <div className="flex flex-col gap-5 sm:flex-row lg:gap-10">
            <div className="mx-auto flex-shrink-0 sm:mx-0">
              <div className="flex h-48 w-48 items-center justify-center rounded-lg border border-gray-200 bg-white p-2 lg:h-64 lg:w-64">
                {course.logo ? (
                  <img
                    src={course.logo}
                    alt={course.title}
                    className="h-full w-full object-contain"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      e.target.nextSibling.style.display = 'block'
                    }}
                  />
                ) : null}
                <GraduationCap
                  className="h-24 w-24 text-gray-300"
                  style={{ display: course.logo ? 'none' : 'block' }}
                />
              </div>
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              {detail.level && (
                <span className="self-start mb-2 inline-flex rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-semibold text-pnru">
                  {detail.level}
                </span>
              )}

              <h1 className="text-xl font-bold leading-snug text-gray-900 sm:text-2xl lg:text-3xl">
                {course.title}
              </h1>

              {course.title_en && (
                <p className="mt-1 text-sm font-medium text-gray-500 lg:text-base">{course.title_en}</p>
              )}

              {course.description && (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-gray-700 lg:text-base">
                  {course.description}
                </p>
              )}

              {headerMeta.length > 0 && (
                <div className="mt-auto flex flex-wrap gap-x-6 gap-y-2 pt-4">
                  {headerMeta.map((meta, index) => {
                    const MetaIcon = meta.icon
                    return (
                      <div key={index} className="flex items-center gap-2 text-gray-600">
                        <MetaIcon className="h-4 w-4 flex-shrink-0 text-pnru" />
                        <span className="text-sm font-medium">{meta.text}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ---------- Body: content + sidebar ---------- */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:mt-8 lg:grid-cols-10 lg:gap-8">

          {/* Sidebar — mobile: ใต้ header ก่อนรายละเอียด / desktop: คอลัมน์ขวา sticky */}
          <aside className="order-1 lg:order-2 lg:col-span-3 lg:-mt-20">
            <div className="lg:sticky lg:top-6">
              <ImportantInfoBox rows={sidebarRows} />
              <ApplyBox applyUrl={applyUrlFor(detail)} />
            </div>
          </aside>

          {/* Main content */}
          <div className="order-2 min-w-0 lg:order-1 lg:col-span-7">

            {/* Tabs */}
            <div className="relative border-b border-gray-200">
              <div
                ref={tabsRef}
                onScroll={syncTabsOverflow}
                className="tab-scroll -mb-px flex gap-1 overflow-x-auto"
              >
                {TABS.map((tab) => {
                  const TabIcon = tab.icon
                  const active = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex flex-shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                        active
                          ? 'border-pnru text-pnru'
                          : 'border-transparent text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      <TabIcon className="h-4 w-4" />
                      {tab.label}
                    </button>
                  )
                })}
              </div>

              {/* เงาบอกว่ายังมีแท็บเลยขอบไปอีก */}
              {tabsOverflow.left && (
                <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white to-transparent" />
              )}
              {tabsOverflow.right && (
                <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent" />
              )}
            </div>

            <div className="mt-6 space-y-6">
              {activeTab === 'details' && (
                <DetailsTab
                  detail={detail}
                  qualifications={asList(detail.qualifications)}
                  admissionConditions={asList(detail.admission_conditions)}
                  highlights={asList(detail.highlights)}
                  careers={careers}
                />
              )}
              {activeTab === 'documents' && <DocumentsTab documents={asList(detail.documents)} />}
              {activeTab === 'faculty' && <FacultyTab faculty={asList(detail.faculty)} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CourseDetail
