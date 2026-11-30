import { Component } from 'react'

// กันหน้าขาวทั้งเว็บเมื่อหน้าใดหน้าหนึ่งพังตอน render (เช่น API ส่งข้อมูลผิดรูป)
// ต้องเป็น class เพราะ React ยังไม่มี hook สำหรับจับ error ของลูก
class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error, info) {
    console.error('หน้าเว็บแสดงผลไม่ได้', error, info?.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <div role="alert" className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center bg-white">
        <h1 className="text-xl font-bold text-pnru">หน้านี้แสดงผลไม่ได้</h1>
        <p className="text-sm text-gray-600">ขออภัย เกิดข้อผิดพลาดระหว่างแสดงหน้านี้ ลองโหลดใหม่อีกครั้ง</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-full bg-primary text-white text-sm font-semibold"
          >
            โหลดหน้าใหม่
          </button>
          {/* ใช้ <a> ธรรมดาให้โหลดทั้งหน้า จะได้ล้างสถานะที่พังไปด้วย */}
          <a href="/" className="px-4 py-2 rounded-full border border-gray-300 text-sm font-semibold text-gray-700">
            กลับหน้าแรก
          </a>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
