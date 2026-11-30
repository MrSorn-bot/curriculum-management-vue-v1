<script setup lang="ts">
import {
  computed,
  onMounted,
  reactive,
  ref,
  watch,
} from 'vue'

import {
  useRoute,
  useRouter,
} from 'vue-router'

import { majorService } from '@/services/majorService'
import { curriculumService } from '@/services/curriculumService'
import { componentCourseService } from '@/services/componentCourseService'
import { curriculumTransferService } from '@/services/curriculumTransferService'
import { courseTransferService } from '@/services/courseTransferService'
import { useAuthStore } from '@/stores/auth'

import type { Course } from '@/models/course'
import type { Major } from '@/models/major'
import type { Curriculum } from '@/models/curriculum'
import type { ComponentCourse } from '@/models/component-course'

import type {
  CurriculumTransfer,
} from '@/models/curriculum-transfer'

import type {
  CourseTransfer,
  CreateCourseTransferRequest,
} from '@/models/course-transfer'

/* =========================================================
   TYPES
========================================================= */

interface TransferRow {
  oldCourseId: number
  newCourseId: number

  oldKeyword: string
  newKeyword: string

  autoMatched: boolean
}

interface AutoMatchSummary {
  matched: number
  alreadyExisting: number
  ambiguous: number
  noMatch: number
}

/*
  ComponentCourse DTO ของระบบมีข้อมูล Course
  ที่ถูก project ออกมาด้วย

  ใส่ optional เพิ่มไว้เพื่อให้ TypeScript
  ใช้งานข้อมูล projected ได้โดยไม่แดง
*/
type ProjectedComponentCourse =
  ComponentCourse & {
    ownerMajorId?: number | null
    ownerMajorNameTh?: string | null

    courseCode?: string | null
    courseNameTh?: string | null
    courseNameEn?: string | null

    credit?: number | null

    lectureHours?: number | null
    practiceHours?: number | null
    selfStudyHours?: number | null

    descriptionTh?: string | null
    descriptionEn?: string | null

    status?: string | null

    courseType?: number | null

    courseYear?: number | null
  }

/* =========================================================
   CONSTANT
========================================================= */

/*
  Pagination สำหรับข้อมูลในโครงสร้าง

  ไม่โหลดทีเดียว 500/1000 รายการ
*/
const PAGE_SIZE = 100

/*
  Dropdown แสดงสูงสุดครั้งละ 20 รายการ
  ถ้ารายวิชาเยอะให้พิมพ์ค้นหา
*/
const PICKER_LIMIT = 20

/*
  บันทึก CourseTransfer ครั้งละ 5 request
*/
const SAVE_BATCH_SIZE = 5

/* =========================================================
   FACTORY
========================================================= */

const createEmptyRow =
  (): TransferRow => ({
    oldCourseId: 0,
    newCourseId: 0,

    oldKeyword: '',
    newKeyword: '',

    autoMatched: false,
  })

/* =========================================================
   ROUTER
========================================================= */

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const canManage = computed(() => authStore.isStaff)

/* =========================================================
   STATE
========================================================= */

const context =
  ref<CurriculumTransfer | null>(
    null,
  )

const oldMajor =
  ref<Major | null>(null)

const newMajor =
  ref<Major | null>(null)

const curriculums =
  ref<Curriculum[]>([])

const oldCourses =
  ref<Course[]>([])

const newCourses =
  ref<Course[]>([])

const items =
  ref<CourseTransfer[]>([])

const error = ref('')
const success = ref('')
const createError = ref('')

const loading = ref(false)
const saving = ref(false)

const editingId =
  ref<number | null>(null)

const createOpen = ref(false)
const editOpen = ref(false)

const transferRows =
  ref<TransferRow[]>([
    createEmptyRow(),
  ])

const autoMatchSummary =
  ref<AutoMatchSummary | null>(
    null,
  )

/* =========================================================
   EDIT FORM
========================================================= */

const editForm =
  reactive<CreateCourseTransferRequest>({
    curriculumTransferId: 0,

    oldCourseId: 0,
    newCourseId: 0,

    status: 'ACTIVE',
  })

const editOldKeyword = ref('')
const editNewKeyword = ref('')

/* =========================================================
   TRANSFER ID
========================================================= */

const curriculumTransferId =
  computed(() => {
    const raw =
      Array.isArray(
        route.query
          .curriculumTransferId,
      )
        ? route.query
            .curriculumTransferId[0]
        : route.query
            .curriculumTransferId

    const value = Number(raw)

    return (
      Number.isInteger(value) &&
      value > 0
        ? value
        : null
    )
  })

/* =========================================================
   MAP
========================================================= */

const oldCourseMap =
  computed(
    () =>
      new Map(
        oldCourses.value.map(
          (course) => [
            course.courseId,
            course,
          ],
        ),
      ),
  )

const newCourseMap =
  computed(
    () =>
      new Map(
        newCourses.value.map(
          (course) => [
            course.courseId,
            course,
          ],
        ),
      ),
  )

const curriculumMap =
  computed(
    () =>
      new Map(
        curriculums.value.map(
          (item) => [
            item.curriculumId,
            item,
          ],
        ),
      ),
  )

/* =========================================================
   CURRICULUM
========================================================= */

const oldCurriculum =
  computed(() => {
    if (!oldMajor.value) {
      return null
    }

    return (
      curriculumMap.value.get(
        oldMajor.value.curriculumId,
      ) ?? null
    )
  })

const newCurriculum =
  computed(() => {
    if (!newMajor.value) {
      return null
    }

    return (
      curriculumMap.value.get(
        newMajor.value.curriculumId,
      ) ?? null
    )
  })

const curriculumLabel = (
  curriculum:
    | Curriculum
    | null
    | undefined,

  major:
    | Major
    | null
    | undefined,
) => {
  const name =
    curriculum
      ?.curriculumNameTh
      ?.trim() ||
    major
      ?.curriculumNameTh
      ?.trim() ||
    '-'

  const year =
    Number(
      curriculum?.curriculumYear,
    )

  return year > 0
    ? `${name} (พ.ศ. ${year})`
    : name
}

/* =========================================================
   NORMALIZE
========================================================= */

const normalizeSearch = (
  value: unknown,
) =>
  String(value ?? '')
    .trim()
    .toLocaleLowerCase('th')
    .replace(/\s+/g, ' ')

/*
  ใช้สำหรับจับคู่รหัส

  ตัวอย่าง:
  " 412 1101 "
  "4121101"

  จะกลายเป็นค่าเดียวกัน
*/
const normalizeCourseCode = (
  value: unknown,
) =>
  String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')

const normalizeName = (
  value: unknown,
) =>
  normalizeSearch(value)
    .replace(/\s+/g, '')

/* =========================================================
   COURSE LABEL
========================================================= */

const courseLabel = (
  course: Course,
) => {
  const code =
    course.courseCode?.trim() ||
    `#${course.courseId}`

  const name =
    course.courseNameTh
      ?.trim() ||
    'ไม่ระบุชื่อรายวิชา'

  const year =
    course.courseYear
      ? ` (ปี ${course.courseYear})`
      : ''

  return `${code} - ${name}${year}`
}

const courseMeta = (
  course: Course,
) => {
  const values: string[] = []

  if (
    course.courseNameEn
      ?.trim()
  ) {
    values.push(
      course.courseNameEn.trim(),
    )
  }

  if (course.courseYear) {
    values.push(
      `ปี ${course.courseYear}`,
    )
  }

  values.push(
    `${Number(course.credit ?? 0)} หน่วยกิต`,
  )

  return values.join(' • ')
}

/* =========================================================
   TABLE COURSE
========================================================= */

const tableCourseLabel = (
  course: Course | undefined,

  fallbackCode:
    | string
    | null
    | undefined,

  fallbackId:
    | number
    | null
    | undefined,
) => {
  if (course) {
    return courseLabel(course)
  }

  return (
    fallbackCode?.trim() ||
    (
      fallbackId
        ? `#${fallbackId}`
        : '-'
    )
  )
}

const oldTransferLabel = (
  item: CourseTransfer,
) =>
  tableCourseLabel(
    oldCourseMap.value.get(
      item.oldCourseId,
    ),

    item.oldCourseCode,
    item.oldCourseId,
  )

const newTransferLabel = (
  item: CourseTransfer,
) =>
  tableCourseLabel(
    newCourseMap.value.get(
      item.newCourseId,
    ),

    item.newCourseCode,
    item.newCourseId,
  )

/* =========================================================
   SEARCH
========================================================= */

const matchesKeyword = (
  course: Course,
  keyword: string,
) => {
  const normalized =
    normalizeSearch(keyword)

  if (!normalized) {
    return true
  }

  const searchable =
    normalizeSearch(
      [
        course.courseCode,
        course.courseNameTh,
        course.courseNameEn,
        course.courseYear,
        course.credit,
      ].join(' '),
    )

  return searchable.includes(
    normalized,
  )
}

/*
  ถึงมี 1,000 วิชา
  Dropdown จะ render สูงสุด 20
*/
const pickerResults = (
  courses: Course[],
  keyword: string,
) =>
  courses
    .filter(
      (course) =>
        matchesKeyword(
          course,
          keyword,
        ),
    )
    .slice(
      0,
      PICKER_LIMIT,
    )

const filteredOldCoursesForRow =
  (
    row: TransferRow,
  ) =>
    pickerResults(
      oldCourses.value,
      row.oldKeyword,
    )

const filteredNewCoursesForRow =
  (
    row: TransferRow,
  ) =>
    pickerResults(
      newCourses.value,
      row.newKeyword,
    )

/* =========================================================
   SELECT COURSE
========================================================= */

const selectOldCourse = (
  row: TransferRow,
  course: Course,
) => {
  row.oldCourseId =
    course.courseId

  row.oldKeyword =
    courseLabel(course)

  row.autoMatched = false
}

const selectNewCourse = (
  row: TransferRow,
  course: Course,
) => {
  row.newCourseId =
    course.courseId

  row.newKeyword =
    courseLabel(course)

  row.autoMatched = false
}

const clearOldCourse = (
  row: TransferRow,
) => {
  row.oldCourseId = 0
  row.oldKeyword = ''
  row.autoMatched = false
}

const clearNewCourse = (
  row: TransferRow,
) => {
  row.newCourseId = 0
  row.newKeyword = ''
  row.autoMatched = false
}

const selectedOldCourseLabel =
  (
    row: TransferRow,
  ) => {
    const course =
      oldCourseMap.value.get(
        row.oldCourseId,
      )

    return course
      ? courseLabel(course)
      : ''
  }

const selectedNewCourseLabel =
  (
    row: TransferRow,
  ) => {
    const course =
      newCourseMap.value.get(
        row.newCourseId,
      )

    return course
      ? courseLabel(course)
      : ''
  }

/* =========================================================
   COMPONENT COURSE -> COURSE

   ใช้ข้อมูล Course ที่ Backend project
   มากับ ComponentCourseDto
========================================================= */
const componentCourseToCourse = (
  item: ProjectedComponentCourse,
): Course => {
  const year =
    item.courseYear === null ||
    item.courseYear === undefined
      ? null
      : Number(item.courseYear)

  const courseType: 0 | 1 =
    Number(item.courseType) === 1
      ? 1
      : 0

  return {
    courseId:
      Number(item.courseId),

    ownerMajorId:
      item.ownerMajorId ?? null,

    ownerMajorNameTh:
      item.ownerMajorNameTh ?? null,

    courseCode:
      item.courseCode?.trim() ||
      null,

    courseNameTh:
      item.courseNameTh?.trim() ||
      `รายวิชา #${item.courseId}`,

    courseNameEn:
      item.courseNameEn?.trim() ||
      null,

    credit:
      Number(item.credit ?? 0),

    lectureHours:
      Number(
        item.lectureHours ?? 0,
      ),

    practiceHours:
      Number(
        item.practiceHours ?? 0,
      ),

    selfStudyHours:
      Number(
        item.selfStudyHours ?? 0,
      ),

    descriptionTh:
      item.descriptionTh ?? null,

    descriptionEn:
      item.descriptionEn ?? null,

    status:
      item.courseStatus || 'ACTIVE',

    courseType,

    courseYear:
      year !== null &&
      Number.isFinite(year)
        ? year
        : null,
  }
}
/* =========================================================
   LOAD STRUCTURE COURSES

   Major
      ↓
   ComponentGroup
      ↓
   ComponentCourse
      ↓
   Course

   สำคัญ:
   ไม่ใช้ ownerMajorId
========================================================= */

const loadStructureCourses =
  async (
    majorId: number,
  ): Promise<Course[]> => {
    const relations:
      ProjectedComponentCourse[] =
      []
    let pageIndex = 1
    let totalCount = 0

    do {
      const response =
        await componentCourseService.getAll({
          majorId,
          courseType: 0,
          pageIndex,
          pageSize: PAGE_SIZE,
        })

      relations.push(...(
        response.data.data as ProjectedComponentCourse[]
      ))
      totalCount = response.data.totalCount
      pageIndex += 1
    } while (relations.length < totalCount)

    /*
      Course เดียวกันอาจอยู่
      หลาย ComponentGroup

      ต้องตัด Course ซ้ำ
    */
    const courseMap =
      new Map<
        number,
        Course
      >()

    for (
      const relation of
      relations
    ) {
      const course =
        componentCourseToCourse(
          relation,
        )

      /*
        หลักสูตรระยะสั้น
        ไม่เอามาเทียบในส่วนนี้
      */
      if (
        course.courseType !== 0
      ) {
        continue
      }

      if (
        !courseMap.has(
          course.courseId,
        )
      ) {
        courseMap.set(
          course.courseId,
          course,
        )
      }
    }

    return [
      ...courseMap.values(),
    ].sort(
      (a, b) => {
        const codeResult =
          (
            a.courseCode ?? ''
          ).localeCompare(
            b.courseCode ?? '',
            'th',
          )

        if (
          codeResult !== 0
        ) {
          return codeResult
        }

        return (
          Number(
            a.courseYear ?? 0,
          ) -
          Number(
            b.courseYear ?? 0,
          )
        )
      },
    )
  }

/* =========================================================
   LOAD COURSE TRANSFER PAGED
========================================================= */

const loadTransferItems =
  async (
    transferId: number,
  ) => {
    const result:
      CourseTransfer[] = []

    let pageIndex = 1
    let totalCount = 0

    do {
      const response =
        await courseTransferService.getAll({
          curriculumTransferId:
            transferId,

          pageIndex,
          pageSize:
            PAGE_SIZE,
        })

      const rows =
        response.data.data

      totalCount =
        response.data.totalCount

      result.push(
        ...rows.filter(
          (item) =>
            item.curriculumTransferId ===
            transferId,
        ),
      )

      if (!rows.length) {
        break
      }

      pageIndex += 1
    } while (result.length < totalCount)

    return result
  }

/* =========================================================
   LOAD
========================================================= */

const load = async () => {
  if (
    !curriculumTransferId.value
  ) {
    context.value = null
    return
  }

  loading.value = true

  error.value = ''
  success.value = ''

  try {
    const contextResponse =
      await curriculumTransferService.getById(
        curriculumTransferId.value,
      )

    const transfer =
      contextResponse.data

    const [
      oldMajorResponse,
      newMajorResponse,

      curriculumResponse,

      transferResponse,

      oldStructureCourses,
      newStructureCourses,
    ] = await Promise.all([
      majorService.getById(
        transfer.oldMajorId,
      ),

      majorService.getById(
        transfer.newMajorId,
      ),

      curriculumService.getAll({
        pageIndex: 1,
        pageSize: 500,
      }),

      loadTransferItems(
        curriculumTransferId.value,
      ),

      loadStructureCourses(
        transfer.oldMajorId,
      ),

      loadStructureCourses(
        transfer.newMajorId,
      ),
    ])

    oldMajor.value =
      oldMajorResponse.data

    newMajor.value =
      newMajorResponse.data

    curriculums.value =
      curriculumResponse
        .data.data

    context.value = {
      ...transfer,

      oldMajorNameTh:
        transfer.oldMajorNameTh ||
        oldMajorResponse.data
          .majorNameTh,

      newMajorNameTh:
        transfer.newMajorNameTh ||
        newMajorResponse.data
          .majorNameTh,
    }

    items.value =
      transferResponse

    oldCourses.value =
      oldStructureCourses

    newCourses.value =
      newStructureCourses
  } catch (reason) {
    console.error(reason)

    error.value =
      'โหลดข้อมูลชุดเทียบรายวิชาไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

/* =========================================================
   PAIR KEYS
========================================================= */

const existingPairKeys =
  computed(
    () =>
      new Set(
        items.value.map(
          (item) =>
            `${item.oldCourseId}:${item.newCourseId}`,
        ),
      ),
  )

const selectedPairKeys =
  computed(() =>
    transferRows.value
      .filter(
        (row) =>
          row.oldCourseId &&
          row.newCourseId,
      )
      .map(
        (row) =>
          `${row.oldCourseId}:${row.newCourseId}`,
      ),
  )

/* =========================================================
   AUTO MATCH
========================================================= */

/*
  group Course ด้วยรหัสวิชา
*/
const groupCoursesByCode = (
  courses: Course[],
) => {
  const map =
    new Map<
      string,
      Course[]
    >()

  for (
    const course of courses
  ) {
    const code =
      normalizeCourseCode(
        course.courseCode,
      )

    /*
      ไม่มีรหัส
      ไม่จับคู่อัตโนมัติ
    */
    if (!code) {
      continue
    }

    const list =
      map.get(code) ?? []

    list.push(course)

    map.set(
      code,
      list,
    )
  }

  return map
}

/*
  ถ้ารหัสเดียวกันมีหลาย record

  ใช้ชื่อ + หน่วยกิต
  เป็นตัวช่วยแยก
*/
const matchingSignature = (
  course: Course,
) =>
  `${normalizeName(
    course.courseNameTh,
  )}|${Number(
    course.credit ?? 0,
  )}`

const buildAutoPairs = () => {
  const oldByCode =
    groupCoursesByCode(
      oldCourses.value,
    )

  const newByCode =
    groupCoursesByCode(
      newCourses.value,
    )

  const rows:
    TransferRow[] = []

  const summary:
    AutoMatchSummary = {
      matched: 0,
      alreadyExisting: 0,
      ambiguous: 0,
      noMatch: 0,
    }

  const proposed =
    new Set<string>()

  for (
    const [
      code,
      oldList,
    ] of oldByCode
  ) {
    const newList =
      newByCode.get(code) ??
      []

    /*
      ไม่มีรหัสนี้ในหลักสูตรใหม่
    */
    if (!newList.length) {
      summary.noMatch +=
        oldList.length

      continue
    }

    /* =======================
       CASE 1 : 1 ต่อ 1
    ======================= */

    if (
      oldList.length === 1 &&
      newList.length === 1
    ) {
      const oldCourse =
        oldList[0]

      const newCourse =
        newList[0]

      if (
        !oldCourse ||
        !newCourse
      ) {
        continue
      }

      const key =
        `${oldCourse.courseId}:${newCourse.courseId}`

      if (
        existingPairKeys.value.has(
          key,
        )
      ) {
        summary
          .alreadyExisting += 1

        continue
      }

      if (
        proposed.has(key)
      ) {
        continue
      }

      proposed.add(key)

      rows.push({
        oldCourseId:
          oldCourse.courseId,

        newCourseId:
          newCourse.courseId,

        oldKeyword:
          courseLabel(
            oldCourse,
          ),

        newKeyword:
          courseLabel(
            newCourse,
          ),

        autoMatched: true,
      })

      summary.matched += 1

      continue
    }

    /* =======================
       CASE 2 : รหัสซ้ำหลายตัว
    ======================= */

    const newBySignature =
      new Map<
        string,
        Course[]
      >()

    for (
      const course of newList
    ) {
      const signature =
        matchingSignature(
          course,
        )

      const list =
        newBySignature.get(
          signature,
        ) ?? []

      list.push(course)

      newBySignature.set(
        signature,
        list,
      )
    }

    const usedNewCourseIds =
      new Set<number>()

    for (
      const oldCourse of
      oldList
    ) {
      const signature =
        matchingSignature(
          oldCourse,
        )

      const candidates =
        (
          newBySignature.get(
            signature,
          ) ?? []
        ).filter(
          (candidate) =>
            !usedNewCourseIds.has(
              candidate.courseId,
            ),
        )

      /*
        ถ้ามี 0 หรือ >1
        ไม่เดา
      */
      if (
        candidates.length !== 1
      ) {
        summary.ambiguous += 1
        continue
      }

      const newCourse =
        candidates[0]

      if (!newCourse) {
        summary.ambiguous += 1
        continue
      }

      const key =
        `${oldCourse.courseId}:${newCourse.courseId}`

      if (
        existingPairKeys.value.has(
          key,
        )
      ) {
        summary
          .alreadyExisting += 1

        usedNewCourseIds.add(
          newCourse.courseId,
        )

        continue
      }

      if (
        proposed.has(key)
      ) {
        continue
      }

      proposed.add(key)

      usedNewCourseIds.add(
        newCourse.courseId,
      )

      rows.push({
        oldCourseId:
          oldCourse.courseId,

        newCourseId:
          newCourse.courseId,

        oldKeyword:
          courseLabel(
            oldCourse,
          ),

        newKeyword:
          courseLabel(
            newCourse,
          ),

        autoMatched: true,
      })

      summary.matched += 1
    }
  }

  return {
    rows,
    summary,
  }
}

/* =========================================================
   AUTO MATCH BUTTON
========================================================= */

const autoMatchSameCode =
  () => {
    const {
      rows,
      summary,
    } =
      buildAutoPairs()

    autoMatchSummary.value =
      summary

    /*
      ถ้ามีแถวที่ผู้ใช้เลือกเองแล้ว
      ไม่ลบทิ้ง
    */
    const manualRows =
      transferRows.value.filter(
        (row) =>
          row.oldCourseId ||
          row.newCourseId,
      )

    const manualKeys =
      new Set(
        manualRows
          .filter(
            (row) =>
              row.oldCourseId &&
              row.newCourseId,
          )
          .map(
            (row) =>
              `${row.oldCourseId}:${row.newCourseId}`,
          ),
      )

    const autoRows =
      rows.filter((row) => {
        const key =
          `${row.oldCourseId}:${row.newCourseId}`

        return (
          !manualKeys.has(key) &&
          !existingPairKeys
            .value.has(key)
        )
      })

    const result = [
      ...manualRows,
      ...autoRows,
    ]

    transferRows.value =
      result.length
        ? result
        : [
            createEmptyRow(),
          ]

    if (
      summary.matched === 0
    ) {
      createError.value =
        'ไม่พบรายวิชาที่สามารถจับคู่จากรหัสวิชาได้'
    } else {
      createError.value = ''
    }
  }

/* =========================================================
   AUTO SUMMARY
========================================================= */

const autoMatchSummaryText =
  computed(() => {
    const value =
      autoMatchSummary.value

    if (!value) {
      return ''
    }

    return [
      `จับคู่ได้ ${value.matched}`,
      `มีอยู่แล้ว ${value.alreadyExisting}`,
      `ต้องตรวจเอง ${value.ambiguous}`,
      `ไม่พบรหัสตรงกัน ${value.noMatch}`,
    ].join(' / ')
  })

/* =========================================================
   SAME CODE COUNT
========================================================= */

const sameCodePotentialCount =
  computed(() => {
    const oldCodes =
      new Set(
        oldCourses.value
          .map(
            (course) =>
              normalizeCourseCode(
                course.courseCode,
              ),
          )
          .filter(Boolean),
      )

    const newCodes =
      new Set(
        newCourses.value
          .map(
            (course) =>
              normalizeCourseCode(
                course.courseCode,
              ),
          )
          .filter(Boolean),
      )

    let count = 0

    for (
      const code of oldCodes
    ) {
      if (
        newCodes.has(code)
      ) {
        count += 1
      }
    }

    return count
  })

/* =========================================================
   CREATE MODAL
========================================================= */

const resetCreateForm = () => {
  transferRows.value = [
    createEmptyRow(),
  ]

  createError.value = ''
  autoMatchSummary.value =
    null
}

const openCreateModal = () => {
  resetCreateForm()

  error.value = ''
  success.value = ''

  createOpen.value = true
}

/*
  กดจากหน้าหลัก
  -> เปิด Modal
  -> จับคู่ให้อัตโนมัติ
*/
const openAutoMatchModal =
  () => {
    resetCreateForm()

    error.value = ''
    success.value = ''

    createOpen.value = true

    autoMatchSameCode()
  }

const closeCreateModal =
  () => {
    if (saving.value) {
      return
    }

    createOpen.value = false
    createError.value = ''
  }

/* =========================================================
   ROW
========================================================= */

const addRow = () => {
  transferRows.value.push(
    createEmptyRow(),
  )
}

const removeRow = (
  index: number,
) => {
  if (
    transferRows.value.length ===
    1
  ) {
    transferRows.value[0] =
      createEmptyRow()

    return
  }

  transferRows.value.splice(
    index,
    1,
  )
}

/* =========================================================
   ROW STATUS
========================================================= */

const rowStatusText = (
  row: TransferRow,
) => {
  if (
    !row.oldCourseId ||
    !row.newCourseId
  ) {
    return ''
  }

  const key =
    `${row.oldCourseId}:${row.newCourseId}`

  if (
    existingPairKeys
      .value.has(key)
  ) {
    return 'มีคู่นี้อยู่แล้วในตาราง'
  }

  const duplicates =
    selectedPairKeys.value.filter(
      (value) =>
        value === key,
    ).length

  if (duplicates > 1) {
    return 'คู่รายวิชาซ้ำในแบบฟอร์ม'
  }

  /*
    ไม่ห้าม oldCourseId === newCourseId

    เพราะ Course เดิมอาจถูกใช้ต่อ
    ในหลักสูตรใหม่
  */

  return ''
}

/* =========================================================
   VALIDATE
========================================================= */

const validateRows = () => {
  if (
    transferRows.value.some(
      (row) =>
        !row.oldCourseId ||
        !row.newCourseId,
    )
  ) {
    return 'กรุณาเลือกรายวิชาเก่าและรายวิชาใหม่ให้ครบทุกแถว'
  }

  const keys =
    transferRows.value.map(
      (row) =>
        `${row.oldCourseId}:${row.newCourseId}`,
    )

  if (
    new Set(keys).size !==
    keys.length
  ) {
    return 'พบคู่รายวิชาซ้ำในแบบฟอร์ม กรุณาตรวจสอบอีกครั้ง'
  }

  if (
    keys.some(
      (key) =>
        existingPairKeys
          .value.has(key),
    )
  ) {
    return 'มีคู่รายวิชาบางรายการอยู่แล้วในตาราง'
  }

  return ''
}

/* =========================================================
   SAVE ALL
========================================================= */

const saveAll = async () => {
  if (
    !curriculumTransferId.value
  ) {
    return
  }

  createError.value =
    validateRows()

  success.value = ''
  error.value = ''

  if (createError.value) {
    return
  }

  saving.value = true

  let savedCount = 0

  const failedRows:
    TransferRow[] = []

  try {
    /*
      ถ้ามี Auto Match 80 คู่

      ไม่บันทึกทีละ 1 จนช้ามาก
      และไม่ยิง 80 request พร้อมกัน

      ทำ batch ละ 5
    */
    for (
      let start = 0;
      start <
      transferRows.value.length;
      start +=
        SAVE_BATCH_SIZE
    ) {
      const batch =
        transferRows.value.slice(
          start,
          start +
            SAVE_BATCH_SIZE,
        )

      const results =
        await Promise.allSettled(
          batch.map((row) =>
            courseTransferService.create({
              curriculumTransferId:
                curriculumTransferId.value!,

              oldCourseId:
                row.oldCourseId,

              newCourseId:
                row.newCourseId,

              status: 'ACTIVE',
            }),
          ),
        )

      results.forEach(
        (
          result,
          index,
        ) => {
          const row =
            batch[index]

          if (!row) {
            return
          }

          if (
            result.status ===
            'fulfilled'
          ) {
            savedCount += 1
          } else {
            failedRows.push(
              row,
            )
          }
        },
      )
    }

    await load()

    /*
      สำเร็จหมด
    */
    if (
      failedRows.length === 0
    ) {
      createOpen.value = false

      resetCreateForm()

      success.value =
        `บันทึกการเทียบรายวิชา ${savedCount} รายการสำเร็จ`

      return
    }

    /*
      บางรายการผิด
      เหลือเฉพาะรายการผิดไว้ให้แก้
    */
    transferRows.value =
      failedRows

    createError.value =
      `บันทึกสำเร็จ ${savedCount} รายการ แต่มี ${failedRows.length} รายการที่บันทึกไม่สำเร็จ`
  } finally {
    saving.value = false
  }
}

/* =========================================================
   EDIT
========================================================= */

const edit = (
  item: CourseTransfer,
) => {
  editingId.value =
    item.courseTransferId

  Object.assign(
    editForm,
    {
      curriculumTransferId:
        item.curriculumTransferId,

      oldCourseId:
        item.oldCourseId,

      newCourseId:
        item.newCourseId,

      status:
        item.status,
    },
  )

  const oldCourse =
    oldCourseMap.value.get(
      item.oldCourseId,
    )

  const newCourse =
    newCourseMap.value.get(
      item.newCourseId,
    )

  editOldKeyword.value =
    oldCourse
      ? courseLabel(oldCourse)
      : ''

  editNewKeyword.value =
    newCourse
      ? courseLabel(newCourse)
      : ''

  error.value = ''
  success.value = ''

  editOpen.value = true
}

/* =========================================================
   EDIT PICKER
========================================================= */

const clearEditOldCourse =
  () => {
    editForm.oldCourseId = 0
    editOldKeyword.value = ''
  }

const clearEditNewCourse =
  () => {
    editForm.newCourseId = 0
    editNewKeyword.value = ''
  }

const selectEditOldCourse =
  (
    course: Course,
  ) => {
    editForm.oldCourseId =
      course.courseId

    editOldKeyword.value =
      courseLabel(course)
  }

const selectEditNewCourse =
  (
    course: Course,
  ) => {
    editForm.newCourseId =
      course.courseId

    editNewKeyword.value =
      courseLabel(course)
  }

const filteredEditOldCourses =
  computed(() =>
    pickerResults(
      oldCourses.value,
      editOldKeyword.value,
    ),
  )

const filteredEditNewCourses =
  computed(() =>
    pickerResults(
      newCourses.value,
      editNewKeyword.value,
    ),
  )

/* =========================================================
   EDIT LABEL
========================================================= */

const selectedEditOldLabel =
  computed(() => {
    const course =
      oldCourseMap.value.get(
        editForm.oldCourseId,
      )

    return course
      ? courseLabel(course)
      : editOldKeyword.value
  })

const selectedEditNewLabel =
  computed(() => {
    const course =
      newCourseMap.value.get(
        editForm.newCourseId,
      )

    return course
      ? courseLabel(course)
      : editNewKeyword.value
  })

/* =========================================================
   SAVE EDIT
========================================================= */

const saveEdit = async () => {
  if (!editingId.value) {
    return
  }

  error.value = ''

  if (
    !editForm.oldCourseId ||
    !editForm.newCourseId
  ) {
    error.value =
      'กรุณาเลือกรายวิชาเก่าและรายวิชาใหม่'

    return
  }

  const duplicate =
    items.value.some(
      (item) =>
        item.courseTransferId !==
          editingId.value &&

        item.oldCourseId ===
          editForm.oldCourseId &&

        item.newCourseId ===
          editForm.newCourseId,
    )

  if (duplicate) {
    error.value =
      'มีคู่รายวิชานี้อยู่แล้วในตาราง'

    return
  }

  saving.value = true

  try {
    await courseTransferService.update(
      editingId.value,
      {
        ...editForm,
      },
    )

    editOpen.value = false

    await load()

    success.value =
      'บันทึกข้อมูลสำเร็จ'
  } catch {
    error.value =
      'บันทึกข้อมูลไม่สำเร็จ'
  } finally {
    saving.value = false
  }
}

/* =========================================================
   DELETE
========================================================= */

const remove = async (
  id: number,
) => {
  if (
    !confirm(
      'ต้องการลบรายการนี้หรือไม่?',
    )
  ) {
    return
  }

  try {
    await courseTransferService.remove(
      id,
    )

    await load()

    success.value =
      'ลบข้อมูลสำเร็จ'
  } catch {
    error.value =
      'ลบข้อมูลไม่สำเร็จ'
  }
}

/* =========================================================
   NAVIGATION
========================================================= */

const backToTransfers = () =>
  router.push(
    '/curriculum-transfers',
  )

/* =========================================================
   WATCH
========================================================= */

watch(
  curriculumTransferId,
  load,
)

onMounted(load)
</script>

<template>
  <section class="page-shell">

    <!-- ==================================================
         STEP
    =================================================== -->

    <div class="step-card">
      <span class="step-number">
        ขั้นตอนที่ 2
      </span>

      <div>
        <h1>
          เทียบรายวิชาหลักสูตรเก่า-ใหม่
        </h1>

        <p>
          เลือกคู่รายวิชาจากโครงสร้างหลักสูตรเก่าและหลักสูตรใหม่
          แล้วบันทึกผลการเทียบรายวิชา
        </p>
      </div>
    </div>

    <!-- ==================================================
         NO CONTEXT
    =================================================== -->

    <div
      v-if="!curriculumTransferId"
      class="warning-card"
    >
      <h2>
        ยังไม่ได้เลือกคู่หลักสูตรสำหรับเทียบรายวิชา
      </h2>

      <p>
        กรุณาเลือกหลักสูตรเก่า
        หลักสูตรใหม่ และสาขาที่ต้องการเทียบก่อน
      </p>

      <button
        class="primary bg-blue-600 text-white hover:bg-blue-700"
        type="button"
        @click="backToTransfers"
      >
        กลับไปเลือกชุดเทียบ
      </button>
    </div>

    <!-- ==================================================
         CONTEXT
    =================================================== -->

    <template v-else>

      <div class="context-card rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

        <!-- OLD -->
        <div class="context-side">
          <span class="context-label">
            หลักสูตรเก่า
          </span>

          <strong>
            {{
              curriculumLabel(
                oldCurriculum,
                oldMajor,
              )
            }}
          </strong>

          <span class="major-name">
            สาขา:
            {{
              context
                ?.oldMajorNameTh ||
              oldMajor
                ?.majorNameTh ||
              'กำลังโหลดข้อมูล...'
            }}
          </span>

          <small>
            รายวิชาในโครงสร้าง
            {{ oldCourses.length }}
            วิชา
          </small>
        </div>

        <!-- DIRECTION -->
        <div class="direction">
          <span>→</span>
          <small>
            เทียบกับ
          </small>
        </div>

        <!-- NEW -->
        <div class="context-side">
          <span class="context-label">
            หลักสูตรใหม่
          </span>

          <strong>
            {{
              curriculumLabel(
                newCurriculum,
                newMajor,
              )
            }}
          </strong>

          <span class="major-name">
            สาขา:
            {{
              context
                ?.newMajorNameTh ||
              newMajor
                ?.majorNameTh ||
              'กำลังโหลดข้อมูล...'
            }}
          </span>

          <small>
            รายวิชาในโครงสร้าง
            {{ newCourses.length }}
            วิชา
          </small>
        </div>

        <!-- STATUS -->
        <div class="context-status">
          <span class="context-label">
            สถานะ
          </span>

          <span
            class="status inline-flex rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700"
            :class="context ?.status ?.toLowerCase()"
          >
            {{
              context?.status ||
              '-'
            }}
          </span>
        </div>
      </div>

      <!-- ==================================================
           MESSAGE
      =================================================== -->

      <p
        v-if="error"
        class="message error rounded-lg px-3.5 py-3 text-red-700"
      >
        {{ error }}
      </p>

      <p
        v-if="success"
        class="message success rounded-lg px-3.5 py-3 bg-green-600 text-white hover:bg-green-700"
      >
        {{ success }}
      </p>

      <!-- ==================================================
           TABLE
      =================================================== -->

      <div class="content-card">

        <header class="section-header">
          <div>
            <h2>
              ผลการเทียบรายวิชา
            </h2>

            <p>
              รายการผลการเทียบรายวิชาที่บันทึกไว้ในชุดเทียบนี้
            </p>
          </div>

          <div class="section-actions">
            <button
              type="button"
              @click="
                backToTransfers
              "
            >
              กลับไปชุดเทียบ
            </button>

            <button
              v-if="canManage"
              type="button"
              :disabled="
                loading ||
                !sameCodePotentialCount
              "
              @click="openAutoMatchModal"
            >
              จับคู่รหัสเหมือนกัน
            </button>

            <button
              v-if="canManage"
              class="primary bg-blue-600 text-white hover:bg-blue-700"
              type="button"
              :disabled="
                loading ||
                !oldCourses.length ||
                !newCourses.length
              "
              @click="
                openCreateModal
              "
            >
              เพิ่มคู่เทียบเอง
            </button>
          </div>
        </header>

        <div class="table-wrap overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table>
            <thead>
              <tr>
                <th>
                  รายวิชาเก่า
                </th>

                <th class="arrow-heading">
                  เทียบ
                </th>

                <th>
                  รายวิชาใหม่
                </th>

                <th>
                  สถานะ
                </th>

                <th class="actions-heading">
                  การจัดการ
                </th>
              </tr>
            </thead>

            <tbody>

              <tr v-if="loading">
                <td
                  colspan="5"
                  class="empty text-center text-slate-500"
                >
                  กำลังโหลดข้อมูล...
                </td>
              </tr>

              <tr
                v-else-if="
                  items.length === 0
                "
              >
                <td
                  colspan="5"
                  class="empty text-center text-slate-500"
                >
                  ยังไม่มีผลการเทียบรายวิชา
                </td>
              </tr>

              <tr
                v-for="item in items"
                v-else
                :key="
                  item.courseTransferId
                "
              >
                <td class="course-cell">
                  {{
                    oldTransferLabel(
                      item,
                    )
                  }}
                </td>

                <td class="table-arrow">
                  →
                </td>

                <td class="course-cell">
                  {{
                    newTransferLabel(
                      item,
                    )
                  }}
                </td>

                <td>
                  <span
                    class="status inline-flex rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700"
                    :class="item.status .toLowerCase()"
                  >
                    {{ item.status }}
                  </span>
                </td>

                <td class="row-actions flex flex-wrap items-center justify-end gap-2">
                  <button
                    v-if="canManage"
                    type="button"
                    @click="
                      edit(item)
                    "
                  >
                    แก้ไข
                  </button>

                  <button
                    v-if="canManage"
                    class="danger bg-red-600 text-white hover:bg-red-700"
                    type="button"
                    @click="
                      remove(
                        item.courseTransferId,
                      )
                    "
                  >
                    ลบ
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- ==================================================
         CREATE MODAL
    =================================================== -->

    <div
      v-if="canManage && createOpen"
      class="backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      @click.self="
        closeCreateModal
      "
    >
      <form
        class="modal-form create-modal"
        @submit.prevent="saveAll"
      >

        <header class="modal-header">
          <div>
            <h2>
              เพิ่มคู่เทียบรายวิชาเก่า-ใหม่
            </h2>

            <p>
              ค้นหาด้วยรหัส ชื่อรายวิชา
              ชื่อภาษาอังกฤษ หรือปีรายวิชา
            </p>
          </div>

          <button
            class="icon-button"
            type="button"
            @click="
              closeCreateModal
            "
          >
            ปิด
          </button>
        </header>

        <!-- Context summary -->
        <div class="modal-context">
          <div>
            <small>
              หลักสูตรเก่า
            </small>

            <strong>
              {{
                curriculumLabel(
                  oldCurriculum,
                  oldMajor,
                )
              }}
            </strong>

            <span>
              {{
                oldMajor
                  ?.majorNameTh ||
                '-'
              }}
            </span>
          </div>

          <span class="modal-arrow">
            →
          </span>

          <div>
            <small>
              หลักสูตรใหม่
            </small>

            <strong>
              {{
                curriculumLabel(
                  newCurriculum,
                  newMajor,
                )
              }}
            </strong>

            <span>
              {{
                newMajor
                  ?.majorNameTh ||
                '-'
              }}
            </span>
          </div>
        </div>

        <p
          v-if="createError"
          class="message error rounded-lg px-3.5 py-3 text-red-700"
        >
          {{ createError }}
        </p>

        <p
          v-if="autoMatchSummaryText"
          class="message auto-summary rounded-lg px-3.5 py-3"
        >
          {{ autoMatchSummaryText }}
        </p>

        <!-- ==================================================
             ROWS
        =================================================== -->

        <div class="transfer-rows">

          <div
            v-for="
              (
                row,
                index
              ) in transferRows
            "
            :key="index"
            class="transfer-row"
          >

            <span class="row-number">
              {{ index + 1 }}
            </span>

            <!-- OLD -->
            <div class="picker-field">
              <label>
                รายวิชาเก่า
              </label>

              <div class="course-picker">

                <div
                  v-if="
                    row.oldCourseId
                  "
                  class="selected-course"
                >
                  <span>
                    {{
                      selectedOldCourseLabel(
                        row,
                      )
                    }}
                  </span>

                  <button
                    type="button"
                    @click="
                      clearOldCourse(
                        row,
                      )
                    "
                  >
                    เปลี่ยน
                  </button>
                </div>

                <template v-else>
                  <input
                    v-model="
                      row.oldKeyword
                    "
                    type="search"
                    autocomplete="off"
                    placeholder="รหัส / ชื่อ / ปีรายวิชา"
                  />

                  <div class="picker-results">

                    <button
                      v-for="
                        course in
                        filteredOldCoursesForRow(
                          row,
                        )
                      "
                      :key="
                        course.courseId
                      "
                      type="button"
                      class="course-option"
                      @click="
                        selectOldCourse(
                          row,
                          course,
                        )
                      "
                    >
                      <div>
                        <strong>
                          {{
                            course.courseCode ||
                            `#${course.courseId}`
                          }}
                        </strong>

                        <span>
                          {{
                            course.courseNameTh
                          }}
                        </span>
                      </div>

                      <small>
                        {{
                          courseMeta(
                            course,
                          )
                        }}
                      </small>
                    </button>

                    <p
                      v-if="
                        !filteredOldCoursesForRow(
                          row,
                        ).length
                      "
                      class="no-result"
                    >
                      ไม่พบรายวิชา
                    </p>
                  </div>
                </template>
              </div>
            </div>

            <!-- NEW -->
            <div class="picker-field">
              <label>
                รายวิชาใหม่
              </label>

              <div class="course-picker">

                <div
                  v-if="
                    row.newCourseId
                  "
                  class="selected-course"
                >
                  <span>
                    {{
                      selectedNewCourseLabel(
                        row,
                      )
                    }}
                  </span>

                  <button
                    type="button"
                    @click="
                      clearNewCourse(
                        row,
                      )
                    "
                  >
                    เปลี่ยน
                  </button>
                </div>

                <template v-else>
                  <input
                    v-model="
                      row.newKeyword
                    "
                    type="search"
                    autocomplete="off"
                    placeholder="รหัส / ชื่อ / ปีรายวิชา"
                  />

                  <div class="picker-results">

                    <button
                      v-for="
                        course in
                        filteredNewCoursesForRow(
                          row,
                        )
                      "
                      :key="
                        course.courseId
                      "
                      type="button"
                      class="course-option"
                      @click="
                        selectNewCourse(
                          row,
                          course,
                        )
                      "
                    >
                      <div>
                        <strong>
                          {{
                            course.courseCode ||
                            `#${course.courseId}`
                          }}
                        </strong>

                        <span>
                          {{
                            course.courseNameTh
                          }}
                        </span>
                      </div>

                      <small>
                        {{
                          courseMeta(
                            course,
                          )
                        }}
                      </small>
                    </button>

                    <p
                      v-if="
                        !filteredNewCoursesForRow(
                          row,
                        ).length
                      "
                      class="no-result"
                    >
                      ไม่พบรายวิชา
                    </p>
                  </div>
                </template>
              </div>
            </div>

            <!-- SIDE -->
            <div class="row-side">

              <span
                v-if="row.autoMatched"
                class="auto-badge"
              >
                AUTO
              </span>

              <small
                v-if="
                  rowStatusText(
                    row,
                  )
                "
                class="row-warning"
              >
                {{
                  rowStatusText(
                    row,
                  )
                }}
              </small>

              <button
                class="danger remove-row bg-red-600 text-white hover:bg-red-700"
                type="button"
                @click="
                  removeRow(index)
                "
              >
                ลบแถว
              </button>
            </div>
          </div>
        </div>

        <!-- ==================================================
             CREATE ACTION
        =================================================== -->

        <div class="modal-actions">

          <button
            type="button"
            @click="addRow"
          >
            เพิ่มแถว
          </button>

          <div class="action-spacer" />

          <button
            type="button"
            :disabled="saving"
            @click="
              closeCreateModal
            "
          >
            ยกเลิก
          </button>

          <button
            class="primary bg-blue-600 text-white hover:bg-blue-700"
            type="submit"
            :disabled="saving"
          >
            {{
              saving
                ? 'กำลังบันทึก...'
                : `บันทึกทั้งหมด (${transferRows.length})`
            }}
          </button>
        </div>
      </form>
    </div>

    <!-- ==================================================
         EDIT MODAL
    =================================================== -->

    <div
      v-if="canManage && editOpen"
      class="backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      @click.self="
        editOpen = false
      "
    >
      <form
        class="modal-form edit-modal"
        @submit.prevent="
          saveEdit
        "
      >
        <header class="modal-header">
          <div>
            <h2>
              แก้ไขผลการเทียบรายวิชา
            </h2>

            <p>
              แก้ไขคู่รายวิชาเก่าและรายวิชาใหม่
            </p>
          </div>

          <button
            type="button"
            @click="
              editOpen = false
            "
          >
            ปิด
          </button>
        </header>

        <!-- OLD EDIT -->
        <div class="picker-field">
          <label>
            รายวิชาเก่า
          </label>

          <div
            v-if="
              editForm.oldCourseId
            "
            class="selected-course"
          >
            <span>
              {{
                oldCourseMap.get(
                  editForm.oldCourseId,
                )
                  ? courseLabel(
                      oldCourseMap.get(
                        editForm.oldCourseId,
                      )!,
                    )
                  : editOldKeyword
              }}
            </span>

            <button
              type="button"
              @click="
                clearEditOldCourse
              "
            >
              เปลี่ยน
            </button>
          </div>

          <template v-else>
            <input
              v-model="
                editOldKeyword
              "
              type="search"
              placeholder="รหัส / ชื่อ / ปีรายวิชา"
            />

            <div class="picker-results edit-results">
              <button
                v-for="
                  course in
                  filteredEditOldCourses
                "
                :key="
                  course.courseId
                "
                type="button"
                class="course-option"
                @click="
                  selectEditOldCourse(
                    course,
                  )
                "
              >
                <div>
                  <strong>
                    {{
                      course.courseCode ||
                      `#${course.courseId}`
                    }}
                  </strong>

                  <span>
                    {{
                      course.courseNameTh
                    }}
                  </span>
                </div>

                <small>
                  {{
                    courseMeta(
                      course,
                    )
                  }}
                </small>
              </button>
            </div>
          </template>
        </div>

        <!-- NEW EDIT -->
        <div class="picker-field">
          <label>
            รายวิชาใหม่
          </label>

          <div
            v-if="
              editForm.newCourseId
            "
            class="selected-course"
          >
            <span>
              {{
                newCourseMap.get(
                  editForm.newCourseId,
                )
                  ? courseLabel(
                      newCourseMap.get(
                        editForm.newCourseId,
                      )!,
                    )
                  : editNewKeyword
              }}
            </span>

            <button
              type="button"
              @click="
                clearEditNewCourse
              "
            >
              เปลี่ยน
            </button>
          </div>

          <template v-else>
            <input
              v-model="
                editNewKeyword
              "
              type="search"
              placeholder="รหัส / ชื่อ / ปีรายวิชา"
            />

            <div class="picker-results edit-results">
              <button
                v-for="
                  course in
                  filteredEditNewCourses
                "
                :key="
                  course.courseId
                "
                type="button"
                class="course-option"
                @click="
                  selectEditNewCourse(
                    course,
                  )
                "
              >
                <div>
                  <strong>
                    {{
                      course.courseCode ||
                      `#${course.courseId}`
                    }}
                  </strong>

                  <span>
                    {{
                      course.courseNameTh
                    }}
                  </span>
                </div>

                <small>
                  {{
                    courseMeta(
                      course,
                    )
                  }}
                </small>
              </button>
            </div>
          </template>
        </div>

        <!-- STATUS -->
        <label class="status-field">
          สถานะ

          <select
            v-model="
              editForm.status
            "
          >
            <option value="ACTIVE">
              ACTIVE
            </option>

            <option value="INACTIVE">
              INACTIVE
            </option>
          </select>
        </label>

        <!-- ACTION -->
        <div class="form-actions flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            :disabled="saving"
            @click="
              editOpen = false
            "
          >
            ยกเลิก
          </button>

          <button
            class="primary bg-blue-600 text-white hover:bg-blue-700"
            type="submit"
            :disabled="saving"
          >
            {{
              saving
                ? 'กำลังบันทึก...'
                : 'บันทึก'
            }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
/* =========================================================
   PAGE
========================================================= */

.page-shell {
  display: grid;
  gap: 20px;

  color: #1e293b;
}

.step-card,
.context-card,
.content-card,
.warning-card {
  border: 1px solid #e2e8f0;
  border-radius: 14px;

  background: #fff;

  box-shadow:
    0 1px 3px
    #0f172a0d;
}

/* =========================================================
   STEP
========================================================= */

.step-card {
  display: flex;
  align-items: flex-start;

  gap: 18px;

  padding: 22px 24px;

  border-left:
    5px solid #2563eb;
}

.step-number {
  flex: 0 0 auto;

  padding: 7px 12px;

  border-radius: 999px;

  background: #dbeafe;

  color: #1d4ed8;

  font-weight: 700;
}

/* =========================================================
   TEXT
========================================================= */

h1,
h2,
p {
  margin: 0;
}

h1 {
  margin-bottom: 6px;

  font-size: 26px;
}

h2 {
  margin-bottom: 5px;

  font-size: 20px;
}

p {
  color: #64748b;

  line-height: 1.6;
}

/* =========================================================
   WARNING
========================================================= */

.warning-card {
  padding: 28px;

  text-align: center;
}

.warning-card .primary {
  margin-top: 18px;
}

/* =========================================================
   CONTEXT
========================================================= */

.context-card {
  display: grid;

  grid-template-columns:
    minmax(0, 1fr)
    80px
    minmax(0, 1fr)
    minmax(100px, auto);

  align-items: center;

  gap: 18px;

  padding: 20px 24px;
}

.context-side {
  display: grid;

  gap: 5px;
}

.context-side strong {
  color: #0f172a;
}

.context-side small {
  color: #64748b;
}

.context-label {
  color: #64748b;

  font-size: 16px;
}

.major-name {
  color: #334155;

  font-size: 15px;
}

.direction {
  display: grid;
  place-items: center;

  gap: 2px;

  color: #94a3b8;

  text-align: center;
}

.direction span {
  font-size: 24px;
}

.direction small {
  font-size: 11px;
}

.context-status {
  display: grid;

  gap: 6px;
}

/* =========================================================
   CONTENT
========================================================= */

.content-card {
  padding: 22px 24px;
}

.section-header,
.form-actions,
.modal-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 12px;
}

.section-actions {
  display: flex;

  gap: 8px;
}

/* =========================================================
   TABLE
========================================================= */

.table-wrap {
  margin-top: 18px;

  overflow-x: auto;
}

table {
  width: 100%;

  border-collapse: collapse;
}

th,
td {
  padding: 13px 12px;

  border-bottom:
    1px solid #e2e8f0;

  text-align: left;
  vertical-align: middle;
}

th {
  background: #f8fafc;

  color: #475569;

  font-size: 15px;
}

.course-cell {
  font-weight: 600;
}

.arrow-heading,
.table-arrow {
  width: 55px;

  color: #94a3b8;

  text-align: center;
}

.table-arrow {
  font-size: 18px;
}

.actions-heading {
  min-width: 150px;
}

.row-actions {
  min-width: 150px;

  white-space: nowrap;
}

/* =========================================================
   BUTTON
========================================================= */

button {
  padding: 9px 13px;

  border:
    1px solid #cbd5e1;
  border-radius: 8px;

  background: #fff;

  color: #334155;

  cursor: pointer;

  font: inherit;
  font-weight: 600;
}

button:disabled {
  cursor: not-allowed;

  opacity: 0.6;
}

.primary {
  border-color: #2563eb;

  background: #2563eb;

  color: #fff;
}

.danger {
  border-color: #fecaca;

  background: #fff1f2;

  color: #be123c;
}

/* =========================================================
   STATUS
========================================================= */

.status {
  display: inline-block;

  padding: 4px 9px;

  border-radius: 999px;

  background: #f1f5f9;

  font-size: 12px;
  font-weight: 700;
}

.status.active {
  background: #dcfce7;

  color: #166534;
}

.status.inactive {
  background: #f1f5f9;

  color: #64748b;
}

/* =========================================================
   MESSAGE
========================================================= */

.message {
  padding: 11px 13px;

  border-radius: 8px;
}

.error {
  background: #fef2f2;

  color: #b91c1c;
}

.success {
  background: #f0fdf4;

  color: #166534;
}

.auto-summary {
  background: #eff6ff;
  color: #1e40af;
}

.empty {
  padding: 28px;

  color: #64748b;

  text-align: center;
}

/* =========================================================
   BACKDROP
========================================================= */

.backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;

  display: grid;
  place-items: center;

  padding: 20px;

  background: #0f172a88;
}

/* =========================================================
   MODAL
========================================================= */

.modal-form {
  display: grid;

  gap: 16px;

  width:
    min(700px, 100%);

  max-height: 92vh;

  overflow-y: auto;

  padding: 24px;

  border-radius: 14px;

  background: #fff;
}

.create-modal {
  width:
    min(1150px, 100%);
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;

  gap: 16px;
}

/* =========================================================
   MODAL CONTEXT
========================================================= */

.modal-context {
  display: grid;

  grid-template-columns:
    1fr
    auto
    1fr;

  align-items: center;

  gap: 16px;

  padding: 14px;

  border:
    1px solid #dbeafe;
  border-radius: 12px;

  background: #eff6ff;
}

.modal-context > div {
  display: grid;

  gap: 3px;
}

.modal-context small {
  color: #64748b;
}

.modal-context strong {
  color: #1e3a8a;
}

.modal-context span {
  color: #475569;

  font-size: 16px;
}

.modal-arrow {
  color: #2563eb !important;

  font-size: 22px !important;
  font-weight: 700;
}

/* =========================================================
   FORM
========================================================= */

.picker-field,
.status-field {
  display: grid;

  gap: 7px;

  color: #334155;

  font-weight: 600;
}

input,
select {
  box-sizing: border-box;

  width: 100%;
  min-width: 0;

  padding: 10px 12px;

  border:
    1px solid #cbd5e1;
  border-radius: 8px;

  background: #fff;

  font: inherit;
}

input:focus,
select:focus {
  border-color: #2563eb;

  outline: none;

  box-shadow:
    0 0 0 3px
    rgb(37 99 235 / 10%);
}

/* =========================================================
   COURSE PICKER
========================================================= */

.course-picker {
  display: grid;

  gap: 8px;
}

.picker-results {
  display: grid;

  gap: 6px;

  max-height: 230px;

  overflow-y: auto;

  padding: 8px;

  border:
    1px solid #e2e8f0;
  border-radius: 10px;

  background: #f8fafc;
}

.edit-results {
  max-height: 250px;
}

.course-option {
  display: flex;

  width: 100%;

  align-items: center;
  justify-content: space-between;

  gap: 12px;

  padding: 10px 12px;

  border:
    1px solid #e2e8f0;

  background: #fff;

  text-align: left;
}

.course-option:hover {
  border-color: #2563eb;

  background: #eff6ff;
}

.course-option > div {
  display: grid;

  gap: 2px;
}

.course-option strong {
  color: #1d4ed8;
}

.course-option span {
  color: #334155;

  font-weight: 500;
}

.course-option small {
  flex: 0 0 auto;

  color: #64748b;

  font-weight: 500;
}

/* =========================================================
   SELECTED COURSE
========================================================= */

.selected-course {
  display: flex;

  align-items: center;
  justify-content: space-between;

  gap: 10px;

  min-height: 42px;

  padding: 9px 10px;

  border:
    1px solid #bfdbfe;
  border-radius: 10px;

  background: #eff6ff;

  color: #1e3a8a;

  font-weight: 700;
}

.selected-course button {
  flex: 0 0 auto;

  border-color: #bfdbfe;

  background: #fff;

  color: #1d4ed8;
}

.no-result {
  padding: 8px;

  color: #64748b;

  font-size: 16px;
}

/* =========================================================
   TRANSFER ROWS
========================================================= */

.transfer-rows {
  display: grid;

  gap: 12px;

  max-height: 52vh;

  overflow-y: auto;

  padding-right: 5px;
}

.transfer-row {
  display: grid;

  grid-template-columns:
    36px
    minmax(0, 1fr)
    minmax(0, 1fr)
    110px;

  align-items: start;

  gap: 12px;

  padding: 14px;

  border:
    1px solid #e2e8f0;
  border-radius: 10px;
}

.row-number {
  align-self: center;

  display: grid;
  place-items: center;

  width: 30px;
  height: 30px;

  border-radius: 50%;

  background: #e2e8f0;

  font-weight: 700;
}

.row-side {
  display: grid;

  gap: 6px;
}

.auto-badge {
  justify-self: start;
  padding: 3px 8px;
  border-radius: 999px;
  background: #dbeafe;
  color: #1d4ed8;
  font-size: 11px;
  font-weight: 700;
}

.row-warning {
  color: #b91c1c;

  font-size: 12px;
  font-weight: 700;
}

/* =========================================================
   ACTIONS
========================================================= */

.form-actions,
.modal-actions {
  justify-content: flex-end;

  padding-top: 12px;

  border-top:
    1px solid #e2e8f0;
}

.action-spacer {
  flex: 1;
}

/* =========================================================
   RESPONSIVE
========================================================= */

@media (max-width: 900px) {
  .context-card {
    grid-template-columns:
      1fr
      1fr;
  }

  .direction {
    display: none;
  }

  .transfer-row {
    grid-template-columns:
      36px
      1fr;
  }

  .picker-field,
  .row-side {
    grid-column: 2;
  }
}

@media (max-width: 650px) {
  .step-card,
  .section-header,
  .modal-header,
  .modal-actions,
  .form-actions {
    align-items: stretch;

    flex-direction: column;
  }

  .context-card,
  .modal-context {
    grid-template-columns:
      1fr;
  }

  .modal-arrow {
    text-align: center;
  }

  .section-actions {
    flex-direction: column;
  }

  .content-card {
    padding: 18px;
  }

  .action-spacer {
    display: none;
  }

  .course-option {
    align-items: flex-start;

    flex-direction: column;
  }
}
</style>
