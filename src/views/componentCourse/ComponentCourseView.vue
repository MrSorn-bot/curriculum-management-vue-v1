<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'

import { curriculumService } from '@/services/curriculumService'
import { coreGroupService } from '@/services/coreGroupService'
import { majorService } from '@/services/majorService'
import { curriculumComponentService } from '@/services/curriculumComponentService'
import { componentGroupService } from '@/services/componentGroupService'
import { courseService } from '@/services/courseService'
import { componentCourseService } from '@/services/componentCourseService'

import type { Curriculum } from '@/models/curriculum'
import type { CoreGroup } from '@/models/core-group'
import type { Major } from '@/models/major'
import type { CurriculumComponent } from '@/models/curriculum-component'
import type { ComponentGroup } from '@/models/component-group'
import type { Course } from '@/models/course'
import type {
  ComponentCourse,
  CreateComponentCourseRequest,
} from '@/models/component-course'

const curriculums = ref<Curriculum[]>([])
const courses = ref<Course[]>([])
const componentCourses = ref<ComponentCourse[]>([])

const filterCoreGroups = ref<CoreGroup[]>([])
const filterMajors = ref<Major[]>([])
const filterComponents = ref<CurriculumComponent[]>([])
const filterComponentGroups = ref<ComponentGroup[]>([])

const formCoreGroups = ref<CoreGroup[]>([])
const formMajors = ref<Major[]>([])
const formComponents = ref<CurriculumComponent[]>([])
const formComponentGroups = ref<ComponentGroup[]>([])

const loading = ref(false)
const errorMessage = ref('')

const isFormOpen = ref(false)

const search = ref('')

const filterCurriculumId = ref<number | null>(null)
const filterCoreGroupId = ref<number | null>(null)
const filterMajorId = ref<number | null>(null)
const filterComponentId = ref<number | null>(null)
const filterComponentGroupId = ref<number | null>(null)
const filterCourseType = ref<string | null>(null)
const filterStatus = ref<string | null>(null)

const selectedCurriculumId = ref<number | null>(null)
const selectedCoreGroupId = ref<number | null>(null)
const selectedMajorId = ref<number | null>(null)
const selectedComponentId = ref<number | null>(null)

const form = reactive<CreateComponentCourseRequest>({
  componentGroupId: 0,
  courseId: 0,
})

const courseTypeOptions = [
  { value: '0', label: 'รายวิชาปกติ' },
  { value: '1', label: 'รายวิชา/หลักสูตรระยะสั้น' },
]

const loadCurriculums = async () => {
  const response = await curriculumService.getAll({
    pageIndex: 1,
    pageSize: 100,
  })

  curriculums.value = response.data.data
}

const loadCourses = async () => {
  const response = await courseService.getAll({
    pageIndex: 1,
    pageSize: 500,
  })

  courses.value = response.data.data
}

const loadFilterCoreGroups = async () => {
  filterCoreGroupId.value = null
  filterMajorId.value = null
  filterComponentId.value = null
  filterComponentGroupId.value = null

  filterMajors.value = []
  filterComponents.value = []
  filterComponentGroups.value = []

  if (!filterCurriculumId.value) {
    filterCoreGroups.value = []
    return
  }

  const response = await coreGroupService.getAll({
    curriculumId: filterCurriculumId.value,
    pageIndex: 1,
    pageSize: 100,
  })

  filterCoreGroups.value = response.data.data
}

const loadFilterMajors = async () => {
  filterMajorId.value = null
  filterComponentId.value = null
  filterComponentGroupId.value = null

  filterComponents.value = []
  filterComponentGroups.value = []

  if (!filterCoreGroupId.value) {
    filterMajors.value = []
    return
  }

  const response = await majorService.getAll({
    coreGroupId: filterCoreGroupId.value,
    pageIndex: 1,
    pageSize: 100,
  })

  filterMajors.value = response.data.data
}

const loadFilterComponents = async () => {
  filterComponentId.value = null
  filterComponentGroupId.value = null
  filterComponentGroups.value = []

  if (!filterMajorId.value) {
    filterComponents.value = []
    return
  }

  const response = await curriculumComponentService.getAll({
    majorId: filterMajorId.value,
    pageIndex: 1,
    pageSize: 100,
  })

  filterComponents.value = response.data.data
}

const loadFilterComponentGroups = async () => {
  filterComponentGroupId.value = null

  if (!filterComponentId.value) {
    filterComponentGroups.value = []
    return
  }

  const response = await componentGroupService.getAll({
    componentId: filterComponentId.value,
    pageIndex: 1,
    pageSize: 100,
  })

  filterComponentGroups.value = response.data.data
}

const loadFormCoreGroups = async () => {
  selectedCoreGroupId.value = null
  selectedMajorId.value = null
  selectedComponentId.value = null
  form.componentGroupId = 0

  formMajors.value = []
  formComponents.value = []
  formComponentGroups.value = []

  if (!selectedCurriculumId.value) {
    formCoreGroups.value = []
    return
  }

  const response = await coreGroupService.getAll({
    curriculumId: selectedCurriculumId.value,
    pageIndex: 1,
    pageSize: 100,
  })

  formCoreGroups.value = response.data.data
}

const loadFormMajors = async () => {
  selectedMajorId.value = null
  selectedComponentId.value = null
  form.componentGroupId = 0

  formComponents.value = []
  formComponentGroups.value = []

  if (!selectedCoreGroupId.value) {
    formMajors.value = []
    return
  }

  const response = await majorService.getAll({
    coreGroupId: selectedCoreGroupId.value,
    pageIndex: 1,
    pageSize: 100,
  })

  formMajors.value = response.data.data
}

const loadFormComponents = async () => {
  selectedComponentId.value = null
  form.componentGroupId = 0
  formComponentGroups.value = []

  if (!selectedMajorId.value) {
    formComponents.value = []
    return
  }

  const response = await curriculumComponentService.getAll({
    majorId: selectedMajorId.value,
    pageIndex: 1,
    pageSize: 100,
  })

  formComponents.value = response.data.data
}

const loadFormComponentGroups = async () => {
  form.componentGroupId = 0

  if (!selectedComponentId.value) {
    formComponentGroups.value = []
    return
  }

  const response = await componentGroupService.getAll({
    componentId: selectedComponentId.value,
    pageIndex: 1,
    pageSize: 100,
  })

  formComponentGroups.value = response.data.data
}

const loadComponentCourses = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await componentCourseService.getAll({
      search: search.value || null,
      curriculumId: filterCurriculumId.value,
      coreGroupId: filterCoreGroupId.value,
      majorId: filterMajorId.value,
      componentId: filterComponentId.value,
      componentGroupId: filterComponentGroupId.value,
      status: filterStatus.value,
      courseType: filterCourseType.value,
      pageIndex: 1,
      pageSize: 100,
    })

    componentCourses.value = response.data.data
  } catch {
    errorMessage.value = 'โหลดข้อมูลรายวิชาในโครงสร้างไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const handleFilterCurriculumChange = async () => {
  await loadFilterCoreGroups()
  await loadComponentCourses()
}

const handleFilterCoreGroupChange = async () => {
  await loadFilterMajors()
  await loadComponentCourses()
}

const handleFilterMajorChange = async () => {
  await loadFilterComponents()
  await loadComponentCourses()
}

const handleFilterComponentChange = async () => {
  await loadFilterComponentGroups()
  await loadComponentCourses()
}

const handleFormCurriculumChange = async () => {
  await loadFormCoreGroups()
}

const handleFormCoreGroupChange = async () => {
  await loadFormMajors()
}

const handleFormMajorChange = async () => {
  await loadFormComponents()
}

const handleFormComponentChange = async () => {
  await loadFormComponentGroups()
}

const resetForm = () => {
  selectedCurriculumId.value = filterCurriculumId.value
  selectedCoreGroupId.value = filterCoreGroupId.value
  selectedMajorId.value = filterMajorId.value
  selectedComponentId.value = filterComponentId.value

  form.componentGroupId = filterComponentGroupId.value ?? 0
  form.courseId = 0
}

const openCreateForm = async () => {
  resetForm()

  if (selectedCurriculumId.value) {
    const oldCoreGroupId = selectedCoreGroupId.value
    const oldMajorId = selectedMajorId.value
    const oldComponentId = selectedComponentId.value
    const oldComponentGroupId = form.componentGroupId

    await loadFormCoreGroups()
    selectedCoreGroupId.value = oldCoreGroupId

    if (selectedCoreGroupId.value) {
      await loadFormMajors()
      selectedMajorId.value = oldMajorId
    }

    if (selectedMajorId.value) {
      await loadFormComponents()
      selectedComponentId.value = oldComponentId
    }

    if (selectedComponentId.value) {
      await loadFormComponentGroups()
      form.componentGroupId = oldComponentGroupId
    }
  } else {
    formCoreGroups.value = []
    formMajors.value = []
    formComponents.value = []
    formComponentGroups.value = []
  }

  isFormOpen.value = true
}

const validateForm = () => {
  if (!selectedCurriculumId.value) {
    errorMessage.value = 'กรุณาเลือกหลักสูตร'
    return false
  }

  if (!selectedCoreGroupId.value) {
    errorMessage.value = 'กรุณาเลือกกลุ่มแกน'
    return false
  }

  if (!selectedMajorId.value) {
    errorMessage.value = 'กรุณาเลือกสาขาวิชา'
    return false
  }

  if (!selectedComponentId.value) {
    errorMessage.value = 'กรุณาเลือกหมวดวิชา'
    return false
  }

  if (!form.componentGroupId || form.componentGroupId <= 0) {
    errorMessage.value = 'กรุณาเลือกกลุ่มวิชา'
    return false
  }

  if (!form.courseId || form.courseId <= 0) {
    errorMessage.value = 'กรุณาเลือกรายวิชา'
    return false
  }

  const isDuplicateCourse = componentCourses.value.some((item) => {
    return (
      item.componentGroupId === form.componentGroupId &&
      item.courseId === form.courseId
    )
  })

  if (isDuplicateCourse) {
    errorMessage.value = 'รายวิชานี้ถูกเพิ่มในกลุ่มวิชานี้แล้ว'
    return false
  }

  return true
}

const submitForm = async () => {
  errorMessage.value = ''

  if (!validateForm()) return

  try {
    await componentCourseService.create({
      componentGroupId: form.componentGroupId,
      courseId: form.courseId,
    })

    isFormOpen.value = false
    await loadComponentCourses()
  } catch {
    errorMessage.value = 'บันทึกข้อมูลรายวิชาในโครงสร้างไม่สำเร็จ'
  }
}

const deleteComponentCourse = async (item: ComponentCourse) => {
  const confirmed = confirm('ต้องการลบรายวิชานี้ออกจากโครงสร้างหรือไม่?')

  if (!confirmed) return

  try {
    await componentCourseService.remove(
      item.componentGroupId,
      item.courseId,
    )

    await loadComponentCourses()
  } catch {
    errorMessage.value = 'ลบข้อมูลไม่สำเร็จ'
  }
}

const getCourseTypeLabel = (value: string | null) => {
  const option = courseTypeOptions.find((item) => item.value === value)
  return option?.label ?? '-'
}

onMounted(async () => {
  await loadCurriculums()
  await loadCourses()
  await loadComponentCourses()
})
</script>

<template>
  <section class="page">
    <div class="page-header">
      <div>
        <h1>รายวิชาในโครงสร้าง</h1>
        <p>นำรายวิชาไปผูกกับกลุ่มวิชาในโครงสร้างหลักสูตร</p>
      </div>

      <button class="primary" @click="openCreateForm">
        เพิ่มรายวิชาในโครงสร้าง
      </button>
    </div>

    <div class="toolbar">
      <select v-model="filterCurriculumId" @change="handleFilterCurriculumChange">
        <option :value="null">ทุกหลักสูตร</option>
        <option
          v-for="item in curriculums"
          :key="item.curriculumId"
          :value="item.curriculumId"
        >
          {{ item.curriculumNameTh }}
        </option>
      </select>

      <select
        v-model="filterCoreGroupId"
        :disabled="!filterCurriculumId"
        @change="handleFilterCoreGroupChange"
      >
        <option :value="null">ทุกกลุ่มแกน</option>
        <option
          v-for="item in filterCoreGroups"
          :key="item.coreGroupId"
          :value="item.coreGroupId"
        >
          {{ item.coreGroupNameTh }}
        </option>
      </select>

      <select
        v-model="filterMajorId"
        :disabled="!filterCoreGroupId"
        @change="handleFilterMajorChange"
      >
        <option :value="null">ทุกสาขาวิชา</option>
        <option
          v-for="item in filterMajors"
          :key="item.majorId"
          :value="item.majorId"
        >
          {{ item.majorNameTh }}
        </option>
      </select>

      <select
        v-model="filterComponentId"
        :disabled="!filterMajorId"
        @change="handleFilterComponentChange"
      >
        <option :value="null">ทุกหมวดวิชา</option>
        <option
          v-for="item in filterComponents"
          :key="item.componentId"
          :value="item.componentId"
        >
          {{ item.componentTypeNameTh }}
        </option>
      </select>

      <select
        v-model="filterComponentGroupId"
        :disabled="!filterComponentId"
        @change="loadComponentCourses"
      >
        <option :value="null">ทุกกลุ่มวิชา</option>
        <option
          v-for="item in filterComponentGroups"
          :key="item.componentGroupId"
          :value="item.componentGroupId"
        >
          {{ item.groupTypeNameTh }}
        </option>
      </select>

      <select v-model="filterCourseType" @change="loadComponentCourses">
        <option :value="null">ทุกประเภทวิชา</option>
        <option
          v-for="item in courseTypeOptions"
          :key="item.value"
          :value="item.value"
        >
          {{ item.label }}
        </option>
      </select>

      <select v-model="filterStatus" @change="loadComponentCourses">
        <option :value="null">ทุกสถานะ</option>
        <option value="ACTIVE">ACTIVE</option>
        <option value="INACTIVE">INACTIVE</option>
      </select>

      <input
        v-model="search"
        type="text"
        placeholder="ค้นหารหัสวิชา / ชื่อรายวิชา"
        @keyup.enter="loadComponentCourses"
      />

      <button @click="loadComponentCourses">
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
            <th>หลักสูตร</th>
            <th>สาขาวิชา</th>
            <th>หมวดวิชา</th>
            <th>กลุ่มวิชา</th>
            <th>รหัสวิชา</th>
            <th>ชื่อรายวิชา</th>
            <th>หน่วยกิต</th>
            <th>ชั่วโมง</th>
            <th>ประเภทวิชา</th>
            <th>สถานะ</th>
            <th class="actions">จัดการ</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td colspan="11">กำลังโหลดข้อมูล...</td>
          </tr>

          <tr v-else-if="componentCourses.length === 0">
            <td colspan="11">ไม่พบข้อมูล</td>
          </tr>

          <tr v-for="item in componentCourses" :key="`${item.componentGroupId}-${item.courseId}`">
            <td>{{ item.curriculumNameTh }}</td>
            <td>{{ item.majorNameTh }}</td>
            <td>{{ item.componentTypeNameTh }}</td>
            <td>{{ item.groupTypeNameTh }}</td>
            <td>{{ item.courseCode }}</td>
            <td>
              <strong>{{ item.courseNameTh }}</strong>
              <div class="muted">{{ item.courseNameEn || '-' }}</div>
            </td>
            <td>{{ item.credit }}</td>
            <td>
              {{ item.lectureHours }}-{{ item.practiceHours }}-{{
                item.selfStudyHours
              }}
            </td>
            <td>{{ getCourseTypeLabel(item.courseType) }}</td>
            <td>{{ item.courseStatus }}</td>
            <td class="actions">
              <button
                class="danger"
                @click="deleteComponentCourse(item)"
              >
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
          <h2>เพิ่มรายวิชาในโครงสร้าง</h2>

          <button class="ghost" @click="isFormOpen = false">
            ปิด
          </button>
        </div>

        <form @submit.prevent="submitForm" class="form-grid">
          <div class="form-group full">
            <label>หลักสูตร</label>
            <select
              v-model="selectedCurriculumId"
              required
              @change="handleFormCurriculumChange"
            >
              <option :value="null">-- เลือกหลักสูตร --</option>
              <option
                v-for="item in curriculums"
                :key="item.curriculumId"
                :value="item.curriculumId"
              >
                {{ item.curriculumNameTh }}
              </option>
            </select>
          </div>

          <div class="form-group full">
            <label>กลุ่มแกน</label>
            <select
              v-model="selectedCoreGroupId"
              required
              :disabled="!selectedCurriculumId"
              @change="handleFormCoreGroupChange"
            >
              <option :value="null">-- เลือกกลุ่มแกน --</option>
              <option
                v-for="item in formCoreGroups"
                :key="item.coreGroupId"
                :value="item.coreGroupId"
              >
                {{ item.coreGroupNameTh }}
              </option>
            </select>
          </div>

          <div class="form-group full">
            <label>สาขาวิชา</label>
            <select
              v-model="selectedMajorId"
              required
              :disabled="!selectedCoreGroupId"
              @change="handleFormMajorChange"
            >
              <option :value="null">-- เลือกสาขาวิชา --</option>
              <option
                v-for="item in formMajors"
                :key="item.majorId"
                :value="item.majorId"
              >
                {{ item.majorNameTh }}
              </option>
            </select>
          </div>

          <div class="form-group full">
            <label>หมวดวิชา</label>
            <select
              v-model="selectedComponentId"
              required
              :disabled="!selectedMajorId"
              @change="handleFormComponentChange"
            >
              <option :value="null">-- เลือกหมวดวิชา --</option>
              <option
                v-for="item in formComponents"
                :key="item.componentId"
                :value="item.componentId"
              >
                {{ item.componentTypeNameTh }}
              </option>
            </select>
          </div>

          <div class="form-group full">
            <label>กลุ่มวิชา</label>
            <select
              v-model="form.componentGroupId"
              required
              :disabled="!selectedComponentId"
            >
              <option :value="0">-- เลือกกลุ่มวิชา --</option>
              <option
                v-for="item in formComponentGroups"
                :key="item.componentGroupId"
                :value="item.componentGroupId"
              >
                {{ item.groupTypeNameTh }}
              </option>
            </select>
          </div>

          <div class="form-group full">
            <label>รายวิชา</label>
            <select v-model="form.courseId" required>
              <option :value="0">-- เลือกรายวิชา --</option>
              <option
                v-for="item in courses"
                :key="item.courseId"
                :value="item.courseId"
              >
                {{ item.courseCode }} - {{ item.courseNameTh }}
              </option>
            </select>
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

.toolbar select,
.toolbar input {
  width: 260px;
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
  min-width: 1200px;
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

.muted {
  margin-top: 4px;
  color: #64748b;
  font-size: 13px;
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
  max-width: 920px;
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