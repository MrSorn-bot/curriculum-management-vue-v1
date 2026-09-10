<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import axios from 'axios'
import { componentGroupService } from '@/services/componentGroupService'
import { componentGroupSyncService } from '@/services/componentGroupSyncService'
import { componentTypeService } from '@/services/componentTypeService'
import { groupTypeService } from '@/services/groupTypeService'
import { majorService } from '@/services/majorService'
import type { Curriculum } from '@/models/curriculum'
import type { Major } from '@/models/major'
import type { ComponentType } from '@/models/component-type'
import type { GroupType } from '@/models/group-type'
import type { SyncComponentGroupResult } from '@/models/component-group-sync'

const props = defineProps<{ open: boolean; curriculum?: Curriculum | null; major?: Major | null }>()
const emit = defineEmits<{ close: []; saved: [] }>()
const majors = ref<Major[]>([])
const componentTypes = ref<ComponentType[]>([])
const groupTypes = ref<GroupType[]>([])
const selectedMajorIds = ref<number[]>([])
const selectedComponentTypeId = ref<number | null>(null)
const selected = reactive<Record<number, number>>({})
const existingIds = ref<Set<number>>(new Set())
const loading = ref(false)
const saving = ref(false)
const overwriteExisting = ref(false)
const error = ref('')
const result = ref<SyncComponentGroupResult | null>(null)
const apiError = (reason: unknown, fallback: string) => axios.isAxiosError(reason) && typeof reason.response?.data?.message === 'string' ? reason.response.data.message : fallback
const isCurriculumFlow = computed(() => !!props.curriculum)
const title = computed(() => props.major
  ? `จัดหมวดวิชาให้สาขา ${props.major.majorNameTh}`
  : `จัดหมวดวิชาให้สาขาในหลักสูตร ${props.curriculum?.curriculumNameTh ?? ''}`)
const selectedCount = computed(() => Object.keys(selected).length)
const selectedMajorCount = computed(() => selectedMajorIds.value.length)
const hasInvalidCredits = computed(() => Object.values(selected).some((credits) => !Number.isFinite(credits) || credits < 0))
const allMajorsSelected = computed(() => majors.value.length > 0 && selectedMajorIds.value.length === majors.value.length)
const majorsIndeterminate = computed(() => selectedMajorIds.value.length > 0 && !allMajorsSelected.value)
const groupsFor = (typeId: number) => groupTypes.value.filter((group) => group.componentTypeId === typeId)
const visibleGroups = computed(() => selectedComponentTypeId.value === null ? [] : groupsFor(selectedComponentTypeId.value))
const isSelected = (id: number) => selected[id] !== undefined
const typeSelectedCount = (typeId: number) => groupsFor(typeId).filter((group) => isSelected(group.groupTypeId)).length
const typeChecked = (typeId: number) => { const groups = groupsFor(typeId); return groups.length > 0 && typeSelectedCount(typeId) === groups.length }
const typeIndeterminate = (typeId: number) => { const count = typeSelectedCount(typeId); return count > 0 && !typeChecked(typeId) }
const defaultCredits = 6
const setGroup = (id: number, checked: boolean) => { if (checked) selected[id] ??= defaultCredits; else delete selected[id] }
const setType = (typeId: number, checked: boolean) => groupsFor(typeId).forEach((group) => setGroup(group.groupTypeId, checked))
const loadExisting = async () => {
  if (selectedMajorIds.value.length !== 1) { existingIds.value = new Set(); return }
  existingIds.value = new Set((await componentGroupService.getAll({ majorId: selectedMajorIds.value[0], pageIndex: 1, pageSize: 500 })).data.data.map((item) => item.groupTypeId))
}
const load = async () => {
  loading.value = true; error.value = ''; Object.keys(selected).forEach((id) => delete selected[Number(id)])
  try {
    const [types, groups] = await Promise.all([
      componentTypeService.getAll({ pageIndex: 1, pageSize: 500 }),
      groupTypeService.getAll({ pageIndex: 1, pageSize: 500 }),
    ])
    componentTypes.value = types.data.data; groupTypes.value = groups.data.data
    selectedComponentTypeId.value = componentTypes.value[0]?.componentTypeId ?? null
    if (props.major) { majors.value = [props.major]; selectedMajorIds.value = [props.major.majorId] }
    else if (props.curriculum) {
      majors.value = (await majorService.getAll({ curriculumId: props.curriculum.curriculumId, pageIndex: 1, pageSize: 500 })).data.data
      selectedMajorIds.value = majors.value.length === 1 ? [majors.value[0]!.majorId] : []
    }
    await loadExisting()
  } catch (reason) { error.value = apiError(reason, 'โหลดข้อมูลหมวดวิชาไม่สำเร็จ') }
  finally { loading.value = false }
}
watch(() => props.open, (open) => { if (open) void load() })
watch(selectedMajorIds, () => { if (props.open) void loadExisting() })
const toggleMajor = (majorId: number, checked: boolean) => {
  selectedMajorIds.value = checked ? [...new Set([...selectedMajorIds.value, majorId])] : selectedMajorIds.value.filter((id) => id !== majorId)
}
const toggleAllMajors = (checked: boolean) => { selectedMajorIds.value = checked ? majors.value.map((major) => major.majorId) : [] }
const save = async () => {
  if (!selectedMajorIds.value.length || !selectedCount.value || hasInvalidCredits.value || saving.value) return
  saving.value = true; error.value = ''
  try {
    const items = Object.entries(selected).map(([groupTypeId, minCredits]) => ({ groupTypeId: Number(groupTypeId), minCredits }))
    result.value = props.curriculum
      ? (await componentGroupSyncService.syncSelectedGroups({ curriculumId: props.curriculum.curriculumId, majorIds: selectedMajorIds.value, items, overwriteExisting: overwriteExisting.value })).data
      : (await componentGroupSyncService.sync({ majorIds: selectedMajorIds.value, groupTypes: items, overwriteExisting: overwriteExisting.value })).data
    emit('saved')
  } catch (reason) { error.value = apiError(reason, 'บันทึกหมวดวิชาให้สาขาไม่สำเร็จ') }
  finally { saving.value = false }
}
</script>
<template>
  <div v-if="open" class="backdrop" @click.self="emit('close')"><form class="modal" @submit.prevent="save">
    <header><h2>{{ title }}</h2><button type="button" @click="emit('close')">ปิด</button></header>
    <p v-if="error" class="error">{{ error }}</p><p v-if="result" class="result">สร้าง {{ result.createdCount }} / อัปเดต {{ result.updatedCount }} / ข้าม {{ result.skippedCount }}<br v-if="result.errors.length" />{{ result.errors.join(', ') }}</p><p v-if="loading">กำลังโหลดข้อมูล...</p>
    <template v-else><section v-if="isCurriculumFlow" class="major-picker"><strong>เลือกสาขาในหลักสูตรนี้</strong><p v-if="!majors.length" class="empty">หลักสูตรนี้ยังไม่มีสาขา</p><details v-else><summary>{{ allMajorsSelected ? 'เลือกทุกสาขา' : selectedMajorCount ? `เลือกแล้ว ${selectedMajorCount} สาขา` : 'เลือกสาขา' }}</summary><div class="dropdown-options"><label class="check"><input :checked="allMajorsSelected" :indeterminate="majorsIndeterminate" type="checkbox" @change="toggleAllMajors(($event.target as HTMLInputElement).checked)" /> เลือกทุกสาขา</label><label v-for="item in majors" :key="item.majorId" class="check"><input :checked="selectedMajorIds.includes(item.majorId)" type="checkbox" @change="toggleMajor(item.majorId, ($event.target as HTMLInputElement).checked)" /> {{ item.majorNameTh }}</label><button type="button" @click="selectedMajorIds = []">ล้างที่เลือก</button></div></details></section><p v-else class="context">สาขา: {{ props.major?.majorNameTh }}</p>
      <label class="overwrite"><input v-model="overwriteExisting" type="checkbox" /> อัปเดตหน่วยกิตขั้นต่ำของกลุ่มที่มีอยู่แล้ว</label>
      <label>เลือกหมวดวิชา<select v-model.number="selectedComponentTypeId"><option v-for="type in componentTypes" :key="type.componentTypeId" :value="type.componentTypeId">{{ type.componentTypeNameTh }}</option></select></label>
      <p>เลือกแล้ว {{ selectedMajorCount }} สาขา / {{ selectedCount }} กลุ่ม <span v-if="existingIds.size">(กลุ่มที่มีอยู่แล้วจะแสดงเครื่องหมาย *)</span></p>
      <p v-if="selectedComponentTypeId !== null && !visibleGroups.length" class="empty">หมวดวิชานี้ยังไม่มีกลุ่มวิชา</p>
      <section v-else class="type"><div v-for="group in visibleGroups" :key="group.groupTypeId" class="group"><label><input :checked="isSelected(group.groupTypeId)" type="checkbox" @change="setGroup(group.groupTypeId, ($event.target as HTMLInputElement).checked)" /> {{ group.groupTypeNameTh }} <small v-if="existingIds.has(group.groupTypeId)">มีอยู่แล้ว *</small></label><input :value="selected[group.groupTypeId] ?? defaultCredits" :disabled="!isSelected(group.groupTypeId)" type="number" min="0" @input="selected[group.groupTypeId] = Number(($event.target as HTMLInputElement).value)" /></div></section>
      <footer><button type="button" @click="emit('close')">ยกเลิก</button><button class="primary" :disabled="!selectedMajorCount || !selectedCount || hasInvalidCredits || saving">{{ saving ? 'กำลังบันทึก...' : 'บันทึก' }}</button></footer>
    </template>
  </form></div>
</template>
<style scoped>
.backdrop{position:fixed;z-index:60;inset:0;display:grid;place-items:center;padding:20px;background:#0f172a88}.modal{width:min(850px,96vw);max-height:92vh;overflow:auto;padding:24px;border-radius:14px;background:#fff;display:grid;gap:14px}.modal header,.modal footer{display:flex;justify-content:space-between;align-items:center;gap:12px}.modal h2{margin:0}.modal label{display:grid;gap:6px;font-weight:600}select,input,summary{padding:9px;border:1px solid #cbd5e1;border-radius:8px}.major-picker{display:grid;gap:6px}.major-picker details{position:relative}.major-picker summary{cursor:pointer;background:#fff}.dropdown-options{position:absolute;z-index:2;display:grid;gap:8px;min-width:300px;max-height:260px;overflow:auto;padding:12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;box-shadow:0 8px 24px #0f172a22}.check{display:block!important}.overwrite{display:flex!important;grid-template-columns:auto 1fr;align-items:center}.type{border:1px solid #e2e8f0;border-radius:10px;padding:12px}.group{display:grid;grid-template-columns:1fr 100px;gap:12px;align-items:center;margin:10px 0}.group label{display:block!important}.group input[type=checkbox]{margin-right:6px}small{color:#b45309}.primary{background:#2563eb;color:#fff}.error{color:#dc2626;background:#fef2f2;padding:10px;border-radius:8px}.empty{color:#64748b}.context{padding:10px;background:#eff6ff;border-radius:8px}@media(max-width:600px){.group{grid-template-columns:1fr}}
</style>
