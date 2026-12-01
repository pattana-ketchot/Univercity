import { useEffect, useState } from 'react'
import { apiJson } from '../../lib/apiAuth'

// คำถามที่ระบบตอบพลาด — ผู้ใช้กดว่าไม่ช่วย หรือระบบตอบเองว่าไม่พบข้อมูล
// โหลดแยกจากตัวเลขคะแนน เพื่อให้ส่วนนี้พังหรือยังไม่เปิดใช้ก็ไม่กระทบตัวเลขด้านบน

const KIND_LABEL = {
  thumbs_down: 'ผู้ใช้กดว่าไม่ช่วย',
  not_found: 'ระบบไม่พบข้อมูล'
}

const formatWhen = (iso) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })
}

const MissedQuestions = ({ days }) => {
  // null = กำลังโหลด
  const [data, setData] = useState(null)

  useEffect(() => {
    let alive = true
    setData(null)
    apiJson(`/api/site-admin/missed-questions?days=${days}`)
      .then((res) => { if (alive) setData(res) })
      .catch(() => { if (alive) setData({ available: false, items: [] }) })
    return () => { alive = false }
  }, [days])

  const items = Array.isArray(data?.items) ? data.items : []

  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="border-b border-gray-100 px-5 py-4">
        <h3 className="text-sm font-bold text-gray-900">คำถามที่ระบบตอบพลาด</h3>
        <p className="mt-1 text-xs text-gray-400">
          เก็บเฉพาะข้อความคำถาม ไม่เก็บว่าใครถาม · คำถามเดียวกันรวมเป็นแถวเดียว · ข้อมูลเก่ากว่า 90 วันถูกลบอัตโนมัติ
        </p>
      </div>

      {data === null && <p className="px-5 py-4 text-sm text-gray-400">กำลังโหลด…</p>}
      {data && data.available === false && (
        <p className="px-5 py-4 text-sm text-gray-400">ส่วนนี้ยังไม่เปิดใช้ หรืออ่านข้อมูลไม่สำเร็จ</p>
      )}
      {data && data.available !== false && items.length === 0 && (
        <p className="px-5 py-4 text-sm text-gray-400">ยังไม่มีคำถามที่ตอบพลาดในช่วงนี้</p>
      )}

      {items.length > 0 && (
        <ul className="divide-y divide-gray-100">
          {items.map((item, i) => (
            <li key={`${item.kind}-${item.question}-${i}`} className="px-5 py-3">
              <p className="break-words text-sm text-gray-800">{item.question}</p>
              <p className="mt-1 text-xs text-gray-400">
                {KIND_LABEL[item.kind] || item.kind}
                {/* หลังบ้านรวมคำถามที่ข้อความเหมือนกันเป็นแถวเดียว แล้วบอกจำนวนครั้ง */}
                {item.count > 1 ? ` · ${item.count} ครั้ง` : ''} · ล่าสุด {formatWhen(item.created_at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default MissedQuestions
