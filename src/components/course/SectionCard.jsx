/** หัวข้อหนึ่งบล็อกในหน้ารายละเอียดหลักสูตร — bare = ไม่มีกรอบการ์ด */
const SectionCard = ({ icon: Icon, title, children, bare = false }) => (
  <section className={bare ? '' : 'rounded-lg border border-gray-200 bg-white p-5 lg:p-6'}>
    <div className="mb-4 flex items-center gap-2.5">
      <Icon className="h-5 w-5 flex-shrink-0 text-pnru" />
      <h2 className="text-lg font-bold text-gray-900 lg:text-xl">{title}</h2>
    </div>
    {children}
  </section>
)

export default SectionCard
