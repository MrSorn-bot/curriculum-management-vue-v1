<script setup lang="ts">
import { useAppAlert } from '@/composables/useAppAlert'

const { messages, dismiss } = useAppAlert()
</script>

<template>
  <div class="fixed top-3 right-4 z-100 grid w-[min(420px,calc(100vw-32px))] gap-2.5 sm:top-5 sm:right-5" aria-live="polite" aria-atomic="true">
    <div v-for="message in messages" :key="message.id"
      class="flex items-start justify-between gap-3.5 rounded-xl border px-4 py-3.5 font-semibold shadow-[0_12px_30px_#0f172a22]"
      :class="{ 'border-green-300 bg-green-50 text-green-800': message.type === 'success', 'border-red-300 bg-red-50 text-red-800': message.type === 'error', 'border-blue-300 bg-blue-50 text-blue-700': message.type === 'info', }" role="alert">
      <span>{{ message.message }}</span>
      <button class="cursor-pointer border-0 bg-transparent font-bold text-inherit hover:opacity-70" type="button"
        aria-label="ปิดข้อความแจ้งเตือน" @click="dismiss(message.id)">ปิด</button>
    </div>
  </div>
</template>
