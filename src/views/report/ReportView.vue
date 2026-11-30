<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import type { PagedResult } from '@/models/common'
import type { Curriculum } from '@/models/curriculum'
import type { Major } from '@/models/major'
import type { Course } from '@/models/course'
import type { CurriculumTransfer } from '@/models/curriculum-transfer'
import type { CourseTransfer } from '@/models/course-transfer'
import type { ShortCourseTransfer } from '@/models/short-course-transfer'
import type { CourseCodeRequest } from '@/models/course-code-request'
import { curriculumService } from '@/services/curriculumService'
import { majorService } from '@/services/majorService'
import { courseService } from '@/services/courseService'
import { curriculumTransferService } from '@/services/curriculumTransferService'
import { courseTransferService } from '@/services/courseTransferService'
import { shortCourseTransferService } from '@/services/shortCourseTransferService'
import { courseCodeRequestService } from '@/services/courseCodeRequestService'
import { DEGREE_LEVELS, degreeLevelLabel } from '@/constants/appConstants'
import type { DegreeLevel } from '@/models/curriculum'

const REPORT_PAGE_SIZE = 100

type ReportType =
  'curriculum' | 'course' | 'course-transfer' | 'short-course' | 'credit-bank' | 'course-usage'

interface CurriculumReportRow {
  curriculum: Curriculum
  major: Major | null
}

interface CourseTransferReportRow {
  transfer: CourseTransfer
  context: CurriculumTransfer | null
  oldMajor: Major | null
  newMajor: Major | null
  oldCurriculum: Curriculum | null
  newCurriculum: Curriculum | null
  oldCourse: Course | null
  newCourse: Course | null
}

const reportTypes: Array<{ value: ReportType; label: string; description: string }> = [
  { value: 'curriculum', label: 'รายงานหลักสูตร', description: 'ข้อมูลหลักสูตรและสาขาวิชา' },
  {
    value: 'course',
    label: 'รายงานรายวิชา',
    description: 'รายวิชาปกติ ปีรายวิชา หน่วยกิต และเจ้าของรายวิชา',
  },
  {
    value: 'course-transfer',
    label: 'รายงานเทียบรายวิชาเก่า-ใหม่',
    description: 'ผลการจับคู่รายวิชาระหว่างหลักสูตรเก่าและใหม่',
  },
  {
    value: 'short-course',
    label: 'รายงานหลักสูตรระยะสั้น',
    description: 'ข้อมูล CourseType = 1 และจำนวนชั่วโมง',
  },
  {
    value: 'credit-bank',
    label: 'รายงานคลังหน่วยกิตหลักสูตรระยะสั้น',
    description: 'รายวิชาที่สามารถเทียบได้และหน่วยกิตที่เทียบได้',
  },
  {
    value: 'course-usage',
    label: 'รายงานการนำรายวิชาไปใช้',
    description: 'หน่วยงานที่นำรายวิชาไปใช้ พร้อมแหล่งที่มาและวันที่',
  },
]

const reportType = ref<ReportType>('curriculum')
type PrintCodePrefixMode = 'none' | 'c' | 'custom'
const printCodePrefixMode = ref<PrintCodePrefixMode>('c')
const customPrintCodePrefix = ref('')

const printCodePrefix = computed(() => {
  if (printCodePrefixMode.value === 'none') return ''
  if (printCodePrefixMode.value === 'c') return 'C'
  return customPrintCodePrefix.value.trim()
})

const formatPrintCourseCode = (courseCode: string | null | undefined) =>
  courseCode ? `${printCodePrefix.value}${courseCode}` : '-'

const loading = ref(false)
const errorMessage = ref('')
const infoMessage = ref('')
const reportSection = ref<HTMLElement | null>(null)

const curriculums = ref<Curriculum[]>([])
const majors = ref<Major[]>([])
const courses = ref<Course[]>([])
const curriculumTransfers = ref<CurriculumTransfer[]>([])
const courseTransfers = ref<CourseTransfer[]>([])
const shortCourseTransfers = ref<ShortCourseTransfer[]>([])
const courseUsage = ref<CourseCodeRequest[]>([])

const loaded = reactive<Record<ReportType, boolean>>({
  curriculum: false,
  course: false,
  'course-transfer': false,
  'short-course': false,
  'credit-bank': false,
  'course-usage': false,
})

const filters = reactive({
  search: '',
  status: '',
  curriculumYear: null as number | null,
  degreeLevel: null as DegreeLevel | null,
  curriculumId: null as number | null,
  majorId: null as number | null,
  courseYear: null as number | null,
  ownerMajorId: null as number | null,
  oldCurriculumId: null as number | null,
  oldMajorId: null as number | null,
  newCurriculumId: null as number | null,
  newMajorId: null as number | null,
  sourceCourseId: null as number | null,
  targetCourseId: null as number | null,
  requesterUnit: '',
  dateFrom: '',
  dateTo: '',
})

const normalize = (value: unknown) =>
  String(value ?? '')
    .trim()
    .toLocaleLowerCase('th')
const includesSearch = (values: unknown[], keyword: string) =>
  !keyword ||
  normalize(values.filter((value) => value !== null && value !== undefined).join(' ')).includes(
    keyword,
  )

const loadAllPages = async <T,>(
  loader: (pageIndex: number, pageSize: number) => Promise<{ data: PagedResult<T> }>,
): Promise<T[]> => {
  const result: T[] = []
  let pageIndex = 1

  while (true) {
    const response = await loader(pageIndex, REPORT_PAGE_SIZE)
    const page = response.data
    result.push(...page.data)

    if (result.length >= page.totalCount || page.data.length < REPORT_PAGE_SIZE) break
    pageIndex += 1
  }

  return result
}

const ensureCurriculums = async () => {
  if (curriculums.value.length) return
  curriculums.value = await loadAllPages((pageIndex, pageSize) =>
    curriculumService.getAll({ pageIndex, pageSize }),
  )
}

const ensureMajors = async () => {
  if (majors.value.length) return
  majors.value = await loadAllPages((pageIndex, pageSize) =>
    majorService.getAll({ pageIndex, pageSize }),
  )
}

const ensureCourses = async () => {
  if (courses.value.length) return
  courses.value = await loadAllPages((pageIndex, pageSize) =>
    courseService.getAll({ pageIndex, pageSize }),
  )
}

const ensureCurriculumTransfers = async () => {
  if (curriculumTransfers.value.length) return
  curriculumTransfers.value = await loadAllPages((pageIndex, pageSize) =>
    curriculumTransferService.getAll({ pageIndex, pageSize }),
  )
}

const ensureCourseTransfers = async () => {
  if (courseTransfers.value.length) return
  courseTransfers.value = await loadAllPages((pageIndex, pageSize) =>
    courseTransferService.getAll({ pageIndex, pageSize }),
  )
}

const ensureShortCourseTransfers = async () => {
  if (shortCourseTransfers.value.length) return
  shortCourseTransfers.value = await loadAllPages((pageIndex, pageSize) =>
    shortCourseTransferService.getAll({ pageIndex, pageSize }),
  )
}

const ensureCourseUsage = async () => {
  if (courseUsage.value.length) return
  courseUsage.value = await loadAllPages((pageIndex, pageSize) =>
    courseCodeRequestService.getAll({ pageIndex, pageSize }),
  )
}

const loadReportData = async (type: ReportType) => {
  if (loaded[type]) return

  loading.value = true
  errorMessage.value = ''
  try {
    if (type === 'curriculum') {
      await Promise.all([ensureCurriculums(), ensureMajors()])
    } else if (type === 'course') {
      await Promise.all([ensureCourses(), ensureMajors()])
    } else if (type === 'course-transfer') {
      await Promise.all([
        ensureCurriculums(),
        ensureMajors(),
        ensureCourses(),
        ensureCurriculumTransfers(),
        ensureCourseTransfers(),
      ])
    } else if (type === 'short-course') {
      await ensureCourses()
    } else if (type === 'credit-bank') {
      await Promise.all([ensureCourses(), ensureShortCourseTransfers()])
    } else if (type === 'course-usage') {
      await ensureCourseUsage()
    }
    loaded[type] = true
  } catch (error) {
    console.error(error)
    errorMessage.value = 'ไม่สามารถโหลดข้อมูลรายงานได้ กรุณาลองใหม่อีกครั้ง'
  } finally {
    loading.value = false
  }
}

const resetFilters = () => {
  Object.assign(filters, {
    search: '',
    status: '',
    curriculumYear: null,
    degreeLevel: null,
    curriculumId: null,
    majorId: null,
    courseYear: null,
    ownerMajorId: null,
    oldCurriculumId: null,
    oldMajorId: null,
    newCurriculumId: null,
    newMajorId: null,
    sourceCourseId: null,
    targetCourseId: null,
    requesterUnit: '',
    dateFrom: '',
    dateTo: '',
  })
  infoMessage.value = ''
}

watch(reportType, async (value) => {
  resetFilters()
  await loadReportData(value)
})

const curriculumMap = computed(
  () => new Map(curriculums.value.map((item) => [item.curriculumId, item])),
)
const majorMap = computed(() => new Map(majors.value.map((item) => [item.majorId, item])))
const courseMap = computed(() => new Map(courses.value.map((item) => [item.courseId, item])))
const curriculumTransferMap = computed(
  () => new Map(curriculumTransfers.value.map((item) => [item.curriculumTransferId, item])),
)

const curriculumYears = computed(() =>
  [
    ...new Set(
      curriculums.value.map((item) => Number(item.curriculumYear)).filter((year) => year > 0),
    ),
  ].sort((a, b) => b - a),
)

const courseYears = computed(() =>
  [
    ...new Set(
      courses.value.map((item) => item.courseYear).filter((year): year is number => year !== null),
    ),
  ].sort((a, b) => b - a),
)

const oldMajors = computed(() =>
  filters.oldCurriculumId
    ? majors.value.filter((item) => item.curriculumId === filters.oldCurriculumId)
    : majors.value,
)
const newMajors = computed(() =>
  filters.newCurriculumId
    ? majors.value.filter((item) => item.curriculumId === filters.newCurriculumId)
    : majors.value,
)

watch(
  () => filters.oldCurriculumId,
  () => {
    if (filters.oldMajorId && !oldMajors.value.some((item) => item.majorId === filters.oldMajorId))
      filters.oldMajorId = null
  },
)
watch(
  () => filters.newCurriculumId,
  () => {
    if (filters.newMajorId && !newMajors.value.some((item) => item.majorId === filters.newMajorId))
      filters.newMajorId = null
  },
)
watch(
  () => filters.curriculumId,
  () => {
    if (
      filters.majorId &&
      majors.value.find((item) => item.majorId === filters.majorId)?.curriculumId !==
        filters.curriculumId
    )
      filters.majorId = null
  },
)

const curriculumFilterMajors = computed(() =>
  filters.curriculumId
    ? majors.value.filter((item) => item.curriculumId === filters.curriculumId)
    : majors.value,
)

const curriculumRows = computed<CurriculumReportRow[]>(() => {
  const keyword = normalize(filters.search)
  const rows: CurriculumReportRow[] = []

  for (const curriculum of curriculums.value) {
    const curriculumMajors = majors.value.filter(
      (major) => major.curriculumId === curriculum.curriculumId,
    )
    if (curriculumMajors.length) {
      for (const major of curriculumMajors) rows.push({ curriculum, major })
    } else {
      rows.push({ curriculum, major: null })
    }
  }

  return rows
    .filter(
      ({ curriculum, major }) =>
        (!filters.status || curriculum.status === filters.status) &&
        (!filters.curriculumYear || curriculum.curriculumYear === filters.curriculumYear) &&
        (!filters.degreeLevel || curriculum.degreeLevel === filters.degreeLevel) &&
        (!filters.curriculumId || curriculum.curriculumId === filters.curriculumId) &&
        (!filters.majorId || major?.majorId === filters.majorId) &&
        includesSearch(
          [
            curriculum.curriculumCode,
            curriculum.curriculumNameTh,
            curriculum.curriculumNameEn,
            curriculum.curriculumYear,
            degreeLevelLabel(curriculum.degreeLevel),
            major?.majorNameTh,
            major?.majorNameEn,
          ],
          keyword,
        ),
    )
    .sort(
      (a, b) =>
        b.curriculum.curriculumYear - a.curriculum.curriculumYear ||
        a.curriculum.curriculumCode.localeCompare(b.curriculum.curriculumCode, 'th') ||
        (a.major?.sortOrder ?? 9999) - (b.major?.sortOrder ?? 9999),
    )
})

const normalCourses = computed(() => courses.value.filter((course) => course.courseType === 0))
const shortCourses = computed(() => courses.value.filter((course) => course.courseType === 1))

const courseRows = computed(() => {
  const keyword = normalize(filters.search)
  return normalCourses.value
    .filter(
      (course) =>
        (!filters.status || course.status === filters.status) &&
        (!filters.courseYear || course.courseYear === filters.courseYear) &&
        (!filters.ownerMajorId || course.ownerMajorId === filters.ownerMajorId) &&
        includesSearch(
          [
            course.courseCode,
            course.courseNameTh,
            course.courseNameEn,
            course.courseYear,
            course.ownerMajorNameTh,
          ],
          keyword,
        ),
    )
    .sort(
      (a, b) =>
        (a.courseCode ?? '').localeCompare(b.courseCode ?? '', 'th') ||
        (b.courseYear ?? 0) - (a.courseYear ?? 0),
    )
})

const courseTransferRows = computed<CourseTransferReportRow[]>(() => {
  const keyword = normalize(filters.search)
  return courseTransfers.value
    .map((transfer) => {
      const context = curriculumTransferMap.value.get(transfer.curriculumTransferId) ?? null
      const oldMajor = context ? (majorMap.value.get(context.oldMajorId) ?? null) : null
      const newMajor = context ? (majorMap.value.get(context.newMajorId) ?? null) : null
      const oldCurriculum = oldMajor
        ? (curriculumMap.value.get(oldMajor.curriculumId) ?? null)
        : null
      const newCurriculum = newMajor
        ? (curriculumMap.value.get(newMajor.curriculumId) ?? null)
        : null
      return {
        transfer,
        context,
        oldMajor,
        newMajor,
        oldCurriculum,
        newCurriculum,
        oldCourse: courseMap.value.get(transfer.oldCourseId) ?? null,
        newCourse: courseMap.value.get(transfer.newCourseId) ?? null,
      }
    })
    .filter(
      (row) =>
        (!filters.status || row.transfer.status === filters.status) &&
        (!filters.oldCurriculumId || row.oldCurriculum?.curriculumId === filters.oldCurriculumId) &&
        (!filters.oldMajorId || row.oldMajor?.majorId === filters.oldMajorId) &&
        (!filters.newCurriculumId || row.newCurriculum?.curriculumId === filters.newCurriculumId) &&
        (!filters.newMajorId || row.newMajor?.majorId === filters.newMajorId) &&
        includesSearch(
          [
            row.oldCurriculum?.curriculumNameTh,
            row.oldCurriculum?.curriculumYear,
            row.oldMajor?.majorNameTh,
            row.oldCourse?.courseCode,
            row.oldCourse?.courseNameTh,
            row.oldCourse?.courseYear,
            row.newCurriculum?.curriculumNameTh,
            row.newCurriculum?.curriculumYear,
            row.newMajor?.majorNameTh,
            row.newCourse?.courseCode,
            row.newCourse?.courseNameTh,
            row.newCourse?.courseYear,
          ],
          keyword,
        ),
    )
    .sort(
      (a, b) =>
        (a.oldCourse?.courseCode ?? '').localeCompare(b.oldCourse?.courseCode ?? '', 'th') ||
        (a.newCourse?.courseCode ?? '').localeCompare(b.newCourse?.courseCode ?? '', 'th'),
    )
})

const shortCourseRows = computed(() => {
  const keyword = normalize(filters.search)
  return shortCourses.value
    .filter(
      (course) =>
        (!filters.status || course.status === filters.status) &&
        (!filters.courseYear || course.courseYear === filters.courseYear) &&
        includesSearch(
          [course.courseCode, course.courseNameTh, course.courseNameEn, course.courseYear],
          keyword,
        ),
    )
    .sort(
      (a, b) =>
        (a.courseCode ?? '').localeCompare(b.courseCode ?? '', 'th') ||
        a.courseNameTh.localeCompare(b.courseNameTh, 'th'),
    )
})

const creditBankRows = computed(() => {
  const keyword = normalize(filters.search)
  return shortCourseTransfers.value
    .filter(
      (row) =>
        (!filters.status || row.status === filters.status) &&
        (!filters.sourceCourseId || row.sourceCourseId === filters.sourceCourseId) &&
        (!filters.targetCourseId || row.targetCourseId === filters.targetCourseId) &&
        includesSearch(
          [
            row.sourceCourseCode,
            row.sourceCourseNameTh,
            row.sourceCourseNameEn,
            row.targetCourseCode,
            row.targetCourseNameTh,
            row.targetCourseNameEn,
          ],
          keyword,
        ),
    )
    .sort(
      (a, b) =>
        a.sourceCourseNameTh.localeCompare(b.sourceCourseNameTh, 'th') ||
        (a.targetCourseCode ?? '').localeCompare(b.targetCourseCode ?? '', 'th'),
    )
})

const requesterUnits = computed(() =>
  [
    ...new Set(
      courseUsage.value
        .map((item) => item.requesterUnit?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ].sort((a, b) => a.localeCompare(b, 'th')),
)

const usageRows = computed(() => {
  const keyword = normalize(filters.search)
  const unit = normalize(filters.requesterUnit)
  const from = filters.dateFrom ? new Date(`${filters.dateFrom}T00:00:00`) : null
  const to = filters.dateTo ? new Date(`${filters.dateTo}T23:59:59`) : null

  return courseUsage.value
    .filter((item) => {
      const date = item.requestDate ? new Date(item.requestDate) : null
      return (
        (!filters.status || item.status === filters.status) &&
        (!unit || normalize(item.requesterUnit).includes(unit)) &&
        (!from || (date !== null && date >= from)) &&
        (!to || (date !== null && date <= to)) &&
        includesSearch(
          [item.courseCode, item.courseNameTh, item.requesterUnit, item.sourceDetail, item.remark],
          keyword,
        )
      )
    })
    .sort((a, b) => (b.requestDate ?? '').localeCompare(a.requestDate ?? ''))
})

const activeReport = computed(
  () => reportTypes.find((item) => item.value === reportType.value) ?? reportTypes[0]!,
)
const reportTitle = computed(() => activeReport.value.label)
const generatedAt = computed(() =>
  new Date().toLocaleString('th-TH', { dateStyle: 'long', timeStyle: 'short' }),
)

const visibleCount = computed(() => {
  switch (reportType.value) {
    case 'curriculum':
      return curriculumRows.value.length
    case 'course':
      return courseRows.value.length
    case 'course-transfer':
      return courseTransferRows.value.length
    case 'short-course':
      return shortCourseRows.value.length
    case 'credit-bank':
      return creditBankRows.value.length
    case 'course-usage':
      return usageRows.value.length
  }
})

const creditBankTotalCredits = computed(() =>
  creditBankRows.value.reduce((sum, item) => sum + Number(item.transferCredits ?? 0), 0),
)
const creditBankSourceCount = computed(
  () => new Set(creditBankRows.value.map((item) => item.sourceCourseId)).size,
)

const totalShortCourseHours = (course: Course) =>
  Number(course.lectureHours ?? 0) +
  Number(course.practiceHours ?? 0) +
  Number(course.selfStudyHours ?? 0)

const formatDate = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleDateString('th-TH', { dateStyle: 'medium' }) : '-'

const curriculumLabel = (item: Curriculum | null) =>
  item ? `${item.curriculumNameTh} (พ.ศ. ${item.curriculumYear})` : '-'

const previewReport = async () => {
  await nextTick()
  reportSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const printReport = async (pdfMode = false) => {
  infoMessage.value = pdfMode
    ? 'ในหน้าต่างพิมพ์ ให้เลือกปลายทาง “Save as PDF” เพื่อบันทึกเป็นไฟล์ PDF'
    : ''
  const oldTitle = document.title
  document.title = `${reportTitle.value}_${new Date().toISOString().slice(0, 10)}`
  await nextTick()
  window.print()
  document.title = oldTitle
}

onMounted(() => loadReportData(reportType.value))
</script>

<template>
  <section class="report-page">
    <header class="page-header no-print mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="eyebrow">7.2.5 ระบบรายงานข้อมูล</p>
        <h1>รายงาน</h1>
        <p>กรองข้อมูล ตรวจตัวอย่าง และพิมพ์หรือบันทึกเป็น PDF จากข้อมูลจริงในระบบ</p>
      </div>
    </header>

    <div class="report-selector no-print">
      <button
        v-for="item in reportTypes"
        :key="item.value"
        type="button"
        :class="['report-type-card', `report-${item.value}`, { active: reportType === item.value }]"
        @click="reportType = item.value"
      >
        <strong>{{ item.label }}</strong>
        <span>{{ item.description }}</span>
      </button>
    </div>

    <div class="filters no-print">
      <div class="filter-heading">
        <div>
          <strong>ตัวกรองรายงาน</strong>
          <span>{{ activeReport.description }}</span>
        </div>
        <button
          type="button"
          class="secondary border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          @click="resetFilters"
        >
          ล้างตัวกรอง
        </button>
      </div>

      <div class="filter-grid">
        <label class="wide">
          ค้นหา
          <input
            v-model="filters.search"
            type="search"
            placeholder="ค้นหารหัส ชื่อ หรือข้อความในรายงาน"
          />
        </label>

        <label>
          สถานะ
          <select v-model="filters.status">
            <option value="">ทุกสถานะ</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </label>

        <template v-if="reportType === 'curriculum'">
          <label>
            ปีหลักสูตร
            <select v-model="filters.curriculumYear">
              <option :value="null">ทุกปี</option>
              <option v-for="year in curriculumYears" :key="year" :value="year">{{ year }}</option>
            </select>
          </label>
          <label>
            ระดับหลักสูตร
            <select v-model="filters.degreeLevel">
              <option :value="null">ทุกระดับ</option>
              <option v-for="level in DEGREE_LEVELS" :key="level.value" :value="level.value">
                {{ level.label }}
              </option>
            </select>
          </label>
          <label>
            หลักสูตร
            <select v-model="filters.curriculumId">
              <option :value="null">ทุกหลักสูตร</option>
              <option
                v-for="item in curriculums"
                :key="item.curriculumId"
                :value="item.curriculumId"
              >
                {{ item.curriculumNameTh }} ({{ item.curriculumYear }})
              </option>
            </select>
          </label>
          <label>
            สาขาวิชา
            <select v-model="filters.majorId">
              <option :value="null">ทุกสาขา</option>
              <option
                v-for="item in curriculumFilterMajors"
                :key="item.majorId"
                :value="item.majorId"
              >
                {{ item.majorNameTh }}
              </option>
            </select>
          </label>
        </template>

        <template v-else-if="reportType === 'course'">
          <label>
            ปีรายวิชา
            <select v-model="filters.courseYear">
              <option :value="null">ทุกปี</option>
              <option v-for="year in courseYears" :key="year" :value="year">{{ year }}</option>
            </select>
          </label>
          <label>
            สาขาเจ้าของ
            <select v-model="filters.ownerMajorId">
              <option :value="null">ทุกสาขา</option>
              <option v-for="item in majors" :key="item.majorId" :value="item.majorId">
                {{ item.majorNameTh }}
              </option>
            </select>
          </label>
        </template>

        <template v-else-if="reportType === 'course-transfer'">
          <label>
            หลักสูตรเก่า
            <select v-model="filters.oldCurriculumId">
              <option :value="null">ทุกหลักสูตร</option>
              <option
                v-for="item in curriculums"
                :key="item.curriculumId"
                :value="item.curriculumId"
              >
                {{ item.curriculumNameTh }} ({{ item.curriculumYear }})
              </option>
            </select>
          </label>
          <label>
            สาขาเก่า
            <select v-model="filters.oldMajorId">
              <option :value="null">ทุกสาขา</option>
              <option v-for="item in oldMajors" :key="item.majorId" :value="item.majorId">
                {{ item.majorNameTh }}
              </option>
            </select>
          </label>
          <label>
            หลักสูตรใหม่
            <select v-model="filters.newCurriculumId">
              <option :value="null">ทุกหลักสูตร</option>
              <option
                v-for="item in curriculums"
                :key="item.curriculumId"
                :value="item.curriculumId"
              >
                {{ item.curriculumNameTh }} ({{ item.curriculumYear }})
              </option>
            </select>
          </label>
          <label>
            สาขาใหม่
            <select v-model="filters.newMajorId">
              <option :value="null">ทุกสาขา</option>
              <option v-for="item in newMajors" :key="item.majorId" :value="item.majorId">
                {{ item.majorNameTh }}
              </option>
            </select>
          </label>
        </template>

        <template v-else-if="reportType === 'short-course'">
          <label>
            ปีหลักสูตร/รายวิชาระยะสั้น
            <select v-model="filters.courseYear">
              <option :value="null">ทุกปี</option>
              <option v-for="year in courseYears" :key="year" :value="year">{{ year }}</option>
            </select>
          </label>
        </template>

        <template v-else-if="reportType === 'credit-bank'">
          <label>
            หลักสูตรระยะสั้น
            <select v-model="filters.sourceCourseId">
              <option :value="null">ทั้งหมด</option>
              <option v-for="item in shortCourses" :key="item.courseId" :value="item.courseId">
                {{ item.courseCode || '-' }} - {{ item.courseNameTh }}
              </option>
            </select>
          </label>
          <label>
            รายวิชาที่เทียบได้
            <select v-model="filters.targetCourseId">
              <option :value="null">ทั้งหมด</option>
              <option v-for="item in normalCourses" :key="item.courseId" :value="item.courseId">
                {{ item.courseCode || '-' }} - {{ item.courseNameTh }}
              </option>
            </select>
          </label>
        </template>

        <template v-else-if="reportType === 'course-usage'">
          <label>
            หน่วยงานที่นำไปใช้
            <input
              v-model="filters.requesterUnit"
              list="report-requester-units"
              placeholder="พิมพ์หรือเลือกหน่วยงาน"
            />
            <datalist id="report-requester-units">
              <option v-for="unit in requesterUnits" :key="unit" :value="unit" />
            </datalist>
          </label>
          <label>
            วันที่เริ่มต้น
            <input v-model="filters.dateFrom" type="date" />
          </label>
          <label>
            วันที่สิ้นสุด
            <input v-model="filters.dateTo" type="date" />
          </label>
        </template>
      </div>

      <div class="print-code-setting">
        <div class="print-code-setting__header">
          <div>
            <strong>คำนำหน้ารหัสรายวิชาตอนพิมพ์ / PDF</strong>
            <span>เปลี่ยนเฉพาะรายงาน ไม่แก้รหัสรายวิชาในฐานข้อมูล</span>
          </div>
          <span class="prefix-preview">ตัวอย่าง: {{ formatPrintCourseCode('4121101') }}</span>
        </div>

        <div class="prefix-controls">
          <button
            type="button"
            :class="['prefix-option', { active: printCodePrefixMode === 'none' }]"
            @click="printCodePrefixMode = 'none'"
          >
            ไม่ใส่คำนำหน้า
          </button>
          <button
            type="button"
            :class="['prefix-option', { active: printCodePrefixMode === 'c' }]"
            @click="printCodePrefixMode = 'c'"
          >
            ใช้ C
          </button>
          <button
            type="button"
            :class="['prefix-option', { active: printCodePrefixMode === 'custom' }]"
            @click="printCodePrefixMode = 'custom'"
          >
            กำหนดเอง
          </button>
          <input
            v-if="printCodePrefixMode === 'custom'"
            v-model="customPrintCodePrefix"
            class="prefix-input"
            maxlength="8"
            placeholder="เช่น CS, X หรือ A-"
            aria-label="คำนำหน้ารหัสรายวิชาแบบกำหนดเอง"
          />
        </div>
      </div>

      <div class="report-actions">
        <button
          type="button"
          class="secondary border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          @click="previewReport"
        >
          ดูตัวอย่างรายงาน
        </button>
        <button
          type="button"
          class="primary bg-blue-600 text-white hover:bg-blue-700"
          :disabled="loading"
          @click="printReport(false)"
        >
          พิมพ์
        </button>
        <button
          type="button"
          class="primary bg-blue-600 text-white hover:bg-blue-700"
          :disabled="loading"
          @click="printReport(true)"
        >
          ส่งออก PDF
        </button>
      </div>
    </div>

    <p v-if="errorMessage" class="message error no-print rounded-lg px-3.5 py-3 text-red-700">
      {{ errorMessage }}
    </p>
    <p v-if="infoMessage" class="message info no-print rounded-lg px-3.5 py-3">{{ infoMessage }}</p>

    <section ref="reportSection" class="report-sheet">
      <header class="report-header">
        <div class="university">มหาวิทยาลัยราชภัฏกาญจนบุรี</div>
        <div class="faculty">คณะวิทยาศาสตร์และเทคโนโลยี</div>
        <h2>{{ reportTitle }}</h2>
        <p>วันที่ออกรายงาน: {{ generatedAt }}</p>
      </header>

      <div v-if="loading" class="state-box">กำลังโหลดข้อมูลรายงาน...</div>

      <template v-else>
        <div v-if="reportType === 'credit-bank'" class="summary-grid">
          <div>
            <span>หลักสูตรระยะสั้น</span><strong>{{ creditBankSourceCount }}</strong>
          </div>
          <div>
            <span>รายการเทียบ</span><strong>{{ creditBankRows.length }}</strong>
          </div>
          <div>
            <span>รวมหน่วยกิตที่เทียบได้</span><strong>{{ creditBankTotalCredits }}</strong>
          </div>
        </div>

        <div
          class="table-wrap overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <table v-if="reportType === 'curriculum'">
            <thead>
              <tr>
                <th>ลำดับ</th>
                <th>รหัสหลักสูตร</th>
                <th>ชื่อหลักสูตร</th>
                <th>ปีหลักสูตร</th>
                <th>ระดับหลักสูตร</th>
                <th>สาขาวิชา</th>
                <th>หน่วยกิตขั้นต่ำ</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(row, index) in curriculumRows"
                :key="`${row.curriculum.curriculumId}:${row.major?.majorId ?? 0}`"
              >
                <td class="number">{{ index + 1 }}</td>
                <td>{{ row.curriculum.curriculumCode }}</td>
                <td>
                  <strong>{{ row.curriculum.curriculumNameTh }}</strong
                  ><small v-if="row.curriculum.curriculumNameEn">{{
                    row.curriculum.curriculumNameEn
                  }}</small>
                </td>
                <td class="number">{{ row.curriculum.curriculumYear }}</td>
                <td>{{ degreeLevelLabel(row.curriculum.degreeLevel) }}</td>
                <td>{{ row.major?.majorNameTh || '-' }}</td>
                <td class="number">{{ row.major?.minTotalCredits ?? '-' }}</td>
                <td>{{ row.curriculum.status }}</td>
              </tr>
            </tbody>
          </table>

          <table v-else-if="reportType === 'course'">
            <thead>
              <tr>
                <th>ลำดับ</th>
                <th>รหัสรายวิชา</th>
                <th>ชื่อรายวิชา</th>
                <th>ปี</th>
                <th>หน่วยกิต</th>
                <th>ทฤษฎี</th>
                <th>ปฏิบัติ</th>
                <th>ศึกษาด้วยตนเอง</th>
                <th>สาขาเจ้าของ</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(course, index) in courseRows" :key="course.courseId">
                <td class="number">{{ index + 1 }}</td>
                <td class="nowrap">
                  <span class="screen-code">{{ course.courseCode || '-' }}</span
                  ><span class="print-only">{{ formatPrintCourseCode(course.courseCode) }}</span>
                </td>
                <td>
                  <strong>{{ course.courseNameTh }}</strong
                  ><small v-if="course.courseNameEn">{{ course.courseNameEn }}</small>
                </td>
                <td class="number">{{ course.courseYear ?? '-' }}</td>
                <td class="number">{{ course.credit }}</td>
                <td class="number">{{ course.lectureHours }}</td>
                <td class="number">{{ course.practiceHours }}</td>
                <td class="number">{{ course.selfStudyHours }}</td>
                <td>{{ course.ownerMajorNameTh || '-' }}</td>
                <td>{{ course.status }}</td>
              </tr>
            </tbody>
          </table>

          <table v-else-if="reportType === 'course-transfer'">
            <thead>
              <tr>
                <th>ลำดับ</th>
                <th>หลักสูตร/สาขาเก่า</th>
                <th>รายวิชาเก่า</th>
                <th>หลักสูตร/สาขาใหม่</th>
                <th>รายวิชาใหม่</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in courseTransferRows" :key="row.transfer.courseTransferId">
                <td class="number">{{ index + 1 }}</td>
                <td>
                  <strong>{{ curriculumLabel(row.oldCurriculum) }}</strong
                  ><small>{{ row.oldMajor?.majorNameTh || '-' }}</small>
                </td>
                <td>
                  <strong
                    ><span class="screen-code">{{
                      row.oldCourse?.courseCode || row.transfer.oldCourseCode || '-'
                    }}</span
                    ><span class="print-only">{{
                      formatPrintCourseCode(row.oldCourse?.courseCode || row.transfer.oldCourseCode)
                    }}</span>
                    - {{ row.oldCourse?.courseNameTh || '-' }}</strong
                  ><small
                    >ปีรายวิชา {{ row.oldCourse?.courseYear ?? '-' }} ·
                    {{ row.oldCourse?.credit ?? '-' }} หน่วยกิต</small
                  >
                </td>
                <td>
                  <strong>{{ curriculumLabel(row.newCurriculum) }}</strong
                  ><small>{{ row.newMajor?.majorNameTh || '-' }}</small>
                </td>
                <td>
                  <strong
                    ><span class="screen-code">{{
                      row.newCourse?.courseCode || row.transfer.newCourseCode || '-'
                    }}</span
                    ><span class="print-only">{{
                      formatPrintCourseCode(row.newCourse?.courseCode || row.transfer.newCourseCode)
                    }}</span>
                    - {{ row.newCourse?.courseNameTh || '-' }}</strong
                  ><small
                    >ปีรายวิชา {{ row.newCourse?.courseYear ?? '-' }} ·
                    {{ row.newCourse?.credit ?? '-' }} หน่วยกิต</small
                  >
                </td>
                <td>{{ row.transfer.status }}</td>
              </tr>
            </tbody>
          </table>

          <table v-else-if="reportType === 'short-course'">
            <thead>
              <tr>
                <th>ลำดับ</th>
                <th>รหัส</th>
                <th>ชื่อหลักสูตรระยะสั้น</th>
                <th>ปี</th>
                <th>ชั่วโมงรวม</th>
                <th>ทฤษฎี</th>
                <th>ปฏิบัติ</th>
                <th>ศึกษาด้วยตนเอง</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(course, index) in shortCourseRows" :key="course.courseId">
                <td class="number">{{ index + 1 }}</td>
                <td>{{ course.courseCode || '-' }}</td>
                <td>
                  <strong>{{ course.courseNameTh }}</strong
                  ><small v-if="course.courseNameEn">{{ course.courseNameEn }}</small>
                </td>
                <td class="number">{{ course.courseYear ?? '-' }}</td>
                <td class="number">{{ totalShortCourseHours(course) }}</td>
                <td class="number">{{ course.lectureHours }}</td>
                <td class="number">{{ course.practiceHours }}</td>
                <td class="number">{{ course.selfStudyHours }}</td>
                <td>{{ course.status }}</td>
              </tr>
            </tbody>
          </table>

          <table v-else-if="reportType === 'credit-bank'">
            <thead>
              <tr>
                <th>ลำดับ</th>
                <th>หลักสูตรระยะสั้น</th>
                <th>รายวิชาที่เทียบได้</th>
                <th>หน่วยกิตรายวิชา</th>
                <th>หน่วยกิตที่เทียบได้</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in creditBankRows" :key="row.shortCourseTransferId">
                <td class="number">{{ index + 1 }}</td>
                <td>
                  <strong>{{ row.sourceCourseCode || '-' }} - {{ row.sourceCourseNameTh }}</strong
                  ><small v-if="row.sourceCourseNameEn">{{ row.sourceCourseNameEn }}</small>
                </td>
                <td>
                  <strong
                    ><span class="screen-code">{{ row.targetCourseCode || '-' }}</span
                    ><span class="print-only">{{
                      formatPrintCourseCode(row.targetCourseCode)
                    }}</span>
                    - {{ row.targetCourseNameTh }}</strong
                  ><small v-if="row.targetCourseNameEn">{{ row.targetCourseNameEn }}</small>
                </td>
                <td class="number">{{ row.targetCourseCredit }}</td>
                <td class="number">
                  <strong>{{ row.transferCredits }}</strong>
                </td>
                <td>{{ row.status }}</td>
              </tr>
            </tbody>
          </table>

          <table v-else>
            <thead>
              <tr>
                <th>ลำดับ</th>
                <th>รหัสรายวิชา</th>
                <th>ชื่อรายวิชา</th>
                <th>หน่วยงานที่นำไปใช้</th>
                <th>วันที่นำไปใช้</th>
                <th>แหล่งที่มา</th>
                <th>หมายเหตุ</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in usageRows" :key="row.courseCodeRequestId">
                <td class="number">{{ index + 1 }}</td>
                <td>
                  <span class="screen-code">{{ row.courseCode || '-' }}</span
                  ><span class="print-only">{{ formatPrintCourseCode(row.courseCode) }}</span>
                </td>
                <td>{{ row.courseNameTh || '-' }}</td>
                <td>{{ row.requesterUnit || '-' }}</td>
                <td>{{ formatDate(row.requestDate) }}</td>
                <td>{{ row.sourceDetail || '-' }}</td>
                <td>{{ row.remark || '-' }}</td>
              </tr>
            </tbody>
          </table>

          <div v-if="visibleCount === 0" class="empty-state">ไม่พบข้อมูลตามเงื่อนไขที่เลือก</div>
        </div>

        <footer class="report-footer">
          <strong>จำนวนทั้งหมด {{ visibleCount }} รายการ</strong>
          <span v-if="reportType === 'credit-bank'"
            >รวมหน่วยกิตที่เทียบได้ {{ creditBankTotalCredits }} หน่วยกิต</span
          >
        </footer>
      </template>
    </section>
  </section>
</template>

<style scoped>
.report-page {
  display: grid;
  width: 100%;
  max-width: 1720px;
  min-width: 0;
  margin-inline: auto;
  gap: 18px;
  color: #0f172a;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.page-header h1 {
  margin: 2px 0 4px;
  font-size: 30px;
}

.page-header p {
  margin: 0;
  color: #64748b;
}

.eyebrow {
  color: #2563eb !important;
  font-weight: 700;
  font-size: 16px;
  letter-spacing: 0.04em;
}

.report-selector {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.report-type-card {
  --report-accent: var(--color-primary);
  --report-soft: var(--color-primary-soft);
  min-height: 96px;
  padding: 16px;
  text-align: left;
  border: 1px solid var(--color-border);
  border-left: 4px solid var(--report-accent);
  border-radius: 14px;
  background: var(--report-soft);
  cursor: pointer;
  display: grid;
  gap: 7px;
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    var(--transition-color);
}

.report-type-card:hover {
  border-color: var(--report-accent);
  box-shadow: 0 6px 16px rgb(15 23 42 / 7%);
  transform: translateY(-1px);
}

.report-course {
  --report-accent: var(--color-teal);
  --report-soft: var(--color-teal-soft);
}
.report-course-transfer {
  --report-accent: var(--color-orange);
  --report-soft: var(--color-orange-soft);
}
.report-short-course {
  --report-accent: var(--color-purple);
  --report-soft: var(--color-purple-soft);
}
.report-credit-bank {
  --report-accent: var(--color-green);
  --report-soft: var(--color-green-soft);
}
.report-course-usage {
  --report-accent: var(--color-amber);
  --report-soft: var(--color-amber-soft);
}

.report-type-card strong {
  font-size: 15px;
  color: #0f172a;
}

.report-type-card span {
  color: #64748b;
  font-size: 16px;
  line-height: 1.45;
}

.report-type-card.active {
  border-color: var(--color-primary);
  border-left-color: var(--color-primary);
  background: var(--color-primary-soft);
  box-shadow: 0 0 0 1px var(--color-primary) inset;
}

.filters {
  padding: 18px;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  background: #fff;
  display: grid;
  gap: 16px;
}

.filter-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.filter-heading > div {
  display: grid;
  gap: 3px;
}

.filter-heading span {
  color: #64748b;
  font-size: 16px;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  align-items: end;
}

.filter-grid label {
  display: grid;
  gap: 6px;
  color: #334155;
  font-size: 16px;
  font-weight: 700;
}

.filter-grid .wide {
  grid-column: span 2;
}

input,
select {
  width: 100%;
  min-height: 42px;
  padding: 9px 11px;
  border: 1px solid #cbd5e1;
  border-radius: 9px;
  background: #fff;
  color: #0f172a;
  font: inherit;
  font-weight: 500;
}

.print-code-setting {
  display: grid;
  gap: 11px;
  padding: 14px;
  border: 1px solid #dbeafe;
  border-radius: 12px;
  background: #f8fbff;
}

.print-code-setting__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.print-code-setting__header > div {
  display: grid;
  gap: 3px;
}

.print-code-setting__header span {
  color: #64748b;
  font-size: 12px;
  font-weight: 500;
}

.prefix-preview {
  flex: 0 0 auto;
  padding: 7px 10px;
  border: 1px solid #bfdbfe;
  border-radius: 9px;
  background: #fff;
  color: #1d4ed8 !important;
  font-weight: 700 !important;
}

.prefix-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.prefix-option {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
}

.prefix-option.active {
  border-color: #2563eb;
  background: #eff6ff;
  color: #1d4ed8;
  box-shadow: 0 0 0 1px #2563eb inset;
}

.prefix-input {
  width: min(240px, 100%);
  min-height: 38px;
}

.report-actions {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  flex-wrap: wrap;
}

button {
  border: 0;
  border-radius: 9px;
  padding: 10px 15px;
  font-weight: 700;
  cursor: pointer;
}

button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.primary {
  background: #2563eb;
  color: #fff;
}

.secondary {
  background: #e2e8f0;
  color: #1e293b;
}

.message {
  margin: 0;
  padding: 12px 14px;
  border-radius: 10px;
  font-weight: 600;
}

.message.error {
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

.message.info {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}

.report-sheet {
  width: 100%;
  max-width: 1500px;
  margin-inline: auto;
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 16px;
  padding: 28px;
  box-shadow: 0 12px 30px rgb(15 23 42 / 5%);
}

.report-header {
  text-align: center;
  margin-bottom: 22px;
}

.report-header .university {
  font-size: 18px;
  font-weight: 700;
}

.report-header .faculty {
  font-size: 16px;
  font-weight: 700;
  margin-top: 3px;
}

.report-header h2 {
  margin: 12px 0 5px;
  font-size: 22px;
}

.report-header p {
  margin: 0;
  color: #64748b;
  font-size: 16px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

.summary-grid > div {
  display: grid;
  gap: 4px;
  padding: 13px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.summary-grid span {
  color: #64748b;
  font-size: 12px;
}

.summary-grid strong {
  font-size: 20px;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 16px;
}

th,
td {
  border: 1px solid #cbd5e1;
  padding: 9px 8px;
  vertical-align: top;
}

th {
  background: #f1f5f9;
  text-align: left;
  font-weight: 700;
  color: #1e293b;
  white-space: nowrap;
}

td strong {
  display: block;
}

td small {
  display: block;
  margin-top: 3px;
  color: #64748b;
  line-height: 1.35;
}

.number {
  text-align: center;
  white-space: nowrap;
}

.nowrap {
  white-space: nowrap;
}

.empty-state,
.state-box {
  padding: 34px;
  text-align: center;
  color: #64748b;
  border: 1px dashed #cbd5e1;
  background: #f8fafc;
}

.state-box {
  border-color: var(--color-primary-border);
  background: var(--color-primary-soft);
  color: var(--color-primary);
}

.empty-state {
  border-top: 0;
}

.report-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
  color: #475569;
  font-size: 16px;
}

.print-only {
  display: none;
}

@media (max-width: 1100px) {
  .report-selector {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filter-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .report-selector,
  .filter-grid,
  .summary-grid {
    grid-template-columns: 1fr;
  }

  .filter-grid .wide {
    grid-column: auto;
  }

  .print-code-setting__header {
    align-items: flex-start;
    flex-direction: column;
  }

  .prefix-preview {
    align-self: stretch;
  }

  .prefix-input {
    width: 100%;
  }

  .report-sheet {
    padding: 16px;
  }
}

@media print {
  :global(html),
  :global(body),
  :global(#app),
  .report-page,
  .report-sheet {
    font-family: 'Sarabun', sans-serif !important;
  }

  :global(body) {
    background: #fff !important;
  }

  :global(.app-sidebar),
  :global(.app-header),
  :global(.site-header),
  :global(.site-footer),
  .no-print {
    display: none !important;
  }

  :global(.app-layout),
  :global(.app-main),
  :global(.app-content),
  :global(.site-content) {
    display: block !important;
    width: 100% !important;
    max-width: none !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #fff !important;
  }

  .report-page {
    display: block;
  }

  .report-sheet {
    border: 0;
    border-radius: 0;
    box-shadow: none;
    padding: 0;
  }

  .screen-code {
    display: none !important;
  }

  .print-only {
    display: inline !important;
  }

  .table-wrap {
    overflow: visible;
  }

  table {
    font-size: 10pt;
  }

  th,
  td {
    padding: 6px 5px;
  }

  thead {
    display: table-header-group;
  }

  tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .report-header {
    margin-bottom: 16px;
  }

  .report-footer {
    break-inside: avoid;
  }

  @page {
    size: A4 landscape;
    margin: 12mm;
  }
}
</style>
