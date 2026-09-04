<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'

import { curriculumService } from '@/services/curriculumService'
import { coreGroupService } from '@/services/coreGroupService'
import { majorService } from '@/services/majorService'

import type { Curriculum } from '@/models/curriculum'
import type { CoreGroup } from '@/models/core-group'
import type {
  Major,
  CreateMajorRequest,
  UpdateMajorRequest,
} from '@/models/major'

const curriculums = ref<Curriculum[]>([])
const majors = ref<Major[]>([])
const sortOrderMajors = ref<Major[]>([])

const filterCoreGroups = ref<CoreGroup[]>([])
const formCoreGroups = ref<CoreGroup[]>([])
const allCoreGroups = ref<CoreGroup[]>([])

const loading = ref(false)
const errorMessage = ref('')

const isFormOpen = ref(false)
const editingId = ref<number | null>(null)

const search = ref('')

const filterCurriculumId = ref<number | null>(null)
const filterCoreGroupId = ref<number | null>(null)

const selectedCurriculumId = ref<number | null>(null)

const form = reactive<CreateMajorRequest>({
  coreGroupId: 0,
  majorNameTh: '',
  majorNameEn: null,
  description: null,
  careerDescription: null,
  minTotalCredits: 0,
  status: 'ACTIVE',
  sortOrder: 1,
})

const getNextSortOrder = () => {
  const sortOrders = sortOrderMajors.value
    .filter((item) => item.coreGroupId === form.coreGroupId)
    .map((item) => item.sortOrder)

  return sortOrders.length > 0 ? Math.max(...sortOrders) + 1 : 1
}

const loadCurriculums = async () => {
  const response = await curriculumService.getAll({
    pageIndex: 1,
    pageSize: 100,
  })

  curriculums.value = response.data.data
}

const loadSortOrderMajors = async () => {
  const items: Major[] = []
  let pageIndex = 1
  let totalPages = 1

  do {
    const response = await majorService.getAll({
      pageIndex,
      pageSize: 100,
    })

    items.push(...response.data.data)
    totalPages = response.data.totalPages
    pageIndex += 1
  } while (pageIndex <= totalPages)

  sortOrderMajors.value = items
}

const loadAllCoreGroups = async () => {
  const response = await coreGroupService.getAll({
    pageIndex: 1,
    pageSize: 500,
  })

  allCoreGroups.value = response.data.data
}

const loadFilterCoreGroups = async () => {
  filterCoreGroupId.value = null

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

const loadFormCoreGroups = async () => {
  form.coreGroupId = 0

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

const loadMajors = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await majorService.getAll({
      search: search.value || null,
      curriculumId: filterCurriculumId.value,
      coreGroupId: filterCoreGroupId.value,
      pageIndex: 1,
      pageSize: 50,
    })

    majors.value = response.data.data
  } catch {
    errorMessage.value = 'โหลดข้อมูลสาขาวิชาไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const handleFilterCurriculumChange = async () => {
  await loadFilterCoreGroups()
  await loadMajors()
}

const handleFormCurriculumChange = async () => {
  await loadFormCoreGroups()

  if (!editingId.value) {
    form.sortOrder = getNextSortOrder()
  }
}

const handleFormCoreGroupChange = () => {
  if (!editingId.value) {
    form.sortOrder = getNextSortOrder()
  }
}

const resetForm = () => {
  editingId.value = null

  selectedCurriculumId.value = filterCurriculumId.value
  form.coreGroupId = filterCoreGroupId.value ?? 0

  form.majorNameTh = ''
  form.majorNameEn = null
  form.description = null
  form.careerDescription = null
  form.minTotalCredits = 0
  form.status = 'ACTIVE'
  form.sortOrder = getNextSortOrder()
}

const openCreateForm = async () => {
  await loadSortOrderMajors()
  resetForm()

  if (selectedCurriculumId.value) {
    const selectedCoreGroupId = form.coreGroupId
    await loadFormCoreGroups()

    if (selectedCoreGroupId) {
      form.coreGroupId = selectedCoreGroupId
    }
  } else {
    formCoreGroups.value = []
  }

  isFormOpen.value = true
}

const getCurriculumIdFromMajor = (item: Major) => {
  const majorWithCurriculum = item as Major & {
    curriculumId?: number | null
  }

  if (majorWithCurriculum.curriculumId) {
    return majorWithCurriculum.curriculumId
  }

  const coreGroup = allCoreGroups.value.find(
    (group) => group.coreGroupId === item.coreGroupId,
  )

  return coreGroup?.curriculumId ?? null
}

const openEditForm = async (item: Major) => {
  editingId.value = item.majorId

  selectedCurriculumId.value = getCurriculumIdFromMajor(item)

  form.coreGroupId = item.coreGroupId
  form.majorNameTh = item.majorNameTh
  form.majorNameEn = item.majorNameEn
  form.description = item.description
  form.careerDescription = item.careerDescription
  form.minTotalCredits = item.minTotalCredits
  form.status = item.status
  form.sortOrder = item.sortOrder

  if (selectedCurriculumId.value) {
    const selectedCoreGroupId = item.coreGroupId
    await loadFormCoreGroups()
    form.coreGroupId = selectedCoreGroupId
  } else {
    formCoreGroups.value = []
  }

  isFormOpen.value = true
}

const submitForm = async () => {
  errorMessage.value = ''

  if (!selectedCurriculumId.value) {
    errorMessage.value = 'กรุณาเลือกหลักสูตร'
    return
  }

  if (!form.coreGroupId || form.coreGroupId <= 0) {
    errorMessage.value = 'กรุณาเลือกกลุ่มแกน'
    return
  }

  try {
    await loadSortOrderMajors()

    const isDuplicateSortOrder = sortOrderMajors.value.some((item) =>
      item.coreGroupId === form.coreGroupId &&
      item.sortOrder === form.sortOrder &&
      item.majorId !== editingId.value
    )

    if (isDuplicateSortOrder) {
      errorMessage.value = 'ลำดับนี้ถูกใช้งานแล้ว กรุณาเลือกลำดับอื่น'
      return
    }

    if (editingId.value) {
      const payload: UpdateMajorRequest = {
        coreGroupId: form.coreGroupId,
        majorNameTh: form.majorNameTh,
        majorNameEn: form.majorNameEn,
        description: form.description,
        careerDescription: form.careerDescription,
        minTotalCredits: form.minTotalCredits,
        status: form.status,
        sortOrder: form.sortOrder,
      }

      await majorService.update(editingId.value, payload)
    } else {
      await majorService.create(form)
    }

    isFormOpen.value = false

    await loadSortOrderMajors()
    await loadAllCoreGroups()
    await loadMajors()
  } catch {
    errorMessage.value = 'บันทึกข้อมูลไม่สำเร็จ'
  }
}

const deleteMajor = async (id: number) => {
  const confirmed = confirm('ต้องการลบสาขาวิชานี้หรือไม่?')

  if (!confirmed) return

  try {
    await majorService.remove(id)
    await loadSortOrderMajors()
    await loadMajors()
  } catch {
    errorMessage.value = 'ลบข้อมูลไม่สำเร็จ อาจมีข้อมูลอื่นใช้งานสาขานี้อยู่'
  }
}

onMounted(async () => {
  await loadCurriculums()
  await loadSortOrderMajors()
  await loadAllCoreGroups()
  await loadMajors()
})
</script>

<template>
  <section class="page">
    <div class="page-header">
      <div>
        <h1>จัดการสาขาวิชา</h1>
        <p>ข้อมูลสาขาวิชาหรือวิชาเอกภายใต้กลุ่มแกนของแต่ละหลักสูตร</p>
      </div>

      <button class="primary" @click="openCreateForm">
        เพิ่มสาขาวิชา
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
        @change="loadMajors"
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

      <input
        v-model="search"
        type="text"
        placeholder="ค้นหาชื่อสาขาวิชา"
        @keyup.enter="loadMajors"
      />

      <button @click="loadMajors">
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
            <th>กลุ่มแกน</th>
            <th>ชื่อสาขาวิชา</th>
            <th>ชื่ออังกฤษ</th>
            <th>หน่วยกิตขั้นต่ำ</th>
            <th>ลำดับ</th>
            <th>สถานะ</th>
            <th class="actions">จัดการ</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td colspan="8">กำลังโหลดข้อมูล...</td>
          </tr>

          <tr v-else-if="majors.length === 0">
            <td colspan="8">ไม่พบข้อมูล</td>
          </tr>

          <tr v-for="item in majors" :key="item.majorId">
            <td>{{ item.curriculumNameTh }}</td>
            <td>{{ item.coreGroupNameTh }}</td>
            <td>{{ item.majorNameTh }}</td>
            <td>{{ item.majorNameEn || '-' }}</td>
            <td>{{ item.minTotalCredits }}</td>
            <td>{{ item.sortOrder }}</td>
            <td>
              <span class="status">
                {{ item.status }}
              </span>
            </td>
            <td class="actions">
              <button @click="openEditForm(item)">
                แก้ไข
              </button>

              <button class="danger" @click="deleteMajor(item.majorId)">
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
          <h2>{{ editingId ? 'แก้ไขสาขาวิชา' : 'เพิ่มสาขาวิชา' }}</h2>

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
              v-model="form.coreGroupId"
              required
              :disabled="!selectedCurriculumId"
              @change="handleFormCoreGroupChange"
            >
              <option :value="0">-- เลือกกลุ่มแกน --</option>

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
            <label>ชื่อสาขาวิชาภาษาไทย</label>
            <input v-model="form.majorNameTh" required />
          </div>

          <div class="form-group full">
            <label>ชื่อสาขาวิชาภาษาอังกฤษ</label>
            <input v-model="form.majorNameEn" />
          </div>

          <div class="form-group">
            <label>หน่วยกิตขั้นต่ำ</label>
            <input
              v-model.number="form.minTotalCredits"
              type="number"
              min="0"
              required
            />
          </div>

          <div class="form-group">
            <label>ลำดับ</label>
            <input
              v-model.number="form.sortOrder"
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
            <label>รายละเอียด</label>
            <textarea v-model="form.description" rows="3" />
          </div>

          <div class="form-group full">
            <label>คำอธิบายอาชีพ / แนวทางประกอบอาชีพ</label>
            <textarea v-model="form.careerDescription" rows="5" />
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
  gap: 10px;
  margin-bottom: 16px;
}

.toolbar select {
  width: 280px;
}

.toolbar input {
  width: 320px;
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
  overflow: hidden;
}

table {
  width: 100%;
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
  max-width: 820px;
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
