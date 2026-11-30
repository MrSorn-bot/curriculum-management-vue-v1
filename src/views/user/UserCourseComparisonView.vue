<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import BrowsePagination from '@/components/BrowsePagination.vue'
import { useAutoFilter } from '@/composables/useAutoFilter'
import type { Course } from '@/models/course'
import type { CourseTransfer } from '@/models/course-transfer'
import type { CurriculumTransfer } from '@/models/curriculum-transfer'
import type { Major } from '@/models/major'
import { courseService } from '@/services/courseService'
import { courseTransferService } from '@/services/courseTransferService'
import { curriculumTransferService } from '@/services/curriculumTransferService'
import { majorService } from '@/services/majorService'
import { fetchAllPages } from '@/utils/fetchAllPages'
import './browse.css'

interface ComparisonRow extends CourseTransfer {
  oldCourse: Course | null
  newCourse: Course | null
}

const pairs = ref<CurriculumTransfer[]>([])
const selectedId = ref<number | null>(null)
const oldMajor = ref<Major | null>(null)
const newMajor = ref<Major | null>(null)
const rows = ref<ComparisonRow[]>([])
const search = ref('')
const status = ref<string | null>(null)
const pageIndex = ref(1)
const pageSize = 20
const totalPages = ref(0)
const totalCount = ref(0)
const loading = ref(false)
const errorMessage = ref('')

const selectedPair = computed(
  () => pairs.value.find((item) => item.curriculumTransferId === selectedId.value) ?? null,
)

const loadRows = async () => {
  if (!selectedId.value || !selectedPair.value) {
    rows.value = []
    oldMajor.value = null
    newMajor.value = null
    totalPages.value = 0
    totalCount.value = 0
    return
  }
  loading.value = true
  errorMessage.value = ''
  try {
    const pair = selectedPair.value
    const [oldMajorResponse, newMajorResponse, transferResponse] = await Promise.all([
      majorService.getById(pair.oldMajorId),
      majorService.getById(pair.newMajorId),
      courseTransferService.getAll({
        curriculumTransferId: selectedId.value,
        search: search.value || null,
        status: status.value,
        pageIndex: pageIndex.value,
        pageSize,
      }),
    ])
    oldMajor.value = oldMajorResponse.data
    newMajor.value = newMajorResponse.data
    totalPages.value = transferResponse.data.totalPages
    totalCount.value = transferResponse.data.totalCount
    rows.value = await Promise.all(
      transferResponse.data.data.map(async (item) => {
        const [oldResult, newResult] = await Promise.allSettled([
          courseService.getById(item.oldCourseId),
          courseService.getById(item.newCourseId),
        ])
        return {
          ...item,
          oldCourse: oldResult.status === 'fulfilled' ? oldResult.value.data : null,
          newCourse: newResult.status === 'fulfilled' ? newResult.value.data : null,
        }
      }),
    )
  } catch {
    rows.value = []
    errorMessage.value = 'ไม่สามารถโหลดผลการเทียบรายวิชาได้'
  } finally {
    loading.value = false
  }
}

const applyFilter = () => {
  pageIndex.value = 1
  void loadRows()
}

const changePage = (page: number) => {
  pageIndex.value = page
  void loadRows()
}

useAutoFilter(search, applyFilter)
watch(status, applyFilter)
watch(selectedId, applyFilter)

onMounted(async () => {
  try {
    pairs.value = await fetchAllPages((pageIndex) =>
      curriculumTransferService.getAll({ pageIndex, pageSize: 100 }),
    )
    selectedId.value = pairs.value[0]?.curriculumTransferId ?? null
  } catch {
    errorMessage.value = 'ไม่สามารถโหลดคู่หลักสูตรที่บันทึกไว้ได้'
  }
})
</script>

<template>
  <section class="browse-page w-full min-w-0 text-slate-900">
    <header class="mb-6">
      <h1 class="m-0 border-l-4 border-orange-500 pl-3.5 text-3xl font-bold text-blue-950">
        ผลการเทียบรายวิชาระหว่างหลักสูตรเก่ากับหลักสูตรใหม่
      </h1>
      <p class="mt-2 text-slate-500">แสดงเฉพาะคู่เทียบที่บันทึกไว้ในระบบ</p>
    </header>

    <div
      class="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2 lg:grid-cols-[minmax(320px,1.6fr)_minmax(260px,1fr)_minmax(200px,.8fr)]"
    >
      <select
        v-model="selectedId"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      >
        <option :value="null">เลือกคู่หลักสูตรและสาขา</option>
        <option
          v-for="pair in pairs"
          :key="pair.curriculumTransferId"
          :value="pair.curriculumTransferId"
        >
          {{ pair.oldMajorNameTh }} → {{ pair.newMajorNameTh }}
        </option>
      </select>
      <input
        v-model="search"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        type="search"
        placeholder="ค้นหารหัสรายวิชา"
      />
      <select
        v-model="status"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      >
        <option :value="null">ทุกสถานะ</option>
        <option value="ACTIVE">ACTIVE</option>
        <option value="INACTIVE">INACTIVE</option>
      </select>
    </div>

    <div
      v-if="oldMajor && newMajor"
      class="mb-5 grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] lg:items-center lg:gap-6"
    >
      <article
        class="min-h-[140px] rounded-xl border border-orange-200 border-l-4 border-l-orange-500 bg-orange-50 p-5 shadow-sm"
      >
        <small class="font-semibold text-orange-700">หลักสูตรเก่า</small>
        <strong class="mt-1 block text-lg text-orange-950">{{ oldMajor.curriculumNameTh }}</strong>
        <span class="mt-1 block text-sm text-slate-600"
          >{{ oldMajor.curriculumCode }} · ปี {{ oldMajor.curriculumYear || '-' }}</span
        >
        <span class="mt-1 block text-slate-700">สาขา{{ oldMajor.majorNameTh }}</span>
      </article>
      <div
        class="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-600"
      >
        →
      </div>
      <article
        class="min-h-[140px] rounded-xl border border-blue-200 border-l-4 border-l-blue-600 bg-blue-50 p-5 shadow-sm"
      >
        <small class="font-semibold text-blue-700">หลักสูตรใหม่</small>
        <strong class="mt-1 block text-lg text-blue-950">{{ newMajor.curriculumNameTh }}</strong>
        <span class="mt-1 block text-sm text-slate-600"
          >{{ newMajor.curriculumCode }} · ปี {{ newMajor.curriculumYear || '-' }}</span
        >
        <span class="mt-1 block text-slate-700">สาขา{{ newMajor.majorNameTh }}</span>
      </article>
    </div>

    <div
      v-if="errorMessage"
      class="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-red-700"
    >
      {{ errorMessage }}
    </div>
    <div class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table class="w-full min-w-[900px] table-fixed border-collapse text-left">
        <colgroup>
          <col class="w-[38%]" />
          <col class="w-10" />
          <col class="w-[38%]" />
          <col class="w-[20%]" />
        </colgroup>
        <thead>
          <tr class="bg-slate-50 text-slate-700">
            <th class="px-4 py-3">รายวิชาเก่า</th>
            <th class="w-16 px-4 py-3"></th>
            <th class="px-4 py-3">รายวิชาใหม่</th>
            <th class="px-4 py-3">สถานะ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td class="bg-blue-50 px-4 py-8 text-center text-blue-700" colspan="4">
              กำลังโหลดข้อมูล...
            </td>
          </tr>
          <tr v-else-if="!selectedId">
            <td class="px-4 py-8 text-center text-slate-500" colspan="4">
              กรุณาเลือกคู่หลักสูตรและสาขา
            </td>
          </tr>
          <tr v-else-if="rows.length === 0">
            <td class="px-4 py-8 text-center text-slate-500" colspan="4">ไม่พบผลการเทียบรายวิชา</td>
          </tr>
          <tr
            v-for="row in rows"
            v-else
            :key="row.courseTransferId"
            class="border-t border-slate-100 hover:bg-slate-50/70"
          >
            <td class="border-l-4 border-l-orange-400 bg-orange-50/60 px-4 py-4">
              <strong class="text-orange-950">{{ row.oldCourseCode }}</strong>
              <div class="mt-1">{{ row.oldCourse?.courseNameTh || '-' }}</div>
              <div class="mt-1 text-sm text-slate-500">
                ปี {{ row.oldCourse?.courseYear || '-' }} ·
                {{ row.oldCourse?.credit ?? '-' }} หน่วยกิต
              </div>
            </td>
            <td class="px-4 py-4 text-center">
              <span
                class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-600"
                >→</span
              >
            </td>
            <td class="border-l-4 border-l-blue-500 bg-blue-50/60 px-4 py-4">
              <strong class="text-blue-950">{{ row.newCourseCode }}</strong>
              <div class="mt-1">{{ row.newCourse?.courseNameTh || '-' }}</div>
              <div class="mt-1 text-sm text-slate-500">
                ปี {{ row.newCourse?.courseYear || '-' }} ·
                {{ row.newCourse?.credit ?? '-' }} หน่วยกิต
              </div>
            </td>
            <td class="px-4 py-4">
              <span
                class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                :class="
                  row.status === 'ACTIVE'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-red-100 text-red-700'
                "
                >{{ row.status === 'ACTIVE' ? 'ใช้งาน' : 'ไม่ใช้งาน' }}</span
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
