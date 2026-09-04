<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'

import { curriculumService } from '@/services/curriculumService'
import { coreGroupService } from '@/services/coreGroupService'
import { majorService } from '@/services/majorService'
import { componentTypeService } from '@/services/componentTypeService'
import { curriculumComponentService } from '@/services/curriculumComponentService'

import type { Curriculum } from '@/models/curriculum'
import type { CoreGroup } from '@/models/core-group'
import type { Major } from '@/models/major'
import type { ComponentType } from '@/models/component-type'
import type {
  CurriculumComponent,
  CreateCurriculumComponentRequest,
  UpdateCurriculumComponentRequest,
} from '@/models/curriculum-component'

const curriculums = ref<Curriculum[]>([])
const componentTypes = ref<ComponentType[]>([])
const curriculumComponents = ref<CurriculumComponent[]>([])

const filterCoreGroups = ref<CoreGroup[]>([])
const filterMajors = ref<Major[]>([])

const formCoreGroups = ref<CoreGroup[]>([])
const formMajors = ref<Major[]>([])

const loading = ref(false)
const errorMessage = ref('')

const isFormOpen = ref(false)
const editingId = ref<number | null>(null)

const filterCurriculumId = ref<number | null>(null)
const filterCoreGroupId = ref<number | null>(null)
const filterMajorId = ref<number | null>(null)
const filterComponentTypeId = ref<number | null>(null)

const selectedCurriculumId = ref<number | null>(null)
const selectedCoreGroupId = ref<number | null>(null)

const form = reactive<CreateCurriculumComponentRequest>({
  majorId: 0,
  componentTypeId: 0,
  minCredits: 0,
  sortOrder: 1,
})

const loadCurriculums = async () => {
  const response = await curriculumService.getAll({
    pageIndex: 1,
    pageSize: 100,
  })

  curriculums.value = response.data.data
}

const loadComponentTypes = async () => {
  const response = await componentTypeService.getAll({
    pageIndex: 1,
    pageSize: 100,
  })

  componentTypes.value = response.data.data
}

const loadFilterCoreGroups = async () => {
  filterCoreGroupId.value = null
  filterMajorId.value = null
  filterMajors.value = []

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

const loadFormCoreGroups = async () => {
  selectedCoreGroupId.value = null
  form.majorId = 0
  formMajors.value = []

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
  form.majorId = 0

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

const loadCurriculumComponents = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await curriculumComponentService.getAll({
      curriculumId: filterCurriculumId.value,
      coreGroupId: filterCoreGroupId.value,
      majorId: filterMajorId.value,
      componentTypeId: filterComponentTypeId.value,
      pageIndex: 1,
      pageSize: 100,
    })

    curriculumComponents.value = response.data.data
  } catch {
    errorMessage.value = 'โหลดข้อมูลโครงสร้างหลักสูตรไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const handleFilterCurriculumChange = async () => {
  await loadFilterCoreGroups()
  await loadCurriculumComponents()
}

const handleFilterCoreGroupChange = async () => {
  await loadFilterMajors()
  await loadCurriculumComponents()
}

const handleFormCurriculumChange = async () => {
  await loadFormCoreGroups()
}

const handleFormCoreGroupChange = async () => {
  await loadFormMajors()
}

const getNextSortOrder = () => {
  const sameMajorItems = curriculumComponents.value.filter(
    (item) => item.majorId === form.majorId,
  )

  if (sameMajorItems.length === 0) return 1

  return Math.max(...sameMajorItems.map((item) => item.sortOrder)) + 1
}

const resetForm = () => {
  editingId.value = null

  selectedCurriculumId.value = filterCurriculumId.value
  selectedCoreGroupId.value = filterCoreGroupId.value

  form.majorId = filterMajorId.value ?? 0
  form.componentTypeId = 0
  form.minCredits = 0
  form.sortOrder = 1
}

const openCreateForm = async () => {
  resetForm()

  if (selectedCurriculumId.value) {
    const oldCoreGroupId = selectedCoreGroupId.value
    const oldMajorId = form.majorId

    await loadFormCoreGroups()

    selectedCoreGroupId.value = oldCoreGroupId

    if (selectedCoreGroupId.value) {
      await loadFormMajors()
      form.majorId = oldMajorId
    }
  } else {
    formCoreGroups.value = []
    formMajors.value = []
  }

  form.sortOrder = getNextSortOrder()

  isFormOpen.value = true
}

const openEditForm = async (item: CurriculumComponent) => {
  editingId.value = item.componentId

  selectedCurriculumId.value = item.curriculumId
  selectedCoreGroupId.value = item.coreGroupId

  form.majorId = item.majorId
  form.componentTypeId = item.componentTypeId
  form.minCredits = item.minCredits
  form.sortOrder = item.sortOrder

  await loadFormCoreGroups()
  selectedCoreGroupId.value = item.coreGroupId

  await loadFormMajors()
  form.majorId = item.majorId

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

  if (!form.majorId || form.majorId <= 0) {
    errorMessage.value = 'กรุณาเลือกสาขาวิชา'
    return false
  }

  if (!form.componentTypeId || form.componentTypeId <= 0) {
    errorMessage.value = 'กรุณาเลือกหมวดวิชา'
    return false
  }

  const isDuplicateSortOrder = curriculumComponents.value.some((item) => {
    return (
      item.majorId === form.majorId &&
      item.sortOrder === form.sortOrder &&
      item.componentId !== editingId.value
    )
  })

  if (isDuplicateSortOrder) {
    errorMessage.value = 'ลำดับนี้ถูกใช้งานแล้ว กรุณาเลือกลำดับอื่น'
    return false
  }

  return true
}

const submitForm = async () => {
  errorMessage.value = ''

  if (!validateForm()) return

  try {
    if (editingId.value) {
      const payload: UpdateCurriculumComponentRequest = {
        majorId: form.majorId,
        componentTypeId: form.componentTypeId,
        minCredits: form.minCredits,
        sortOrder: form.sortOrder,
      }

      await curriculumComponentService.update(editingId.value, payload)
    } else {
      await curriculumComponentService.create(form)
    }

    isFormOpen.value = false
    await loadCurriculumComponents()
  } catch {
    errorMessage.value = 'บันทึกข้อมูลไม่สำเร็จ'
  }
}

const deleteCurriculumComponent = async (id: number) => {
  const confirmed = confirm('ต้องการลบโครงสร้างหลักสูตรนี้หรือไม่?')

  if (!confirmed) return

  try {
    await curriculumComponentService.remove(id)
    await loadCurriculumComponents()
  } catch {
    errorMessage.value =
      'ลบข้อมูลไม่สำเร็จ อาจมีกลุ่มวิชาหรือรายวิชาใช้งานอยู่'
  }
}

onMounted(async () => {
  await loadCurriculums()
  await loadComponentTypes()
  await loadCurriculumComponents()
})
</script>

<template>
  <section class="page">
    <div class="page-header">
      <div>
        <h1>โครงสร้างหลักสูตรระดับที่ 1</h1>
        <p>จัดการหมวดวิชาของแต่ละสาขาวิชา</p>
      </div>

      <button class="primary" @click="openCreateForm">
        เพิ่มโครงสร้าง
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
        @change="loadCurriculumComponents"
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

      <select v-model="filterComponentTypeId" @change="loadCurriculumComponents">
        <option :value="null">ทุกหมวดวิชา</option>

        <option
          v-for="item in componentTypes"
          :key="item.componentTypeId"
          :value="item.componentTypeId"
        >
          {{ item.componentTypeNameTh }}
        </option>
      </select>

      <button @click="loadCurriculumComponents">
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
            <th>สาขาวิชา</th>
            <th>หมวดวิชา</th>
            <th>หน่วยกิตขั้นต่ำ</th>
            <th>ลำดับ</th>
            <th class="actions">จัดการ</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td colspan="7">กำลังโหลดข้อมูล...</td>
          </tr>

          <tr v-else-if="curriculumComponents.length === 0">
            <td colspan="7">ไม่พบข้อมูล</td>
          </tr>

          <tr
            v-for="item in curriculumComponents"
            :key="item.componentId"
          >
            <td>{{ item.curriculumNameTh }}</td>
            <td>{{ item.coreGroupNameTh }}</td>
            <td>{{ item.majorNameTh }}</td>
            <td>{{ item.componentTypeNameTh }}</td>
            <td>{{ item.minCredits }}</td>
            <td>{{ item.sortOrder }}</td>
            <td class="actions">
              <button @click="openEditForm(item)">
                แก้ไข
              </button>

              <button
                class="danger"
                @click="deleteCurriculumComponent(item.componentId)"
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
          <h2>{{ editingId ? 'แก้ไขโครงสร้าง' : 'เพิ่มโครงสร้าง' }}</h2>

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
              v-model="form.majorId"
              required
              :disabled="!selectedCoreGroupId"
              @change="form.sortOrder = getNextSortOrder()"
            >
              <option :value="0">-- เลือกสาขาวิชา --</option>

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

            <select v-model="form.componentTypeId" required>
              <option :value="0">-- เลือกหมวดวิชา --</option>

              <option
                v-for="item in componentTypes"
                :key="item.componentTypeId"
                :value="item.componentTypeId"
              >
                {{ item.componentTypeNameTh }}
              </option>
            </select>
          </div>

          <div class="form-group">
            <label>หน่วยกิตขั้นต่ำ</label>

            <input
              v-model.number="form.minCredits"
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