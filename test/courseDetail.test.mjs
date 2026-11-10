/**
 * ตรรกะของหน้ารายละเอียดหลักสูตร — ส่วนที่ตัดสินว่าจะ "แสดงค่าไหน"
 *
 *     node --test test/courseDetail.test.mjs
 *
 * เหตุที่ต้องมี: สามฟังก์ชันนี้เพิ่งถูกย้ายออกมาจาก src/pages/CourseDetail.jsx
 * ที่ยาว 697 บรรทัด ของเดิมไม่มีทางทดสอบได้เลยเพราะผูกอยู่กับ JSX ทั้งก้อน
 * และถ้าผิดอาการคือหน้าเว็บขึ้น "ไม่ระบุ" ทั้งที่ข้อมูลมีอยู่ — เงียบและมองไม่เห็น
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildNoteLinks, buildSidebarRows, withFacts } from '../src/lib/courseDetail.js'
import { APPLY_URL } from '../src/lib/applyUrl.js'

test('withFacts เติมเฉพาะช่องที่ว่าง ไม่เขียนทับของที่คนกรอกไว้', () => {
  const detail = { level: 'ปริญญาตรี', duration: '', highlights: [] }
  const merged = withFacts(detail, {
    level: 'จากเอกสาร',
    duration: '4 ปี',
    highlights: ['ก', 'ข'],
    tuition: '12,000 บาท'
  })
  assert.equal(merged.level, 'ปริญญาตรี', 'ค่าที่คนกรอกต้องชนะเสมอ')
  assert.equal(merged.duration, '4 ปี', 'ช่องว่างถูกเติมด้วยค่าจากเอกสาร')
  assert.deepEqual(merged.highlights, ['ก', 'ข'], 'อาร์เรย์ว่างนับเป็นช่องว่าง')
  assert.equal(merged.tuition, '12,000 บาท', 'ช่องที่ยังไม่มีเลยก็เติมให้')
})

test('withFacts ไม่พังเมื่อไม่มีข้อมูลเสริม', () => {
  assert.deepEqual(withFacts({ a: 1 }, null), { a: 1 })
  assert.deepEqual(withFacts({}, undefined), {})
})

test('buildSidebarRows คืนสี่หัวข้อมาตรฐานเสมอ', () => {
  const rows = buildSidebarRows({}, [])
  assert.deepEqual(rows.map((r) => r.label), [
    'ระดับการศึกษา',
    'ระยะเวลาศึกษา',
    'ค่าเล่าเรียนต่อภาคการศึกษา',
    'ค่าใช้จ่ายตลอดหลักสูตร'
  ])
  assert.ok(rows.every((r) => r.value === 'ไม่ระบุ'), 'ไม่มีข้อมูลต้องขึ้นว่าไม่ระบุ ไม่ใช่ค่าว่าง')
})

test('buildSidebarRows ถอยไปอ่าน important_info เมื่อช่องหลักว่าง', () => {
  const rows = buildSidebarRows({}, [
    { label: 'ระยะเวลาการศึกษา', value: '4 ปี' },
    { label: 'ค่าเล่าเรียนต่อภาคเรียน', value: '12,000 บาท' },
    { label: 'ค่าใช้จ่ายตลอดหลักสูตร', value: '96,000 บาท' }
  ])
  assert.equal(rows[1].value, '4 ปี')
  assert.equal(rows[2].value, '12,000 บาท')
  assert.equal(rows[3].value, '96,000 บาท')
})

test('buildSidebarRows ไม่หยิบค่าตลอดหลักสูตรมาใส่ช่องต่อภาคการศึกษา', () => {
  const rows = buildSidebarRows({}, [{ label: 'ค่าเล่าเรียนตลอดหลักสูตร', value: '96,000 บาท' }])
  assert.equal(rows[2].value, 'ไม่ระบุ', 'ช่องต่อภาคต้องไม่ได้ค่าของตลอดหลักสูตร')
  assert.equal(rows[3].value, '96,000 บาท')
})

test('buildSidebarRows ต่อท้ายหัวข้ออื่นที่ผู้ดูแลกรอกไว้ ไม่ให้ข้อมูลหาย', () => {
  const rows = buildSidebarRows({}, [
    { label: 'ระดับการศึกษา', value: 'ปริญญาตรี' },
    { label: 'สถานที่เรียน', value: 'อาคาร 5' },
    { label: 'ช่องที่ไม่มีค่า', value: '   ' }
  ])
  const extra = rows.slice(4)
  assert.deepEqual(extra, [{ label: 'สถานที่เรียน', value: 'อาคาร 5' }])
})

test('buildNoteLinks มีลิงก์ประกาศรับสมัครเสมอ และเติมอีกสองลิงก์เมื่อมีข้อมูล', () => {
  assert.deepEqual(buildNoteLinks({}), [{ href: APPLY_URL, label: 'ประกาศรับสมัคร' }])

  const full = buildNoteLinks({
    full_conditions_url: ' https://example.org/full ',
    source_url: 'https://example.org/source',
    apply_url: 'https://example.org/apply'
  })
  assert.deepEqual(full, [
    { href: 'https://example.org/full', label: 'ดูเงื่อนไขฉบับเต็ม' },
    { href: 'https://example.org/apply', label: 'ประกาศรับสมัคร' },
    { href: 'https://example.org/source', label: 'ดูข้อมูลต้นทาง' }
  ])
})
