<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { courseService } from '@/services/courseService'
import { useAutoFilter } from '@/composables/useAutoFilter'
import { useAppAlert } from '@/composables/useAppAlert'
import { useAuthStore } from '@/stores/auth'
import { majorService } from '@/services/majorService'
import { courseReference } from '@/utils/courseDisplay'

import type {
  Course,
  CreateCourseRequest,
  UpdateCourseRequest,
} from '@/models/course'
import type { Major } from '@/models/major'

const courses = ref<Course[]>([])
const authStore = useAuthStore()
const canManage = computed(() => authStore.isStaff)
const route = useRoute()
const router = useRouter()
const majors = ref<Major[]>([])

const loading = ref(false)
const errorMessage = ref('')
const alert = useAppAlert()

watch(errorMessage, (message) => {
  if (message) alert.error(message)
})

const isFormOpen = ref(false)
const editingId = ref<number | null>(null)

const search = ref('')
const filterOwnerMajorId = ref<number | null>(null)
const filterStatus = ref<string | null>(null)
const filterCourseYear = ref<number | null>(null)
const courseYears = ref<number[]>([])

const form = reactive<CreateCourseRequest>({
  ownerMajorId: null,

  courseCode: '',
  courseNameTh: '',
  courseNameEn: null,
  courseYear: null,

  credit: 0,
  lectureHours: 0,
  practiceHours: 0,
  selfStudyHours: 0,

  descriptionTh: null,
  descriptionEn: null,

  status: 'ACTIVE',
  courseType: 0,
})

const loadMajors = async () => {
  const response = await majorService.getAll({
    pageIndex: 1,
    pageSize: 500,
  })

  majors.value = response.data.data
}

const loadCourses = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await courseService.getAll({
      search: search.value || null,
      ownerMajorId: filterOwnerMajorId.value,
      status: filterStatus.value,
      courseType: 0,
      courseYear: filterCourseYear.value,
      pageIndex: 1,
      pageSize: 100,
    })

    courses.value = response.data.data
    courseYears.value = [...new Set(courses.value
      .map((course) => course.courseYear)
      .filter((year): year is number => year !== null))].sort((a, b) => b - a)
  } catch {
    errorMessage.value = 'โหลดข้อมูลรายวิชาไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  editingId.value = null

  form.ownerMajorId = filterOwnerMajorId.value

  form.courseCode = ''
  form.courseNameTh = ''
  form.courseNameEn = null
  form.courseYear = null

  form.credit = 0
  form.lectureHours = 0
  form.practiceHours = 0
  form.selfStudyHours = 0

  form.descriptionTh = null
  form.descriptionEn = null

  form.status = 'ACTIVE'
  form.courseType = 0
}

const openCreateForm = () => {
  void router.push('/courses/create')
}

const openFormFromQuery = async () => {
  if (route.query.create === 'true') {
    await router.replace('/courses/create')
    return
  }

  const editCourseId = Number(route.query.editCourseId)
  if (!Number.isInteger(editCourseId) || editCourseId <= 0) return

  await router.replace(`/courses/${editCourseId}/edit`)
}

const getSafeReturnPath = () => {
  const value = Array.isArray(route.query.returnTo)
    ? route.query.returnTo[0]
    : route.query.returnTo
  if (value === '/short-course-transfers') return value
  return typeof value === 'string' && /^\/short-course-transfers\/source\/\d+$/.test(value)
    ? value
    : null
}

const openEditForm = (item: Course) => {
  if (!route.query.create && !route.query.editCourseId) {
    void router.push(`/courses/${item.courseId}/edit`)
    return
  }
  editingId.value = item.courseId

  form.ownerMajorId = item.ownerMajorId

  form.courseCode = item.courseCode
  form.courseNameTh = item.courseNameTh
  form.courseNameEn = item.courseNameEn
  form.courseYear = item.courseYear

  form.credit = item.credit
  form.lectureHours = item.lectureHours
  form.practiceHours = item.practiceHours
  form.selfStudyHours = item.selfStudyHours

  form.descriptionTh = item.descriptionTh
  form.descriptionEn = item.descriptionEn

  form.status = item.status
  form.courseType = item.courseType

  isFormOpen.value = true
}

const getOwnerName = (item: Course) => {
  if (item.ownerMajorId !== null) {
    if (item.ownerMajorNameTh) {
      return item.ownerMajorNameTh
    }

    const major = majors.value.find(
      (majorItem) => majorItem.majorId === item.ownerMajorId,
    )

    return major?.majorNameTh ?? `ID: ${item.ownerMajorId}`
  }

  return '-'
}

const validateForm = () => {
  const normalizedCourseCode = form.courseCode?.trim() || null
  if (!normalizedCourseCode) {
    errorMessage.value = 'กรุณากรอกรหัสรายวิชา'
    return false
  }

  if (form.courseYear !== null && (!Number.isInteger(form.courseYear) || form.courseYear < 2400 || form.courseYear > 2700)) {
    errorMessage.value = 'ปีรายวิชาต้องอยู่ระหว่าง 2400-2700'
    return false
  }

  if (!form.courseNameTh.trim()) {
    errorMessage.value = 'กรุณากรอกชื่อรายวิชาภาษาไทย'
    return false
  }

  const isDuplicateCourseCode = courses.value.some((item) => {
    return (
      normalizedCourseCode !== null &&
      item.courseCode?.trim() === normalizedCourseCode &&
      item.courseYear === form.courseYear &&
      item.courseId !== editingId.value
    )
  })

  if (isDuplicateCourseCode) {
    errorMessage.value = 'รหัสรายวิชานี้มีอยู่แล้วสำหรับปีรายวิชาที่ระบุ'
    return false
  }

  return true
}

const buildPayload = (): CreateCourseRequest | UpdateCourseRequest => {
  return {
    ownerMajorId: form.ownerMajorId,

    courseCode: form.courseCode?.trim() || null,
    courseNameTh: form.courseNameTh.trim(),
    courseNameEn: form.courseNameEn?.trim() || null,
    courseYear: form.courseYear,

    credit: form.credit,
    lectureHours: form.lectureHours,
    practiceHours: form.practiceHours,
    selfStudyHours: form.selfStudyHours,

    descriptionTh: form.descriptionTh?.trim() || null,
    descriptionEn: form.descriptionEn?.trim() || null,

    status: form.status,
    courseType: 0,
  }
}

const submitForm = async () => {
  errorMessage.value = ''

  if (!validateForm()) return

  try {
    const payload = buildPayload()
    if (editingId.value) {
      await courseService.update(editingId.value, payload)
    } else {
      await courseService.create(payload)
    }

    isFormOpen.value = false
    await loadCourses()
    const returnPath = getSafeReturnPath()
    if (returnPath) {
      await router.push(returnPath)
    }
  } catch {
    errorMessage.value = 'บันทึกข้อมูลรายวิชาไม่สำเร็จ'
  }
}

const deleteCourse = async (id: number) => {
  const confirmed = confirm('ต้องการลบรายวิชานี้หรือไม่?')

  if (!confirmed) return

  try {
    await courseService.remove(id)
    await loadCourses()
  } catch {
    errorMessage.value =
      'ลบข้อมูลไม่สำเร็จ อาจมีรายวิชานี้ถูกใช้อยู่ในโครงสร้างหลักสูตร'
  }
}

const manageCodeRequests = (courseId: number) =>
  router.push({ path: '/course-code-requests', query: { courseId } })

useAutoFilter(search, loadCourses)
onMounted(async () => {
  await loadMajors()
  await openFormFromQuery()
  await loadCourses()
})
</script>

<template>
  <section class="min-w-0 space-y-6 text-slate-900">
    <header class="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between lg:p-6">
      <div class="min-w-0">
        <div class="mb-2 inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
          จัดการข้อมูลรายวิชา
        </div>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">จัดการรายวิชา</h1>
        <p class="mt-2 text-sm leading-6 text-slate-500 sm:text-base">
          ข้อมูลรายวิชา รหัสรายวิชา หน่วยกิต และคำอธิบายรายวิชา
        </p>
      </div>

      <button
        v-if="canManage"
        type="button"
        class="inline-flex shrink-0 items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        @click="openCreateForm"
      >
        เพิ่มรายวิชา
      </button>
    </header>

    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div class="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-bold text-slate-800">ตัวกรองข้อมูล</h2>
          <p class="mt-1 text-sm text-slate-500">กรองตามสาขา สถานะ ปีรายวิชา หรือค้นหาจากรหัสและชื่อรายวิชา</p>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_180px_160px_minmax(280px,1.35fr)_auto]">
        <select
          v-model="filterOwnerMajorId"
          class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          @change="loadCourses"
        >
          <option :value="null">ทุกสาขา / หน่วยงานภายนอก</option>
          <option v-for="item in majors" :key="item.majorId" :value="item.majorId">
            {{ item.majorNameTh }}
          </option>
        </select>

        <select
          v-model="filterStatus"
          class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          @change="loadCourses"
        >
          <option :value="null">ทุกสถานะ</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
        </select>

        <select
          v-model.number="filterCourseYear"
          class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          @change="loadCourses"
        >
          <option :value="null">ทุกปี</option>
          <option v-for="year in courseYears" :key="year" :value="year">{{ year }}</option>
        </select>

        <input
          v-model="search"
          type="search"
          class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          placeholder="ค้นหารหัสวิชา / ชื่อรายวิชา"
          @keyup.enter="loadCourses"
        />

        <button
          type="button"
          class="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          @click="loadCourses"
        >
          ค้นหา
        </button>
      </div>
    </section>

    <div v-if="errorMessage" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
      {{ errorMessage }}
    </div>

    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5">
        <div>
          <h2 class="font-bold text-slate-800">รายการรายวิชา</h2>
          <p class="mt-0.5 text-sm text-slate-500">แสดง {{ courses.length }} รายการ</p>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[1050px] border-collapse text-sm">
          <thead class="bg-slate-50 text-slate-700">
            <tr>
              <th class="border-b border-slate-200 px-4 py-3 text-left font-semibold">รหัสวิชา</th>
              <th class="border-b border-slate-200 px-4 py-3 text-left font-semibold">ชื่อรายวิชา</th>
              <th class="border-b border-slate-200 px-4 py-3 text-left font-semibold">หน่วยกิต</th>
              <th class="border-b border-slate-200 px-4 py-3 text-left font-semibold">ชั่วโมง</th>
              <th class="border-b border-slate-200 px-4 py-3 text-left font-semibold">เจ้าของรายวิชา</th>
              <th class="border-b border-slate-200 px-4 py-3 text-left font-semibold">ปีรายวิชา</th>
              <th class="border-b border-slate-200 px-4 py-3 text-left font-semibold">สถานะ</th>
              <th class="border-b border-slate-200 px-4 py-3 text-right font-semibold">จัดการ</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="8" class="px-4 py-10 text-center text-slate-500">กำลังโหลดข้อมูล...</td>
            </tr>

            <tr v-else-if="courses.length === 0">
              <td colspan="8" class="px-4 py-10 text-center text-slate-500">ไม่พบข้อมูล</td>
            </tr>

            <tr
              v-for="item in courses"
              :key="item.courseId"
              class="transition hover:bg-blue-50/40"
            >
              <td class="whitespace-nowrap px-4 py-3 align-top font-semibold text-blue-700">
                {{ courseReference(item.courseId, item.courseCode, item.courseType) }}
              </td>

              <td class="min-w-[250px] px-4 py-3 align-top">
                <strong class="font-semibold text-slate-900">{{ item.courseNameTh }}</strong>
                <div class="mt-1 text-sm text-slate-500">{{ item.courseNameEn || '-' }}</div>
              </td>

              <td class="whitespace-nowrap px-4 py-3 align-top text-slate-700">{{ item.credit }}</td>

              <td class="whitespace-nowrap px-4 py-3 align-top text-slate-700">
                {{ item.lectureHours }}-{{ item.practiceHours }}-{{ item.selfStudyHours }}
              </td>

              <td class="min-w-[200px] px-4 py-3 align-top text-slate-700">{{ getOwnerName(item) }}</td>

              <td class="whitespace-nowrap px-4 py-3 align-top text-slate-700">{{ item.courseYear || '-' }}</td>

              <td class="whitespace-nowrap px-4 py-3 align-top">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                  :class="item.status === 'ACTIVE'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-slate-200 text-slate-700'"
                >
                  {{ item.status }}
                </span>
              </td>

              <td class="whitespace-nowrap px-4 py-3 align-top text-right">
                <div class="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    class="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
                    @click="manageCodeRequests(item.courseId)"
                  >
                    การนำไปใช้
                  </button>

                  <button
                    v-if="canManage"
                    type="button"
                    class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 transition hover:border-amber-300 hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-1"
                    @click="openEditForm(item)"
                  >
                    แก้ไข
                  </button>

                  <button
                    v-if="canManage"
                    type="button"
                    class="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
                    @click="deleteCourse(item.courseId)"
                  >
                    ลบ
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div
      v-if="canManage && isFormOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[1px]"
      @click.self="isFormOpen = false"
    >
      <div class="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div class="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div>
            <span class="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
              {{ editingId ? 'แก้ไขข้อมูล' : 'เพิ่มข้อมูล' }}
            </span>
            <h2 class="mt-2 text-xl font-bold text-slate-900">
              {{ editingId ? 'แก้ไขรายวิชา' : 'เพิ่มรายวิชา' }}
            </h2>
          </div>

          <button
            type="button"
            class="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            @click="isFormOpen = false"
          >
            ปิด
          </button>
        </div>

        <form class="grid grid-cols-1 gap-5 p-5 md:grid-cols-2 sm:p-6" @submit.prevent="submitForm">
          <div class="md:col-span-2">
            <label class="mb-2 block text-sm font-semibold text-slate-700">เจ้าของรายวิชา</label>
            <select
              v-model="form.ownerMajorId"
              class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            >
              <option :value="null">ไม่ระบุสาขาเจ้าของ</option>
              <option v-for="item in majors" :key="item.majorId" :value="item.majorId">
                {{ item.majorNameTh }}
              </option>
            </select>
          </div>

          <div>
            <label class="mb-2 block text-sm font-semibold text-slate-700">รหัสรายวิชา</label>
            <input
              v-model="form.courseCode"
              required
              class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div>
            <label class="mb-2 block text-sm font-semibold text-slate-700">ปีรายวิชา</label>
            <input
              v-model.number="form.courseYear"
              type="number"
              min="2400"
              max="2700"
              placeholder="เช่น 2569"
              class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div class="md:col-span-2">
            <label class="mb-2 block text-sm font-semibold text-slate-700">ชื่อรายวิชาภาษาไทย</label>
            <input
              v-model="form.courseNameTh"
              required
              class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div class="md:col-span-2">
            <label class="mb-2 block text-sm font-semibold text-slate-700">ชื่อรายวิชาภาษาอังกฤษ</label>
            <input
              v-model="form.courseNameEn"
              class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div>
            <label class="mb-2 block text-sm font-semibold text-slate-700">หน่วยกิต</label>
            <input
              v-model.number="form.credit"
              type="number"
              min="0"
              required
              class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div>
            <label class="mb-2 block text-sm font-semibold text-slate-700">ทฤษฎี</label>
            <input
              v-model.number="form.lectureHours"
              type="number"
              min="0"
              required
              class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div>
            <label class="mb-2 block text-sm font-semibold text-slate-700">ปฏิบัติ</label>
            <input
              v-model.number="form.practiceHours"
              type="number"
              min="0"
              required
              class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div>
            <label class="mb-2 block text-sm font-semibold text-slate-700">ศึกษาด้วยตนเอง</label>
            <input
              v-model.number="form.selfStudyHours"
              type="number"
              min="0"
              required
              class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div>
            <label class="mb-2 block text-sm font-semibold text-slate-700">สถานะ</label>
            <select
              v-model="form.status"
              class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>

          <div class="md:col-span-2">
            <label class="mb-2 block text-sm font-semibold text-slate-700">คำอธิบายรายวิชาภาษาไทย</label>
            <textarea
              v-model="form.descriptionTh"
              rows="4"
              class="w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm leading-6 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div class="md:col-span-2">
            <label class="mb-2 block text-sm font-semibold text-slate-700">คำอธิบายรายวิชาภาษาอังกฤษ</label>
            <textarea
              v-model="form.descriptionEn"
              rows="4"
              class="w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm leading-6 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div class="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-5 md:col-span-2">
            <button
              type="button"
              class="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              @click="isFormOpen = false"
            >
              ยกเลิก
            </button>

            <button
              type="submit"
              class="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              บันทึก
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>
