import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, Loader2, RotateCcw, ArrowRight, AlertTriangle } from 'lucide-react'
import { fetchSiteCourses } from '../lib/siteCourses'
import { forUndergraduateAdvice } from '../lib/courseLevels'
import { getFindMajorAnswers, clearFindMajorAnswers } from '../lib/findMajorAnswers'
import { postJsonWithTimeout } from '../lib/apiRequest'

// ยาวกว่าเพดานของหลังบ้าน (90 วินาที) เล็กน้อย เพื่อให้ข้อความบอกเหตุของหลังบ้าน
// มาถึงผู้ใช้ก่อน ส่วนค่านี้เป็นตาข่ายรองรับกรณีคำขอค้างระหว่างทาง
const REQUEST_TIMEOUT_MS = 100000

const steps = [
  { id: 1, title: 'ข้อมูลพื้นฐาน', status: 'completed' },
  { id: 2, title: 'ความสนใจ', status: 'completed' },
  { id: 3, title: 'ความถนัด', status: 'completed' },
  { id: 4, title: 'เป้าหมายอาชีพ', status: 'completed' },
  { id: 5, title: 'ผลลัพธ์', status: 'current' }
]

// ข้อความอธิบายวิธีทำงานของหน้านี้ — เขียนไว้ตายตัว ไม่ได้มาจากโมเดลและไม่ได้อ้างอิงคำตอบรายคน
const HOW_IT_WORKS =
  'ระบบนำความสนใจและเป้าหมายที่คุณระบุมาเทียบกับข้อมูลการเรียนของแต่ละสาขา เพื่อเสนอทางเลือกให้ศึกษาต่อ'

// บอกตามจริงเมื่อเขียนเหตุผลของสาขานั้นไม่ได้ ดีกว่าข้อความกลาง ๆ ที่อ่านแล้วเหมือนวิเคราะห์รายคน
const NO_REASON =
  'รอบนี้ยังสรุปเหตุผลเฉพาะสาขานี้จากข้อมูลการเรียนที่ตรวจแล้วไม่ได้ ลองเปิดดูรายละเอียดหลักสูตรประกอบ'

/**
 * คำตอบที่นักเรียนเลือกไว้ — ใช้ถ้อยคำของเขาเองทุกตัวอักษร ไม่เติมความสนใจหรือความถนัดใหม่
 *
 * หน้านี้ไม่บอกว่าคำตอบข้อไหนถูกนำไปคิดอะไร เพราะบางข้อใช้เฉพาะตอนเขียนคำอธิบาย
 * การเขียนรวม ๆ ว่า "ใช้ทุกข้อ" จึงไม่ตรงกับสิ่งที่ระบบทำจริง
 */
const answerChips = (detail) => {
  const rows = [...(detail?.answersUsed || []), ...(detail?.answersNotScored || [])]
  const seen = new Set()
  const out = []
  for (const row of rows) {
    for (const value of row?.values || []) {
      const text = String(value || '').trim()
      if (text && !seen.has(text)) {
        seen.add(text)
        out.push(text)
      }
    }
  }
  return out
}

/**
 * เหตุผลสั้น ๆ ของสาขาหนึ่งใบ — 2 ข้อ
 *
 *   ข้อแรก  สิ่งที่สาขานี้สอนหรือเส้นทางอาชีพ มาจากคำอธิบายที่หลังบ้านตรวจกับเอกสารของสาขาแล้ว
 *   ข้อสอง  โยงกลับไปที่สิ่งที่นักเรียนเลือกไว้เอง
 *
 * ไม่มีคำอธิบายที่ผ่านการตรวจ = ไม่เขียนแทนให้ บอกตรง ๆ ว่ารอบนี้สรุปให้ไม่ได้
 */
const whyBullets = (card, chips) => {
  const reason = String(card?.reason || '').trim()
  const grounded = reason && card?.why?.no_evidence !== true && card?.why?.reason_from_model !== false

  // เขียนเหตุผลของสาขานี้ไม่ได้ ก็ไม่พูดต่อว่า "สอดคล้องกับที่คุณเลือก"
  // เพราะยังไม่มีอะไรยืนยันความสอดคล้องนั้น — บอกข้อเดียวตามจริงพอ
  if (!grounded) return [NO_REASON]

  const bullets = [reason]
  if (chips.length > 0) {
    bullets.push(`สอดคล้องกับสิ่งที่คุณเลือกไว้ — ${chips.slice(0, 4).join(' · ')}`)
  }
  return bullets
}

const RecommendationCard = ({ course, card, chips, highlight }) => {
  const navigate = useNavigate()
  if (!course) return null
  const bullets = whyBullets(card, chips)

  return (
    <div className={`rounded-xl border-2 p-5 lg:p-6 ${highlight ? 'border-pnru bg-[#E8F5F1]' : 'border-gray-200 bg-white'}`}>
      <div className="mb-3">
        <h3 className="text-lg lg:text-xl font-bold text-gray-800">{course.title}</h3>
        {course.title_en && <p className="text-sm text-gray-500">{course.title_en}</p>}
      </div>

      <p className="text-sm font-semibold text-gray-800 mb-1.5">ทำไมจึงแนะนำสาขานี้</p>
      <ul className="space-y-1.5 text-sm lg:text-base text-gray-700 leading-relaxed">
        {bullets.map((line, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-pnru" aria-hidden="true" />
            <span className="min-w-0">{line}</span>
          </li>
        ))}
      </ul>

      <button
        onClick={() => navigate(`/courses/${course.id}`)}
        className={`mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium ${highlight ? 'text-pnru' : 'text-gray-600'} hover:underline`}
      >
        ดูรายละเอียดหลักสูตร
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  )
}

const FindMajorResult = () => {
  const navigate = useNavigate()
  const [answers, setAnswers] = useState(null)
  const [courses, setCourses] = useState([])
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const findCourse = (id) => courses.find((c) => c.id === id)
  // คำตอบที่นักเรียนเลือกไว้ ใช้ทั้งบนหัวและในเหตุผลของแต่ละการ์ด
  const chips = answerChips(result?.scoringDetail)

  const runRecommendation = useCallback(async (savedAnswers, coursesData) => {
    setLoading(true)
    setError('')
    setResult(null)

    try {
      setResult(await postJsonWithTimeout(
        '/api/recommend-major',
        { answers: savedAnswers, courses: coursesData },
        REQUEST_TIMEOUT_MS
      ))
    } catch (err) {
      // บอกเหตุที่หลังบ้านให้มา ถ้ามี — มันอธิบายได้ตรงกว่าข้อความกลาง ๆ ของหน้านี้
      // คำตอบแบบสอบถามยังอยู่ใน sessionStorage ปุ่ม "ลองใหม่" จึงใช้ของเดิมได้ทันที
      setError(err.message || 'ขออภัยครับ ระบบ AI ไม่สามารถวิเคราะห์ผลลัพธ์ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const savedAnswers = getFindMajorAnswers()

    if (!savedAnswers.track && (!savedAnswers.interests || savedAnswers.interests.length === 0)) {
      navigate('/find-major')
      return
    }

    setAnswers(savedAnswers)

    const init = async () => {
      let data = []
      try {
        // แบบสอบถามถามสายการเรียนระดับ ม.ปลาย/ปวช. คนที่ตอบคือผู้เลือกปริญญาตรี
        // จึงต้องตัดหลักสูตรบัณฑิตศึกษาออกก่อนส่งให้ AI จัดอันดับ
        // ไม่งั้นนักเรียน ม.6 จะได้คำแนะนำให้เรียนปริญญาโทหรือเอก
        data = forUndergraduateAdvice(await fetchSiteCourses())
      } catch {
        setError('ระบบยังอ่านข้อมูลสาขาวิชาไม่ได้ในขณะนี้')
        setLoading(false)
        return
      }

      if (data.length === 0) {
        setError('ไม่พบข้อมูลสาขาวิชาในระบบ')
        setLoading(false)
        return
      }

      setCourses(data)
      await runRecommendation(savedAnswers, data)
    }

    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleRetry = () => {
    if (answers && courses.length > 0) {
      runRecommendation(answers, courses)
    }
  }

  const handleRestart = () => {
    clearFindMajorAnswers()
    navigate('/find-major')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Sidebar - Steps */}
          <aside className="lg:col-span-3">
            <div className="bg-[#E8F5F1] rounded-xl lg:rounded-2xl p-4 lg:p-6 lg:sticky lg:top-28">
              <h2 className="text-xl lg:text-2xl font-bold text-pnru mb-2">
                ค้นหาสาขาที่เหมาะกับคุณ
              </h2>
              <p className="text-xs lg:text-sm text-gray-600 mb-4 lg:mb-6">
                ตอบแบบสอบถามสั้น ๆ เพื่อค้นหาสาขาที่ใช่สำหรับคุณ
              </p>
              <div className="space-y-3 lg:space-y-4">
                {steps.map((step, index) => (
                  <div key={step.id} className="flex items-start">
                    <div className="flex flex-col items-center mr-3">
                      <div className={`w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center font-medium text-xs lg:text-sm ${
                        step.status === 'completed' || step.status === 'current'
                          ? 'bg-pnru text-white'
                          : 'bg-gray-300 text-gray-600'
                      }`}>
                        {step.status === 'completed' ? '✓' : step.id}
                      </div>
                      {index < steps.length - 1 && (
                        <div className="w-0.5 h-6 lg:h-8 bg-gray-300 my-1"></div>
                      )}
                    </div>
                    <div className="pt-0.5 lg:pt-1">
                      <p className={`text-sm lg:text-base font-medium ${
                        step.status === 'current' ? 'text-pnru' : 'text-gray-700'
                      }`}>
                        {step.title}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="lg:col-span-9 space-y-5 lg:space-y-6">
            <div className="mb-2">
              <h1 className="text-2xl lg:text-3xl font-bold text-pnru mb-1">ผลลัพธ์</h1>
              <p className="text-xs lg:text-sm text-gray-500 mb-3">ขั้นตอนที่ 5 จาก 5</p>
              {/* ตัวเลขข้างแถบถูกตัดออก เพราะอ่านแล้วแยกไม่ออกจากคะแนนความเหมาะสม
                  ความคืบหน้าบอกด้วยแถบและลำดับขั้นด้านซ้ายอยู่แล้ว */}
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div className="bg-pnru h-2 rounded-full" style={{ width: '100%' }}></div>
                </div>
              </div>
            </div>

            {loading && (
              <div className="bg-white rounded-xl border border-gray-200 p-10 flex flex-col items-center justify-center text-center">
                <Loader2 className="w-10 h-10 text-pnru animate-spin mb-4" />
                <h3 className="text-lg font-semibold text-gray-800 mb-1">AI กำลังวิเคราะห์คำตอบของคุณ...</h3>
                <p className="text-sm text-gray-500">SCI Advisor กำลังเทียบคำตอบของคุณกับสาขาที่เปิดสอนทั้งหมด</p>
              </div>
            )}

            {!loading && error && (
              <div className="bg-white rounded-xl border border-red-200 p-8 flex flex-col items-center justify-center text-center">
                <AlertTriangle className="w-10 h-10 text-red-500 mb-3" />
                <p className="text-gray-700 mb-5">{error}</p>
                <div className="flex gap-3">
                  <button
                    onClick={handleRetry}
                    className="bg-pnru text-white px-5 py-2.5 rounded-lg font-medium hover:bg-opacity-90 transition"
                  >
                    ลองอีกครั้ง
                  </button>
                  <button
                    onClick={handleRestart}
                    className="bg-white border-2 border-gray-300 text-gray-700 px-5 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition"
                  >
                    เริ่มทำแบบสอบถามใหม่
                  </button>
                </div>
              </div>
            )}

            {!loading && !error && result && (
              <div className="space-y-5 lg:space-y-6">
                {/* คำอธิบายวิธีทำงาน แทนบล็อกสรุปเดิมที่พูดถึงคะแนนและอันดับ
                    ค่าคะแนน เปอร์เซ็นต์ และที่มาเชิงเทคนิคยังส่งมาจากหลังบ้านครบเหมือนเดิม
                    แต่ไม่แสดงในหน้านี้ เพราะผู้อ่านคือนักเรียนที่กำลังเลือกที่เรียน */}
                <div className="bg-white rounded-xl border border-gray-200 p-5 lg:p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-5 h-5 text-pnru" />
                    <h3 className="font-semibold text-gray-800">ผลจากคำตอบของคุณ</h3>
                  </div>
                  <p className="text-sm lg:text-base text-gray-700 leading-relaxed">{HOW_IT_WORKS}</p>
                  {chips.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-semibold text-gray-500 mb-1.5">สิ่งที่คุณเลือกไว้</p>
                      <div className="flex flex-wrap gap-1.5">
                        {chips.map((chip) => (
                          <span key={chip} className="rounded-full bg-[#E8F5F1] px-3 py-1 text-xs text-gray-700">
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-bold text-gray-800 mb-1">สาขาที่น่าลองศึกษา</h3>
                  <p className="text-sm text-gray-500 mb-3">
                    เรียงตามลำดับที่ระบบเสนอ ลองอ่านประกอบกันทุกสาขาก่อนตัดสินใจ
                  </p>
                  <div className="space-y-4">
                    <RecommendationCard
                      course={findCourse(result.primary.courseId)}
                      card={result.primary}
                      chips={chips}
                      highlight
                    />
                    {result.alternatives?.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {result.alternatives.map((alt) => (
                          <RecommendationCard
                            key={alt.courseId}
                            course={findCourse(alt.courseId)}
                            card={alt}
                            chips={chips}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleRestart}
                    className="inline-flex items-center gap-2 bg-white border-2 border-gray-300 text-gray-700 px-5 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition"
                  >
                    <RotateCcw className="w-4 h-4" />
                    เริ่มทำแบบสอบถามใหม่
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}

export default FindMajorResult
