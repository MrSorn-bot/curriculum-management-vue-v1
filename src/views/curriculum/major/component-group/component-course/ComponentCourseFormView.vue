<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { componentGroupService } from '@/services/componentGroupService'
import { componentCourseService } from '@/services/componentCourseService'
import { courseService } from '@/services/courseService'
import { majorService } from '@/services/majorService'
import { useAppAlert } from '@/composables/useAppAlert'
import type { ComponentGroup } from '@/models/component-group'
import type { ComponentCourse } from '@/models/component-course'
import type { Course } from '@/models/course'
import type { Major } from '@/models/major'

const route = useRoute()
const router = useRouter()
const alert = useAppAlert()
const groupId = Number(route.query.componentGroupId) || Number(route.params.componentGroupId) || 0

const group = ref<ComponentGroup | null>(null)
const courses = ref<Course[]>([])
const majors = ref<Major[]>([])
const existingCourses = ref<ComponentCourse[]>([])
const selectedCourseIds = ref<number[]>([])
const saving = ref(false)
const loading = ref(false)

const search = ref('')
const debouncedSearch = ref('')
const ownerMajorId = ref<number | null>(null)
const credit = ref<number | null>(null)
const courseYear = ref<number | null>(null)
const status = ref<string | null>(null)
const showOnlyAvailable = ref(true)
let searchTimer: ReturnType<typeof setTimeout> | undefined

const normalizedCredit = computed(() => {
  if (credit.value === null || credit.value === ('' as unknown as number)) return null
  const value = Number(credit.value)
  return Number.isFinite(value) ? value : null
})

watch(search, (value) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    debouncedSearch.value = value.trim().toLowerCase()
  }, 350)
})

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})

const existingCourseIds = computed(() => new Set(existingCourses.value.map((item) => item.courseId)))

const visibleCourses = computed(() => courses.value.filter((course) => {
  const keyword = debouncedSearch.value
  const searchable = `${course.courseCode ?? ''} ${course.courseNameTh} ${course.courseNameEn ?? ''}`.toLowerCase()
  const alreadyAdded = existingCourseIds.value.has(course.courseId)

  return course.courseType === 0
    && (!keyword || searchable.includes(keyword))
    && (ownerMajorId.value === null || course.ownerMajorId === ownerMajorId.value)
    && (normalizedCredit.value === null || course.credit === normalizedCredit.value)
    && (courseYear.value === null || course.courseYear === courseYear.value)
    && (status.value === null || course.status === status.value)
    && (!showOnlyAvailable.value || !alreadyAdded)
}))

const selectedCourseIdSet = computed(() => new Set(selectedCourseIds.value))
const selectedCount = computed(() => selectedCourseIds.value.length)
const selectedCredits = computed(() => selectedCourseIds.value.reduce((total, courseId) => {
  const course = courses.value.find((item) => item.courseId === courseId)
  return total + Number(course?.credit ?? 0)
}, 0))
const currentCredits = computed(() => existingCourses.value.reduce((total, item) => total + item.credit, 0))
const totalCredits = computed(() => currentCredits.value + selectedCredits.value)
const missingCredits = computed(() => Math.max(Number(group.value?.minCredits ?? 0) - totalCredits.value, 0))

const back = () => router.push(groupId ? `/component-groups/${groupId}/courses` : '/component-courses')

const isSelected = (courseId: number) => selectedCourseIdSet.value.has(courseId)
const isAlreadyAdded = (courseId: number) => existingCourseIds.value.has(courseId)

const toggleCourse = (courseId: number, checked: boolean) => {
  if (isAlreadyAdded(courseId)) return
  if (checked) {
    if (!isSelected(courseId)) selectedCourseIds.value.push(courseId)
  } else {
    selectedCourseIds.value = selectedCourseIds.value.filter((id) => id !== courseId)
  }
}

const clearFilters = () => {
  search.value = ''
  debouncedSearch.value = ''
  ownerMajorId.value = null
  credit.value = null
  courseYear.value = null
  status.value = null
  showOnlyAvailable.value = true
}

const load = async () => {
  if (!groupId) {
    alert.error('ไม่พบกลุ่มวิชาที่ต้องการ')
    await back()
    return
  }

  loading.value = true
  try {
    const [groupResponse, courseResponse, majorResponse, existingResponse] = await Promise.all([
      componentGroupService.getById(groupId),
      courseService.getAll({ courseType: 0, pageIndex: 1, pageSize: 500 }),
      majorService.getAll({ pageIndex: 1, pageSize: 500 }),
      componentCourseService.getAll({ componentGroupId: groupId, pageIndex: 1, pageSize: 500 }),
    ])
    group.value = groupResponse.data
    courses.value = courseResponse.data.data
    majors.value = majorResponse.data.data
    existingCourses.value = existingResponse.data.data
  } catch {
    alert.error('ไม่สามารถโหลดข้อมูลสำหรับเพิ่มรายวิชาได้')
  } finally {
    loading.value = false
  }
}

const save = async () => {
  if (!selectedCourseIds.value.length) {
    alert.error('กรุณาเลือกรายวิชาอย่างน้อย 1 รายการ')
    return
  }

  saving.value = true
  let added = 0
  try {
    for (const courseId of selectedCourseIds.value) {
      await componentCourseService.create({
        componentGroupId: groupId,
        courseId,
      })
      added += 1
    }
    alert.success(`เพิ่มรายวิชาสำเร็จ ${added} รายการ`)
    await back()
  } catch {
    alert.error(`เพิ่มได้ ${added} รายการ รายการที่เหลืออาจซ้ำหรือข้อมูลไม่ถูกต้อง`)
    await load()
    selectedCourseIds.value = selectedCourseIds.value.filter((courseId) => !existingCourseIds.value.has(courseId))
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <section class="grid gap-4 text-slate-900">
    <header class="flex flex-wrap items-center justify-between gap-4"><div><h1 class="m-0 text-3xl font-bold text-blue-950">เพิ่มรายวิชาเข้ากลุ่มวิชา</h1><p class="mt-1.5 text-slate-500">เลือกได้หลายรายวิชาจากรายวิชาปกติ</p></div><button class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50" type="button" @click="back">กลับ</button></header>

    <div v-if="group" class="grid grid-cols-1 gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="rounded-lg bg-white/70 p-3"><span class="block text-xs text-slate-500">กลุ่มวิชา</span><strong>{{ group.groupTypeNameTh }}</strong></div>
      <div class="rounded-lg bg-white/70 p-3"><span class="block text-xs text-slate-500">สาขา</span><strong>{{ group.majorNameTh }}</strong></div>
      <div class="rounded-lg bg-white/70 p-3"><span class="block text-xs text-slate-500">หลักสูตร</span><strong>{{ group.curriculumNameTh }}</strong></div>
      <div class="rounded-lg bg-white/70 p-3"><span class="block text-xs text-slate-500">หน่วยกิตขั้นต่ำ</span><strong>{{ group.minCredits }} หน่วยกิต</strong></div>
    </div>

    <div class="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2 xl:grid-cols-[2fr_1.4fr_.8fr_1fr_1fr_auto]">
      <input v-model="search" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5" type="search" placeholder="ค้นหารหัสหรือชื่อรายวิชา" />
      <select v-model.number="ownerMajorId" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5"><option :value="null">ทุกเจ้าของรายวิชา</option><option v-for="major in majors" :key="major.majorId" :value="major.majorId">{{ major.majorNameTh }}</option></select>
      <input v-model.number="credit" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5" type="number" min="0" placeholder="หน่วยกิต" />
      <input v-model.number="courseYear" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5" type="number" min="2400" max="2700" placeholder="ปีรายวิชา" />
      <select v-model="status" class="rounded-lg border border-slate-300 bg-white px-3 py-2.5"><option :value="null">ทุกสถานะ</option><option value="ACTIVE">ACTIVE</option><option value="INACTIVE">INACTIVE</option></select>
      <button class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50" type="button" @click="clearFilters">ล้างตัวกรอง</button>
      <label class="flex items-center gap-2 md:col-span-2 xl:col-span-full"><input v-model="showOnlyAvailable" class="h-4 w-4" type="checkbox" /><span>แสดงเฉพาะรายวิชาที่ยังไม่ได้เพิ่ม</span></label>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4"><div class="rounded-xl border border-blue-200 bg-blue-50 p-4"><span class="block text-sm text-slate-500">หน่วยกิตขั้นต่ำที่กำหนด</span><strong class="text-2xl text-blue-900">{{ group?.minCredits ?? '-' }}</strong></div><div class="rounded-xl border border-slate-200 bg-white p-4"><span class="block text-sm text-slate-500">หน่วยกิตปัจจุบัน</span><strong class="text-2xl">{{ currentCredits }}</strong></div><div class="rounded-xl border border-teal-200 bg-teal-50 p-4"><span class="block text-sm text-slate-500">เลือกเพิ่ม</span><strong class="text-2xl text-teal-800">{{ selectedCredits }}</strong></div><div class="rounded-xl border border-green-200 bg-green-50 p-4"><span class="block text-sm text-slate-500">รวมหลังบันทึก</span><strong class="text-2xl text-green-800">{{ totalCredits }}</strong></div></div>
    <p class="rounded-lg px-3 py-2.5 font-semibold" :class="missingCredits === 0 ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'">{{ missingCredits > 0 ? `ยังขาดอีก ${missingCredits} หน่วยกิต` : 'ครบตามหน่วยกิตขั้นต่ำแล้ว' }}</p>

    <div class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><table class="w-full min-w-[940px] border-collapse text-left"><thead><tr class="bg-slate-50 text-slate-700"><th class="w-10 px-3 py-3"></th><th class="px-3 py-3">รหัสรายวิชา</th><th class="px-3 py-3">ชื่อรายวิชา</th><th class="px-3 py-3">เจ้าของรายวิชา</th><th class="px-3 py-3">หน่วยกิต</th><th class="px-3 py-3">สถานะ</th><th class="px-3 py-3">ปีรายวิชา</th></tr></thead><tbody>
      <tr v-if="loading"><td colspan="7" class="px-4 py-8 text-center text-slate-500">กำลังโหลดข้อมูล...</td></tr><tr v-else-if="!visibleCourses.length"><td colspan="7" class="px-4 py-8 text-center text-slate-500">ไม่พบรายวิชาตามตัวกรอง</td></tr>
      <tr v-for="course in visibleCourses" :key="course.courseId" class="border-t border-slate-100 hover:bg-blue-50/40" :class="{ 'bg-blue-50': isSelected(course.courseId) }"><td class="px-3 py-3"><input type="checkbox" :checked="isSelected(course.courseId)" :disabled="isAlreadyAdded(course.courseId)" @change="toggleCourse(course.courseId, ($event.target as HTMLInputElement).checked)" /></td><td class="px-3 py-3"><strong>{{ course.courseCode || `#${course.courseId}` }}</strong></td><td class="px-3 py-3"><strong>{{ course.courseNameTh }}</strong><small v-if="course.courseNameEn" class="mt-1 block text-slate-500">{{ course.courseNameEn }}</small></td><td class="px-3 py-3">{{ course.ownerMajorNameTh || '-' }}</td><td class="px-3 py-3">{{ course.credit }}</td><td class="px-3 py-3">{{ course.status }}</td><td class="px-3 py-3"><span v-if="isAlreadyAdded(course.courseId)" class="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">มีอยู่แล้ว</span><span v-else>{{ course.courseYear ?? '-' }}</span></td></tr>
    </tbody></table></div>

    <footer class="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-300 bg-white p-4 shadow-[0_-4px_16px_rgb(15_23_42_/_8%)]"><div class="grid gap-0.5"><strong>เลือกแล้ว {{ selectedCount }} รายวิชา</strong><span class="text-slate-500">รวม {{ selectedCredits }} หน่วยกิต</span></div><div class="flex gap-2"><button class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50" type="button" @click="back">ยกเลิก</button><button class="rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50" :disabled="saving || selectedCount === 0" @click="save">{{ saving ? 'กำลังบันทึก...' : `บันทึก ${selectedCount} รายวิชา` }}</button></div></footer>
  </section>
</template>
