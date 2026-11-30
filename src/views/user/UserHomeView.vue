<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  FileText,
  GraduationCap,
  Library,
  Search,
} from 'lucide-vue-next'
import './browse.css'

const router = useRouter()
const courseSearch = ref('')

const homeInformation =
  'ระบบนี้จัดทำขึ้นเพื่อรวบรวมและเผยแพร่ข้อมูลหลักสูตร รายวิชา โครงสร้างหลักสูตร ผลการเทียบรายวิชา และข้อมูลการเทียบหน่วยกิตของคณะวิทยาศาสตร์และเทคโนโลยี เพื่อให้สามารถค้นหาและตรวจสอบข้อมูลได้สะดวกยิ่งขึ้น'

const homeNotice = 'ข้อมูลที่แสดงในระบบเป็นข้อมูลที่บันทึกไว้ภายในคณะวิทยาศาสตร์และเทคโนโลยี'

const searchableInformation = [
  {
    title: 'หลักสูตรและสาขาวิชา',
    description: 'ดูรายละเอียดหลักสูตรและโครงสร้างของแต่ละสาขา',
    icon: GraduationCap,
    iconClass: 'bg-blue-50 text-blue-700',
  },
  {
    title: 'รายวิชา',
    description: 'ค้นหาด้วยรหัส ชื่อ ปีรายวิชา และข้อมูลหน่วยกิต',
    icon: BookOpen,
    iconClass: 'bg-sky-50 text-sky-700',
  },
  {
    title: 'ผลเทียบรายวิชา',
    description: 'ตรวจสอบคู่รายวิชาระหว่างหลักสูตรเก่าและใหม่',
    icon: ArrowLeftRight,
    iconClass: 'bg-orange-50 text-orange-700',
  },
  {
    title: 'รายงานข้อมูล',
    description: 'ดูรายงานข้อมูลตามประเภทและเงื่อนไขที่ระบบรองรับ',
    icon: FileText,
    iconClass: 'bg-violet-50 text-violet-700',
  },
]

const submitCourseSearch = async () => {
  const keyword = courseSearch.value.trim()
  await router.push({
    path: '/browse/courses',
    query: keyword ? { search: keyword } : {},
  })
}
</script>

<template>
  <section class="mx-auto w-full max-w-[1680px] min-w-0 text-slate-900">
    <div
      class="grid grid-cols-1 gap-10 py-8 lg:py-12 xl:grid-cols-[minmax(0,1.05fr)_minmax(420px,.95fr)] xl:gap-[clamp(48px,5vw,88px)]"
    >
      <div class="min-w-0 self-center">
        <p class="mb-3 text-sm font-semibold tracking-wide text-blue-700">
          คณะวิทยาศาสตร์และเทคโนโลยี
        </p>
        <h1
          class="m-0 max-w-[760px] text-4xl leading-[1.18] font-bold tracking-tight text-blue-950 lg:text-5xl 2xl:text-[56px]"
        >
          ระบบจัดการข้อมูลหลักสูตร<br class="hidden sm:block" />
          และรายวิชา
        </h1>
        <p class="mt-5 max-w-[760px] text-base leading-8 text-slate-600 lg:text-lg">
          ค้นหาและศึกษาข้อมูลหลักสูตร โครงสร้างหลักสูตร รายวิชา ผลการเทียบรายวิชา
          และข้อมูลหน่วยกิตที่เกี่ยวข้องภายในคณะ
        </p>

        <RouterLink
          to="/browse/curriculums"
          class="mt-7 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
        >
          ค้นหาหลักสูตร
          <ArrowRight :size="17" aria-hidden="true" />
        </RouterLink>

        <aside
          class="mt-9 max-w-[760px] rounded-r-xl border-l-4 border-blue-500 bg-blue-50/60 px-5 py-4"
        >
          <h2 class="text-sm font-semibold text-blue-800">เกี่ยวกับระบบ</h2>
          <p class="mt-1.5 text-[15px] leading-7 text-slate-600">{{ homeInformation }}</p>
        </aside>
      </div>

      <div class="min-w-0 self-center">
        <section
          class="rounded-2xl border border-slate-200 border-t-blue-500 bg-white p-5 shadow-sm sm:p-6"
        >
          <div class="flex items-start gap-4">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"
            >
              <Library :size="22" :stroke-width="1.8" aria-hidden="true" />
            </div>
            <div class="min-w-0 flex-1">
              <h2 class="text-xl font-semibold text-slate-900">ข้อมูลหลักสูตร</h2>
              <p class="mt-1.5 leading-7 text-slate-600">
                ศึกษารายละเอียดหลักสูตร สาขาวิชา โครงสร้างหลักสูตร และรายวิชาในแต่ละหมวด
              </p>
              <RouterLink
                to="/browse/curriculums"
                class="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900"
              >
                ดูหลักสูตรทั้งหมด
                <ArrowRight :size="15" aria-hidden="true" />
              </RouterLink>
            </div>
          </div>

          <div class="mt-6 border-t border-slate-200 pt-5">
            <h2 class="text-base font-semibold text-slate-900">ค้นหารายวิชา</h2>
            <p class="mt-1 text-sm text-slate-500">ค้นหาจากรหัสรายวิชาหรือชื่อรายวิชา</p>
            <form class="relative mt-3" role="search" @submit.prevent="submitCourseSearch">
              <label class="sr-only" for="home-course-search">ค้นหารายวิชา</label>
              <input
                id="home-course-search"
                v-model="courseSearch"
                type="search"
                class="h-11 w-full rounded-xl border border-slate-300 bg-white pr-12 pl-4 text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                placeholder="ค้นหาด้วยรหัสหรือชื่อรายวิชา"
              />
              <button
                type="submit"
                class="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
                aria-label="ค้นหารายวิชา"
              >
                <Search :size="18" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>

    <section class="border-t border-slate-200 py-8 lg:py-10" aria-labelledby="quick-access-heading">
      <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="quick-access-heading" class="text-xl font-bold text-slate-900">
            เข้าถึงข้อมูลสำคัญ
          </h2>
          <p class="mt-1 text-sm text-slate-500">ทางลัดสำหรับตรวจสอบข้อมูลที่เกี่ยวข้อง</p>
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        <RouterLink
          to="/browse/course-comparisons"
          class="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-orange-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-100"
        >
          <div class="flex items-start gap-4">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-700"
            >
              <ArrowLeftRight :size="20" aria-hidden="true" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-3">
                <h3 class="font-semibold text-slate-900">ผลเทียบรายวิชา</h3>
                <ArrowRight
                  :size="17"
                  class="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-orange-600"
                  aria-hidden="true"
                />
              </div>
              <p class="mt-1.5 text-sm leading-6 text-slate-500">
                ตรวจสอบคู่รายวิชาระหว่างหลักสูตรเก่าและใหม่
              </p>
            </div>
          </div>
        </RouterLink>

        <RouterLink
          to="/browse/short-courses"
          class="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-purple-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-100"
        >
          <div class="flex items-start gap-4">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-700"
            >
              <BadgeCheck :size="20" aria-hidden="true" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-3">
                <h3 class="font-semibold text-slate-900">หลักสูตรระยะสั้น</h3>
                <ArrowRight
                  :size="17"
                  class="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-purple-600"
                  aria-hidden="true"
                />
              </div>
              <p class="mt-1.5 text-sm leading-6 text-slate-500">
                ศึกษารายละเอียดหลักสูตรระยะสั้น และตรวจสอบข้อมูลรายวิชาหรือหน่วยกิตที่สามารถเทียบได้
              </p>
            </div>
          </div>
        </RouterLink>
      </div>
    </section>

    <section class="border-t border-slate-200 py-8 lg:py-10" aria-labelledby="searchable-heading">
      <h2 id="searchable-heading" class="text-xl font-bold text-slate-900">
        ข้อมูลที่สามารถค้นหาได้
      </h2>
      <div class="mt-6 grid gap-x-8 gap-y-7 md:grid-cols-2 xl:grid-cols-4">
        <div
          v-for="(item, index) in searchableInformation"
          :key="item.title"
          class="flex min-w-0 items-start gap-3 xl:border-l xl:border-slate-200 xl:pl-5"
          :class="index === 0 ? 'xl:border-l-0 xl:pl-0' : ''"
        >
          <div
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
            :class="item.iconClass"
          >
            <component :is="item.icon" :size="18" aria-hidden="true" />
          </div>
          <div>
            <h3 class="font-semibold text-slate-900">{{ item.title }}</h3>
            <p class="mt-1 text-sm leading-6 text-slate-500">{{ item.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <p class="border-t border-slate-200 py-5 text-sm text-slate-500">{{ homeNotice }}</p>
  </section>
</template>
