<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowUpRight, BookOpen, FileChartColumn, GraduationCap, ScanSearch } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const displayName = computed(() => authStore.user?.fullName || authStore.user?.userName || 'ผู้ใช้')

const quickActions = [
  {
    title: 'หลักสูตร',
    description: 'จัดการหลักสูตร สาขาวิชา และโครงสร้างหลักสูตร',
    to: '/curriculums',
    icon: GraduationCap,
    iconClass: 'bg-blue-50 text-blue-600',
  },
  {
    title: 'รายวิชา',
    description: 'จัดการรายวิชา คำอธิบาย และหน่วยกิต',
    to: '/courses',
    icon: BookOpen,
    iconClass: 'bg-teal-50 text-teal-700',
  },
  {
    title: 'รายงาน',
    description: 'เรียกดูและพิมพ์รายงานตามสิทธิ์ที่ได้รับ',
    to: '/reports',
    icon: FileChartColumn,
    iconClass: 'bg-violet-50 text-violet-700',
  },
  {
    title: 'ตรวจสอบข้อมูลซ้ำ',
    description: 'ค้นหารายวิชาที่ซ้ำหรือมีข้อมูลคล้ายคลึงกัน',
    to: '/similarity-check',
    icon: ScanSearch,
    iconClass: 'bg-amber-50 text-amber-700',
  },
]
</script>

<template>
  <section class="page">
    <header class="page-header">
      <div>
        <h1>หน้าหลัก</h1>
        <p>ยินดีต้อนรับ {{ displayName }}</p>
        <p class="!mt-0.5 text-sm">ข้อมูลภาพรวมและทางลัดสำหรับจัดการระบบ</p>
      </div>
    </header>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <RouterLink
        v-for="action in quickActions"
        :key="action.to"
        :to="action.to"
        class="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
      >
        <div class="flex items-start justify-between gap-4">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
            :class="action.iconClass"
          >
            <component :is="action.icon" :size="20" :stroke-width="1.8" aria-hidden="true" />
          </div>
          <ArrowUpRight
            :size="18"
            class="text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-500"
            aria-hidden="true"
          />
        </div>
        <h2 class="mt-4 text-base font-semibold text-slate-900">{{ action.title }}</h2>
        <p class="mt-1.5 text-sm leading-6 text-slate-500">{{ action.description }}</p>
      </RouterLink>
    </div>
  </section>
</template>
