<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import axios from 'axios'
import { courseService } from '@/services/courseService'
import { majorService } from '@/services/majorService'
import { isPlaceholderShortCourseCode, shortCourseReference } from '@/utils/courseDisplay'
import type { CreateCourseRequest, UpdateCourseRequest } from '@/models/course'
import type { Major } from '@/models/major'

const props = defineProps<{
  open: boolean
  courseId: number | null
}>()

const emit = defineEmits<{
  close: []
  saved: []
}>()

const loading = ref(false)
const saving = ref(false)
const error = ref('')
const majors = ref<Major[]>([])
const form = reactive<CreateCourseRequest>({
  ownerMajorId: null,
  externalOwnerName: null,
  courseCode: null,
  courseNameTh: '',
  courseNameEn: null,
  credit: 0,
  lectureHours: 0,
  practiceHours: 0,
  selfStudyHours: 0,
  descriptionTh: null,
  descriptionEn: null,
  status: 'ACTIVE',
  courseType: 1,
})

const isEditing = computed(() => props.courseId !== null)
const courseReference = computed(() => props.courseId
  ? shortCourseReference(props.courseId, form.courseCode)
  : '')

const apiError = (reason: unknown, fallback: string) =>
  axios.isAxiosError(reason) && typeof reason.response?.data?.message === 'string'
    ? reason.response.data.message
    : fallback

const resetForm = () => {
  Object.assign(form, {
    ownerMajorId: null,
    externalOwnerName: null,
    courseCode: null,
    courseNameTh: '',
    courseNameEn: null,
    credit: 0,
    lectureHours: 0,
    practiceHours: 0,
    selfStudyHours: 0,
    descriptionTh: null,
    descriptionEn: null,
    status: 'ACTIVE',
    courseType: 1,
  })
}

const loadMajors = async () => {
  majors.value = (await majorService.getAll({ pageIndex: 1, pageSize: 500 })).data.data
}

const loadCourse = async () => {
  if (!props.courseId) return
  loading.value = true
  error.value = ''
  try {
    const { data } = await courseService.getById(props.courseId)
    if (data.courseType !== 1) {
      error.value = 'รายการที่เลือกไม่ใช่หลักสูตร/รายวิชาระยะสั้น'
      return
    }
    Object.assign(form, {
      ownerMajorId: data.ownerMajorId,
      externalOwnerName: data.externalOwnerName,
      courseCode: isPlaceholderShortCourseCode(data.courseCode) ? null : data.courseCode,
      courseNameTh: data.courseNameTh,
      courseNameEn: data.courseNameEn,
      credit: data.credit,
      lectureHours: data.lectureHours,
      practiceHours: data.practiceHours,
      selfStudyHours: data.selfStudyHours,
      descriptionTh: data.descriptionTh,
      descriptionEn: data.descriptionEn,
      status: data.status,
      courseType: 1,
    })
  } catch (reason) {
    error.value = apiError(reason, 'โหลดข้อมูลหลักสูตรระยะสั้นไม่สำเร็จ')
  } finally {
    loading.value = false
  }
}

watch(() => [props.open, props.courseId] as const, ([open, courseId]) => {
  if (!open) return
  loading.value = true
  error.value = ''
  void (async () => {
    try {
      await loadMajors()
      if (courseId) await loadCourse()
      else resetForm()
    } catch (reason) {
      error.value = apiError(reason, 'โหลดข้อมูลสำหรับแบบฟอร์มไม่สำเร็จ')
    } finally {
      loading.value = false
    }
  })()
})

const save = async () => {
  if (saving.value) return
  const courseCode = form.courseCode?.trim() || null
  if (!form.courseNameTh.trim()) {
    error.value = 'กรุณากรอกชื่อหลักสูตร/รายวิชาระยะสั้นภาษาไทย'
    return
  }
  if (form.ownerMajorId === null && !form.externalOwnerName?.trim()) {
    error.value = 'กรุณาเลือกสาขาเจ้าของ หรือระบุหน่วยงานเจ้าของ'
    return
  }
  if (isPlaceholderShortCourseCode(courseCode)) {
    error.value = 'ห้ามใช้เลข 0, 1 หรือ 2 เป็นเลขอ้างอิงชั่วคราว'
    return
  }
  const hours = [form.credit, form.lectureHours, form.practiceHours, form.selfStudyHours]
  if (hours.some((value) => !Number.isFinite(value) || value < 0)) {
    error.value = 'หน่วยกิตและจำนวนชั่วโมงต้องเป็นศูนย์หรือมากกว่า'
    return
  }

  saving.value = true
  error.value = ''
  try {
    const payload: CreateCourseRequest | UpdateCourseRequest = {
      ownerMajorId: form.ownerMajorId,
      externalOwnerName: form.ownerMajorId === null ? form.externalOwnerName?.trim() || null : null,
      courseCode,
      courseNameTh: form.courseNameTh.trim(),
      courseNameEn: form.courseNameEn?.trim() || null,
      credit: form.credit,
      lectureHours: form.lectureHours,
      practiceHours: form.practiceHours,
      selfStudyHours: form.selfStudyHours,
      descriptionTh: form.descriptionTh?.trim() || null,
      descriptionEn: form.descriptionEn?.trim() || null,
      status: form.status,
      courseType: 1,
    }
    if (props.courseId) await courseService.update(props.courseId, payload)
    else await courseService.create(payload)
    emit('saved')
    emit('close')
  } catch (reason) {
    error.value = apiError(reason, 'บันทึกข้อมูลหลักสูตรระยะสั้นไม่สำเร็จ')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div v-if="open" class="backdrop" @click.self="emit('close')">
    <form class="modal" @submit.prevent="save">
      <header>
        <div>
          <h2>{{ isEditing ? 'แก้ไขหลักสูตรระยะสั้น' : 'เพิ่มหลักสูตรระยะสั้น' }}</h2>
          <p v-if="courseReference">เลขอ้างอิงปัจจุบัน: {{ courseReference }}</p>
        </div>
        <button type="button" class="ghost" @click="emit('close')">ปิด</button>
      </header>

      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="loading" class="muted">กำลังโหลดข้อมูล...</p>
      <template v-else>
        <div class="grid">
          <label class="full">สาขาเจ้าของ
            <select v-model="form.ownerMajorId">
              <option :value="null">ไม่มีสาขาเจ้าของในระบบ / หน่วยงานภายนอก</option>
              <option v-for="major in majors" :key="major.majorId" :value="major.majorId">
                {{ major.majorNameTh }}
              </option>
            </select>
          </label>
          <label v-if="form.ownerMajorId === null" class="full">หน่วยงานเจ้าของ
            <input v-model="form.externalOwnerName" placeholder="ระบุเมื่อไม่มีสาขาเจ้าของในระบบ" required />
          </label>
          <label class="full">ชื่อหลักสูตร/รายวิชาระยะสั้นภาษาไทย
            <input v-model="form.courseNameTh" required />
          </label>
          <label class="full">ชื่อภาษาอังกฤษ
            <input v-model="form.courseNameEn" />
          </label>
          <label>เลขอ้างอิง (ถ้ามี)
            <input v-model="form.courseCode" placeholder="เว้นว่างได้หากไม่มีรหัสจริง" />
          </label>
          <label>สถานะ
            <select v-model="form.status"><option>ACTIVE</option><option>INACTIVE</option></select>
          </label>
          <label>หน่วยกิต
            <input v-model.number="form.credit" type="number" min="0" required />
          </label>
          <label>ทฤษฎี
            <input v-model.number="form.lectureHours" type="number" min="0" required />
          </label>
          <label>ปฏิบัติ
            <input v-model.number="form.practiceHours" type="number" min="0" required />
          </label>
          <label>ศึกษาด้วยตนเอง
            <input v-model.number="form.selfStudyHours" type="number" min="0" required />
          </label>
          <label class="full">คำอธิบายภาษาไทย
            <textarea v-model="form.descriptionTh" rows="4" />
          </label>
          <label class="full">คำอธิบายภาษาอังกฤษ
            <textarea v-model="form.descriptionEn" rows="4" />
          </label>
        </div>
        <footer>
          <button type="button" @click="emit('close')">ยกเลิก</button>
          <button class="primary" :disabled="saving">
            {{ saving ? 'กำลังบันทึก...' : 'บันทึก' }}
          </button>
        </footer>
      </template>
    </form>
  </div>
</template>

<style scoped>
.backdrop{position:fixed;z-index:60;inset:0;display:grid;place-items:center;padding:20px;background:#0f172a88}.modal{width:min(800px,96vw);max-height:92vh;overflow:auto;padding:24px;border-radius:14px;background:#fff}.modal header,footer{display:flex;justify-content:space-between;align-items:center;gap:12px}.modal h2,.modal p{margin:0}.modal header p,.muted{margin-top:4px;color:#64748b}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}.grid label{display:grid;gap:6px;font-weight:600}.full{grid-column:span 2}input,select,textarea{width:100%;box-sizing:border-box;padding:9px;border:1px solid #cbd5e1;border-radius:8px;font:inherit}button{padding:8px 12px;border:0;border-radius:8px;cursor:pointer}button:disabled{opacity:.5;cursor:not-allowed}.primary{background:#2563eb;color:#fff}.ghost{background:transparent}.error{margin-top:14px!important;padding:10px;border-radius:8px;background:#fef2f2;color:#dc2626;white-space:pre-line}@media(max-width:640px){.grid{grid-template-columns:1fr}.full{grid-column:auto}.modal{padding:16px}}
</style>
