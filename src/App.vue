<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppAlert from '@/components/AppAlert.vue'
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <RouterView />
  </div>
  <AppAlert />
</template>
