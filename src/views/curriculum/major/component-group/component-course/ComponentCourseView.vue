<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'

import { componentGroupService } from '@/services/componentGroupService'
import { componentCourseService } from '@/services/componentCourseService'
import { courseService } from '@/services/courseService'
import { useAutoFilter } from '@/composables/useAutoFilter'
import { useAppAlert } from '@/composables/useAppAlert'
import { majorService } from '@/services/majorService'

import type { ComponentGroup } from '@/models/component-group'
import type { ComponentCourse, CreateComponentCourseRequest } from '@/models/component-course'
import type { Course } from '@/models/course'
import type { Major } from '@/models/major'

const route = useRoute()
const router = useRouter()

const componentGroups = ref<ComponentGroup[]>([])
const courses = ref<Course[]>([])
const majors = ref<Major[]>([])
const items = ref<ComponentCourse[]>([])

const filterComponentGroupId = ref<number | null>(null)
const filterCourseType = ref<0 | 1 | null>(null)
const filterOwnerMajorId = ref<number | null>(null)
const filterCredit = ref<number | null>(null)
const filterStatus = ref<string | null>(null)
const search = ref('')

const sortBy = ref<'courseCode' | 'courseNameTh' | 'credit' | 'courseType'>('courseCode')
const sortDirection = ref<'asc' | 'desc'>('asc')

const modalSearch = ref('')
const modalOwnerMajorId = ref<number | null>(null)
const modalStatus = ref<string | null>(null)
const showOnlyAvailable = ref(true)

const loading = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const alert = useAppAlert()

watch(errorMessage, (message) => {
  if (message) alert.error(message)
})
watch(successMessage, (message) => {
  if (message) alert.success(message)
})
const modalErrorMessage = ref('')
const isFormOpen = ref(false)

const formExistingCourses = ref<ComponentCourse[]>([])
const formExistingCourseIds = computed(() => formExistingCourses.value.map((item) => item.courseId))
const selectedCourseIds = ref<number[]>([])

const form = reactive<CreateComponentCourseRequest>({
  componentGroupId: 0,
  courseId: 0,
})

const contextualComponentGroupId = computed(() => {
  const value = Number(route.params.componentGroupId)
  return Number.isInteger(value) && value > 0 ? value : null
})

const isContextual = computed(() => contextualComponentGroupId.value !== null)

const contextGroup = ref<ComponentGroup | null>(null)

let latestItemsRequestId = 0

const selectedComponentGroup = computed(() => {
  if (contextualComponentGroupId.value !== null) {
    return contextGroup.value
  }

  return componentGroups.value.find((group) => group.componentGroupId === form.componentGroupId) ?? null
})

const groupCreditLimit = computed(() => {
  return Number(selectedComponentGroup.value?.minCredits ?? 0)
})

const existingCreditTotal = computed(() => {
  return formExistingCourses.value.reduce((sum, item) => sum + Number(item.credit ?? 0), 0)
})

const selectedCoursePreview = computed(() => {
  return courses.value.filter((course) => selectedCourseIds.value.includes(course.courseId))
})

const selectedCreditTotal = computed(() => {
  return selectedCoursePreview.value.reduce((sum, course) => sum + Number(course.credit ?? 0), 0)
})

const totalCreditAfterAdd = computed(() => {
  return existingCreditTotal.value + selectedCreditTotal.value
})

const remainingCredit = computed(() => {
  if (groupCreditLimit.value <= 0) return 0

  return Math.max(groupCreditLimit.value - totalCreditAfterAdd.value, 0)
})

const isOverGroupCreditLimit = computed(() => {
  return groupCreditLimit.value > 0 && totalCreditAfterAdd.value > groupCreditLimit.value
})

const modalCourses = computed(() => {
  const keyword = modalSearch.value.trim().toLowerCase()

  return courses.value.filter((course) => {
    const alreadyAdded = formExistingCourseIds.value.includes(course.courseId)

    const displayText = [
      course.courseId,
      course.courseCode ?? '',
      course.courseNameTh ?? '',
      course.courseNameEn ?? '',
    ]
      .join(' ')
      .toLowerCase()

    return (
      course.courseType === 0 &&
      (!showOnlyAvailable.value || !alreadyAdded) &&
      (!keyword || displayText.includes(keyword)) &&
      (modalOwnerMajorId.value === null || course.ownerMajorId === modalOwnerMajorId.value) &&
      (modalStatus.value === null || course.status === modalStatus.value)
    )
  })
})

const availableModalCourses = computed(() => {
  return modalCourses.value.filter((course) => !formExistingCourseIds.value.includes(course.courseId))
})

const selectedCount = computed(() => selectedCourseIds.value.length)

const allVisibleSelected = computed(() => {
  return (
    availableModalCourses.value.length > 0 &&
    availableModalCourses.value.every((course) => selectedCourseIds.value.includes(course.courseId))
  )
})

const visibleIndeterminate = computed(() => {
  const selectedVisibleCount = availableModalCourses.value.filter((course) =>
    selectedCourseIds.value.includes(course.courseId),
  ).length

  return selectedVisibleCount > 0 && !allVisibleSelected.value
})

const loadMasters = async () => {
  const [groupsResponse, coursesResponse, majorsResponse] = await Promise.all([
    componentGroupService.getAll({
      pageIndex: 1,
      pageSize: 100,
    }),
    courseService.getAll({
      pageIndex: 1,
      pageSize: 500,
    }),
    majorService.getAll({
      pageIndex: 1,
      pageSize: 100,
    }),
  ])

  componentGroups.value = groupsResponse.data.data
  courses.value = coursesResponse.data.data
  majors.value = majorsResponse.data.data
}

const loadItems = async () => {
  const requestId = ++latestItemsRequestId
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await componentCourseService.getAll({
      componentGroupId: contextualComponentGroupId.value ?? filterComponentGroupId.value,
      courseType: filterCourseType.value,
      ownerMajorId: filterOwnerMajorId.value,
      credit: filterCredit.value,
      status: filterStatus.value,
      search: search.value || null,
      sortBy: sortBy.value,
      sortDirection: sortDirection.value,
      pageIndex: 1,
      pageSize: 100,
    })

    if (requestId === latestItemsRequestId) {
      items.value = response.data.data
    }
  } catch (error: any) {
    if (requestId === latestItemsRequestId) {
      errorMessage.value = error.response?.data?.message ?? 'โหลดรายวิชาในโครงสร้างไม่สำเร็จ'
    }
  } finally {
    if (requestId === latestItemsRequestId) {
      loading.value = false
    }
  }
}

const loadExistingCoursesForForm = async () => {
  if (form.componentGroupId <= 0) {
    formExistingCourses.value = []
    return
  }

  const response = await componentCourseService.getAll({
    componentGroupId: form.componentGroupId,
    pageIndex: 1,
    pageSize: 500,
  })

  formExistingCourses.value = response.data.data
}

const resetModalFilters = () => {
  modalSearch.value = ''
  modalOwnerMajorId.value = null
  modalStatus.value = null
  showOnlyAvailable.value = true
  selectedCourseIds.value = []
  modalErrorMessage.value = ''
}

const openCreate = async () => {
  await router.push({
    path: '/component-courses/create',
    query: { componentGroupId: contextualComponentGroupId.value ?? filterComponentGroupId.value ?? undefined },
  })
  return

  errorMessage.value = ''
  successMessage.value = ''

  form.componentGroupId = contextualComponentGroupId.value ?? filterComponentGroupId.value ?? 0
  form.courseId = 0

  resetModalFilters()

  await loadExistingCoursesForForm()

  isFormOpen.value = true
}

const closeForm = () => {
  isFormOpen.value = false
  selectedCourseIds.value = []
  modalErrorMessage.value = ''
  errorMessage.value = ''
}

const onModalGroupChange = async () => {
  selectedCourseIds.value = []
  modalErrorMessage.value = ''
  await loadExistingCoursesForForm()
}

const isAlreadyAdded = (courseId: number) => {
  return formExistingCourseIds.value.includes(courseId)
}

const isCourseSelected = (courseId: number) => {
  return selectedCourseIds.value.includes(courseId)
}

const wouldExceedLimit = (course: Course) => {
  if (isAlreadyAdded(course.courseId) || isCourseSelected(course.courseId)) {
    return false
  }

  if (groupCreditLimit.value <= 0) {
    return false
  }

  return existingCreditTotal.value + selectedCreditTotal.value + Number(course.credit ?? 0) > groupCreditLimit.value
}

const toggleCourse = (courseId: number, checked: boolean) => {
  if (isAlreadyAdded(courseId)) return

  const course = courses.value.find((item) => item.courseId === courseId)

  if (!course) return

  if (checked && course.courseType !== 0) {
    modalErrorMessage.value = 'ไม่สามารถเพิ่มหลักสูตรระยะสั้นเข้าโครงสร้างรายวิชาได้'
    return
  }

  if (checked && wouldExceedLimit(course)) {
    modalErrorMessage.value = `ไม่สามารถเลือก ${courseLabelById(courseId)} ได้ เพราะหน่วยกิตรวมจะเกิน ${groupCreditLimit.value} หน่วยกิต`
    return
  }

  modalErrorMessage.value = ''

  selectedCourseIds.value = checked
    ? [...new Set([...selectedCourseIds.value, courseId])]
    : selectedCourseIds.value.filter((id) => id !== courseId)
}

const toggleAllVisibleCourses = (checked: boolean) => {
  const visibleAvailableCourses = availableModalCourses.value

  if (checked) {
    const nextIds = [...selectedCourseIds.value]
    let currentSelectedCredits = selectedCreditTotal.value
    let blockedCount = 0

    for (const course of visibleAvailableCourses) {
      if (nextIds.includes(course.courseId)) continue
      if (course.courseType !== 0) continue

      const nextTotal = existingCreditTotal.value + currentSelectedCredits + Number(course.credit ?? 0)

      if (groupCreditLimit.value > 0 && nextTotal > groupCreditLimit.value) {
        blockedCount += 1
        continue
      }

      nextIds.push(course.courseId)
      currentSelectedCredits += Number(course.credit ?? 0)
    }

    selectedCourseIds.value = [...new Set(nextIds)]

    modalErrorMessage.value = blockedCount
      ? `มี ${blockedCount} รายวิชาที่ไม่ได้เลือก เพราะหน่วยกิตรวมจะเกิน ${groupCreditLimit.value} หน่วยกิต`
      : ''
  } else {
    const visibleAvailableIds = visibleAvailableCourses.map((course) => course.courseId)
    selectedCourseIds.value = selectedCourseIds.value.filter((id) => !visibleAvailableIds.includes(id))
    modalErrorMessage.value = ''
  }
}

const clearSelectedCourses = () => {
  selectedCourseIds.value = []
  modalErrorMessage.value = ''
}

const submit = async () => {
  if (contextualComponentGroupId.value !== null) {
    form.componentGroupId = contextualComponentGroupId.value
  }

  if (form.componentGroupId <= 0) {
    modalErrorMessage.value = 'กรุณาเลือกกลุ่มวิชา'
    return
  }

  if (!selectedCourseIds.value.length) {
    modalErrorMessage.value = 'กรุณาเลือกรายวิชาอย่างน้อย 1 รายวิชา'
    return
  }

  saving.value = true
  errorMessage.value = ''
  successMessage.value = ''
  modalErrorMessage.value = ''

  let createdCount = 0
  let skippedCount = 0
  const errors: string[] = []

  try {
    await loadExistingCoursesForForm()

    const selectedCourses = selectedCoursePreview.value

    if (selectedCourses.some((course) => course.courseType !== 0)) {
      modalErrorMessage.value = 'ไม่สามารถเพิ่มหลักสูตรระยะสั้นเข้าโครงสร้างรายวิชาได้'
      return
    }

    if (isOverGroupCreditLimit.value) {
      modalErrorMessage.value = `หน่วยกิตรวม ${totalCreditAfterAdd.value} เกินหน่วยกิตที่กลุ่มกำหนด ${groupCreditLimit.value}`
      return
    }

    for (const courseId of selectedCourseIds.value) {
      if (formExistingCourseIds.value.includes(courseId)) {
        skippedCount += 1
        continue
      }

      const course = courses.value.find((item) => item.courseId === courseId)

      if (!course || course.courseType !== 0) {
        skippedCount += 1
        continue
      }

      try {
        await componentCourseService.create({
          componentGroupId: form.componentGroupId,
          courseId,
        })

        createdCount += 1
      } catch (error: any) {
        errors.push(error.response?.data?.message ?? `เพิ่มรายวิชา ${courseLabelById(courseId)} ไม่สำเร็จ`)
      }
    }

    await loadItems()
    await loadExistingCoursesForForm()

    successMessage.value = `เพิ่มสำเร็จ ${createdCount} รายวิชา / ข้าม ${skippedCount} รายวิชา`

    if (errors.length) {
      errorMessage.value = errors.join(', ')
      return
    }

    if (createdCount > 0) {
      isFormOpen.value = false
      selectedCourseIds.value = []
    }
  } finally {
    saving.value = false
  }
}

const remove = async (groupId: number, courseId: number) => {
  if (!confirm('ต้องการนำรายวิชานี้ออกจากโครงสร้างหรือไม่?')) return

  try {
    await componentCourseService.remove(groupId, courseId)
    await loadItems()
    successMessage.value = 'ลบรายวิชาออกจากโครงสร้างสำเร็จ'
  } catch {
    errorMessage.value = 'ลบรายการไม่สำเร็จ'
  }
}

const groupLabel = (id: number) => {
  const group = componentGroups.value.find((item) => item.componentGroupId === id)

  return group ? `${group.majorNameTh} / ${group.groupTypeNameTh}` : `ID: ${id}`
}

const typeLabel = (value: 0 | 1) => {
  return value === 1 ? 'ระยะสั้น' : 'ปกติ'
}

const ownerLabel = (item: ComponentCourse) => {
  return item.ownerMajorNameTh ?? '-'
}

const courseOwnerLabel = (item: Course) => {
  return item.ownerMajorNameTh ?? '-'
}

const courseCodeLabel = (item: Course) => {
  return item.courseCode && item.courseCode.trim() ? item.courseCode : `#${item.courseId}`
}

const componentCourseCodeLabel = (item: ComponentCourse) => {
  return item.courseCode && item.courseCode.trim() ? item.courseCode : `#${item.courseId}`
}

const courseLabelById = (courseId: number) => {
  const course = courses.value.find((item) => item.courseId === courseId)

  return course ? `${courseCodeLabel(course)} ${course.courseNameTh}` : `ID: ${courseId}`
}

const clearFilters = async () => {
  search.value = ''
  filterCourseType.value = null
  filterOwnerMajorId.value = null
  filterCredit.value = null
  filterStatus.value = null
  sortBy.value = 'courseCode'
  sortDirection.value = 'asc'

  if (!isContextual.value) {
    filterComponentGroupId.value = null
  }

  await loadItems()
}

useAutoFilter(search, loadItems)

onMounted(async () => {
  await loadMasters()

  if (contextualComponentGroupId.value !== null) {
    contextGroup.value = (await componentGroupService.getById(contextualComponentGroupId.value)).data
    filterComponentGroupId.value = contextualComponentGroupId.value
  }

  await loadItems()
})
</script>

<template>
  <section class="page">
    <nav v-if="isContextual && contextGroup" class="breadcrumb">
      <RouterLink to="/curriculums">หลักสูตร</RouterLink>
      <span>›</span>
      <RouterLink :to="`/curriculums/${contextGroup.curriculumId}/majors`">สาขาวิชา</RouterLink>
      <span>›</span>
      <RouterLink :to="`/majors/${contextGroup.majorId}/component-groups`">กลุ่มวิชา</RouterLink>
      <span>›</span>
      <span>รายวิชาในกลุ่ม</span>
    </nav>

    <div class="page-header">
      <div>
        <h1>
          {{
            isContextual
              ? `รายวิชาในกลุ่ม: ${contextGroup?.groupTypeNameTh ?? ''}`
              : 'รายวิชาในโครงสร้าง'
          }}
        </h1>

        <p v-if="isContextual">
          {{ contextGroup?.curriculumNameTh }} / {{ contextGroup?.majorNameTh }}
        </p>

        <p v-else>ผูกรายวิชากับกลุ่มวิชาในโครงสร้างหลักสูตร</p>
      </div>

      <div class="header-actions">
        <button
          v-if="isContextual && contextGroup"
          type="button"
          @click="router.push(`/majors/${contextGroup.majorId}/component-groups`)"
        >
          กลับไปหน้ากลุ่ม
        </button>

        <button class="primary" type="button" @click="openCreate">
          เพิ่มรายวิชา
        </button>
      </div>
    </div>

    <div v-if="isContextual && contextGroup" class="context-card">
      <strong>กลุ่มวิชา:</strong>
      <span>{{ contextGroup.groupTypeNameTh }}</span>
      <strong>หน่วยกิตขั้นต่ำ:</strong>
      <span>{{ contextGroup.minCredits }} หน่วยกิต</span>
      <strong>สาขา:</strong>
      <span>{{ contextGroup.majorNameTh }}</span>
    </div>

    <div class="toolbar filter-toolbar">
      <input v-model.trim="search" placeholder="ค้นหารหัส/ชื่อรายวิชา" @keyup.enter="loadItems" />

      <select v-if="!isContextual" v-model.number="filterComponentGroupId" @change="loadItems">
        <option :value="null">ทุกกลุ่มวิชา</option>
        <option v-for="group in componentGroups" :key="group.componentGroupId" :value="group.componentGroupId">
          {{ group.majorNameTh }} / {{ group.groupTypeNameTh }}
        </option>
      </select>

      <select v-model.number="filterCourseType" @change="loadItems">
        <option :value="null">ทุกประเภท</option>
        <option :value="0">ปกติ</option>
        <option :value="1">ระยะสั้น</option>
      </select>

      <select v-model.number="filterOwnerMajorId" @change="loadItems">
        <option :value="null">ทุกเจ้าของสาขา</option>
        <option v-for="major in majors" :key="major.majorId" :value="major.majorId">
          {{ major.majorNameTh }}
        </option>
      </select>

      <input
        v-model.number="filterCredit"
        type="number"
        min="0"
        placeholder="หน่วยกิต"
        @change="loadItems"
      />

      <select v-model="filterStatus" @change="loadItems">
        <option :value="null">ทุกสถานะ</option>
        <option value="ACTIVE">ACTIVE</option>
        <option value="INACTIVE">INACTIVE</option>
      </select>

      <select v-model="sortBy" @change="loadItems">
        <option value="courseCode">รหัสวิชา</option>
        <option value="courseNameTh">ชื่อรายวิชา</option>
        <option value="credit">หน่วยกิต</option>
        <option value="courseType">ประเภท</option>
      </select>

      <select v-model="sortDirection" @change="loadItems">
        <option value="asc">น้อยไปมาก</option>
        <option value="desc">มากไปน้อย</option>
      </select>

      <button type="button" @click="clearFilters">ล้างตัวกรอง</button>
    </div>

    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th v-if="!isContextual">กลุ่มวิชา</th>
            <th>รหัสวิชา</th>
            <th>ชื่อรายวิชา</th>
            <th>หน่วยกิต</th>
            <th>ประเภท</th>
            <th>เจ้าของรายวิชา</th>
            <th>จัดการ</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td :colspan="isContextual ? 6 : 7">กำลังโหลด...</td>
          </tr>

          <tr v-else-if="!items.length">
            <td :colspan="isContextual ? 6 : 7">ไม่พบข้อมูลตามเงื่อนไขที่ค้นหา</td>
          </tr>

          <tr v-for="item in items" :key="`${item.componentGroupId}-${item.courseId}`">
            <td v-if="!isContextual">{{ groupLabel(item.componentGroupId) }}</td>
            <td>{{ componentCourseCodeLabel(item) }}</td>
            <td>{{ item.courseNameTh }}</td>
            <td>{{ item.credit }}</td>
            <td>
              <span class="badge">{{ typeLabel(item.courseType) }}</span>
            </td>
            <td>{{ ownerLabel(item) }}</td>
            <td class="actions">
              <button class="danger" type="button" @click="remove(item.componentGroupId, item.courseId)">
                ลบ
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="isFormOpen" class="modal-backdrop">
      <form class="modal" @submit.prevent="submit">
        <div class="modal-header">
          <div>
            <h2>เพิ่มรายวิชาในโครงสร้าง</h2>
            <p>เลือกได้หลายรายวิชา แล้วบันทึกครั้งเดียว</p>
          </div>

          <button type="button" @click="closeForm">ปิด</button>
        </div>

        <p v-if="isContextual" class="context-note">
          กลุ่มวิชา: {{ contextGroup?.groupTypeNameTh }}
        </p>

        <p v-if="modalErrorMessage" class="error">{{ modalErrorMessage }}</p>

        <label v-if="!isContextual" class="field">
          กลุ่มวิชา
          <select v-model.number="form.componentGroupId" required @change="onModalGroupChange">
            <option :value="0">-- เลือก --</option>
            <option v-for="group in componentGroups" :key="group.componentGroupId" :value="group.componentGroupId">
              {{ group.majorNameTh }} / {{ group.groupTypeNameTh }}
            </option>
          </select>
        </label>

        <div class="modal-filter-card">
          <div class="modal-filter-grid">
            <input v-model.trim="modalSearch" placeholder="ค้นหารหัส/ชื่อรายวิชา" />

            <select disabled>
              <option>รายวิชาปกติเท่านั้น</option>
            </select>

            <select v-model.number="modalOwnerMajorId">
              <option :value="null">ทุกเจ้าของ</option>
              <option v-for="major in majors" :key="major.majorId" :value="major.majorId">
                {{ major.majorNameTh }}
              </option>
            </select>

            <select v-model="modalStatus">
              <option :value="null">ทุกสถานะ</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>

          <label class="available-toggle">
            <input v-model="showOnlyAvailable" type="checkbox" />
            <span>แสดงเฉพาะรายวิชาที่ยังไม่เพิ่ม</span>
          </label>
        </div>

        <div class="selection-summary">
          <div>
            <strong>เลือกแล้ว {{ selectedCount }} รายวิชา</strong>
            <p>เลือกได้เฉพาะรายวิชาปกติ และหน่วยกิตรวมต้องไม่เกินกลุ่มที่กำหนด</p>
          </div>

          <div class="selection-actions">
            <button
              type="button"
              :disabled="!availableModalCourses.length"
              @click="toggleAllVisibleCourses(!allVisibleSelected)"
            >
              {{ allVisibleSelected ? 'ยกเลิกที่แสดง' : 'เลือกทั้งหมดที่แสดง' }}
            </button>

            <button type="button" :disabled="selectedCount === 0" @click="clearSelectedCourses">
              ล้างที่เลือก
            </button>
          </div>
        </div>

        <div class="credit-summary" :class="{ 'over-limit': isOverGroupCreditLimit }">
          <div class="credit-card">
            <span>หน่วยกิตที่กลุ่มกำหนด</span>
            <strong>{{ groupCreditLimit || '-' }}</strong>
            <small>หน่วยกิต</small>
          </div>

          <div class="credit-card">
            <span>หน่วยกิตที่มีอยู่แล้ว</span>
            <strong>{{ existingCreditTotal }}</strong>
            <small>หน่วยกิต</small>
          </div>

          <div class="credit-card">
            <span>หน่วยกิตที่เลือกเพิ่ม</span>
            <strong>{{ selectedCreditTotal }}</strong>
            <small>หน่วยกิต</small>
          </div>

          <div class="credit-card highlight">
            <span>รวมหลังบันทึก</span>
            <strong>{{ totalCreditAfterAdd }} / {{ groupCreditLimit || '-' }}</strong>
            <small>หน่วยกิต</small>
          </div>

          <div class="credit-card">
            <span>หน่วยกิตคงเหลือหลังบันทึก</span>
            <strong>{{ remainingCredit }}</strong>
            <small>หน่วยกิต</small>
          </div>
        </div>

        <p class="credit-help" :class="{ 'over-limit-text': isOverGroupCreditLimit }">
          {{
            isOverGroupCreditLimit
              ? `หน่วยกิตรวมหลังบันทึกเกินกว่าที่กลุ่มวิชากำหนดไว้ ${groupCreditLimit} หน่วยกิต`
              : `หลังบันทึกแล้วยังเหลืออีก ${remainingCredit} หน่วยกิต`
          }}
        </p>

        <div v-if="!form.componentGroupId" class="empty-box">
          กรุณาเลือกกลุ่มวิชาก่อน
        </div>

        <div v-else-if="!modalCourses.length" class="empty-box">
          ไม่พบรายวิชาปกติตามเงื่อนไขที่ค้นหา
        </div>

        <div v-else class="course-picker">
          <label class="select-all-row">
            <input
              type="checkbox"
              :checked="allVisibleSelected"
              :indeterminate="visibleIndeterminate"
              :disabled="!availableModalCourses.length"
              @change="toggleAllVisibleCourses(($event.target as HTMLInputElement).checked)"
            />
            <span>เลือกทั้งหมดที่แสดงและยังไม่ถูกเพิ่ม</span>
          </label>

          <div v-for="course in modalCourses" :key="course.courseId" class="course-row">
            <label class="course-check">
              <input
                type="checkbox"
                :disabled="isAlreadyAdded(course.courseId) || wouldExceedLimit(course)"
                :checked="isCourseSelected(course.courseId)"
                @change="toggleCourse(course.courseId, ($event.target as HTMLInputElement).checked)"
              />

              <span class="course-main">
                <strong>{{ courseCodeLabel(course) }} {{ course.courseNameTh }}</strong>
                <small v-if="course.courseNameEn">{{ course.courseNameEn }}</small>
              </span>
            </label>

            <div class="course-meta">
              <span class="badge">{{ typeLabel(course.courseType) }}</span>
              <span>{{ course.credit }} หน่วยกิต</span>
              <span>{{ courseOwnerLabel(course) }}</span>
              <span>{{ course.status }}</span>
              <span v-if="isAlreadyAdded(course.courseId)" class="already-added">มีอยู่แล้ว</span>
              <span v-else-if="wouldExceedLimit(course)" class="limit-warning">เกินหน่วยกิตกลุ่ม</span>
            </div>
          </div>
        </div>

        <div v-if="selectedCoursePreview.length" class="selected-preview">
          <strong>รายวิชาที่เลือก</strong>

          <div class="selected-tags">
            <span v-for="course in selectedCoursePreview" :key="course.courseId">
              {{ courseCodeLabel(course) }} {{ course.courseNameTh }}
            </span>
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" @click="closeForm">ยกเลิก</button>
          <button
            class="primary"
            :disabled="saving || !form.componentGroupId || selectedCount === 0 || isOverGroupCreditLimit"
          >
            {{ saving ? 'กำลังบันทึก...' : `บันทึก ${selectedCount} รายวิชา` }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: 16px;
}

.page-header,
.toolbar,
.actions,
.header-actions,
.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  align-items: center;
}

.page-header h1 {
  margin: 0;
}

.page-header p {
  margin: 6px 0 0;
  color: #64748b;
}

.header-actions {
  justify-content: flex-end;
}

.toolbar {
  justify-content: flex-start;
  flex-wrap: wrap;
  margin: 4px 0 8px;
  padding: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: #fff;
}

.toolbar input,
.toolbar select {
  min-width: 180px;
  flex: 1;
}

input,
select {
  width: 100%;
  padding: 10px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #fff;
}

button {
  padding: 9px 14px;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 600;
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.primary {
  background: #2563eb;
  color: #fff;
}

.danger {
  background: #ef4444;
  color: #fff;
}

.error {
  color: #dc2626;
  background: #fef2f2;
  padding: 10px 12px;
  border-radius: 10px;
}

.success {
  color: #166534;
  background: #f0fdf4;
  padding: 10px 12px;
  border-radius: 10px;
}

.context-card {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  padding: 12px 14px;
  border: 1px solid #bfdbfe;
  border-radius: 14px;
  background: #eff6ff;
}

.context-card strong {
  color: #1e3a8a;
}

.table-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 12px 14px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
}

th {
  background: #f8fafc;
  color: #334155;
  font-weight: 700;
}

.actions {
  justify-content: flex-start;
  white-space: nowrap;
}

.badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border-radius: 999px;
  background: #e0f2fe;
  color: #075985;
  font-size: 13px;
  font-weight: 700;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #0f172a88;
}

.modal {
  width: min(1050px, 96vw);
  max-height: 92vh;
  overflow: auto;
  display: grid;
  gap: 16px;
  padding: 24px;
  border-radius: 18px;
  background: #fff;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
}

.modal-header h2 {
  margin: 0;
}

.modal-header p {
  margin: 6px 0 0;
  color: #64748b;
}

.field {
  display: grid;
  gap: 6px;
  font-weight: 700;
}

.context-note {
  padding: 12px;
  border-radius: 12px;
  background: #eff6ff;
  color: #1e3a8a;
  font-weight: 700;
}

.modal-filter-card {
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: #f8fafc;
}

.modal-filter-grid {
  display: grid;
  grid-template-columns: 1.2fr 1fr 1.2fr 1fr;
  gap: 12px;
}

.available-toggle,
.select-all-row,
.course-check {
  display: flex;
  align-items: center;
  gap: 10px;
}

.available-toggle input,
.select-all-row input,
.course-check input {
  width: auto;
}

.selection-summary {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 14px;
  background: #fff;
}

.selection-summary p {
  margin: 4px 0 0;
  color: #64748b;
}

.selection-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.credit-summary {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 10px;
  padding: 12px;
  border: 1px solid #bfdbfe;
  border-radius: 14px;
  background: #eff6ff;
}

.credit-card {
  display: grid;
  gap: 4px;
  text-align: center;
  padding: 10px;
  border-radius: 12px;
  background: #ffffff;
}

.credit-card span {
  color: #475569;
  font-size: 13px;
  font-weight: 600;
}

.credit-card strong {
  color: #1e3a8a;
  font-size: 20px;
  line-height: 1.2;
}

.credit-card small {
  color: #64748b;
  font-size: 12px;
}

.credit-card.highlight {
  background: #dbeafe;
  border: 1px solid #93c5fd;
}

.credit-summary.over-limit {
  border-color: #fecaca;
  background: #fef2f2;
}

.credit-summary.over-limit .credit-card.highlight {
  background: #fee2e2;
  border-color: #fca5a5;
}

.credit-summary.over-limit strong {
  color: #991b1b;
}

.credit-help {
  margin: -4px 0 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f8fafc;
  color: #334155;
  font-size: 14px;
  font-weight: 600;
}

.over-limit-text {
  background: #fef2f2;
  color: #b91c1c;
}

.empty-box {
  padding: 24px;
  text-align: center;
  color: #64748b;
  border: 1px dashed #cbd5e1;
  border-radius: 14px;
  background: #f8fafc;
}

.course-picker {
  display: grid;
  gap: 10px;
  max-height: 420px;
  overflow: auto;
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: #fff;
}

.select-all-row {
  padding: 10px;
  border-radius: 10px;
  background: #eff6ff;
  color: #1e3a8a;
  font-weight: 700;
}

.course-row {
  display: grid;
  grid-template-columns: minmax(280px, 1.5fr) minmax(260px, 1fr);
  gap: 12px;
  align-items: center;
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #f8fafc;
}

.course-main {
  display: grid;
  gap: 4px;
}

.course-main small {
  color: #64748b;
}

.course-meta {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  align-items: center;
  flex-wrap: wrap;
  color: #475569;
}

.already-added {
  padding: 4px 8px;
  border-radius: 999px;
  background: #fee2e2;
  color: #991b1b;
  font-size: 13px;
  font-weight: 700;
}

.limit-warning {
  padding: 4px 8px;
  border-radius: 999px;
  background: #fef3c7;
  color: #92400e;
  font-size: 13px;
  font-weight: 700;
}

.selected-preview {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid #bbf7d0;
  border-radius: 14px;
  background: #f0fdf4;
}

.selected-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.selected-tags span {
  padding: 6px 10px;
  border-radius: 999px;
  background: #dcfce7;
  color: #166534;
  font-size: 13px;
  font-weight: 700;
}

.modal-actions {
  justify-content: flex-end;
}

.breadcrumb {
  display: flex;
  gap: 8px;
  margin-bottom: 4px;
  color: #64748b;
}

.breadcrumb a {
  color: #2563eb;
  text-decoration: none;
}

@media (max-width: 900px) {
  .modal-filter-grid,
  .course-row {
    grid-template-columns: 1fr;
  }

  .course-meta {
    justify-content: flex-start;
  }

  .selection-summary {
    align-items: flex-start;
    flex-direction: column;
  }

  .credit-summary {
    grid-template-columns: 1fr 1fr;
  }

  .credit-card.highlight {
    grid-column: span 2;
  }
}
</style>
