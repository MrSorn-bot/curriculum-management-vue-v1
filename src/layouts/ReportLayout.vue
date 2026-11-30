<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import MainLayout from './MainLayout.vue'
import UserLayout from './UserLayout.vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const route = useRoute()

const canManage = computed(() =>
  (authStore.user?.roles ?? []).some(
    (role) => role === 'Staff' || role === 'Admin',
  ),
)

const isUserFacingRoute = computed(() =>
  route.path === '/browse' ||
  route.path.startsWith('/browse/') ||
  route.path === '/reports',
)

const layout = computed(() => {
  // User ใช้ UserLayout เสมอ
  if (!canManage.value) {
    return UserLayout
  }

  // Staff / Admin ที่เข้ามาดูหน้าฝั่ง User
  if (isUserFacingRoute.value) {
    return UserLayout
  }

  return MainLayout
})
</script>

<template>
  <component :is="layout" />
</template>