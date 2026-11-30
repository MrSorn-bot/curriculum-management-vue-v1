<script setup lang="ts">
import { RouterLink } from 'vue-router'

defineProps<{ items: Array<{ label: string; to?: string }> }>()
</script>

<template>
  <nav class="mb-6 flex flex-wrap gap-2 text-sm text-slate-500" aria-label="Breadcrumb">
    <template v-for="(item, index) in items" :key="`${item.label}-${index}`">
      <span v-if="index" aria-hidden="true">/</span>
      <RouterLink v-if="item.to" class="font-medium text-blue-700 hover:text-blue-900 hover:underline" :to="item.to">{{ item.label }}</RouterLink>
      <span v-else aria-current="page">{{ item.label }}</span>
    </template>
  </nav>
</template>
