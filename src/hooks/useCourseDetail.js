// โหลดข้อมูลหลักสูตรหนึ่งสาขาสำหรับหน้า /courses/:id
//
// แยกจากหน้าเว็บเพราะเป็นงานคนละอย่าง: ที่นี่ตัดสินว่า "ได้ข้อมูลอะไรมาบ้าง"
// ส่วนหน้าเว็บตัดสินว่า "จะวาดอะไร" · การอ่านสองแหล่งและลำดับของมันเคยอยู่ปนกับ JSX
// ยาว 600 บรรทัด ทำให้ตามไม่ออกว่าช่องไหนมาจากไหน

import { useEffect, useState } from 'react'
import { fetchSiteCourse } from '../lib/siteCourses'

export const useCourseDetail = (id) => {
  const [course, setCourse] = useState(null)
  const [facts, setFacts] = useState({})
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    const fetchCourse = async () => {
      setLoading(true)
      setNotFound(false)
      setFacts({})

      let data = null
      try {
        data = await fetchSiteCourse(id)
      } catch {
        // อ่านไม่ได้กับไม่มีหลักสูตรนี้ คนละเรื่องกัน แต่หน้านี้แสดงได้แบบเดียว
        data = null
      }

      if (!data) {
        setNotFound(true)
        setLoading(false)
        return
      }

      setCourse(data)
      setLoading(false)

      // เติมช่องที่ฐานข้อมูลของหน้าเว็บยังไม่มีคนกรอก ด้วยข้อมูลจากเอกสารหลักสูตร
      //
      // ช่องอย่างหน่วยกิต ภาษาที่ใช้สอน ค่าเทอม และรายชื่ออาจารย์ ถูกสกัดจากเอกสาร
      // มคอ.2 และประกาศของคณะไว้แล้วฝั่งหลังบ้าน ถ้าไม่ดึงมาหน้านี้จะขึ้นว่า
      // "ไม่ระบุ" ทุกช่องทั้งที่มีข้อมูลอยู่
      //
      // จับคู่ด้วยชื่อหลักสูตร ไม่ใช่รหัส เพราะฐานข้อมูลสองฝั่งใช้รหัสคนละชุดกัน
      // ล้มเหลวเมื่อไรก็แค่ไม่ได้ข้อมูลเสริม หน้ายังแสดงค่าจากฐานข้อมูลเดิมตามปกติ
      try {
        // ส่ง course_id ไปด้วยเมื่อมี เหตุผลเดียวกับหน้าเปรียบเทียบ — ชื่อสาขาอย่างเดียว
        // แยกระดับปริญญาไม่ได้ และสองหลักสูตรที่ชื่อเหมือนกันจะหยิบมาผิดเล่มได้
        const q = new URLSearchParams({ title: data.title })
        if (data.course_id) q.set('course_id', data.course_id)
        if (data.detail?.level) q.set('level', data.detail.level)
        const res = await fetch(`/api/course-facts?${q.toString()}`)
        if (res.ok) setFacts(await res.json())
      } catch {
        /* ไม่มีข้อมูลเสริมก็แสดงเท่าที่มี */
      }
    }

    fetchCourse()
  }, [id])

  return { course, facts, loading, notFound }
}
