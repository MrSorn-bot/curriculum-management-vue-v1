<script setup lang="ts">
import axios from 'axios'
import { computed, onMounted, ref, watch } from 'vue'
import { componentTypeService } from '@/services/componentTypeService'
import { componentGroupSyncService } from '@/services/componentGroupSyncService'
import type { ComponentType } from '@/models/component-type'
import type {
  SyncComponentGroupPreview,
  SyncComponentGroupResult,
  SyncCurriculum,
} from '@/models/component-group-sync'

const componentTypes = ref<ComponentType[]>([])
const componentTypeId = ref(0)
const selectedMajorIds = ref<number[]>([])
const overwriteExisting = ref(false)
const preview = ref<SyncComponentGroupPreview | null>(null)
const result = ref<SyncComponentGroupResult | null>(null)
const loadingMasters = ref(false)
const loadingPreview = ref(false)
const syncing = ref(false)
const errorMessage = ref('')
let previewRequestId = 0

const selectableMajorIds = computed(() =>
  preview.value?.curriculums.flatMap((curriculum) =>
    curriculum.majors.map((major) => major.majorId),
  ) ?? [],
)

const allMajorsSelected = computed(() =>
  selectableMajorIds.value.length > 0 &&
  selectableMajorIds.value.every((id) => selectedMajorIds.value.includes(id)),
)

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback
  }
  return fallback
}

const loadComponentTypes = async () => {
  loadingMasters.value = true
  errorMessage.value = ''
  try {
    componentTypes.value = (
      await componentTypeService.getAll({ pageIndex: 1, pageSize: 500 })
    ).data.data
  } catch (error) {
    errorMessage.value = getErrorMessage(error, 'โหลดข้อมูลหมวดวิชาไม่สำเร็จ')
  } finally {
    loadingMasters.value = false
  }
}

const loadPreview = async () => {
  const requestId = ++previewRequestId
  preview.value = null
  result.value = null
  selectedMajorIds.value = []
  errorMessage.value = ''

  if (componentTypeId.value <= 0) return

  loadingPreview.value = true
  try {
    const response = await componentGroupSyncService.getPreview(componentTypeId.value)
    if (requestId !== previewRequestId) return
    preview.value = response.data
  } catch (error) {
    if (requestId !== previewRequestId) return
    errorMessage.value = getErrorMessage(error, 'โหลดข้อมูลสำหรับซิงก์ไม่สำเร็จ')
  } finally {
    if (requestId === previewRequestId) loadingPreview.value = false
  }
}

const selectedCountFor = (curriculum: SyncCurriculum) =>
  curriculum.majors.filter((major) => selectedMajorIds.value.includes(major.majorId)).length

const isCurriculumChecked = (curriculum: SyncCurriculum) =>
  curriculum.majors.length > 0 && selectedCountFor(curriculum) === curriculum.majors.length

const isCurriculumIndeterminate = (curriculum: SyncCurriculum) => {
  const count = selectedCountFor(curriculum)
  return count > 0 && count < curriculum.majors.length
}

const toggleCurriculum = (curriculum: SyncCurriculum, checked: boolean) => {
  const childIds = curriculum.majors.map((major) => major.majorId)
  const selected = new Set(selectedMajorIds.value)
  childIds.forEach((id) => checked ? selected.add(id) : selected.delete(id))
  selectedMajorIds.value = [...selected]
}

const selectAllMajors = () => {
  selectedMajorIds.value = [...selectableMajorIds.value]
}

const clearMajors = () => {
  selectedMajorIds.value = []
}

const syncGroups = async () => {
  if (componentTypeId.value <= 0 || selectedMajorIds.value.length === 0) {
    errorMessage.value = 'กรุณาเลือกหมวดวิชาและสาขาที่ต้องการซิงก์'
    return
  }

  syncing.value = true
  errorMessage.value = ''
  result.value = null
  try {
    result.value = (await componentGroupSyncService.sync({
      majorIds: selectedMajorIds.value,
      groupTypes: preview.value?.groupTypes.map((group) => ({
        groupTypeId: group.groupTypeId,
        minCredits: 6,
      })) ?? [],
      overwriteExisting: overwriteExisting.value,
    })).data
  } catch (error) {
    errorMessage.value = getErrorMessage(error, 'ซิงก์กลุ่มวิชาไม่สำเร็จ')
  } finally {
    syncing.value = false
  }
}

watch(componentTypeId, loadPreview)
onMounted(loadComponentTypes)
</script>

<template>
  <section class="page min-w-0 text-slate-900">
    <nav class="breadcrumb">
      <RouterLink to="/curriculums">ระบบจัดการหลักสูตร</RouterLink>
      <span>›</span>
      <span>ซิงก์หมวดวิชาให้สาขา</span>
    </nav>

    <header class="page-header mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1>ซิงก์หมวดวิชาให้สาขา</h1>
      <p>เลือกหมวดวิชาหนึ่งรายการ แล้วเลือกหลักสูตรทั้งหมดหรือเลือกเฉพาะบางสาขา</p>
    </header>

    <div class="selection-card">
      <label>
        หมวดวิชา
        <select v-model.number="componentTypeId" :disabled="loadingMasters">
          <option :value="0">-- เลือกหมวดวิชา --</option>
          <option
            v-for="item in componentTypes"
            :key="item.componentTypeId"
            :value="item.componentTypeId"
          >
            {{ item.componentTypeNameTh }}
          </option>
        </select>
      </label>
    </div>

    <p v-if="loadingPreview" class="notice rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3 text-blue-800">กำลังเตรียมข้อมูล...</p>
    <p v-if="errorMessage" class="error text-red-700">{{ errorMessage }}</p>

    <template v-if="preview">
      <article class="panel">
        <div class="panel-heading">
          <div>
            <h2>กลุ่มวิชาที่จะถูกซิงก์</h2>
            <p>หมวดวิชา: {{ preview.componentTypeNameTh }}</p>
          </div>
          <span class="count">{{ preview.groupTypes.length }} กลุ่ม</span>
        </div>
        <div class="group-list">
          <div v-for="group in preview.groupTypes" :key="group.groupTypeId" class="group-item">
            <strong>{{ group.groupTypeNameTh }}</strong>
            <small>ลำดับ {{ group.sortOrder }} · หน่วยกิตเริ่มต้น 6</small>
          </div>
        </div>
      </article>

      <article class="panel">
        <div class="panel-heading curriculum-heading">
          <div>
            <h2>เลือกหลักสูตรและสาขาปลายทาง</h2>
            <p>ติ๊กชื่อหลักสูตรเพื่อเลือกทุกสาขาที่อยู่ภายใต้หลักสูตรนั้น</p>
          </div>
          <span class="count">เลือก {{ selectedMajorIds.length }} สาขา</span>
        </div>

        <div class="quick-actions">
          <button type="button" :disabled="allMajorsSelected" @click="selectAllMajors">
            เลือกทั้งหมด
          </button>
          <button type="button" :disabled="!selectedMajorIds.length" @click="clearMajors">
            ล้างที่เลือก
          </button>
        </div>

        <div v-if="!preview.curriculums.length" class="empty-state">
          ไม่พบหลักสูตรที่มีสถานะ ACTIVE
        </div>
        <div v-else class="curriculum-tree">
          <section
            v-for="curriculum in preview.curriculums"
            :key="curriculum.curriculumId"
            class="curriculum-node"
          >
            <label class="curriculum-option" :class="{ disabled: !curriculum.majors.length }">
              <input
                type="checkbox"
                :checked="isCurriculumChecked(curriculum)"
                :indeterminate="isCurriculumIndeterminate(curriculum)"
                :disabled="!curriculum.majors.length"
                @change="toggleCurriculum(curriculum, ($event.target as HTMLInputElement).checked)"
              />
              <span>
                <strong>{{ curriculum.curriculumCode }} — {{ curriculum.curriculumNameTh }}</strong>
                <small>{{ curriculum.majors.length }} สาขา</small>
              </span>
            </label>

            <div v-if="curriculum.majors.length" class="major-children">
              <label
                v-for="major in curriculum.majors"
                :key="major.majorId"
                class="major-option"
              >
                <input v-model="selectedMajorIds" type="checkbox" :value="major.majorId" />
                <span>{{ major.majorNameTh }}</span>
              </label>
            </div>
            <p v-else class="no-major">หลักสูตรนี้ยังไม่มีสาขา จึงไม่สามารถเลือกได้</p>
          </section>
        </div>
      </article>

      <div class="sync-card">
        <label class="overwrite-option">
          <input v-model="overwriteExisting" type="checkbox" />
          <span>
            <strong>เขียนทับรายการเดิม</strong>
            <small>หากไม่เลือก ระบบจะข้ามกลุ่มวิชาที่สาขานั้นมีอยู่แล้ว</small>
          </span>
        </label>
        <div class="sync-summary">
          สูงสุด <strong>{{ selectedMajorIds.length * preview.groupTypes.length }}</strong> รายการ
        </div>
        <button
          type="button"
          class="primary sync-button bg-blue-600 text-white hover:bg-blue-700"
          :disabled="syncing || componentTypeId <= 0 || selectedMajorIds.length === 0"
          @click="syncGroups"
        >
          {{ syncing ? 'กำลังซิงก์...' : 'ซิงก์หมวดวิชาให้สาขา' }}
        </button>
      </div>
    </template>

    <div v-if="result" class="result-card">
      <h2>ผลการซิงก์</h2>
      <div class="result-grid">
        <div><strong>{{ result.createdCount }}</strong><span>สร้างใหม่</span></div>
        <div><strong>{{ result.skippedCount }}</strong><span>ข้ามรายการเดิม</span></div>
        <div><strong>{{ result.updatedCount }}</strong><span>อัปเดต</span></div>
        <div :class="{ 'has-error': result.errors.length }">
          <strong>{{ result.errors.length }}</strong><span>ข้อผิดพลาด</span>
        </div>
      </div>
      <div v-if="result.messages.length" class="message-box">
        <h3>รายละเอียดการข้ามและปรับลำดับ</h3>
        <ul class="message-list">
          <li v-for="message in result.messages" :key="message">{{ message }}</li>
        </ul>
      </div>
      <ul v-if="result.errors.length" class="error-list">
        <li v-for="message in result.errors" :key="message">{{ message }}</li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.page{display:grid;gap:20px}.breadcrumb{display:flex;gap:8px;color:#64748b}.breadcrumb a{color:#2563eb;text-decoration:none}.page-header h1,.panel h2,.result-card h2{margin:0;color:#0f172a}.page-header p,.panel-heading p{margin:7px 0 0;color:#64748b}.selection-card,.panel,.sync-card,.result-card{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:20px}.selection-card{max-width:640px}.selection-card label{display:grid;gap:8px;font-weight:700;color:#334155}select{width:100%;padding:11px 12px;border:1px solid #cbd5e1;border-radius:9px;background:#fff}.panel-heading,.sync-card,.overwrite-option{display:flex;align-items:center;gap:12px}.panel-heading{justify-content:space-between}.count{padding:6px 10px;border-radius:999px;background:#f1f5f9;color:#475569;font-size:13px;white-space:nowrap}.group-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:16px}.group-item{padding:12px;border:1px solid #dbeafe;border-radius:10px;background:#f8fbff}.group-item small,.curriculum-option small,.overwrite-option small{display:block;margin-top:4px;color:#64748b}.quick-actions{display:flex;gap:8px;margin:16px 0}.curriculum-tree{display:grid;gap:12px}.curriculum-node{border:1px solid #e2e8f0;border-radius:12px;overflow:hidden}.curriculum-option{display:flex;align-items:center;gap:12px;padding:14px;background:#f8fafc;cursor:pointer}.curriculum-option.disabled{cursor:not-allowed;opacity:.65}.curriculum-option input,.major-option input,.overwrite-option input{width:18px;height:18px;flex:0 0 auto}.major-children{display:grid;gap:2px;padding:8px 14px 12px 44px;border-top:1px solid #e2e8f0}.major-option{display:flex;align-items:center;gap:10px;padding:9px;border-radius:8px;cursor:pointer}.major-option:hover{background:#eff6ff}.no-major,.empty-state{margin:0;padding:14px;color:#94a3b8}.sync-card{justify-content:space-between;flex-wrap:wrap}.overwrite-option{cursor:pointer}.sync-summary{margin-left:auto;color:#64748b}.sync-summary strong{color:#0f172a}.primary{background:#2563eb;color:#fff}.sync-button{padding:11px 20px}button{border:0;border-radius:8px;padding:8px 12px;cursor:pointer;font-weight:700}button:not(.primary){background:#e2e8f0;color:#334155}button:disabled{opacity:.55;cursor:not-allowed}.notice{padding:13px;background:#eff6ff;color:#1d4ed8;border-radius:10px}.error{padding:13px;background:#fef2f2;color:#b91c1c;border-radius:10px}.result-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:16px}.result-grid div{display:grid;gap:4px;padding:14px;border-radius:10px;background:#f0fdf4;color:#166534}.result-grid strong{font-size:24px}.result-grid .has-error{background:#fef2f2;color:#b91c1c}.message-box{margin-top:16px;padding:14px;border-radius:10px;background:#fffbeb;color:#92400e}.message-box h3{margin:0 0 8px;font-size:16px}.message-list,.error-list{margin-bottom:0}.error-list{color:#b91c1c}@media(max-width:720px){.panel-heading,.sync-card{align-items:flex-start}.curriculum-heading{display:grid}.sync-summary{margin-left:0}.sync-button{width:100%}.result-grid{grid-template-columns:1fr}.major-children{padding-left:24px}}
</style>
