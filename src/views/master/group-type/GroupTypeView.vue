<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { componentTypeService } from '@/services/componentTypeService'
import { groupTypeService } from '@/services/groupTypeService'
import { useAppAlert } from '@/composables/useAppAlert'
import { useAutoFilter } from '@/composables/useAutoFilter'

import type { ComponentType } from '@/models/component-type'
import type {
  GroupType,
  CreateGroupTypeRequest,
  UpdateGroupTypeRequest,
} from '@/models/group-type'

const componentTypes = ref<ComponentType[]>([])
const groupTypes = ref<GroupType[]>([])

const loading = ref(false)
const errorMessage = ref('')
const alert = useAppAlert()
watch(errorMessage, (message) => { if (message) alert.error(message) })

const isFormOpen = ref(false)
const editingId = ref<number | null>(null)

const search = ref('')
const filterComponentTypeId = ref<number | null>(null)
const route = useRoute()
const router = useRouter()
const contextualComponentTypeId = computed(() => {
  const value = Number(route.params.componentTypeId)
  return Number.isInteger(value) && value > 0 ? value : null
})
const isContextual = computed(() => contextualComponentTypeId.value !== null)
const contextComponentType = computed(() =>
  componentTypes.value.find(
    (item) => item.componentTypeId === contextualComponentTypeId.value,
  ),
)

const form = reactive<CreateGroupTypeRequest>({
  componentTypeId: 0,
  groupTypeNameTh: '',
  sortOrder: 1,
})

const groupTypePresets = [
  'กลุ่มวิชาพัฒนาคุณภาพชีวิตและการอยู่ดีมีสุข',
  'กลุ่มวิชาภาษาและการสื่อสาร',
  'กลุ่มวิชาการสื่อสารอย่างสร้างสรรค์',
  'กลุ่มวิชาความเป็นพลเมืองที่มีคุณค่า',
  'กลุ่มวิชาเทคโนโลยีเพื่อชุมชนและผู้ประกอบการสมัยใหม่',
  'กลุ่มวิชาแกนวิทยาศาสตร์ธรรมชาติ',
  'กลุ่มวิชาแกนวิทยาศาสตร์ประยุกต์',
  'กลุ่มวิชาเอก',
  'กลุ่มวิชาเอกบังคับ',
  'กลุ่มวิชาเอกเลือก',
  'กลุ่มวิชาฝึกประสบการณ์วิชาชีพ',
  'กลุ่มวิชาสหกิจศึกษา',
  'กลุ่มวิชาฝึกประสบการณ์วิชาชีพ หรือสหกิจศึกษา',
  'กลุ่มวิชาเลือกเสรี',
  'ไม่มีกลุ่มย่อย',
]

const loadComponentTypes = async () => {
  const response = await componentTypeService.getAll({
    pageIndex: 1,
    pageSize: 100,
  })

  componentTypes.value = response.data.data
}

const loadGroupTypes = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await groupTypeService.getAll({
      search: search.value || null,
      componentTypeId: contextualComponentTypeId.value ?? filterComponentTypeId.value,
      pageIndex: 1,
      pageSize: 100,
    })

    groupTypes.value = response.data.data
  } catch {
    errorMessage.value = 'โหลดข้อมูลประเภทกลุ่มวิชาไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const getNextSortOrder = () => {
  if (!form.componentTypeId || form.componentTypeId <= 0) return 1

  const sameComponentTypeItems = groupTypes.value.filter(
    (item) => item.componentTypeId === form.componentTypeId,
  )

  if (sameComponentTypeItems.length === 0) return 1

  return Math.max(...sameComponentTypeItems.map((item) => item.sortOrder)) + 1
}

const resetForm = () => {
  editingId.value = null
  form.componentTypeId = contextualComponentTypeId.value ?? filterComponentTypeId.value ?? 0
  form.groupTypeNameTh = ''
  form.sortOrder = getNextSortOrder()
}

const openCreateForm = () => {
  resetForm()
  isFormOpen.value = true
}

const openEditForm = (item: GroupType) => {
  editingId.value = item.groupTypeId

  form.componentTypeId = item.componentTypeId
  form.groupTypeNameTh = item.groupTypeNameTh
  form.sortOrder = item.sortOrder

  isFormOpen.value = true
}

const handleFormComponentTypeChange = () => {
  form.sortOrder = getNextSortOrder()
}

const applyPresetName = (name: string) => {
  form.groupTypeNameTh = name
}

const validateForm = () => {
  if (!form.componentTypeId || form.componentTypeId <= 0) {
    errorMessage.value = 'กรุณาเลือกหมวดวิชา'
    return false
  }

  if (!form.groupTypeNameTh.trim()) {
    errorMessage.value = 'กรุณากรอกชื่อกลุ่มวิชา'
    return false
  }

  const isDuplicateName = groupTypes.value.some((item) => {
    return (
      item.componentTypeId === form.componentTypeId &&
      item.groupTypeNameTh.trim() === form.groupTypeNameTh.trim() &&
      item.groupTypeId !== editingId.value
    )
  })

  if (isDuplicateName) {
    errorMessage.value = 'ชื่อกลุ่มวิชานี้มีอยู่แล้วในหมวดวิชานี้'
    return false
  }

  const isDuplicateSortOrder = groupTypes.value.some((item) => {
    return (
      item.componentTypeId === form.componentTypeId &&
      item.sortOrder === form.sortOrder &&
      item.groupTypeId !== editingId.value
    )
  })

  if (isDuplicateSortOrder) {
    errorMessage.value = 'ลำดับนี้ถูกใช้งานแล้วในหมวดวิชานี้'
    return false
  }

  return true
}

const submitForm = async () => {
  errorMessage.value = ''

  if (contextualComponentTypeId.value !== null) {
    form.componentTypeId = contextualComponentTypeId.value
  }

  if (!validateForm()) return

  try {
    if (editingId.value) {
      const payload: UpdateGroupTypeRequest = {
        componentTypeId: form.componentTypeId,
        groupTypeNameTh: form.groupTypeNameTh.trim(),
        sortOrder: form.sortOrder,
      }

      await groupTypeService.update(editingId.value, payload)
    } else {
      await groupTypeService.create({
        componentTypeId: form.componentTypeId,
        groupTypeNameTh: form.groupTypeNameTh.trim(),
        sortOrder: form.sortOrder,
      })
    }

    isFormOpen.value = false
    await loadGroupTypes()
  } catch {
    errorMessage.value = 'บันทึกข้อมูลประเภทกลุ่มวิชาไม่สำเร็จ'
  }
}

const deleteGroupType = async (id: number) => {
  const confirmed = confirm('ต้องการลบประเภทกลุ่มวิชานี้หรือไม่?')

  if (!confirmed) return

  try {
    await groupTypeService.remove(id)
    await loadGroupTypes()
  } catch {
    errorMessage.value =
      'ลบข้อมูลไม่สำเร็จ อาจมีกลุ่มวิชานี้ถูกใช้งานอยู่ในโครงสร้างหลักสูตร'
  }
}

useAutoFilter(search, loadGroupTypes)
onMounted(async () => {
  await loadComponentTypes()
  if (contextualComponentTypeId.value !== null) {
    filterComponentTypeId.value = contextualComponentTypeId.value
  }
  await loadGroupTypes()
})
</script>

<template>
  <section class="page">
    <nav v-if="isContextual" class="breadcrumb">
      <span>ข้อมูลตั้งต้น</span>
      <span>›</span>
      <RouterLink to="/component-types">ประเภทหมวดวิชา</RouterLink>
      <span>›</span>
      <span>ประเภทกลุ่มวิชา</span>
    </nav>

    <div class="page-header">
      <div>
        <h1>
          {{ isContextual
            ? `ประเภทกลุ่มวิชาในหมวด: ${contextComponentType?.componentTypeNameTh ?? ''}`
            : 'ประเภทกลุ่มวิชา' }}
        </h1>
        <p>กำหนดกลุ่มวิชาที่อยู่ภายใต้แต่ละหมวดวิชา</p>
      </div>

      <div class="header-actions">
        <button v-if="isContextual" @click="router.push('/component-types')">
          กลับไปประเภทหมวดวิชา
        </button>
        <button class="primary" @click="openCreateForm">เพิ่มประเภทกลุ่มวิชา</button>
      </div>
    </div>

    <div class="toolbar filter-toolbar">
      <select v-if="!isContextual" v-model="filterComponentTypeId" @change="loadGroupTypes">
        <option :value="null">ทุกหมวดวิชา</option>

        <option
          v-for="item in componentTypes"
          :key="item.componentTypeId"
          :value="item.componentTypeId"
        >
          {{ item.componentTypeNameTh }}
        </option>
      </select>

      <input
        v-model="search"
        type="text"
        placeholder="ค้นหาชื่อกลุ่มวิชา"
        @keyup.enter="loadGroupTypes"
      />

    </div>

    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th v-if="!isContextual">หมวดวิชา</th>
            <th>ชื่อกลุ่มวิชา</th>
            <th>ลำดับ</th>
            <th class="actions">จัดการ</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td :colspan="isContextual ? 3 : 4">กำลังโหลดข้อมูล...</td>
          </tr>

          <tr v-else-if="groupTypes.length === 0">
            <td :colspan="isContextual ? 3 : 4">ไม่พบข้อมูล</td>
          </tr>

          <tr v-for="item in groupTypes" :key="item.groupTypeId">
            <td v-if="!isContextual">{{ item.componentTypeNameTh }}</td>
            <td>{{ item.groupTypeNameTh }}</td>
            <td>{{ item.sortOrder }}</td>
            <td class="actions">
              <button @click="openEditForm(item)">
                แก้ไข
              </button>

              <button class="danger" @click="deleteGroupType(item.groupTypeId)">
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
          <h2>
            {{ editingId ? 'แก้ไขประเภทกลุ่มวิชา' : 'เพิ่มประเภทกลุ่มวิชา' }}
          </h2>

          <button class="ghost" @click="isFormOpen = false">
            ปิด
          </button>
        </div>

        <form @submit.prevent="submitForm" class="form-grid">
          <p v-if="isContextual" class="context-note full">
            หมวดวิชา: {{ contextComponentType?.componentTypeNameTh }}
          </p>

          <div v-if="!isContextual" class="form-group full">
            <label>หมวดวิชา</label>

            <select
              v-model="form.componentTypeId"
              required
              @change="handleFormComponentTypeChange"
            >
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

          <div class="form-group full">
            <label>ชื่อกลุ่มวิชา</label>

            <input
              v-model="form.groupTypeNameTh"
              list="group-type-presets"
              required
              placeholder="เช่น กลุ่มวิชาเอกบังคับ"
            />

            <datalist id="group-type-presets">
              <option
                v-for="name in groupTypePresets"
                :key="name"
                :value="name"
              />
            </datalist>
          </div>

          <div class="preset-box full">
            <button
              v-for="name in groupTypePresets"
              :key="name"
              type="button"
              @click="applyPresetName(name)"
            >
              {{ name }}
            </button>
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

.header-actions,
.breadcrumb {
  display: flex;
  align-items: center;
  gap: 10px;
}

.breadcrumb {
  margin-bottom: 14px;
  color: #64748b;
}

.breadcrumb a {
  color: #2563eb;
  text-decoration: none;
}

.context-note {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: #eff6ff;
  color: #1e40af;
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

.preset-box {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.preset-box button {
  font-size: 13px;
  padding: 7px 10px;
}
</style>
