/** แท็บที่ยังไม่มีข้อมูล — บอกให้รู้ว่าไม่มี ไม่ใช่ปล่อยพื้นที่ว่าง */
const EmptyState = ({ icon: Icon, text }) => (
  <div className="rounded-lg border border-dashed border-gray-200 bg-white p-10 text-center">
    <Icon className="mx-auto mb-3 h-8 w-8 text-gray-300" />
    <p className="text-sm text-gray-500">{text}</p>
  </div>
)

export default EmptyState
