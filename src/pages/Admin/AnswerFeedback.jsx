import { useCallback, useEffect, useState } from 'react'
import { FileText, Loader2, RefreshCw, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import AdminLayout from '../../components/admin/AdminLayout'
import { apiJson } from '../../lib/apiAuth'
import { FEEDBACK_REASONS } from '../../lib/answerFeedback'
import { formatFeedbackDay, percentText, reasonRows, summaryLine } from '../../lib/answerFeedbackReport'

// หน้าอ่านคะแนนที่ผู้ใช้กดใต้คำตอบของหน้าแชต
//
// ทำไมหน้านี้ต้องเตือนเรื่องการอ่านตัวเลขไว้ด้วย
// --------------------------------------------
// ตัวเลขชุดนี้ถูกอ่านผิดได้ง่ายมาก คนส่วนใหญ่ไม่กดปุ่มเลย ตัวหารจึงไม่ใช่จำนวนคำถาม
// ถ้าไม่เขียนไว้ตรงหน้า คนอ่านจะเอา "ช่วยได้ 80%" ไปใช้เหมือนเป็นคะแนนความแม่นของระบบ
// ซึ่งคนละเรื่องกัน
//
// ช่อง "มีเอกสารอ้าง / ไม่มี" คือส่วนที่ใช้ตัดสินใจได้จริง — ถ้าฝั่งไม่มีเอกสารถูกกดว่า
// ไม่ช่วยมากกว่าอย่างชัดเจน แปลว่าควรเติมเอกสารเข้าคลังความรู้ ไม่ใช่ไปแก้วิธีตอบ

const RANGES = [7, 30, 90]

// ใช้ชื่อเหตุผลชุดเดียวกับที่แสดงในหน้าแชต ไม่ตั้งชื่อใหม่ที่นี่ — ไม่งั้นวันหนึ่ง
// สองที่จะเรียกเหตุผลเดียวกันคนละชื่อ แล้วคุยกันไม่รู้เรื่อง
const reasonLabel = (key) =>
  FEEDBACK_REASONS.find((r) => r.key === key)?.label || key

const Stat = ({ icon: Icon, label, value, hint, tone = 'plain' }) => (
  <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
    <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${
      tone === 'good' ? 'bg-[#E8F5F1] text-pnru' : tone === 'bad' ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-500'
    }`}>
      <Icon className="h-5 w-5" />
    </div>
    <p className="text-2xl font-bold text-gray-900">{value}</p>
    <p className="text-sm text-gray-500">{label}</p>
    {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
  </div>
)

const SplitRow = ({ label, data, note }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 py-3 first:border-t-0">
    <div className="min-w-0">
      <p className="text-sm font-medium text-gray-800">{label}</p>
      {note && <p className="text-xs text-gray-400">{note}</p>}
    </div>
    <div className="flex items-center gap-4 text-sm">
      <span className="text-pnru">ช่วยได้ {data?.up ?? 0}</span>
      <span className="text-red-500">ไม่ช่วย {data?.down ?? 0}</span>
      <span className="w-16 text-right font-semibold text-gray-900">{percentText(data?.helpful_rate)}</span>
    </div>
  </div>
)

const AnswerFeedbackContent = () => {
  const [days, setDays] = useState(30)
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async (window) => {
    setLoading(true)
    setError('')
    try {
      setReport(await apiJson(`/api/site-admin/answer-feedback?days=${window}`))
    } catch (err) {
      // ขึ้นข้อความจริงจากหลังบ้าน ไม่กลืนเป็นหน้าว่าง — หน้าว่างกับ "อ่านไม่ได้" ต่างกันมาก
      setError(err?.message || 'โหลดคะแนนไม่สำเร็จ')
      setReport(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => { load(days) }, [load, days])

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-gray-500">
        <Loader2 className="h-5 w-5 animate-spin" />
        กำลังโหลดคะแนน...
      </div>
    )
  }

  const total = report?.total
  const hasAny = (total?.all ?? 0) > 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl border border-gray-200 bg-white p-1">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setDays(r)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                days === r ? 'bg-pnru text-white' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {r} วัน
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => load(days)}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 hover:border-pnru hover:text-pnru"
        >
          <RefreshCw className="h-4 w-4" />
          โหลดใหม่
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
      )}

      {!error && !hasAny && (
        <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">ยังไม่มีใครกดให้คะแนนในช่วง {report?.days ?? days} วันที่ผ่านมา</p>
          <p className="mt-1 text-xs text-gray-400">ปุ่มอยู่ใต้คำตอบของ SCI Advisor ในหน้าแชต</p>
        </div>
      )}

      {!error && hasAny && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Stat icon={ThumbsUp} tone="good" label="กดว่าช่วยได้" value={total.up} />
            <Stat icon={ThumbsDown} tone="bad" label="กดว่าไม่ช่วย" value={total.down} />
            <Stat
              icon={FileText}
              label="สัดส่วนที่ช่วยได้"
              value={percentText(total.helpful_rate)}
              hint={`จากการกดทั้งหมด ${total.all} ครั้ง`}
            />
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h3 className="mb-1 text-sm font-bold text-gray-900">แยกตามว่าคำตอบมีเอกสารอ้างหรือไม่</h3>
            <p className="mb-3 text-xs text-gray-500">
              ช่องนี้คือช่องที่ใช้ตัดสินใจได้ — ถ้าฝั่ง "ไม่มีเอกสารอ้าง" ถูกกดว่าไม่ช่วยมากกว่าชัดเจน
              แปลว่าควรเติมเอกสารเข้าคลังความรู้ ไม่ใช่ไปแก้วิธีเรียบเรียงคำตอบ
            </p>
            <SplitRow label="คำตอบที่อ้างเอกสาร" data={report.cited} note="ตอบจากเอกสารหลักสูตรที่ยืนยันฉบับได้" />
            <SplitRow label="คำตอบที่ไม่มีเอกสารอ้าง" data={report.uncited} note="ตอบจากความรู้ทั่วไปของโมเดล" />
          </div>

          {(() => {
            const rows = reasonRows(report.reasons, reasonLabel)
            const answered = report.reasons?.answered ?? 0
            return (
              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <h3 className="mb-1 text-sm font-bold text-gray-900">เหตุผลที่กดว่าไม่ช่วย</h3>
                <p className="mb-3 text-xs text-gray-500">
                  เลือกเหตุผลไปแล้ว {answered} ครั้ง จากการกดว่าไม่ช่วย {total.down} ครั้ง ·
                  การเลือกไม่บังคับ ตัวเลขนี้จึงน้อยกว่าเสมอ และเปอร์เซ็นต์คิดจาก {answered} ครั้งที่เลือก
                </p>
                {rows.length === 0 ? (
                  <p className="py-4 text-center text-xs text-gray-400">ยังไม่มีใครเลือกเหตุผลในช่วงนี้</p>
                ) : (
                  <div className="space-y-2">
                    {rows.map((row) => (
                      <div key={row.key} className="flex items-center gap-3">
                        <span className="w-32 flex-shrink-0 text-sm text-gray-700">{row.label}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                          <div className="h-full rounded-full bg-pnru" style={{ width: `${Math.round((row.share || 0) * 100)}%` }} />
                        </div>
                        <span className="w-20 flex-shrink-0 text-right text-sm text-gray-600">
                          {row.n} · {percentText(row.share)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })()}

          <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
            <h3 className="border-b border-gray-100 px-5 py-4 text-sm font-bold text-gray-900">รายวัน</h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500">
                    <th className="px-5 py-2 font-medium">วันที่</th>
                    <th className="px-5 py-2 font-medium">ช่วยได้</th>
                    <th className="px-5 py-2 font-medium">ไม่ช่วย</th>
                    <th className="px-5 py-2 font-medium">มีเอกสารอ้าง</th>
                    <th className="px-5 py-2 font-medium">ไม่มีเอกสาร</th>
                  </tr>
                </thead>
                <tbody>
                  {report.daily.map((d) => (
                    <tr key={d.day} className="border-t border-gray-100">
                      <td className="px-5 py-2 text-gray-700">{formatFeedbackDay(d.day)}</td>
                      <td className="px-5 py-2 text-pnru">{d.up}</td>
                      <td className="px-5 py-2 text-red-500">{d.down}</td>
                      <td className="px-5 py-2 text-gray-500">{d.up_cited} / {d.down_cited}</td>
                      <td className="px-5 py-2 text-gray-500">{d.up_uncited} / {d.down_uncited}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="px-5 py-3 text-xs text-gray-400">สองคอลัมน์ขวาอ่านว่า "ช่วยได้ / ไม่ช่วย"</p>
          </div>
        </>
      )}

      <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5">
        <h3 className="mb-2 text-sm font-bold text-amber-900">อ่านตัวเลขนี้อย่างไรให้ไม่ผิด</h3>
        <ul className="space-y-1 text-xs leading-relaxed text-amber-800">
          <li>• <strong>ไม่ใช่จำนวนคำถาม</strong> — คนส่วนใหญ่ไม่กดปุ่มเลย ตัวหารคือจำนวนครั้งที่มีคนกด</li>
          <li>• <strong>ไม่ใช่ผลโหวตที่กันการปั่น</strong> — มีเพดานกันกดรัว แต่คนเดียวกดจากหลายเครือข่ายได้</li>
          <li>• คำตอบที่ผู้ใช้ปิดหน้าไปเฉย ๆ ไม่ถูกนับทั้งสองทาง</li>
          <li>• ใช้ดู <strong>แนวโน้ม</strong> และเทียบสองแถวข้างบนเท่านั้น ไม่ใช่คะแนนความแม่นของระบบ</li>
        </ul>
      </div>

      {hasAny && <p className="text-center text-xs text-gray-400">{summaryLine(report)}</p>}
    </div>
  )
}

const AnswerFeedbackPage = () => {
  const { user, role, loading, logout } = useAdminAuth({ requireAdmin: true })

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-gray-50 text-gray-500">กำลังตรวจสอบสิทธิ์...</div>
  }

  return (
    <AdminLayout active="answer-feedback" title="คะแนนคำตอบ" user={user} role={role} onLogout={logout}>
      <AnswerFeedbackContent />
    </AdminLayout>
  )
}

export default AnswerFeedbackPage
