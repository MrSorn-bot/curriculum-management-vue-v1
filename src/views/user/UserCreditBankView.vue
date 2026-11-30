<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import BrowsePagination from '@/components/BrowsePagination.vue'
import { useAutoFilter } from '@/composables/useAutoFilter'
import type { ShortCourseTransfer } from '@/models/short-course-transfer'
import { shortCourseTransferService } from '@/services/shortCourseTransferService'
import './browse.css'

const items = ref<ShortCourseTransfer[]>([])
const search = ref('')
const status = ref<string | null>(null)
const pageIndex = ref(1)
const pageSize = 20
const totalPages = ref(0)
const totalCount = ref(0)
const loading = ref(false)
const errorMessage = ref('')

const loadItems = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const response = await shortCourseTransferService.getAll({
      search: search.value || null,
      status: status.value,
      pageIndex: pageIndex.value,
      pageSize,
    })
    items.value = response.data.data
    totalPages.value = response.data.totalPages
    totalCount.value = response.data.totalCount
  } catch {
    items.value = []
    errorMessage.value = 'ไม่สามารถโหลดข้อมูลคลังหน่วยกิตได้'
  } finally {
    loading.value = false
  }
}

const applyFilter = () => {
  pageIndex.value = 1
  void loadItems()
}
const changePage = (page: number) => {
  pageIndex.value = page
  void loadItems()
}
useAutoFilter(search, applyFilter)
watch(status, applyFilter)
onMounted(loadItems)
</script>

<template>
  <section class="browse-page w-full min-w-0 text-slate-900">
    <header class="mb-6">
      <h1 class="m-0 border-l-4 border-teal-600 pl-3.5 text-3xl font-bold text-blue-950">
        คลังหน่วยกิตหลักสูตรระยะสั้น
      </h1>
      <p class="mt-2 text-slate-500">
        ดูรายวิชาปกติและจำนวนหน่วยกิตที่หลักสูตรระยะสั้นสามารถเทียบได้
      </p>
    </header>
    <div
      class="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 md:grid-cols-[2fr_1fr]"
    >
      <input
        v-model="search"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
        type="search"
        placeholder="ค้นหาชื่อหลักสูตรระยะสั้น หรือรหัส/ชื่อรายวิชาเป้าหมาย"
      />
      <select
        v-model="status"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
      >
        <option :value="null">ทุกสถานะ</option>
        <option value="ACTIVE">ACTIVE</option>
        <option value="INACTIVE">INACTIVE</option>
      </select>
    </div>
    <div
      v-if="errorMessage"
      class="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-red-700"
    >
      {{ errorMessage }}
    </div>
    <div class="overflow-x-auto rounded-xl border border-teal-200 bg-white shadow-sm">
      <table class="w-full min-w-[980px] border-collapse text-left">
        <thead>
          <tr class="bg-teal-50 text-slate-700">
            <th class="px-4 py-3">หลักสูตรระยะสั้น</th>
            <th class="px-4 py-3">รายวิชาที่เทียบได้</th>
            <th class="px-4 py-3">หน่วยกิตรายวิชา</th>
            <th class="px-4 py-3">เทียบได้</th>
            <th class="px-4 py-3">สถานะ</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td class="bg-teal-50 px-4 py-8 text-center text-teal-700" colspan="6">
              กำลังโหลดข้อมูล...
            </td>
          </tr>
          <tr v-else-if="items.length === 0">
            <td class="px-4 py-8 text-center text-slate-500" colspan="6">ไม่พบข้อมูล</td>
          </tr>
          <tr
            v-for="item in items"
            v-else
            :key="item.shortCourseTransferId"
            class="border-t border-slate-100 hover:bg-teal-50/40"
          >
            <td class="border-l-4 border-l-purple-500 px-4 py-3">
              <strong class="text-purple-950">{{ item.sourceCourseNameTh }}</strong>
              <div class="text-slate-500">{{ item.sourceCourseCode || '-' }}</div>
            </td>
            <td class="px-4 py-3">
              <strong>{{ item.targetCourseCode || '-' }} {{ item.targetCourseNameTh }}</strong>
              <div class="text-slate-500">{{ item.targetCourseNameEn || '-' }}</div>
            </td>
            <td class="px-4 py-3">{{ item.targetCourseCredit }}</td>
            <td class="px-4 py-3">
              <span
                class="inline-flex rounded-full bg-green-100 px-2.5 py-1 font-semibold text-green-700"
                >{{ item.transferCredits }} หน่วยกิต</span
              >
            </td>
            <td class="px-4 py-3">
              <span
                class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                :class="
                  item.status === 'ACTIVE'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-red-100 text-red-700'
                "
                >{{ item.status === 'ACTIVE' ? 'ใช้งาน' : 'ไม่ใช้งาน' }}</span
              >
            </td>
            <td class="px-4 py-3">
              <RouterLink
                class="inline-flex rounded-lg bg-teal-600 px-3 py-2 font-semibold text-white hover:bg-teal-700"
                :to="`/browse/short-courses/${item.sourceCourseId}`"
                >ดูหลักสูตร</RouterLink
              >
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <BrowsePagination
      :page-index="pageIndex"
      :total-pages="totalPages"
      :total-count="totalCount"
      :loading="loading"
      @change="changePage"
    />
  </section>
</template>
