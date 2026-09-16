<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import axios from 'axios'
import { courseService } from '@/services/courseService'
import { curriculumService } from '@/services/curriculumService'
import { similarityCheckService } from '@/services/similarityCheckService'
import type { Course } from '@/models/course'
import type { Curriculum } from '@/models/curriculum'
import type { SimilarityCheckResult } from '@/models/similarity-check'

type EntityType = 'course' | 'curriculum'

const entityType = ref<EntityType>('course')
const keyword = ref('')
const courses = ref<Course[]>([])
const curriculums = ref<Curriculum[]>([])
const selectedCourse = ref<Course | null>(null)
const selectedCurriculum = ref<Curriculum | null>(null)
const results = ref<SimilarityCheckResult[]>([])
const pickerOpen = ref(false)
const searching = ref(false)
const checking = ref(false)
const checked = ref(false)
const error = ref('')
let searchTimer: ReturnType<typeof setTimeout> | undefined

const selected = computed(() =>
  entityType.value === 'course' ? selectedCourse.value : selectedCurriculum.value,
)

const courseLabel = (course: Course) => {
  const code = course.courseCode?.trim() || `#${course.courseId}`
  const year = course.courseYear ? ` (ปี ${course.courseYear})` : ''
  return `${code} - ${course.courseNameTh}${year}`
}

const curriculumLabel = (curriculum: Curriculum) =>
  `${curriculum.curriculumCode} - ${curriculum.curriculumNameTh} (พ.ศ. ${curriculum.curriculumYear})`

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
    } else {
      curriculums.value = (await curriculumService.getAll({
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

watch(keyword, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => void searchOptions(), 400)
})

watch(entityType, () => {
  keyword.value = ''
  selectedCourse.value = null
  selectedCurriculum.value = null
  courses.value = []
  curriculums.value = []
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
  keyword.value = courseLabel(course)
  pickerOpen.value = false
  results.value = []
  checked.value = false
}

const selectCurriculum = (curriculum: Curriculum) => {
  selectedCurriculum.value = curriculum
  selectedCourse.value = null
  keyword.value = curriculumLabel(curriculum)
  pickerOpen.value = false
  results.value = []
  checked.value = false
}

const clearSelection = () => {
  selectedCourse.value = null
  selectedCurriculum.value = null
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
    } else if (selectedCurriculum.value) {
      const curriculum = selectedCurriculum.value
      results.value = (await similarityCheckService.checkCurriculums({
        entityId: curriculum.curriculumId,
        code: curriculum.curriculumCode,
        nameTh: curriculum.curriculumNameTh,
        nameEn: curriculum.curriculumNameEn,
        curriculumYear: curriculum.curriculumYear,
      })).data
    }
    checked.value = true
  } catch (reason) {
    error.value = apiError(reason, 'ตรวจสอบข้อมูลไม่สำเร็จ')
  } finally {
    checking.value = false
  }
}

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<template>
  <section class="page">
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
        </select>
      </label>

      <div class="picker">
        <label>
          {{ entityType === 'course' ? 'ค้นหารหัส / ชื่อรายวิชา / ปีรายวิชา' : 'ค้นหารหัส / ชื่อหลักสูตร / ปีหลักสูตร' }}
          <div class="picker-control">
            <input
              v-model="keyword"
              type="search"
              autocomplete="off"
              :readonly="!!selected"
              :placeholder="entityType === 'course' ? 'ค้นหารายวิชา' : 'ค้นหาหลักสูตร'"
              @focus="openPicker"
            />
            <button v-if="selected" type="button" @click="clearSelection">เปลี่ยน</button>
          </div>
        </label>

        <div v-if="pickerOpen && !selected" class="picker-results">
          <p v-if="searching" class="empty">กำลังค้นหา...</p>
          <template v-else-if="entityType === 'course'">
            <button v-for="course in courses" :key="course.courseId" type="button" @click="selectCourse(course)">
              <strong>{{ courseLabel(course) }}</strong>
              <small v-if="course.courseNameEn">{{ course.courseNameEn }}</small>
            </button>
            <p v-if="!courses.length" class="empty">ไม่พบรายวิชา</p>
          </template>
          <template v-else>
            <button v-for="curriculum in curriculums" :key="curriculum.curriculumId" type="button" @click="selectCurriculum(curriculum)">
              <strong>{{ curriculumLabel(curriculum) }}</strong>
              <small v-if="curriculum.curriculumNameEn">{{ curriculum.curriculumNameEn }}</small>
            </button>
            <p v-if="!curriculums.length" class="empty">ไม่พบหลักสูตร</p>
          </template>
        </div>
      </div>

      <div v-if="selectedCourse" class="selected-detail">
        <strong>{{ courseLabel(selectedCourse) }}</strong>
        <span>{{ selectedCourse.courseNameEn || '-' }}</span>
      </div>
      <div v-else-if="selectedCurriculum" class="selected-detail">
        <strong>{{ curriculumLabel(selectedCurriculum) }}</strong>
        <span>{{ selectedCurriculum.curriculumNameEn || '-' }}</span>
      </div>

      <button class="primary" type="button" :disabled="!selected || checking" @click="check">
        {{ checking ? 'กำลังตรวจสอบ...' : 'ตรวจสอบ' }}
      </button>
    </div>

    <p v-if="error" class="message error">{{ error }}</p>

    <section v-if="checked" class="results-card">
      <h2>ผลการตรวจสอบ</h2>
      <p v-if="!results.length" class="empty">ไม่พบข้อมูลใกล้เคียง</p>
      <div v-else class="results">
        <article v-for="result in results" :key="result.entityId" class="result-item">
          <div class="result-heading">
            <div>
              <strong>{{ result.code || `#${result.entityId}` }} - {{ result.nameTh }}</strong>
              <small v-if="result.nameEn">{{ result.nameEn }}</small>
              <small>{{ entityType === 'course' ? 'ปีรายวิชา' : 'พ.ศ.' }} {{ result.year || '-' }}</small>
            </div>
            <span class="badge" :class="result.matchType.toLowerCase()">
              {{ result.matchType === 'EXACT' ? 'ซ้ำ' : 'คล้าย' }}
            </span>
          </div>
          <div class="scores">
            <span>รหัส: {{ result.codeMatch ? 'ตรงกัน' : `${result.codeSimilarity}%` }}</span>
            <span>ชื่อ: {{ result.nameSimilarity }}%</span>
            <span v-if="result.descriptionSimilarity !== null">คำอธิบาย: {{ result.descriptionSimilarity }}%</span>
          </div>
        </article>
      </div>
    </section>
  </section>
</template>

<style scoped>
.page{display:grid;gap:18px}.page h1,.page h2,.page p{margin:0}header p{margin-top:6px;color:#64748b}.check-card,.results-card{display:grid;gap:14px;padding:20px;border:1px solid #e2e8f0;border-radius:14px;background:#fff}.check-card>label,.picker label{display:grid;gap:6px;font-weight:700}.check-card select,.check-card input{box-sizing:border-box;width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:9px;font:inherit}.picker{position:relative}.picker-control{display:flex;gap:8px}.picker-results{position:absolute;z-index:20;top:calc(100% + 6px);width:100%;max-height:320px;overflow:auto;padding:6px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;box-shadow:0 12px 28px #0f172a1f}.picker-results button{display:grid;width:100%;gap:3px;padding:10px;border:0;border-radius:8px;background:transparent;text-align:left}.picker-results button:hover{background:#eff6ff}.picker-results small,.selected-detail span,.result-item small{color:#64748b}.selected-detail{display:grid;gap:4px;padding:12px;border-radius:9px;background:#f8fafc}.primary{justify-self:start;background:#2563eb;color:#fff}.page button{padding:9px 14px;border:0;border-radius:8px;cursor:pointer;font-weight:700}.page button:disabled{cursor:not-allowed;opacity:.55}.message{padding:12px;border-radius:9px}.error{background:#fef2f2;color:#b91c1c}.results{display:grid;gap:12px}.result-item{display:grid;gap:12px;padding:15px;border:1px solid #e2e8f0;border-radius:11px}.result-heading{display:flex;justify-content:space-between;gap:14px}.result-heading>div{display:grid;gap:4px}.badge{align-self:start;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:800}.badge.exact{background:#fee2e2;color:#b91c1c}.badge.similar{background:#ffedd5;color:#9a3412}.scores{display:flex;flex-wrap:wrap;gap:8px}.scores span{padding:6px 9px;border-radius:7px;background:#f1f5f9;color:#334155}.empty{padding:14px;color:#64748b;text-align:center}@media(max-width:640px){.result-heading,.picker-control{flex-direction:column}.primary{justify-self:stretch}}
</style>
