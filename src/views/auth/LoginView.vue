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

    await router.replace(authStore.isStaff ? '/dashboard' : '/browse')
  } catch {
    errorMessage.value = 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'
  }
}
</script>

<template>
  <main class="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
    <section class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
      <div class="mb-6">
        <span
          class="mb-3 inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700"
          >Curriculum &amp; Course</span
        >
        <h1 class="m-0 text-3xl font-bold text-blue-950">เข้าสู่ระบบ</h1>
        <p class="mt-2 text-slate-500">ระบบจัดการข้อมูลหลักสูตรและรายวิชา</p>
      </div>

      <form class="grid gap-4" @submit.prevent="handleLogin">
        <div>
          <label class="mb-1.5 block text-sm font-semibold text-slate-700"
            >อีเมลหรือชื่อผู้ใช้</label
          >
          <input
            v-model="userNameOrEmail"
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            type="text"
            placeholder="admin@example.com"
            required
          />
        </div>
        <div>
          <label class="mb-1.5 block text-sm font-semibold text-slate-700">รหัสผ่าน</label>
          <input
            v-model="password"
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            type="password"
            placeholder="กรอกรหัสผ่าน"
            required
          />
        </div>
        <label class="flex w-fit cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input
            v-model="rememberMe"
            class="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            type="checkbox"
          />
          <span>จดจำฉัน</span>
        </label>
        <p
          v-if="errorMessage"
          class="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          {{ errorMessage }}
        </p>
        <button
          class="mt-1 w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          :disabled="authStore.loading"
        >
          {{ authStore.loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ' }}
        </button>
      </form>
    </section>
  </main>
</template>
