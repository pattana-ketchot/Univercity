import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import AdminLayout from '../../components/admin/AdminLayout'
import { apiJson } from '../../lib/apiAuth'
import { formatFeedbackDay } from '../../lib/answerFeedbackReport'
import { actionLabel, formatThaiDateTime, usageByDay } from '../../lib/activityReport'

// หน้าประวัติการใช้งาน — อ่านอย่างเดียว จากตัวนับและประวัติที่ระบบเก็บอยู่แล้ว
// ระบบไม่เก็บว่าใครถามอะไร หน้านี้จึงไม่มีรายการรายคน และบอกไว้ตรงหน้าเลย

const RANGES = [7, 30, 90]

const Section = ({ title, hint, children }) => (
  <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 lg:p-6">
    <h3 className="text-base font-bold text-gray-900">{title}</h3>
    {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    <div className="overflow-x-auto mt-4">{children}</div>
  </section>
)

const Empty = ({ children }) => <p className="text-sm text-gray-400 py-2">{children}</p>

const th = 'text-left text-xs font-semibold text-gray-500 py-2 pr-4 whitespace-nowrap'
const td = 'text-sm text-gray-700 py-2 pr-4 align-top'

const LogsContent = () => {
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await apiJson(`/api/site-admin/activity?days=${days}`))
    } catch (err) {
      setError('โหลดประวัติไม่สำเร็จ: ' + err.message)
    }
    setLoading(false)
  }, [days])

  useEffect(() => { load() }, [load])

  const usage = usageByDay(data?.usage)
  const changes = data?.changes || []
  const runs = data?.sync_runs || []

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex flex-wrap items-center gap-2">
        {RANGES.map((n) => (
          <button
            key={n}
            onClick={() => setDays(n)}
            aria-pressed={days === n}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition ${
              days === n ? 'bg-pnru text-white border-pnru' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
            }`}
          >
            {n} วัน
          </button>
        ))}
        <button
          onClick={load}
          disabled={loading}
          className="ml-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          โหลดใหม่
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <Section
        title="การเรียกโมเดลตอบคำถาม รายวัน"
        hint="นับเฉพาะคำถามที่ต้องให้โมเดลเขียนคำตอบ คำตอบที่มาจากฐานข้อมูลหลักสูตรโดยตรงและจากแคชไม่อยู่ในตัวเลขนี้"
      >
        {usage.length === 0 ? (
          <Empty>ยังไม่มีการเรียกโมเดลในช่วง {days} วันนี้</Empty>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className={th}>วันที่</th>
                <th className={th}>สำเร็จ</th>
                <th className={th}>ล้มเหลว</th>
                <th className={th}>รายละเอียด</th>
              </tr>
            </thead>
            <tbody>
              {usage.map((d) => (
                <tr key={d.day} className="border-b border-gray-50">
                  <td className={`${td} whitespace-nowrap`}>{formatFeedbackDay(d.day)}</td>
                  <td className={`${td} text-pnru font-semibold`}>{d.ok}</td>
                  <td className={`${td} ${d.failed ? 'text-red-600 font-semibold' : ''}`}>{d.failed}</td>
                  <td className={`${td} text-gray-500`}>
                    {d.events.map((e) => `${e.label} ${e.n}`).join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      <Section
        title="การแก้ข้อมูลสาขาจากเว็บคณะ"
        hint="รายการที่ผู้ดูแลอนุมัติหรือย้อนกลับในหน้า ตรวจข้อมูลจากเว็บคณะ"
      >
        {changes.length === 0 ? (
          <Empty>ไม่มีการแก้ข้อมูลสาขาในช่วง {days} วันนี้</Empty>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className={th}>เวลา</th>
                <th className={th}>การกระทำ</th>
                <th className={th}>สาขา</th>
                <th className={th}>ช่องข้อมูล</th>
                <th className={th}>ผู้ทำ</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((c, i) => (
                <tr key={`${c.acted_at}-${i}`} className="border-b border-gray-50">
                  <td className={`${td} whitespace-nowrap`}>{formatThaiDateTime(c.acted_at)}</td>
                  <td className={td}>{actionLabel(c.action)}</td>
                  <td className={td}>{c.course_title || '—'}</td>
                  <td className={`${td} text-gray-500`}>{c.field_key}</td>
                  <td className={`${td} text-gray-500`}>{c.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      <Section title="รอบที่ดึงข้อมูลจากเว็บคณะ">
        {runs.length === 0 ? (
          <Empty>ไม่มีการดึงข้อมูลจากเว็บคณะในช่วง {days} วันนี้</Empty>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className={th}>เวลา</th>
                <th className={th}>ผล</th>
                <th className={th}>หน้าที่อ่านได้</th>
                <th className={th}>อ่านไม่ได้</th>
                <th className={th}>รายการใหม่</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r, i) => (
                <tr key={`${r.started_at}-${i}`} className="border-b border-gray-50">
                  <td className={`${td} whitespace-nowrap`}>{formatThaiDateTime(r.started_at)}</td>
                  <td className={`${td} ${r.ok ? 'text-pnru' : 'text-red-600'}`}>
                    {r.ok ? 'สำเร็จ' : `ไม่สำเร็จ${r.reason ? ` (${r.reason})` : ''}`}
                  </td>
                  <td className={td}>{r.pages_ok}</td>
                  <td className={td}>{r.pages_failed}</td>
                  <td className={td}>{r.inserted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      <p className="text-xs text-gray-400">
        ระบบไม่เก็บว่าผู้ใช้คนใดถามอะไร จึงไม่มีประวัติรายคน คะแนนคำตอบและคำถามที่ระบบตอบพลาดอยู่ในหน้า คะแนนคำตอบ
      </p>
    </div>
  )
}

const Logs = () => {
  const { user, role, loading: authLoading, logout } = useAdminAuth({ requireAdmin: true })

  if (authLoading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-500">กำลังตรวจสอบสิทธิ์...</div>
  }

  return (
    <AdminLayout active="logs" title="ประวัติการใช้งาน" user={user} role={role} onLogout={logout}>
      <LogsContent />
    </AdminLayout>
  )
}

export default Logs
