<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const menuOpen = ref(false)

const displayName = computed(
  () => authStore.user?.fullName || authStore.user?.userName || 'ผู้ใช้งาน',
)

const roleText = computed(() => (authStore.user?.roles ?? []).join(', ') || '-')

const canManage = computed(() =>
  (authStore.user?.roles ?? []).some((role) => role === 'Staff' || role === 'Admin'),
)

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  },
)

const logout = async () => {
  authStore.logout()
  await router.push('/login')
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-slate-50 text-slate-900">
    <!-- ================================
         NAVBAR
    ================================= -->

    <header class="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div class="flex h-16 w-full items-center gap-5 px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-12">
        <!-- Brand -->

        <RouterLink
          to="/browse"
          class="flex min-w-0 shrink-0 items-center gap-3 rounded-lg text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
        >
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white shadow-sm"
          >
            CS
          </div>

          <span class="hidden flex-col sm:flex">
            <strong class="text-[14px] font-bold tracking-[-0.01em] text-slate-900 lg:text-[15px]">
              ระบบจัดการข้อมูลหลักสูตรและรายวิชา
            </strong>

            <small class="mt-0.5 text-[11px] text-slate-400"> คณะวิทยาศาสตร์และเทคโนโลยี </small>
          </span>
        </RouterLink>

        <!-- Mobile Menu -->

        <button
          type="button"
          class="ml-auto flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 xl:hidden"
          :aria-expanded="menuOpen"
          aria-controls="user-navigation"
          aria-label="เปิดหรือปิดเมนู"
          @click="menuOpen = !menuOpen"
        >
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M5 7h14M5 12h14M5 17h14"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
            />
          </svg>
        </button>

        <!-- Navigation -->

        <div
          id="user-navigation"
          class="absolute top-16 right-0 left-0 border-b border-slate-200 bg-white px-5 pt-4 pb-5 shadow-lg xl:static xl:flex! xl:min-w-0 xl:flex-1 xl:self-stretch xl:items-stretch xl:justify-end xl:gap-4 xl:border-0 xl:bg-transparent xl:p-0 xl:shadow-none"
          :class="menuOpen ? 'block' : 'hidden'"
        >
          <nav class="flex flex-col xl:h-full xl:flex-row xl:items-stretch" aria-label="เมนูหลัก">
            <RouterLink
              to="/browse"
              active-class=""
              exact-active-class="user-nav-active"
              class="user-nav-link"
            >
              หน้าหลัก
            </RouterLink>

            <RouterLink to="/browse/curriculums" class="user-nav-link"> หลักสูตร </RouterLink>

            <RouterLink to="/browse/courses" class="user-nav-link"> รายวิชา </RouterLink>

            <RouterLink to="/browse/short-courses" class="user-nav-link">
              หลักสูตรระยะสั้น
            </RouterLink>

            <RouterLink to="/browse/course-comparisons" class="user-nav-link">
              ผลเทียบหลักสูตร
            </RouterLink>

            <RouterLink to="/reports" class="user-nav-link"> รายงาน </RouterLink>
          </nav>

          <!-- Right -->

          <div
            class="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4 xl:mt-0 xl:flex-nowrap xl:border-t-0 xl:border-l xl:pt-0 xl:pl-4"
          >
            <!-- BACK TO MANAGEMENT -->

            <RouterLink
              v-if="canManage"
              to="/dashboard"
              class="group inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-[13px] font-semibold text-blue-700 transition-all hover:border-blue-300 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
            >
              <svg
                class="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M16 10H4m4-4-4 4 4 4"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>

              กลับหน้าจัดการ
            </RouterLink>

            <!-- Account -->

            <RouterLink
              to="/profile"
              class="group min-w-0 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-50 xl:max-w-[150px] xl:text-right"
              title="ข้อมูลส่วนตัว"
            >
              <div class="truncate text-[13px] font-bold text-slate-800 group-hover:text-blue-700">
                {{ displayName }}
              </div>

              <div class="mt-0.5 truncate text-[11px] text-slate-400">
                {{ roleText }} · ข้อมูลส่วนตัว
              </div>
            </RouterLink>

            <!-- Logout -->

            <button
              type="button"
              class="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200"
              @click="logout"
            >
              ออกจากระบบ
            </button>
          </div>
        </div>
      </div>
    </header>

    <!-- ================================
         CONTENT
    ================================= -->

    <main
      class="w-full min-w-0 flex-1 px-4 py-7 sm:px-6 sm:py-8 lg:px-8 lg:py-9 xl:px-10 2xl:px-12"
    >
      <RouterView />
    </main>

    <!-- ================================
         FOOTER
    ================================= -->

    <footer class="mt-auto border-t border-slate-200 bg-white text-sm text-slate-400">
      <div
        class="flex w-full flex-col gap-1 px-4 py-5 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8 xl:px-10 2xl:px-12"
      >
        <span> ระบบจัดการข้อมูลหลักสูตรและรายวิชา </span>

        <span> คณะวิทยาศาสตร์และเทคโนโลยี </span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.user-nav-link {
  position: relative;
  display: flex;
  min-height: 64px;
  align-items: center;
  padding-right: 12px;
  padding-left: 12px;
  color: #64748b;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.user-nav-link:hover {
  color: #0f172a;
}

.user-nav-link.router-link-active,
.user-nav-link.user-nav-active {
  color: #0f172a;
  font-weight: 600;
}

.user-nav-link.router-link-active::after,
.user-nav-link.user-nav-active::after {
  position: absolute;
  right: 10px;
  bottom: -1px;
  left: 10px;
  height: 2px;
  border-radius: 999px;
  background: #0f172a;
  content: '';
}

@media (max-width: 1279px) {
  .user-nav-link {
    min-height: auto;
    padding: 10px 4px;
  }

  .user-nav-link.router-link-active::after,
  .user-nav-link.user-nav-active::after {
    right: auto;
    bottom: 2px;
    left: 4px;
    width: 30px;
  }
}
</style>
