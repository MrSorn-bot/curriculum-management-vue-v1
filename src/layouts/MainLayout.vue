<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()
const hideSidebar = computed(() => route.meta.hideSidebar === true)

const displayName = computed(() => {
  return authStore.user?.fullName || authStore.user?.userName || 'ผู้ใช้งาน'
})

const roleText = computed(() => {
  const roles = authStore.user?.roles ?? []
  return roles.length > 0 ? roles.join(', ') : '-'
})

const canManage = computed(() =>
  (authStore.user?.roles ?? []).some((role) => role === 'Staff' || role === 'Admin'),
)

const logout = async () => {
  authStore.logout()
  await router.push('/login')
}
</script>

<template>
  <div class="app-layout" :class="{ 'app-layout-form': hideSidebar }">
    <aside v-if="!hideSidebar" class="app-sidebar">
      <div class="brand">
        <h1>Curriculum</h1>
        <p>Course System</p>
      </div>

      <nav class="sidebar-nav">
        <div class="nav-section first">ภาพรวม</div>
        <RouterLink to="/dashboard"><span class="nav-icon">⌂</span>หน้าหลัก</RouterLink>

        <template v-if="canManage">
          <div class="nav-section">ระบบจัดการหลักสูตร</div>
          <RouterLink to="/curriculums"><span class="nav-icon">▤</span>หลักสูตรและโครงสร้าง</RouterLink>
          <RouterLink to="/courses"><span class="nav-icon">◫</span>ข้อมูลรายวิชา</RouterLink>
        </template>

        <div class="nav-section">ระบบเปิดรายวิชา</div>
        <RouterLink to="/course-code-requests"><span class="nav-icon">✎</span>ผู้ขอรหัสรายวิชา</RouterLink>

        <template v-if="canManage">
          <div class="nav-section">ข้อมูลตั้งต้น</div>
          <RouterLink to="/component-types"><span class="nav-icon">◇</span>หมวดวิชา</RouterLink>

          <div class="nav-section">การเทียบ</div>
          <RouterLink to="/curriculum-transfers"><span class="nav-icon">⇄</span>เทียบสาขาเก่า-ใหม่</RouterLink>
          <RouterLink to="/short-course-transfers"><span class="nav-icon">↪</span>เทียบโอนระยะสั้น</RouterLink>
        </template>
      </nav>
    </aside>

    <main class="app-main">
      <header v-if="!hideSidebar" class="app-header">
        <div class="workspace-title">
          <strong>ระบบบริหารหลักสูตรและรายวิชา</strong>
          <span>Curriculum &amp; Course Management</span>
        </div>
        <div class="user-actions">
          <div class="user-box">
            <div class="user-name">{{ displayName }}</div>
            <div class="user-role">{{ roleText }}</div>
          </div>
          <button class="logout-button" type="button" @click="logout">ออกจากระบบ</button>
        </div>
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
  width: 272px;
  min-width: 272px;
  min-height: 100vh;
  background: #0f172a;
  color: white;
  padding: 26px 20px;
  position: sticky;
  top: 0;
  align-self: flex-start;
  overflow-y: auto;
}

.brand {
  margin-bottom: 28px;
  padding: 0 10px;
}

.brand h1 {
  margin: 0;
  font-size: 25px;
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
  gap: 5px;
}

.sidebar-nav a {
  display: block;
  width: 100%;
  padding: 11px 12px;
  border-radius: 9px;
  color: #e2e8f0;
  font-weight: 600;
  line-height: 1.45;
  text-decoration: none;
  word-break: keep-all;
}

.nav-icon {
  display: inline-grid;
  width: 24px;
  margin-right: 7px;
  place-items: center;
  color: #93c5fd;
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
  margin-top: 20px;
  margin-bottom: 6px;
  padding-left: 2px;
  color: #94a3b8;
  font-size: 14px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: .04em;
}

.nav-section.first {
  margin-top: 0;
}

.app-main {
  flex: 1;
  min-width: 0;
  min-height: 100vh;
  background: #f1f5f9;
}

.app-layout-form .app-main { width: 100%; }
.app-layout-form .app-content { max-width: none; padding: 0; }

.app-header {
  width: 100%;
  min-height: 76px;
  background: white;
  border-bottom: 1px solid #e2e8f0;
  padding: 14px 36px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.workspace-title,
.user-box {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.workspace-title strong {
  color: #0f172a;
  font-size: 16px;
}

.workspace-title span {
  color: #94a3b8;
  font-size: 12px;
}

.user-actions {
  display: flex;
  align-items: center;
  gap: 18px;
}

.user-box {
  text-align: right;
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
  max-width: 1600px;
  margin: 0 auto;
  padding: 30px 36px 48px;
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

  .sidebar-nav {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .nav-section {
    grid-column: 1 / -1;
  }

  .app-header {
    padding: 14px 24px;
  }

  .app-content {
    padding: 24px;
  }
}

@media (max-width: 640px) {
  .workspace-title,
  .user-box {
    display: none;
  }

  .app-header {
    justify-content: flex-end;
  }

  .app-content {
    padding: 20px 16px 36px;
  }
}
</style>
