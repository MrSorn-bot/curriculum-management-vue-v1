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
  <section class="grid max-w-5xl gap-5 text-slate-900">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="m-0 text-3xl font-bold text-blue-950">{{ courseId ? 'แก้ไขรายวิชา' : 'เพิ่มรายวิชา' }}</h1>
        <p class="mt-1.5 text-slate-500">จัดการข้อมูลรายวิชาปกติ</p>
      </div>
      <button
        class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
        @click="router.push('/courses')">กลับ</button>
    </header>

    <form class="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2"
      @submit.prevent="save">
      <label class="grid gap-1.5 font-semibold text-slate-700">รหัสรายวิชา<input v-model="form.courseCode"
          class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          required /></label>
      <label class="grid gap-1.5 font-semibold text-slate-700">สาขาเจ้าของ<select v-model="form.ownerMajorId"
          class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal">
          <option :value="null">ไม่ระบุสาขาเจ้าของ</option>
          <option v-for="major in majors" :key="major.majorId" :value="major.majorId">{{ major.majorNameTh }}</option>
        </select></label>
      <label class="grid gap-1.5 font-semibold text-slate-700">ปีรายวิชา<input v-model.number="form.courseYear"
          class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal" min="2400" max="2700"
          placeholder="เช่น 2569" type="number" /></label>
      <label class="grid gap-1.5 font-semibold text-slate-700">สถานะ<select v-model="form.status"
          class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal">
          <option>ACTIVE</option>
          <option>INACTIVE</option>
        </select></label>
      <label class="grid gap-1.5 font-semibold text-slate-700 md:col-span-2">ชื่อภาษาไทย<input
          v-model="form.courseNameTh" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"
          required /></label>
      <label class="grid gap-1.5 font-semibold text-slate-700 md:col-span-2">ชื่อภาษาอังกฤษ<input
          v-model="form.courseNameEn"
          class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal" /></label>
      <label class="grid gap-1.5 font-semibold text-slate-700">หน่วยกิต<input v-model.number="form.credit"
          class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal" min="0" type="number"
          required /></label>
      <label class="grid gap-1.5 font-semibold text-slate-700">ทฤษฎี<input v-model.number="form.lectureHours"
          class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal" min="0" type="number"
          required /></label>
      <label class="grid gap-1.5 font-semibold text-slate-700">ปฏิบัติ<input v-model.number="form.practiceHours"
          class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal" min="0" type="number"
          required /></label>
      <label class="grid gap-1.5 font-semibold text-slate-700">ศึกษาด้วยตนเอง<input v-model.number="form.selfStudyHours"
          class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal" min="0" type="number"
          required /></label>
      <label class="grid gap-1.5 font-semibold text-slate-700 md:col-span-2">คำอธิบายไทย<textarea
          v-model="form.descriptionTh" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"
          rows="4" /></label>
      <label class="grid gap-1.5 font-semibold text-slate-700 md:col-span-2">คำอธิบายอังกฤษ<textarea
          v-model="form.descriptionEn" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"
          rows="4" /></label>
      <footer class="flex justify-end gap-2 md:col-span-2"><button
          class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
          type="button" @click="router.push('/courses')">ยกเลิก</button><button
          class="rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          :disabled="saving">{{ saving ? 'กำลังบันทึก...' : 'บันทึก' }}</button></footer>
    </form>
  </section>
</template>
