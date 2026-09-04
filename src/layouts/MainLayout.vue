<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()

const displayName = computed(() => {
  return authStore.user?.fullName || authStore.user?.userName || 'ผู้ใช้งาน'
})

const roleText = computed(() => {
  const roles = authStore.user?.roles ?? []
  return roles.length > 0 ? roles.join(', ') : '-'
})

const logout = async () => {
  authStore.logout()
  await router.push('/login')
}
</script>

<template>
  <div class="app-layout">
    <aside class="app-sidebar">
      <div class="brand">
        <h1>Curriculum</h1>
        <p>Course System</p>
      </div>

    <nav class="sidebar-nav">
  <RouterLink to="/dashboard">หน้าแรก</RouterLink>

  <div class="nav-section">ข้อมูลหลัก</div>

  <RouterLink to="/curriculums">หลักสูตร</RouterLink>
  <RouterLink to="/courses">รายวิชา</RouterLink>

  <div class="nav-section">ข้อมูลตั้งต้น</div>

  <RouterLink to="/core-groups">กลุ่มแกน</RouterLink>
  <RouterLink to="/majors">สาขาวิชา</RouterLink>
  <RouterLink to="/component-types">ประเภทหมวดวิชา</RouterLink>
  <RouterLink to="/group-types">ประเภทกลุ่มวิชา</RouterLink>

  <div class="nav-section">โครงสร้างหลักสูตร</div>

  <RouterLink to="/curriculum-components">
    หมวดวิชาในหลักสูตร
  </RouterLink>

  <RouterLink to="/component-groups">
    กลุ่มวิชาในหลักสูตร
  </RouterLink>

  <RouterLink to="/component-courses">
    รายวิชาในโครงสร้าง
  </RouterLink>

  <div class="nav-section">บุคลากร</div>

  <RouterLink to="/lecturers">อาจารย์</RouterLink>

  <div class="nav-section">ผู้ดูแลระบบ</div>

  <RouterLink to="/users">จัดการผู้ใช้</RouterLink>
</nav>
    </aside>

    <main class="app-main">
      <header class="app-header">
        <div class="user-box">
          <div class="user-name">{{ displayName }}</div>
          <div class="user-role">{{ roleText }}</div>
        </div>

        <button class="logout-button" type="button" @click="logout">
          ออกจากระบบ
        </button>
      </header>

      <section class="app-content">
        <RouterView />
      </section>
    </main>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  width: 100%;
  min-width: 100%;
  min-height: 100vh;
  background: #f1f5f9;
}

.app-sidebar {
  width: 320px;
  min-width: 320px;
  min-height: 100vh;
  background: #0f172a;
  color: white;
  padding: 32px 28px;
  position: sticky;
  top: 0;
  align-self: flex-start;
  overflow-y: auto;
}

.brand {
  margin-bottom: 36px;
}

.brand h1 {
  margin: 0;
  font-size: 30px;
  font-weight: 800;
  color: white;
}

.brand p {
  margin: 10px 0 0;
  color: #cbd5e1;
  font-size: 16px;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sidebar-nav a {
  display: block;
  width: 100%;
  padding: 12px 14px;
  border-radius: 12px;
  color: #e2e8f0;
  font-weight: 600;
  line-height: 1.45;
  text-decoration: none;
  word-break: keep-all;
}

.sidebar-nav a:hover {
  background: #1e293b;
  color: white;
}

.sidebar-nav a.router-link-active,
.sidebar-nav a.router-link-exact-active {
  background: #2563eb;
  color: white;
}

.nav-section {
  margin-top: 22px;
  margin-bottom: 6px;
  padding-left: 2px;
  color: #94a3b8;
  font-size: 14px;
  font-weight: 600;
}

.app-main {
  flex: 1;
  min-width: 0;
  min-height: 100vh;
  background: #f1f5f9;
}

.app-header {
  width: 100%;
  min-height: 82px;
  background: white;
  border-bottom: 1px solid #e2e8f0;
  padding: 16px 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.user-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.user-name {
  font-weight: 700;
  color: #1e293b;
}

.user-role {
  font-size: 14px;
  color: #64748b;
}

.logout-button {
  border: none;
  border-radius: 10px;
  padding: 10px 18px;
  background: #ef4444;
  color: white;
  font-weight: 700;
  cursor: pointer;
}

.logout-button:hover {
  background: #dc2626;
}

.app-content {
  width: 100%;
  max-width: none;
  padding: 32px 40px;
}

@media (max-width: 1000px) {
  .app-layout {
    flex-direction: column;
  }

  .app-sidebar {
    width: 100%;
    min-width: 100%;
    min-height: auto;
    position: static;
  }

  .app-content {
    padding: 24px;
  }
}
</style>