/**
 * ตรวจตัวส่งคะแนนคำตอบของหน้าแชต (src/lib/answerFeedback.js)
 *
 *     node --test test/answerFeedback.test.mjs
 *
 * ไม่ยิงเน็ตจริง ใช้ fetch จำลองทั้งหมด
 *
 * สิ่งที่ต้องพิสูจน์ เรียงตามความสำคัญ
 * ----------------------------------
 * 1. ก้อนที่ส่งขึ้นหลังบ้านต้องไม่มีคำถาม คำตอบ หรือตัวระบุผู้ใช้ติดไปเลย
 * 2. ปุ่มนี้ห้ามทำให้หน้าแชตพัง — fetch โยนข้อผิดพลาดก็ต้องคืนค่าเงียบ ๆ ไม่ throw
 * 3. "อ้างเอกสาร" ต้องตัดสินจาก id ที่หลังบ้านยืนยันมา ไม่ใช่จากชื่อหลักสูตรที่ติดมาด้วย
 */
import test from 'node:test'
import assert from 'node:assert/strict'

import { FEEDBACK_REASONS, feedbackPayload, hasCitation, isReasonKey, sendAnswerFeedback } from '../src/lib/answerFeedback.js'

test('คำตอบที่อ้างเอกสารหลายฉบับนับว่าอ้างเอกสาร', () => {
  assert.equal(hasCitation({ sources: [{ id: 'doc-1', page: 3 }, { id: 'doc-2' }] }), true)
})

test('คำตอบที่อ้างฉบับเดียวแบบเดิมยังนับว่าอ้างเอกสาร', () => {
  assert.equal(hasCitation({ documentId: 'doc-1', page: 2 }), true)
})

test('รายการที่ไม่มี id ไม่นับว่าอ้างเอกสาร', () => {
  // หลังบ้านส่งรายการมาแต่ไม่มี id = ยืนยันฉบับไม่ได้ ปุ่มเอกสารก็ไม่ขึ้นเช่นกัน
  assert.equal(hasCitation({ sources: [{ file: 'มคอ.2 บางฉบับ' }, null] }), false)
})

test('คำตอบที่อ้างหน้าเว็บคณะ (ข่าว) นับว่ามีที่มา', () => {
  const url = 'https://sci.pnru.ac.th/sciconnect_detail.php?slug=a'
  assert.equal(hasCitation({ webSources: [{ url, title: 'ข่าว' }] }), true)
  assert.equal(hasCitation({ sources: [], webSources: [{ url }] }), true)
  assert.deepEqual(feedbackPayload({ webSources: [{ url }] }, true), { helpful: true, cited: true })
})

test('รายการเว็บที่ไม่มี url ไม่นับว่ามีที่มา', () => {
  assert.equal(hasCitation({ webSources: [{ title: 'ข่าวที่ไม่มีลิงก์' }, null, { url: '' }] }), false)
  assert.equal(hasCitation({ webSources: 'ไม่ใช่รายการ' }), false)
})

test('มีแต่ชื่อหลักสูตร ไม่มีเอกสาร ไม่นับว่าอ้างเอกสาร', () => {
  assert.equal(hasCitation({ programme: 'วิทยาการคอมพิวเตอร์' }), false)
})

test('ไม่มีที่มาเลย หรือ source เป็น undefined ต้องไม่พัง', () => {
  assert.equal(hasCitation(undefined), false)
  assert.equal(hasCitation({}), false)
})

test('ก้อนที่ส่งมีแค่ helpful กับ cited ไม่มีอย่างอื่นติดไป', () => {
  const source = {
    documentId: 'doc-1',
    page: 4,
    title: 'หลักสูตรวิทยาการคอมพิวเตอร์ 2561.pdf',
    programme: 'วิทยาการคอมพิวเตอร์',
    sources: [{ id: 'doc-1', page: 4, file: 'ชื่อไฟล์' }]
  }
  const payload = feedbackPayload(source, true)
  assert.deepEqual(Object.keys(payload).sort(), ['cited', 'helpful'])
  assert.deepEqual(payload, { helpful: true, cited: true })
})

test('กดว่าไม่ช่วยส่ง helpful เป็น false ไม่ใช่ละเว้นช่อง', () => {
  assert.deepEqual(feedbackPayload({}, false), { helpful: false, cited: false })
})

test('ส่งไปที่เส้นทางเดียวที่กำหนด ด้วย POST และ JSON', async () => {
  const calls = []
  const fakeFetch = async (url, init) => {
    calls.push({ url, init })
    return { ok: true, status: 204 }
  }
  const ok = await sendAnswerFeedback({ documentId: 'doc-1' }, true, undefined, fakeFetch)

  assert.equal(ok, true)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, '/api/site/answer-feedback')
  assert.equal(calls[0].init.method, 'POST')
  assert.equal(calls[0].init.headers['Content-Type'], 'application/json')
  assert.deepEqual(JSON.parse(calls[0].init.body), { helpful: true, cited: true })
})

test('หลังบ้านปฏิเสธ (เช่นชนเพดาน) คืน false ไม่ throw', async () => {
  const fakeFetch = async () => ({ ok: false, status: 429 })
  assert.equal(await sendAnswerFeedback({}, true, undefined, fakeFetch), false)
})

test('fetch โยนข้อผิดพลาด ต้องคืน false เงียบ ๆ', async () => {
  const fakeFetch = async () => {
    throw new Error('เน็ตหลุด')
  }
  assert.equal(await sendAnswerFeedback({}, false, undefined, fakeFetch), false)
})

test('เหตุผลมีห้าข้อ คีย์ไม่ซ้ำ และมีข้อความไทยครบ', () => {
  assert.equal(FEEDBACK_REASONS.length, 5)
  const keys = FEEDBACK_REASONS.map((r) => r.key)
  assert.equal(new Set(keys).size, 5)
  assert.ok(FEEDBACK_REASONS.every((r) => typeof r.label === 'string' && r.label.trim() !== ''))
  assert.deepEqual(keys, ['off_topic', 'wrong', 'no_source', 'unclear', 'other'])
})

test('รับเฉพาะคีย์เหตุผลที่รู้จัก', () => {
  assert.equal(isReasonKey('wrong'), true)
  assert.equal(isReasonKey('ข้อความที่ผู้ใช้พิมพ์เอง'), false)
  assert.equal(isReasonKey(undefined), false)
})

test('เลือกเหตุผลแล้วส่ง reason ไปด้วย', () => {
  const payload = feedbackPayload({ documentId: 'doc-1' }, false, 'no_source')
  assert.deepEqual(payload, { helpful: false, cited: true, reason: 'no_source' })
})

test('คีย์เหตุผลที่ไม่รู้จักถูกตัดทิ้งตั้งแต่ฝั่งเบราว์เซอร์ ไม่ส่งขึ้นไปเลย', () => {
  // กันไม่ให้ข้อความอิสระหลุดขึ้นหลังบ้านผ่านช่องนี้
  const payload = feedbackPayload({}, false, 'ตอบผิดเรื่องค่าเทอมครับ')
  assert.deepEqual(Object.keys(payload).sort(), ['cited', 'helpful'])
})

test('ไม่เลือกเหตุผลก็ไม่มีช่อง reason ติดไป', () => {
  assert.deepEqual(Object.keys(feedbackPayload({}, false)).sort(), ['cited', 'helpful'])
})

test('คำถามถูกส่งเฉพาะตอนกดว่าไม่ช่วยครั้งแรก', () => {
  assert.deepEqual(feedbackPayload({}, false, undefined, '  ค่าเทอมเท่าไหร่  '),
    { helpful: false, cited: false, question: 'ค่าเทอมเท่าไหร่' })
  assert.equal('question' in feedbackPayload({}, true, undefined, 'ค่าเทอมเท่าไหร่'), false)
  assert.equal('question' in feedbackPayload({}, false, 'wrong', 'ค่าเทอมเท่าไหร่'), false)
  assert.equal('question' in feedbackPayload({}, false, undefined, '   '), false)
  assert.equal(feedbackPayload({}, false, undefined, 'ก'.repeat(900)).question.length, 500)
})

test('sendAnswerFeedback ส่งคำถามไปกับคำขอ', async () => {
  let body = null
  const fakeFetch = async (_url, init) => { body = JSON.parse(init.body); return { ok: true } }
  await sendAnswerFeedback({}, false, undefined, fakeFetch, 'หอพักมีไหม')
  assert.equal(body.question, 'หอพักมีไหม')
})
