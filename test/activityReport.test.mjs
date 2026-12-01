/**
 * ตรวจตรรกะของหน้าประวัติการใช้งาน (src/lib/activityReport.js)
 *
 *     node --test test/activityReport.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { actionLabel, eventLabel, formatThaiDateTime, usageByDay } from '../src/lib/activityReport.js'

test('รวมเป็นหนึ่งแถวต่อวัน ใหม่สุดก่อน', () => {
  const out = usageByDay([
    { day: '2026-11-30', event: 'gemini_ok', n: 4 },
    { day: '2026-12-01', event: 'gemini_ok', n: 38 },
    { day: '2026-12-01', event: 'local_primary_failed', n: 2 }
  ])
  assert.deepEqual(out.map((d) => d.day), ['2026-12-01', '2026-11-30'])
  assert.equal(out[0].ok, 38)
  assert.equal(out[0].failed, 2)
})

test('*_attempt ไม่ถูกนับซ้ำกับ ok/failed', () => {
  const [day] = usageByDay([
    { day: '2026-12-01', event: 'local_primary_attempt', n: 10 },
    { day: '2026-12-01', event: 'local_primary_ok', n: 7 },
    { day: '2026-12-01', event: 'local_primary_failed', n: 3 },
    { day: '2026-12-01', event: 'stream_failed_midway', n: 1 }
  ])
  assert.equal(day.ok, 7)
  assert.equal(day.failed, 4)
  assert.equal(day.events[0].event, 'local_primary_attempt')
})

test('แถวเสียและค่าว่างไม่ทำให้พัง', () => {
  assert.deepEqual(usageByDay(null), [])
  assert.deepEqual(usageByDay([{ day: '', event: 'x', n: 1 }, { day: '2026-12-01' }]), [])
})

test('เหตุการณ์ที่ไม่รู้จักแสดงชื่อดิบ', () => {
  assert.equal(eventLabel('gemini_ok'), 'Gemini ตอบสำเร็จ')
  assert.equal(eventLabel('brand_new_event'), 'brand_new_event')
  assert.equal(actionLabel('approve'), 'อนุมัติ')
  assert.equal(actionLabel('other'), 'other')
})

test('เวลาที่อ่านไม่ออกเป็นขีดกลาง', () => {
  assert.equal(formatThaiDateTime(null), '—')
  assert.equal(formatThaiDateTime('not a date'), '—')
  assert.match(formatThaiDateTime('2026-12-01T05:00:00Z'), /2569/)
})
