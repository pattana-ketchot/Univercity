import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import AdminLayout from '../../components/admin/AdminLayout'
import { apiFetch } from '../../lib/apiAuth'
import {
  AlertTriangle, CheckCircle2, Clock, ExternalLink, History, Link2,
  RefreshCw, RotateCcw, Search, X, XCircle
} from 'lucide-react'

// หน้าตรวจข้อมูลหลักสูตรที่ดึงมาจากเว็บคณะ
//
// หน้านี้ไม่ได้ดึงเว็บเอง และไม่ได้คำนวณอะไรเอง — อ่านและสั่งผ่าน /api/site-sync ทั้งหมด
// สิ่งที่หน้าเว็บตัดสินใจเองมีอย่างเดียวคือ "จัดวางให้คนอ่านง่าย"
//
// สองอย่างที่ตั้งใจไม่ทำ
// ---------------------
// 1. ไม่มีปุ่มยืนยันการจับคู่รวดเดียวทั้งหมด — การผูกผิดหนึ่งรายการพาข้อมูลของสาขาหนึ่ง
//    ไปทับอีกสาขา และโท–เอกเป็นชื่อเดียวกันคนละหลักสูตร จึงต้องกดทีละรายการ
// 2. รายการที่ขัดแย้งไม่มีปุ่ม "เขียนทับเลย" — ต้องไปดูของจริงก่อนแล้วค่อยตัดสิน

const TEST_SOURCE_FROM = 999000   // เลข id ที่สคริปต์ทดสอบใช้ ไม่ใช่สาขาจริงบนเว็บคณะ

const STATUS_LABEL = {
  found: { text: 'ต้นทางมีค่า', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  empty: { text: 'ต้นทางเว้นว่าง', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  missing: { text: 'อ่านไม่เจอ', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
}

const FIELD_LABEL = {
  title: 'ชื่อสาขา',
  description: 'คำโปรย',
  careers: 'อาชีพ',
  'detail.level': 'ระดับ',
  'detail.qualifications': 'คุณสมบัติผู้สมัคร',
  'detail.faculty': 'คณาจารย์',
  'detail.source_documents': 'เอกสารจากเว็บคณะ',
  'detail.philosophy': 'ปรัชญา',
  'detail.duration': 'ระยะเวลาเรียน',
  'detail.tuition_source_text': 'ค่าเล่าเรียน (ข้อความจากเว็บคณะ)'
}

const fieldName = (key) => FIELD_LABEL[key] || key

// ลำดับการ์ดในแต่ละสาขา — ตรึงตามลำดับที่ประกาศใน FIELD_LABEL
//
// ฝั่ง API เรียงให้คงที่แล้ว (created_at desc, source_program_id, field_key) แต่หน้านี้
// ตรึงลำดับของตัวเองด้วย เพราะคนตรวจจำตำแหน่งการ์ดจากหน้าจอ ไม่ใช่จากกฎของฐานข้อมูล
// ถ้าวันหนึ่งฝั่ง API เปลี่ยนการเรียง ตำแหน่งการ์ดที่คนคุ้นอยู่ต้องไม่ขยับตาม
const FIELD_ORDER = Object.keys(FIELD_LABEL)
const fieldRank = (key) => {
  const i = FIELD_ORDER.indexOf(key)
  return i === -1 ? FIELD_ORDER.length : i
}
const byField = (a, b) =>
  fieldRank(a.field_key) - fieldRank(b.field_key)
  || String(a.field_key).localeCompare(String(b.field_key))

const asText = (value) => {
  if (value === null || value === undefined) return '— ไม่มีค่า —'
  if (Array.isArray(value)) {
    if (value.length === 0) return '— ว่าง —'
    return value.map((v) => (typeof v === 'object' && v !== null
      ? (v.name || v.url || JSON.stringify(v)) : String(v))).join(' · ')
  }
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

const timeText = (iso) => {
  if (!iso) return null
  try {
    return new Date(iso).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return iso
  }
}

/** ยิง API แล้วคืนทั้งสถานะและเนื้อหา เพื่อให้หน้าจออ่านรายละเอียดความขัดแย้งได้ */
const call = async (path, options) => {
  const res = await apiFetch(path, options)
  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }
  return { ok: res.ok, status: res.status, data }
}

const errorText = (data) => {
  const d = data?.detail
  if (!d) return 'คำขอไม่สำเร็จ'
  if (typeof d === 'string') return d
  return d.message || 'คำขอไม่สำเร็จ'
}

const Badge = ({ status }) => {
  const s = STATUS_LABEL[status] || { text: status, cls: 'bg-gray-50 text-gray-600 border-gray-200' }
  return <span className={`text-[11px] px-2 py-0.5 rounded-full border ${s.cls}`}>{s.text}</span>
}

const ValueBox = ({ label, value, tone = 'gray' }) => (
  <div className="min-w-0 flex-1">
    <p className="text-[11px] text-gray-500 mb-1">{label}</p>
    <p className={`text-sm break-words rounded-lg px-3 py-2 border ${
      tone === 'new' ? 'bg-emerald-50/60 border-emerald-100 text-gray-800'
        : tone === 'warn' ? 'bg-amber-50/60 border-amber-100 text-gray-800'
          : 'bg-gray-50 border-gray-100 text-gray-700'}`}>{asText(value)}</p>
  </div>
)

const SiteSyncContent = () => {
  const [queue, setQueue] = useState([])
  const [proposals, setProposals] = useState([])
  const [links, setLinks] = useState([])
  const [history, setHistory] = useState({})
  const [picked, setPicked] = useState({})
  const [busy, setBusy] = useState(null)
  const [message, setMessage] = useState(null)
  // รายการที่กด "อนุมัติช่องนี้" ไว้แล้วรอยืนยัน — ทีละรายการเท่านั้น
  const [confirming, setConfirming] = useState(null)
  const [conflicts, setConflicts] = useState({})
  const [loading, setLoading] = useState(true)
  const [showTest, setShowTest] = useState(false)
  const [alerts, setAlerts] = useState({ failed: [], missing: [] })
  const [runs, setRuns] = useState([])
  const [showRuns, setShowRuns] = useState(false)
  const [filter, setFilter] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const [q, p, l, r] = await Promise.all([
      call('/api/site-sync/pending?limit=200'),
      call('/api/site-sync/proposals'),
      call('/api/site-sync/links'),
      call('/api/site-sync/runs?limit=20')
    ])
    if (q.ok) setQueue(q.data?.items || [])
    if (p.ok) setProposals(p.data || [])
    if (l.ok) setLinks(l.data || [])
    if (r.ok) setRuns(r.data || [])
    if (!q.ok) setMessage({ kind: 'error', text: errorText(q.data) })
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const isTest = (sourceId) => Number(sourceId) >= TEST_SOURCE_FROM

  // จัดกลุ่มคิวตามสาขา — คนตรวจดูทีละสาขา ไม่ใช่ไล่ดูทีละช่องข้ามสาขา
  const groups = useMemo(() => {
    const map = new Map()
    queue.forEach((item) => {
      const key = item.source_program_id
      if (!map.has(key)) {
        map.set(key, {
          sourceId: key,
          courseId: item.site_course_id,
          courseTitle: item.course_title,
          items: []
        })
      }
      map.get(key).items.push(item)
    })
    return [...map.values()]
      .map((g) => ({ ...g, items: [...g.items].sort(byField) }))
      .sort((a, b) => Number(a.sourceId) - Number(b.sourceId))
  }, [queue])

  // ตัวกรอง — คิวมีได้เป็นร้อยรายการ การเลื่อนหาทีละสาขาใช้ไม่ได้จริง
  //
  // จับคำในเลข id ของหน้าเว็บคณะ ชื่อหลักสูตร และชื่อช่องที่รอตรวจ (เช่น "คณาจารย์")
  // ถ้าสาขาไหนเข้าเงื่อนไข จะแสดงทั้งกลุ่ม ไม่ตัดเหลือเฉพาะช่องที่ตรง เพราะคนตรวจ
  // ต้องเห็นช่องอื่นของสาขานั้นประกอบด้วยเสมอ
  const q = filter.trim().toLowerCase()
  const hit = (...parts) =>
    !q || parts.some((p) => String(p ?? '').toLowerCase().includes(q))

  const matchGroup = (g) =>
    hit(g.sourceId, `id=${g.sourceId}`, g.courseTitle) ||
    g.items.some((i) => hit(fieldName(i.field_key), i.field_key))

  const matchProposal = (p) =>
    hit(p.source_program_id, `id=${p.source_program_id}`, p.source_title, p.level_th) ||
    (p.candidates || []).some((c) => hit(c.title))

  const shownProposals = proposals.filter(matchProposal)
  const matchedGroups = groups.filter(matchGroup)
  const realGroups = matchedGroups.filter((g) => !isTest(g.sourceId))
  const testGroups = matchedGroups.filter((g) => isTest(g.sourceId))
  const hiddenCount = (groups.length - matchedGroups.length) +
    (proposals.length - shownProposals.length)

  // ข้อความต้องบอกว่า "ช่องไหนของสาขาไหน" ไม่ใช่แค่ "อนุมัติแล้ว"
  //
  // สาขาโทกับเอกชื่อเหมือนกันทุกตัวอักษร ต่างกันแค่คำในวงเล็บ และการ์ดทุกใบหน้าตา
  // เหมือนกันหมด · ถ้ากดโดนช่องอื่น ข้อความเดิมก็ยังขึ้นว่าสำเร็จ คนกดจึงไม่มีทางรู้
  // ว่าที่อนุมัติไปไม่ใช่ช่องที่ตั้งใจ (เกิดขึ้นจริงกับคณาจารย์ของหลักสูตรเอก 3 พ.ย. 2569)
  const itemName = (item) =>
    `“${fieldName(item.field_key)}” ของ ` +
    (item.course_title || `หน้าเว็บคณะ id=${item.source_program_id}`)

  const decide = async (item, action) => {
    setConfirming(null)
    setBusy(`${item.id}-${action}`)
    setMessage(null)
    const what = itemName(item)
    const r = await call(`/api/site-sync/${item.id}/${action}`, {
      method: 'POST', body: JSON.stringify({})
    })
    if (r.ok) {
      setMessage({
        kind: 'ok',
        text: `${action === 'approve' ? 'อนุมัติ' : 'ปฏิเสธ'} ${what} แล้ว`
      })
      await load()
    } else {
      const conflict = r.data?.detail?.conflict
      if (conflict) setConflicts((c) => ({ ...c, [item.id]: conflict }))
      setMessage({ kind: 'error', text: `${what} ไม่สำเร็จ — ${errorText(r.data)}` })
      await load()
    }
    setBusy(null)
  }

  const confirmLink = async (proposal) => {
    const chosen = picked[proposal.source_program_id] || proposal.candidates[0]?.site_course_id
    if (!chosen) return
    setBusy(`link-${proposal.source_program_id}`)
    setMessage(null)
    const r = await call('/api/site-sync/links', {
      method: 'POST',
      body: JSON.stringify({
        source_program_id: proposal.source_program_id,
        site_course_id: chosen,
        level_th: proposal.source_level || null
      })
    })
    setMessage(r.ok
      ? { kind: 'ok', text: `ผูกหน้า id=${proposal.source_program_id} แล้ว — ยังไม่มีข้อมูลใดถูกเผยแพร่` }
      : { kind: 'error', text: errorText(r.data) })
    await load()
    setBusy(null)
  }

  const runNow = async () => {
    setBusy('run')
    setMessage({ kind: 'ok', text: 'กำลังตรวจข้อมูลจากเว็บคณะ อาจใช้เวลาสักครู่...' })
    const r = await call('/api/site-sync/run', { method: 'POST', body: JSON.stringify({}) })
    if (!r.ok) {
      setMessage({ kind: 'error', text: errorText(r.data) })
    } else if (!r.data.ok) {
      // busy = งานตั้งเวลากำลังทำอยู่ ไม่ใช่ความผิดพลาด จึงไม่ขึ้นกล่องแดง
      // ที่เหลือคือเว็บคณะล่มหรือโครงหน้าเปลี่ยน — ระบบหยุดไว้โดยไม่แก้ข้อมูล
      setMessage({ kind: r.data.busy ? 'ok' : 'error', text: r.data.reason })
    } else {
      const d = r.data
      const parts = [`อ่านสำเร็จ ${d.pages_ok} หน้า`, `เข้าคิวใหม่ ${d.inserted} รายการ`]
      if (d.skipped) parts.push(`ข้าม ${d.skipped} รายการที่เคยตัดสินไปแล้ว`)
      if (d.pages_failed) parts.push(`อ่านไม่สำเร็จ ${d.pages_failed} หน้า`)
      setMessage({ kind: 'ok', text: parts.join(' · ') })
      setAlerts({ failed: d.failed || [], missing: d.missing_sources || [] })
    }
    await load()
    setBusy(null)
  }

  const loadHistory = async (courseId) => {
    const r = await call(`/api/site-sync/history/${courseId}`)
    if (r.ok) setHistory((h) => ({ ...h, [courseId]: r.data || [] }))
  }

  const revert = async (courseId, historyId) => {
    setBusy(`revert-${historyId}`)
    const r = await call(`/api/site-sync/history/${historyId}/revert`, {
      method: 'POST', body: JSON.stringify({})
    })
    setMessage(r.ok ? { kind: 'ok', text: 'ย้อนคืนแล้ว' }
      : { kind: 'error', text: errorText(r.data) })
    await loadHistory(courseId)
    await load()
    setBusy(null)
  }

  const renderGroup = (group) => {
    const conflicted = group.items.filter((i) => i.status === 'conflict')
    const waiting = group.items.filter((i) => i.status !== 'conflict')
    return (
      <div key={group.sourceId} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-xs text-gray-500">หน้าเว็บคณะ id={group.sourceId}</span>
          <h3 className="font-bold text-gray-900">{group.courseTitle || 'ยังไม่ได้ผูกกับหลักสูตรในระบบ'}</h3>
          <span className="text-xs text-gray-500">{group.items.length} ช่องรอตรวจ</span>
          <a href={`https://sci.pnru.ac.th/program_detail.php?id=${group.sourceId}`}
             target="_blank" rel="noopener noreferrer"
             className="ml-auto text-xs text-pnru inline-flex items-center gap-1 hover:underline">
            เปิดหน้าต้นทาง <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {conflicted.length > 0 && (
          <div className="px-5 py-4 bg-amber-50/50 border-b border-amber-100 space-y-4">
            {conflicted.map((item) => {
              const c = conflicts[item.id]
              return (
                <div key={item.id}>
                  <p className="text-sm font-semibold text-amber-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    {fieldName(item.field_key)} — ค่าถูกแก้ระหว่างรอตรวจ
                  </p>
                  <p className="text-xs text-amber-700 mt-1 mb-2">
                    ระบบไม่เขียนทับให้ ต้องดูทั้งสามค่าแล้วตัดสินเอง
                    ถ้าจะใช้ค่าจากเว็บคณะ ให้ปฏิเสธรายการนี้แล้วสั่งดึงใหม่
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <ValueBox label="ค่าตอนที่ดึงมา" value={item.old_value} />
                    <ValueBox label="ค่าปัจจุบันในระบบ" value={c ? c.value_now : '(กดอนุมัติเพื่อดู)'} tone="warn" />
                    <ValueBox label="ค่าที่เว็บคณะเสนอ" value={item.new_value} tone="new" />
                  </div>
                  <button onClick={() => decide(item, 'reject')} disabled={busy === `${item.id}-reject`}
                          className="mt-2 text-xs px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-white">
                    ปฏิเสธรายการนี้
                  </button>
                </div>
              )
            })}
          </div>
        )}

        <div className="divide-y divide-gray-50">
          {waiting.map((item) => (
            <div key={item.id} className="px-5 py-4">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="font-semibold text-gray-800 text-sm">{fieldName(item.field_key)}</span>
                <Badge status={item.new_status} />
                <span className="text-[11px] text-gray-400 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {item.fetched_at
                    ? `โหลดจากเว็บ ${timeText(item.fetched_at)}`
                    : `อ่านจากไฟล์ที่เก็บไว้ ${timeText(item.parsed_at)}`}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <ValueBox label="ค่าเดิมในระบบ" value={item.old_absent ? '— ยังไม่มีช่องนี้ —' : item.old_value} />
                <ValueBox label="ค่าจากเว็บคณะ" value={item.new_value} tone="new" />
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-3">
                {item.new_status === 'missing' ? (
                  <span className="text-xs text-rose-700 bg-rose-50 border border-rose-100 rounded-lg px-3 py-1.5">
                    อ่านไม่เจอช่องนี้บนหน้าเว็บ — ไม่ใช่คำสั่งลบ จึงอนุมัติไม่ได้ ตรวจหน้าต้นทางก่อน
                  </span>
                ) : confirming === item.id ? (
                  /* ขั้นยืนยัน — ปุ่มบอกชื่อช่องและหลักสูตรที่จะเขียนลง
                     การอนุมัติเขียนทับข้อมูลที่เผยแพร่จริง และย้อนได้เฉพาะจากแผงประวัติ
                     จึงให้อ่านยืนยันก่อนหนึ่งจังหวะ ดีกว่ารู้ตัวหลังข้อมูลขึ้นหน้าเว็บแล้ว */
                  <>
                    <button onClick={() => decide(item, 'approve')}
                            disabled={busy === `${item.id}-approve`}
                            className="text-xs px-3 py-1.5 rounded-lg bg-pnru text-white font-medium disabled:opacity-40">
                      ยืนยันอนุมัติ “{fieldName(item.field_key)}”
                    </button>
                    <button onClick={() => setConfirming(null)}
                            className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50">
                      ยกเลิก
                    </button>
                    <span className="text-xs text-gray-600">
                      จะเขียนลง {group.courseTitle || 'หลักสูตรที่ผูกไว้'}
                    </span>
                  </>
                ) : (
                  <button onClick={() => setConfirming(item.id)}
                          disabled={busy === `${item.id}-approve` || !group.courseId}
                          className="text-xs px-3 py-1.5 rounded-lg bg-pnru text-white font-medium disabled:opacity-40">
                    อนุมัติช่องนี้
                  </button>
                )}
                <button onClick={() => decide(item, 'reject')} disabled={busy === `${item.id}-reject`}
                        className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50">
                  ปฏิเสธ
                </button>
                {!group.courseId && (
                  <span className="text-xs text-gray-500">ยืนยันการจับคู่ก่อนจึงจะอนุมัติได้</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {group.courseId && (
          <div className="px-5 py-3 bg-gray-50/60 border-t border-gray-100">
            <button onClick={() => loadHistory(group.courseId)}
                    className="text-xs text-gray-600 inline-flex items-center gap-1 hover:text-pnru">
              <History className="w-3.5 h-3.5" /> ดูประวัติของหลักสูตรนี้
            </button>
            {(history[group.courseId] || []).length > 0 && (
              <ul className="mt-3 space-y-2">
                {history[group.courseId].map((h) => (
                  <li key={h.id} className="text-xs text-gray-600 flex flex-wrap items-center gap-2">
                    <span className="font-medium text-gray-800">{fieldName(h.field_key)}</span>
                    <span>{h.action === 'approve' ? 'อนุมัติ' : 'ย้อนคืน'}</span>
                    <span className="text-gray-400">{timeText(h.acted_at)} · {h.actor}</span>
                    <span className="text-gray-500">
                      {asText(h.before_absent ? '— ไม่มีช่องนี้ —' : h.before_value)} → {asText(h.after_value)}
                    </span>
                    {h.action === 'approve' && (
                      <button onClick={() => revert(group.courseId, h.id)}
                              disabled={busy === `revert-${h.id}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-gray-200 hover:bg-white">
                        <RotateCcw className="w-3 h-3" /> ย้อนคืน
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return <div className="text-center text-gray-500 py-16">กำลังโหลดคิว...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-gray-600">
          ข้อมูลที่ดึงจากเว็บคณะจะมารออยู่ที่นี่ <b>ยังไม่ถูกเผยแพร่</b> จนกว่าจะกดอนุมัติทีละช่อง
        </p>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={runNow} disabled={busy === 'run'}
                  className="text-xs px-3 py-1.5 rounded-lg bg-pnru text-white font-medium inline-flex items-center gap-1 disabled:opacity-50">
            <RefreshCw className={`w-3.5 h-3.5 ${busy === 'run' ? 'animate-spin' : ''}`} />
            {busy === 'run' ? 'กำลังตรวจ...' : 'ตรวจข้อมูลล่าสุด'}
          </button>
          <button onClick={load} className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50">
            โหลดคิวใหม่
          </button>
        </div>
      </div>

      {/* ช่องค้นหาในหน้านี้ — ช่องค้นหาบนแถบหัวเป็นของกลางและยังไม่ได้ผูกกับหน้าไหน */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="ค้นหาสาขา เลข id หรือชื่อช่อง เช่น 26 · คณาจารย์ · คณิตศาสตร์"
              className="w-full pl-9 pr-9 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm
                         text-gray-700 placeholder:text-gray-400 focus:outline-none
                         focus:ring-2 focus:ring-pnru/30 focus:bg-white transition-colors"
            />
            {filter && (
              <button onClick={() => setFilter('')} aria-label="ล้างคำค้น"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full
                                 text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <p className="text-xs text-gray-500">
            {q
              ? `ตรงกับคำค้น ${matchedGroups.length + shownProposals.length} สาขา · ซ่อนไว้ ${hiddenCount}`
              : `ทั้งหมด ${groups.length} สาขาในคิว · รอยืนยันการจับคู่ ${proposals.length}`}
          </p>
        </div>
      </div>

      {message && (
        <div className={`text-sm rounded-xl px-4 py-3 border ${
          message.kind === 'ok' ? 'bg-emerald-50 border-emerald-100 text-emerald-800'
            : 'bg-rose-50 border-rose-100 text-rose-800'}`}>
          {message.kind === 'ok' ? <CheckCircle2 className="w-4 h-4 inline mr-1" />
            : <XCircle className="w-4 h-4 inline mr-1" />}
          {message.text}
        </div>
      )}

      {(alerts.failed.length > 0 || alerts.missing.length > 0) && (
        <div className="text-sm rounded-xl px-4 py-3 border bg-amber-50 border-amber-100 text-amber-900 space-y-1">
          {alerts.missing.map((m) => (
            <p key={m.source_program_id}>
              <AlertTriangle className="w-4 h-4 inline mr-1" />
              สาขาที่ผูกไว้ (id={m.source_program_id}) หายจากหน้ารายการของเว็บคณะ —
              <b> ไม่ได้ลบข้อมูลของเรา</b> กรุณาตรวจว่าคณะย้ายหน้าหรือปิดหลักสูตรจริง
            </p>
          ))}
          {alerts.failed.map((f) => (
            <p key={f.source_program_id}>
              <AlertTriangle className="w-4 h-4 inline mr-1" />
              หน้า id={f.source_program_id} อ่านไม่สำเร็จ ({f.status}) — ข้ามไปก่อน ข้อมูลเดิมไม่ถูกแตะ
            </p>
          ))}
        </div>
      )}

      {shownProposals.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-pnru" /> รอยืนยันการจับคู่ (
              {q ? `${shownProposals.length} จาก ${proposals.length}` : proposals.length})
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              ระบบเสนอให้เท่านั้น ต้องกดยืนยันทีละรายการ · การยืนยันไม่เผยแพร่ข้อมูลใด ๆ
            </p>
          </div>
          <div className="divide-y divide-gray-50">
            {shownProposals.map((p) => (
              <div key={p.source_program_id}
                   className={`px-5 py-4 ${isTest(p.source_program_id) ? 'bg-gray-50/60' : ''}`}>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-xs text-gray-500">id={p.source_program_id}</span>
                  <span className="font-semibold text-gray-800 text-sm">{p.source_title}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-[#E8F5F1] text-pnru">
                    {p.source_level || 'ไม่ระบุระดับ'}
                  </span>
                  {isTest(p.source_program_id) && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-200 text-gray-700">
                      รายการทดสอบ
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mb-2">{p.reason}</p>
                {p.candidates.length === 0 ? (
                  <p className="text-xs text-rose-700">ไม่มีหลักสูตรที่ระดับตรงกัน — ต้องตรวจเพิ่ม</p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={picked[p.source_program_id] || p.candidates[0].site_course_id}
                      onChange={(e) => setPicked((s) => ({ ...s, [p.source_program_id]: e.target.value }))}
                      className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 max-w-full">
                      {p.candidates.map((c) => (
                        <option key={c.site_course_id} value={c.site_course_id}>
                          {c.title} · {c.level || 'ไม่ระบุระดับ'} · คะแนน {c.score}
                        </option>
                      ))}
                    </select>
                    <button onClick={() => confirmLink(p)}
                            disabled={busy === `link-${p.source_program_id}`}
                            className="text-xs px-3 py-1.5 rounded-lg bg-pnru text-white font-medium disabled:opacity-40">
                      ยืนยันการจับคู่รายการนี้
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {links.length > 0 && (
        <p className="text-xs text-gray-500">
          ผูกแล้ว {links.length} สาขา: {links.map((l) => `id=${l.source_program_id} → ${l.course_title}`).join(' · ')}
        </p>
      )}

      {realGroups.map(renderGroup)}

      {testGroups.length > 0 && (
        <div className="border border-dashed border-gray-300 rounded-2xl p-4 bg-gray-50/40">
          <button onClick={() => setShowTest((v) => !v)}
                  className="text-sm text-gray-600 font-medium">
            รายการทดสอบ ({testGroups.length} สาขาสมมติ) {showTest ? '▲' : '▼'}
          </button>
          <p className="text-xs text-gray-500 mt-1">
            มาจากสคริปต์ทดสอบ ไม่ใช่สาขาจริงบนเว็บคณะ แยกไว้ไม่ให้ปนกับของจริง
          </p>
          {showTest && <div className="mt-4 space-y-4">{testGroups.map(renderGroup)}</div>}
        </div>
      )}

      {realGroups.length === 0 && shownProposals.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-500">
          {q ? (
            <>
              <p>ไม่พบสาขาที่ตรงกับ “{filter}”</p>
              <button onClick={() => setFilter('')}
                      className="mt-3 text-sm text-pnru hover:underline">
                ล้างคำค้นเพื่อดูทั้งหมด
              </button>
            </>
          ) : 'ไม่มีรายการรอตรวจ'}
        </div>
      )}

      {/* ประวัติการตรวจ — ที่ที่เปิดดูคำเตือนของงานตั้งเวลาย้อนหลังได้
          แบนเนอร์ด้านบนขึ้นเฉพาะรอบที่กดปุ่มเองและหายไปเมื่อรีเฟรช ส่วนรอบของ cron
          ตอนกลางคืนไม่มีใครเห็น ถ้าไม่มีตารางนี้คำเตือนจะอยู่แค่ใน log บนเซิร์ฟเวอร์ */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
        <button onClick={() => setShowRuns((v) => !v)}
                className="w-full px-5 py-4 flex items-center gap-2 text-left">
          <span className="font-bold text-gray-900">ประวัติการตรวจ</span>
          <span className="text-xs text-gray-500">
            {runs.length > 0
              ? `รอบล่าสุด ${timeText(runs[0].started_at)} โดย ${runs[0].ran_by}`
              : 'ยังไม่มีรอบที่บันทึกไว้'}
          </span>
          <span className="ml-auto text-gray-400">{showRuns ? '▲' : '▼'}</span>
        </button>
        {showRuns && (
          <div className="px-5 pb-5 space-y-2">
            {runs.length === 0 && (
              <p className="text-sm text-gray-500">
                ยังไม่มีรอบที่บันทึกไว้ — รอบที่รันก่อนติดตั้ง migration 012 ไม่ถูกบันทึก
              </p>
            )}
            {runs.map((r) => {
              const missing = r.details?.missing_sources || []
              const failed = r.details?.failed || []
              return (
                <div key={r.id} className={`rounded-xl border px-4 py-3 text-sm ${
                  r.ok ? 'border-gray-100 bg-gray-50/60' : 'border-rose-100 bg-rose-50/60'}`}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-gray-900 font-medium">{timeText(r.started_at)}</span>
                    <span className="text-xs text-gray-500">{r.ran_by}</span>
                    {r.details?.dry_run && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full border border-gray-200 bg-white text-gray-600">
                        ลองเปล่า ไม่เขียนคิว
                      </span>
                    )}
                    <span className="ml-auto text-xs text-gray-600">
                      อ่านสำเร็จ {r.pages_ok} · ล้มเหลว {r.pages_failed} ·
                      เข้าคิวใหม่ {r.inserted} · ข้าม {r.skipped}
                    </span>
                  </div>
                  {r.reason && <p className="mt-1 text-rose-800">{r.reason}</p>}
                  {missing.map((m) => (
                    <p key={`m-${m.source_program_id}`} className="mt-1 text-amber-900">
                      <AlertTriangle className="w-4 h-4 inline mr-1" />
                      สาขาที่ผูกไว้ (id={m.source_program_id}) หายจากหน้ารายการ —
                      <b> ไม่ได้ลบข้อมูลของเรา</b>
                    </p>
                  ))}
                  {failed.map((f) => (
                    <p key={`f-${f.source_program_id}`} className="mt-1 text-amber-900">
                      <AlertTriangle className="w-4 h-4 inline mr-1" />
                      หน้า id={f.source_program_id} อ่านไม่สำเร็จ ({f.status})
                    </p>
                  ))}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

const SiteSync = () => {
  const { user, role, loading, logout } = useAdminAuth({ requireAdmin: true })

  if (loading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-500">กำลังตรวจสอบสิทธิ์...</div>
  }

  return (
    <AdminLayout active="site-sync" title="ตรวจข้อมูลจากเว็บคณะ" user={user} role={role} onLogout={logout}>
      <SiteSyncContent />
    </AdminLayout>
  )
}

export default SiteSync
