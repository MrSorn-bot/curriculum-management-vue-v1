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
const filterCourseKeyword = ref('')
const coursePickerKeyword = ref('')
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

const courseLabel = (course: Course) => {
  const code = course.courseCode?.trim() || `#${course.courseId}`
  const name = course.courseNameTh?.trim() || 'ไม่ระบุชื่อรายวิชา'
  return `${code} - ${name}`
}

const matchesCourseKeyword = (course: Course, keyword: string) => {
  const normalized = keyword.trim().toLocaleLowerCase('th')
  if (!normalized) return true

  return [
    course.courseCode,
    course.courseNameTh,
    course.courseNameEn,
    String(course.courseId),
  ]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase('th')
    .includes(normalized)
}

const filteredToolbarCourses = computed(() =>
  courses.value.filter((course) => matchesCourseKeyword(course, filterCourseKeyword.value)),
)

const filteredPickerCourses = computed(() =>
  courses.value.filter((course) => matchesCourseKeyword(course, coursePickerKeyword.value)).slice(0, 20),
)

const selectedFormCourse = computed(() =>
  courses.value.find((course) => course.courseId === form.courseId) ?? null,
)

const loadCourses = async () => {
  courses.value = (await courseService.getAll({ pageIndex: 1, pageSize: 300 })).data.data
}

const loadRequests = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    requests.value = (
      await courseCodeRequestService.getAll({
        search: search.value.trim() || null,
        courseId: contextualCourseId.value ?? filterCourseId.value,
        pageIndex: 1,
        pageSize: 100,
      })
    ).data.data
  } catch {
    errorMessage.value = 'โหลดข้อมูลผู้ขอรหัสรายวิชาไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  editingId.value = null
  Object.assign(form, {
    courseId: contextualCourseId.value ?? filterCourseId.value ?? 0,
    requesterUnit: '',
    requestDate: getLocalDate(),
    remark: null,
  })

  const currentCourse = courses.value.find((course) => course.courseId === form.courseId)
  coursePickerKeyword.value = currentCourse ? courseLabel(currentCourse) : ''
}

const openCreateForm = () => {
  resetForm()
  isFormOpen.value = true
}

const openEditForm = (item: CourseCodeRequest) => {
  editingId.value = item.courseCodeRequestId
  Object.assign(form, {
    courseId: item.courseId,
    requesterUnit: item.requesterUnit ?? '',
    requestDate: item.requestDate?.slice(0, 10) ?? null,
    remark: item.remark,
  })

  const currentCourse = courses.value.find((course) => course.courseId === item.courseId)
  coursePickerKeyword.value = currentCourse ? courseLabel(currentCourse) : `${item.courseCode ?? ''} ${item.courseNameTh ?? ''}`.trim()
  isFormOpen.value = true
}

const selectCourseForForm = (course: Course) => {
  form.courseId = course.courseId
  coursePickerKeyword.value = courseLabel(course)
}

const clearSelectedCourse = () => {
  form.courseId = 0
  coursePickerKeyword.value = ''
}

const clearFilters = async () => {
  filterCourseId.value = null
  filterCourseKeyword.value = ''
  search.value = ''
  await loadRequests()
}

const submitForm = async () => {
  errorMessage.value = ''

  if (contextualCourseId.value !== null) form.courseId = contextualCourseId.value
  if (form.courseId <= 0) {
    errorMessage.value = 'กรุณาเลือกรายวิชา'
    return
  }

  if (!form.requesterUnit.trim()) {
    errorMessage.value = 'กรุณากรอกหน่วยงานที่ขอ'
    return
  }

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
  } finally {
    saving.value = false
  }
}

const removeRequest = async (id: number) => {
  if (!confirm('ต้องการลบรายการนี้หรือไม่?')) return

  try {
    await courseCodeRequestService.remove(id)
    await loadRequests()
  } catch {
    errorMessage.value = 'ลบข้อมูลผู้ขอรหัสรายวิชาไม่สำเร็จ'
  }
}

const formatDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(new Date(value))
    : '-'

onMounted(async () => {
  try {
    await loadCourses()

    if (contextualCourseId.value !== null) {
      filterCourseId.value = contextualCourseId.value
    }

    await loadRequests()
  } catch {
    errorMessage.value = 'โหลดข้อมูลสำหรับหน้านี้ไม่สำเร็จ'
  }
})
</script>

<template>
  <section class="page">
    <nav v-if="isContextual" class="breadcrumb">
      <RouterLink to="/courses">รายวิชา</RouterLink>
      <span>›</span>
      <span>ผู้ขอรหัสรายวิชา</span>
    </nav>

    <div class="page-header">
      <div>
        <h1>
          {{
            isContextual
              ? `ผู้ขอรหัสรายวิชา: ${selectedCourse?.courseCode ?? ''}`
              : 'ผู้ขอรหัสรายวิชา'
          }}
        </h1>
        <p>{{ isContextual ? selectedCourse?.courseNameTh : 'บันทึกหน่วยงาน วันที่ขอ และหมายเหตุ' }}</p>
      </div>

      <div class="header-actions">
        <button v-if="isContextual" type="button" @click="router.push('/courses')">
          กลับไปรายวิชา
        </button>
        <button v-if="canManage" class="primary" type="button" @click="openCreateForm">
          เพิ่มรายการ
        </button>
      </div>
    </div>

    <div class="toolbar">
      <div v-if="!isContextual" class="course-filter">
        <label>ค้นหารายวิชาสำหรับกรอง</label>
        <input
          v-model="filterCourseKeyword"
          type="search"
          placeholder="พิมพ์รหัสหรือชื่อรายวิชา"
        />
        <select v-model.number="filterCourseId" @change="loadRequests">
          <option :value="null">ทุกรายวิชา</option>
          <option
            v-for="course in filteredToolbarCourses"
            :key="course.courseId"
            :value="course.courseId"
          >
            {{ courseLabel(course) }}
          </option>
        </select>
        <small v-if="filterCourseKeyword && filteredToolbarCourses.length === 0">
          ไม่พบรายวิชาที่ตรงกับคำค้นหา
        </small>
      </div>

      <div class="search-filter">
        <label>ค้นหาข้อมูลผู้ขอ</label>
        <input
          v-model="search"
          type="search"
          placeholder="ค้นหาหน่วยงาน หมายเหตุ รหัสหรือชื่อรายวิชา"
          @keyup.enter="loadRequests"
        />
      </div>

      <div class="toolbar-actions">
        <button type="button" @click="loadRequests">ค้นหา</button>
        <button type="button" @click="clearFilters">ล้างตัวกรอง</button>
      </div>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th>รหัสรายวิชา</th>
            <th>ชื่อรายวิชา</th>
            <th>หน่วยงานที่ขอ</th>
            <th>วันที่ขอ</th>
            <th>หมายเหตุ</th>
            <th v-if="canManage">จัดการ</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td :colspan="canManage ? 6 : 5">กำลังโหลดข้อมูล...</td>
          </tr>
          <tr v-else-if="requests.length === 0">
            <td :colspan="canManage ? 6 : 5">ไม่พบข้อมูล</td>
          </tr>
          <tr v-for="item in requests" :key="item.courseCodeRequestId">
            <td>
              <strong>{{ item.courseCode || '-' }}</strong>
            </td>
            <td>{{ item.courseNameTh || '-' }}</td>
            <td>{{ item.requesterUnit || '-' }}</td>
            <td>{{ formatDate(item.requestDate) }}</td>
            <td>{{ item.remark || '-' }}</td>
            <td v-if="canManage" class="actions">
              <button type="button" @click="openEditForm(item)">แก้ไข</button>
              <button class="danger" type="button" @click="removeRequest(item.courseCodeRequestId)">
                ลบ
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="isFormOpen" class="modal-backdrop" @click.self="isFormOpen = false">
      <form class="modal form-grid" @submit.prevent="submitForm">
        <div class="modal-header full">
          <h2>{{ editingId === null ? 'เพิ่ม' : 'แก้ไข' }}ข้อมูลผู้ขอรหัสรายวิชา</h2>
          <button type="button" @click="isFormOpen = false">ปิด</button>
        </div>

        <p v-if="isContextual" class="context-note full">
          {{ selectedCourse?.courseCode }} - {{ selectedCourse?.courseNameTh }}
        </p>

        <div v-if="!isContextual" class="course-picker full">
          <label>รายวิชา</label>

          <div v-if="selectedFormCourse" class="selected-course">
            <div>
              <strong>{{ selectedFormCourse.courseCode || `#${selectedFormCourse.courseId}` }}</strong>
              <span>{{ selectedFormCourse.courseNameTh }}</span>
            </div>
            <button type="button" @click="clearSelectedCourse">เปลี่ยน</button>
          </div>

          <template v-else>
            <input
              v-model="coursePickerKeyword"
              type="search"
              placeholder="พิมพ์รหัสหรือชื่อรายวิชาเพื่อค้นหา"
            />

            <div class="course-results">
              <button
                v-for="course in filteredPickerCourses"
                :key="course.courseId"
                type="button"
                class="course-result"
                @click="selectCourseForForm(course)"
              >
                <strong>{{ course.courseCode || `#${course.courseId}` }}</strong>
                <span>{{ course.courseNameTh }}</span>
              </button>

              <div v-if="coursePickerKeyword && filteredPickerCourses.length === 0" class="no-result">
                ไม่พบรายวิชาที่ตรงกับคำค้นหา
              </div>

              <div v-if="!coursePickerKeyword" class="picker-help">
                พิมพ์รหัสหรือชื่อรายวิชา แล้วเลือกรายวิชาจากรายการที่แสดง
              </div>
            </div>
          </template>
        </div>

        <label class="full">
          หน่วยงานที่ขอ
          <input v-model="form.requesterUnit" required />
        </label>

        <label>
          วันที่ขอ
          <input v-model="form.requestDate" type="date" required />
        </label>

        <label class="full">
          หมายเหตุ
          <textarea v-model="form.remark" rows="4" />
        </label>

        <div class="form-actions full">
          <button type="button" @click="isFormOpen = false">ยกเลิก</button>
          <button class="primary" :disabled="saving">{{ saving ? 'กำลังบันทึก...' : 'บันทึก' }}</button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.page-header,
.form-actions,
.modal-header,
.header-actions,
.breadcrumb {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  align-items: center;
}

.breadcrumb {
  justify-content: flex-start;
  margin-bottom: 14px;
  color: #64748b;
}

.breadcrumb a {
  color: #2563eb;
  text-decoration: none;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h1,
.modal-header h2 {
  margin: 0;
}

.page-header p {
  margin: 6px 0 0;
  color: #64748b;
}

.toolbar {
  display: grid;
  grid-template-columns: minmax(280px, 360px) minmax(320px, 1fr) auto;
  align-items: end;
  gap: 12px;
  margin-bottom: 16px;
}

.course-filter,
.search-filter {
  display: grid;
  gap: 6px;
}

.course-filter label,
.search-filter label {
  color: #334155;
  font-weight: 700;
}

.course-filter small {
  color: #dc2626;
}

.toolbar-actions {
  display: flex;
  gap: 8px;
}

input,
select,
textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font: inherit;
}

button {
  padding: 9px 14px;
  border: 0;
  border-radius: 10px;
  background: #e2e8f0;
  cursor: pointer;
  font-weight: 700;
}

.primary {
  background: #2563eb;
  color: #fff;
}

.danger {
  background: #ef4444;
  color: #fff;
}

.table-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: auto;
}

table {
  width: 100%;
  min-width: 850px;
  border-collapse: collapse;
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
}

.actions button + button {
  margin-left: 6px;
}

.error {
  color: #dc2626;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #0f172a88;
}

.modal {
  width: min(760px, 100%);
  max-height: 90vh;
  overflow: auto;
  padding: 24px;
  border-radius: 18px;
  background: #fff;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.form-grid label {
  display: grid;
  gap: 6px;
  font-weight: 600;
}

.full {
  grid-column: span 2;
}

.form-actions {
  justify-content: flex-end;
}

.context-note {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: #eff6ff;
  color: #1e40af;
}

.course-picker {
  display: grid;
  gap: 8px;
}

.course-picker > label {
  font-weight: 700;
}

.selected-course {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  padding: 12px;
  border: 1px solid #bfdbfe;
  border-radius: 12px;
  background: #eff6ff;
}

.selected-course div {
  display: grid;
  gap: 3px;
}

.selected-course strong {
  color: #1d4ed8;
}

.selected-course span {
  color: #334155;
}

.course-results {
  display: grid;
  gap: 8px;
  max-height: 280px;
  overflow: auto;
  padding: 8px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #f8fafc;
}

.course-result {
  display: grid;
  gap: 3px;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #0f172a;
  text-align: left;
}

.course-result:hover {
  border-color: #2563eb;
  background: #eff6ff;
}

.course-result span {
  color: #475569;
  font-weight: 500;
}

.no-result,
.picker-help {
  padding: 10px;
  color: #64748b;
}

.no-result {
  color: #dc2626;
}

@media (max-width: 900px) {
  .toolbar {
    grid-template-columns: 1fr;
  }

  .toolbar-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 700px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .full {
    grid-column: span 1;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .selected-course {
    align-items: stretch; 
    flex-direction: column;
  }
}
</style>
