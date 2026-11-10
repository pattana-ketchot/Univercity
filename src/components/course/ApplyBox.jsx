import { ExternalLink } from 'lucide-react'

/**
 * ปุ่มสมัครเรียน
 *
 * ส่งต่อไปที่ระบบรับสมัครของมหาวิทยาลัย ระบบนี้ไม่รับสมัครเองและไม่เก็บข้อมูลผู้สมัคร
 * เปิดแท็บใหม่เพราะเป็นเว็บคนละที่ คนอ่านยังต้องกลับมาดูหน้าหลักสูตรต่อได้
 */
const ApplyBox = ({ applyUrl }) => (
  <div className="mt-4 rounded-[10px] border border-gray-200 bg-white p-6 lg:p-7">
    <h3 className="text-base font-bold text-gray-900">สนใจสมัครเรียน</h3>
    <p className="mt-1.5 text-sm leading-relaxed text-gray-500">
      สมัครผ่านระบบรับสมัครนักศึกษาของมหาวิทยาลัยราชภัฏพระนคร
    </p>
    <a
      href={applyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-4 flex items-center justify-center gap-2 rounded-full border-2 border-green-800 bg-green-800 px-5 py-2.5 font-medium text-white transition-colors hover:border-green-900 hover:bg-green-900"
    >
      สมัครเรียน
      <ExternalLink className="h-4 w-4" />
    </a>
  </div>
)

export default ApplyBox
