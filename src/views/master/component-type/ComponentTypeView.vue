<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { componentTypeService } from '@/services/componentTypeService'
import { useAppAlert } from '@/composables/useAppAlert'
import { useAutoFilter } from '@/composables/useAutoFilter'
import type {
  ComponentType,
  CreateComponentTypeRequest,
  UpdateComponentTypeRequest,
} from '@/models/component-type'

const componentTypes = ref<ComponentType[]>([])
const allComponentTypes = ref<ComponentType[]>([])
const router = useRouter()

const loading = ref(false)
const errorMessage = ref('')
const alert = useAppAlert()
watch(errorMessage, (message) => { if (message) alert.error(message) })

const isFormOpen = ref(false)
const editingId = ref<number | null>(null)

const search = ref('')

const form = reactive<CreateComponentTypeRequest>({
  componentTypeNameTh: '',
  sortOrder: 1,
})

const resetForm = () => {
  editingId.value = null

  form.componentTypeNameTh = ''
  form.sortOrder = 1
}

const getNextSortOrder = () => {
  if (allComponentTypes.value.length === 0) return 1

  return Math.max(...allComponentTypes.value.map((item) => item.sortOrder)) + 1
}

const loadAllComponentTypes = async () => {
  const firstResponse = await componentTypeService.getAll({
    pageIndex: 1,
    pageSize: 50,
  })

  const firstPage = firstResponse.data

  if (firstPage.totalPages <= 1) {
    allComponentTypes.value = firstPage.data
    return
  }

  const remainingResponses = await Promise.all(
    Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
      componentTypeService.getAll({
        pageIndex: index + 2,
        pageSize: firstPage.pageSize,
      }),
    ),
  )

  allComponentTypes.value = [
    ...firstPage.data,
    ...remainingResponses.flatMap((response) => response.data.data),
  ]
}

const loadComponentTypes = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const [response] = await Promise.all([
      componentTypeService.getAll({
        search: search.value || null,
        pageIndex: 1,
        pageSize: 50,
      }),
      loadAllComponentTypes(),
    ])

    componentTypes.value = response.data.data
  } catch {
    errorMessage.value = 'โหลดข้อมูลหมวดวิชาไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const openCreateForm = async () => {
  await loadAllComponentTypes()
  resetForm()
  form.sortOrder = getNextSortOrder()
  isFormOpen.value = true
}

const openEditForm = (item: ComponentType) => {
  editingId.value = item.componentTypeId

  form.componentTypeNameTh = item.componentTypeNameTh
  form.sortOrder = item.sortOrder

  isFormOpen.value = true
}

const submitForm = async () => {
  errorMessage.value = ''

  if (!form.componentTypeNameTh.trim()) {
    errorMessage.value = 'กรุณากรอกชื่อหมวดวิชา'
    return
  }

  try {
    await loadAllComponentTypes()

    const isDuplicateSortOrder = allComponentTypes.value.some(
      (item) =>
        item.sortOrder === form.sortOrder &&
        item.componentTypeId !== editingId.value,
    )

    if (isDuplicateSortOrder) {
      errorMessage.value = 'ลำดับนี้ถูกใช้งานแล้ว กรุณาเลือกลำดับอื่น'
      return
    }

    if (editingId.value) {
      const payload: UpdateComponentTypeRequest = {
        componentTypeNameTh: form.componentTypeNameTh,
        sortOrder: form.sortOrder,
      }

      await componentTypeService.update(editingId.value, payload)
    } else {
      await componentTypeService.create(form)
    }

    isFormOpen.value = false
    await loadComponentTypes()
  } catch {
    errorMessage.value = 'บันทึกข้อมูลไม่สำเร็จ'
  }
}

const deleteComponentType = async (id: number) => {
  const confirmed = confirm('ต้องการลบหมวดวิชานี้หรือไม่?')

  if (!confirmed) return

  try {
    await componentTypeService.remove(id)
    await loadComponentTypes()
  } catch {
    errorMessage.value =
      'ลบข้อมูลไม่สำเร็จ อาจมีโครงสร้างหลักสูตรใช้งานหมวดวิชานี้อยู่'
  }
}

const manageGroupTypes = (componentTypeId: number) =>
  router.push(`/component-types/${componentTypeId}/group-types`)

useAutoFilter(search, loadComponentTypes)
onMounted(() => {
  loadComponentTypes()
})
</script>

<template>
  <section class="page min-w-0 text-slate-900">
    <div class="page-header mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1>จัดการหมวดวิชา</h1>
        <p>ข้อมูลประเภทหมวดวิชาในโครงสร้างหลักสูตร</p>
      </div>

      <button class="primary bg-blue-600 text-white hover:bg-blue-700" @click="openCreateForm">
        เพิ่มหมวดวิชา
      </button>
    </div>

    <div class="toolbar filter-toolbar mb-4 flex flex-wrap items-end gap-3">
      <input
        v-model="search"
        type="text"
        placeholder="ค้นหาชื่อหมวดวิชา"
        @keyup.enter="loadComponentTypes"
      />

    </div>

    <div class="table-card overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table>
        <thead>
          <tr>
            <th>ชื่อหมวดวิชา</th>
            <th>ลำดับ</th>
            <th class="actions text-right">จัดการ</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td colspan="3">กำลังโหลดข้อมูล...</td>
          </tr>

          <tr v-else-if="componentTypes.length === 0">
            <td colspan="3">ไม่พบข้อมูล</td>
          </tr>

          <tr
            v-for="item in componentTypes"
            :key="item.componentTypeId"
          >
            <td>{{ item.componentTypeNameTh }}</td>
            <td>{{ item.sortOrder }}</td>
            <td class="actions text-right">
              <button class="primary bg-blue-600 text-white hover:bg-blue-700" @click="manageGroupTypes(item.componentTypeId)">
                จัดการกลุ่มวิชา
              </button>
              <button @click="openEditForm(item)">
                แก้ไข
              </button>

              <button
                class="danger bg-red-600 text-white hover:bg-red-700"
                @click="deleteComponentType(item.componentTypeId)"
              >
                ลบ
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="isFormOpen" class="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4">
      <div class="modal max-h-[90vh] overflow-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div class="modal-header">
          <h2>{{ editingId ? 'แก้ไขหมวดวิชา' : 'เพิ่มหมวดวิชา' }}</h2>

          <button class="ghost bg-transparent text-slate-600 hover:bg-slate-100" @click="isFormOpen = false">
            ปิด
          </button>
        </div>

        <form @submit.prevent="submitForm" class="form-grid grid grid-cols-1 gap-4 md:grid-cols-2">
          <div class="form-group full">
            <label>ชื่อหมวดวิชา</label>
            <input
              v-model="form.componentTypeNameTh"
              placeholder="เช่น หมวดวิชาเฉพาะ"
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

          <div class="form-actions full flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              class="ghost bg-transparent text-slate-600 hover:bg-slate-100"
              @click="isFormOpen = false"
            >
              ยกเลิก
            </button>

            <button type="submit" class="primary bg-blue-600 text-white hover:bg-blue-700">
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
  font-size: 15px;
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
  max-width: 620px;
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
