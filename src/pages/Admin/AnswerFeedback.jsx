import { useCallback, useEffect, useState } from 'react'
import { Loader2, Percent, RefreshCw, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import AdminLayout from '../../components/admin/AdminLayout'
import { apiJson } from '../../lib/apiAuth'
import { FEEDBACK_REASONS } from '../../lib/answerFeedback'
import MissedQuestions from '../../components/admin/MissedQuestions'
import { formatFeedbackDay, percentText, reasonRows, summaryLine } from '../../lib/answerFeedbackReport'

// หน้าอ่านคะแนนที่ผู้ใช้กดใต้คำตอบของหน้าแชต
//
// หน้านี้ตอบคำถามเดียว: **ผู้ใช้บอกว่าคำตอบช่วยได้หรือไม่ และถ้าไม่ช่วย เพราะอะไร**
// ของอื่นที่ตอบคำถามนั้นไม่ได้ ไม่ต้องอยู่บนหน้านี้
//
// เคยมีกล่อง "แยกตามว่าคำตอบมีเอกสารอ้างหรือไม่" อยู่ตรงกลางหน้า — เอาออกแล้ว
// เพราะ cited/uncited เป็นข้อมูลของระบบ ไม่ใช่คะแนนคุณภาพคำตอบ คนอ่านต้องแปลความ
// อีกชั้นกว่าจะได้คำตอบที่อยากรู้ · ซ้ำร้ายการตัดสินว่า "อ้างเอกสาร" ยึดจาก header
// ที่หลังบ้านส่งมา คำตอบที่บอกที่มาไว้ในตัวข้อความจึงถูกนับเป็น "ไม่มีเอกสารอ้าง"
// ตัวเลขสองแถวนั้นเลยชวนให้สรุปผิดมากกว่าช่วยตัดสินใจ
// (หลังบ้านยังส่งสองช่องนั้นมาเหมือนเดิม รอบนี้แค่ไม่แสดง ไม่ได้แก้วิธีเก็บข้อมูล)
//
// ที่ยังต้องมีกล่องเตือนวิธีอ่าน เพราะตัวหารของสัดส่วนคือ "จำนวนครั้งที่มีคนกด"
// ไม่ใช่จำนวนคำถาม ถ้าไม่เขียนไว้ตรงหน้า คนอ่านจะเอา "ช่วยได้ 80%" ไปใช้เหมือนเป็น
// คะแนนความแม่นของระบบ ซึ่งคนละเรื่องกัน

const RANGES = [7, 30, 90]

// ใช้ชื่อเหตุผลชุดเดียวกับที่แสดงในหน้าแชต ไม่ตั้งชื่อใหม่ที่นี่ — ไม่งั้นวันหนึ่ง
// สองที่จะเรียกเหตุผลเดียวกันคนละชื่อ แล้วคุยกันไม่รู้เรื่อง
const reasonLabel = (key) =>
  FEEDBACK_REASONS.find((r) => r.key === key)?.label || key

/**
 * แถวเหตุผลที่จะวาด — ของที่มีคนเลือกเรียงมากไปน้อยก่อน แล้วต่อท้ายด้วยข้อที่ยังเป็นศูนย์
 *
 * แสดงครบทั้งห้าข้อเสมอ เพราะ "ไม่มีใครเลือกข้อนี้เลย" เป็นข้อมูลพอ ๆ กับข้อที่ถูกเลือกเยอะ
 * ถ้าซ่อนข้อที่เป็นศูนย์ คนอ่านจะไม่รู้ว่าระบบถามตัวเลือกไหนไปบ้าง
 */
const buildReasonRows = (reasons) => {
  const chosen = reasonRows(reasons, reasonLabel)
  const seen = new Set(chosen.map((r) => r.key))
  const rest = FEEDBACK_REASONS
    .filter((r) => !seen.has(r.key))
    .map((r) => ({ key: r.key, label: r.label, n: 0, share: 0 }))
  return [...chosen, ...rest]
}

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
          <p className="mt-1 text-xs text-gray-400">ปุ่มอยู่ใต้คำตอบของ A.I.D.A. ในหน้าแชต</p>
        </div>
      )}

      {!error && hasAny && (
        <>
          {/* ภาพรวม — สามตัวเลขที่ตอบว่า "ผู้ใช้คิดยังไงกับคำตอบ" */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Stat icon={ThumbsUp} tone="good" label="กดว่าช่วยได้" value={total.up} />
            <Stat icon={ThumbsDown} tone="bad" label="กดว่าไม่ช่วย" value={total.down} />
            <Stat
              icon={Percent}
              label="สัดส่วนที่ช่วยได้"
              value={percentText(total.helpful_rate)}
              hint={`จากการกดทั้งหมด ${total.all} ครั้ง`}
            />
          </div>

          {/* ใจกลางของหน้า — ไม่พอใจเพราะอะไร */}
          {(() => {
            const rows = buildReasonRows(report.reasons)
            const answered = report.reasons?.answered ?? 0
            const top = rows[0]
            return (
              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm lg:p-6">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-bold text-gray-900">ผู้ใช้บอกว่าไม่ช่วยเพราะอะไร</h2>
                  <p className="text-xs text-gray-400">
                    เลือกเหตุผล {answered} ครั้ง จากที่กดว่าไม่ช่วย {total.down} ครั้ง
                  </p>
                </div>

                {answered === 0 ? (
                  <p className="py-6 text-center text-sm text-gray-400">
                    ยังไม่มีใครเลือกเหตุผลในช่วงนี้
                  </p>
                ) : (
                  <>
                    <p className="mb-4 text-sm text-gray-700">
                      เหตุผลที่ถูกเลือกมากที่สุดคือ <strong className="text-gray-900">{top.label}</strong>
                      {' '}({top.n} ครั้ง · {percentText(top.share)} ของที่เลือกเหตุผล)
                    </p>
                    <div className="space-y-3">
                      {rows.map((row) => (
                        <div key={row.key} className="flex items-center gap-3">
                          <span className={`w-28 flex-shrink-0 text-sm sm:w-36 ${row.n > 0 ? 'text-gray-800' : 'text-gray-400'}`}>
                            {row.label}
                          </span>
                          <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className="h-full rounded-full bg-pnru"
                              style={{ width: `${Math.round((row.share || 0) * 100)}%` }}
                            />
                          </div>
                          <span className={`w-16 flex-shrink-0 text-right text-sm tabular-nums sm:w-20 ${row.n > 0 ? 'text-gray-700' : 'text-gray-300'}`}>
                            {row.n} · {percentText(row.share)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="mt-4 text-xs text-gray-400">
                      การเลือกเหตุผลไม่บังคับ ตัวเลขนี้จึงน้อยกว่าจำนวนครั้งที่กดว่าไม่ช่วยเสมอ ·
                      เปอร์เซ็นต์คิดจาก {answered} ครั้งที่เลือกเหตุผล ไม่ใช่จาก {total.down}
                    </p>
                  </>
                )}
              </div>
            )
          })()}

          {/* รายวัน — ดูว่าช่วงไหนคะแนนเปลี่ยน */}
          <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
            <h3 className="border-b border-gray-100 px-5 py-4 text-sm font-bold text-gray-900">รายวัน</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500">
                  <th className="px-5 py-2 font-medium">วันที่</th>
                  <th className="px-5 py-2 font-medium">ช่วยได้</th>
                  <th className="px-5 py-2 font-medium">ไม่ช่วย</th>
                </tr>
              </thead>
              <tbody>
                {report.daily.map((d) => (
                  <tr key={d.day} className="border-t border-gray-100">
                    <td className="px-5 py-2 text-gray-700">{formatFeedbackDay(d.day)}</td>
                    <td className="px-5 py-2 text-pnru tabular-nums">{d.up}</td>
                    <td className="px-5 py-2 text-red-500 tabular-nums">{d.down}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <MissedQuestions days={days} />

      <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5">
        <h3 className="mb-2 text-sm font-bold text-amber-900">อ่านตัวเลขนี้อย่างไรให้ไม่ผิด</h3>
        <ul className="space-y-1 text-xs leading-relaxed text-amber-800">
          <li>• <strong>ไม่ใช่จำนวนคำถาม</strong> — คนส่วนใหญ่ไม่กดปุ่มเลย ตัวหารคือจำนวนครั้งที่มีคนกด</li>
          <li>• <strong>ไม่ใช่ผลโหวตที่กันการปั่น</strong> — มีเพดานกันกดรัว แต่คนเดียวกดจากหลายเครือข่ายได้</li>
          <li>• คำตอบที่ผู้ใช้ปิดหน้าไปเฉย ๆ ไม่ถูกนับทั้งสองทาง</li>
          <li>• ใช้ดู <strong>แนวโน้ม</strong> และดูว่าเหตุผลไหนถูกเลือกบ่อย ไม่ใช่คะแนนความแม่นของระบบ</li>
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
