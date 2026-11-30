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
  <section class="grid gap-5 text-slate-900">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div><h1 class="m-0 text-3xl font-bold text-blue-950">คลังหน่วยกิต: {{ sourceLabel }}</h1><p class="mt-1.5 text-slate-500">รายวิชาปกติที่เทียบได้จากหลักสูตร/รายวิชาระยะสั้นนี้</p></div>
      <div class="flex flex-wrap gap-2"><button class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50" @click="router.push({ name: 'short-course-transfers' })">กลับ</button><button v-if="canManage" class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50" :disabled="!fixedSource" @click="editShortCourse">แก้ไขหลักสูตร</button><button v-if="canManage" class="rounded-lg bg-purple-600 px-4 py-2.5 font-semibold text-white hover:bg-purple-700 disabled:opacity-50" :disabled="!fixedSource" @click="openCreate">เพิ่มรายวิชาที่เทียบได้</button></div>
    </header>

    <p v-if="error" class="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-red-700">{{ error }}</p>
    <div class="flex flex-wrap gap-3" aria-live="polite"><span class="rounded-lg border border-teal-200 bg-teal-50 px-4 py-2.5 text-slate-700">เทียบได้ <strong class="text-teal-700">{{ transferCourseCount }}</strong> รายวิชา</span><span class="rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-slate-700">รวมหน่วยกิตที่เทียบได้ <strong class="text-green-700">{{ totalTransferCredits }}</strong> หน่วยกิต</span></div>

    <div class="grid grid-cols-1 gap-3 rounded-xl border border-teal-200 bg-teal-50/60 p-4 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1.2fr_1fr_auto]">
      <input v-model="search" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100" type="search" placeholder="ค้นหา ID รหัส หรือชื่อรายวิชาปกติ" />
      <select v-model="status" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5" @change="loadItems"><option :value="null">ทุกสถานะ</option><option>ACTIVE</option><option>INACTIVE</option></select>
      <select v-model="sortBy" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5" @change="loadItems"><option value="targetCourseNameTh">ชื่อรายวิชาปกติ</option><option value="targetCourseCode">รหัสรายวิชาปกติ</option><option value="transferCredits">หน่วยกิตที่เทียบได้</option><option value="status">สถานะ</option><option value="shortCourseTransferId">ลำดับรายการ</option></select>
      <select v-model="sortDirection" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5" @change="loadItems"><option value="asc">น้อยไปมาก</option><option value="desc">มากไปน้อย</option></select>
      <button class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50" @click="clearFilters">ล้างตัวกรอง</button>
    </div>

    <div class="overflow-x-auto rounded-xl border border-teal-200 bg-white shadow-sm">
      <table class="w-full min-w-[900px] border-collapse text-left"><thead><tr class="bg-teal-50 text-slate-700"><th class="px-4 py-3">รายวิชาปกติที่เทียบได้</th><th class="px-4 py-3">หน่วยกิตรายวิชา</th><th class="px-4 py-3">หน่วยกิตที่เทียบได้</th><th class="px-4 py-3">สถานะ</th><th class="px-4 py-3">จัดการ</th></tr></thead><tbody>
        <tr v-for="item in items" :key="item.shortCourseTransferId" class="border-t border-slate-100 hover:bg-teal-50/40"><td class="px-4 py-3"><strong>{{ targetLabel(item) }}</strong><small v-if="item.targetCourseNameEn" class="mt-1 block text-slate-500">{{ item.targetCourseNameEn }}</small></td><td class="px-4 py-3">{{ item.targetCourseCredit }}</td><td class="px-4 py-3"><span class="inline-flex rounded-full bg-green-100 px-2.5 py-1 font-semibold text-green-700">{{ item.transferCredits }}</span></td><td class="px-4 py-3">{{ item.status }}</td><td class="px-4 py-3"><div class="flex justify-end gap-2"><button v-if="canManage" class="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50" @click="edit(item)">แก้ไข</button><button v-if="canManage" class="rounded-lg bg-red-600 px-3 py-2 font-semibold text-white hover:bg-red-700" @click="remove(item.shortCourseTransferId)">ลบ</button></div></td></tr>
        <tr v-if="!loading && !items.length"><td colspan="5" class="px-4 py-8 text-center text-slate-500">ยังไม่มีรายวิชาที่เทียบได้สำหรับรายการนี้</td></tr><tr v-if="loading"><td colspan="5" class="bg-teal-50 px-4 py-8 text-center text-teal-700">กำลังโหลดข้อมูล...</td></tr>
      </tbody></table>
    </div>
    <ShortCourseTransferModal v-if="canManage" :open="modalOpen" :fixed-source="fixedSource" :editing-item="editingItem" @close="closeModal" @saved="loadItems" />
    <ShortCourseEditModal v-if="canManage" :open="editModalOpen" :course-id="editCourseId" @close="closeEditModal" @saved="shortCourseSaved" />
  </section>
</template>
