<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import UserBreadcrumb from '@/components/UserBreadcrumb.vue'
import type { Course } from '@/models/course'
import type { ShortCourseTransfer } from '@/models/short-course-transfer'
import { courseService } from '@/services/courseService'
import { shortCourseTransferService } from '@/services/shortCourseTransferService'
import './browse.css'

const props = withDefaults(defineProps<{ shortCourse?: boolean }>(), { shortCourse: false })
const route = useRoute()
const course = ref<Course | null>(null)
const transfers = ref<ShortCourseTransfer[]>([])
const loading = ref(true)
const errorMessage = ref('')
const listPath = computed(() => (props.shortCourse ? '/browse/short-courses' : '/browse/courses'))
const listLabel = computed(() => (props.shortCourse ? 'หลักสูตรระยะสั้น' : 'รายวิชา'))
const totalHours = computed(() =>
  course.value
    ? course.value.lectureHours + course.value.practiceHours + course.value.selfStudyHours
    : 0,
)

const queryInteger = (value: unknown) => {
  const raw = Array.isArray(value) ? value[0] : value
  const number = Number(raw)
  return Number.isInteger(number) && number > 0 ? number : null
}

const fromCurriculumId = computed(() =>
  props.shortCourse ? null : queryInteger(route.query.fromCurriculumId),
)
const fromMajorId = computed(() => queryInteger(route.query.fromMajorId))
const backTarget = computed(() => {
  if (!fromCurriculumId.value) return listPath.value
  return {
    path: `/browse/curriculums/${fromCurriculumId.value}`,
    query: fromMajorId.value ? { majorId: String(fromMajorId.value) } : {},
  }
})
const backLabel = computed(() =>
  fromCurriculumId.value ? '← กลับไปหลักสูตร' : `← กลับไป${listLabel.value}`,
)

const loadTransfers = async (sourceCourseId: number) => {
  let page = 1
  let pages = 1
  const result: ShortCourseTransfer[] = []
  do {
    const response = await shortCourseTransferService.getAll({
      sourceCourseId,
      pageIndex: page,
      pageSize: 100,
    })
    result.push(...response.data.data)
    pages = response.data.totalPages
    page += 1
  } while (page <= pages)
  transfers.value = result
}

onMounted(async () => {
  const id = Number(route.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    errorMessage.value = 'รหัสข้อมูลไม่ถูกต้อง'
    loading.value = false
    return
  }
  try {
    const response = await courseService.getById(id)
    if (response.data.courseType !== (props.shortCourse ? 1 : 0)) {
      errorMessage.value = 'ไม่พบข้อมูลในหมวดนี้'
      return
    }
    course.value = response.data
    if (props.shortCourse) await loadTransfers(id)
  } catch {
    errorMessage.value = 'ไม่สามารถโหลดรายละเอียดได้'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="browse-page w-full min-w-0 text-slate-900">
    <div class="mx-auto w-full max-w-[1500px] min-w-0">
      <UserBreadcrumb
        :items="[
          { label: 'หน้าหลัก', to: '/browse' },
          { label: listLabel, to: listPath },
          { label: course?.courseNameTh || 'รายละเอียด' },
        ]"
      />
      <RouterLink
        class="mb-6 inline-flex font-semibold text-blue-700 hover:text-blue-800"
        :to="backTarget"
        >{{ backLabel }}</RouterLink
      >
      <div
        v-if="loading"
        class="rounded-xl border border-blue-200 bg-blue-50 px-5 py-9 text-center text-blue-700"
      >
        กำลังโหลดข้อมูล...
      </div>
      <div
        v-else-if="errorMessage"
        class="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-red-700"
      >
        {{ errorMessage }}
      </div>
      <template v-else-if="course">
        <header
          class="flex flex-col items-start justify-between gap-6 border-b-4 pb-8 sm:flex-row"
          :class="shortCourse ? 'border-purple-500' : 'border-blue-900'"
        >
          <div>
            <span
              class="text-sm font-bold tracking-wider"
              :class="shortCourse ? 'text-purple-700' : 'text-blue-700'"
              >{{
                course.courseCode || (shortCourse ? 'หลักสูตรระยะสั้น' : 'ไม่ระบุรหัสรายวิชา')
              }}</span
            >
            <h1 class="mt-2 mb-1 text-3xl leading-tight font-bold text-blue-950 sm:text-4xl">
              {{ course.courseNameTh }}
            </h1>
            <p class="m-0 text-lg text-slate-500">{{ course.courseNameEn || '-' }}</p>
          </div>
          <span
            class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
            :class="
              course.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            "
            >{{ course.status === 'ACTIVE' ? 'ใช้งาน' : 'ไม่ใช้งาน' }}</span
          >
        </header>

        <section class="border-b border-slate-200 py-8">
          <h2 class="mb-5 text-2xl font-bold text-blue-900">
            {{ shortCourse ? 'ข้อมูลหลักสูตรระยะสั้น' : 'ข้อมูลรายวิชา' }}
          </h2>
          <dl class="grid max-w-6xl grid-cols-1 gap-x-12 md:grid-cols-2">
            <div
              class="grid gap-1 border-b border-slate-100 py-3 md:grid-cols-[150px_1fr] md:gap-4"
            >
              <dt class="text-slate-500">ปีรายวิชา</dt>
              <dd class="m-0 font-semibold">{{ course.courseYear || '-' }}</dd>
            </div>
            <div
              class="grid gap-1 border-b border-slate-100 py-3 md:grid-cols-[150px_1fr] md:gap-4"
            >
              <dt class="text-slate-500">หน่วยกิต</dt>
              <dd class="m-0 font-semibold">{{ course.credit }} หน่วยกิต</dd>
            </div>
            <div
              class="grid gap-1 border-b border-slate-100 py-3 md:grid-cols-[150px_1fr] md:gap-4"
            >
              <dt class="text-slate-500">สาขาเจ้าของรายวิชา</dt>
              <dd class="m-0 font-semibold">{{ course.ownerMajorNameTh || '-' }}</dd>
            </div>
            <div
              v-if="shortCourse"
              class="grid gap-1 border-b border-slate-100 py-3 md:grid-cols-[150px_1fr] md:gap-4"
            >
              <dt class="text-slate-500">จำนวนชั่วโมงรวม</dt>
              <dd class="m-0 font-semibold">{{ totalHours }} ชั่วโมง</dd>
            </div>
          </dl>
        </section>

        <section class="border-b border-slate-200 py-8">
          <h2 class="mb-5 text-2xl font-bold text-blue-900">ชั่วโมงการเรียนรู้</h2>
          <div
            class="grid max-w-3xl grid-cols-1 overflow-hidden rounded-xl border sm:grid-cols-3"
            :class="shortCourse ? 'border-purple-200 bg-purple-50' : 'border-blue-200 bg-blue-50'"
          >
            <div class="flex flex-col items-center gap-1.5 p-5">
              <strong class="text-3xl text-blue-900">{{ course.lectureHours }}</strong
              ><span class="text-slate-500">ทฤษฎี</span>
            </div>
            <div
              class="flex flex-col items-center gap-1.5 border-t border-slate-200 p-5 sm:border-t-0 sm:border-l"
            >
              <strong class="text-3xl text-blue-900">{{ course.practiceHours }}</strong
              ><span class="text-slate-500">ปฏิบัติ</span>
            </div>
            <div
              class="flex flex-col items-center gap-1.5 border-t border-slate-200 p-5 sm:border-t-0 sm:border-l"
            >
              <strong class="text-3xl text-blue-900">{{ course.selfStudyHours }}</strong
              ><span class="text-slate-500">ศึกษาด้วยตนเอง</span>
            </div>
          </div>
        </section>

        <section class="border-b border-slate-200 py-8">
          <h2 class="mb-5 text-2xl font-bold text-blue-900">คำอธิบาย</h2>
          <div class="mb-5 max-w-[75ch]">
            <h3 class="mb-2 font-semibold">ภาษาไทย</h3>
            <p class="m-0 whitespace-pre-line leading-8 text-slate-600">
              {{ course.descriptionTh || '-' }}
            </p>
          </div>
          <div class="max-w-[75ch]">
            <h3 class="mb-2 font-semibold">ภาษาอังกฤษ</h3>
            <p class="m-0 whitespace-pre-line leading-8 text-slate-600">
              {{ course.descriptionEn || '-' }}
            </p>
          </div>
        </section>

        <section v-if="shortCourse" class="mt-8 border-t border-slate-200 pt-8">
          <div class="mb-4">
            <h2 class="text-2xl font-bold text-purple-900">การเทียบหน่วยกิต</h2>
            <p class="mt-1.5 text-slate-500">รายวิชาที่หลักสูตรระยะสั้นนี้สามารถเทียบได้</p>
          </div>
          <div class="overflow-x-auto rounded-xl border border-purple-200 bg-white shadow-sm">
            <table class="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr class="bg-purple-50 text-slate-700">
                  <th class="px-4 py-3">รหัสรายวิชา</th>
                  <th class="px-4 py-3">ชื่อรายวิชา</th>
                  <th class="px-4 py-3">หน่วยกิตรายวิชา</th>
                  <th class="px-4 py-3">เทียบได้</th>
                  <th class="px-4 py-3">สถานะ</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="transfers.length === 0">
                  <td class="px-4 py-8 text-center text-slate-500" colspan="5">
                    ยังไม่มีข้อมูลการเทียบหน่วยกิตสำหรับหลักสูตรระยะสั้นนี้
                  </td>
                </tr>
                <tr
                  v-for="item in transfers"
                  :key="item.shortCourseTransferId"
                  class="border-t border-slate-100 hover:bg-purple-50/50"
                >
                  <td class="px-4 py-3">{{ item.targetCourseCode || '-' }}</td>
                  <td class="px-4 py-3">
                    {{ item.targetCourseNameTh }}
                    <div class="text-slate-500">{{ item.targetCourseNameEn || '-' }}</div>
                  </td>
                  <td class="px-4 py-3">{{ item.targetCourseCredit }}</td>
                  <td class="px-4 py-3">
                    <span
                      class="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700"
                      >{{ item.transferCredits }} หน่วยกิต</span
                    >
                  </td>
                  <td class="px-4 py-3">
                    <span
                      class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                      :class="
                        item.status === 'ACTIVE'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      "
                      >{{ item.status === 'ACTIVE' ? 'ใช้งาน' : 'ไม่ใช้งาน' }}</span
                    >
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </template>
    </div>
  </section>
</template>
