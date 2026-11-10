import { Info } from 'lucide-react'

/** กล่อง "ข้อมูลสำคัญ" ในแถบข้าง — แถวทั้งหมดมาจาก buildSidebarRows() ใน lib/courseDetail */
const ImportantInfoBox = ({ rows }) => (
  <div className="rounded-[10px] border border-gray-200 bg-white p-6 lg:p-7">
    <div className="mb-5 flex items-center gap-2.5">
      <Info className="h-5 w-5 flex-shrink-0 text-pnru" />
      <h3 className="text-lg font-bold text-gray-900">ข้อมูลสำคัญ</h3>
    </div>
    <dl className="divide-y divide-gray-100">
      {rows.map((row, index) => (
        <div key={index} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
          <dt className="text-sm text-gray-500">{row.label}</dt>
          <dd
            className={`text-right text-sm ${
              row.strong ? 'font-bold text-gray-900' : 'font-medium text-gray-800'
            }`}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  </div>
)

export default ImportantInfoBox
