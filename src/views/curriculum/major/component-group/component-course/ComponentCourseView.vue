<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { componentGroupService } from '@/services/componentGroupService'
import { componentCourseService } from '@/services/componentCourseService'
import { courseService } from '@/services/courseService'
import { useAutoFilter } from '@/composables/useAutoFilter'
import { majorService } from '@/services/majorService'
import type { ComponentGroup } from '@/models/component-group'
import type { ComponentCourse, CreateComponentCourseRequest } from '@/models/component-course'
import type { Course } from '@/models/course'
import type { Major } from '@/models/major'

const componentGroups = ref<ComponentGroup[]>([])
const courses = ref<Course[]>([])
const majors = ref<Major[]>([])
const items = ref<ComponentCourse[]>([])
const filterComponentGroupId = ref<number | null>(null)
const filterCourseType = ref<0 | 1 | null>(null)
const filterOwnerMajorId = ref<number | null>(null), filterCredit = ref<number | null>(null), filterStatus = ref<string | null>(null), filterExternalOwnerName = ref(''), search = ref('')
const sortBy = ref<'courseCode' | 'courseNameTh' | 'credit' | 'courseType'>('courseCode'), sortDirection = ref<'asc' | 'desc'>('asc')
const modalSearch = ref(''), modalCourseType = ref<0 | 1 | null>(null), modalOwnerMajorId = ref<number | null>(null), modalStatus = ref<string | null>(null), showOnlyAvailable = ref(true)
const loading = ref(false)
const errorMessage = ref('')
const isFormOpen = ref(false)
const formExistingCourseIds = ref<number[]>([])
const form = reactive<CreateComponentCourseRequest>({ componentGroupId: 0, courseId: 0 })
const route = useRoute()
const router = useRouter()
const contextualComponentGroupId = computed(() => {
  const value = Number(route.params.componentGroupId)
  return Number.isInteger(value) && value > 0 ? value : null
})
const isContextual = computed(() => contextualComponentGroupId.value !== null)
const contextGroup = ref<ComponentGroup | null>(null)
let latestItemsRequestId = 0
const modalCourses = computed(() => courses.value.filter((course) => {
  const alreadyAdded = formExistingCourseIds.value.includes(course.courseId)
  return (!showOnlyAvailable.value || !alreadyAdded) && (!modalSearch.value || `${course.courseCode} ${course.courseNameTh} ${course.courseNameEn ?? ''}`.toLowerCase().includes(modalSearch.value.toLowerCase())) && (modalCourseType.value === null || course.courseType === modalCourseType.value) && (modalOwnerMajorId.value === null || course.ownerMajorId === modalOwnerMajorId.value) && (modalStatus.value === null || course.status === modalStatus.value)
}))

const loadMasters = async () => {
  const [groupsResponse, coursesResponse, majorsResponse] = await Promise.all([
    componentGroupService.getAll({ pageIndex: 1, pageSize: 100 }),
    courseService.getAll({ pageIndex: 1, pageSize: 100 }), majorService.getAll({ pageIndex: 1, pageSize: 100 }),
  ])
  componentGroups.value = groupsResponse.data.data
  courses.value = coursesResponse.data.data
  majors.value = majorsResponse.data.data
}

const loadItems = async () => {
  const requestId = ++latestItemsRequestId
  loading.value = true; errorMessage.value = ''
  try {
    const response = await componentCourseService.getAll({
      componentGroupId: contextualComponentGroupId.value ?? filterComponentGroupId.value,
      courseType: filterCourseType.value, ownerMajorId: filterOwnerMajorId.value, credit: filterCredit.value, status: filterStatus.value, externalOwnerName: filterExternalOwnerName.value || null, search: search.value || null, sortBy: sortBy.value, sortDirection: sortDirection.value,
      pageIndex: 1, pageSize: 100,
    })
    if (requestId === latestItemsRequestId) items.value = response.data.data
  } catch (error: any) {
    if (requestId === latestItemsRequestId) errorMessage.value = error.response?.data?.message ?? 'โหลดรายวิชาในโครงสร้างไม่สำเร็จ'
  } finally {
    if (requestId === latestItemsRequestId) loading.value = false
  }
}

const openCreate = () => {
  form.componentGroupId = contextualComponentGroupId.value ?? filterComponentGroupId.value ?? 0
  form.courseId = 0; modalSearch.value = ''; modalCourseType.value = null; modalOwnerMajorId.value = null; modalStatus.value = null; showOnlyAvailable.value = true; loadExistingCoursesForForm(); isFormOpen.value = true
}
const loadExistingCoursesForForm = async () => { formExistingCourseIds.value = form.componentGroupId > 0 ? (await componentCourseService.getAll({ componentGroupId: form.componentGroupId, pageIndex: 1, pageSize: 500 })).data.data.map(x => x.courseId) : [] }
const submit = async () => {
  if (contextualComponentGroupId.value !== null) form.componentGroupId = contextualComponentGroupId.value
  if (form.componentGroupId <= 0 || form.courseId <= 0) { errorMessage.value = 'กรุณาเลือกกลุ่มวิชาและรายวิชา'; return }
  try { await componentCourseService.create({ ...form }); isFormOpen.value = false; await loadItems() }
  catch { errorMessage.value = 'เพิ่มรายวิชาไม่สำเร็จหรือมีรายการนี้อยู่แล้ว' }
}
const remove = async (groupId: number, courseId: number) => {
  if (!confirm('ต้องการนำรายวิชานี้ออกจากโครงสร้างหรือไม่?')) return
  try { await componentCourseService.remove(groupId, courseId); await loadItems() }
  catch { errorMessage.value = 'ลบรายการไม่สำเร็จ' }
}
const groupLabel = (id: number) => {
  const x = componentGroups.value.find((g) => g.componentGroupId === id)
  return x ? `${x.majorNameTh} / ${x.groupTypeNameTh}` : `ID: ${id}`
}
const typeLabel = (value: 0 | 1) => value === 1 ? 'ระยะสั้น' : 'ปกติ'
const ownerLabel = (x: ComponentCourse) => x.ownerMajorNameTh ?? x.externalOwnerName ?? '-'
const clearFilters = async () => { search.value = ''; filterCourseType.value = null; filterOwnerMajorId.value = null; filterCredit.value = null; filterStatus.value = null; filterExternalOwnerName.value = ''; sortBy.value = 'courseCode'; sortDirection.value = 'asc'; if (!isContextual.value) filterComponentGroupId.value = null; await loadItems() }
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
  <section>
    <nav v-if="isContextual && contextGroup" class="breadcrumb"><RouterLink to="/curriculums">หลักสูตร</RouterLink><span>›</span><RouterLink :to="`/curriculums/${contextGroup.curriculumId}/majors`">สาขาวิชา</RouterLink><span>›</span><RouterLink :to="`/majors/${contextGroup.majorId}/component-groups`">กลุ่มวิชา</RouterLink><span>›</span><span>รายวิชาในกลุ่ม</span></nav>
    <div class="page-header"><div><h1>{{ isContextual ? `รายวิชาในกลุ่ม: ${contextGroup?.groupTypeNameTh ?? ''}` : 'รายวิชาในโครงสร้าง' }}</h1><p v-if="isContextual">{{ contextGroup?.curriculumNameTh }} / {{ contextGroup?.majorNameTh }}</p><p v-else>ผูกรายวิชากับกลุ่มวิชา</p></div><div class="header-actions"><button v-if="isContextual && contextGroup" @click="router.push(`/majors/${contextGroup.majorId}/component-groups`)">กลับไปหน้ากลุ่ม</button><button class="primary" @click="openCreate">เพิ่มรายวิชา</button></div></div>
    <div class="toolbar filter-toolbar"><input v-model.trim="search" placeholder="ค้นหารหัส/ชื่อรายวิชา" @keyup.enter="loadItems" /><select v-if="!isContextual" v-model.number="filterComponentGroupId" @change="loadItems"><option :value="null">ทุกกลุ่มวิชา</option><option v-for="x in componentGroups" :key="x.componentGroupId" :value="x.componentGroupId">{{ x.majorNameTh }} / {{ x.groupTypeNameTh }}</option></select><select v-model.number="filterCourseType" @change="loadItems"><option :value="null">ทุกประเภท</option><option :value="0">ปกติ</option><option :value="1">ระยะสั้น</option></select><select v-model.number="filterOwnerMajorId" @change="loadItems"><option :value="null">ทุกเจ้าของสาขา</option><option v-for="x in majors" :key="x.majorId" :value="x.majorId">{{ x.majorNameTh }}</option></select><input v-model.trim="filterExternalOwnerName" placeholder="เจ้าของภายนอก" @change="loadItems" @keyup.enter="loadItems" /><input v-model.number="filterCredit" type="number" min="0" placeholder="หน่วยกิต" @change="loadItems" /><select v-model="filterStatus" @change="loadItems"><option :value="null">ทุกสถานะ</option><option value="ACTIVE">ACTIVE</option><option value="INACTIVE">INACTIVE</option></select><select v-model="sortBy" @change="loadItems"><option value="courseCode">รหัสวิชา</option><option value="courseNameTh">ชื่อรายวิชา</option><option value="credit">หน่วยกิต</option><option value="courseType">ประเภท</option></select><select v-model="sortDirection" @change="loadItems"><option value="asc">น้อยไปมาก</option><option value="desc">มากไปน้อย</option></select><button @click="clearFilters">ล้างตัวกรอง</button></div>
    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
    <div class="table-card"><table><thead><tr><th v-if="!isContextual">กลุ่มวิชา</th><th>รหัสวิชา</th><th>ชื่อรายวิชา</th><th>หน่วยกิต</th><th>ประเภท</th><th>เจ้าของรายวิชา</th><th>จัดการ</th></tr></thead><tbody>
      <tr v-if="loading"><td :colspan="isContextual ? 6 : 7">กำลังโหลด...</td></tr><tr v-else-if="!items.length"><td :colspan="isContextual ? 6 : 7">ไม่พบข้อมูลตามเงื่อนไขที่ค้นหา</td></tr>
      <tr v-for="x in items" :key="`${x.componentGroupId}-${x.courseId}`"><td v-if="!isContextual">{{ groupLabel(x.componentGroupId) }}</td><td>{{ x.courseCode }}</td><td>{{ x.courseNameTh }}</td><td>{{ x.credit }}</td><td>{{ typeLabel(x.courseType) }}</td><td>{{ ownerLabel(x) }}</td><td><button class="danger" @click="remove(x.componentGroupId,x.courseId)">ลบ</button></td></tr>
    </tbody></table></div>
    <div v-if="isFormOpen" class="modal-backdrop"><form class="modal" @submit.prevent="submit"><h2>เพิ่มรายวิชาในโครงสร้าง</h2><p v-if="isContextual" class="context-note">กลุ่มวิชา: {{ contextGroup?.groupTypeNameTh }}</p><label v-if="!isContextual">กลุ่มวิชา<select v-model.number="form.componentGroupId" required @change="loadExistingCoursesForForm"><option :value="0">-- เลือก --</option><option v-for="x in componentGroups" :key="x.componentGroupId" :value="x.componentGroupId">{{ x.majorNameTh }} / {{ x.groupTypeNameTh }}</option></select></label><div class="toolbar"><input v-model.trim="modalSearch" placeholder="ค้นหารหัส/ชื่อ" /><select v-model.number="modalCourseType"><option :value="null">ทุกประเภท</option><option :value="0">ปกติ</option><option :value="1">ระยะสั้น</option></select><select v-model.number="modalOwnerMajorId"><option :value="null">ทุกเจ้าของ</option><option v-for="x in majors" :key="x.majorId" :value="x.majorId">{{ x.majorNameTh }}</option></select><select v-model="modalStatus"><option :value="null">ทุกสถานะ</option><option value="ACTIVE">ACTIVE</option><option value="INACTIVE">INACTIVE</option></select><label><input v-model="showOnlyAvailable" type="checkbox" /> แสดงเฉพาะที่ยังไม่เพิ่ม</label></div><label>รายวิชา<select v-model.number="form.courseId" required><option :value="0">-- เลือก --</option><option v-for="x in modalCourses" :key="x.courseId" :value="x.courseId">{{ x.courseCode }} {{ x.courseNameTh }} ({{ typeLabel(x.courseType) }})</option></select></label><div class="actions"><button type="button" @click="isFormOpen=false">ยกเลิก</button><button class="primary">บันทึก</button></div></form></div>
  </section>
</template>

<style scoped>
.page-header,.toolbar,.actions,.header-actions{display:flex;gap:12px;justify-content:space-between;align-items:center}.toolbar{justify-content:flex-start;margin:16px 0}.toolbar select{min-width:240px}select{width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px}.table-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:12px;border-bottom:1px solid #e2e8f0;text-align:left}button{padding:9px 14px;border:0;border-radius:8px;cursor:pointer}.primary{background:#2563eb;color:#fff}.danger{background:#ef4444;color:#fff}.error{color:#dc2626}.modal-backdrop{position:fixed;inset:0;background:#0f172a88;display:grid;place-items:center}.modal{width:min(620px,90vw);background:#fff;border-radius:14px;padding:24px;display:grid;gap:14px}.modal label{display:grid;gap:6px}.actions{justify-content:flex-end}.breadcrumb{display:flex;gap:8px;margin-bottom:14px;color:#64748b}.breadcrumb a{color:#2563eb;text-decoration:none}.context-note{padding:10px;background:#eff6ff;border-radius:10px}
</style>
