<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { CORE_GROUP_TYPES } from '@/constants/appConstants'
import { curriculumService } from '@/services/curriculumService'
import { majorService } from '@/services/majorService'
import { useAutoFilter } from '@/composables/useAutoFilter'
import { useAppAlert } from '@/composables/useAppAlert'

import type { Curriculum } from '@/models/curriculum'
import type { CreateMajorRequest, Major } from '@/models/major'

const curriculums = ref<Curriculum[]>([])
const majors = ref<Major[]>([])
const allMajors = ref<Major[]>([])

const loading = ref(false)
const errorMessage = ref('')
const alert = useAppAlert()

watch(errorMessage, (message) => {
  if (message) alert.error(message)
})
const isFormOpen = ref(false)

const editingId = ref<number | null>(null)

const search = ref('')
const filterCurriculumId = ref<number | null>(null)
const filterCoreGroupType = ref<number | null>(null)

const route = useRoute()
const router = useRouter()

const contextualCurriculumId = computed(() => {
  const value = Number(route.params.curriculumId)
  return Number.isInteger(value) && value > 0 ? value : null
})

const isContextual = computed(() => contextualCurriculumId.value !== null)

const contextCurriculum = computed(() =>
  curriculums.value.find((item) => item.curriculumId === contextualCurriculumId.value),
)

const form = reactive<CreateMajorRequest>({
  curriculumId: 0,
  coreGroupType: 0,
  majorNameTh: '',
  majorNameEn: null,
  description: null,
  careerDescription: null,
  minTotalCredits: 0,
  status: 'ACTIVE',
  sortOrder: 1,
  addGeneralEducationGroups: true,
})

const coreGroupLabel = (value: number) =>
  CORE_GROUP_TYPES.find((item) => item.value === value)?.label ?? `ไม่ทราบประเภท (${value})`

const nextSortOrder = computed(() => {
  const values = allMajors.value
    .filter(
      (item) =>
        item.curriculumId === form.curriculumId &&
        item.coreGroupType === form.coreGroupType &&
        item.majorId !== editingId.value,
    )
    .map((item) => item.sortOrder)

  return values.length ? Math.max(...values) + 1 : 1
})

const loadAllMajors = async () => {
  const response = await majorService.getAll({
    pageIndex: 1,
    pageSize: 100,
  })

  allMajors.value = response.data.data
}

const loadMajors = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await majorService.getAll({
      search: search.value || null,
      curriculumId: contextualCurriculumId.value ?? filterCurriculumId.value,
      coreGroupType: filterCoreGroupType.value,
      pageIndex: 1,
      pageSize: 100,
    })

    majors.value = response.data.data
  } catch {
    errorMessage.value = 'โหลดข้อมูลสาขาวิชาไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  editingId.value = null

  Object.assign(form, {
    curriculumId: contextualCurriculumId.value ?? filterCurriculumId.value ?? 0,
    coreGroupType: filterCoreGroupType.value ?? 0,
    majorNameTh: '',
    majorNameEn: null,
    description: null,
    careerDescription: null,
    minTotalCredits: 0,
    status: 'ACTIVE',
    sortOrder: 1,
    addGeneralEducationGroups: true,
  })

  form.sortOrder = nextSortOrder.value
}

const openEditForm = (item: Major) => {
  void router.push(`/majors/${item.majorId}/edit`)
  return
  editingId.value = item.majorId

  Object.assign(form, {
    curriculumId: item.curriculumId,
    coreGroupType: item.coreGroupType,
    majorNameTh: item.majorNameTh,
    majorNameEn: item.majorNameEn,
    description: item.description,
    careerDescription: item.careerDescription,
    minTotalCredits: item.minTotalCredits,
    status: item.status,
    sortOrder: item.sortOrder,
    addGeneralEducationGroups: false,
  })

  isFormOpen.value = true
}

const submitForm = async () => {
  if (contextualCurriculumId.value !== null) {
    form.curriculumId = contextualCurriculumId.value
  }

  if (form.curriculumId <= 0) {
    errorMessage.value = 'กรุณาเลือกหลักสูตร'
    return
  }

  if (form.coreGroupType < 0 || form.coreGroupType > 2) {
    errorMessage.value = 'กรุณาเลือกประเภทกลุ่มแกน'
    return
  }

  try {
    await loadAllMajors()

    const isDuplicateSortOrder = allMajors.value.some(
      (item) =>
        item.curriculumId === form.curriculumId &&
        item.coreGroupType === form.coreGroupType &&
        item.sortOrder === form.sortOrder &&
        item.majorId !== editingId.value,
    )

    if (isDuplicateSortOrder) {
      errorMessage.value = 'ลำดับนี้ถูกใช้งานแล้วในหลักสูตรและกลุ่มแกนเดียวกัน'
      return
    }

    if (editingId.value) {
      await majorService.update(editingId.value, { ...form })
    } else {
      await majorService.create({ ...form })
    }

    isFormOpen.value = false

    await loadAllMajors()
    await loadMajors()
  } catch {
    errorMessage.value = 'บันทึกข้อมูลไม่สำเร็จ'
  }
}

const remove = async (id: number) => {
  if (!confirm('ต้องการลบสาขาวิชานี้หรือไม่?')) return

  try {
    await majorService.remove(id)
    await loadAllMajors()
    await loadMajors()
  } catch {
    errorMessage.value = 'ลบข้อมูลไม่สำเร็จ อาจมีข้อมูลอื่นใช้งานสาขานี้อยู่'
  }
}

const manageGroups = (majorId: number) => {
  router.push(`/majors/${majorId}/component-groups`)
}

useAutoFilter(search, loadMajors)

onMounted(async () => {
  curriculums.value = (
    await curriculumService.getAll({
      pageIndex: 1,
      pageSize: 100,
    })
  ).data.data

  if (contextualCurriculumId.value !== null) {
    filterCurriculumId.value = contextualCurriculumId.value
  }

  await loadAllMajors()
  await loadMajors()
})
</script>

<template>
  <section class="page">
    <nav v-if="isContextual" class="breadcrumb">
      <RouterLink to="/curriculums">หลักสูตร</RouterLink>
      <span>›</span>
      <span>สาขาวิชา</span>
    </nav>

    <div class="page-header">
      <div>
        <h1>
          {{
            isContextual
              ? `สาขาวิชาในหลักสูตร: ${contextCurriculum?.curriculumNameTh ?? ''}`
              : 'จัดการสาขาวิชา'
          }}
        </h1>
        <p>สาขาวิชาเชื่อมกับหลักสูตรโดยตรง</p>
      </div>

      <div class="header-actions">
        <button v-if="isContextual" type="button" @click="router.push('/curriculums')">
          กลับไปหน้าหลักสูตร
        </button>

        <button class="primary" type="button" @click="router.push({ path: '/majors/create', query: { curriculumId: contextualCurriculumId ?? filterCurriculumId ?? undefined } })">
          เพิ่มสาขาวิชา
        </button>
      </div>
    </div>

    <div class="toolbar filter-toolbar">
      <select v-if="!isContextual" v-model.number="filterCurriculumId" @change="loadMajors">
        <option :value="null">ทุกหลักสูตร</option>
        <option v-for="item in curriculums" :key="item.curriculumId" :value="item.curriculumId">
          {{ item.curriculumNameTh }}
        </option>
      </select>

      <select v-model.number="filterCoreGroupType" @change="loadMajors">
        <option :value="null">ทุกกลุ่มแกน</option>
        <option v-for="item in CORE_GROUP_TYPES" :key="item.value" :value="item.value">
          {{ item.label }}
        </option>
      </select>

      <input v-model="search" placeholder="ค้นหาชื่อสาขาวิชา" @keyup.enter="loadMajors" />
    </div>

    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th v-if="!isContextual">หลักสูตร</th>
            <th>กลุ่มแกน</th>
            <th>ชื่อสาขาวิชา</th>
            <th>ชื่ออังกฤษ</th>
            <th>หน่วยกิตขั้นต่ำ</th>
            <th>ลำดับ</th>
            <th>สถานะ</th>
            <th></th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td :colspan="isContextual ? 7 : 8">กำลังโหลดข้อมูล...</td>
          </tr>

          <tr v-else-if="!majors.length">
            <td :colspan="isContextual ? 7 : 8">ไม่พบข้อมูล</td>
          </tr>

          <tr v-for="item in majors" :key="item.majorId">
            <td v-if="!isContextual">{{ item.curriculumNameTh }}</td>
            <td>{{ coreGroupLabel(item.coreGroupType) }}</td>
            <td>{{ item.majorNameTh }}</td>
            <td>{{ item.majorNameEn || '-' }}</td>
            <td>{{ item.minTotalCredits }}</td>
            <td>{{ item.sortOrder }}</td>
            <td>{{ item.status }}</td>
            <td class="actions">
              <button class="primary" type="button" @click="manageGroups(item.majorId)">จัดการกลุ่ม</button>
              <button type="button" @click="openEditForm(item)">แก้ไข</button>
              <button class="danger" type="button" @click="remove(item.majorId)">ลบ</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="isFormOpen" class="modal-backdrop">
      <form class="modal form-grid" @submit.prevent="submitForm">
        <h2 class="full">{{ editingId ? 'แก้ไข' : 'เพิ่ม' }}สาขาวิชา</h2>

        <label v-if="!isContextual" class="full">
          หลักสูตร
          <select v-model.number="form.curriculumId" required @change="form.sortOrder = nextSortOrder">
            <option :value="0">-- เลือก --</option>
            <option v-for="item in curriculums" :key="item.curriculumId" :value="item.curriculumId">
              {{ item.curriculumNameTh }}
            </option>
          </select>
        </label>

        <p v-else class="full context-note">
          หลักสูตร: {{ contextCurriculum?.curriculumNameTh }}
        </p>

        <label class="full">
          กลุ่มแกน
          <select v-model.number="form.coreGroupType" required @change="form.sortOrder = nextSortOrder">
            <option v-for="item in CORE_GROUP_TYPES" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
        </label>

        <label class="full">
          ชื่อสาขาวิชาภาษาไทย
          <input v-model="form.majorNameTh" required />
        </label>

        <label class="full">
          ชื่อสาขาวิชาภาษาอังกฤษ
          <input v-model="form.majorNameEn" />
        </label>

        <label>
          หน่วยกิตขั้นต่ำ
          <input v-model.number="form.minTotalCredits" type="number" min="0" required />
        </label>

        <label>
          ลำดับ
          <input v-model.number="form.sortOrder" type="number" min="0" required />
        </label>

        <div class="status-auto-row full">
          <label class="status-field">
            สถานะ
            <select v-model="form.status">
              <option>ACTIVE</option>
              <option>INACTIVE</option>
            </select>
          </label>

          <label v-if="!editingId" class="auto-ge-box">
            <input v-model="form.addGeneralEducationGroups" type="checkbox" />
            <span>เพิ่มหมวดวิชาศึกษาทั่วไปให้อัตโนมัติ</span>
          </label>

          <div v-else></div>
        </div>

        <label class="full">
          รายละเอียด
          <textarea v-model="form.description" rows="3" />
        </label>

        <label class="full">
          คำอธิบายอาชีพ
          <textarea v-model="form.careerDescription" rows="4" />
        </label>

        <div class="form-actions full">
          <button type="button" @click="isFormOpen = false">ยกเลิก</button>
          <button class="primary">บันทึก</button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.page-header,
.toolbar,
.form-actions,
.header-actions {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  align-items: center;
}

.toolbar {
  justify-content: flex-start;
  flex-wrap: wrap;
  margin: 16px 0;
}

.toolbar select,
.toolbar input {
  min-width: 220px;
}

input,
select,
textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
}

button {
  padding: 9px 14px;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
}

.primary {
  background: #2563eb;
  color: #fff;
}

.danger {
  background: #ef4444;
  color: #fff;
  margin-left: 6px;
}

.table-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: auto;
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

.actions {
  white-space: nowrap;
}

.actions button {
  margin-left: 6px;
}

.error {
  color: #dc2626;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: #0f172a88;
  display: grid;
  place-items: center;
  padding: 24px;
}

.modal {
  width: min(820px, 100%);
  max-height: 90vh;
  overflow: auto;
  background: #fff;
  border-radius: 18px;
  padding: 24px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.form-grid label {
  display: grid;
  gap: 6px;
}

.full {
  grid-column: span 2;
}

.breadcrumb {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
  color: #64748b;
}

.breadcrumb a {
  color: #2563eb;
  text-decoration: none;
}

.context-note {
  padding: 10px;
  background: #eff6ff;
  border-radius: 10px;
}

.status-auto-row {
  grid-column: span 2;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  align-items: end;
}

.status-field {
  display: grid;
  gap: 6px;
}

.auto-ge-box {
  display: flex !important;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #f8fafc;
  font-weight: 600;
}

.auto-ge-box input {
  width: auto;
  margin: 0;
}

.auto-ge-box span {
  line-height: 1.4;
}

@media (max-width: 720px) {
  .status-auto-row {
    grid-template-columns: 1fr;
  }
}
</style>
