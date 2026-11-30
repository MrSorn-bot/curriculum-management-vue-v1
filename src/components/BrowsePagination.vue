<script setup lang="ts">
defineProps<{
  pageIndex: number
  totalPages: number
  totalCount: number
  loading?: boolean
}>()

const emit = defineEmits<{
  change: [page: number]
}>()
</script>

<template>
  <div v-if="totalPages > 0" class="mt-4 flex flex-col items-stretch justify-between gap-4 text-sm text-slate-600 min-[560px]:flex-row min-[560px]:items-center">
    <span>ทั้งหมด {{ totalCount.toLocaleString() }} รายการ</span>
    <div class="flex items-center justify-between gap-3">
      <button
        class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
        type="button"
        :disabled="loading || pageIndex <= 1"
        @click="emit('change', pageIndex - 1)"
      >
        ก่อนหน้า
      </button>
      <span>หน้า {{ pageIndex }} / {{ totalPages }}</span>
      <button
        class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
        type="button"
        :disabled="loading || pageIndex >= totalPages"
        @click="emit('change', pageIndex + 1)"
      >
        ถัดไป
      </button>
    </div>
  </div>
</template>
