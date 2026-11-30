<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import BrowsePagination from '@/components/BrowsePagination.vue'
import { useAutoFilter } from '@/composables/useAutoFilter'
import type { Curriculum } from '@/models/curriculum'
import { curriculumService } from '@/services/curriculumService'
import { DEGREE_LEVELS, degreeLevelLabel } from '@/constants/appConstants'
import type { DegreeLevel } from '@/models/curriculum'

const curriculums = ref<Curriculum[]>([])
const search = ref('')
const year = ref<number | null>(null)
const degreeLevel = ref<DegreeLevel | null>(null)
const status = ref<string | null>(null)
const pageIndex = ref(1)
const pageSize = 20
const totalPages = ref(0)
const totalCount = ref(0)
const loading = ref(false)
const errorMessage = ref('')

const setYear = (event: Event) => {
  const value = (event.target as HTMLInputElement).value
  year.value = value ? Number(value) : null
}

const loadCurriculums = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const response = await curriculumService.getAll({
      search: search.value || null,
      year: year.value,
      degreeLevel: degreeLevel.value,
      status: status.value,
      pageIndex: pageIndex.value,
      pageSize,
    })
    curriculums.value = response.data.data
    totalPages.value = response.data.totalPages
    totalCount.value = response.data.totalCount
  } catch {
    curriculums.value = []
    errorMessage.value = 'ไม่สามารถโหลดข้อมูลหลักสูตรได้ กรุณาลองใหม่อีกครั้ง'
  } finally {
    loading.value = false
  }
}

const applyFilter = () => {
  pageIndex.value = 1
  void loadCurriculums()
}

const changePage = (page: number) => {
  pageIndex.value = page
  void loadCurriculums()
}

useAutoFilter(search, applyFilter)
watch([year, degreeLevel, status], applyFilter)
onMounted(loadCurriculums)
</script>

<template>
  <section class="mx-auto w-full max-w-[1720px] min-w-0 text-slate-900">
    <header class="mb-5 flex items-start justify-between gap-5">
      <div>
        <h1 class="m-0 border-l-4 border-blue-600 pl-3.5 text-3xl font-bold text-blue-950">
          หลักสูตร
        </h1>
        <p class="mt-2 mb-0 text-slate-500">
          ค้นหาและดูข้อมูลหลักสูตรของคณะวิทยาศาสตร์และเทคโนโลยี
        </p>
      </div>
    </header>

    <div
      class="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-blue-50/60 p-4 md:grid-cols-5"
    >
      <input
        v-model="search"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 md:col-span-2"
        type="search"
        placeholder="ค้นหารหัสหรือชื่อหลักสูตร"
      />
      <input
        class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        :value="year ?? ''"
        type="number"
        min="2400"
        max="2700"
        placeholder="ปีหลักสูตร"
        @input="setYear"
      />
      <select
        v-model="degreeLevel"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      >
        <option :value="null">ทุกระดับหลักสูตร</option>
        <option v-for="level in DEGREE_LEVELS" :key="level.value" :value="level.value">
          {{ level.label }}
        </option>
      </select>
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
      v-if="errorMessage"
      class="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-red-700"
    >
      {{ errorMessage }}
    </div>
    <div
      v-if="loading"
      class="rounded-xl border border-blue-200 bg-blue-50 px-5 py-9 text-center text-blue-700"
    >
      กำลังโหลดข้อมูล...
    </div>
    <div
      v-else-if="curriculums.length === 0"
      class="rounded-xl border border-slate-200 bg-white px-5 py-9 text-center text-slate-500"
    >
      ไม่พบข้อมูล
    </div>
    <div v-else class="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      <article
        v-for="item in curriculums"
        :key="item.curriculumId"
        class="flex min-h-48 flex-col rounded-xl border border-slate-200 border-t-4 border-t-blue-700 bg-white p-5 transition hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-sm"
      >
        <span class="text-base font-bold tracking-wide text-blue-700">{{
          item.curriculumCode
        }}</span>
        <h2 class="mt-2 mb-1 text-xl font-bold text-blue-950">{{ item.curriculumNameTh }}</h2>
        <div class="text-slate-500">{{ item.curriculumNameEn || '-' }}</div>
        <div class="my-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <span class="inline-flex rounded-full bg-blue-50 px-2.5 py-1 font-bold text-blue-700"
            >พ.ศ. {{ item.curriculumYear }}</span
          ><span>{{ degreeLevelLabel(item.degreeLevel) }}</span
          ><span>เริ่มใช้ {{ item.startAcademicYear }}</span>
        </div>
        <div class="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span
            class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
            :class="
              item.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            "
          >
            {{ item.status === 'ACTIVE' ? 'ใช้งาน' : 'ไม่ใช้งาน' }}
          </span>
          <RouterLink
            class="inline-flex items-center justify-center rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700"
            :to="`/browse/curriculums/${item.curriculumId}`"
            >ดูรายละเอียด</RouterLink
          >
        </div>
      </article>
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
