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
  <section class="page">
    <header>
      <div>
        <h1>เพิ่มรายวิชาเข้ากลุ่มวิชา</h1>
        <p>เลือกได้หลายรายวิชาจากรายวิชาปกติ</p>
      </div>
      <button type="button" @click="back">กลับ</button>
    </header>

    <div v-if="group" class="context-card">
      <div><span>กลุ่มวิชา</span><strong>{{ group.groupTypeNameTh }}</strong></div>
      <div><span>สาขา</span><strong>{{ group.majorNameTh }}</strong></div>
      <div><span>หลักสูตร</span><strong>{{ group.curriculumNameTh }}</strong></div>
      <div><span>หน่วยกิตขั้นต่ำ</span><strong>{{ group.minCredits }} หน่วยกิต</strong></div>
    </div>

    <div class="filter-card">
      <input v-model="search" type="search" placeholder="ค้นหารหัสหรือชื่อรายวิชา" />
      <select v-model.number="ownerMajorId">
        <option :value="null">ทุกเจ้าของรายวิชา</option>
        <option v-for="major in majors" :key="major.majorId" :value="major.majorId">
          {{ major.majorNameTh }}
        </option>
      </select>
      <input v-model.number="credit" type="number" min="0" placeholder="หน่วยกิต" />
      <input v-model.number="courseYear" type="number" min="2400" max="2700" placeholder="ปีรายวิชา" />
      <select v-model="status">
        <option :value="null">ทุกสถานะ</option>
        <option value="ACTIVE">ACTIVE</option>
        <option value="INACTIVE">INACTIVE</option>
      </select>
      <button type="button" @click="clearFilters">ล้างตัวกรอง</button>
      <label class="available-toggle">
        <input v-model="showOnlyAvailable" type="checkbox" />
        <span>แสดงเฉพาะรายวิชาที่ยังไม่ได้เพิ่ม</span>
      </label>
    </div>

    <div class="credit-summary">
      <div><span>หน่วยกิตขั้นต่ำที่กำหนด</span><strong>{{ group?.minCredits ?? '-' }}</strong></div>
      <div><span>หน่วยกิตปัจจุบัน</span><strong>{{ currentCredits }}</strong></div>
      <div><span>เลือกเพิ่ม</span><strong>{{ selectedCredits }}</strong></div>
      <div><span>รวมหลังบันทึก</span><strong>{{ totalCredits }}</strong></div>
    </div>
    <p class="credit-status" :class="{ complete: missingCredits === 0 }">
      {{ missingCredits > 0 ? `ยังขาดอีก ${missingCredits} หน่วยกิต` : 'ครบตามหน่วยกิตขั้นต่ำแล้ว' }}
    </p>

    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th class="check-column"></th>
            <th>รหัสรายวิชา</th>
            <th>ชื่อรายวิชา</th>
            <th>เจ้าของรายวิชา</th>
            <th>หน่วยกิต</th>
            <th>สถานะ</th>
            <th>ปีรายวิชา</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="7" class="empty">กำลังโหลดข้อมูล...</td></tr>
          <tr v-else-if="!visibleCourses.length"><td colspan="7" class="empty">ไม่พบรายวิชาตามตัวกรอง</td></tr>
          <tr v-for="course in visibleCourses" :key="course.courseId" :class="{ selected: isSelected(course.courseId) }">
            <td>
              <input
                type="checkbox"
                :checked="isSelected(course.courseId)"
                :disabled="isAlreadyAdded(course.courseId)"
                @change="toggleCourse(course.courseId, ($event.target as HTMLInputElement).checked)"
              />
            </td>
            <td><strong>{{ course.courseCode || `#${course.courseId}` }}</strong></td>
            <td>
              <strong>{{ course.courseNameTh }}</strong>
              <small v-if="course.courseNameEn">{{ course.courseNameEn }}</small>
            </td>
            <td>{{ course.ownerMajorNameTh || '-' }}</td>
            <td>{{ course.credit }}</td>
            <td>{{ course.status }}</td>
            <td>
              <span v-if="isAlreadyAdded(course.courseId)" class="already-added">มีอยู่แล้ว</span>
              <span v-else>{{ course.courseYear ?? '-' }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer>
      <div><strong>เลือกแล้ว {{ selectedCount }} รายวิชา</strong><span>รวม {{ selectedCredits }} หน่วยกิต</span></div>
      <div class="actions">
        <button type="button" @click="back">ยกเลิก</button>
        <button class="primary" :disabled="saving || selectedCount === 0" @click="save">
          {{ saving ? 'กำลังบันทึก...' : `บันทึก ${selectedCount} รายวิชา` }}
        </button>
      </div>
    </footer>
  </section>
</template>

<style scoped>
.page{display:grid;gap:16px}.page>header,.page>footer,.actions{display:flex;justify-content:space-between;align-items:center;gap:12px}.page h1,.page p{margin:0}.page header p{margin-top:5px;color:#64748b}.context-card,.credit-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.context-card>div,.credit-summary>div{display:grid;gap:5px;padding:14px;border:1px solid #dbeafe;border-radius:12px;background:#eff6ff}.context-card span,.credit-summary span{font-size:13px;color:#64748b}.filter-card{display:grid;grid-template-columns:2fr 1.4fr .8fr 1fr 1fr auto;gap:10px;padding:14px;border:1px solid #e2e8f0;border-radius:14px;background:#fff}.available-toggle{grid-column:1/-1;display:flex;align-items:center;gap:8px}.available-toggle input{width:auto}.credit-status{padding:10px 12px;border-radius:10px;background:#fff7ed;color:#9a3412;font-weight:700}.credit-status.complete{background:#f0fdf4;color:#166534}.table-card{overflow:auto;border:1px solid #e2e8f0;border-radius:14px;background:#fff}table{width:100%;border-collapse:collapse;min-width:940px}th,td{padding:12px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:middle}th{background:#f8fafc}.check-column{width:42px}td:nth-child(3) strong,td:nth-child(3) small{display:block}small{margin-top:4px;color:#64748b}tr.selected{background:#eff6ff}.empty{text-align:center;color:#64748b;padding:24px}.already-added{display:inline-block;padding:5px 8px;border-radius:999px;background:#f1f5f9;color:#64748b;font-size:13px;font-weight:700}input,select{box-sizing:border-box;width:100%;padding:9px 10px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;font:inherit}input[type=checkbox]{width:auto}.page>footer{position:sticky;bottom:0;padding:14px;border:1px solid #cbd5e1;border-radius:14px;background:#fff;box-shadow:0 -4px 16px #0f172a12}.page>footer>div:first-child{display:grid;gap:3px}.page>footer span{color:#64748b}button{padding:9px 14px;border:0;border-radius:9px;cursor:pointer;font-weight:600}button:disabled{cursor:not-allowed;opacity:.55}.primary{background:#2563eb;color:#fff}@media(max-width:1000px){.filter-card{grid-template-columns:1fr 1fr}.available-toggle{grid-column:1/-1}.context-card,.credit-summary{grid-template-columns:1fr 1fr}}@media(max-width:640px){.filter-card,.context-card,.credit-summary{grid-template-columns:1fr}.page>header,.page>footer{align-items:flex-start;flex-direction:column}.actions{width:100%;justify-content:flex-end}}
</style>
