<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const userNameOrEmail = ref('')
const password = ref('')
const rememberMe = ref(true)
const errorMessage = ref('')

const handleLogin = async () => {
  errorMessage.value = ''

  try {
    await authStore.login({
      userNameOrEmail: userNameOrEmail.value,
      password: password.value,
      rememberMe: rememberMe.value,
    })

    router.push('/dashboard')
  } catch {
    errorMessage.value = 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-card">
      <h1>เข้าสู่ระบบ</h1>
      <p>ระบบจัดการข้อมูลหลักสูตรและรายวิชา</p>

      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label>อีเมลหรือชื่อผู้ใช้</label>
          <input
            v-model="userNameOrEmail"
            type="text"
            placeholder="admin@example.com"
            required
          />
        </div>

        <div class="form-group">
          <label>รหัสผ่าน</label>
          <input
            v-model="password"
            type="password"
            placeholder="กรอกรหัสผ่าน"
            required
          />
        </div>

        <label class="remember-me">
          <input v-model="rememberMe" type="checkbox" />
          <span>จดจำฉัน</span>
        </label>

        <p v-if="errorMessage" class="error">
          {{ errorMessage }}
        </p>

        <button type="submit" :disabled="authStore.loading">
          {{ authStore.loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ' }}
        </button>
      </form>
    </section>
  </main>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fb;
}

.login-card {
  width: 100%;
  max-width: 420px;
  padding: 32px;
  background: white;
  border-radius: 18px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12);
}

.login-card h1 {
  margin: 0;
  font-size: 28px;
}

.login-card p {
  margin: 8px 0 24px;
  color: #64748b;
}

.form-group {
  margin-bottom: 16px;
}

label {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
}

.form-group input {
  width: 100%;
  padding: 11px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 15px;
}

.remember-me {
  display: flex;
  align-items: center;
  gap: 8px;
  width: fit-content;
  margin-bottom: 16px;
  cursor: pointer;
}

.remember-me input {
  margin: 0;
}

button {
  width: 100%;
  margin-top: 8px;
  padding: 12px;
  border: none;
  border-radius: 10px;
  background: #2563eb;
  color: white;
  font-weight: 700;
  cursor: pointer;
}

button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.error {
  color: #dc2626;
  font-size: 14px;
}
</style>
