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
  <section class="grid gap-5 text-slate-900">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div><h1 class="m-0 text-3xl font-bold text-blue-950">คลังหน่วยกิตหลักสูตรระยะสั้น</h1><p class="mt-1.5 text-slate-500">เลือกหลักสูตร/รายวิชาระยะสั้นเพื่อดูรายวิชาปกติที่เทียบได้</p></div>
      <div class="flex flex-wrap gap-2"><button v-if="canManage" class="rounded-lg bg-purple-600 px-4 py-2.5 font-semibold text-white hover:bg-purple-700" @click="createShortCourse">เพิ่มหลักสูตรระยะสั้น</button></div>
    </header>

    <p v-if="error" class="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-red-700">{{ error }}</p>
    <div class="grid grid-cols-1 gap-3 rounded-xl border border-purple-200 bg-purple-50/60 p-4 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1.2fr_1fr_auto]">
      <input v-model="search" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100" type="search" placeholder="ค้นหารหัสหรือชื่อหลักสูตรระยะสั้น" />
      <select v-model="status" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5" @change="load"><option :value="null">ทุกสถานะ</option><option>ACTIVE</option><option>INACTIVE</option></select>
      <select v-model="sortBy" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5" @change="load"><option value="sourceCourseNameTh">ชื่อหลักสูตรระยะสั้น</option><option value="transferCourseCount">จำนวนรายวิชาที่เทียบได้</option><option value="totalTransferCredits">รวมหน่วยกิตที่เทียบได้</option><option value="sourceCourseId">ID หลักสูตรระยะสั้น</option><option value="status">สถานะหลักสูตรระยะสั้น</option></select>
      <select v-model="sortDirection" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5" @change="load"><option value="asc">น้อยไปมาก</option><option value="desc">มากไปน้อย</option></select>
      <button class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50" @click="clearFilters">ล้างตัวกรอง</button>
    </div>

    <div class="overflow-x-auto rounded-xl border border-purple-200 bg-white shadow-sm">
      <table class="w-full min-w-[980px] border-collapse text-left">
        <thead><tr class="bg-purple-50 text-slate-700"><th class="px-4 py-3">หลักสูตร/รายวิชาระยะสั้นต้นทาง</th><th class="px-4 py-3">ปีหลักสูตร</th><th class="px-4 py-3">จำนวนรายวิชาที่เทียบได้</th><th class="px-4 py-3">รวมหน่วยกิตที่เทียบได้</th><th class="px-4 py-3">สถานะ</th><th class="px-4 py-3">จัดการ</th></tr></thead>
        <tbody>
          <tr v-for="item in items" :key="item.sourceCourseId" class="border-t border-slate-100 hover:bg-purple-50/40">
            <td class="border-l-4 border-l-purple-500 px-4 py-3"><strong>{{ sourceLabel(item) }}</strong><small v-if="item.sourceCourseNameEn" class="mt-1 block text-slate-500">{{ item.sourceCourseNameEn }}</small></td>
            <td class="px-4 py-3">{{ item.sourceCourseYear || '-' }}</td><td class="px-4 py-3">{{ item.transferCourseCount }} รายวิชา</td><td class="px-4 py-3"><span class="inline-flex rounded-full bg-green-100 px-2.5 py-1 font-semibold text-green-700">{{ item.totalTransferCredits }} หน่วยกิต</span></td>
            <td class="px-4 py-3"><strong :class="item.sourceCourseStatus === 'ACTIVE' ? 'text-green-700' : 'text-slate-500'">{{ item.sourceCourseStatus }}</strong><small class="mt-1 block whitespace-nowrap text-slate-500">รายการเทียบโอน: {{ item.activeCount }} ACTIVE / {{ item.inactiveCount }} INACTIVE</small></td>
            <td class="px-4 py-3"><div class="flex flex-wrap justify-end gap-2"><button class="rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700" @click="viewSource(item.sourceCourseId)">ดูรายวิชา</button><button v-if="canManage" class="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50" @click="editShortCourse(item.sourceCourseId)">แก้ไขหลักสูตร</button></div></td>
          </tr>
          <tr v-if="!loading && !items.length"><td colspan="6" class="px-4 py-8 text-center text-slate-500">ยังไม่มีหลักสูตร/รายวิชาระยะสั้น</td></tr>
          <tr v-if="loading"><td colspan="6" class="bg-purple-50 px-4 py-8 text-center text-purple-700">กำลังโหลดข้อมูล...</td></tr>
        </tbody>
      </table>
    </div>
    <ShortCourseEditModal v-if="canManage" :open="editModalOpen" :course-id="editCourseId" @close="closeEditModal" @saved="shortCourseSaved" />
  </section>
</template>
