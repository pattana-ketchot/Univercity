import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Loader2, RefreshCw, Rss } from 'lucide-react'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import AdminLayout from '../../components/admin/AdminLayout'
import { useToast } from '../../components/admin/Toast'
import { apiJson } from '../../lib/apiAuth'
import { formatThaiDateTime } from '../../lib/activityReport'

// หน้าตั้งค่าระบบ — แสดงสภาพของระบบที่รันอยู่ และงานที่ผู้ดูแลสั่งได้จากหน้าเว็บ
//
// ค่าอย่างรหัสผ่านฐานข้อมูล คีย์ของผู้ให้บริการ AI และโมเดลค้นเอกสาร อยู่ในไฟล์ตั้งค่า
// ของเซิร์ฟเวอร์โดยเจตนา หน้านี้จึงไม่มีช่องให้แก้ค่าพวกนั้น และบอกไว้ตรงหน้าเลย

const COUNT_LABELS = [
  ['site_courses', 'สาขาที่เผยแพร่บนเว็บ'],
  ['documents', 'ไฟล์เอกสารหลักสูตร'],
  ['chunks', 'ชิ้นเนื้อหาสำหรับค้น'],
  ['published_values', 'ค่าที่ตรวจและเผยแพร่แล้ว'],
  ['published_list_items', 'รายการที่เผยแพร่แล้ว'],
  ['subjects', 'รายวิชา'],
  ['news', 'ข่าว SCI Connect'],
  ['users_approved', 'บัญชีที่อนุมัติแล้ว'],
  ['users_pending', 'บัญชีรออนุมัติ']
]

const PROVIDER_LABELS = { gemini: 'Gemini', ollama: 'โมเดลในเครื่อง (Ollama)' }

const Card = ({ title, children }) => (
  <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 lg:p-6">
    <h3 className="text-base font-bold text-gray-900 mb-4">{title}</h3>
    {children}
  </section>
)

const Row = ({ label, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-gray-50 last:border-0">
    <span className="text-sm text-gray-500">{label}</span>
    <span className="text-sm text-gray-900 font-medium text-right">{children}</span>
  </div>
)

const SettingsContent = () => {
  const showToast = useToast()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [syncing, setSyncing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await apiJson('/api/site-admin/system-status'))
    } catch (err) {
      setError('โหลดสถานะระบบไม่สำเร็จ: ' + err.message)
    }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const syncNews = async () => {
    setSyncing(true)
    try {
      await apiJson('/api/site-admin/sync-news', { method: 'POST' })
      showToast('ดึงข่าว SCI Connect ล่าสุดแล้ว', 'success')
      await load()
    } catch (err) {
      showToast('ดึงข่าวไม่สำเร็จ: ' + err.message, 'error')
    }
    setSyncing(false)
  }

  if (loading && !data) {
    return <div className="flex items-center gap-2 text-gray-500 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> กำลังโหลด...</div>
  }

  const counts = data?.counts || {}
  const model = data?.model || {}
  const structuredOn = data?.structured_answers === 'on'

  return (
    <div className="space-y-5 max-w-3xl">
      {error && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <Card title="ข้อมูลในระบบ">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {COUNT_LABELS.map(([key, label]) => (
            <div key={key} className="rounded-xl bg-gray-50 px-4 py-3">
              <div className="text-xl font-bold text-gray-900">
                {counts[key] === null || counts[key] === undefined ? '—' : Number(counts[key]).toLocaleString('th-TH')}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="การตอบคำถาม">
        <Row label="โมเดลที่ใช้เขียนคำตอบ">
          {PROVIDER_LABELS[model.provider] || model.provider || '—'} · {model.model || '—'}
          <Link to="/admin/ai-settings" className="text-pnru underline ml-2">เปลี่ยน</Link>
        </Row>
        <Row label="คีย์ Gemini บนเซิร์ฟเวอร์">{model.has_gemini_key ? 'มี' : 'ไม่มี'}</Row>
        <Row label="โมเดลค้นเอกสาร">{data?.embedding_model || '—'}</Row>
        <Row label="ตอบจากฐานข้อมูลหลักสูตรที่ตรวจแล้ว">{structuredOn ? 'เปิด' : 'ปิด'}</Row>
        <Row label="เก็บคำถามที่ระบบตอบพลาดไว้">{data?.missed_question_retention_days ?? '—'} วัน แล้วลบอัตโนมัติ</Row>
      </Card>

      <Card title="ข้อมูลจากเว็บคณะ">
        <Row label="ดึงข่าว SCI Connect ล่าสุดเมื่อ">
          {formatThaiDateTime(data?.news_synced_at)}
          <button
            onClick={syncNews}
            disabled={syncing}
            className="ml-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm bg-pnru text-white hover:bg-opacity-90 disabled:opacity-50"
          >
            {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Rss className="w-4 h-4" />}
            ดึงข่าวตอนนี้
          </button>
        </Row>
        <Row label="ดึงข้อมูลสาขาสำเร็จล่าสุดเมื่อ">
          {formatThaiDateTime(data?.site_sync_at)}
          <Link to="/admin/site-sync" className="text-pnru underline ml-3">ไปหน้าตรวจข้อมูล</Link>
        </Row>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-gray-400">
          รหัสผ่านฐานข้อมูล คีย์ของผู้ให้บริการ AI และโมเดลค้นเอกสาร ตั้งในไฟล์ตั้งค่าของเซิร์ฟเวอร์เท่านั้น แก้จากหน้าเว็บไม่ได้
        </p>
        <button
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 flex-shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          โหลดใหม่
        </button>
      </div>
    </div>
  )
}

const Settings = () => {
  const { user, role, loading: authLoading, logout } = useAdminAuth({ requireAdmin: true })

  if (authLoading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-500">กำลังตรวจสอบสิทธิ์...</div>
  }

  return (
    <AdminLayout active="settings" title="ตั้งค่าระบบ" user={user} role={role} onLogout={logout}>
      <SettingsContent />
    </AdminLayout>
  )
}

export default Settings
