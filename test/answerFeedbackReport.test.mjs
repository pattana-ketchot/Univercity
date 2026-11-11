/**
 * ตรวจตรรกะของหน้าอ่านคะแนนคำตอบ (src/lib/answerFeedbackReport.js)
 *
 *     node --test test/answerFeedbackReport.test.mjs
 *
 * สิ่งที่ต้องพิสูจน์ เรียงตามความสำคัญ
 * ----------------------------------
 * 1. "ยังไม่มีใครกด" ต้องไม่แสดงเป็น 0% — 0% แปลว่าแย่ที่สุด ซึ่งคนละเรื่องกับไม่มีข้อมูล
 *    และเป็นจุดที่ทำให้คนอ่านตัดสินใจผิดได้จริง
 * 2. วันที่ต้องเป็น พ.ศ. แบบเดียวกับหน้าอื่น และค่าที่อ่านไม่ออกต้องไม่กลายเป็น Invalid Date
 * 3. บรรทัดสรุปต้องบอกช่วงเวลาเสมอ ไม่งั้นตัวเลขลอยโดยไม่มีบริบท
 */
import test from 'node:test'
import assert from 'node:assert/strict'

import { formatFeedbackDay, percentText, summaryLine } from '../src/lib/answerFeedbackReport.js'

test('ยังไม่มีใครกดในกลุ่มนั้น แสดงขีดกลาง ไม่ใช่ 0%', () => {
  assert.equal(percentText(null), '—')
  assert.equal(percentText(undefined), '—')
})

test('กดแล้วไม่ช่วยทั้งหมดต้องเป็น 0% จริง ๆ ไม่ใช่ขีดกลาง', () => {
  assert.equal(percentText(0), '0%')
})

test('สัดส่วนปัดเป็นจำนวนเต็มเปอร์เซ็นต์', () => {
  assert.equal(percentText(1), '100%')
  assert.equal(percentText(0.8), '80%')
  assert.equal(percentText(0.6667), '67%')
})

test('ค่าที่ไม่ใช่ตัวเลขไม่ทำให้หน้าพัง', () => {
  assert.equal(percentText('ไม่ใช่ตัวเลข'), '—')
})

test('วันที่แปลงเป็น พ.ศ. แบบย่อ', () => {
  assert.equal(formatFeedbackDay('2026-11-10'), '10 พ.ย. 2569')
  assert.equal(formatFeedbackDay('2026-01-01'), '1 ม.ค. 2569')
  assert.equal(formatFeedbackDay('2026-12-31'), '31 ธ.ค. 2569')
})

test('วันที่ผิดรูปคืนค่าตามเดิม ไม่ใช่ Invalid Date', () => {
  assert.equal(formatFeedbackDay('เมื่อวาน'), 'เมื่อวาน')
  assert.equal(formatFeedbackDay(''), '—')
  assert.equal(formatFeedbackDay(undefined), '—')
  assert.equal(formatFeedbackDay('2026-13-01'), '2026-13-01')
})

test('บรรทัดสรุปบอกทั้งจำนวนครั้ง จำนวนวันที่มีคนกด และช่วงเวลา', () => {
  const line = summaryLine({
    days: 30,
    total: { up: 8, down: 2, all: 10 },
    daily: [{ day: '2026-11-10' }, { day: '2026-11-09' }]
  })
  assert.match(line, /10 ครั้ง/)
  assert.match(line, /2 วัน/)
  assert.match(line, /30 วัน/)
})

test('รายงานว่างต้องไม่ทำให้บรรทัดสรุปพัง', () => {
  assert.match(summaryLine(undefined), /0 ครั้ง/)
  assert.match(summaryLine({}), /0 ครั้ง/)
})
