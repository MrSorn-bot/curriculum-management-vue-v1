<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseService } from '@/services/courseService'
import { majorService } from '@/services/majorService'
import { useAppAlert } from '@/composables/useAppAlert'
import type { CreateCourseRequest } from '@/models/course'
import type { Major } from '@/models/major'

const route = useRoute()
const router = useRouter()
const alert = useAppAlert()
const courseId = Number(route.params.courseId) || null
const saving = ref(false)
const majors = ref<Major[]>([])
const form = reactive<CreateCourseRequest>({
  ownerMajorId: null,
  courseCode: null,
  courseNameTh: '',
  courseNameEn: null,
  courseYear: null,
  credit: 0,
  lectureHours: 0,
  practiceHours: 0,
  selfStudyHours: 0,
  descriptionTh: null,
  descriptionEn: null,
  status: 'ACTIVE',
  courseType: 0,
})

const load = async () => {
  try {
    majors.value = (await majorService.getAll({ pageIndex: 1, pageSize: 500 })).data.data
    if (!courseId) return

    const { data } = await courseService.getById(courseId)
    if (data.courseType !== 0) {
      alert.error('รายการนี้เป็นหลักสูตรระยะสั้น กรุณาจัดการจากหน้าหลักสูตรระยะสั้น')
      await router.push('/short-course-transfers')
      return
    }
    Object.assign(form, data, { courseType: 0 })
  } catch {
    alert.error('ไม่สามารถโหลดข้อมูลรายวิชาได้')
  }
}

const save = async () => {
  const code = form.courseCode?.trim() || null
  if (!form.courseNameTh.trim() || !code) {
    alert.error('กรุณากรอกชื่อภาษาไทยและรหัสรายวิชา')
    return
  }
  if (form.courseYear !== null && (!Number.isInteger(form.courseYear) || form.courseYear < 2400 || form.courseYear > 2700)) {
    alert.error('ปีรายวิชาต้องอยู่ระหว่าง 2400-2700')
    return
  }

  saving.value = true
  try {
    const payload: CreateCourseRequest = {
      ...form,
      courseCode: code,
      courseNameTh: form.courseNameTh.trim(),
      courseNameEn: form.courseNameEn?.trim() || null,
      descriptionTh: form.descriptionTh?.trim() || null,
      descriptionEn: form.descriptionEn?.trim() || null,
      courseType: 0,
    }
    if (courseId) await courseService.update(courseId, payload)
    else await courseService.create(payload)
    alert.success('บันทึกข้อมูลรายวิชาสำเร็จ')
    await router.push('/courses')
  } catch {
    alert.error('บันทึกข้อมูลรายวิชาไม่สำเร็จ')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <section class="page">
    <header>
      <div>
        <h1>{{ courseId ? 'แก้ไขรายวิชา' : 'เพิ่มรายวิชา' }}</h1>
        <p>จัดการข้อมูลรายวิชาปกติ</p>
      </div>
      <button @click="router.push('/courses')">กลับ</button>
    </header>

    <form class="card grid" @submit.prevent="save">
      <label>รหัสรายวิชา<input v-model="form.courseCode" required /></label>

      <label>สาขาเจ้าของ
        <select v-model="form.ownerMajorId">
          <option :value="null">ไม่ระบุสาขาเจ้าของ</option>
          <option v-for="major in majors" :key="major.majorId" :value="major.majorId">
            {{ major.majorNameTh }}
          </option>
        </select>
      </label>
      <label>ปีรายวิชา<input v-model.number="form.courseYear" min="2400" max="2700" placeholder="เช่น 2569" type="number" /></label>
      <label>สถานะ
        <select v-model="form.status"><option>ACTIVE</option><option>INACTIVE</option></select>
      </label>
      <label class="full">ชื่อภาษาไทย<input v-model="form.courseNameTh" required /></label>
      <label class="full">ชื่อภาษาอังกฤษ<input v-model="form.courseNameEn" /></label>
      <label>หน่วยกิต<input v-model.number="form.credit" min="0" type="number" required /></label>
      <label>ทฤษฎี<input v-model.number="form.lectureHours" min="0" type="number" required /></label>
      <label>ปฏิบัติ<input v-model.number="form.practiceHours" min="0" type="number" required /></label>
      <label>ศึกษาด้วยตนเอง<input v-model.number="form.selfStudyHours" min="0" type="number" required /></label>
      <label class="full">คำอธิบายไทย<textarea v-model="form.descriptionTh" rows="4" /></label>
      <label class="full">คำอธิบายอังกฤษ<textarea v-model="form.descriptionEn" rows="4" /></label>
      <footer class="full">
        <button type="button" @click="router.push('/courses')">ยกเลิก</button>
        <button class="primary" :disabled="saving">{{ saving ? 'กำลังบันทึก...' : 'บันทึก' }}</button>
      </footer>
    </form>
  </section>
</template>

<style scoped>
.page{display:grid;gap:18px;max-width:980px}.page header,footer{display:flex;justify-content:space-between;align-items:center;gap:12px}.page h1,.page p{margin:0}.page p{color:#64748b}.card{padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#fff}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.grid label{display:grid;gap:6px;font-weight:600}.full{grid-column:span 2}input,select,textarea{box-sizing:border-box;width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:9px;font:inherit}button{padding:9px 14px;border:0;border-radius:9px;cursor:pointer}.primary{background:#2563eb;color:#fff}@media(max-width:680px){.grid{grid-template-columns:1fr}.full{grid-column:auto}}
</style>
