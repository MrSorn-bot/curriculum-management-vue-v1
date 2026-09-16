<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import ShortCourseTransferModal from '@/components/ShortCourseTransferModal.vue'
import ShortCourseEditModal from '@/components/ShortCourseEditModal.vue'
import { useAutoFilter } from '@/composables/useAutoFilter'
import { courseService } from '@/services/courseService'
import { shortCourseTransferService } from '@/services/shortCourseTransferService'
import { useAuthStore } from '@/stores/auth'
import { shortCourseLabel } from '@/utils/courseDisplay'
import type { Course } from '@/models/course'
import type { ShortCourseTransfer } from '@/models/short-course-transfer'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const canManage = computed(() => authStore.isStaff)
const sourceCourseId = computed(() => Number(route.params.sourceCourseId))
const source = ref<Course | null>(null)
const items = ref<ShortCourseTransfer[]>([])
const search = ref('')
const status = ref<string | null>(null)
const sortBy = ref('targetCourseNameTh')
const sortDirection = ref<'asc' | 'desc'>('asc')
const loading = ref(false)
const error = ref('')
const modalOpen = ref(false)
const editingItem = ref<ShortCourseTransfer | null>(null)
const editCourseId = ref<number | null>(null)
const editModalOpen = ref(false)

const transferCourseCount = computed(() =>
  new Set(items.value.map((item) => item.targetCourseId)).size,
)
const totalTransferCredits = computed(() =>
  items.value.reduce((total, item) => total + item.transferCredits, 0),
)

const fixedSource = computed(() => source.value ? {
  sourceCourseId: source.value.courseId,
  sourceCourseCode: source.value.courseCode,
  sourceCourseNameTh: source.value.courseNameTh,
} : null)
const sourceLabel = computed(() => {
  if (!source.value) return `#${sourceCourseId.value}`
  return shortCourseLabel(source.value.courseId, source.value.courseCode, source.value.courseNameTh)
})
const targetLabel = (item: ShortCourseTransfer) =>
  `${item.targetCourseCode?.trim() || `#${item.targetCourseId}`} - ${item.targetCourseNameTh}`
const apiError = (reason: unknown, fallback: string) =>
  axios.isAxiosError(reason) && typeof reason.response?.data?.message === 'string'
    ? reason.response.data.message
    : fallback

const loadSource = async () => {
  if (!Number.isInteger(sourceCourseId.value) || sourceCourseId.value <= 0) {
    error.value = 'เลขอ้างอิงหลักสูตร/รายวิชาระยะสั้นไม่ถูกต้อง'
    return
  }
  try {
    const response = await courseService.getById(sourceCourseId.value)
    if (response.data.courseType !== 1) {
      error.value = 'รายการที่เลือกไม่ใช่หลักสูตร/รายวิชาระยะสั้น'
      source.value = null
      return
    }
    source.value = response.data
  } catch (reason) {
    error.value = apiError(reason, 'ไม่พบหลักสูตร/รายวิชาระยะสั้นที่เลือก')
  }
}

const loadItems = async () => {
  if (!Number.isInteger(sourceCourseId.value) || sourceCourseId.value <= 0) return
  loading.value = true
  try {
    const pageSize = 100
    const loadedItems: ShortCourseTransfer[] = []
    let pageIndex = 1
    let totalCount = 0

    do {
      const response = await shortCourseTransferService.getAll({
        sourceCourseId: sourceCourseId.value,
        search: search.value.trim() || null,
        status: status.value,
        sortBy: sortBy.value,
        sortDirection: sortDirection.value,
        pageIndex,
        pageSize,
      })
      loadedItems.push(...response.data.data)
      totalCount = response.data.totalCount
      pageIndex += 1
    } while (loadedItems.length < totalCount)

    items.value = loadedItems
  } catch (reason) {
    error.value = apiError(reason, 'โหลดรายวิชาที่เทียบได้ไม่สำเร็จ')
  } finally {
    loading.value = false
  }
}

const load = async () => {
  error.value = ''
  await Promise.all([loadSource(), loadItems()])
}

useAutoFilter(search, loadItems)

const openCreate = () => {
  editingItem.value = null
  modalOpen.value = true
}

const editShortCourse = () => {
  editCourseId.value = sourceCourseId.value
  editModalOpen.value = true
}

const closeEditModal = () => {
  editModalOpen.value = false
  editCourseId.value = null
}

const shortCourseSaved = async () => {
  closeEditModal()
  await load()
}

const edit = (item: ShortCourseTransfer) => {
  editingItem.value = item
  modalOpen.value = true
}

const remove = async (id: number) => {
  if (!confirm('ต้องการลบรายการนี้หรือไม่?')) return
  try {
    await shortCourseTransferService.remove(id)
    await loadItems()
  } catch (reason) {
    error.value = apiError(reason, 'ลบข้อมูลไม่สำเร็จ')
  }
}

const clearFilters = async () => {
  search.value = ''
  status.value = null
  sortBy.value = 'targetCourseNameTh'
  sortDirection.value = 'asc'
  await loadItems()
}

const closeModal = () => {
  modalOpen.value = false
  editingItem.value = null
}

watch(sourceCourseId, load)
onMounted(load)
</script>

<template>
  <section>
    <header>
      <div>
        <h1>คลังหน่วยกิต: {{ sourceLabel }}</h1>
        <p>รายวิชาปกติที่เทียบได้จากหลักสูตร/รายวิชาระยะสั้นนี้</p>
      </div>
      <div class="header-actions">
        <button @click="router.push({ name: 'short-course-transfers' })">กลับ</button>
        <button v-if="canManage" :disabled="!fixedSource" @click="editShortCourse">แก้ไขหลักสูตร</button>
        <button v-if="canManage" class="primary" :disabled="!fixedSource" @click="openCreate">เพิ่มรายวิชาที่เทียบได้</button>
      </div>
    </header>

    <p v-if="error" class="error notice">{{ error }}</p>

    <div class="summary" aria-live="polite">
      <span>เทียบได้ <strong>{{ transferCourseCount }}</strong> รายวิชา</span>
      <span>รวมหน่วยกิตที่เทียบได้ <strong>{{ totalTransferCredits }}</strong> หน่วยกิต</span>
    </div>

    <div class="filters">
      <input v-model="search" type="search" placeholder="ค้นหา ID รหัส หรือชื่อรายวิชาปกติ" />
      <select v-model="status" @change="loadItems">
        <option :value="null">ทุกสถานะ</option>
        <option>ACTIVE</option>
        <option>INACTIVE</option>
      </select>
      <select v-model="sortBy" @change="loadItems">
        <option value="targetCourseNameTh">ชื่อรายวิชาปกติ</option>
        <option value="targetCourseCode">รหัสรายวิชาปกติ</option>
        <option value="transferCredits">หน่วยกิตที่เทียบได้</option>
        <option value="status">สถานะ</option>
        <option value="shortCourseTransferId">ลำดับรายการ</option>
      </select>
      <select v-model="sortDirection" @change="loadItems">
        <option value="asc">น้อยไปมาก</option>
        <option value="desc">มากไปน้อย</option>
      </select>
      <button @click="clearFilters">ล้างตัวกรอง</button>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>รายวิชาปกติที่เทียบได้</th>
            <th>หน่วยกิตรายวิชา</th>
            <th>หน่วยกิตที่เทียบได้</th>
            <th>สถานะ</th>
            <th>จัดการ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.shortCourseTransferId">
            <td>
              <strong>{{ targetLabel(item) }}</strong>
              <small v-if="item.targetCourseNameEn">{{ item.targetCourseNameEn }}</small>
            </td>
            <td>{{ item.targetCourseCredit }}</td>
            <td>{{ item.transferCredits }}</td>
            <td>{{ item.status }}</td>
            <td class="row-actions">
              <button v-if="canManage" @click="edit(item)">แก้ไข</button>
              <button v-if="canManage" class="danger" @click="remove(item.shortCourseTransferId)">ลบ</button>
            </td>
          </tr>
          <tr v-if="!loading && !items.length">
            <td colspan="5" class="empty">ยังไม่มีรายวิชาที่เทียบได้สำหรับรายการนี้</td>
          </tr>
          <tr v-if="loading">
            <td colspan="5" class="empty">กำลังโหลดข้อมูล...</td>
          </tr>
        </tbody>
      </table>
    </div>

    <ShortCourseTransferModal
      v-if="canManage"
      :open="modalOpen"
      :fixed-source="fixedSource"
      :editing-item="editingItem"
      @close="closeModal"
      @saved="loadItems"
    />
    <ShortCourseEditModal
      v-if="canManage"
      :open="editModalOpen"
      :course-id="editCourseId"
      @close="closeEditModal"
      @saved="shortCourseSaved"
    />
  </section>
</template>

<style scoped>
header,.header-actions{display:flex;justify-content:space-between;align-items:center;gap:12px}h1{margin:0}header p{margin:6px 0 0;color:#64748b}.summary{display:flex;flex-wrap:wrap;gap:12px;margin:16px 0}.summary span{padding:10px 14px;border:1px solid #bfdbfe;border-radius:10px;background:#eff6ff;color:#334155}.filters{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}.filters input{flex:2 1 280px}.filters select{flex:1 1 150px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;background:#fff}th,td{padding:12px;border:1px solid #e2e8f0;text-align:left;vertical-align:top}td:first-child strong,td:first-child small{display:block}td:first-child small{margin-top:4px;color:#64748b}button{padding:8px 12px;border:0;border-radius:8px;margin-left:5px;cursor:pointer}button:disabled{cursor:not-allowed;opacity:.5}.primary{background:#2563eb;color:#fff}.danger{background:#ef4444;color:#fff}.error{color:#dc2626}.notice{margin:14px 0;padding:12px;border-radius:10px;background:#fff}.empty{text-align:center;color:#64748b;padding:18px}.row-actions{white-space:nowrap}@media(max-width:760px){header{align-items:flex-start;flex-direction:column}.header-actions{flex-wrap:wrap}.row-actions{white-space:normal}}
</style>
