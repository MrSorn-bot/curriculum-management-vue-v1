<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { curriculumService } from '@/services/curriculumService'
import { useAppAlert } from '@/composables/useAppAlert'
import { useAutoFilter } from '@/composables/useAutoFilter'
import { useAuthStore } from '@/stores/auth'
import ComponentGroupAssignModal from '@/components/ComponentGroupAssignModal.vue'
import type {
  Curriculum,
  CreateCurriculumRequest,
  UpdateCurriculumRequest,
} from '@/models/curriculum'

const curriculums = ref<Curriculum[]>([])
const authStore = useAuthStore()
const canManage = computed(() => authStore.isStaff)
const router = useRouter()
const loading = ref(false)
const errorMessage = ref('')
const alert = useAppAlert()
watch(errorMessage, (message) => { if (message) alert.error(message) })

const isFormOpen = ref(false)
const editingId = ref<number | null>(null)
const assigningCurriculum = ref<Curriculum | null>(null)

const search = ref('')

const DEFAULT_DEGREE = {
  nameTh: 'วิทยาศาสตรบัณฑิต',
  nameEn: 'Bachelor of Science',
  abbrTh: 'วท.บ.',
  abbrEn: 'B.Sc.',
} as const

const form = reactive<CreateCurriculumRequest>({
  curriculumCode: '',
  curriculumNameTh: '',
  curriculumNameEn: null,
  curriculumYear: 2568,
  startAcademicYear: 2568,
  degreeNameTh: DEFAULT_DEGREE.nameTh,
  degreeNameEn: DEFAULT_DEGREE.nameEn,
  degreeAbbrTh: DEFAULT_DEGREE.abbrTh,
  degreeAbbrEn: DEFAULT_DEGREE.abbrEn,
  status: 'ACTIVE',
  description: null,
})

const resetForm = () => {
  editingId.value = null

  form.curriculumCode = ''
  form.curriculumNameTh = ''
  form.curriculumNameEn = null
  form.curriculumYear = 2568
  form.startAcademicYear = 2568
  form.degreeNameTh = DEFAULT_DEGREE.nameTh
  form.degreeNameEn = DEFAULT_DEGREE.nameEn
  form.degreeAbbrTh = DEFAULT_DEGREE.abbrTh
  form.degreeAbbrEn = DEFAULT_DEGREE.abbrEn
  form.status = 'ACTIVE'
  form.description = null
}

const loadCurriculums = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await curriculumService.getAll({
      search: search.value || null,
      pageIndex: 1,
      pageSize: 50,
    })

    curriculums.value = response.data.data
  } catch {
    errorMessage.value = 'โหลดข้อมูลหลักสูตรไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const openCreateForm = () => {
  resetForm()
  isFormOpen.value = true
}

const openEditForm = (item: Curriculum) => {
  editingId.value = item.curriculumId

  form.curriculumCode = item.curriculumCode
  form.curriculumNameTh = item.curriculumNameTh
  form.curriculumNameEn = item.curriculumNameEn
  form.curriculumYear = item.curriculumYear
  form.startAcademicYear = item.startAcademicYear
  form.degreeNameTh = item.degreeNameTh
  form.degreeNameEn = item.degreeNameEn
  form.degreeAbbrTh = item.degreeAbbrTh
  form.degreeAbbrEn = item.degreeAbbrEn
  form.status = item.status
  form.description = item.description

  isFormOpen.value = true
}

const submitForm = async () => {
  try {
    if (editingId.value) {
      const payload: UpdateCurriculumRequest = {
        curriculumCode: form.curriculumCode,
        curriculumNameTh: form.curriculumNameTh,
        curriculumNameEn: form.curriculumNameEn,
        curriculumYear: form.curriculumYear,
        startAcademicYear: form.startAcademicYear,
        degreeNameTh: form.degreeNameTh,
        degreeNameEn: form.degreeNameEn,
        degreeAbbrTh: form.degreeAbbrTh,
        degreeAbbrEn: form.degreeAbbrEn,
        status: form.status,
        description: form.description,
      }

      await curriculumService.update(editingId.value, payload)
    } else {
      await curriculumService.create(form)
    }

    isFormOpen.value = false
    await loadCurriculums()
  } catch {
    errorMessage.value = 'บันทึกข้อมูลไม่สำเร็จ'
  }
}

const deleteCurriculum = async (id: number) => {
  const confirmed = confirm('ต้องการลบหลักสูตรนี้หรือไม่?')

  if (!confirmed) return

  try {
    await curriculumService.remove(id)
    await loadCurriculums()
  } catch {
    errorMessage.value = 'ลบข้อมูลไม่สำเร็จ อาจมีข้อมูลอื่นใช้งานหลักสูตรนี้อยู่'
  }
}

const manageMajors = (curriculumId: number) =>
  router.push(`/curriculums/${curriculumId}/majors`)
const assignGroups = (curriculum: Curriculum) => { assigningCurriculum.value = curriculum }

useAutoFilter(search, loadCurriculums)
onMounted(() => {
  loadCurriculums()
})
</script>

<template>
  <section class="page">
    <div class="page-header">
      <div>
        <h1>จัดการหลักสูตร</h1>
        <p>ข้อมูลหลักสูตรภายในคณะ</p>
      </div>

      <button v-if="canManage" class="primary" @click="openCreateForm">
        เพิ่มหลักสูตร
      </button>
    </div>

    <div class="toolbar filter-toolbar">
      <input
        v-model="search"
        type="text"
        placeholder="ค้นหารหัสหลักสูตร / ชื่อหลักสูตร"
        @keyup.enter="loadCurriculums"
      />

    </div>

    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th>รหัสหลักสูตร</th>
            <th>ชื่อหลักสูตร</th>
            <th>ปีหลักสูตร</th>
            <th>ปีที่เริ่มใช้</th>
            <th>วุฒิการศึกษา</th>
            <th>สถานะ</th>
            <th class="actions">จัดการ</th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="loading">
            <td colspan="7">กำลังโหลดข้อมูล...</td>
          </tr>

          <tr v-else-if="curriculums.length === 0">
            <td colspan="7">ไม่พบข้อมูล</td>
          </tr>

          <tr v-for="item in curriculums" :key="item.curriculumId">
            <td>{{ item.curriculumCode }}</td>
            <td>{{ item.curriculumNameTh }}</td>
            <td>{{ item.curriculumYear }}</td>
            <td>{{ item.startAcademicYear }}</td>
            <td>{{ item.degreeNameTh }}</td>
            <td>
              <span class="status">
                {{ item.status }}
              </span>
            </td>
            <td class="actions">
              <button class="primary" @click="manageMajors(item.curriculumId)">จัดการสาขา</button>
              <button v-if="canManage" @click="openEditForm(item)">แก้ไข</button>
              <button v-if="canManage" class="danger" @click="deleteCurriculum(item.curriculumId)">
                ลบ
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <ComponentGroupAssignModal v-if="canManage" :open="!!assigningCurriculum" :curriculum="assigningCurriculum" @close="assigningCurriculum = null" />

    <div v-if="canManage && isFormOpen" class="modal-backdrop">
      <div class="modal">
        <div class="modal-header">
          <h2>{{ editingId ? 'แก้ไขหลักสูตร' : 'เพิ่มหลักสูตร' }}</h2>
          <button class="ghost" @click="isFormOpen = false">
            ปิด
          </button>
        </div>

        <form @submit.prevent="submitForm" class="form-grid">
          <div class="form-group">
            <label>รหัสหลักสูตร</label>
            <input v-model="form.curriculumCode" required />
          </div>

          <div class="form-group">
            <label>ปีหลักสูตร</label>
            <input v-model.number="form.curriculumYear" type="number" required />
          </div>

          <div class="form-group full">
            <label>ชื่อหลักสูตรภาษาไทย</label>
            <input v-model="form.curriculumNameTh" required />
          </div>

          <div class="form-group full">
            <label>ชื่อหลักสูตรภาษาอังกฤษ</label>
            <input v-model="form.curriculumNameEn" />
          </div>

          <div class="form-group">
            <label>ปีที่เริ่มใช้</label>
            <input v-model.number="form.startAcademicYear" type="number" required />
          </div>

          <div class="form-group">
            <label>สถานะ</label>
            <select v-model="form.status">
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>

          <div class="form-group full">
            <label>ชื่อปริญญา ภาษาไทย</label>
            <input v-model="form.degreeNameTh" required />
          </div>

          <div class="form-group full">
            <label>ชื่อปริญญา ภาษาอังกฤษ</label>
            <input v-model="form.degreeNameEn" />
          </div>

          <div class="form-group">
            <label>อักษรย่อปริญญา ภาษาไทย</label>
            <input v-model="form.degreeAbbrTh" required />
          </div>

          <div class="form-group">
            <label>อักษรย่อปริญญา ภาษาอังกฤษ</label>
            <input v-model="form.degreeAbbrEn" />
          </div>

          <div class="form-group full">
            <label>รายละเอียด</label>
            <textarea v-model="form.description" rows="3" />
          </div>

          <div class="form-actions full">
            <button type="button" class="ghost" @click="isFormOpen = false">
              ยกเลิก
            </button>

            <button type="submit" class="primary">
              บันทึก
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-header h1 {
  margin: 0;
}

.page-header p {
  margin: 6px 0 0;
  color: #64748b;
}

.toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}

.toolbar input {
  width: 360px;
}

input,
select,
textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 14px;
}

button {
  padding: 9px 14px;
  border: none;
  border-radius: 10px;
  background: #e2e8f0;
  cursor: pointer;
}

button.primary,
.primary {
  background: #2563eb;
  color: white;
}

button.danger {
  background: #ef4444;
  color: white;
}

button.ghost {
  background: transparent;
}

.table-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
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
}

.actions {
  white-space: nowrap;
  text-align: right;
}

.actions button {
  margin-left: 6px;
}

.status {
  display: inline-block;
  padding: 4px 8px;
  background: #dcfce7;
  color: #166534;
  border-radius: 999px;
  font-size: 12px;
}

.error {
  color: #dc2626;
  margin-bottom: 12px;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.modal {
  width: 100%;
  max-width: 780px;
  max-height: 90vh;
  overflow: auto;
  background: white;
  border-radius: 18px;
  padding: 24px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.modal-header h2 {
  margin: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
}

.full {
  grid-column: span 2;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
