<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import axios from 'axios'
import { courseService } from '@/services/courseService'
import { shortCourseTransferService } from '@/services/shortCourseTransferService'
import { shortCourseLabel } from '@/utils/courseDisplay'
import type { Course } from '@/models/course'
import type {
  BulkCreateShortCourseTransferResult,
  CreateShortCourseTransferRequest,
  ShortCourseTransfer,
  TargetCourseOption,
} from '@/models/short-course-transfer'

interface SourceInfo {
  sourceCourseId: number
  sourceCourseCode: string | null
  sourceCourseNameTh: string
}

type SelectedTarget = { option: TargetCourseOption; transferCredits: number }

const props = defineProps<{
  open: boolean
  fixedSource?: SourceInfo | null
  initialSource?: SourceInfo | null
  editingItem?: ShortCourseTransfer | null
}>()

const emit = defineEmits<{
  close: []
  saved: [result: BulkCreateShortCourseTransferResult | null]
}>()

const sources = ref<Course[]>([])
const targetOptions = ref<TargetCourseOption[]>([])
const selected = reactive<Record<number, SelectedTarget>>({})
const sourceSearch = ref('')
const targetSearch = ref('')
const bulkStatus = ref('ACTIVE')
const loadingSources = ref(false)
const loadingOptions = ref(false)
const saving = ref(false)
const error = ref('')
let sourceTimer: ReturnType<typeof setTimeout> | undefined
let targetTimer: ReturnType<typeof setTimeout> | undefined

const form = reactive<CreateShortCourseTransferRequest>({
  sourceCourseId: 0,
  targetCourseId: 0,
  transferCredits: 0,
  status: 'ACTIVE',
})

const isEditing = computed(() => !!props.editingItem)
const selectedItems = computed(() => Object.values(selected))
const editTarget = computed(() => targetOptions.value.find((item) => item.courseId === form.targetCourseId))
const hasInvalidCredits = computed(() => selectedItems.value.some(({ option, transferCredits }) =>
  !Number.isFinite(transferCredits) || transferCredits <= 0 || transferCredits > option.credit))
const canSave = computed(() => {
  if (saving.value || form.sourceCourseId <= 0) return false
  if (isEditing.value) {
    return form.targetCourseId > 0 && !!editTarget.value && form.transferCredits > 0 &&
      form.transferCredits <= editTarget.value.credit
  }
  return selectedItems.value.length > 0 && !hasInvalidCredits.value
})

const sourceLabel = (source: SourceInfo) =>
  shortCourseLabel(source.sourceCourseId, source.sourceCourseCode, source.sourceCourseNameTh)
const courseLabel = (course: Course) =>
  shortCourseLabel(course.courseId, course.courseCode, course.courseNameTh)
const optionLabel = (course: TargetCourseOption) =>
  `${course.courseCode?.trim() || `#${course.courseId}`} - ${course.courseNameTh}`
const apiError = (reason: unknown, fallback: string) =>
  axios.isAxiosError(reason) && typeof reason.response?.data?.message === 'string'
    ? reason.response.data.message
    : fallback
const clearSelected = () => Object.keys(selected).forEach((key) => delete selected[Number(key)])

const loadSources = async () => {
  if (props.fixedSource) return
  loadingSources.value = true
  try {
    sources.value = (await courseService.getAll({
      courseType: 1,
      search: sourceSearch.value.trim() || null,
      pageIndex: 1,
      pageSize: 20,
    })).data.data
  } catch (reason) {
    error.value = apiError(reason, 'ค้นหาหลักสูตร/รายวิชาระยะสั้นไม่สำเร็จ')
  } finally {
    loadingSources.value = false
  }
}

const loadTargetOptions = async () => {
  if (!form.sourceCourseId) {
    targetOptions.value = []
    return
  }
  loadingOptions.value = true
  try {
    targetOptions.value = (await shortCourseTransferService.getTargetCourseOptions({
      sourceCourseId: form.sourceCourseId,
      search: targetSearch.value.trim() || undefined,
      onlyNotAdded: !isEditing.value,
    })).data
  } catch (reason) {
    error.value = apiError(reason, 'ค้นหารายวิชาปกติไม่สำเร็จ')
  } finally {
    loadingOptions.value = false
  }
}

const initialize = async () => {
  error.value = ''
  sourceSearch.value = props.initialSource ? String(props.initialSource.sourceCourseId) : ''
  targetSearch.value = props.editingItem
    ? String(props.editingItem.targetCourseId)
    : ''
  bulkStatus.value = 'ACTIVE'
  targetOptions.value = []
  clearSelected()

  const sourceId = props.fixedSource?.sourceCourseId ??
    props.initialSource?.sourceCourseId ?? props.editingItem?.sourceCourseId ?? 0
  Object.assign(form, {
    sourceCourseId: sourceId,
    targetCourseId: props.editingItem?.targetCourseId ?? 0,
    transferCredits: props.editingItem?.transferCredits ?? 0,
    status: props.editingItem?.status ?? 'ACTIVE',
  })

  await Promise.all([loadSources(), sourceId ? loadTargetOptions() : Promise.resolve()])
}

watch(() => props.open, (open) => {
  if (open) void initialize()
})
watch(sourceSearch, () => {
  if (!props.open || props.fixedSource) return
  if (sourceTimer) clearTimeout(sourceTimer)
  sourceTimer = setTimeout(() => void loadSources(), 400)
})
watch(targetSearch, () => {
  if (!props.open || !form.sourceCourseId) return
  if (targetTimer) clearTimeout(targetTimer)
  targetTimer = setTimeout(() => void loadTargetOptions(), 400)
})

const sourceChanged = async () => {
  form.targetCourseId = 0
  form.transferCredits = 0
  targetSearch.value = ''
  clearSelected()
  await loadTargetOptions()
}

const editTargetChanged = () => {
  form.transferCredits = editTarget.value?.credit ?? 0
}

const toggle = (option: TargetCourseOption, checked: boolean) => {
  if (checked) selected[option.courseId] = { option, transferCredits: option.credit }
  else delete selected[option.courseId]
}

const updateCredit = (option: TargetCourseOption, event: Event) => {
  const entry = selected[option.courseId]
  if (entry) entry.transferCredits = Number((event.target as HTMLInputElement).value)
}

const creditError = (option: TargetCourseOption) => {
  const credits = selected[option.courseId]?.transferCredits
  if (credits === undefined) return ''
  if (!Number.isFinite(credits) || credits <= 0) return 'หน่วยกิตที่เทียบได้ต้องมากกว่า 0'
  if (credits > option.credit) return `หน่วยกิตที่เทียบได้ห้ามเกิน ${option.credit}`
  return ''
}

const selectAll = () => targetOptions.value.forEach((option) => {
  if (!selected[option.courseId]) selected[option.courseId] = { option, transferCredits: option.credit }
})

const save = async () => {
  if (!canSave.value) return
  saving.value = true
  error.value = ''
  try {
    if (props.editingItem) {
      await shortCourseTransferService.update(props.editingItem.shortCourseTransferId, { ...form })
      emit('saved', null)
    } else {
      const response = await shortCourseTransferService.createBulk({
        sourceCourseId: form.sourceCourseId,
        items: selectedItems.value.map(({ option, transferCredits }) => ({
          targetCourseId: option.courseId,
          transferCredits,
          status: bulkStatus.value,
        })),
      })
      if (response.data.errors.length && response.data.createdCount === 0) {
        error.value = response.data.errors.join('\n')
        return
      }
      emit('saved', response.data)
    }
    emit('close')
  } catch (reason) {
    error.value = apiError(reason, 'บันทึกข้อมูลไม่สำเร็จ กรุณาตรวจสอบข้อมูลอีกครั้ง')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div v-if="open" class="backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4" @click.self="emit('close')">
    <form class="modal max-h-[90vh] overflow-auto rounded-2xl border border-slate-200 bg-white shadow-2xl" @submit.prevent="save">
      <h2>{{ isEditing ? 'แก้ไขการเทียบโอน' : 'เพิ่มรายวิชาที่เทียบได้' }}</h2>
      <p v-if="error" class="error notice text-red-700 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3 text-blue-800">{{ error }}</p>

      <div v-if="fixedSource" class="fixed-source">
        <span>หลักสูตร/รายวิชาระยะสั้นต้นทาง</span>
        <strong>{{ sourceLabel(fixedSource) }}</strong>
      </div>
      <template v-else>
        <label>ค้นหาหลักสูตร/รายวิชาระยะสั้นต้นทาง
          <input v-model="sourceSearch" type="search" placeholder="ค้นหา ID หรือชื่อหลักสูตรระยะสั้น" />
        </label>
        <label>หลักสูตร/รายวิชาระยะสั้นต้นทาง
          <select v-model.number="form.sourceCourseId" required @change="sourceChanged">
            <option :value="0">{{ loadingSources ? 'กำลังค้นหา...' : '-- เลือก --' }}</option>
            <option v-for="course in sources" :key="course.courseId" :value="course.courseId">
              {{ courseLabel(course) }}
            </option>
          </select>
        </label>
      </template>

      <label>ค้นหารหัสวิชา / ชื่อรายวิชาปกติ
        <input v-model="targetSearch" type="search" placeholder="ค้นหาด้วย ID รหัส หรือชื่อรายวิชาปกติ" :disabled="!form.sourceCourseId" />
      </label>
      <p v-if="!form.sourceCourseId" class="empty text-center text-slate-500">กรุณาเลือกรายวิชาระยะสั้นต้นทางก่อน</p>
      <p v-else-if="loadingOptions" class="empty text-center text-slate-500">กำลังค้นหารายวิชาปกติ...</p>

      <template v-if="isEditing && form.sourceCourseId">
        <label>รายวิชาปกติที่เทียบได้
          <select v-model.number="form.targetCourseId" required @change="editTargetChanged">
            <option :value="0">-- เลือก --</option>
            <option v-for="option in targetOptions" :key="option.courseId" :value="option.courseId">
              {{ optionLabel(option) }}{{ option.alreadyAdded && option.courseId !== editingItem?.targetCourseId ? ' (เพิ่มแล้ว)' : '' }}
            </option>
          </select>
        </label>
        <label>หน่วยกิตที่เทียบได้
          <input v-model.number="form.transferCredits" type="number" min="1" :max="editTarget?.credit" required />
          <em v-if="form.transferCredits <= 0" class="error text-red-700">หน่วยกิตที่เทียบได้ต้องมากกว่า 0</em>
          <em v-else-if="editTarget && form.transferCredits > editTarget.credit" class="error text-red-700">หน่วยกิตที่เทียบได้ห้ามเกิน {{ editTarget.credit }}</em>
        </label>
        <label>สถานะ
          <select v-model="form.status"><option>ACTIVE</option><option>INACTIVE</option></select>
        </label>
      </template>

      <template v-else-if="form.sourceCourseId">
        <div class="selection-toolbar">
          <span>เลือกแล้ว {{ selectedItems.length }} รายการ</span>
          <div>
            <button type="button" :disabled="!targetOptions.length" @click="selectAll">เลือกทั้งหมด</button>
            <button type="button" :disabled="!selectedItems.length" @click="clearSelected">ล้างที่เลือก</button>
          </div>
        </div>
        <label>สถานะ
          <select v-model="bulkStatus"><option>ACTIVE</option><option>INACTIVE</option></select>
        </label>
        <div class="options">
          <p v-if="!loadingOptions && !targetOptions.length" class="empty text-center text-slate-500">ไม่พบรายวิชาตามเงื่อนไขที่ค้นหา</p>
          <article v-for="option in targetOptions" :key="option.courseId" class="course-option" :class="{ selected: !!selected[option.courseId] }">
            <input type="checkbox" :checked="!!selected[option.courseId]" @change="toggle(option, ($event.target as HTMLInputElement).checked)" />
            <div class="course-context">
              <strong>{{ optionLabel(option) }}</strong>
              <span v-if="option.courseNameEn">{{ option.courseNameEn }}</span>
              <small>หน่วยกิตรายวิชา: {{ option.credit }}</small>
            </div>
            <label class="credit-input">หน่วยกิตที่เทียบได้
              <input v-if="selected[option.courseId]" :value="selected[option.courseId]?.transferCredits" type="number" min="1" :max="option.credit" @input="updateCredit(option, $event)" />
              <input v-else type="number" :value="option.credit" disabled />
              <em v-if="creditError(option)" class="error text-red-700">{{ creditError(option) }}</em>
            </label>
          </article>
        </div>
      </template>

      <div class="actions text-right">
        <button type="button" @click="emit('close')">ยกเลิก</button>
        <button class="primary bg-blue-600 text-white hover:bg-blue-700" :disabled="!canSave">
          {{ saving ? 'กำลังบันทึก...' : isEditing ? 'บันทึกการแก้ไข' : 'บันทึกการเทียบโอน' }}
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.backdrop{position:fixed;z-index:50;inset:0;background:#0f172a88;display:grid;place-items:center;padding:20px}.modal{width:min(900px,96vw);max-height:92vh;overflow:auto;background:#fff;padding:24px;border-radius:14px;display:grid;gap:14px}.modal h2{margin:0}.modal>label,.credit-input{display:grid;gap:6px}.fixed-source{display:grid;gap:4px;padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px}.fixed-source span{font-size:13px;color:#64748b}select,input{padding:9px;border:1px solid #cbd5e1;border-radius:8px}.selection-toolbar,.actions{display:flex;justify-content:space-between;align-items:center;gap:12px}.options{display:grid;gap:10px;max-height:48vh;overflow:auto;padding:2px}.course-option{display:grid;grid-template-columns:auto 1fr 190px;gap:12px;align-items:start;padding:14px;border:1px solid #e2e8f0;border-radius:10px}.course-option.selected{border-color:#2563eb;background:#eff6ff}.course-option>input{margin-top:4px}.course-context{display:grid;gap:4px}.course-context span,.course-context small{color:#475569}.credit-input{font-size:13px}.credit-input em,.modal em{font-size:12px;font-style:normal}button{padding:8px 12px;border:0;border-radius:8px;margin-left:5px;cursor:pointer}button:disabled{cursor:not-allowed;opacity:.5}.primary{background:#2563eb;color:#fff}.error{color:#dc2626;white-space:pre-line}.notice{margin:0;padding:10px;border-radius:8px;background:#fef2f2}.empty{text-align:center;color:#64748b;padding:18px}@media(max-width:720px){.course-option{grid-template-columns:auto 1fr}.credit-input{grid-column:2}.selection-toolbar{align-items:flex-start;flex-direction:column}.modal{padding:16px}}
</style>
