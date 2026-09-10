<script setup lang="ts">
import { useAppAlert } from '@/composables/useAppAlert'

const { messages, dismiss } = useAppAlert()
</script>

<template>
  <div class="alerts" aria-live="polite" aria-atomic="true">
    <div v-for="message in messages" :key="message.id" class="alert" :class="message.type" role="alert">
      <span>{{ message.message }}</span>
      <button type="button" aria-label="ปิดข้อความแจ้งเตือน" @click="dismiss(message.id)">ปิด</button>
    </div>
  </div>
</template>

<style scoped>
.alerts{position:fixed;z-index:100;top:20px;right:20px;display:grid;gap:10px;width:min(420px,calc(100vw - 32px))}.alert{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;padding:14px 16px;border:1px solid;border-radius:12px;box-shadow:0 12px 30px #0f172a22;font-weight:600}.alert.success{background:#f0fdf4;border-color:#86efac;color:#166534}.alert.error{background:#fef2f2;border-color:#fca5a5;color:#991b1b}.alert.info{background:#eff6ff;border-color:#93c5fd;color:#1d4ed8}.alert button{border:0;background:transparent;color:inherit;cursor:pointer;font:inherit;font-weight:700}@media(max-width:640px){.alerts{top:12px;right:16px}}
</style>
