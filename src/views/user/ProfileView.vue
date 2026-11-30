<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { isAxiosError } from 'axios'
import { CalendarDays, LockKeyhole, Mail, Phone, ShieldCheck, UserRound } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

const savingProfile = ref(false)
const savingPassword = ref(false)
const profileMessage = ref('')
const profileError = ref('')
const passwordMessage = ref('')
const passwordError = ref('')

const profileForm = reactive({
  fullName: '',
  email: '',
  phoneNumber: '',
})

const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})

watch(
  () => authStore.user,
  (user) => {
    if (!user) return
    profileForm.fullName = user.fullName ?? ''
    profileForm.email = user.email ?? ''
    profileForm.phoneNumber = user.phoneNumber ?? ''
  },
  { immediate: true },
)

const displayName = computed(
  () => authStore.user?.fullName || authStore.user?.userName || 'ผู้ใช้งาน',
)

const avatarInitial = computed(() => displayName.value.trim().charAt(0).toUpperCase() || 'U')

const roleText = computed(() => {
  const labels: Record<string, string> = {
    User: 'ผู้ใช้',
    Staff: 'เจ้าหน้าที่',
    Admin: 'ผู้ดูแลระบบ',
  }

  return (authStore.user?.roles ?? []).map((role) => labels[role] ?? role).join(', ') || '-'
})

const createdAtText = computed(() => {
  const value = authStore.user?.createdAt
  if (!value) return '-'

  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'long' }).format(new Date(value))
})

const apiMessage = (error: unknown, fallback: string) => {
  if (!isAxiosError(error)) return fallback

  const value = error.response?.data as { message?: unknown } | undefined
  return typeof value?.message === 'string' && value.message.trim() ? value.message : fallback
}

const saveProfile = async () => {
  profileMessage.value = ''
  profileError.value = ''

  if (!profileForm.email.trim()) {
    profileError.value = 'กรุณากรอกอีเมล'
    return
  }

  savingProfile.value = true
  try {
    await authStore.updateProfile({
      email: profileForm.email.trim(),
      fullName: profileForm.fullName.trim() || null,
      phoneNumber: profileForm.phoneNumber.trim() || null,
    })
    profileMessage.value = 'บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว'
  } catch (error) {
    profileError.value = apiMessage(error, 'บันทึกข้อมูลส่วนตัวไม่สำเร็จ')
  } finally {
    savingProfile.value = false
  }
}

const changePassword = async () => {
  passwordMessage.value = ''
  passwordError.value = ''

  if (!passwordForm.currentPassword) {
    passwordError.value = 'กรุณากรอกรหัสผ่านปัจจุบัน'
    return
  }

  if (passwordForm.newPassword.length < 6) {
    passwordError.value = 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร'
    return
  }

  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    passwordError.value = 'ยืนยันรหัสผ่านใหม่ไม่ตรงกัน'
    return
  }

  savingPassword.value = true
  try {
    await authStore.changePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    })

    passwordForm.currentPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
    passwordMessage.value = 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว'
  } catch (error) {
    passwordError.value = apiMessage(error, 'เปลี่ยนรหัสผ่านไม่สำเร็จ')
  } finally {
    savingPassword.value = false
  }
}
</script>

<template>
  <section class="mx-auto w-full max-w-[1180px]">
    <div class="mb-7">
      <p class="mb-2 text-sm font-semibold text-blue-700">บัญชีผู้ใช้งาน</p>
      <h1 class="m-0 text-3xl font-bold tracking-tight text-slate-950">ข้อมูลส่วนตัว</h1>
      <p class="mt-2 text-slate-500">ตรวจสอบและแก้ไขข้อมูลติดต่อ รวมถึงเปลี่ยนรหัสผ่านของบัญชี</p>
    </div>

    <div class="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <aside class="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div class="flex flex-col items-center text-center">
          <div
            class="flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 text-2xl font-bold text-blue-700"
          >
            {{ avatarInitial }}
          </div>
          <h2 class="mt-4 text-xl font-bold text-slate-900">{{ displayName }}</h2>
          <p class="mt-1 text-sm text-slate-500">{{ roleText }}</p>
          <span
            class="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"
          >
            <ShieldCheck :size="14" aria-hidden="true" />
            ใช้งาน
          </span>
        </div>

        <dl class="mt-6 space-y-4 border-t border-slate-100 pt-5 text-sm">
          <div>
            <dt class="text-slate-400">ชื่อผู้ใช้</dt>
            <dd class="mt-1 font-semibold text-slate-800">{{ authStore.user?.userName || '-' }}</dd>
          </div>
          <div>
            <dt class="text-slate-400">วันที่สร้างบัญชี</dt>
            <dd class="mt-1 flex items-center gap-2 font-medium text-slate-700">
              <CalendarDays :size="16" class="text-slate-400" aria-hidden="true" />
              {{ createdAtText }}
            </dd>
          </div>
        </dl>
      </aside>

      <div class="grid gap-6">
        <form
          class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7"
          @submit.prevent="saveProfile"
        >
          <div class="mb-6 flex items-start gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"
            >
              <UserRound :size="20" aria-hidden="true" />
            </div>
            <div>
              <h2 class="m-0 text-xl font-bold text-slate-900">ข้อมูลติดต่อ</h2>
              <p class="mt-1 text-sm text-slate-500">
                ชื่อผู้ใช้และสิทธิ์ไม่สามารถแก้ไขได้จากหน้านี้
              </p>
            </div>
          </div>

          <div class="grid gap-5 sm:grid-cols-2">
            <label class="sm:col-span-2">
              <span class="mb-1.5 block text-sm font-semibold text-slate-700">ชื่อ-นามสกุล</span>
              <div class="relative">
                <UserRound
                  :size="17"
                  class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  v-model="profileForm.fullName"
                  type="text"
                  maxlength="200"
                  placeholder="ชื่อ-นามสกุล"
                  class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-10 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </label>

            <label>
              <span class="mb-1.5 block text-sm font-semibold text-slate-700">อีเมล</span>
              <div class="relative">
                <Mail
                  :size="17"
                  class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  v-model="profileForm.email"
                  type="email"
                  maxlength="256"
                  required
                  placeholder="name@example.com"
                  class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-10 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </label>

            <label>
              <span class="mb-1.5 block text-sm font-semibold text-slate-700">เบอร์โทรศัพท์</span>
              <div class="relative">
                <Phone
                  :size="17"
                  class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  v-model="profileForm.phoneNumber"
                  type="tel"
                  maxlength="50"
                  placeholder="เช่น 0812345678"
                  class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-10 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </label>
          </div>

          <p
            v-if="profileError"
            class="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {{ profileError }}
          </p>
          <p
            v-if="profileMessage"
            class="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
          >
            {{ profileMessage }}
          </p>

          <div class="mt-6 flex justify-end">
            <button
              type="submit"
              :disabled="savingProfile"
              class="inline-flex min-w-32 items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ savingProfile ? 'กำลังบันทึก...' : 'บันทึกข้อมูล' }}
            </button>
          </div>
        </form>

        <form
          class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7"
          @submit.prevent="changePassword"
        >
          <div class="mb-6 flex items-start gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700"
            >
              <LockKeyhole :size="20" aria-hidden="true" />
            </div>
            <div>
              <h2 class="m-0 text-xl font-bold text-slate-900">เปลี่ยนรหัสผ่าน</h2>
              <p class="mt-1 text-sm text-slate-500">กรอกรหัสผ่านปัจจุบันก่อนกำหนดรหัสผ่านใหม่</p>
            </div>
          </div>

          <div class="grid gap-5">
            <label>
              <span class="mb-1.5 block text-sm font-semibold text-slate-700"
                >รหัสผ่านปัจจุบัน</span
              >
              <input
                v-model="passwordForm.currentPassword"
                type="password"
                autocomplete="current-password"
                required
                class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <div class="grid gap-5 sm:grid-cols-2">
              <label>
                <span class="mb-1.5 block text-sm font-semibold text-slate-700">รหัสผ่านใหม่</span>
                <input
                  v-model="passwordForm.newPassword"
                  type="password"
                  autocomplete="new-password"
                  minlength="6"
                  required
                  class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>

              <label>
                <span class="mb-1.5 block text-sm font-semibold text-slate-700"
                  >ยืนยันรหัสผ่านใหม่</span
                >
                <input
                  v-model="passwordForm.confirmPassword"
                  type="password"
                  autocomplete="new-password"
                  minlength="6"
                  required
                  class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>
            </div>
          </div>

          <p class="mt-3 text-xs leading-5 text-slate-400">
            รหัสผ่านใหม่ต้องเป็นไปตามนโยบายรหัสผ่านของระบบ
          </p>

          <p
            v-if="passwordError"
            class="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {{ passwordError }}
          </p>
          <p
            v-if="passwordMessage"
            class="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
          >
            {{ passwordMessage }}
          </p>

          <div class="mt-6 flex justify-end">
            <button
              type="submit"
              :disabled="savingPassword"
              class="inline-flex min-w-36 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ savingPassword ? 'กำลังเปลี่ยน...' : 'เปลี่ยนรหัสผ่าน' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>
