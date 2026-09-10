<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { courseService } from '@/services/courseService'
import { useAutoFilter } from '@/composables/useAutoFilter'
import { majorService } from '@/services/majorService'
import { courseReference, isPlaceholderShortCourseCode } from '@/utils/courseDisplay'

import type {
  Course,
  CreateCourseRequest,
  UpdateCourseRequest,
} from '@/models/course'
import type { Major } from '@/models/major'

const courses = ref<Course[]>([])
const route = useRoute()
const router = useRouter()
const majors = ref<Major[]>([])

const loading = ref(false)
const errorMessage = ref('')

const isFormOpen = ref(false)
const editingId = ref<number | null>(null)

const search = ref('')
const filterOwnerMajorId = ref<number | null>(null)
const filterStatus = ref<string | null>(null)
const filterCourseType = ref<0 | 1 | null>(null)

const courseTypeOptions = [
  { value: 0 as const, label: 'รายวิชาปกติ' },
  { value: 1 as const, label: 'รายวิชา/หลักสูตรระยะสั้น' },
]

const form = reactive<CreateCourseRequest>({
  ownerMajorId: null,
  externalOwnerName: null,

  courseCode: '',
  courseNameTh: '',
  courseNameEn: null,

  credit: 0,
  lectureHours: 0,
  practiceHours: 0,
  selfStudyHours: 0,

  descriptionTh: null,
  descriptionEn: null,

  status: 'ACTIVE',
  courseType: 0,
})

const loadMajors = async () => {
  const response = await majorService.getAll({
    pageIndex: 1,
    pageSize: 500,
  })

  majors.value = response.data.data
}

const loadCourses = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await courseService.getAll({
      search: search.value || null,
      ownerMajorId: filterOwnerMajorId.value,
      status: filterStatus.value,
      courseType: filterCourseType.value,
      pageIndex: 1,
      pageSize: 100,
    })

    courses.value = response.data.data
  } catch {
    errorMessage.value = 'โหลดข้อมูลรายวิชาไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  editingId.value = null

  form.ownerMajorId = filterOwnerMajorId.value
  form.externalOwnerName = null

  form.courseCode = ''
  form.courseNameTh = ''
  form.courseNameEn = null

  form.credit = 0
  form.lectureHours = 0
  form.practiceHours = 0
  form.selfStudyHours = 0

  form.descriptionTh = null
  form.descriptionEn = null

  form.status = 'ACTIVE'
  form.courseType = 0
}

const openCreateForm = () => {
  resetForm()
  isFormOpen.value = true
}

const openFormFromQuery = async () => {
  const requestedCourseType = route.query.courseType === '1' ? 1 : 0

  if (route.query.create === 'true') {
    resetForm()
    form.courseType = requestedCourseType
    filterCourseType.value = requestedCourseType
    isFormOpen.value = true
    return
  }

  const editCourseId = Number(route.query.editCourseId)
  if (!Number.isInteger(editCourseId) || editCourseId <= 0) return

  try {
    const course = (await courseService.getById(editCourseId)).data
    if (route.query.courseType === '1' && course.courseType !== 1) {
      errorMessage.value = 'รายการที่เลือกไม่ใช่หลักสูตร/รายวิชาระยะสั้น'
      return
    }
    filterCourseType.value = course.courseType
    openEditForm(course)
  } catch {
    errorMessage.value = 'ไม่พบรายวิชาหรือหลักสูตรที่ต้องการแก้ไข'
  }
}

const getSafeReturnPath = () => {
  const value = Array.isArray(route.query.returnTo)
    ? route.query.returnTo[0]
    : route.query.returnTo
  if (value === '/short-course-transfers') return value
  return typeof value === 'string' && /^\/short-course-transfers\/source\/\d+$/.test(value)
    ? value
    : null
}

const openEditForm = (item: Course) => {
  editingId.value = item.courseId

  form.ownerMajorId = item.ownerMajorId
  form.externalOwnerName = item.externalOwnerName

  form.courseCode = item.courseType === 1 && isPlaceholderShortCourseCode(item.courseCode)
    ? null
    : item.courseCode
  form.courseNameTh = item.courseNameTh
  form.courseNameEn = item.courseNameEn

  form.credit = item.credit
  form.lectureHours = item.lectureHours
  form.practiceHours = item.practiceHours
  form.selfStudyHours = item.selfStudyHours

  form.descriptionTh = item.descriptionTh
  form.descriptionEn = item.descriptionEn

  form.status = item.status
  form.courseType = item.courseType

  isFormOpen.value = true
}

const handleOwnerMajorChange = () => {
  if (form.ownerMajorId !== null) {
    form.externalOwnerName = null
  }
}

const getOwnerName = (item: Course) => {
  if (item.ownerMajorId !== null) {
    if (item.ownerMajorNameTh) {
      return item.ownerMajorNameTh
    }

    const major = majors.value.find(
      (majorItem) => majorItem.majorId === item.ownerMajorId,
    )

    return major?.majorNameTh ?? `ID: ${item.ownerMajorId}`
  }

  return item.externalOwnerName || 'หน่วยงานภายนอก'
}

const getCourseTypeLabel = (value: 0 | 1) => {
  const option = courseTypeOptions.find((item) => item.value === value)

  return option?.label ?? '-'
}

const validateForm = () => {
  const normalizedCourseCode = form.courseCode?.trim() || null
  if (
    form.ownerMajorId === null &&
    !form.externalOwnerName?.trim()
  ) {
    errorMessage.value =
      'กรุณาระบุชื่อหน่วยงานเจ้าของรายวิชา กรณีไม่มีสาขาเจ้าของในระบบ'
    return false
  }

  if (form.courseType === 0 && !normalizedCourseCode) {
    errorMessage.value = 'กรุณากรอกรหัสรายวิชา'
    return false
  }

  if (form.courseType === 1 && isPlaceholderShortCourseCode(normalizedCourseCode)) {
    errorMessage.value = 'ห้ามใช้เลข 0, 1 หรือ 2 เป็นรหัสชั่วคราว หากไม่มีเลขอ้างอิงจริงให้เว้นว่าง'
    return false
  }

  if (!form.courseNameTh.trim()) {
    errorMessage.value = 'กรุณากรอกชื่อรายวิชาภาษาไทย'
    return false
  }

  const isDuplicateCourseCode = courses.value.some((item) => {
    return (
      normalizedCourseCode !== null &&
      item.courseCode?.trim() === normalizedCourseCode &&
      item.courseId !== editingId.value
    )
  })

  if (isDuplicateCourseCode) {
    errorMessage.value = 'รหัสรายวิชานี้มีอยู่แล้ว'
    return false
  }

  return true
}

const buildPayload = (): CreateCourseRequest | UpdateCourseRequest => {
  return {
    ownerMajorId: form.ownerMajorId,

    externalOwnerName:
      form.ownerMajorId === null
        ? form.externalOwnerName?.trim() || null
        : null,

    courseCode: form.courseCode?.trim() || null,
    courseNameTh: form.courseNameTh.trim(),
    courseNameEn: form.courseNameEn?.trim() || null,

    credit: form.credit,
    lectureHours: form.lectureHours,
    practiceHours: form.practiceHours,
    selfStudyHours: form.selfStudyHours,

    descriptionTh: form.descriptionTh?.trim() || null,
    descriptionEn: form.descriptionEn?.trim() || null,

    status: form.status,
    courseType: form.courseType,
  }
}

const submitForm = async () => {
  errorMessage.value = ''

  if (!validateForm()) return

  try {
    const payload = buildPayload()
    if (editingId.value) {
      await courseService.update(editingId.value, payload)
    } else {
      await courseService.create(payload)
    }

    isFormOpen.value = false
    await loadCourses()
    const returnPath = getSafeReturnPath()
    if (returnPath) {
      await router.push(returnPath)
    }
  } catch {
    errorMessage.value = 'บันทึกข้อมูลรายวิชาไม่สำเร็จ'
  }
}

const deleteCourse = async (id: number) => {
  const confirmed = confirm('ต้องการลบรายวิชานี้หรือไม่?')

  if (!confirmed) return

  try {
    await courseService.remove(id)
    await loadCourses()
  } catch {
    errorMessage.value =
      'ลบข้อมูลไม่สำเร็จ อาจมีรายวิชานี้ถูกใช้อยู่ในโครงสร้างหลักสูตร'
  }
}

const manageCodeRequests = (courseId: number) =>
  router.push({ path: '/course-code-requests', query: { courseId } })

useAutoFilter(search, loadCourses)
onMounted(async () => {
  await loadMajors()
  await openFormFromQuery()
  await loadCourses()
})
</script>

<template>
  <section class="page">
    <div class="page-header">
      <div>
        <h1>จัดการรายวิชา</h1>
        <p>ข้อมูลรายวิชา รหัสรายวิชา หน่วยกิต และคำอธิบายรายวิชา</p>
      </div>

      <button class="primary" @click="openCreateForm">
        เพิ่มรายวิชา
      </button>
    </div>

    <div class="toolbar filter-toolbar">
      <select v-model="filterOwnerMajorId" @change="loadCourses">
        <option :value="null">ทุกสาขา / หน่วยงานภายนอก</option>

        <option
          v-for="item in majors"
          :key="item.majorId"
          :value="item.majorId"
        >
          {{ item.majorNameTh }}
        </option>
      </select>

        <select v-model.number="filterCourseType" @change="loadCourses">
        <option :value="null">ทุกประเภทวิชา</option>

        <option
          v-for="item in courseTypeOptions"
          :key="item.value"
          :value="item.value"
        >
          {{ item.label }}
        </option>
      </select>

      <select v-model="filterStatus" @change="loadCourses">
        <option :value="null">ทุกสถานะ</option>
        <option value="ACTIVE">ACTIVE</option>
        <option value="INACTIVE">INACTIVE</option>
      </select>

      <input
        v-model="search"
        type="text"
        placeholder="ค้นหารหัสวิชา / ชื่อรายวิชา / หน่วยงานเจ้าของ"
        @keyup.enter="loadCourses"
      />

      <button @click="loadCourses">
        ค้นหา
      </button>
    </div>

    <p v-if="errorMessage" class="error">
      {{ errorMessage }}
    </p>

    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th>รหัสวิชา</th>
            <th>ชื่อรายวิชา</th>
            <th>หน่วยกิต</th>
            <th>ชั่วโมง</th>
            <th>เจ้าของรายวิชา</th>
            <th>ประเภท</th>
            <th>สถานะ</th>
            <th class="actions">จัดการ</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td colspan="8">กำลังโหลดข้อมูล...</td>
          </tr>

          <tr v-else-if="courses.length === 0">
            <td colspan="8">ไม่พบข้อมูล</td>
          </tr>

          <tr v-for="item in courses" :key="item.courseId">
            <td>{{ courseReference(item.courseId, item.courseCode, item.courseType) }}</td>

            <td>
              <strong>{{ item.courseNameTh }}</strong>
              <div class="muted">
                {{ item.courseNameEn || '-' }}
              </div>
            </td>

            <td>{{ item.credit }}</td>

            <td>
              {{ item.lectureHours }}-{{ item.practiceHours }}-{{
                item.selfStudyHours
              }}
            </td>

            <td>{{ getOwnerName(item) }}</td>

            <td>{{ getCourseTypeLabel(item.courseType) }}</td>

            <td>
              <span class="status">
                {{ item.status }}
              </span>
            </td>

            <td class="actions">
              <button class="primary" @click="manageCodeRequests(item.courseId)">
                ผู้ขอรหัส
              </button>
              <button @click="openEditForm(item)">
                แก้ไข
              </button>

              <button class="danger" @click="deleteCourse(item.courseId)">
                ลบ
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="isFormOpen" class="modal-backdrop">
      <div class="modal">
        <div class="modal-header">
          <h2>{{ editingId ? 'แก้ไขรายวิชา' : 'เพิ่มรายวิชา' }}</h2>

          <button class="ghost" @click="isFormOpen = false">
            ปิด
          </button>
        </div>

        <form @submit.prevent="submitForm" class="form-grid">
          <div class="form-group full">
            <label>เจ้าของรายวิชา</label>

            <select
              v-model="form.ownerMajorId"
              @change="handleOwnerMajorChange"
            >
              <option :value="null">
                ไม่มีสาขาเจ้าของในระบบ / หน่วยงานภายนอก
              </option>

              <option
                v-for="item in majors"
                :key="item.majorId"
                :value="item.majorId"
              >
                {{ item.majorNameTh }}
              </option>
            </select>
          </div>

          <div
            v-if="form.ownerMajorId === null"
            class="form-group full"
          >
            <label>ชื่อหน่วยงานเจ้าของรายวิชา</label>

            <input
              v-model="form.externalOwnerName"
              required
              placeholder="เช่น คณะมนุษยศาสตร์และสังคมศาสตร์, หมวดวิชาศึกษาทั่วไป"
            />
          </div>

          <div class="form-group">
            <label>{{ form.courseType === 1 ? 'เลขอ้างอิง (ถ้ามี)' : 'รหัสรายวิชา' }}</label>
            <input
              v-model="form.courseCode"
              :required="form.courseType === 0"
              :placeholder="form.courseType === 1 ? 'เว้นว่างได้หากไม่มีเลขอ้างอิงจริง' : ''"
            />
          </div>

          <div class="form-group">
            <label>ประเภทวิชา</label>

            <select v-model.number="form.courseType">
              <option
                v-for="item in courseTypeOptions"
                :key="item.value"
                :value="item.value"
              >
                {{ item.label }}
              </option>
            </select>
          </div>

          <div class="form-group full">
            <label>ชื่อรายวิชาภาษาไทย</label>
            <input v-model="form.courseNameTh" required />
          </div>

          <div class="form-group full">
            <label>ชื่อรายวิชาภาษาอังกฤษ</label>
            <input v-model="form.courseNameEn" />
          </div>

          <div class="form-group">
            <label>หน่วยกิต</label>
            <input
              v-model.number="form.credit"
              type="number"
              min="0"
              required
            />
          </div>

          <div class="form-group">
            <label>ทฤษฎี</label>
            <input
              v-model.number="form.lectureHours"
              type="number"
              min="0"
              required
            />
          </div>

          <div class="form-group">
            <label>ปฏิบัติ</label>
            <input
              v-model.number="form.practiceHours"
              type="number"
              min="0"
              required
            />
          </div>

          <div class="form-group">
            <label>ศึกษาด้วยตนเอง</label>
            <input
              v-model.number="form.selfStudyHours"
              type="number"
              min="0"
              required
            />
          </div>

          <div class="form-group">
            <label>สถานะ</label>

            <select v-model="form.status">
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>

          <div class="form-group full">
            <label>คำอธิบายรายวิชาภาษาไทย</label>
            <textarea v-model="form.descriptionTh" rows="4" />
          </div>

          <div class="form-group full">
            <label>คำอธิบายรายวิชาภาษาอังกฤษ</label>
            <textarea v-model="form.descriptionEn" rows="4" />
          </div>

          <div class="form-actions full">
            <button type="button" class="ghost" @click="isFormOpen = false">
              ยกเลิก
            </button>

            <button type="submit" class="primary">
              บันทึก
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-header h1 {
  margin: 0;
}

.page-header p {
  margin: 6px 0 0;
  color: #64748b;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.toolbar select {
  width: 260px;
}

.toolbar input {
  width: 360px;
}

input,
select,
textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 14px;
}

button {
  padding: 9px 14px;
  border: none;
  border-radius: 10px;
  background: #e2e8f0;
  cursor: pointer;
}

button.primary,
.primary {
  background: #2563eb;
  color: white;
}

button.danger {
  background: #ef4444;
  color: white;
}

button.ghost {
  background: transparent;
}

.table-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  min-width: 1000px;
}

th,
td {
  padding: 12px 14px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
  vertical-align: top;
}

th {
  background: #f8fafc;
}

.actions {
  white-space: nowrap;
  text-align: right;
}

.actions button {
  margin-left: 6px;
}

.status {
  display: inline-block;
  padding: 4px 8px;
  background: #dcfce7;
  color: #166534;
  border-radius: 999px;
  font-size: 12px;
}

.muted {
  margin-top: 4px;
  font-size: 13px;
  color: #64748b;
}

.error {
  color: #dc2626;
  margin-bottom: 12px;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.modal {
  width: 100%;
  max-width: 860px;
  max-height: 90vh;
  overflow: auto;
  background: white;
  border-radius: 18px;
  padding: 24px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.modal-header h2 {
  margin: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
}

.full {
  grid-column: span 2;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
