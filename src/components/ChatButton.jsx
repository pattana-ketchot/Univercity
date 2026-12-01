import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Maximize2, MessageCircle, X } from 'lucide-react'
import ChatAdvisor from '../pages/ChatAdvisor'

// ปุ่มลอยมุมขวาล่าง กดแล้วเปิดหน้าต่างแชทกับ A.I.D.A. ซ้อนบนหน้าที่กำลังอ่านอยู่
// ผู้ใช้จึงถามได้โดยไม่ต้องออกจากหน้าหลักสูตรหรือหน้าเปรียบเทียบ
// ไม่แสดงตอนอยู่ในหน้าแชทอยู่แล้ว กันซ้อนทับปุ่มส่งข้อความ/ไมค์บนจอเล็ก
const ChatButton = () => {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  // สร้างหน้าต่างเมื่อเปิดครั้งแรก แล้วเก็บไว้ (ซ่อนด้วย CSS) — ปิดแล้วเปิดใหม่บทสนทนายังอยู่
  const [everOpened, setEverOpened] = useState(false)

  if (pathname === '/chat') return null

  const toggle = () => {
    setEverOpened(true)
    setOpen((v) => !v)
  }

  return (
    <>
      {everOpened && (
        <div
          role="dialog"
          aria-label="แชทกับ A.I.D.A."
          onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}
          // มือถือเต็มจอ จอกว้างเป็นกล่องเหนือปุ่มลอย
          className={`${open ? 'flex' : 'hidden'} fixed inset-0 z-50 flex-col overflow-hidden bg-white shadow-2xl sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[min(640px,calc(100dvh-8rem))] sm:w-[400px] sm:rounded-2xl sm:border sm:border-gray-200`}
        >
          <div className="absolute right-2 top-2 z-10 flex gap-1">
            <Link
              to="/chat"
              onClick={() => setOpen(false)}
              aria-label="เปิดแชทเต็มหน้า"
              className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-pnru"
            >
              <Maximize2 className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="ปิดหน้าต่างแชท"
              className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-pnru"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <ChatAdvisor embedded />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={open ? 'ปิดหน้าต่างแชท' : 'แชทกับ A.I.D.A.'}
        // มือถือ: หน้าต่างเต็มจอและมีปุ่มปิดของตัวเอง จึงซ่อนปุ่มลอยไม่ให้ทับปุ่มส่งข้อความ
        className={`chat-fab fixed right-4 sm:right-6 bottom-4 sm:bottom-6 z-50 ${open ? 'hidden sm:flex' : 'flex'} h-[52px] w-[52px] sm:h-[60px] sm:w-[60px] items-center justify-center rounded-full bg-pnru text-white shadow-lg transition-transform duration-200 hover:scale-105`}
      >
        {open ? <X className="h-6 w-6 sm:h-7 sm:w-7" /> : <MessageCircle className="h-6 w-6 sm:h-7 sm:w-7" />}
      </button>
    </>
  )
}

export default ChatButton
