<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'

import { CORE_GROUP_TYPES } from '@/constants/appConstants'
import { curriculumService } from '@/services/curriculumService'
import { componentTypeService } from '@/services/componentTypeService'
import { majorService } from '@/services/majorService'
import { groupTypeService } from '@/services/groupTypeService'
import { componentGroupService } from '@/services/componentGroupService'
import { useAutoFilter } from '@/composables/useAutoFilter'

import type { Curriculum } from '@/models/curriculum'
import type { Major } from '@/models/major'
import type { GroupType } from '@/models/group-type'
import type { ComponentType } from '@/models/component-type'
import type { ComponentGroup, CreateComponentGroupRequest } from '@/models/component-group'

const route = useRoute()
const router = useRouter()

const curriculums = ref<Curriculum[]>([])
const majors = ref<Major[]>([])
const formMajors = ref<Major[]>([])
const groupTypes = ref<GroupType[]>([])
const filterGroupTypes = ref<GroupType[]>([])
const componentTypes = ref<ComponentType[]>([])
const items = ref<ComponentGroup[]>([])

const loading = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const isFormOpen = ref(false)

const editingId = ref<number | null>(null)

const filterCurriculumId = ref<number | null>(null)
const filterCoreGroupType = ref<number | null>(null)
const filterMajorId = ref<number | null>(null)
const filterGroupTypeId = ref<number | null>(null)
const filterComponentTypeId = ref<number | null>(null)
const search = ref('')
const getDefaultMinCredits = (_group: GroupType) => {
  return 6
}
const sortBy = ref<'sortOrder' | 'groupTypeNameTh' | 'componentTypeNameTh' | 'minCredits'>('sortOrder')
const sortDirection = ref<'asc' | 'desc'>('asc')

const formCurriculumId = ref(0)

const form = reactive<CreateComponentGroupRequest>({
  majorId: 0,
  groupTypeId: 0,
  minCredits: 0,
  sortOrder: 1,
})

const selectedComponentTypeId = ref<number | null>(null)
const editComponentTypeId = ref<number | null>(null)
const selectedGroupItems = ref<Record<number, number>>({})
const overwriteExisting = ref(false)
const existingForFormMajor = ref<ComponentGroup[]>([])

const contextualMajorId = computed(() => {
  const value = Number(route.params.majorId)
  return Number.isInteger(value) && value > 0 ? value : null
})

const isContextual = computed(() => contextualMajorId.value !== null)

const contextMajor = ref<Major | null>(null)

let latestItemsRequestId = 0
let latestGroupTypesRequestId = 0

const filteredGroupTypes = computed(() => filterGroupTypes.value)

const createGroupTypesInSelectedComponent = computed(() => {
  if (!selectedComponentTypeId.value) return []
  return groupTypes.value.filter((item) => item.componentTypeId === selectedComponentTypeId.value)
})

const editGroupTypesInSelectedComponent = computed(() => {
  if (!editComponentTypeId.value) return []
  return groupTypes.value.filter((item) => item.componentTypeId === editComponentTypeId.value)
})

const selectedGroupCount = computed(() => Object.keys(selectedGroupItems.value).length)

const existingGroupTypeIds = computed(() => {
  return new Set(existingForFormMajor.value.map((item) => item.groupTypeId))
})

const canSubmitCreate = computed(() => {
  if (editingId.value) return true
  if (form.majorId <= 0) return false
  if (selectedGroupCount.value <= 0) return false

  return Object.values(selectedGroupItems.value).every((value) => {
    return Number.isFinite(Number(value)) && Number(value) >= 0
  })
})

const loadMasters = async () => {
  const [curriculumResponse, groupTypeResponse, componentTypeResponse] = await Promise.all([
    curriculumService.getAll({ pageIndex: 1, pageSize: 100 }),
    groupTypeService.getAll({ pageIndex: 1, pageSize: 100 }),
    componentTypeService.getAll({ pageIndex: 1, pageSize: 100 }),
  ])

  curriculums.value = curriculumResponse.data.data
  groupTypes.value = groupTypeResponse.data.data
  filterGroupTypes.value = groupTypeResponse.data.data
  componentTypes.value = componentTypeResponse.data.data
}

const loadMajors = async (
  curriculumId: number | null,
  coreGroupType: number | null,
  target: typeof majors,
) => {
  target.value = curriculumId
    ? (
        await majorService.getAll({
          curriculumId,
          coreGroupType,
          pageIndex: 1,
          pageSize: 100,
        })
      ).data.data
    : []
}

const loadItems = async () => {
  const requestId = ++latestItemsRequestId
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await componentGroupService.getAll({
      curriculumId: isContextual.value ? null : filterCurriculumId.value,
      coreGroupType: isContextual.value ? null : filterCoreGroupType.value,
      majorId: contextualMajorId.value ?? filterMajorId.value,
      componentTypeId: filterComponentTypeId.value,
      groupTypeId: filterGroupTypeId.value,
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
      errorMessage.value = error.response?.data?.message ?? 'โหลดข้อมูลกลุ่มวิชาไม่สำเร็จ'
    }
  } finally {
    if (requestId === latestItemsRequestId) {
      loading.value = false
    }
  }
}

const loadExistingForMajor = async (majorId: number) => {
  if (!majorId || majorId <= 0) {
    existingForFormMajor.value = []
    return
  }

  const response = await componentGroupService.getAll({
    majorId,
    pageIndex: 1,
    pageSize: 500,
  })

  existingForFormMajor.value = response.data.data
}

const onFilterCurriculum = async () => {
  filterMajorId.value = null
  await loadMajors(filterCurriculumId.value, filterCoreGroupType.value, majors)
  await loadItems()
}

const onFilterCoreGroupType = async () => {
  filterMajorId.value = null
  await loadMajors(filterCurriculumId.value, filterCoreGroupType.value, majors)
  await loadItems()
}

const onFilterComponentType = async () => {
  filterGroupTypeId.value = null

  const requestId = ++latestGroupTypesRequestId
  const componentTypeId = filterComponentTypeId.value

  const [groupTypeResponse] = await Promise.all([
    groupTypeService.getAll({
      componentTypeId,
      pageIndex: 1,
      pageSize: 100,
    }),
    loadItems(),
  ])

  if (requestId === latestGroupTypesRequestId) {
    filterGroupTypes.value = groupTypeResponse.data.data
  }
}

const onFormCurriculum = async () => {
  form.majorId = 0
  formMajors.value = []
  existingForFormMajor.value = []
  selectedGroupItems.value = {}

  await loadMajors(formCurriculumId.value || null, null, formMajors)
}

const onFormMajorChange = async () => {
  form.sortOrder = nextSortOrder(form.majorId)
  selectedGroupItems.value = {}
  await loadExistingForMajor(form.majorId)
}

const nextSortOrder = (majorId: number) => {
  const source = existingForFormMajor.value.length ? existingForFormMajor.value : items.value
  const values = source
    .filter((item) => item.majorId === majorId)
    .map((item) => item.sortOrder)

  return values.length ? Math.max(...values) + 1 : 1
}

const groupLabel = (id: number) => {
  const group = groupTypes.value.find((item) => item.groupTypeId === id)
  return group ? `${group.componentTypeNameTh} / ${group.groupTypeNameTh}` : `ID: ${id}`
}

const coreGroupLabel = (value: number) => {
  return CORE_GROUP_TYPES.find((item) => item.value === value)?.label ?? `ไม่ทราบประเภท (${value})`
}

const clearCreateState = () => {
  selectedComponentTypeId.value = componentTypes.value[0]?.componentTypeId ?? null
  selectedGroupItems.value = {}
  overwriteExisting.value = false
  existingForFormMajor.value = []
}

const openCreate = async () => {
  editingId.value = null
  errorMessage.value = ''
  successMessage.value = ''

  clearCreateState()

  formCurriculumId.value = contextMajor.value?.curriculumId ?? 0
  formMajors.value = []

  Object.assign(form, {
    majorId: contextualMajorId.value ?? 0,
    groupTypeId: 0,
    minCredits: 0,
    sortOrder: nextSortOrder(contextualMajorId.value ?? 0),
  })

  if (contextualMajorId.value) {
    await loadExistingForMajor(contextualMajorId.value)
  }

  isFormOpen.value = true
}

const openEdit = async (item: ComponentGroup) => {
  editingId.value = item.componentGroupId
  errorMessage.value = ''
  successMessage.value = ''

  selectedGroupItems.value = {}
  overwriteExisting.value = false

  formCurriculumId.value = item.curriculumId
  await loadMajors(item.curriculumId, null, formMajors)

  editComponentTypeId.value = item.componentTypeId

  Object.assign(form, {
    majorId: item.majorId,
    groupTypeId: item.groupTypeId,
    minCredits: item.minCredits,
    sortOrder: item.sortOrder,
  })

  await loadExistingForMajor(item.majorId)

  isFormOpen.value = true
}

const closeForm = () => {
  isFormOpen.value = false
  editingId.value = null
  errorMessage.value = ''
}

const isGroupSelected = (groupTypeId: number) => {
  return Object.prototype.hasOwnProperty.call(selectedGroupItems.value, groupTypeId)
}

const toggleGroup = (group: GroupType) => {
  const current = { ...selectedGroupItems.value }

  if (current[group.groupTypeId] !== undefined) {
    delete current[group.groupTypeId]
  } else {
    current[group.groupTypeId] = getDefaultMinCredits(group)
  }

  selectedGroupItems.value = current
}

const updateSelectedMinCredits = (groupTypeId: number, value: number) => {
  if (!isGroupSelected(groupTypeId)) return

  selectedGroupItems.value = {
    ...selectedGroupItems.value,
    [groupTypeId]: Number(value),
  }
}

const selectAllVisibleGroups = () => {
  const next = { ...selectedGroupItems.value }

  for (const group of createGroupTypesInSelectedComponent.value) {
    if (next[group.groupTypeId] === undefined) {
      next[group.groupTypeId] = getDefaultMinCredits(group)
    }
  }

  selectedGroupItems.value = next
}

const clearVisibleGroups = () => {
  const next = { ...selectedGroupItems.value }

  for (const group of createGroupTypesInSelectedComponent.value) {
    delete next[group.groupTypeId]
  }

  selectedGroupItems.value = next
}

const clearAllSelectedGroups = () => {
  selectedGroupItems.value = {}
}

const submitEdit = async () => {
  if (contextualMajorId.value !== null) {
    form.majorId = contextualMajorId.value
  }

  if (form.majorId <= 0 || form.groupTypeId <= 0) {
    errorMessage.value = 'กรุณาเลือกสาขาและกลุ่มวิชา'
    return
  }

  if (form.minCredits < 0) {
    errorMessage.value = 'หน่วยกิตขั้นต่ำต้องไม่น้อยกว่า 0'
    return
  }

  saving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    await componentGroupService.update(editingId.value as number, { ...form })
    isFormOpen.value = false
    await loadItems()
    successMessage.value = 'บันทึกข้อมูลสำเร็จ'
  } catch (error: any) {
    errorMessage.value = error.response?.data?.message ?? 'บันทึกข้อมูลไม่สำเร็จ'
  } finally {
    saving.value = false
  }
}

const submitCreateMany = async () => {
  if (contextualMajorId.value !== null) {
    form.majorId = contextualMajorId.value
  }

  if (form.majorId <= 0) {
    errorMessage.value = 'กรุณาเลือกสาขา'
    return
  }

  const selectedEntries = Object.entries(selectedGroupItems.value).map(([groupTypeId, minCredits]) => ({
    groupTypeId: Number(groupTypeId),
    minCredits: Number(minCredits),
  }))

  if (!selectedEntries.length) {
    errorMessage.value = 'กรุณาเลือกกลุ่มวิชาอย่างน้อย 1 กลุ่ม'
    return
  }

  if (selectedEntries.some((item) => !Number.isFinite(item.minCredits) || item.minCredits < 0)) {
    errorMessage.value = 'หน่วยกิตขั้นต่ำต้องเป็นตัวเลขและไม่น้อยกว่า 0'
    return
  }

  saving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  let createdCount = 0
  let updatedCount = 0
  let skippedCount = 0
  const errors: string[] = []

  try {
    await loadExistingForMajor(form.majorId)

    const existingMap = new Map<number, ComponentGroup>()
    for (const item of existingForFormMajor.value) {
      existingMap.set(item.groupTypeId, item)
    }

    let nextOrder = nextSortOrder(form.majorId)

    for (const selected of selectedEntries) {
      const existing = existingMap.get(selected.groupTypeId)

      if (existing && !overwriteExisting.value) {
        skippedCount += 1
        continue
      }

      try {
        if (existing && overwriteExisting.value) {
          await componentGroupService.update(existing.componentGroupId, {
            majorId: existing.majorId,
            groupTypeId: existing.groupTypeId,
            minCredits: selected.minCredits,
            sortOrder: existing.sortOrder,
          })
          updatedCount += 1
        } else {
          await componentGroupService.create({
            majorId: form.majorId,
            groupTypeId: selected.groupTypeId,
            minCredits: selected.minCredits,
            sortOrder: nextOrder,
          })
          createdCount += 1
          nextOrder += 1
        }
      } catch (error: any) {
        errors.push(error.response?.data?.message ?? `บันทึก ${groupLabel(selected.groupTypeId)} ไม่สำเร็จ`)
      }
    }

    await loadItems()
    await loadExistingForMajor(form.majorId)

    const messages = [
      `สร้างใหม่ ${createdCount} รายการ`,
      `อัปเดต ${updatedCount} รายการ`,
      `ข้าม ${skippedCount} รายการ`,
    ]

    if (errors.length) {
      errorMessage.value = `${messages.join(' / ')} | ข้อผิดพลาด: ${errors.join(', ')}`
      return
    }

    successMessage.value = messages.join(' / ')

    if (createdCount > 0 || updatedCount > 0) {
      isFormOpen.value = false
    }
  } finally {
    saving.value = false
  }
}

const submit = async () => {
  if (editingId.value) {
    await submitEdit()
  } else {
    await submitCreateMany()
  }
}

const remove = async (id: number) => {
  if (!confirm('ต้องการลบกลุ่มวิชานี้หรือไม่?')) return

  try {
    await componentGroupService.remove(id)
    await loadItems()
    successMessage.value = 'ลบข้อมูลสำเร็จ'
  } catch {
    errorMessage.value = 'ลบข้อมูลไม่สำเร็จ อาจมีรายวิชาใช้งานอยู่'
  }
}

const manageCourses = (componentGroupId: number) => {
  router.push(`/component-groups/${componentGroupId}/courses`)
}

const clearFilters = async () => {
  search.value = ''
  filterComponentTypeId.value = null
  filterGroupTypeId.value = null

  latestGroupTypesRequestId += 1
  filterGroupTypes.value = groupTypes.value

  sortBy.value = 'sortOrder'
  sortDirection.value = 'asc'

  if (!isContextual.value) {
    filterCurriculumId.value = null
    filterCoreGroupType.value = null
    filterMajorId.value = null
    majors.value = []
  }

  await loadItems()
}

useAutoFilter(search, loadItems)

onMounted(async () => {
  await loadMasters()

  if (contextualMajorId.value !== null) {
    contextMajor.value = (await majorService.getById(contextualMajorId.value)).data
    filterMajorId.value = contextualMajorId.value
  }

  await loadItems()
})
</script>

<template>
  <section class="page">
    <nav v-if="isContextual && contextMajor" class="breadcrumb">
      <RouterLink to="/curriculums">หลักสูตร</RouterLink>
      <span>›</span>
      <RouterLink :to="`/curriculums/${contextMajor.curriculumId}/majors`">สาขาวิชา</RouterLink>
      <span>›</span>
      <span>กลุ่มวิชา</span>
    </nav>

    <div class="page-header">
      <div>
        <h1>
          {{ isContextual ? `กลุ่มวิชาในสาขา: ${contextMajor?.majorNameTh ?? ''}` : 'กลุ่มวิชาในโครงสร้างหลักสูตร' }}
        </h1>
        <p v-if="isContextual">หลักสูตร: {{ contextMajor?.curriculumNameTh }}</p>
        <p v-else>ผูกสาขาวิชากับกลุ่มวิชาในโครงสร้างหลักสูตร</p>
      </div>

      <div class="header-actions">
        <button
          v-if="isContextual && contextMajor"
          type="button"
          @click="router.push(`/curriculums/${contextMajor.curriculumId}/majors`)"
        >
          กลับไปหน้าสาขา
        </button>
        <button class="primary" type="button" @click="openCreate">เพิ่มกลุ่มวิชา</button>
      </div>
    </div>

    <div class="toolbar filter-toolbar">
      <input v-model.trim="search" placeholder="ค้นหาหมวด/กลุ่มวิชา" @keyup.enter="loadItems" />

      <select v-if="!isContextual" v-model.number="filterCurriculumId" @change="onFilterCurriculum">
        <option :value="null">ทุกหลักสูตร</option>
        <option v-for="item in curriculums" :key="item.curriculumId" :value="item.curriculumId">
          {{ item.curriculumNameTh }}
        </option>
      </select>

      <select v-if="!isContextual" v-model.number="filterCoreGroupType" @change="onFilterCoreGroupType">
        <option :value="null">ทุกกลุ่มแกน</option>
        <option v-for="item in CORE_GROUP_TYPES" :key="item.value" :value="item.value">
          {{ item.label }}
        </option>
      </select>

      <select v-if="!isContextual" v-model.number="filterMajorId" @change="loadItems">
        <option :value="null">ทุกสาขา</option>
        <option v-for="item in majors" :key="item.majorId" :value="item.majorId">
          {{ item.majorNameTh }}
        </option>
      </select>

      <select v-model.number="filterComponentTypeId" @change="onFilterComponentType">
        <option :value="null">ทุกหมวดวิชา</option>
        <option v-for="item in componentTypes" :key="item.componentTypeId" :value="item.componentTypeId">
          {{ item.componentTypeNameTh }}
        </option>
      </select>

      <select v-model.number="filterGroupTypeId" @change="loadItems">
        <option :value="null">ทุกกลุ่มวิชา</option>
        <option v-for="item in filteredGroupTypes" :key="item.groupTypeId" :value="item.groupTypeId">
          {{ item.groupTypeNameTh }}
        </option>
      </select>

      <select v-model="sortBy" @change="loadItems">
        <option value="sortOrder">เรียงลำดับ</option>
        <option value="groupTypeNameTh">ชื่อกลุ่มวิชา</option>
        <option value="componentTypeNameTh">ชื่อหมวดวิชา</option>
        <option value="minCredits">หน่วยกิตขั้นต่ำ</option>
      </select>

      <select v-model="sortDirection" @change="loadItems">
        <option value="asc">น้อยไปมาก</option>
        <option value="desc">มากไปน้อย</option>
      </select>

      <button type="button" @click="clearFilters">ล้างตัวกรอง</button>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
    <p v-if="successMessage" class="success">{{ successMessage }}</p>

    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th v-if="!isContextual">หลักสูตร</th>
            <th v-if="!isContextual">สาขา</th>
            <th>หมวดวิชา</th>
            <th>กลุ่มวิชา</th>
            <th>หน่วยกิตขั้นต่ำ</th>
            <th>ลำดับ</th>
            <th>จัดการ</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td :colspan="isContextual ? 5 : 7">กำลังโหลด...</td>
          </tr>

          <tr v-else-if="!items.length">
            <td :colspan="isContextual ? 5 : 7">ไม่พบข้อมูลตามเงื่อนไขที่ค้นหา</td>
          </tr>

          <tr v-for="item in items" :key="item.componentGroupId">
            <td v-if="!isContextual">{{ item.curriculumNameTh }}</td>
            <td v-if="!isContextual">{{ item.majorNameTh }}</td>
            <td>{{ item.componentTypeNameTh }}</td>
            <td>{{ item.groupTypeNameTh }}</td>
            <td>{{ item.minCredits }}</td>
            <td>{{ item.sortOrder }}</td>
            <td class="actions">
              <button class="primary" type="button" @click="manageCourses(item.componentGroupId)">
                จัดการรายวิชา
              </button>
              <button type="button" @click="openEdit(item)">แก้ไข</button>
              <button class="danger" type="button" @click="remove(item.componentGroupId)">ลบ</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="isFormOpen" class="modal-backdrop">
      <form class="modal" @submit.prevent="submit">
        <div class="modal-header">
          <h2>{{ editingId ? 'แก้ไขกลุ่มวิชา' : 'เพิ่มกลุ่มวิชา' }}</h2>
          <button type="button" @click="closeForm">ปิด</button>
        </div>

        <p v-if="isContextual" class="context-note">
          สาขา: {{ contextMajor?.majorNameTh }}
        </p>

        <template v-if="editingId">
          <label v-if="!isContextual">
            หลักสูตร
            <select v-model.number="formCurriculumId" required @change="onFormCurriculum">
              <option :value="0">-- เลือก --</option>
              <option v-for="item in curriculums" :key="item.curriculumId" :value="item.curriculumId">
                {{ item.curriculumNameTh }}
              </option>
            </select>
          </label>

          <label v-if="!isContextual">
            สาขา
            <select v-model.number="form.majorId" required @change="onFormMajorChange">
              <option :value="0">-- เลือก --</option>
              <option v-for="item in formMajors" :key="item.majorId" :value="item.majorId">
                {{ item.majorNameTh }}
              </option>
            </select>
          </label>

          <label>
            หมวดวิชา
            <select v-model.number="editComponentTypeId" @change="form.groupTypeId = 0">
              <option :value="null">-- เลือกหมวดวิชา --</option>
              <option v-for="item in componentTypes" :key="item.componentTypeId" :value="item.componentTypeId">
                {{ item.componentTypeNameTh }}
              </option>
            </select>
          </label>

          <label>
            กลุ่มวิชา
            <select v-model.number="form.groupTypeId" required>
              <option :value="0">-- เลือกกลุ่มวิชา --</option>
              <option
                v-for="item in editGroupTypesInSelectedComponent"
                :key="item.groupTypeId"
                :value="item.groupTypeId"
              >
                {{ item.groupTypeNameTh }}
              </option>
            </select>
          </label>

          <label>
            หน่วยกิตขั้นต่ำ
            <input v-model.number="form.minCredits" type="number" min="0" required />
          </label>

          <label>
            ลำดับ
            <input v-model.number="form.sortOrder" type="number" min="0" required />
          </label>
        </template>

        <template v-else>
          <label v-if="!isContextual">
            หลักสูตร
            <select v-model.number="formCurriculumId" required @change="onFormCurriculum">
              <option :value="0">-- เลือก --</option>
              <option v-for="item in curriculums" :key="item.curriculumId" :value="item.curriculumId">
                {{ item.curriculumNameTh }}
              </option>
            </select>
          </label>

          <label v-if="!isContextual">
            สาขา
            <select v-model.number="form.majorId" required @change="onFormMajorChange">
              <option :value="0">-- เลือก --</option>
              <option v-for="item in formMajors" :key="item.majorId" :value="item.majorId">
                {{ item.majorNameTh }}
              </option>
            </select>
          </label>

          <label>
            เลือกหมวดวิชา
            <select v-model.number="selectedComponentTypeId">
              <option :value="null">-- เลือกหมวดวิชา --</option>
              <option v-for="item in componentTypes" :key="item.componentTypeId" :value="item.componentTypeId">
                {{ item.componentTypeNameTh }}
              </option>
            </select>
          </label>

          <div class="create-helper">
            เลือกแล้ว {{ selectedGroupCount }} กลุ่ม
          </div>

          <div class="create-actions">
            <button type="button" @click="selectAllVisibleGroups" :disabled="!selectedComponentTypeId">
              เลือกทั้งหมดในหมวดนี้
            </button>
            <button type="button" @click="clearVisibleGroups" :disabled="!selectedComponentTypeId">
              ล้างกลุ่มในหมวดนี้
            </button>
            <button type="button" @click="clearAllSelectedGroups" :disabled="selectedGroupCount === 0">
              ล้างทั้งหมด
            </button>
          </div>

          <label class="overwrite-box">
            <input v-model="overwriteExisting" type="checkbox" />
            <span>อัปเดตหน่วยกิตขั้นต่ำของกลุ่มที่มีอยู่แล้ว</span>
          </label>

          <div v-if="!selectedComponentTypeId" class="empty-box">
            กรุณาเลือกหมวดวิชาก่อน
          </div>

          <div v-else-if="!createGroupTypesInSelectedComponent.length" class="empty-box">
            หมวดวิชานี้ยังไม่มีกลุ่มวิชา
          </div>

          <div v-else class="group-picker">
            <div v-for="group in createGroupTypesInSelectedComponent" :key="group.groupTypeId" class="group-row">
              <label class="group-check">
                <input
                  type="checkbox"
                  :checked="isGroupSelected(group.groupTypeId)"
                  @change="toggleGroup(group)"
                />
                <span>
                  <strong>{{ group.groupTypeNameTh }}</strong>
                  <small v-if="existingGroupTypeIds.has(group.groupTypeId)" class="existing-label">
                    มีอยู่แล้ว *
                  </small>
                </span>
              </label>

              <input
                class="credit-input"
                type="number"
                min="0"
                :disabled="!isGroupSelected(group.groupTypeId)"
                :value="selectedGroupItems[group.groupTypeId] ?? getDefaultMinCredits(group)"
                @input="updateSelectedMinCredits(group.groupTypeId, Number(($event.target as HTMLInputElement).value))"
              />
            </div>
          </div>
        </template>

        <div class="form-actions">
          <button type="button" @click="closeForm">ยกเลิก</button>
          <button class="primary" :disabled="saving || (!editingId && !canSubmitCreate)">
            {{ saving ? 'กำลังบันทึก...' : 'บันทึก' }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.page-header,
.toolbar,
.form-actions,
.header-actions {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  align-items: center;
}

.toolbar {
  justify-content: flex-start;
  flex-wrap: wrap;
  margin: 16px 0;
}

.toolbar select,
.toolbar input {
  min-width: 180px;
}

select,
input {
  width: 100%;
  padding: 9px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
}

.table-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 12px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
}

.actions {
  white-space: nowrap;
}

.actions button {
  margin-left: 6px;
}

button {
  padding: 9px 14px;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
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
  margin-left: 6px;
}

.error {
  color: #dc2626;
  margin: 12px 0;
}

.success {
  color: #15803d;
  margin: 12px 0;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: #0f172a88;
  display: grid;
  place-items: center;
  padding: 20px;
  z-index: 50;
}

.modal {
  width: min(900px, 100%);
  max-height: 92vh;
  overflow: auto;
  background: #fff;
  border-radius: 14px;
  padding: 24px;
  display: grid;
  gap: 14px;
}

.modal label {
  display: grid;
  gap: 6px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.form-actions {
  justify-content: flex-end;
}

.breadcrumb {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
  color: #64748b;
}

.breadcrumb a {
  color: #2563eb;
  text-decoration: none;
}

.context-note {
  padding: 10px;
  background: #eff6ff;
  border-radius: 10px;
}

.create-helper {
  padding: 10px 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  color: #334155;
}

.create-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.overwrite-box {
  display: flex !important;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #f8fafc;
  font-weight: 600;
}

.overwrite-box input {
  width: auto;
  margin: 0;
}

.empty-box {
  padding: 18px;
  text-align: center;
  color: #64748b;
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 12px;
}

.group-picker {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #fff;
}

.group-row {
  display: grid;
  grid-template-columns: 1fr 130px;
  gap: 12px;
  align-items: center;
  padding: 10px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #f8fafc;
}

.group-check {
  display: flex !important;
  flex-direction: row;
  align-items: center;
  gap: 10px;
}

.group-check input {
  width: auto;
}

.group-check span {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.existing-label {
  color: #c2410c;
  font-weight: 700;
}

.credit-input {
  width: 130px;
}

@media (max-width: 720px) {
  .group-row {
    grid-template-columns: 1fr;
  }

  .credit-input {
    width: 100%;
  }
}
</style>