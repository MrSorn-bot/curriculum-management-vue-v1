<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import axios from 'axios'
import { courseService } from '@/services/courseService'
import { curriculumService } from '@/services/curriculumService'
import { majorService } from '@/services/majorService'
import { similarityCheckService } from '@/services/similarityCheckService'
import type { Course } from '@/models/course'
import type { Curriculum } from '@/models/curriculum'
import type { Major } from '@/models/major'
import type { SimilarityCheckResult } from '@/models/similarity-check'

type EntityType = 'course' | 'curriculum' | 'major'

const entityType = ref<EntityType>('course')
const keyword = ref('')
const courses = ref<Course[]>([])
const curriculums = ref<Curriculum[]>([])
const majors = ref<Major[]>([])
const selectedCourse = ref<Course | null>(null)
const selectedCurriculum = ref<Curriculum | null>(null)
const selectedMajor = ref<Major | null>(null)
const results = ref<SimilarityCheckResult[]>([])
const pickerOpen = ref(false)
const searching = ref(false)
const checking = ref(false)
const checked = ref(false)
const error = ref('')
let searchTimer: ReturnType<typeof setTimeout> | undefined

const selected = computed(() => {
  if (entityType.value === 'course') return selectedCourse.value
  if (entityType.value === 'curriculum') return selectedCurriculum.value
  return selectedMajor.value
})

const searchLabel = computed(() => {
  if (entityType.value === 'course') return 'ค้นหารหัส / ชื่อรายวิชา / ปีรายวิชา'
  if (entityType.value === 'curriculum') return 'ค้นหารหัส / ชื่อหลักสูตร / ปีหลักสูตร'
  return 'ค้นหาชื่อสาขา / หลักสูตร / ปีหลักสูตร'
})

const searchPlaceholder = computed(() => {
  if (entityType.value === 'course') return 'ค้นหารายวิชา'
  if (entityType.value === 'curriculum') return 'ค้นหาหลักสูตร'
  return 'ค้นหาสาขาวิชา'
})

const courseLabel = (course: Course) => {
  const code = course.courseCode?.trim() || `#${course.courseId}`
  const year = course.courseYear ? ` (ปี ${course.courseYear})` : ''
  return `${code} - ${course.courseNameTh}${year}`
}

const curriculumLabel = (curriculum: Curriculum) =>
  `${curriculum.curriculumCode} - ${curriculum.curriculumNameTh} (พ.ศ. ${curriculum.curriculumYear})`

const majorLabel = (major: Major) => {
  const curriculum = major.curriculumCode?.trim()
    ? `${major.curriculumCode} - ${major.curriculumNameTh}`
    : major.curriculumNameTh
  const year = major.curriculumYear ? ` (พ.ศ. ${major.curriculumYear})` : ''
  return `${major.majorNameTh} — ${curriculum}${year}`
}

const currentSelectedLabel = () => {
  if (entityType.value === 'course' && selectedCourse.value) return courseLabel(selectedCourse.value)
  if (entityType.value === 'curriculum' && selectedCurriculum.value) return curriculumLabel(selectedCurriculum.value)
  if (entityType.value === 'major' && selectedMajor.value) return majorLabel(selectedMajor.value)
  return ''
}

const apiError = (reason: unknown, fallback: string) =>
  axios.isAxiosError(reason) && typeof reason.response?.data?.message === 'string'
    ? reason.response.data.message
    : fallback

const searchOptions = async () => {
  searching.value = true
  error.value = ''
  try {
    if (entityType.value === 'course') {
      courses.value = (await courseService.getAll({
        search: keyword.value.trim() || null,
        pageIndex: 1,
        pageSize: 20,
      })).data.data
    } else if (entityType.value === 'curriculum') {
      curriculums.value = (await curriculumService.getAll({
        search: keyword.value.trim() || null,
        pageIndex: 1,
        pageSize: 20,
      })).data.data
    } else {
      majors.value = (await majorService.getAll({
        search: keyword.value.trim() || null,
        pageIndex: 1,
        pageSize: 20,
      })).data.data
    }
  } catch (reason) {
    error.value = apiError(reason, 'ค้นหาข้อมูลไม่สำเร็จ')
  } finally {
    searching.value = false
  }
}

watch(keyword, (value) => {
  const label = currentSelectedLabel()

  if (selected.value && value !== label) {
    selectedCourse.value = null
    selectedCurriculum.value = null
    selectedMajor.value = null
    results.value = []
    checked.value = false
    pickerOpen.value = true
  }

  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => void searchOptions(), 400)
})

watch(entityType, () => {
  keyword.value = ''
  selectedCourse.value = null
  selectedCurriculum.value = null
  selectedMajor.value = null
  courses.value = []
  curriculums.value = []
  majors.value = []
  results.value = []
  checked.value = false
  error.value = ''
  pickerOpen.value = false
})

const openPicker = () => {
  pickerOpen.value = true
  void searchOptions()
}

const selectCourse = (course: Course) => {
  selectedCourse.value = course
  selectedCurriculum.value = null
  selectedMajor.value = null
  keyword.value = courseLabel(course)
  pickerOpen.value = false
  results.value = []
  checked.value = false
  void check()
}

const selectCurriculum = (curriculum: Curriculum) => {
  selectedCurriculum.value = curriculum
  selectedCourse.value = null
  selectedMajor.value = null
  keyword.value = curriculumLabel(curriculum)
  pickerOpen.value = false
  results.value = []
  checked.value = false
  void check()
}

const selectMajor = (major: Major) => {
  selectedMajor.value = major
  selectedCourse.value = null
  selectedCurriculum.value = null
  keyword.value = majorLabel(major)
  pickerOpen.value = false
  results.value = []
  checked.value = false
  void check()
}

const clearSelection = () => {
  selectedCourse.value = null
  selectedCurriculum.value = null
  selectedMajor.value = null
  keyword.value = ''
  results.value = []
  checked.value = false
  pickerOpen.value = true
  void searchOptions()
}

const check = async () => {
  if (!selected.value) return
  checking.value = true
  checked.value = false
  error.value = ''

  try {
    if (entityType.value === 'course' && selectedCourse.value) {
      const course = selectedCourse.value
      results.value = (await similarityCheckService.checkCourses({
        entityId: course.courseId,
        code: course.courseCode,
        nameTh: course.courseNameTh,
        nameEn: course.courseNameEn,
        descriptionTh: course.descriptionTh,
        descriptionEn: course.descriptionEn,
        courseYear: course.courseYear,
      })).data
    } else if (entityType.value === 'curriculum' && selectedCurriculum.value) {
      const curriculum = selectedCurriculum.value
      results.value = (await similarityCheckService.checkCurriculums({
        entityId: curriculum.curriculumId,
        code: curriculum.curriculumCode,
        nameTh: curriculum.curriculumNameTh,
        nameEn: curriculum.curriculumNameEn,
        curriculumYear: curriculum.curriculumYear,
      })).data
    } else if (entityType.value === 'major' && selectedMajor.value) {
      const major = selectedMajor.value
      results.value = (await similarityCheckService.checkMajors({
        entityId: major.majorId,
        curriculumId: major.curriculumId,
        nameTh: major.majorNameTh,
        nameEn: major.majorNameEn,
        description: major.description,
        careerDescription: major.careerDescription,
        curriculumYear: major.curriculumYear ?? null,
      })).data
    }

    checked.value = true
  } catch (reason) {
    error.value = apiError(reason, 'ตรวจสอบข้อมูลไม่สำเร็จ')
  } finally {
    checking.value = false
  }
}

const resultYearLabel = computed(() => {
  if (entityType.value === 'course') return 'ปีรายวิชา'
  if (entityType.value === 'curriculum') return 'พ.ศ.'
  return 'พ.ศ.'
})

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<template>
  <section class="page min-w-0 text-slate-900">
    <header>
      <div>
        <h1>ตรวจสอบข้อมูลซ้ำหรือคล้ายคลึง</h1>
        <p>ผลความคล้ายเป็นคำเตือนเพื่อช่วยตรวจสอบ และไม่ปฏิเสธการบันทึกข้อมูล</p>
      </div>
    </header>

    <div class="check-card">
      <label>
        ประเภทข้อมูล
        <select v-model="entityType">
          <option value="course">รายวิชา</option>
          <option value="curriculum">หลักสูตร</option>
          <option value="major">สาขาวิชา</option>
        </select>
      </label>

      <div class="picker">
        <label>
          {{ searchLabel }}
          <div class="picker-control">
            <input
              v-model="keyword"
              type="search"
              autocomplete="off"
              :placeholder="searchPlaceholder"
              @focus="openPicker"
            />
            <button v-if="selected" type="button" @click="clearSelection">เปลี่ยน</button>
          </div>
        </label>

        <div v-if="pickerOpen && !selected" class="picker-results">
          <p v-if="searching" class="empty text-center text-slate-500">กำลังค้นหา...</p>

          <template v-else-if="entityType === 'course'">
            <button v-for="course in courses" :key="course.courseId" type="button" @click="selectCourse(course)">
              <strong>{{ courseLabel(course) }}</strong>
              <small v-if="course.courseNameEn">{{ course.courseNameEn }}</small>
            </button>
            <p v-if="!courses.length" class="empty text-center text-slate-500">ไม่พบรายวิชา</p>
          </template>

          <template v-else-if="entityType === 'curriculum'">
            <button v-for="curriculum in curriculums" :key="curriculum.curriculumId" type="button" @click="selectCurriculum(curriculum)">
              <strong>{{ curriculumLabel(curriculum) }}</strong>
              <small v-if="curriculum.curriculumNameEn">{{ curriculum.curriculumNameEn }}</small>
            </button>
            <p v-if="!curriculums.length" class="empty text-center text-slate-500">ไม่พบหลักสูตร</p>
          </template>

          <template v-else>
            <button v-for="major in majors" :key="major.majorId" type="button" @click="selectMajor(major)">
              <strong>{{ major.majorNameTh }}</strong>
              <small v-if="major.majorNameEn">{{ major.majorNameEn }}</small>
              <small>
                {{ major.curriculumCode }} - {{ major.curriculumNameTh }}
                <template v-if="major.curriculumYear"> (พ.ศ. {{ major.curriculumYear }})</template>
              </small>
            </button>
            <p v-if="!majors.length" class="empty text-center text-slate-500">ไม่พบสาขาวิชา</p>
          </template>
        </div>
      </div>

      <div v-if="selectedCourse" class="selected-detail rounded-xl border border-blue-200 bg-blue-50 p-4">
        <strong>{{ courseLabel(selectedCourse) }}</strong>
        <span>{{ selectedCourse.courseNameEn || '-' }}</span>
      </div>

      <div v-else-if="selectedCurriculum" class="selected-detail rounded-xl border border-blue-200 bg-blue-50 p-4">
        <strong>{{ curriculumLabel(selectedCurriculum) }}</strong>
        <span>{{ selectedCurriculum.curriculumNameEn || '-' }}</span>
      </div>

      <div v-else-if="selectedMajor" class="selected-detail rounded-xl border border-blue-200 bg-blue-50 p-4">
        <strong>{{ selectedMajor.majorNameTh }}</strong>
        <span v-if="selectedMajor.majorNameEn">{{ selectedMajor.majorNameEn }}</span>
        <span>
          หลักสูตร {{ selectedMajor.curriculumCode }} - {{ selectedMajor.curriculumNameTh }}
          <template v-if="selectedMajor.curriculumYear"> (พ.ศ. {{ selectedMajor.curriculumYear }})</template>
        </span>
      </div>

      <p v-if="checking" class="checking-status">กำลังตรวจสอบ...</p>
    </div>

    <p v-if="error" class="message error rounded-lg px-3.5 py-3 text-red-700">{{ error }}</p>

    <section v-if="checked" class="results-card">
      <h2>ผลการตรวจสอบ</h2>
      <p v-if="!results.length" class="empty text-center text-slate-500">ไม่พบข้อมูลใกล้เคียง</p>

      <div v-else class="results">
        <article v-for="result in results" :key="result.entityId" class="result-item">
          <div class="result-heading">
            <div>
              <strong v-if="entityType !== 'major'">
                {{ result.code || `#${result.entityId}` }} - {{ result.nameTh }}
              </strong>
              <strong v-else>{{ result.nameTh }}</strong>

              <small v-if="result.nameEn">{{ result.nameEn }}</small>

              <small v-if="entityType === 'major' && (result.contextCode || result.contextName)">
                หลักสูตร {{ result.contextCode || '-' }} - {{ result.contextName || '-' }}
              </small>

              <small>{{ resultYearLabel }} {{ result.year || '-' }}</small>
            </div>

            <span class="badge" :class="result.matchType.toLowerCase()">
              {{ result.matchType === 'EXACT' ? 'ซ้ำ' : 'คล้าย' }}
            </span>
          </div>

          <div class="scores">
            <span v-if="entityType !== 'major'">
              รหัส: {{ result.codeMatch ? 'ตรงกัน' : `${result.codeSimilarity}%` }}
            </span>
            <span>ชื่อ: {{ result.nameSimilarity }}%</span>
            <span v-if="result.descriptionSimilarity !== null">คำอธิบาย: {{ result.descriptionSimilarity }}%</span>
          </div>
        </article>
      </div>
    </section>
  </section>
</template>

<style scoped>
.page { display: grid; gap: 18px; }
.page h1, .page h2, .page p { margin: 0; }
header p { margin-top: 6px; color: #64748b; }
.check-card, .results-card { display: grid; gap: 14px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 14px; background: #fff; }
.check-card > label, .picker label { display: grid; gap: 6px; font-weight: 700; }
.check-card select, .check-card input { box-sizing: border-box; width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 9px; font: inherit; }
.picker { position: relative; }
.picker-control { display: flex; gap: 8px; }
.picker-results { position: absolute; z-index: 20; top: calc(100% + 6px); width: 100%; max-height: 320px; overflow: auto; padding: 6px; border: 1px solid #cbd5e1; border-radius: 10px; background: #fff; box-shadow: 0 12px 28px rgba(15, 23, 42, 0.12); }
.picker-results button { display: grid; width: 100%; gap: 3px; padding: 10px; border: 0; border-radius: 8px; background: transparent; text-align: left; }
.picker-results button:hover { background: #eff6ff; }
.picker-results small, .selected-detail span, .result-item small { color: #64748b; }
.selected-detail { display: grid; gap: 4px; padding: 12px; border-radius: 9px; background: #f8fafc; }
.page button { padding: 9px 14px; border: 0; border-radius: 8px; cursor: pointer; font-weight: 700; }
.page button:disabled { cursor: not-allowed; opacity: .55; }
.message { padding: 12px; border-radius: 9px; }
.error { background: #fef2f2; color: #b91c1c; }
.results { display: grid; gap: 12px; }
.result-item { display: grid; gap: 12px; padding: 15px; border: 1px solid #e2e8f0; border-radius: 11px; }
.result-heading { display: flex; justify-content: space-between; gap: 14px; }
.result-heading > div { display: grid; gap: 4px; }
.badge { align-self: start; padding: 5px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; }
.badge.exact { background: #fee2e2; color: #b91c1c; }
.badge.similar { background: #ffedd5; color: #9a3412; }
.scores { display: flex; flex-wrap: wrap; gap: 8px; }
.scores span { padding: 6px 9px; border-radius: 7px; background: #f1f5f9; color: #334155; }
.checking-status { margin: 0; color: #64748b; font-size: 15px; font-weight: 600; }
.empty { padding: 14px; color: #64748b; text-align: center; }
</style>

<style scoped>
.page{display:grid;gap:18px}.page h1,.page h2,.page p{margin:0}header p{margin-top:6px;color:#64748b}.check-card,.results-card{display:grid;gap:14px;padding:20px;border:1px solid #e2e8f0;border-radius:14px;background:#fff}.check-card>label,.picker label{display:grid;gap:6px;font-weight:700}.check-card select,.check-card input{box-sizing:border-box;width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:9px;font:inherit}.picker{position:relative}.picker-control{display:flex;gap:8px}.picker-results{position:absolute;z-index:20;top:calc(100% + 6px);width:100%;max-height:320px;overflow:auto;padding:6px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;box-shadow:0 12px 28px #0f172a1f}.picker-results button{display:grid;width:100%;gap:3px;padding:10px;border:0;border-radius:8px;background:transparent;text-align:left}.picker-results button:hover{background:#eff6ff}.picker-results small,.selected-detail span,.result-item small{color:#64748b}.selected-detail{display:grid;gap:4px;padding:12px;border-radius:9px;background:#f8fafc}.primary{justify-self:start;background:#2563eb;color:#fff}.page button{padding:9px 14px;border:0;border-radius:8px;cursor:pointer;font-weight:700}.page button:disabled{cursor:not-allowed;opacity:.55}.message{padding:12px;border-radius:9px}.error{background:#fef2f2;color:#b91c1c}.results{display:grid;gap:12px}.result-item{display:grid;gap:12px;padding:15px;border:1px solid #e2e8f0;border-radius:11px}.result-heading{display:flex;justify-content:space-between;gap:14px}.result-heading>div{display:grid;gap:4px}.badge{align-self:start;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:700}.badge.exact{background:#fee2e2;color:#b91c1c}.badge.similar{background:#ffedd5;color:#9a3412}.scores{display:flex;flex-wrap:wrap;gap:8px}.scores span{padding:6px 9px;border-radius:7px;background:#f1f5f9;color:#334155}.checking-status{margin:0;color:#64748b;font-size:14px;font-weight:600}.empty{padding:14px;color:#64748b;text-align:center}@media(max-width:640px){.result-heading,.picker-control{flex-direction:column}.primary{justify-self:stretch}}
</style>
