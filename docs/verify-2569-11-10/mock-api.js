(() => {
  // ── ข้อมูลจำลองของหน้ารายละเอียดหลักสูตร ─────────────────────────────
  // รูปแบบคัดมาจากคำตอบจริงของ /api/site/courses/:id และ /api/course-facts
  // (คีย์และชนิดข้อมูลเหมือนกันทุกช่อง) แต่ค่าถูกแต่งให้ครอบกรณีที่ต้องตรวจ
  const origFetch = window.__origFetch || window.fetch.bind(window);
  window.__origFetch = origFetch;

  const FULL = {
    id: 'mock-full',
    course_id: 'course-uuid-1',
    title: 'หลักสูตรวิทยาศาสตรบัณฑิต สาขาวิชาวิทยาการคอมพิวเตอร์',
    title_en: 'Bachelor of Science Program in Computer Science',
    description: 'คำอธิบายสั้นของหลักสูตรที่แสดงใต้ชื่อ',
    logo_url: null,
    careers: ['นักพัฒนาซอฟต์แวร์', 'นักวิเคราะห์ระบบ', 'ผู้ดูแลฐานข้อมูล'],
    detail: {
      level: 'ปริญญาตรี',
      duration: '4 ปี',
      type: 'ภาคปกติ',
      about: 'มุ่งผลิตบัณฑิตที่มีความรู้ด้านวิทยาการคอมพิวเตอร์ที่ทันสมัย',
      qualifications: ['สำเร็จการศึกษาระดับมัธยมศึกษาตอนปลายหรือเทียบเท่า'],
      admission_conditions: ['รอบที่ 1 แฟ้มสะสมผลงาน', 'รอบที่ 2 โควตา'],
      highlights: [
        { title: 'เรียนรู้จากโจทย์จริง', description: 'ทำโครงงานร่วมกับสถานประกอบการ' },
        'ฝึกงานในภาคอุตสาหกรรม'
      ],
      important_info: [
        { label: 'ค่าเล่าเรียนตลอดหลักสูตร', value: '96,000 บาท' },
        { label: 'สถานที่เรียน', value: 'อาคาร 5 ชั้น 3' },
        { label: 'ช่องที่ไม่มีค่า', value: '   ' }
      ],
      documents: [
        { name: 'หลักสูตรวิทยาการคอมพิวเตอร์ พ.ศ. 2561.pdf', type: 'PDF', size: '2.4 MB', url: 'https://example.org/mock.pdf' },
        { name: 'เอกสารที่ยังไม่มีไฟล์แนบ', type: 'PDF' }
      ],
      faculty: [
        {
          name: 'นัฐพงศ์ ส่งเนียม',
          nameTh: 'ผศ.ดร. นัฐพงศ์ ส่งเนียม',
          nameEn: 'Asst. Prof. Dr. Nattapong Songneam',
          positionTh: 'ผู้ช่วยศาสตราจารย์',
          roleTh: 'ประธานสาขาวิชา',
          positionEn: 'Assistant Professor',
          email: 'xnattapong@example.org',
          image: 'https://example.org/mock-teacher.png'
        },
        { name: 'อาจารย์ที่มีแต่ชื่อ' },
        { nameTh: 'สมชาย ใจดี', expertise: 'ปัญญาประดิษฐ์', email: 'somchai@example.org' }
      ],
      source_url: 'https://sci.pnru.ac.th/program_detail.php?id=1',
      source_checked_at: '27 ต.ค. 2569',
      full_conditions_url: 'https://example.org/full-conditions',
      qualifications_note: 'คุณสมบัติชุดนี้สรุปจากประกาศรับสมัครปีการศึกษา 2569',
      tuition_total: '96,000 บาท'
    }
  };

  // ข้อมูลเสริมจากเอกสาร — ตั้งใจให้ทับกับช่องที่แอดมินกรอกไว้แล้ว เพื่อดูว่าใครชนะ
  const FULL_FACTS = {
    level: 'ระดับจากเอกสาร (ต้องไม่ชนะ)',
    about: 'คำอธิบายจากเอกสาร (ต้องไม่ชนะ)',
    careers: ['อาชีพจากเอกสาร (ต้องไม่ถูกใช้)'],
    highlights: ['ไฮไลต์จากเอกสาร (ต้องไม่ชนะ)'],
    credits: '130 หน่วยกิต',
    language: 'ภาษาไทยและภาษาต่างประเทศ',
    tuition_per_semester: '12,000 บาท',
    degree: 'วท.บ. 4 ปี'
  };

  const EMPTY = {
    id: 'mock-empty',
    course_id: null,
    title: 'หลักสูตรที่ยังไม่มีใครกรอกข้อมูล',
    title_en: null,
    description: null,
    logo_url: null,
    careers: [],
    detail: {}
  };

  const OTHER = {
    id: 'mock-b',
    course_id: 'course-uuid-2',
    title: 'หลักสูตรศิลปศาสตรบัณฑิต สาขาวิชาคหกรรมศาสตร์',
    title_en: 'Bachelor of Arts Program in Home Economics',
    description: 'สาขาที่สองไว้ทดสอบการสลับสาขา',
    logo_url: null,
    careers: ['นักโภชนาการ'],
    detail: {
      level: 'ปริญญาตรี',
      duration: '4 ปี',
      about: 'คำอธิบายของสาขาที่สอง',
      qualifications: ['คุณสมบัติของสาขาที่สอง'],
      documents: [{ name: 'เอกสารของสาขาที่สอง.pdf', type: 'PDF', url: 'https://example.org/b.pdf' }],
      faculty: [{ nameTh: 'อาจารย์ของสาขาที่สอง', email: 'b@example.org' }],
      tuition_total: '88,000 บาท'
    }
  };

  const COURSES = { 'mock-full': FULL, 'mock-empty': EMPTY, 'mock-b': OTHER };
  const FACTS = { 'mock-full': FULL_FACTS, 'mock-empty': {}, 'mock-b': { tuition_per_semester: '11,000 บาท' } };

  // ปรับพฤติกรรมระหว่างตรวจได้: หน่วงคำตอบรายสาขา และสั่งให้โหลดไม่สำเร็จ
  window.__mock = { delayById: {}, fail: false, calls: [] };

  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  window.fetch = async (input, init) => {
    const url = String((input && input.url) || input);
    window.__mock.calls.push(url);

    const hit = url.match(/\/api\/site\/courses\/([^?]+)/);
    if (hit) {
      const id = decodeURIComponent(hit[1]);
      const wait = window.__mock.delayById[id] || 0;
      if (wait) await new Promise((r) => setTimeout(r, wait));
      if (window.__mock.fail) return json({ detail: 'ระบบยังอ่านข้อมูลหลักสูตรไม่ได้ในขณะนี้' }, 503);
      return COURSES[id] ? json(COURSES[id]) : json({ detail: 'not found' }, 404);
    }

    if (url.includes('/api/course-facts')) {
      const title = new URL(url, location.origin).searchParams.get('title');
      const key = Object.keys(COURSES).find((k) => COURSES[k].title === title);
      return json(FACTS[key] || {});
    }

    return origFetch(input, init);
  };

  return 'ติดตั้งข้อมูลจำลองแล้ว: ' + Object.keys(COURSES).join(', ');
})()
