/**
 * ตรวจการอ่านที่มาที่หลังบ้านส่งต่อท้ายสตรีม (src/lib/answerSources.js)
 *
 *     node --test test/answerSources.test.mjs
 *
 * สิ่งที่ต้องพิสูจน์ เรียงตามความสำคัญ
 * ----------------------------------
 * 1. ผู้ใช้ต้องไม่เห็นท้ายสตรีมเป็นข้อความ แม้ตัวคั่นจะถูกแบ่งมาหลายก้อน
 * 2. ปุ่มเอกสารต้องมาจากรหัสที่หลังบ้านยืนยันเท่านั้น ไม่ใช่ชื่อไฟล์ในข้อความที่ AI เขียน
 * 3. ท้ายสตรีมที่อ่านไม่ออกต้องไม่ทำให้หน้าแชตพัง
 */
import test from 'node:test'
import assert from 'node:assert/strict'

import {
  SOURCES_MARK,
  mergeAnswerSources,
  parseSourcesTrailer,
  stripSourcesTrailer
} from '../src/lib/answerSources.js'

const trailerOf = (payload) => {
  const json = JSON.stringify(payload)
  const b64 = Buffer.from(json, 'utf8').toString('base64')
  return `\n${SOURCES_MARK}${b64}>>>`
}

const ANSWER = 'หลักสูตรนี้เรียน 4 ปี\n\nที่มา: cs61.pdf หน้า 129'
const PAYLOAD = {
  sources: [
    { type: 'document', id: 'doc-1', page: 129, file: 'cs61.pdf', programme: 'วิทยาการคอมพิวเตอร์',
      origin_url: 'https://www.scipnru.com/upload/cs61.pdf',
      origin_page_url: 'https://www.scipnru.com/bachelor.php' },
    { type: 'document', id: 'doc-2', page: 7, file: 'cs66.pdf', programme: 'วิทยาการคอมพิวเตอร์' }
  ]
}

test('ตัดท้ายสตรีมออกจากข้อความที่ผู้ใช้เห็น', () => {
  assert.equal(stripSourcesTrailer(ANSWER + trailerOf(PAYLOAD)), ANSWER)
})

test('ตัวคั่นถูกแบ่งมาหลายก้อน ต้องไม่โผล่ให้ผู้ใช้เห็นแม้แวบเดียว', () => {
  // จำลองสตรีมที่ส่งตัวคั่นมาทีละตัวอักษร
  const full = ANSWER + trailerOf(PAYLOAD)
  for (let i = ANSWER.length; i <= full.length; i += 1) {
    const partial = full.slice(0, i)
    const shown = stripSourcesTrailer(partial)
    assert.ok(!shown.includes('<'), `หลุดที่ตำแหน่ง ${i}: ${JSON.stringify(shown.slice(-20))}`)
    assert.ok(shown.startsWith('หลักสูตรนี้เรียน 4 ปี'), 'เนื้อคำตอบต้องไม่ถูกตัดทิ้ง')
  }
})

test('คำตอบที่ไม่มีท้ายสตรีมต้องไม่ถูกแตะ', () => {
  assert.equal(stripSourcesTrailer(ANSWER), ANSWER)
  assert.equal(stripSourcesTrailer(''), '')
  assert.equal(stripSourcesTrailer(undefined), '')
})

test('อ่านรายการที่มาออกมาได้ครบ', () => {
  const sources = parseSourcesTrailer(ANSWER + trailerOf(PAYLOAD))
  assert.equal(sources.length, 2)
  assert.equal(sources[0].id, 'doc-1')
  assert.equal(sources[0].page, 129)
  assert.equal(sources[0].file, 'cs61.pdf')
  assert.equal(sources[0].originUrl, 'https://www.scipnru.com/upload/cs61.pdf')
  assert.equal(sources[0].originPageUrl, 'https://www.scipnru.com/bachelor.php')
  assert.equal(sources[1].page, 7)
  assert.equal(sources[1].originUrl, '')
})

test('รายการที่ไม่มีรหัสเอกสารถูกตัดทิ้ง — เปิดไม่ได้ก็ไม่ใช่ที่มา', () => {
  const sources = parseSourcesTrailer(
    'x' + trailerOf({ sources: [{ file: 'cs61.pdf', page: 129 }, { id: '  ' }, { id: 'ok-1' }] })
  )
  assert.deepEqual(sources.map((s) => s.id), ['ok-1'])
})

test('ท้ายสตรีมที่อ่านไม่ออกคืนรายการว่าง ไม่ throw', () => {
  assert.deepEqual(parseSourcesTrailer(`x${SOURCES_MARK}ไม่ใช่ base64>>>`), [])
  assert.deepEqual(parseSourcesTrailer(`x${SOURCES_MARK}aGVsbG8=>>>`), [])
  assert.deepEqual(parseSourcesTrailer(`x${SOURCES_MARK}ยังมาไม่ครบ`), [])
  assert.deepEqual(parseSourcesTrailer(ANSWER), [])
})

test('ที่มาจากท้ายสตรีมชนะของที่มาจาก header', () => {
  const header = { documentId: 'เก่า-1', page: 2, title: 'เก่า.pdf', sources: [{ id: 'เก่า-1' }] }
  const merged = mergeAnswerSources(header, parseSourcesTrailer(ANSWER + trailerOf(PAYLOAD)))
  assert.deepEqual(merged.sources.map((s) => s.id), ['doc-1', 'doc-2'])
  assert.equal(merged.sources[0].file, 'cs61.pdf')
  assert.equal(merged.documentId, 'เก่า-1', 'ช่องเดิมต้องยังอยู่ ไม่ไปทำให้ผู้ใช้ของเดิมพัง')
})

test('ไม่มีที่มาจากท้ายสตรีม ให้ใช้ของ header ตามเดิมทุกประการ', () => {
  const header = { documentId: 'doc-9', page: 3 }
  assert.equal(mergeAnswerSources(header, []), header)
  assert.equal(mergeAnswerSources(header, undefined), header)
})

test('รูปของรายการตรงกับที่ปุ่มเอกสารใช้ (id · page · file · programme)', () => {
  const merged = mergeAnswerSources(null, parseSourcesTrailer(ANSWER + trailerOf(PAYLOAD)))
  assert.deepEqual(Object.keys(merged.sources[0]).sort(), ['file', 'id', 'page', 'programme'])
})
