<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { coreGroupService } from '@/services/coreGroupService'
import { curriculumService } from '@/services/curriculumService'
import { CORE_GROUP_NAMES } from '@/constants/coreGroupConstants'
import type { CoreGroup, CreateCoreGroupRequest, UpdateCoreGroupRequest } from '@/models/core-group'
import type { Curriculum } from '@/models/curriculum'

const coreGroups = ref<CoreGroup[]>([])
const sortOrderCoreGroups = ref<CoreGroup[]>([])
const curriculums = ref<Curriculum[]>([])

const loading = ref(false)
const errorMessage = ref('')

const isFormOpen = ref(false)
const editingId = ref<number | null>(null)

const search = ref('')
const filterCurriculumId = ref<number | null>(null)

const form = reactive<CreateCoreGroupRequest>({
  curriculumId: 0,
  coreGroupNameTh: '',
  coreGroupNameEn: null,
  description: null,
  sortOrder: 1,
  status: 'ACTIVE',
})

const getNextSortOrder = () => {
  const sortOrders = sortOrderCoreGroups.value
    .filter((item) => item.curriculumId === form.curriculumId)
    .map((item) => item.sortOrder)

  return sortOrders.length > 0 ? Math.max(...sortOrders) + 1 : 1
}

const resetForm = () => {
  editingId.value = null

  form.curriculumId = filterCurriculumId.value ?? 0
  form.coreGroupNameTh = ''
  form.coreGroupNameEn = null
  form.description = null
  form.sortOrder = getNextSortOrder()
  form.status = 'ACTIVE'
}

const loadCurriculums = async () => {
  const response = await curriculumService.getAll({
    pageIndex: 1,
    pageSize: 100,
  })

  curriculums.value = response.data.data
}

const loadSortOrderCoreGroups = async () => {
  const items: CoreGroup[] = []
  let pageIndex = 1
  let totalPages = 1

  do {
    const response = await coreGroupService.getAll({
      pageIndex,
      pageSize: 100,
    })

    items.push(...response.data.data)
    totalPages = response.data.totalPages
    pageIndex += 1
  } while (pageIndex <= totalPages)

  sortOrderCoreGroups.value = items
}

const loadCoreGroups = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await coreGroupService.getAll({
      search: search.value || null,
      curriculumId: filterCurriculumId.value,
      pageIndex: 1,
      pageSize: 50,
    })

    coreGroups.value = response.data.data
  } catch {
    errorMessage.value = 'โหลดข้อมูลกลุ่มแกนไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const openCreateForm = async () => {
  await loadSortOrderCoreGroups()
  resetForm()
  isFormOpen.value = true
}

const handleFormCurriculumChange = () => {
  if (!editingId.value) {
    form.sortOrder = getNextSortOrder()
  }
}

const openEditForm = (item: CoreGroup) => {
  editingId.value = item.coreGroupId

  form.curriculumId = item.curriculumId
  form.coreGroupNameTh = item.coreGroupNameTh
  form.coreGroupNameEn = item.coreGroupNameEn
  form.description = item.description
  form.sortOrder = item.sortOrder
  form.status = item.status

  isFormOpen.value = true
}

const submitForm = async () => {
  errorMessage.value = ''

  if (!form.curriculumId || form.curriculumId <= 0) {
    errorMessage.value = 'กรุณาเลือกหลักสูตร'
    return
  }

  try {
    await loadSortOrderCoreGroups()

    const isDuplicateSortOrder = sortOrderCoreGroups.value.some((item) =>
      item.curriculumId === form.curriculumId &&
      item.sortOrder === form.sortOrder &&
      item.coreGroupId !== editingId.value
    )

    if (isDuplicateSortOrder) {
      errorMessage.value = 'ลำดับนี้ถูกใช้งานแล้ว กรุณาเลือกลำดับอื่น'
      return
    }

    if (editingId.value) {
      const payload: UpdateCoreGroupRequest = {
        curriculumId: form.curriculumId,
        coreGroupNameTh: form.coreGroupNameTh,
        coreGroupNameEn: form.coreGroupNameEn,
        description: form.description,
        sortOrder: form.sortOrder,
        status: form.status,
      }

      await coreGroupService.update(editingId.value, payload)
    } else {
      await coreGroupService.create(form)
    }

    isFormOpen.value = false
    await loadSortOrderCoreGroups()
    await loadCoreGroups()
  } catch {
    errorMessage.value = 'บันทึกข้อมูลไม่สำเร็จ'
  }
}

const deleteCoreGroup = async (id: number) => {
  const confirmed = confirm('ต้องการลบกลุ่มแกนนี้หรือไม่?')

  if (!confirmed) return

  try {
    await coreGroupService.remove(id)
    await loadSortOrderCoreGroups()
    await loadCoreGroups()
  } catch {
    errorMessage.value = 'ลบข้อมูลไม่สำเร็จ อาจมีสาขาวิชาใช้งานอยู่'
  }
}

onMounted(async () => {
  await loadCurriculums()
  await loadSortOrderCoreGroups()
  await loadCoreGroups()
})
</script>

<template>
  <section class="page">
    <div class="page-header">
      <div>
        <h1>จัดการกลุ่มแกน</h1>
        <p>กลุ่มหลักที่อยู่ภายใต้หลักสูตร</p>
      </div>

      <button class="primary" @click="openCreateForm">เพิ่มกลุ่มแกน</button>
    </div>

    <div class="toolbar">
      <select v-model.number="filterCurriculumId" @change="loadCoreGroups">
        <option :value="null">ทุกหลักสูตร</option>
        <option v-for="item in curriculums" :key="item.curriculumId" :value="item.curriculumId">
          {{ item.curriculumNameTh }}
        </option>
      </select>

      <input
        v-model="search"
        type="text"
        placeholder="ค้นหาชื่อกลุ่มแกน"
        @keyup.enter="loadCoreGroups"
      />

      <button @click="loadCoreGroups">ค้นหา</button>
    </div>

    <p v-if="errorMessage" class="error">
      {{ errorMessage }}
    </p>

    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th>หลักสูตร</th>
            <th>ชื่อกลุ่มแกน</th>
            <th>ชื่ออังกฤษ</th>
            <th>ลำดับ</th>
            <th>สถานะ</th>
            <th class="actions">จัดการ</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td colspan="6">กำลังโหลดข้อมูล...</td>
          </tr>

          <tr v-else-if="coreGroups.length === 0">
            <td colspan="6">ไม่พบข้อมูล</td>
          </tr>

          <tr v-for="item in coreGroups" :key="item.coreGroupId">
            <td>{{ item.curriculumNameTh }}</td>
            <td>{{ item.coreGroupNameTh }}</td>
            <td>{{ item.coreGroupNameEn || '-' }}</td>
            <td>{{ item.sortOrder }}</td>
            <td>
              <span class="status">{{ item.status }}</span>
            </td>
            <td class="actions">
              <button @click="openEditForm(item)">แก้ไข</button>
              <button class="danger" @click="deleteCoreGroup(item.coreGroupId)">ลบ</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="isFormOpen" class="modal-backdrop">
      <div class="modal">
        <div class="modal-header">
          <h2>{{ editingId ? 'แก้ไขกลุ่มแกน' : 'เพิ่มกลุ่มแกน' }}</h2>

          <button class="ghost" @click="isFormOpen = false">ปิด</button>
        </div>

        <form @submit.prevent="submitForm" class="form-grid">
          <div class="form-group full">
            <label>หลักสูตร</label>
            <select
              v-model.number="form.curriculumId"
              required
              @change="handleFormCurriculumChange"
            >
              <option :value="0">-- เลือกหลักสูตร --</option>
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
            <label>ชื่อกลุ่มแกนภาษาไทย</label>
            <select v-model="form.coreGroupNameTh" required>
              <option value="">-- เลือกกลุ่มวิชาแกน --</option>

              <option v-for="name in CORE_GROUP_NAMES" :key="name" :value="name">
                {{ name }}
              </option>
            </select>
          </div>

          <div class="form-group full">
            <label>ชื่อกลุ่มแกนภาษาอังกฤษ</label>
            <input v-model="form.coreGroupNameEn" />
          </div>

          <div class="form-group">
            <label>ลำดับ</label>
            <input v-model.number="form.sortOrder" type="number" required />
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

          <div class="form-actions full">
            <button type="button" class="ghost" @click="isFormOpen = false">ยกเลิก</button>

            <button type="submit" class="primary">บันทึก</button>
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
  max-width: 720px;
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
