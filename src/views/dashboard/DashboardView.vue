<script setup lang="ts">
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

const displayName = computed(() => {
  return authStore.user?.fullName || authStore.user?.userName || 'ผู้ใช้'
})
</script>

<template>
  <section class="page">
    <h1>หน้าแรก</h1>
    <p>ยินดีต้อนรับ {{ displayName }}</p>

    <div class="cards">
      <div class="card">
        <h3>หลักสูตร</h3>
        <p>จัดการและสืบค้นข้อมูลหลักสูตร</p>
      </div>

      <div class="card">
        <h3>รายวิชา</h3>
        <p>จัดการรายวิชา คำอธิบายรายวิชา และหน่วยกิต</p>
      </div>

      <div class="card">
        <h3>รายงาน</h3>
        <p>ดูและพิมพ์รายงานตามสิทธิ์ที่ได้รับ</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.page h1 {
  margin: 0 0 8px;
}

.page p {
  color: #64748b;
}

.cards {
  margin-top: 24px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.card {
  padding: 20px;
  background: white;
  border-radius: 14px;
  border: 1px solid #e2e8f0;
}

.card h3 {
  margin: 0 0 8px;
}
</style>
