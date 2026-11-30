<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import {
  ArrowLeftRight,
  BookOpen,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  Layers3,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanSearch,
  Share2,
  ShieldCheck,
  University,
  Users,
  X,
} from 'lucide-vue-next'
import type { Component } from 'vue'
import { useAuthStore } from '@/stores/auth'

interface NavigationItem {
  label: string
  to: string
  icon: Component
  routeNames: string[]
}
interface NavigationGroup {
  label: string
  adminOnly?: boolean
  items: NavigationItem[]
}

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()
const sidebarOpen = ref(false)
const hideSidebar = computed(() => route.meta.hideSidebar === true)
const displayName = computed(
  () => authStore.user?.fullName || authStore.user?.userName || 'ผู้ใช้งาน',
)
const roleText = computed(() => (authStore.user?.roles ?? []).join(', ') || '-')
const avatarInitial = computed(() => displayName.value.trim().charAt(0).toUpperCase() || 'U')
const canManage = computed(() =>
  (authStore.user?.roles ?? []).some((role) => role === 'Staff' || role === 'Admin'),
)
const isAdmin = computed(() => authStore.user?.roles?.includes('Admin') ?? false)

const navigationGroups = computed<NavigationGroup[]>(() => [
  {
    label: 'ภาพรวม',
    items: [
      { label: 'หน้าหลัก', to: '/dashboard', icon: LayoutDashboard, routeNames: ['dashboard'] },
    ],
  },
  {
    label: 'การจัดการหลักสูตร',
    items: [
      {
        label: 'หลักสูตรและโครงสร้าง',
        to: '/curriculums',
        icon: GraduationCap,
        routeNames: [
          'curriculums',
          'majors',
          'major-create',
          'major-edit',
          'curriculum-majors',
          'curriculum-major-create',
          'component-groups',
          'component-group-create',
          'component-group-edit',
          'component-groups-sync',
          'major-component-groups',
          'major-component-group-create',
          'component-courses',
          'component-course-create',
          'component-group-courses',
          'component-group-course-create',
        ],
      },
    ],
  },
  {
    label: 'การจัดการรายวิชา',
    items: [
      {
        label: 'รายวิชา',
        to: '/courses',
        icon: BookOpen,
        routeNames: ['courses', 'course-create', 'course-edit'],
      },
      {
        label: 'การนำรายวิชาไปใช้',
        to: '/course-code-requests',
        icon: Share2,
        routeNames: ['course-code-requests'],
      },
      {
        label: 'ตรวจสอบข้อมูลซ้ำหรือคล้ายคลึง',
        to: '/similarity-check',
        icon: ScanSearch,
        routeNames: ['similarity-check'],
      },
    ],
  },
  {
    label: 'การจัดการการเทียบ',
    items: [
      {
        label: 'เทียบหลักสูตรเก่า-ใหม่',
        to: '/curriculum-transfers',
        icon: ArrowLeftRight,
        routeNames: ['curriculum-transfers', 'course-transfers'],
      },
      {
        label: 'จัดการคลังหน่วยกิตระยะสั้น',
        to: '/short-course-transfers',
        icon: ShieldCheck,
        routeNames: ['short-course-transfers', 'short-course-transfer-detail'],
      },
    ],
  },
  {
    label: 'ข้อมูลตั้งต้น',
    adminOnly: true,
    items: [
      {
        label: 'หมวดวิชา',
        to: '/component-types',
        icon: Layers3,
        routeNames: ['component-types', 'group-types', 'component-type-group-types'],
      },
    ],
  },
  {
    label: 'ผู้ดูแลระบบ',
    adminOnly: true,
    items: [
      { label: 'ผู้ใช้งานและสิทธิ์', to: '/admin/users', icon: Users, routeNames: ['admin-users'] },
    ],
  },
])
const visibleGroups = computed(() =>
  navigationGroups.value.filter((group) => canManage.value && (!group.adminOnly || isAdmin.value)),
)
const isRouteActive = (item: NavigationItem) =>
  typeof route.name === 'string' && item.routeNames.includes(route.name)
const closeSidebar = () => {
  sidebarOpen.value = false
}
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') closeSidebar()
}

watch(() => route.fullPath, closeSidebar)
watch(sidebarOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})
onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  document.body.style.overflow = ''
})
const logout = async () => {
  closeSidebar()
  authStore.logout()
  await router.push('/login')
}
</script>

<template>
  <div class="min-h-screen w-full bg-slate-50 lg:flex">
    <Transition
      enter-active-class="transition-opacity duration-200"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-200"
      leave-to-class="opacity-0"
    >
      <button
        v-if="sidebarOpen && !hideSidebar"
        type="button"
        class="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        aria-label="ปิดเมนู"
        @click="closeSidebar"
      />
    </Transition>

    <aside
      v-if="!hideSidebar"
      id="management-navigation"
      class="fixed inset-y-0 left-0 z-50 flex h-dvh w-[280px] -translate-x-full flex-col border-r border-white/10 bg-[#112653] text-white shadow-xl transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:w-[252px] lg:min-w-[252px] lg:translate-x-0 lg:shadow-none"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
    >
      <div class="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-5">
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-blue-100"
        >
          <University :size="20" aria-hidden="true" />
        </div>
        <RouterLink
          to="/dashboard"
          class="min-w-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
          @click="closeSidebar"
        >
          <span class="block truncate text-base font-bold leading-tight text-white"
            >Curriculum</span
          >
          <span class="mt-0.5 block truncate text-xs text-blue-200/60">Course Management</span>
        </RouterLink>
        <button
          type="button"
          class="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-blue-100 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 lg:hidden"
          aria-label="ปิดเมนู"
          @click="closeSidebar"
        >
          <X :size="20" aria-hidden="true" />
        </button>
      </div>

      <nav class="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-5" aria-label="เมนูจัดการระบบ">
        <section v-for="group in visibleGroups" :key="group.label">
          <h2 class="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-blue-200/45">
            {{ group.label }}
          </h2>
          <div class="space-y-1">
            <RouterLink
              v-for="item in group.items"
              :key="item.to"
              :to="item.to"
              class="relative flex min-h-10 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
              :class="isRouteActive(item) ? 'bg-white/[0.10] text-white' : ''"
              :aria-current="isRouteActive(item) ? 'page' : undefined"
              @click="closeSidebar"
            >
              <span
                v-if="isRouteActive(item)"
                class="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-blue-400"
                aria-hidden="true"
              />
              <component
                :is="item.icon"
                :size="18"
                :stroke-width="1.8"
                class="shrink-0"
                :class="isRouteActive(item) ? 'text-blue-300' : 'text-blue-200/60'"
                aria-hidden="true"
              />
              <span class="min-w-0 leading-snug">{{ item.label }}</span>
            </RouterLink>
          </div>
        </section>

        <section v-if="canManage">
          <h2 class="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-blue-200/45">
            ดูข้อมูล
          </h2>
          <RouterLink
            to="/browse"
            class="group flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
            @click="closeSidebar"
          >
            <ExternalLink
              :size="18"
              :stroke-width="1.8"
              class="shrink-0 text-blue-200/70"
              aria-hidden="true"
            />
            <span class="min-w-0 flex-1">ดูหน้าฝั่งผู้ใช้</span>
            <ChevronRight
              :size="15"
              class="transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </RouterLink>
        </section>
      </nav>

      <div class="shrink-0 border-t border-white/10 p-3">
        <div class="rounded-xl border border-white/10 bg-white/[0.05] p-3">
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-400/15 text-sm font-bold text-blue-100"
            >
              {{ avatarInitial }}
            </div>
            <RouterLink
              to="/profile"
              class="group min-w-0 flex-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
              title="ข้อมูลส่วนตัว"
              @click="closeSidebar"
            >
              <div class="truncate text-sm font-semibold text-white group-hover:text-blue-100">
                {{ displayName }}
              </div>
              <div class="mt-0.5 truncate text-xs text-blue-200/55 group-hover:text-blue-100/80">
                {{ roleText }} · ข้อมูลส่วนตัว
              </div>
            </RouterLink>
            <button
              type="button"
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-blue-200/70 transition hover:bg-red-400/10 hover:text-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
              aria-label="ออกจากระบบ"
              title="ออกจากระบบ"
              @click="logout"
            >
              <LogOut :size="17" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </aside>

    <main class="min-h-screen min-w-0 flex-1 bg-slate-50">
      <header
        v-if="!hideSidebar"
        class="sticky top-0 z-30 flex h-16 items-center border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8"
      >
        <button
          type="button"
          class="mr-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200 lg:hidden"
          aria-label="เปิดเมนู"
          aria-controls="management-navigation"
          :aria-expanded="sidebarOpen"
          @click="sidebarOpen = true"
        >
          <Menu :size="20" aria-hidden="true" />
        </button>
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-semibold text-slate-900">
            ระบบบริหารหลักสูตรและรายวิชา
          </div>
          <div class="hidden truncate text-xs text-slate-400 sm:block">
            Curriculum &amp; Course Management
          </div>
        </div>
        <div class="ml-4 flex min-w-0 items-center gap-3">
          <RouterLink
            to="/profile"
            class="hidden min-w-0 rounded-lg px-2 py-1 text-right transition hover:bg-slate-50 sm:block"
            title="ข้อมูลส่วนตัว"
          >
            <div class="max-w-48 truncate text-sm font-semibold text-slate-800">
              {{ displayName }}
            </div>
            <div class="mt-0.5 text-xs text-slate-400">{{ roleText }}</div>
          </RouterLink>
          <button
            type="button"
            class="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200"
            @click="logout"
          >
            <LogOut :size="16" aria-hidden="true" />
            <span class="hidden sm:inline">ออกจากระบบ</span>
          </button>
        </div>
      </header>

      <section
        class="app-content w-full max-w-none"
        :class="hideSidebar ? 'p-0' : 'px-5 py-6 sm:px-6 lg:px-8 lg:py-8'"
      >
        <RouterView />
      </section>
    </main>
  </div>
</template>
