<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { componentGroupService } from '@/services/componentGroupService'
import { componentCourseService } from '@/services/componentCourseService'
import { courseService } from '@/services/courseService'
import type { ComponentGroup } from '@/models/component-group'
import type { ComponentCourse, CreateComponentCourseRequest } from '@/models/component-course'
import type { Course } from '@/models/course'

const componentGroups = ref<ComponentGroup[]>([])
const courses = ref<Course[]>([])
const items = ref<ComponentCourse[]>([])
const filterComponentGroupId = ref<number | null>(null)
const filterCourseType = ref<0 | 1 | null>(null)
const loading = ref(false)
const errorMessage = ref('')
const isFormOpen = ref(false)
const form = reactive<CreateComponentCourseRequest>({ componentGroupId: 0, courseId: 0 })
const availableCourses = computed(() => courses.value.filter((course) => !items.value.some((x) => x.componentGroupId === form.componentGroupId && x.courseId === course.courseId)))

const loadMasters = async () => {
  const [groupsResponse, coursesResponse] = await Promise.all([
    componentGroupService.getAll({ pageIndex: 1, pageSize: 100 }),
    courseService.getAll({ pageIndex: 1, pageSize: 100 }),
  ])
  componentGroups.value = groupsResponse.data.data
  courses.value = coursesResponse.data.data
}

const loadItems = async () => {
  loading.value = true; errorMessage.value = ''
  try {
    items.value = (await componentCourseService.getAll({
      componentGroupId: filterComponentGroupId.value,
      courseType: filterCourseType.value,
      pageIndex: 1, pageSize: 100,
    })).data.data
  } catch { errorMessage.value = 'โหลดรายวิชาในโครงสร้างไม่สำเร็จ' }
  finally { loading.value = false }
}

const openCreate = () => {
  form.componentGroupId = filterComponentGroupId.value ?? 0
  form.courseId = 0; isFormOpen.value = true
}
const submit = async () => {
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
onMounted(async () => { await loadMasters(); await loadItems() })
</script>

<template>
  <section>
    <div class="page-header"><div><h1>รายวิชาในโครงสร้าง</h1><p>ผูกรายวิชากับกลุ่มวิชา</p></div><button class="primary" @click="openCreate">เพิ่มรายวิชา</button></div>
    <div class="toolbar"><select v-model.number="filterComponentGroupId" @change="loadItems"><option :value="null">ทุกกลุ่มวิชา</option><option v-for="x in componentGroups" :key="x.componentGroupId" :value="x.componentGroupId">{{ x.majorNameTh }} / {{ x.groupTypeNameTh }}</option></select><select v-model.number="filterCourseType" @change="loadItems"><option :value="null">ทุกประเภท</option><option :value="0">ปกติ</option><option :value="1">ระยะสั้น</option></select></div>
    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
    <div class="table-card"><table><thead><tr><th>กลุ่มวิชา</th><th>รหัสวิชา</th><th>ชื่อรายวิชา</th><th>หน่วยกิต</th><th>ประเภท</th><th></th></tr></thead><tbody>
      <tr v-if="loading"><td colspan="6">กำลังโหลด...</td></tr><tr v-else-if="!items.length"><td colspan="6">ไม่พบข้อมูล</td></tr>
      <tr v-for="x in items" :key="`${x.componentGroupId}-${x.courseId}`"><td>{{ groupLabel(x.componentGroupId) }}</td><td>{{ x.courseCode }}</td><td>{{ x.courseNameTh }}</td><td>{{ x.credit }}</td><td>{{ typeLabel(x.courseType) }}</td><td><button class="danger" @click="remove(x.componentGroupId,x.courseId)">ลบ</button></td></tr>
    </tbody></table></div>
    <div v-if="isFormOpen" class="modal-backdrop"><form class="modal" @submit.prevent="submit"><h2>เพิ่มรายวิชาในโครงสร้าง</h2><label>กลุ่มวิชา<select v-model.number="form.componentGroupId" required><option :value="0">-- เลือก --</option><option v-for="x in componentGroups" :key="x.componentGroupId" :value="x.componentGroupId">{{ x.majorNameTh }} / {{ x.groupTypeNameTh }}</option></select></label><label>รายวิชา<select v-model.number="form.courseId" required><option :value="0">-- เลือก --</option><option v-for="x in availableCourses" :key="x.courseId" :value="x.courseId">{{ x.courseCode }} {{ x.courseNameTh }} ({{ typeLabel(x.courseType) }})</option></select></label><div class="actions"><button type="button" @click="isFormOpen=false">ยกเลิก</button><button class="primary">บันทึก</button></div></form></div>
  </section>
</template>

<style scoped>
.page-header,.toolbar,.actions{display:flex;gap:12px;justify-content:space-between;align-items:center}.toolbar{justify-content:flex-start;margin:16px 0}.toolbar select{min-width:240px}select{width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px}.table-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:12px;border-bottom:1px solid #e2e8f0;text-align:left}button{padding:9px 14px;border:0;border-radius:8px;cursor:pointer}.primary{background:#2563eb;color:#fff}.danger{background:#ef4444;color:#fff}.error{color:#dc2626}.modal-backdrop{position:fixed;inset:0;background:#0f172a88;display:grid;place-items:center}.modal{width:min(620px,90vw);background:#fff;border-radius:14px;padding:24px;display:grid;gap:14px}.modal label{display:grid;gap:6px}.actions{justify-content:flex-end}
</style>
