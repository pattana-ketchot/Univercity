import { useState } from 'react'
import { ThumbsDown, ThumbsUp } from 'lucide-react'
import { FEEDBACK_REASONS, sendAnswerFeedback } from '../lib/answerFeedback'

// แถวให้คะแนนคำตอบ AI — "คำตอบนี้ช่วยได้ไหม" ใต้ปุ่มข้อมูลเพิ่มเติม
//
// ทำไมต้องมี
// ---------
// ทุกวันนี้เรารู้ว่าระบบตอบดีแค่ไหนจากชุดประเมินที่เราเขียนเองเท่านั้น ไม่ได้รู้จาก
// คนที่ใช้จริง · ปุ่มสองปุ่มนี้คือทางเดียวที่ผู้ใช้บอกเราได้โดยไม่ต้องพิมพ์อะไรเลย
//
// สามสถานะของแถวนี้
// ----------------
//   1. ยังไม่กด        ถามว่าช่วยได้ไหม + ปุ่มนิ้วโป้งสองปุ่ม
//   2. กดว่าไม่ช่วย    ขอบคุณ + ปุ่มเหตุผลสำเร็จรูป (เลือกหรือไม่เลือกก็ได้)
//   3. จบ              ขอบคุณอย่างเดียว
// กดว่าช่วยได้จะข้ามขั้นที่ 2 ไปเลย เพราะ "ดีเพราะอะไร" ไม่ได้บอกว่าต้องไปแก้อะไร
//
// กติกาของแถวนี้
// -------------
//   - กดได้ครั้งเดียวต่อคำตอบหนึ่งใบ กดแล้วเปลี่ยนเป็นคำขอบคุณ ไม่ให้กดสลับไปมา
//     เพราะตัวเลขที่ได้ควรเป็น "ความเห็นแรก" ไม่ใช่ผลของการกดเล่น
//   - การเลือกเหตุผล **ไม่บังคับ** ไม่มีปุ่มปิด ไม่มีกล่องทับจอ ไม่เลือกก็ปล่อยไว้ได้
//   - ขึ้นคำขอบคุณทันทีที่กด ไม่รอเซิร์ฟเวอร์ และไม่แสดงข้อผิดพลาดใด ๆ ให้ผู้ใช้เห็น
//     ส่งไม่สำเร็จคือเรื่องของเรา ไม่ใช่เรื่องที่ผู้ใช้ต้องมารับรู้หรือแก้ให้
//   - ไม่แสดงบนคำตอบที่ยังพิมพ์ไม่จบและบนข้อความแจ้งระบบขัดข้อง (ดู ChatAdvisor)

const THUMB =
  'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition-colors hover:border-pnru hover:text-pnru'

const CHIP =
  'rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-pnru hover:text-pnru'

const AnswerFeedback = ({ source, question }) => {
  // null = ยังไม่ได้ให้คะแนน · 'asking' = กดไม่ช่วยแล้วกำลังถามเหตุผล · 'done' = จบ
  const [stage, setStage] = useState(null)

  const give = (helpful) => {
    setStage(helpful ? 'done' : 'asking')
    // ไม่ await โดยเจตนา — ผลของการส่งไม่มีผลกับสิ่งที่ผู้ใช้เห็น
    sendAnswerFeedback(source, helpful, undefined, undefined, question)
  }

  const giveReason = (reason) => {
    setStage('done')
    sendAnswerFeedback(source, false, reason)
  }

  if (stage === 'done') {
    return (
      <p className="mt-3 border-t border-gray-200 pt-2 text-xs text-gray-500">
        ขอบคุณที่ช่วยบอกครับ
      </p>
    )
  }

  if (stage === 'asking') {
    return (
      <div className="mt-3 border-t border-gray-200 pt-2">
        <p className="text-xs text-gray-500">ขอบคุณครับ · ถ้าบอกได้ว่าติดตรงไหน จะช่วยให้แก้ได้ตรงขึ้น</p>
        <p className="mt-1 text-xs text-gray-400">คำถามนี้ถูกบันทึกแบบไม่ระบุตัวตนเพื่อใช้ปรับปรุงระบบ</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {FEEDBACK_REASONS.map((reason) => (
            <button
              key={reason.key}
              type="button"
              onClick={() => giveReason(reason.key)}
              className={CHIP}
            >
              {reason.label}
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="mt-3 flex items-center gap-2 border-t border-gray-200 pt-2">
      <span className="text-xs text-gray-500">คำตอบนี้ช่วยได้ไหม</span>
      <button type="button" onClick={() => give(true)} className={THUMB} aria-label="คำตอบนี้ช่วยได้">
        <ThumbsUp className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => give(false)} className={THUMB} aria-label="คำตอบนี้ยังไม่ช่วย">
        <ThumbsDown className="h-4 w-4" />
      </button>
    </div>
  )
}

export default AnswerFeedback
