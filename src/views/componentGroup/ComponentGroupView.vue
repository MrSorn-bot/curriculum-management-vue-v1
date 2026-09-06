<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { curriculumService } from '@/services/curriculumService'
import { coreGroupService } from '@/services/coreGroupService'
import { majorService } from '@/services/majorService'
import { groupTypeService } from '@/services/groupTypeService'
import { componentGroupService } from '@/services/componentGroupService'
import type { Curriculum } from '@/models/curriculum'
import type { CoreGroup } from '@/models/core-group'
import type { Major } from '@/models/major'
import type { GroupType } from '@/models/group-type'
import type { ComponentGroup, CreateComponentGroupRequest } from '@/models/component-group'

const curriculums = ref<Curriculum[]>([])
const coreGroups = ref<CoreGroup[]>([])
const majors = ref<Major[]>([])
const groupTypes = ref<GroupType[]>([])
const items = ref<ComponentGroup[]>([])
const loading = ref(false)
const errorMessage = ref('')
const isFormOpen = ref(false)
const editingId = ref<number | null>(null)
const filterCurriculumId = ref<number | null>(null)
const filterCoreGroupId = ref<number | null>(null)
const filterMajorId = ref<number | null>(null)
const filterGroupTypeId = ref<number | null>(null)
const formCoreGroups = ref<CoreGroup[]>([])
const formMajors = ref<Major[]>([])
const formCurriculumId = ref(0)
const formCoreGroupId = ref(0)
const form = reactive<CreateComponentGroupRequest>({ majorId: 0, groupTypeId: 0, minCredits: 0, sortOrder: 1 })

const loadMasters = async () => {
  const [curriculumResponse, groupTypeResponse] = await Promise.all([
    curriculumService.getAll({ pageIndex: 1, pageSize: 100 }),
    groupTypeService.getAll({ pageIndex: 1, pageSize: 100 }),
  ])
  curriculums.value = curriculumResponse.data.data
  groupTypes.value = groupTypeResponse.data.data
}

const loadCoreGroups = async (curriculumId: number | null, target: typeof coreGroups) => {
  target.value = curriculumId
    ? (await coreGroupService.getAll({ curriculumId, pageIndex: 1, pageSize: 100 })).data.data
    : []
}

const loadMajors = async (coreGroupId: number | null, target: typeof majors) => {
  target.value = coreGroupId
    ? (await majorService.getAll({ coreGroupId, pageIndex: 1, pageSize: 100 })).data.data
    : []
}

const onFilterCurriculum = async () => {
  filterCoreGroupId.value = null; filterMajorId.value = null; majors.value = []
  await loadCoreGroups(filterCurriculumId.value, coreGroups); await loadItems()
}
const onFilterCoreGroup = async () => {
  filterMajorId.value = null; await loadMajors(filterCoreGroupId.value, majors); await loadItems()
}
const onFormCurriculum = async () => {
  formCoreGroupId.value = 0; form.majorId = 0; formMajors.value = []
  await loadCoreGroups(formCurriculumId.value || null, formCoreGroups)
}
const onFormCoreGroup = async () => {
  form.majorId = 0; await loadMajors(formCoreGroupId.value || null, formMajors)
}

const loadItems = async () => {
  loading.value = true; errorMessage.value = ''
  try {
    items.value = (await componentGroupService.getAll({
      curriculumId: filterCurriculumId.value,
      coreGroupId: filterCoreGroupId.value,
      majorId: filterMajorId.value,
      groupTypeId: filterGroupTypeId.value,
      pageIndex: 1, pageSize: 100,
    })).data.data
  } catch { errorMessage.value = 'โหลดข้อมูลกลุ่มวิชาไม่สำเร็จ' }
  finally { loading.value = false }
}

const nextSortOrder = (majorId: number) => {
  const values = items.value.filter((x) => x.majorId === majorId).map((x) => x.sortOrder)
  return values.length ? Math.max(...values) + 1 : 1
}

const openCreate = () => {
  editingId.value = null; formCurriculumId.value = 0; formCoreGroupId.value = 0
  formCoreGroups.value = []; formMajors.value = []
  form.majorId = 0; form.groupTypeId = 0; form.minCredits = 0; form.sortOrder = 1
  isFormOpen.value = true
}

const openEdit = async (item: ComponentGroup) => {
  editingId.value = item.componentGroupId
  formCurriculumId.value = item.curriculumId; await loadCoreGroups(item.curriculumId, formCoreGroups)
  formCoreGroupId.value = item.coreGroupId; await loadMajors(item.coreGroupId, formMajors)
  form.majorId = item.majorId; form.groupTypeId = item.groupTypeId
  form.minCredits = item.minCredits; form.sortOrder = item.sortOrder
  isFormOpen.value = true
}

const submit = async () => {
  errorMessage.value = ''
  if (form.majorId <= 0 || form.groupTypeId <= 0) { errorMessage.value = 'กรุณาเลือกสาขาและกลุ่มวิชา'; return }
  try {
    if (editingId.value) await componentGroupService.update(editingId.value, { ...form })
    else await componentGroupService.create({ ...form })
    isFormOpen.value = false; await loadItems()
  } catch { errorMessage.value = 'บันทึกข้อมูลไม่สำเร็จ' }
}

const remove = async (id: number) => {
  if (!confirm('ต้องการลบกลุ่มวิชานี้หรือไม่?')) return
  try { await componentGroupService.remove(id); await loadItems() }
  catch { errorMessage.value = 'ลบข้อมูลไม่สำเร็จ อาจมีรายวิชาใช้งานอยู่' }
}

const groupLabel = (id: number) => {
  const group = groupTypes.value.find((x) => x.groupTypeId === id)
  return group ? `${group.componentTypeNameTh} / ${group.groupTypeNameTh}` : `ID: ${id}`
}

onMounted(async () => { await loadMasters(); await loadItems() })
</script>

<template>
  <section class="page">
    <div class="page-header"><div><h1>กลุ่มวิชาในโครงสร้างหลักสูตร</h1><p>ผูกสาขาวิชากับกลุ่มวิชาโดยตรง</p></div><button class="primary" @click="openCreate">เพิ่มกลุ่มวิชา</button></div>
    <div class="toolbar">
      <select v-model.number="filterCurriculumId" @change="onFilterCurriculum"><option :value="null">ทุกหลักสูตร</option><option v-for="x in curriculums" :key="x.curriculumId" :value="x.curriculumId">{{ x.curriculumNameTh }}</option></select>
      <select v-model.number="filterCoreGroupId" @change="onFilterCoreGroup"><option :value="null">ทุกกลุ่มแกน</option><option v-for="x in coreGroups" :key="x.coreGroupId" :value="x.coreGroupId">{{ x.coreGroupNameTh }}</option></select>
      <select v-model.number="filterMajorId" @change="loadItems"><option :value="null">ทุกสาขา</option><option v-for="x in majors" :key="x.majorId" :value="x.majorId">{{ x.majorNameTh }}</option></select>
      <select v-model.number="filterGroupTypeId" @change="loadItems"><option :value="null">ทุกกลุ่มวิชา</option><option v-for="x in groupTypes" :key="x.groupTypeId" :value="x.groupTypeId">{{ x.componentTypeNameTh }} / {{ x.groupTypeNameTh }}</option></select>
    </div>
    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
    <div class="table-card"><table><thead><tr><th>หลักสูตร</th><th>กลุ่มแกน</th><th>สาขา</th><th>หมวด / กลุ่มวิชา</th><th>หน่วยกิตขั้นต่ำ</th><th>ลำดับ</th><th></th></tr></thead><tbody>
      <tr v-if="loading"><td colspan="7">กำลังโหลด...</td></tr>
      <tr v-else-if="!items.length"><td colspan="7">ไม่พบข้อมูล</td></tr>
      <tr v-for="x in items" :key="x.componentGroupId"><td>{{ x.curriculumNameTh }}</td><td>{{ x.coreGroupNameTh }}</td><td>{{ x.majorNameTh }}</td><td>{{ groupLabel(x.groupTypeId) }}</td><td>{{ x.minCredits }}</td><td>{{ x.sortOrder }}</td><td class="actions"><button @click="openEdit(x)">แก้ไข</button><button class="danger" @click="remove(x.componentGroupId)">ลบ</button></td></tr>
    </tbody></table></div>
    <div v-if="isFormOpen" class="modal-backdrop"><form class="modal" @submit.prevent="submit"><h2>{{ editingId ? 'แก้ไข' : 'เพิ่ม' }}กลุ่มวิชา</h2>
      <label>หลักสูตร<select v-model.number="formCurriculumId" required @change="onFormCurriculum"><option :value="0">-- เลือก --</option><option v-for="x in curriculums" :key="x.curriculumId" :value="x.curriculumId">{{ x.curriculumNameTh }}</option></select></label>
      <label>กลุ่มแกน<select v-model.number="formCoreGroupId" required @change="onFormCoreGroup"><option :value="0">-- เลือก --</option><option v-for="x in formCoreGroups" :key="x.coreGroupId" :value="x.coreGroupId">{{ x.coreGroupNameTh }}</option></select></label>
      <label>สาขา<select v-model.number="form.majorId" required @change="form.sortOrder = nextSortOrder(form.majorId)"><option :value="0">-- เลือก --</option><option v-for="x in formMajors" :key="x.majorId" :value="x.majorId">{{ x.majorNameTh }}</option></select></label>
      <label>กลุ่มวิชา<select v-model.number="form.groupTypeId" required><option :value="0">-- เลือก --</option><option v-for="x in groupTypes" :key="x.groupTypeId" :value="x.groupTypeId">{{ x.componentTypeNameTh }} / {{ x.groupTypeNameTh }}</option></select></label>
      <label>หน่วยกิตขั้นต่ำ<input v-model.number="form.minCredits" type="number" min="0" required /></label><label>ลำดับ<input v-model.number="form.sortOrder" type="number" min="0" required /></label>
      <div class="form-actions"><button type="button" @click="isFormOpen = false">ยกเลิก</button><button class="primary" type="submit">บันทึก</button></div>
    </form></div>
  </section>
</template>

<style scoped>
.page-header,.toolbar,.form-actions{display:flex;gap:12px;justify-content:space-between;align-items:center}.toolbar{justify-content:flex-start;flex-wrap:wrap;margin:16px 0}.toolbar select{min-width:180px}select,input{width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px}.table-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:12px;border-bottom:1px solid #e2e8f0;text-align:left}.actions{white-space:nowrap}button{padding:9px 14px;border:0;border-radius:8px;cursor:pointer}.primary{background:#2563eb;color:#fff}.danger{background:#ef4444;color:#fff;margin-left:6px}.error{color:#dc2626}.modal-backdrop{position:fixed;inset:0;background:#0f172a88;display:grid;place-items:center;padding:20px}.modal{width:min(680px,100%);background:#fff;border-radius:14px;padding:24px;display:grid;gap:14px}.modal label{display:grid;gap:6px}.form-actions{justify-content:flex-end}
</style>
