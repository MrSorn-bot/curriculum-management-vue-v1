<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { courseService } from '@/services/courseService'
import { courseCodeRequestService } from '@/services/courseCodeRequestService'
import type { Course } from '@/models/course'
import type { CourseCodeRequest, CreateCourseCodeRequestRequest } from '@/models/course-code-request'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const canManage = computed(() =>
  (authStore.user?.roles ?? []).some((role) => role === 'Staff' || role === 'Admin'),
)
const contextualCourseId = computed(() => {
  const value = Number(route.query.courseId)
  return Number.isInteger(value) && value > 0 ? value : null
})
const isContextual = computed(() => contextualCourseId.value !== null)
const selectedCourse = computed(() =>
  courses.value.find((course) => course.courseId === contextualCourseId.value),
)

const requests = ref<CourseCodeRequest[]>([])
const courses = ref<Course[]>([])
const loading = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const search = ref('')
const filterCourseId = ref<number | null>(null)
const isFormOpen = ref(false)
const editingId = ref<number | null>(null)
const form = reactive<CreateCourseCodeRequestRequest>({
  courseId: 0,
  requesterUnit: '',
  requestDate: null,
  remark: null,
})

const getLocalDate = () => {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

const loadCourses = async () => {
  courses.value = (await courseService.getAll({ pageIndex: 1, pageSize: 100 })).data.data
}

const loadRequests = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    requests.value = (await courseCodeRequestService.getAll({
      search: search.value.trim() || null,
      courseId: contextualCourseId.value ?? filterCourseId.value,
      pageIndex: 1,
      pageSize: 100,
    })).data.data
  } catch {
    errorMessage.value = 'โหลดข้อมูลผู้ขอรหัสรายวิชาไม่สำเร็จ'
  } finally { loading.value = false }
}

const resetForm = () => {
  editingId.value = null
  Object.assign(form, {
    courseId: contextualCourseId.value ?? filterCourseId.value ?? 0,
    requesterUnit: '',
    requestDate: getLocalDate(),
    remark: null,
  })
}

const openCreateForm = () => { resetForm(); isFormOpen.value = true }
const openEditForm = (item: CourseCodeRequest) => {
  editingId.value = item.courseCodeRequestId
  Object.assign(form, {
    courseId: item.courseId,
    requesterUnit: item.requesterUnit ?? '',
    requestDate: item.requestDate?.slice(0, 10) ?? null,
    remark: item.remark,
  })
  isFormOpen.value = true
}

const submitForm = async () => {
  errorMessage.value = ''
  if (contextualCourseId.value !== null) form.courseId = contextualCourseId.value
  if (form.courseId <= 0) { errorMessage.value = 'กรุณาเลือกรายวิชา'; return }
  if (!form.requesterUnit.trim()) { errorMessage.value = 'กรุณากรอกหน่วยงานที่ขอ'; return }
  saving.value = true
  try {
    const payload: CreateCourseCodeRequestRequest = {
      courseId: form.courseId,
      requesterUnit: form.requesterUnit.trim(),
      requestDate: form.requestDate || null,
      remark: form.remark?.trim() || null,
    }
    if (editingId.value !== null) await courseCodeRequestService.update(editingId.value, payload)
    else await courseCodeRequestService.create(payload)
    isFormOpen.value = false
    await loadRequests()
  } catch {
    errorMessage.value = 'บันทึกข้อมูลผู้ขอรหัสรายวิชาไม่สำเร็จ'
  } finally { saving.value = false }
}

const removeRequest = async (id: number) => {
  if (!confirm('ต้องการลบรายการนี้หรือไม่?')) return
  try { await courseCodeRequestService.remove(id); await loadRequests() }
  catch { errorMessage.value = 'ลบข้อมูลผู้ขอรหัสรายวิชาไม่สำเร็จ' }
}

const formatDate = (value: string | null) => value
  ? new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(new Date(value)) : '-'

onMounted(async () => {
  try {
    await loadCourses()
    if (contextualCourseId.value !== null) filterCourseId.value = contextualCourseId.value
    await loadRequests()
  } catch { errorMessage.value = 'โหลดข้อมูลสำหรับหน้านี้ไม่สำเร็จ' }
})
</script>

<template>
  <section class="page">
    <nav v-if="isContextual" class="breadcrumb">
      <RouterLink to="/courses">รายวิชา</RouterLink><span>›</span><span>ผู้ขอรหัสรายวิชา</span>
    </nav>
    <div class="page-header">
      <div>
        <h1>{{ isContextual ? `ผู้ขอรหัสรายวิชา: ${selectedCourse?.courseCode ?? ''}` : 'ผู้ขอรหัสรายวิชา' }}</h1>
        <p>{{ isContextual ? selectedCourse?.courseNameTh : 'บันทึกหน่วยงาน วันที่ขอ และหมายเหตุ' }}</p>
      </div>
      <div class="header-actions">
        <button v-if="isContextual" type="button" @click="router.push('/courses')">กลับไปรายวิชา</button>
        <button v-if="canManage" class="primary" type="button" @click="openCreateForm">เพิ่มรายการ</button>
      </div>
    </div>

    <div class="toolbar">
      <select v-if="!isContextual" v-model.number="filterCourseId" @change="loadRequests">
        <option :value="null">ทุกรายวิชา</option>
        <option v-for="course in courses" :key="course.courseId" :value="course.courseId">{{ course.courseCode }} - {{ course.courseNameTh }}</option>
      </select>
      <input v-model="search" type="search" placeholder="ค้นหาหน่วยงาน หมายเหตุ รหัสหรือชื่อรายวิชา" @keyup.enter="loadRequests" />
      <button type="button" @click="loadRequests">ค้นหา</button>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
    <div class="table-card"><table>
      <thead><tr><th>รหัสรายวิชา</th><th>ชื่อรายวิชา</th><th>หน่วยงานที่ขอ</th><th>วันที่ขอ</th><th>หมายเหตุ</th><th v-if="canManage">จัดการ</th></tr></thead>
      <tbody>
        <tr v-if="loading"><td :colspan="canManage ? 6 : 5">กำลังโหลดข้อมูล...</td></tr>
        <tr v-else-if="requests.length === 0"><td :colspan="canManage ? 6 : 5">ไม่พบข้อมูล</td></tr>
        <tr v-for="item in requests" :key="item.courseCodeRequestId">
          <td><strong>{{ item.courseCode || '-' }}</strong></td><td>{{ item.courseNameTh || '-' }}</td>
          <td>{{ item.requesterUnit || '-' }}</td><td>{{ formatDate(item.requestDate) }}</td><td>{{ item.remark || '-' }}</td>
          <td v-if="canManage" class="actions"><button type="button" @click="openEditForm(item)">แก้ไข</button><button class="danger" type="button" @click="removeRequest(item.courseCodeRequestId)">ลบ</button></td>
        </tr>
      </tbody>
    </table></div>

    <div v-if="isFormOpen" class="modal-backdrop" @click.self="isFormOpen = false">
      <form class="modal form-grid" @submit.prevent="submitForm">
        <div class="modal-header full"><h2>{{ editingId === null ? 'เพิ่ม' : 'แก้ไข' }}ข้อมูลผู้ขอรหัสรายวิชา</h2><button type="button" @click="isFormOpen = false">ปิด</button></div>
        <p v-if="isContextual" class="context-note full">{{ selectedCourse?.courseCode }} - {{ selectedCourse?.courseNameTh }}</p>
        <label v-if="!isContextual" class="full">รายวิชา<select v-model.number="form.courseId" required><option :value="0">-- เลือกรายวิชา --</option><option v-for="course in courses" :key="course.courseId" :value="course.courseId">{{ course.courseCode }} - {{ course.courseNameTh }}</option></select></label>
        <label class="full">หน่วยงานที่ขอ<input v-model="form.requesterUnit" required /></label>
        <label>วันที่ขอ<input v-model="form.requestDate" type="date" required /></label>
        <label class="full">หมายเหตุ<textarea v-model="form.remark" rows="4" /></label>
        <div class="form-actions full"><button type="button" @click="isFormOpen = false">ยกเลิก</button><button class="primary" :disabled="saving">{{ saving ? 'กำลังบันทึก...' : 'บันทึก' }}</button></div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.page-header,.toolbar,.form-actions,.modal-header,.header-actions,.breadcrumb{display:flex;gap:12px;justify-content:space-between;align-items:center}.breadcrumb{justify-content:flex-start;margin-bottom:14px;color:#64748b}.breadcrumb a{color:#2563eb;text-decoration:none}.page-header{margin-bottom:24px}.page-header h1,.modal-header h2{margin:0}.page-header p{margin:6px 0 0;color:#64748b}.toolbar{justify-content:flex-start;flex-wrap:wrap;margin-bottom:16px}.toolbar select{width:300px}.toolbar input{width:430px}input,select,textarea{width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font:inherit}button{padding:9px 14px;border:0;border-radius:10px;background:#e2e8f0;cursor:pointer}.primary{background:#2563eb;color:#fff}.danger{background:#ef4444;color:#fff}.table-card{background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:auto}table{width:100%;min-width:850px;border-collapse:collapse}th,td{padding:12px 14px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:top}th{background:#f8fafc}.actions{white-space:nowrap}.actions button+button{margin-left:6px}.error{color:#dc2626}.modal-backdrop{position:fixed;inset:0;background:#0f172a88;display:grid;place-items:center;padding:24px;z-index:10}.modal{width:min(700px,100%);max-height:90vh;overflow:auto;background:#fff;border-radius:18px;padding:24px}.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.form-grid label{display:grid;gap:6px;font-weight:600}.full{grid-column:span 2}.form-actions{justify-content:flex-end}.context-note{margin:0;padding:10px 12px;border-radius:10px;background:#eff6ff;color:#1e40af}@media(max-width:700px){.form-grid{grid-template-columns:1fr}.full{grid-column:span 1}.toolbar input,.toolbar select{width:100%}.page-header{align-items:flex-start;flex-direction:column}}
</style>
