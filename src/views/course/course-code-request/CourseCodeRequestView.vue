<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from 'vue'
import { isAxiosError } from 'axios'
import { useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { courseService } from '@/services/courseService'
import { courseCodeRequestService } from '@/services/courseCodeRequestService'

import type { Course } from '@/models/course'
import type {
  CourseCodeRequest,
  CreateCourseCodeRequestRequest,
} from '@/models/course-code-request'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const canManage = computed(() =>
  (authStore.user?.roles ?? []).some(
    (role) => role === 'Staff' || role === 'Admin',
  ),
)

const contextualCourseId = computed(() => {
  const value = Number(route.query.courseId)

  return Number.isInteger(value) && value > 0
    ? value
    : null
})

const isContextual = computed(
  () => contextualCourseId.value !== null,
)

/* =========================================================
   DATA
========================================================= */

const requests = ref<CourseCodeRequest[]>([])
const courses = ref<Course[]>([])

const loading = ref(false)
const saving = ref(false)
const errorMessage = ref('')

const isFormOpen = ref(false)
const editingId = ref<number | null>(null)

/* =========================================================
   FILTERS
========================================================= */

/*
  ช่องค้นหารายวิชา
  - พิมพ์เองได้
  - เลือก dropdown ได้
*/
const courseFilterInput = ref('')
const debouncedCourseFilter = ref('')

/*
  ช่องค้นหาหน่วยงาน
  - พิมพ์เองได้
  - เลือก dropdown ได้
  - รายการมาจาก CourseCodeRequest.requesterUnit
*/
const unitFilterInput = ref('')
const debouncedUnitFilter = ref('')

const showCourseDropdown = ref(false)
const showUnitDropdown = ref(false)
const showCoursePickerDropdown = ref(false)

let courseFilterTimer: ReturnType<typeof setTimeout> | undefined
let unitFilterTimer: ReturnType<typeof setTimeout> | undefined
let courseBlurTimer: ReturnType<typeof setTimeout> | undefined
let unitBlurTimer: ReturnType<typeof setTimeout> | undefined
let coursePickerBlurTimer: ReturnType<typeof setTimeout> | undefined

/* =========================================================
   FORM
========================================================= */

const coursePickerKeyword = ref('')

const form = reactive<CreateCourseCodeRequestRequest>({
  courseId: 0,
  requesterUnit: '',
  requestDate: null,
  sourceDetail: null,
  remark: null,
})

/* =========================================================
   HELPERS
========================================================= */

const normalizeSearch = (value: unknown) =>
  String(value ?? '')
    .trim()
    .toLocaleLowerCase('th')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const getLocalDate = () => {
  const now = new Date()

  return new Date(
    now.getTime() - now.getTimezoneOffset() * 60_000,
  )
    .toISOString()
    .slice(0, 10)
}

const courseLabel = (course: Course) => {
  const code =
    course.courseCode?.trim() || `#${course.courseId}`

  const name =
    course.courseNameTh?.trim() || 'ไม่ระบุชื่อรายวิชา'

  return `${code} - ${name}`
}

const matchesCourseKeyword = (
  course: Course,
  keyword: string,
) => {
  const normalizedKeyword = normalizeSearch(keyword)

  if (!normalizedKeyword) return true

  const searchable = normalizeSearch([
    course.courseCode,
    course.courseNameTh,
    course.courseNameEn,
    course.courseId,
    course.courseYear,
  ].filter(Boolean).join(' '))

  return searchable.includes(normalizedKeyword)
}

/* =========================================================
   SELECTED COURSE
========================================================= */

const selectedCourse = computed(() =>
  courses.value.find(
    (course) =>
      course.courseId === contextualCourseId.value,
  ),
)

const selectedFormCourse = computed(() =>
  courses.value.find(
    (course) => course.courseId === form.courseId,
  ) ?? null,
)

/* =========================================================
   COURSE FILTER DROPDOWN
========================================================= */

const courseFilterOptions = computed(() => {
  const keyword = courseFilterInput.value

  if (!keyword.trim()) {
    return courses.value.slice(0, 20)
  }

  return courses.value
    .filter((course) =>
      matchesCourseKeyword(course, keyword),
    )
    .slice(0, 20)
})

const selectCourseFilter = (course: Course) => {
  const label = courseLabel(course)

  courseFilterInput.value = label
  debouncedCourseFilter.value = normalizeSearch(label)

  showCourseDropdown.value = false
}

const openCourseDropdown = () => {
  if (courseBlurTimer) {
    clearTimeout(courseBlurTimer)
  }

  showCourseDropdown.value = true
}

const closeCourseDropdown = () => {
  courseBlurTimer = setTimeout(() => {
    showCourseDropdown.value = false
  }, 150)
}

/* =========================================================
   UNIT OPTIONS
   มาจาก CourseCodeRequest เท่านั้น
========================================================= */

const unitOptions = computed(() => {
  const values = requests.value
    .map((item) => item.requesterUnit?.trim())
    .filter(
      (value): value is string =>
        Boolean(value),
    )

  return [...new Set(values)].sort((a, b) =>
    a.localeCompare(b, 'th'),
  )
})

const filteredUnitOptions = computed(() => {
  const keyword = normalizeSearch(unitFilterInput.value)

  if (!keyword) {
    return unitOptions.value.slice(0, 20)
  }

  return unitOptions.value
    .filter((unit) =>
      normalizeSearch(unit).includes(keyword),
    )
    .slice(0, 20)
})

const selectUnitFilter = (unit: string) => {
  unitFilterInput.value = unit
  debouncedUnitFilter.value = normalizeSearch(unit)

  showUnitDropdown.value = false
}

const openUnitDropdown = () => {
  if (unitBlurTimer) {
    clearTimeout(unitBlurTimer)
  }

  showUnitDropdown.value = true
}

const closeUnitDropdown = () => {
  unitBlurTimer = setTimeout(() => {
    showUnitDropdown.value = false
  }, 150)
}

/* =========================================================
   DEBOUNCE FILTER
========================================================= */

watch(courseFilterInput, (value) => {
  if (courseFilterTimer) {
    clearTimeout(courseFilterTimer)
  }

  courseFilterTimer = setTimeout(() => {
    debouncedCourseFilter.value =
      normalizeSearch(value)
  }, 350)
})

watch(unitFilterInput, (value) => {
  if (unitFilterTimer) {
    clearTimeout(unitFilterTimer)
  }

  unitFilterTimer = setTimeout(() => {
    debouncedUnitFilter.value =
      normalizeSearch(value)
  }, 350)
})

/* =========================================================
   FILTER TABLE
========================================================= */

const visibleRequests = computed(() => {
  const courseKeyword =
    debouncedCourseFilter.value

  const unitKeyword =
    debouncedUnitFilter.value

  return requests.value.filter((item) => {
    /*
      ถ้าเข้าหน้านี้มาจาก Course โดยตรง
      ให้แสดงเฉพาะ Course นั้น
    */
    if (
      contextualCourseId.value !== null &&
      item.courseId !== contextualCourseId.value
    ) {
      return false
    }

    const courseSearchable = normalizeSearch([
      item.courseCode,
      item.courseNameTh,
      item.courseId,
    ].filter(Boolean).join(' '))

    const unitSearchable =
      normalizeSearch(item.requesterUnit)

    const matchesCourse =
      !courseKeyword ||
      courseSearchable.includes(courseKeyword)

    const matchesUnit =
      !unitKeyword ||
      unitSearchable.includes(unitKeyword)

    return matchesCourse && matchesUnit
  })
})

/* =========================================================
   COURSE PICKER IN FORM
========================================================= */

const filteredPickerCourses = computed(() => {
  const keyword = coursePickerKeyword.value

  if (!keyword.trim()) {
    return courses.value.slice(0, 20)
  }

  return courses.value
    .filter((course) =>
      matchesCourseKeyword(course, keyword),
    )
    .slice(0, 20)
})

const openCoursePickerDropdown = () => {
  if (coursePickerBlurTimer) {
    clearTimeout(coursePickerBlurTimer)
  }

  showCoursePickerDropdown.value = true
}

const closeCoursePickerDropdown = () => {
  coursePickerBlurTimer = setTimeout(() => {
    showCoursePickerDropdown.value = false
  }, 150)
}

const selectCourseForForm = (course: Course) => {
  form.courseId = course.courseId
  coursePickerKeyword.value = courseLabel(course)
  showCoursePickerDropdown.value = false
}

const clearSelectedCourse = () => {
  form.courseId = 0
  coursePickerKeyword.value = ''
  showCoursePickerDropdown.value = true
}

/* =========================================================
   LOAD DATA
========================================================= */

const loadCourses = async () => {
  const pageSize = 500
  const loadedCourses: Course[] = []
  let pageIndex = 1
  let totalCount = 0

  do {
    const response = await courseService.getAll({
      courseType: 0,
      pageIndex,
      pageSize,
    })

    loadedCourses.push(...response.data.data)
    totalCount = response.data.totalCount
    pageIndex += 1
  } while (
    loadedCourses.length < totalCount
  )

  courses.value = loadedCourses
}

const loadRequests = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    /*
      โหลดข้อมูล CourseCodeRequest มาไว้ก่อน
      จากนั้น filter หน้าเว็บด้วย debounce

      ทำให้:
      - ไม่ต้องมีปุ่มค้นหา
      - พิมพ์แล้วกรองได้ทันที
      - dropdown หน่วยงานสร้างจากข้อมูลจริง
    */
    const pageSize = 100
    const loadedRequests: CourseCodeRequest[] = []
    let pageIndex = 1
    let totalCount = 0

    do {
      const response =
        await courseCodeRequestService.getAll({
          pageIndex,
          pageSize,
        })

      loadedRequests.push(...response.data.data)
      totalCount = response.data.totalCount
      pageIndex += 1
    } while (
      loadedRequests.length < totalCount
    )

    requests.value = loadedRequests
  } catch {
    errorMessage.value =
      'โหลดข้อมูลการนำรายวิชาไปใช้ไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

/* =========================================================
   CLEAR FILTERS
========================================================= */

const clearFilters = () => {
  courseFilterInput.value = ''
  debouncedCourseFilter.value = ''

  unitFilterInput.value = ''
  debouncedUnitFilter.value = ''

  showCourseDropdown.value = false
  showUnitDropdown.value = false
}

/* =========================================================
   FORM
========================================================= */

const resetForm = () => {
  editingId.value = null

  Object.assign(form, {
    courseId:
      contextualCourseId.value ?? 0,

    requesterUnit: '',
    requestDate: getLocalDate(),
    sourceDetail: null,
    remark: null,
  })

  const currentCourse =
    courses.value.find(
      (course) =>
        course.courseId === form.courseId,
    )

  coursePickerKeyword.value =
    currentCourse
      ? courseLabel(currentCourse)
      : ''

  showCoursePickerDropdown.value = false
}

const openCreateForm = () => {
  resetForm()
  isFormOpen.value = true
}

const openEditForm = (
  item: CourseCodeRequest,
) => {
  editingId.value =
    item.courseCodeRequestId

  Object.assign(form, {
    courseId: item.courseId,
    requesterUnit: item.requesterUnit ?? '',
    requestDate:
      item.requestDate?.slice(0, 10) ?? null,
    sourceDetail: item.sourceDetail,
    remark: item.remark,
  })

  const currentCourse =
    courses.value.find(
      (course) =>
        course.courseId === item.courseId,
    )

  coursePickerKeyword.value =
    currentCourse
      ? courseLabel(currentCourse)
      : `${item.courseCode ?? ''} ${
          item.courseNameTh ?? ''
        }`.trim()

  showCoursePickerDropdown.value = false
  isFormOpen.value = true
}

/* =========================================================
   SUBMIT
========================================================= */

const submitForm = async () => {
  errorMessage.value = ''

  if (contextualCourseId.value !== null) {
    form.courseId = contextualCourseId.value
  }

  if (form.courseId <= 0) {
    errorMessage.value =
      'กรุณาเลือกรายวิชา'

    return
  }

  if (!form.requesterUnit.trim()) {
    errorMessage.value =
      'กรุณากรอกคณะ สาขาวิชา หรือหน่วยงานที่นำไปใช้'

    return
  }

  saving.value = true

  try {
    const payload: CreateCourseCodeRequestRequest = {
      courseId: form.courseId,
      requesterUnit:
        form.requesterUnit.trim(),
      requestDate:
        form.requestDate || null,
      sourceDetail:
        form.sourceDetail?.trim() || null,
      remark:
        form.remark?.trim() || null,
    }

    if (editingId.value !== null) {
      await courseCodeRequestService.update(
        editingId.value,
        payload,
      )
    } else {
      await courseCodeRequestService.create(
        payload,
      )
    }

    isFormOpen.value = false

    /*
      โหลดใหม่เพื่อให้:
      - ตาราง update
      - dropdown หน่วยงาน update
      เมื่อมีหน่วยงานใหม่ถูกเพิ่ม
    */
    await loadRequests()
  } catch (error) {
    const message = isAxiosError(error)
      ? error.response?.data?.message
      : null

    errorMessage.value =
      message?.includes(
        'already has a usage record',
      )
        ? 'รายวิชาและหน่วยงานนี้มีข้อมูลการนำไปใช้อยู่แล้ว'
        : 'บันทึกข้อมูลการนำรายวิชาไปใช้ไม่สำเร็จ'
  } finally {
    saving.value = false
  }
}

/* =========================================================
   DELETE
========================================================= */

const removeRequest = async (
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
    await courseCodeRequestService.remove(id)

    await loadRequests()
  } catch {
    errorMessage.value =
      'ลบข้อมูลการนำรายวิชาไปใช้ไม่สำเร็จ'
  }
}

/* =========================================================
   FORMAT
========================================================= */

const formatDate = (
  value: string | null,
) =>
  value
    ? new Intl.DateTimeFormat(
        'th-TH',
        {
          dateStyle: 'medium',
        },
      ).format(new Date(value))
    : '-'

/* =========================================================
   LIFECYCLE
========================================================= */

onMounted(async () => {
  try {
    await Promise.all([
      loadCourses(),
      loadRequests(),
    ])
  } catch {
    errorMessage.value =
      'โหลดข้อมูลสำหรับหน้านี้ไม่สำเร็จ'
  }
})

onBeforeUnmount(() => {
  if (courseFilterTimer) {
    clearTimeout(courseFilterTimer)
  }

  if (unitFilterTimer) {
    clearTimeout(unitFilterTimer)
  }

  if (courseBlurTimer) {
    clearTimeout(courseBlurTimer)
  }

  if (unitBlurTimer) {
    clearTimeout(unitBlurTimer)
  }

  if (coursePickerBlurTimer) {
    clearTimeout(coursePickerBlurTimer)
  }
})
</script>

<template>
  <section class="page">

    <!-- Breadcrumb -->
    <nav
      v-if="isContextual"
      class="breadcrumb"
    >
      <RouterLink to="/courses">
        รายวิชา
      </RouterLink>

      <span>›</span>

      <span>
        การนำรายวิชาไปใช้
      </span>
    </nav>

    <!-- Header -->
    <div class="page-header">
      <div>
        <h1>
          {{
            isContextual
              ? `การนำรายวิชาไปใช้: ${
                  selectedCourse?.courseCode ?? ''
                }`
              : 'การนำรายวิชาไปใช้'
          }}
        </h1>

        <p>
          {{
            isContextual
              ? selectedCourse?.courseNameTh
              : 'บันทึกข้อมูลคณะ สาขาวิชา หรือหน่วยงานที่นำรายวิชาไปใช้'
          }}
        </p>
      </div>

      <div class="header-actions">
        <button
          v-if="isContextual"
          type="button"
          @click="router.push('/courses')"
        >
          กลับไปรายวิชา
        </button>

        <button
          v-if="canManage"
          class="primary"
          type="button"
          @click="openCreateForm"
        >
          เพิ่มการนำไปใช้
        </button>
      </div>
    </div>

    <!-- ==================================================
         FILTERS
    =================================================== -->

    <div class="toolbar">

      <!-- Course Combobox -->
      <div
        v-if="!isContextual"
        class="filter-field combobox"
      >
        <label>
          ค้นหารหัสหรือชื่อรายวิชา
        </label>

        <div class="combobox-control">
          <input
            v-model="courseFilterInput"
            type="search"
            autocomplete="off"
            placeholder="พิมพ์หรือเลือกรายวิชา"
            @focus="openCourseDropdown"
            @blur="closeCourseDropdown"
          />

          <button
            type="button"
            class="dropdown-button"
            tabindex="-1"
            @mousedown.prevent="
              showCourseDropdown =
                !showCourseDropdown
            "
          >
            ▾
          </button>
        </div>

        <div
          v-if="showCourseDropdown"
          class="dropdown-menu"
        >
          <button
            v-for="course in courseFilterOptions"
            :key="course.courseId"
            type="button"
            class="dropdown-item"
            @mousedown.prevent="
              selectCourseFilter(course)
            "
          >
            <strong>
              {{
                course.courseCode ||
                `#${course.courseId}`
              }}
            </strong>

            <span>
              {{ course.courseNameTh }}
            </span>

            <small
              v-if="course.courseYear"
            >
              ปี {{ course.courseYear }}
            </small>
          </button>

          <div
            v-if="
              courseFilterOptions.length === 0
            "
            class="dropdown-empty"
          >
            ไม่พบรายวิชาที่ตรงกับคำค้นหา
          </div>
        </div>
      </div>

      <!-- Unit Combobox -->
      <div
        class="filter-field combobox"
      >
        <label>
          ค้นหาหน่วยงาน / สาขา / คณะ
        </label>

        <div class="combobox-control">
          <input
            v-model="unitFilterInput"
            type="search"
            autocomplete="off"
            placeholder="พิมพ์หรือเลือกหน่วยงาน"
            @focus="openUnitDropdown"
            @blur="closeUnitDropdown"
          />

          <button
            type="button"
            class="dropdown-button"
            tabindex="-1"
            @mousedown.prevent="
              showUnitDropdown =
                !showUnitDropdown
            "
          >
            ▾
          </button>
        </div>

        <div
          v-if="showUnitDropdown"
          class="dropdown-menu"
        >
          <button
            v-for="unit in filteredUnitOptions"
            :key="unit"
            type="button"
            class="dropdown-item unit-item"
            @mousedown.prevent="
              selectUnitFilter(unit)
            "
          >
            {{ unit }}
          </button>

          <div
            v-if="
              filteredUnitOptions.length === 0
            "
            class="dropdown-empty"
          >
            ไม่พบหน่วยงานที่ตรงกับคำค้นหา
          </div>
        </div>
      </div>

      <!-- ไม่มีปุ่มค้นหาแล้ว -->
      <div class="toolbar-actions">
        <button
          type="button"
          @click="clearFilters"
        >
          ล้างตัวกรอง
        </button>
      </div>
    </div>

    <!-- Filter result summary -->
    <div class="filter-summary">
      แสดง
      <strong>
        {{ visibleRequests.length }}
      </strong>
      จาก
      <strong>
        {{ requests.length }}
      </strong>
      รายการ
    </div>

    <p
      v-if="errorMessage"
      class="error"
    >
      {{ errorMessage }}
    </p>

    <!-- ==================================================
         TABLE
    =================================================== -->

    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th>รหัสรายวิชา</th>
            <th>ชื่อรายวิชา</th>
            <th>
              คณะ / สาขา / หน่วยงานที่นำไปใช้
            </th>
            <th>วันที่นำไปใช้</th>
            <th>แหล่งที่มา</th>
            <th>หมายเหตุ</th>

            <th v-if="canManage">
              จัดการ
            </th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td
              :colspan="
                canManage ? 7 : 6
              "
              class="empty"
            >
              กำลังโหลดข้อมูล...
            </td>
          </tr>

          <tr
            v-else-if="
              visibleRequests.length === 0
            "
          >
            <td
              :colspan="
                canManage ? 7 : 6
              "
              class="empty"
            >
              ไม่พบข้อมูลตามตัวกรอง
            </td>
          </tr>

          <tr
            v-for="item in visibleRequests"
            :key="
              item.courseCodeRequestId
            "
          >
            <td>
              <strong>
                {{
                  item.courseCode ||
                  `#${item.courseId}`
                }}
              </strong>
            </td>

            <td>
              {{
                item.courseNameTh ||
                '-'
              }}
            </td>

            <td>
              {{
                item.requesterUnit ||
                '-'
              }}
            </td>

            <td>
              {{
                formatDate(
                  item.requestDate,
                )
              }}
            </td>

            <td>
              {{
                item.sourceDetail ||
                '-'
              }}
            </td>

            <td>
              {{
                item.remark ||
                '-'
              }}
            </td>

            <td
              v-if="canManage"
              class="actions"
            >
              <button
                type="button"
                @click="
                  openEditForm(item)
                "
              >
                แก้ไข
              </button>

              <button
                class="danger"
                type="button"
                @click="
                  removeRequest(
                    item.courseCodeRequestId,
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

    <!-- ==================================================
         MODAL
    =================================================== -->

    <div
      v-if="isFormOpen"
      class="modal-backdrop"
      @click.self="
        isFormOpen = false
      "
    >
      <form
        class="modal form-grid"
        @submit.prevent="submitForm"
      >
        <div
          class="modal-header full"
        >
          <h2>
            {{
              editingId === null
                ? 'เพิ่ม'
                : 'แก้ไข'
            }}
            ข้อมูลการนำรายวิชาไปใช้
          </h2>

          <button
            type="button"
            @click="
              isFormOpen = false
            "
          >
            ปิด
          </button>
        </div>

        <p
          v-if="isContextual"
          class="context-note full"
        >
          {{
            selectedCourse?.courseCode
          }}
          -
          {{
            selectedCourse?.courseNameTh
          }}
        </p>

        <!-- Course picker -->
        <div
          v-if="!isContextual"
          class="course-picker full"
        >
          <label>
            รายวิชา
          </label>

          <div
            v-if="selectedFormCourse"
            class="selected-course"
          >
            <div>
              <strong>
                {{
                  selectedFormCourse.courseCode ||
                  `#${selectedFormCourse.courseId}`
                }}
              </strong>

              <span>
                {{
                  selectedFormCourse.courseNameTh
                }}
              </span>

              <small
                v-if="selectedFormCourse.courseYear"
                class="selected-course-year"
              >
                ปีรายวิชา {{ selectedFormCourse.courseYear }}
              </small>
            </div>

            <button
              type="button"
              @click="
                clearSelectedCourse
              "
            >
              เปลี่ยน
            </button>
          </div>

          <div
            v-else
            class="form-course-combobox"
          >
            <div class="combobox-control">
              <input
                v-model="coursePickerKeyword"
                type="search"
                autocomplete="off"
                placeholder="พิมพ์หรือเลือกรายวิชา"
                @focus="openCoursePickerDropdown"
                @blur="closeCoursePickerDropdown"
              />

              <button
                type="button"
                class="dropdown-button"
                tabindex="-1"
                aria-label="เปิดรายการรายวิชา"
                @mousedown.prevent="
                  showCoursePickerDropdown =
                    !showCoursePickerDropdown
                "
              >
                ▾
              </button>
            </div>

            <div
              v-if="showCoursePickerDropdown"
              class="form-course-dropdown"
            >
              <button
                v-for="course in filteredPickerCourses"
                :key="course.courseId"
                type="button"
                class="course-result form-course-option"
                @mousedown.prevent="
                  selectCourseForForm(course)
                "
              >
                <div class="course-option-main">
                  <strong>
                    {{
                      course.courseCode ||
                      `#${course.courseId}`
                    }}
                  </strong>

                  <span>
                    {{ course.courseNameTh }}
                  </span>
                </div>

                <small
                  v-if="course.courseYear"
                  class="course-option-year"
                >
                  ปี {{ course.courseYear }}
                </small>
              </button>

              <div
                v-if="filteredPickerCourses.length === 0"
                class="no-result"
              >
                ไม่พบรายวิชาที่ตรงกับคำค้นหา
              </div>

              <div
                v-else-if="!coursePickerKeyword"
                class="picker-help"
              >
                เลือกรายวิชาจากรายการ หรือพิมพ์รหัส/ชื่อเพื่อกรอง
              </div>
            </div>
          </div>
        </div>

        <!-- Unit -->
        <label class="full">
          คณะ / สาขาวิชา /
          หน่วยงานที่นำไปใช้

          <input
            v-model="
              form.requesterUnit
            "
            list="usage-unit-suggestions"
            placeholder="พิมพ์หรือเลือกชื่อหน่วยงาน"
            required
          />

          <!-- suggestion จาก CourseCodeRequest -->
          <datalist
            id="usage-unit-suggestions"
          >
            <option
              v-for="
                unit in unitOptions
              "
              :key="unit"
              :value="unit"
            />
          </datalist>
        </label>

        <!-- Date -->
        <label>
          วันที่นำไปใช้

          <input
            v-model="
              form.requestDate
            "
            type="date"
            required
          />
        </label>

        <!-- Source -->
        <label class="full">
          แหล่งที่มา

          <input
            v-model="
              form.sourceDetail
            "
            placeholder="ระบุเอกสารหรือแหล่งที่มา"
          />
        </label>

        <!-- Remark -->
        <label class="full">
          หมายเหตุ

          <textarea
            v-model="form.remark"
            rows="4"
          />
        </label>

        <div
          class="form-actions full"
        >
          <button
            type="button"
            @click="
              isFormOpen = false
            "
          >
            ยกเลิก
          </button>

          <button
            class="primary"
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
.page {
  display: grid;
  gap: 0;
}

.page-header,
.form-actions,
.modal-header,
.header-actions,
.breadcrumb {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  align-items: center;
}

.breadcrumb {
  justify-content: flex-start;
  margin-bottom: 14px;
  color: #64748b;
}

.breadcrumb a {
  color: #2563eb;
  text-decoration: none;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h1,
.modal-header h2 {
  margin: 0;
}

.page-header p {
  margin: 6px 0 0;
  color: #64748b;
}

/* ================================
   TOOLBAR
================================ */

.toolbar {
  display: grid;
  grid-template-columns:
    minmax(320px, 1fr)
    minmax(320px, 1fr)
    auto;
  align-items: end;
  gap: 12px;
  margin-bottom: 10px;
}

.filter-field {
  display: grid;
  gap: 6px;
}

.filter-field label {
  color: #334155;
  font-weight: 700;
}

.toolbar-actions {
  display: flex;
  gap: 8px;
}

/* ================================
   COMBOBOX
================================ */

.combobox {
  position: relative;
}

.combobox-control {
  position: relative;
}

.combobox-control input {
  padding-right: 42px;
}

.dropdown-button {
  position: absolute;
  top: 50%;
  right: 5px;
  width: 32px;
  height: 32px;
  padding: 0;
  transform: translateY(-50%);
  background: transparent;
  color: #475569;
  font-size: 18px;
}

.dropdown-button:hover {
  background: #f1f5f9;
}

.dropdown-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 20;
  width: 100%;
  max-height: 300px;
  overflow-y: auto;
  padding: 6px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  background: #fff;
  box-shadow:
    0 12px 30px
    rgb(15 23 42 / 12%);
}

.dropdown-item {
  display: grid;
  width: 100%;
  gap: 2px;
  padding: 10px 12px;
  border-radius: 8px;
  background: transparent;
  color: #0f172a;
  text-align: left;
}

.dropdown-item:hover {
  background: #eff6ff;
}

.dropdown-item strong {
  color: #1d4ed8;
}

.dropdown-item span {
  color: #334155;
}

.dropdown-item small {
  color: #64748b;
}

.unit-item {
  display: block;
}

.dropdown-empty {
  padding: 14px;
  color: #64748b;
  text-align: center;
}

/* ================================
   SUMMARY
================================ */

.filter-summary {
  margin-bottom: 12px;
  color: #64748b;
  font-size: 13px;
}

/* ================================
   FORM CONTROLS
================================ */

input,
select,
textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #fff;
  font: inherit;
}

input:focus,
select:focus,
textarea:focus {
  border-color: #2563eb;
  outline: none;
  box-shadow:
    0 0 0 3px
    rgb(37 99 235 / 10%);
}

button {
  padding: 9px 14px;
  border: 0;
  border-radius: 10px;
  background: #e2e8f0;
  cursor: pointer;
  font-weight: 700;
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.primary {
  background: #2563eb;
  color: #fff;
}

.danger {
  background: #ef4444;
  color: #fff;
}

/* ================================
   TABLE
================================ */

.table-card {
  overflow: auto;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: #fff;
}

table {
  width: 100%;
  min-width: 900px;
  border-collapse: collapse;
}

th,
td {
  padding: 12px 14px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
  vertical-align: top;
}

th {
  background: #f8fafc;
}

tbody tr:hover {
  background: #f8fafc;
}

.empty {
  padding: 28px;
  color: #64748b;
  text-align: center;
}

.actions {
  white-space: nowrap;
}

.actions button + button {
  margin-left: 6px;
}

.error {
  margin: 0 0 12px;
  color: #dc2626;
}

/* ================================
   MODAL
================================ */

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #0f172a88;
}

.modal {
  width: min(760px, 100%);
  max-height: 90vh;
  overflow: auto;
  padding: 24px;
  border-radius: 18px;
  background: #fff;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.form-grid label {
  display: grid;
  gap: 6px;
  font-weight: 600;
}

.full {
  grid-column: span 2;
}

.form-actions {
  justify-content: flex-end;
}

.context-note {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: #eff6ff;
  color: #1e40af;
}

/* ================================
   COURSE PICKER
================================ */

.course-picker {
  display: grid;
  gap: 8px;
}

.course-picker > label {
  font-weight: 700;
}

.selected-course {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  padding: 12px;
  border: 1px solid #bfdbfe;
  border-radius: 12px;
  background: #eff6ff;
}

.selected-course div {
  display: grid;
  gap: 3px;
}

.selected-course strong {
  color: #1d4ed8;
}

.selected-course span {
  color: #334155;
}

.selected-course-year {
  color: #64748b;
  font-size: 13px;
  font-weight: 500;
}

.form-course-combobox {
  position: relative;
}

.form-course-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 70;
  width: 100%;
  max-height: 300px;
  overflow-y: auto;
  padding: 6px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 12px 30px rgb(15 23 42 / 14%);
}

.form-course-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
}

.form-course-option:hover {
  background: #eff6ff;
}

.course-option-main {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.course-option-main strong {
  color: #1d4ed8;
}

.course-option-main span {
  overflow: hidden;
  color: #475569;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.course-option-year {
  flex: 0 0 auto;
  color: #64748b;
  font-size: 13px;
  font-weight: 500;
}

.course-results {
  display: grid;
  gap: 8px;
  max-height: 280px;
  overflow: auto;
  padding: 8px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #f8fafc;
}

.course-result {
  display: grid;
  gap: 3px;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #0f172a;
  text-align: left;
}

.course-result:hover {
  border-color: #2563eb;
  background: #eff6ff;
}

.course-result span {
  color: #475569;
  font-weight: 500;
}

.no-result,
.picker-help {
  padding: 10px;
  color: #64748b;
}

.no-result {
  color: #dc2626;
}

/* ================================
   RESPONSIVE
================================ */

@media (max-width: 1000px) {
  .toolbar {
    grid-template-columns: 1fr 1fr;
  }

  .toolbar-actions {
    grid-column: 1 / -1;
  }
}

@media (max-width: 700px) {
  .toolbar,
  .form-grid {
    grid-template-columns: 1fr;
  }

  .full {
    grid-column: span 1;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .selected-course {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
