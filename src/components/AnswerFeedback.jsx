import { useState } from 'react'
import { ThumbsDown, ThumbsUp } from 'lucide-react'
import { sendAnswerFeedback } from '../lib/answerFeedback'

// แถวให้คะแนนคำตอบ AI — "คำตอบนี้ช่วยได้ไหม" ใต้ปุ่มข้อมูลเพิ่มเติม
//
// ทำไมต้องมี
// ---------
// ทุกวันนี้เรารู้ว่าระบบตอบดีแค่ไหนจากชุดประเมินที่เราเขียนเองเท่านั้น ไม่ได้รู้จาก
// คนที่ใช้จริง · ปุ่มสองปุ่มนี้คือทางเดียวที่ผู้ใช้บอกเราได้โดยไม่ต้องพิมพ์อะไรเลย
//
// กติกาของแถวนี้
// -------------
//   - กดได้ครั้งเดียวต่อคำตอบหนึ่งใบ กดแล้วเปลี่ยนเป็นคำขอบคุณ ไม่ให้กดสลับไปมา
//     เพราะตัวเลขที่ได้ควรเป็น "ความเห็นแรก" ไม่ใช่ผลของการกดเล่น
//   - ขึ้นคำขอบคุณทันทีที่กด ไม่รอเซิร์ฟเวอร์ และไม่แสดงข้อผิดพลาดใด ๆ ให้ผู้ใช้เห็น
//     ส่งไม่สำเร็จคือเรื่องของเรา ไม่ใช่เรื่องที่ผู้ใช้ต้องมารับรู้หรือแก้ให้
//   - ไม่แสดงบนคำตอบที่ยังพิมพ์ไม่จบและคำตอบที่เป็นข้อความขัดข้อง (ดู ChatAdvisor)

const BUTTON =
  'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition-colors hover:border-pnru hover:text-pnru'

const AnswerFeedback = ({ source }) => {
  // null = ยังไม่ได้ให้คะแนน · 'up' / 'down' = ให้แล้ว เก็บไว้เพื่อไม่ให้กดซ้ำ
  const [given, setGiven] = useState(null)

  const give = (helpful) => {
    setGiven(helpful ? 'up' : 'down')
    // ไม่ await โดยเจตนา — ผลของการส่งไม่มีผลกับสิ่งที่ผู้ใช้เห็น
    sendAnswerFeedback(source, helpful)
  }

  if (given) {
    return (
      <p className="mt-3 border-t border-gray-200 pt-2 text-xs text-gray-500">
        ขอบคุณที่ช่วยบอกครับ
      </p>
    )
  }

  return (
    <div className="mt-3 flex items-center gap-2 border-t border-gray-200 pt-2">
      <span className="text-xs text-gray-500">คำตอบนี้ช่วยได้ไหม</span>
      <button type="button" onClick={() => give(true)} className={BUTTON} aria-label="คำตอบนี้ช่วยได้">
        <ThumbsUp className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => give(false)} className={BUTTON} aria-label="คำตอบนี้ยังไม่ช่วย">
        <ThumbsDown className="h-4 w-4" />
      </button>
    </div>
  )
}

export default AnswerFeedback
