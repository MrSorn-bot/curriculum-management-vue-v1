<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { userService } from '@/services/userService'
import type { UserRole } from '@/models/auth'
import type { SystemUser } from '@/models/user'

const roles: UserRole[] = ['User', 'Staff', 'Admin']
const users = ref<SystemUser[]>([])
const search = ref('')
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const createOpen = ref(false)
const selectedRoles = reactive<Record<string, UserRole>>({})
const form = reactive({
  userName: '',
  email: '',
  password: '',
  fullName: '',
  phoneNumber: '',
  role: 'User' as UserRole,
})

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    const response = await userService.getAll({
      search: search.value.trim() || null,
      pageIndex: 1,
      pageSize: 100,
    })
    users.value = response.data.data
    for (const user of users.value) {
      selectedRoles[user.id] = (user.roles[0] as UserRole | undefined) ?? 'User'
    }
  } catch {
    error.value = 'ไม่สามารถโหลดข้อมูลผู้ใช้งานได้'
  } finally {
    loading.value = false
  }
}

const createUser = async () => {
  saving.value = true
  error.value = ''
  try {
    await userService.create({
      userName: form.userName.trim(),
      email: form.email.trim(),
      password: form.password,
      fullName: form.fullName.trim() || null,
      phoneNumber: form.phoneNumber.trim() || null,
      role: form.role,
    })
    Object.assign(form, { userName: '', email: '', password: '', fullName: '', phoneNumber: '', role: 'User' })
    createOpen.value = false
    await load()
  } catch {
    error.value = 'สร้างผู้ใช้งานไม่สำเร็จ กรุณาตรวจสอบชื่อผู้ใช้ อีเมล และรหัสผ่าน'
  } finally {
    saving.value = false
  }
}

const saveRole = async (user: SystemUser) => {
  saving.value = true
  error.value = ''
  try {
    await userService.updateRole(user.id, selectedRoles[user.id] ?? 'User')
    await load()
  } catch {
    error.value = 'เปลี่ยนสิทธิ์ผู้ใช้งานไม่สำเร็จ'
  } finally {
    saving.value = false
  }
}

const toggleStatus = async (user: SystemUser) => {
  saving.value = true
  error.value = ''
  try {
    await userService.updateStatus(user.id, !user.isActive)
    await load()
  } catch {
    error.value = 'เปลี่ยนสถานะผู้ใช้งานไม่สำเร็จ'
  } finally {
    saving.value = false
  }
}

const remove = async (user: SystemUser) => {
  if (!confirm(`ต้องการลบผู้ใช้ ${user.userName ?? user.email ?? user.id} หรือไม่?`)) return
  saving.value = true
  error.value = ''
  try {
    await userService.remove(user.id)
    await load()
  } catch {
    error.value = 'ลบผู้ใช้งานไม่สำเร็จ'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <section class="grid gap-5 text-slate-900">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div><h1 class="m-0 text-3xl font-bold text-blue-950">จัดการผู้ใช้งานและสิทธิ์</h1><p class="mt-1.5 text-slate-500">สำหรับผู้ดูแลระบบเท่านั้น</p></div>
      <button class="rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700" type="button" @click="createOpen = !createOpen">เพิ่มผู้ใช้งาน</button>
    </header>

    <form v-if="createOpen" class="grid grid-cols-1 gap-3 rounded-xl border border-blue-200 bg-blue-50 p-5 md:grid-cols-2 xl:grid-cols-3" @submit.prevent="createUser">
      <input v-model.trim="form.userName" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" required placeholder="ชื่อผู้ใช้" />
      <input v-model.trim="form.email" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" required type="email" placeholder="อีเมล" />
      <input v-model="form.password" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" required type="password" minlength="6" placeholder="รหัสผ่าน" />
      <input v-model.trim="form.fullName" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="ชื่อ-นามสกุล" />
      <input v-model.trim="form.phoneNumber" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="โทรศัพท์" />
      <select v-model="form.role" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"><option v-for="role in roles" :key="role" :value="role">{{ role }}</option></select>
      <div class="flex justify-end gap-2 md:col-span-2 xl:col-span-3">
        <button class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50" type="button" @click="createOpen = false">ยกเลิก</button>
        <button class="rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50" :disabled="saving">บันทึก</button>
      </div>
    </form>

    <p v-if="error" class="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-red-700">{{ error }}</p>

    <div class="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <input v-model="search" class="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" type="search" placeholder="ค้นหาชื่อผู้ใช้ อีเมล หรือชื่อ" @keyup.enter="load" />
      <button class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50" type="button" @click="load">ค้นหา</button>
    </div>

    <div class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table class="w-full min-w-[900px] border-collapse text-left">
        <thead><tr class="bg-slate-50 text-slate-700"><th class="px-4 py-3">ผู้ใช้งาน</th><th class="px-4 py-3">อีเมล</th><th class="px-4 py-3">สถานะ</th><th class="px-4 py-3">สิทธิ์</th><th class="px-4 py-3">จัดการ</th></tr></thead>
        <tbody>
          <tr v-for="user in users" :key="user.id" class="border-t border-slate-100 hover:bg-blue-50/40">
            <td class="px-4 py-3"><strong>{{ user.userName }}</strong><small class="mt-1 block text-slate-500">{{ user.fullName || '-' }}</small></td>
            <td class="px-4 py-3">{{ user.email }}</td>
            <td class="px-4 py-3"><span class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold" :class="user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">{{ user.isActive ? 'ใช้งาน' : 'ระงับ' }}</span></td>
            <td class="px-4 py-3"><select v-model="selectedRoles[user.id]" class="rounded-lg border border-slate-300 bg-white px-3 py-2" :disabled="saving"><option v-for="role in roles" :key="role" :value="role">{{ role }}</option></select></td>
            <td class="px-4 py-3"><div class="flex flex-wrap justify-end gap-2"><button class="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50" type="button" :disabled="saving" @click="saveRole(user)">บันทึกสิทธิ์</button><button class="rounded-lg px-3 py-2 font-semibold text-white disabled:opacity-50" :class="user.isActive ? 'bg-amber-500 hover:bg-amber-600' : 'bg-green-600 hover:bg-green-700'" type="button" :disabled="saving" @click="toggleStatus(user)">{{ user.isActive ? 'ระงับ' : 'เปิดใช้งาน' }}</button><button class="rounded-lg bg-red-600 px-3 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-50" type="button" :disabled="saving" @click="remove(user)">ลบ</button></div></td>
          </tr>
          <tr v-if="loading"><td colspan="5" class="px-4 py-8 text-center text-slate-500">กำลังโหลดข้อมูล...</td></tr>
          <tr v-else-if="!users.length"><td colspan="5" class="px-4 py-8 text-center text-slate-500">ไม่พบข้อมูลผู้ใช้งาน</td></tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
