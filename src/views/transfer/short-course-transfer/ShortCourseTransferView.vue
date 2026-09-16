<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { useAutoFilter } from '@/composables/useAutoFilter'
import { shortCourseTransferService } from '@/services/shortCourseTransferService'
import { useAuthStore } from '@/stores/auth'
import { shortCourseLabel } from '@/utils/courseDisplay'
import ShortCourseEditModal from '@/components/ShortCourseEditModal.vue'
import type { ShortCourseTransferSourceSummary } from '@/models/short-course-transfer'

const router = useRouter()
const authStore = useAuthStore()
const canManage = computed(() => authStore.isStaff)
const items = ref<ShortCourseTransferSourceSummary[]>([])
const search = ref('')
const status = ref<string | null>(null)
const sortBy = ref<'sourceCourseNameTh' | 'transferCourseCount' | 'totalTransferCredits' | 'sourceCourseId' | 'status'>('sourceCourseNameTh')
const sortDirection = ref<'asc' | 'desc'>('asc')
const loading = ref(false)
const error = ref('')
const editCourseId = ref<number | null>(null)
const editModalOpen = ref(false)

const sourceLabel = (item: ShortCourseTransferSourceSummary) =>
  shortCourseLabel(item.sourceCourseId, item.sourceCourseCode, item.sourceCourseNameTh)
const apiError = (reason: unknown, fallback: string) =>
  axios.isAxiosError(reason) && typeof reason.response?.data?.message === 'string'
    ? reason.response.data.message
    : fallback

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    const pageSize = 100
    const loadedItems: ShortCourseTransferSourceSummary[] = []
    let pageIndex = 1
    let totalCount = 0

    do {
      const response = await shortCourseTransferService.getSources({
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
    error.value = apiError(reason, 'โหลดข้อมูลคลังหน่วยกิตไม่สำเร็จ')
  } finally {
    loading.value = false
  }
}

useAutoFilter(search, load)

const viewSource = (sourceCourseId: number) =>
  router.push({ name: 'short-course-transfer-detail', params: { sourceCourseId } })

const editShortCourse = (sourceCourseId: number) => {
  editCourseId.value = sourceCourseId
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

const createShortCourse = () => {
  editCourseId.value = null
  editModalOpen.value = true
}

const clearFilters = async () => {
  search.value = ''
  status.value = null
  sortBy.value = 'sourceCourseNameTh'
  sortDirection.value = 'asc'
  await load()
}

onMounted(load)
</script>

<template>
  <section>
    <header>
      <div>
        <h1>คลังหน่วยกิตหลักสูตรระยะสั้น</h1>
        <p>เลือกหลักสูตร/รายวิชาระยะสั้นเพื่อดูรายวิชาปกติที่เทียบได้</p>
      </div>
      <div class="header-actions">
        <button v-if="canManage" class="primary" @click="createShortCourse">เพิ่มหลักสูตรระยะสั้น</button>
      </div>
    </header>

    <p v-if="error" class="error notice">{{ error }}</p>
    <div class="filters">
      <input v-model="search" type="search" placeholder="ค้นหารหัสหรือชื่อหลักสูตรระยะสั้น" />
      <select v-model="status" @change="load">
        <option :value="null">ทุกสถานะ</option>
        <option>ACTIVE</option>
        <option>INACTIVE</option>
      </select>
      <select v-model="sortBy" @change="load">
        <option value="sourceCourseNameTh">ชื่อหลักสูตรระยะสั้น</option>
        <option value="transferCourseCount">จำนวนรายวิชาที่เทียบได้</option>
        <option value="totalTransferCredits">รวมหน่วยกิตที่เทียบได้</option>
        <option value="sourceCourseId">ID หลักสูตรระยะสั้น</option>
        <option value="status">สถานะหลักสูตรระยะสั้น</option>
      </select>
      <select v-model="sortDirection" @change="load">
        <option value="asc">น้อยไปมาก</option>
        <option value="desc">มากไปน้อย</option>
      </select>
      <button @click="clearFilters">ล้างตัวกรอง</button>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>หลักสูตร/รายวิชาระยะสั้นต้นทาง</th>
            <th>ปีหลักสูตร</th>
            <th>จำนวนรายวิชาที่เทียบได้</th>
            <th>รวมหน่วยกิตที่เทียบได้</th>
            <th>สถานะ</th>
            <th>จัดการ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.sourceCourseId">
            <td>
              <strong>{{ sourceLabel(item) }}</strong>
              <small v-if="item.sourceCourseNameEn">{{ item.sourceCourseNameEn }}</small>
            </td>
            <td>{{ item.sourceCourseYear || '-' }}</td>
            <td>{{ item.transferCourseCount }} รายวิชา</td>
            <td>{{ item.totalTransferCredits }} หน่วยกิต</td>
            <td>
              <strong :class="item.sourceCourseStatus === 'ACTIVE' ? 'active-count' : 'inactive-count'">
                {{ item.sourceCourseStatus }}
              </strong>
              <small class="transfer-status-counts">
                รายการเทียบโอน: {{ item.activeCount }} ACTIVE / {{ item.inactiveCount }} INACTIVE
              </small>
            </td>
            <td class="row-actions">
              <button class="primary" @click="viewSource(item.sourceCourseId)">ดูรายวิชา</button>
               <button v-if="canManage" @click="editShortCourse(item.sourceCourseId)">แก้ไขหลักสูตร</button>
            </td>
          </tr>
          <tr v-if="!loading && !items.length">
            <td colspan="6" class="empty">ยังไม่มีหลักสูตร/รายวิชาระยะสั้น</td>
          </tr>
          <tr v-if="loading">
            <td colspan="6" class="empty">กำลังโหลดข้อมูล...</td>
          </tr>
        </tbody>
      </table>
    </div>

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
header,.header-actions{display:flex;justify-content:space-between;align-items:center;gap:12px}h1{margin:0}header p{margin:6px 0 0;color:#64748b}.filters{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}.filters input{flex:2 1 280px}.filters select{flex:1 1 150px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;background:#fff}th,td{padding:12px;border:1px solid #e2e8f0;text-align:left;vertical-align:top}td:first-child strong,td:first-child small{display:block}td:first-child small{margin-top:4px;color:#64748b}button{padding:8px 12px;border:0;border-radius:8px;margin-left:5px;cursor:pointer}button:disabled{cursor:not-allowed;opacity:.5}.primary{background:#2563eb;color:#fff}.error{color:#dc2626}.notice{margin:14px 0;padding:12px;border-radius:10px;background:#fff}.result{display:grid;gap:4px;border-left:4px solid #16a34a}.active-count,.inactive-count{display:block;white-space:nowrap}.active-count{color:#15803d}.inactive-count{color:#64748b}.transfer-status-counts{display:block;margin-top:4px;color:#64748b;white-space:nowrap}.empty{text-align:center;color:#64748b;padding:18px}.row-actions{white-space:nowrap}@media(max-width:720px){header{align-items:flex-start;flex-direction:column}.header-actions{flex-wrap:wrap}.row-actions{white-space:normal}}
</style>
