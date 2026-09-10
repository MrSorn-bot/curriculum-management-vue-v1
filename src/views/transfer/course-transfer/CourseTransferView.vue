<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseService } from '@/services/courseService'
import { majorService } from '@/services/majorService'
import { curriculumTransferService } from '@/services/curriculumTransferService'
import { courseTransferService } from '@/services/courseTransferService'
import type { Course } from '@/models/course'
import type { CurriculumTransfer } from '@/models/curriculum-transfer'
import type { CourseTransfer, CreateCourseTransferRequest } from '@/models/course-transfer'

interface TransferRow {
  oldCourseId: number
  newCourseId: number
  oldKeyword: string
  newKeyword: string
}

const createEmptyRow = (): TransferRow => ({
  oldCourseId: 0,
  newCourseId: 0,
  oldKeyword: '',
  newKeyword: '',
})

const route = useRoute()
const router = useRouter()
const context = ref<CurriculumTransfer | null>(null)
const oldCourses = ref<Course[]>([])
const newCourses = ref<Course[]>([])
const items = ref<CourseTransfer[]>([])
const error = ref('')
const success = ref('')
const createError = ref('')
const loading = ref(false)
const saving = ref(false)
const editingId = ref<number | null>(null)
const editOpen = ref(false)
const createOpen = ref(false)
const transferRows = ref<TransferRow[]>([createEmptyRow()])
const editForm = reactive<CreateCourseTransferRequest>({
  curriculumTransferId: 0,
  oldCourseId: 0,
  newCourseId: 0,
  status: 'ACTIVE',
})

const curriculumTransferId = computed(() => {
  const value = Array.isArray(route.query.curriculumTransferId)
    ? route.query.curriculumTransferId[0]
    : route.query.curriculumTransferId
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
})

const oldCourseMap = computed(() => new Map(oldCourses.value.map((course) => [course.courseId, course])))
const newCourseMap = computed(() => new Map(newCourses.value.map((course) => [course.courseId, course])))

const courseLabel = (course: Course) => {
  const code = course.courseCode?.trim() || `#${course.courseId}`
  const name = course.courseNameTh?.trim()
  return name ? `${code} - ${name}` : code
}

const tableCourseLabel = (
  course: Course | undefined,
  fallbackCode: string | null | undefined,
  fallbackId: number | null | undefined,
) => {
  if (course) return courseLabel(course)
  const code = fallbackCode?.trim() || (fallbackId ? `#${fallbackId}` : '-')
  return code
}

const oldTransferLabel = (item: CourseTransfer) =>
  tableCourseLabel(oldCourseMap.value.get(item.oldCourseId), item.oldCourseCode, item.oldCourseId)

const newTransferLabel = (item: CourseTransfer) =>
  tableCourseLabel(newCourseMap.value.get(item.newCourseId), item.newCourseCode, item.newCourseId)

const matchesKeyword = (course: Course, keyword: string) => {
  const normalized = keyword.trim().toLocaleLowerCase('th')
  return (
    !normalized ||
    `${course.courseCode || ''} ${course.courseNameTh}`.toLocaleLowerCase('th').includes(normalized)
  )
}

const filteredOldCoursesForRow = (row: TransferRow) =>
  oldCourses.value.filter((course) => matchesKeyword(course, row.oldKeyword)).slice(0, 8)

const filteredNewCoursesForRow = (row: TransferRow) =>
  newCourses.value.filter((course) => matchesKeyword(course, row.newKeyword)).slice(0, 8)

const selectedOldCourseLabel = (row: TransferRow) => {
  const course = oldCourseMap.value.get(row.oldCourseId)
  return course ? courseLabel(course) : ''
}

const selectedNewCourseLabel = (row: TransferRow) => {
  const course = newCourseMap.value.get(row.newCourseId)
  return course ? courseLabel(course) : ''
}

const selectOldCourse = (row: TransferRow, course: Course) => {
  row.oldCourseId = course.courseId
  row.oldKeyword = courseLabel(course)
}

const selectNewCourse = (row: TransferRow, course: Course) => {
  row.newCourseId = course.courseId
  row.newKeyword = courseLabel(course)
}

const clearOldCourse = (row: TransferRow) => {
  row.oldCourseId = 0
  row.oldKeyword = ''
}

const clearNewCourse = (row: TransferRow) => {
  row.newCourseId = 0
  row.newKeyword = ''
}

const selectedPairKeys = computed(() =>
  transferRows.value
    .filter((row) => row.oldCourseId && row.newCourseId)
    .map((row) => `${row.oldCourseId}:${row.newCourseId}`),
)

const existingPairKeys = computed(
  () => new Set(items.value.map((item) => `${item.oldCourseId}:${item.newCourseId}`)),
)

const loadCourses = async (transfer: CurriculumTransfer) => {
  const [oldResponse, newResponse] = await Promise.all([
    courseService.getAll({ pageIndex: 1, pageSize: 100, ownerMajorId: transfer.oldMajorId }),
    courseService.getAll({ pageIndex: 1, pageSize: 100, ownerMajorId: transfer.newMajorId }),
  ])

  oldCourses.value = oldResponse.data.data
  newCourses.value = newResponse.data.data
}

const load = async () => {
  if (!curriculumTransferId.value) return
  loading.value = true
  error.value = ''
  success.value = ''
  try {
    const [contextResponse, itemResponse] = await Promise.all([
      curriculumTransferService.getById(curriculumTransferId.value),
      courseTransferService.getAll({
        pageIndex: 1,
        pageSize: 100,
        curriculumTransferId: curriculumTransferId.value,
      }),
    ])

    const transfer = contextResponse.data
    if (!transfer.oldMajorNameTh || !transfer.newMajorNameTh) {
      const [oldMajorResponse, newMajorResponse] = await Promise.all([
        majorService.getById(transfer.oldMajorId),
        majorService.getById(transfer.newMajorId),
      ])
      context.value = {
        ...transfer,
        oldMajorNameTh: transfer.oldMajorNameTh || oldMajorResponse.data.majorNameTh,
        newMajorNameTh: transfer.newMajorNameTh || newMajorResponse.data.majorNameTh,
      }
    } else {
      context.value = transfer
    }

    items.value = itemResponse.data.data.filter(
      (item) => item.curriculumTransferId === curriculumTransferId.value,
    )

    await loadCourses(transfer)
  } catch {
    error.value = 'โหลดข้อมูลชุดเทียบรายวิชาไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const resetCreateForm = () => {
  transferRows.value = [createEmptyRow()]
  createError.value = ''
}

const openCreateModal = () => {
  resetCreateForm()
  error.value = ''
  success.value = ''
  createOpen.value = true
}

const closeCreateModal = () => {
  if (saving.value) return
  createOpen.value = false
  createError.value = ''
}

const addRow = () => transferRows.value.push(createEmptyRow())

const removeRow = (index: number) => {
  if (transferRows.value.length === 1) transferRows.value[0] = createEmptyRow()
  else transferRows.value.splice(index, 1)
}

const rowStatusText = (row: TransferRow) => {
  if (!row.oldCourseId || !row.newCourseId) return ''
  if (row.oldCourseId === row.newCourseId) return 'รายวิชาซ้ำกัน'
  const key = `${row.oldCourseId}:${row.newCourseId}`
  if (existingPairKeys.value.has(key)) return 'มีอยู่แล้วในตาราง'
  if (selectedPairKeys.value.filter((item) => item === key).length > 1) return 'ซ้ำในแบบฟอร์ม'
  return ''
}

const validateRows = () => {
  if (transferRows.value.some((row) => !row.oldCourseId || !row.newCourseId))
    return 'กรุณาเลือกรายวิชาเก่าและรายวิชาใหม่ให้ครบทุกแถว'
  if (transferRows.value.some((row) => row.oldCourseId === row.newCourseId))
    return 'รายวิชาเก่าและรายวิชาใหม่ในแถวเดียวกันต้องไม่ซ้ำกัน'

  const rowKeys = transferRows.value.map((row) => `${row.oldCourseId}:${row.newCourseId}`)
  if (new Set(rowKeys).size !== rowKeys.length)
    return 'พบคู่รายวิชาซ้ำในแบบฟอร์ม กรุณาตรวจสอบอีกครั้ง'

  if (rowKeys.some((key) => existingPairKeys.value.has(key))) return 'มีคู่รายวิชานี้อยู่แล้วในตาราง'
  return ''
}

const saveAll = async () => {
  if (!curriculumTransferId.value) return
  createError.value = validateRows()
  success.value = ''
  error.value = ''
  if (createError.value) return
  saving.value = true
  let savedCount = 0

  try {
    for (const row of transferRows.value) {
      await courseTransferService.create({
        curriculumTransferId: curriculumTransferId.value,
        oldCourseId: row.oldCourseId,
        newCourseId: row.newCourseId,
        status: 'ACTIVE',
      })
      savedCount += 1
    }

    createOpen.value = false
    resetCreateForm()
    await load()
    success.value = `บันทึกการเทียบรายวิชา ${savedCount} รายการสำเร็จ`
  } catch {
    await load()
    createError.value = savedCount
      ? `บันทึกสำเร็จ ${savedCount} รายการ แต่มีบางรายการบันทึกไม่สำเร็จ`
      : 'บันทึกข้อมูลไม่สำเร็จ'
  } finally {
    saving.value = false
  }
}

const edit = (item: CourseTransfer) => {
  editingId.value = item.courseTransferId
  Object.assign(editForm, {
    curriculumTransferId: item.curriculumTransferId,
    oldCourseId: item.oldCourseId,
    newCourseId: item.newCourseId,
    status: item.status,
  })
  error.value = ''
  success.value = ''
  editOpen.value = true
}

const saveEdit = async () => {
  if (!editingId.value) return
  error.value = ''
  if (!editForm.oldCourseId || !editForm.newCourseId) {
    error.value = 'กรุณาเลือกรายวิชาเก่าและรายวิชาใหม่'
    return
  }

  if (editForm.oldCourseId === editForm.newCourseId) {
    error.value = 'รายวิชาเก่าและรายวิชาใหม่ต้องไม่ซ้ำกัน'
    return
  }

  const duplicate = items.value.some(
    (item) =>
      item.courseTransferId !== editingId.value &&
      item.oldCourseId === editForm.oldCourseId &&
      item.newCourseId === editForm.newCourseId,
  )

  if (duplicate) {
    error.value = 'มีคู่รายวิชานี้อยู่แล้วในตาราง'
    return
  }

  try {
    await courseTransferService.update(editingId.value, { ...editForm })
    editOpen.value = false
    await load()
    success.value = 'บันทึกข้อมูลสำเร็จ'
  } catch {
    error.value = 'บันทึกข้อมูลไม่สำเร็จ'
  }
}

const remove = async (id: number) => {
  if (!confirm('ต้องการลบรายการนี้หรือไม่?')) return
  try {
    await courseTransferService.remove(id)
    await load()
    success.value = 'ลบข้อมูลสำเร็จ'
  } catch {
    error.value = 'ลบข้อมูลไม่สำเร็จ'
  }
}

watch(curriculumTransferId, load)
onMounted(load)
</script>

<template>
  <section class="page-shell">
    <div class="step-card">
      <span class="step-number">ขั้นตอนที่ 2</span>
      <div>
        <h1>เทียบรายวิชาเก่า-ใหม่</h1>
        <p>เลือกคู่รายวิชาเก่าและรายวิชาใหม่ภายใต้ชุดเทียบที่กำหนด</p>
      </div>
    </div>

    <div v-if="!curriculumTransferId" class="warning-card">
      <h2>ยังไม่ได้เลือกชุดเทียบสาขา</h2>
      <p>กรุณาเลือกชุดเทียบสาขาเก่า-ใหม่ก่อน</p>
      <button class="primary" type="button" @click="router.push('/curriculum-transfers')">
        กลับไปเลือกชุดเทียบ
      </button>
    </div>

    <template v-else>
      <div class="context-card">
        <div>
          <span class="context-label">สาขาเก่า</span>
          <strong>{{ context?.oldMajorNameTh || 'กำลังโหลดข้อมูล...' }}</strong>
        </div>
        <div class="direction">ไปยัง</div>
        <div>
          <span class="context-label">สาขาใหม่</span>
          <strong>{{ context?.newMajorNameTh || 'กำลังโหลดข้อมูล...' }}</strong>
        </div>
        <div>
          <span class="context-label">สถานะ</span>
          <span class="status" :class="context?.status.toLowerCase()">{{ context?.status || '-' }}</span>
        </div>
      </div>

      <p v-if="error" class="message error">{{ error }}</p>
      <p v-if="success" class="message success">{{ success }}</p>

      <div class="content-card">
        <header class="section-header">
          <div>
            <h2>รายการเทียบรายวิชา</h2>
            <p>แสดงเฉพาะรายการของชุดเทียบที่เลือก</p>
          </div>
          <button class="primary" type="button" @click="openCreateModal">เพิ่มคู่เทียบรายวิชา</button>
        </header>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>รายวิชาเก่า</th>
                <th>รายวิชาใหม่</th>
                <th>สถานะ</th>
                <th>การจัดการ</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item.courseTransferId">
                <td class="course-cell">{{ oldTransferLabel(item) }}</td>
                <td class="course-cell">{{ newTransferLabel(item) }}</td>
                <td>
                  <span class="status" :class="item.status.toLowerCase()">{{ item.status }}</span>
                </td>
                <td class="row-actions">
                  <button type="button" @click="edit(item)">แก้ไข</button>
                  <button class="danger" type="button" @click="remove(item.courseTransferId)">ลบ</button>
                </td>
              </tr>
              <tr v-if="!loading && !items.length">
                <td class="empty" colspan="4">ยังไม่มีรายการเทียบรายวิชา</td>
              </tr>
              <tr v-if="loading">
                <td class="empty" colspan="4">กำลังโหลดข้อมูล...</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <div v-if="createOpen" class="backdrop" @click.self="closeCreateModal">
      <form class="modal-form create-modal" @submit.prevent="saveAll">
        <header class="modal-header">
          <div>
            <h2>เพิ่มคู่เทียบรายวิชาเก่า-ใหม่</h2>
            <p>พิมพ์รหัสหรือชื่อรายวิชาในแต่ละช่อง แล้วคลิกเลือกรายวิชาที่ต้องการ</p>
          </div>
          <button class="icon-button" type="button" @click="closeCreateModal">ปิด</button>
        </header>

        <p v-if="createError" class="message error">{{ createError }}</p>

        <div class="transfer-rows">
          <div v-for="(row, index) in transferRows" :key="index" class="transfer-row">
            <span class="row-number">{{ index + 1 }}</span>

            <div class="picker-field">
              <label>รายวิชาเก่า</label>
              <div class="course-picker">
                <div class="selected-course" v-if="row.oldCourseId">
                  <span>{{ selectedOldCourseLabel(row) }}</span>
                  <button type="button" @click="clearOldCourse(row)">เปลี่ยน</button>
                </div>
                <template v-else>
                  <input
                    v-model="row.oldKeyword"
                    type="search"
                    placeholder="พิมพ์รหัสหรือชื่อรายวิชาเก่า"
                  />
                  <div class="picker-results">
                    <button
                      v-for="course in filteredOldCoursesForRow(row)"
                      :key="course.courseId"
                      type="button"
                      @click="selectOldCourse(row, course)"
                    >
                      {{ courseLabel(course) }}
                    </button>
                    <p v-if="!filteredOldCoursesForRow(row).length" class="no-result">ไม่พบรายวิชา</p>
                  </div>
                </template>
              </div>
            </div>

            <div class="picker-field">
              <label>รายวิชาใหม่</label>
              <div class="course-picker">
                <div class="selected-course" v-if="row.newCourseId">
                  <span>{{ selectedNewCourseLabel(row) }}</span>
                  <button type="button" @click="clearNewCourse(row)">เปลี่ยน</button>
                </div>
                <template v-else>
                  <input
                    v-model="row.newKeyword"
                    type="search"
                    placeholder="พิมพ์รหัสหรือชื่อรายวิชาใหม่"
                  />
                  <div class="picker-results">
                    <button
                      v-for="course in filteredNewCoursesForRow(row)"
                      :key="course.courseId"
                      type="button"
                      @click="selectNewCourse(row, course)"
                    >
                      {{ courseLabel(course) }}
                    </button>
                    <p v-if="!filteredNewCoursesForRow(row).length" class="no-result">ไม่พบรายวิชา</p>
                  </div>
                </template>
              </div>
            </div>

            <div class="row-side">
              <small v-if="rowStatusText(row)" class="row-warning">{{ rowStatusText(row) }}</small>
              <button class="danger remove-row" type="button" @click="removeRow(index)">ลบแถว</button>
            </div>
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" @click="addRow">เพิ่มแถว</button>
          <div class="action-spacer"></div>
          <button type="button" @click="closeCreateModal">ยกเลิก</button>
          <button class="primary" type="submit" :disabled="saving">
            {{ saving ? 'กำลังบันทึก...' : 'บันทึกทั้งหมด' }}
          </button>
        </div>
      </form>
    </div>

    <div v-if="editOpen" class="backdrop" @click.self="editOpen = false">
      <form class="modal-form edit-modal" @submit.prevent="saveEdit">
        <h2>แก้ไขการเทียบรายวิชา</h2>
        <label>
          รายวิชาเก่า
          <select v-model.number="editForm.oldCourseId" required>
            <option :value="0">-- เลือก --</option>
            <option v-for="course in oldCourses" :key="course.courseId" :value="course.courseId">
              {{ courseLabel(course) }}
            </option>
          </select>
        </label>

        <label>
          รายวิชาใหม่
          <select v-model.number="editForm.newCourseId" required>
            <option :value="0">-- เลือก --</option>
            <option v-for="course in newCourses" :key="course.courseId" :value="course.courseId">
              {{ courseLabel(course) }}
            </option>
          </select>
        </label>

        <label>
          สถานะ
          <select v-model="editForm.status">
            <option>ACTIVE</option>
            <option>INACTIVE</option>
          </select>
        </label>

        <div class="form-actions">
          <button type="button" @click="editOpen = false">ยกเลิก</button>
          <button class="primary" type="submit">บันทึก</button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.page-shell {
  display: grid;
  gap: 20px;
  color: #1e293b;
}

.step-card,
.context-card,
.content-card,
.warning-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  box-shadow: 0 1px 3px #0f172a0d;
}

.step-card {
  display: flex;
  align-items: flex-start;
  gap: 18px;
  padding: 22px 24px;
  border-left: 5px solid #2563eb;
}

.step-number {
  flex: 0 0 auto;
  padding: 7px 12px;
  border-radius: 999px;
  background: #dbeafe;
  color: #1d4ed8;
  font-weight: 700;
}

h1,
h2,
p {
  margin: 0;
}

h1 {
  margin-bottom: 6px;
  font-size: 26px;
}

h2 {
  margin-bottom: 5px;
  font-size: 20px;
}

p {
  color: #64748b;
  line-height: 1.6;
}

.warning-card {
  padding: 28px;
  text-align: center;
}

.warning-card .primary {
  margin-top: 18px;
}

.context-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) minmax(110px, auto);
  align-items: center;
  gap: 18px;
  padding: 20px 24px;
}

.context-card > div:not(.direction) {
  display: grid;
  gap: 6px;
}

.context-label {
  color: #64748b;
  font-size: 13px;
}

.direction {
  color: #94a3b8;
  font-size: 13px;
}

.content-card {
  padding: 22px 24px;
}

.section-header,
.form-actions,
.modal-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.table-wrap {
  margin-top: 18px;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 13px 12px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
  vertical-align: middle;
}

th {
  background: #f8fafc;
  color: #475569;
  font-size: 14px;
}

.course-cell {
  font-weight: 600;
}

.row-actions {
  min-width: 150px;
  white-space: nowrap;
}

button {
  padding: 9px 13px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  margin-right: 6px;
  background: #fff;
  color: #334155;
  cursor: pointer;
  font-weight: 600;
}

button:last-child {
  margin-right: 0;
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.65;
}

.primary {
  border-color: #2563eb;
  background: #2563eb;
  color: #fff;
}

.danger {
  border-color: #fecaca;
  background: #fff1f2;
  color: #be123c;
}

.icon-button {
  flex: 0 0 auto;
}

.status {
  display: inline-block;
  padding: 4px 9px;
  border-radius: 999px;
  background: #f1f5f9;
  font-size: 12px;
  font-weight: 700;
}

.status.active {
  background: #dcfce7;
  color: #166534;
}

.status.inactive {
  background: #f1f5f9;
  color: #64748b;
}

.message {
  padding: 11px 13px;
  border-radius: 8px;
}

.error {
  background: #fef2f2;
  color: #b91c1c;
}

.success {
  background: #f0fdf4;
  color: #166534;
}

.empty {
  padding: 28px;
  color: #64748b;
  text-align: center;
}

.picker-field,
.modal-form label {
  display: grid;
  gap: 7px;
  color: #334155;
  font-weight: 600;
}

input,
select {
  width: 100%;
  min-width: 0;
  padding: 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #fff;
}


.picker-field {
  display: grid;
  gap: 7px;
  color: #334155;
  font-weight: 600;
}

.course-picker {
  display: grid;
  gap: 8px;
}

.picker-results {
  display: grid;
  gap: 6px;
  max-height: 190px;
  overflow-y: auto;
  padding: 8px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #f8fafc;
}

.picker-results button {
  width: 100%;
  margin: 0;
  padding: 9px 10px;
  text-align: left;
  background: #fff;
}

.picker-results button:hover {
  border-color: #2563eb;
  background: #eff6ff;
}

.selected-course {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 42px;
  padding: 9px 10px;
  border: 1px solid #bfdbfe;
  border-radius: 10px;
  background: #eff6ff;
  color: #1e3a8a;
  font-weight: 700;
}

.selected-course button {
  flex: 0 0 auto;
  margin: 0;
  padding: 6px 10px;
  border-color: #bfdbfe;
  background: #fff;
  color: #1d4ed8;
}

.no-result {
  padding: 8px;
  color: #64748b;
  font-size: 13px;
}

.transfer-rows {
  display: grid;
  gap: 12px;
  max-height: 48vh;
  overflow-y: auto;
  padding-right: 4px;
}

.transfer-row {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) minmax(0, 1fr) 120px;
  align-items: start;
  gap: 12px;
  padding: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.row-number {
  align-self: center;
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 50%;
  background: #e2e8f0;
  font-weight: 700;
}

.row-side {
  display: grid;
  gap: 6px;
}

.row-warning {
  color: #b91c1c;
  font-size: 12px;
  font-weight: 700;
}

.remove-row {
  margin-bottom: 1px;
}

.form-actions {
  justify-content: flex-end;
  padding-top: 4px;
}

.backdrop {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 20px;
  background: #0f172a88;
}

.modal-form {
  display: grid;
  gap: 16px;
  width: min(680px, 100%);
  max-height: 92vh;
  overflow-y: auto;
  padding: 24px;
  border-radius: 14px;
  background: #fff;
}

.create-modal {
  width: min(1100px, 100%);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.modal-actions {
  justify-content: flex-end;
  padding-top: 4px;
}

.action-spacer {
  flex: 1;
}

@media (max-width: 850px) {
  .context-card {
    grid-template-columns: 1fr 1fr;
  }

  .direction {
    display: none;
  }

  .transfer-row {
    grid-template-columns: 36px 1fr;
  }

  .picker-field,
  .row-side {
    grid-column: 2;
  }
}

@media (max-width: 650px) {
  .step-card,
  .section-header,
  .modal-header,
  .modal-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .context-card {
    grid-template-columns: 1fr;
  }

  .content-card {
    padding: 18px;
  }

  .action-spacer {
    display: none;
  }
}
</style>
