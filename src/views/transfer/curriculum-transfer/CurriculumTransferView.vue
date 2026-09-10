<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { majorService } from '@/services/majorService'
import { curriculumTransferService } from '@/services/curriculumTransferService'
import type { Major } from '@/models/major'
import type {
  CurriculumTransfer,
  CreateCurriculumTransferRequest,
} from '@/models/curriculum-transfer'

const router = useRouter()
const majors = ref<Major[]>([])
const items = ref<CurriculumTransfer[]>([])
const error = ref('')
const loading = ref(false)
const editingId = ref<number | null>(null)
const open = ref(false)
const form = reactive<CreateCurriculumTransferRequest>({
  oldMajorId: 0,
  newMajorId: 0,
  status: 'ACTIVE',
})
const majorNames = computed(
  () => new Map(majors.value.map((major) => [major.majorId, major.majorNameTh])),
)
const majorLabel = (major: Major) => `${major.curriculumCode} / ${major.majorNameTh}`
const displayMajorName = (name: string | null | undefined, id: number) =>
  name || majorNames.value.get(id) || `รหัสสาขา ${id}`

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    const [majorResponse, transferResponse] = await Promise.all([
      majorService.getAll({ pageIndex: 1, pageSize: 100 }),
      curriculumTransferService.getAll({ pageIndex: 1, pageSize: 100 }),
    ])
    majors.value = majorResponse.data.data
    items.value = transferResponse.data.data
  } catch {
    error.value = 'โหลดข้อมูลไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

const create = () => {
  editingId.value = null
  Object.assign(form, { oldMajorId: 0, newMajorId: 0, status: 'ACTIVE' })
  open.value = true
}

const edit = (item: CurriculumTransfer) => {
  editingId.value = item.curriculumTransferId
  Object.assign(form, {
    oldMajorId: item.oldMajorId,
    newMajorId: item.newMajorId,
    status: item.status,
  })
  open.value = true
}

const save = async () => {
  error.value = ''
  if (!form.oldMajorId || !form.newMajorId) {
    error.value = 'กรุณาเลือกสาขาเก่าและสาขาใหม่'
    return
  }
  if (form.oldMajorId === form.newMajorId) {
    error.value = 'สาขาเก่าและสาขาใหม่ต้องไม่ซ้ำกัน'
    return
  }
  try {
    if (editingId.value) await curriculumTransferService.update(editingId.value, { ...form })
    else await curriculumTransferService.create({ ...form })
    open.value = false
    await load()
  } catch {
    error.value = 'บันทึกข้อมูลไม่สำเร็จ'
  }
}

const remove = async (id: number) => {
  if (!confirm('ต้องการลบรายการนี้หรือไม่?')) return
  try {
    await curriculumTransferService.remove(id)
    await load()
  } catch {
    error.value = 'ลบข้อมูลไม่สำเร็จ'
  }
}

const compareCourses = (item: CurriculumTransfer) =>
  router.push({
    path: '/course-transfers',
    query: { curriculumTransferId: item.curriculumTransferId },
  })

onMounted(load)
</script>

<template>
  <section class="page-shell">
    <div class="step-card">
      <span class="step-number">ขั้นตอนที่ 1</span>
      <div>
        <h1>เทียบสาขาเก่า-ใหม่</h1>
        <p>กำหนดคู่สาขาหรือหลักสูตรเก่า-ใหม่ ก่อนทำการเทียบรายวิชา</p>
      </div>
    </div>

    <div class="content-card">
      <header class="page-header">
        <div>
          <h2>ชุดเทียบสาขา/หลักสูตร</h2>
          <p>เลือกชุดเทียบเพื่อไปกำหนดคู่รายวิชาในขั้นตอนถัดไป</p>
        </div>
        <button class="primary" type="button" @click="create">เพิ่มรายการ</button>
      </header>
      <p v-if="error" class="message error">{{ error }}</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>สาขาเก่า</th>
              <th>สาขาใหม่</th>
              <th>สถานะ</th>
              <th class="management-heading">การจัดการ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in items" :key="item.curriculumTransferId">
              <td>{{ displayMajorName(item.oldMajorNameTh, item.oldMajorId) }}</td>
              <td>{{ displayMajorName(item.newMajorNameTh, item.newMajorId) }}</td>
              <td>
                <span class="status" :class="item.status.toLowerCase()">{{ item.status }}</span>
              </td>
              <td class="row-actions">
                <button class="primary" type="button" @click="compareCourses(item)">
                  เทียบรายวิชา
                </button>
                <button type="button" @click="edit(item)">แก้ไข</button>
                <button class="danger" type="button" @click="remove(item.curriculumTransferId)">
                  ลบ
                </button>
              </td>
            </tr>
            <tr v-if="!loading && !items.length">
              <td class="empty" colspan="4">ไม่พบข้อมูล</td>
            </tr>
            <tr v-if="loading">
              <td class="empty" colspan="4">กำลังโหลดข้อมูล...</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="open" class="backdrop" @click.self="open = false">
      <form @submit.prevent="save">
        <h2>{{ editingId ? 'แก้ไข' : 'เพิ่ม' }}ชุดเทียบสาขา</h2>
        <label
          >สาขาเก่า<select v-model.number="form.oldMajorId" required>
            <option :value="0">-- เลือก --</option>
            <option v-for="item in majors" :key="item.majorId" :value="item.majorId">
              {{ majorLabel(item) }}
            </option>
          </select></label
        >
        <label
          >สาขาใหม่<select v-model.number="form.newMajorId" required>
            <option :value="0">-- เลือก --</option>
            <option v-for="item in majors" :key="item.majorId" :value="item.majorId">
              {{ majorLabel(item) }}
            </option>
          </select></label
        >
        <label
          >สถานะ<select v-model="form.status">
            <option>ACTIVE</option>
            <option>INACTIVE</option>
          </select></label
        >
        <div class="form-actions">
          <button type="button" @click="open = false">ยกเลิก</button
          ><button class="primary" type="submit">บันทึก</button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.page-shell {
  display: grid;
  gap: 20px;
  color: #1e293b;
}
.step-card,
.content-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  box-shadow: 0 1px 3px #0f172a0d;
}
.step-card {
  display: flex;
  align-items: flex-start;
  gap: 18px;
  padding: 22px 24px;
  border-left: 5px solid #2563eb;
}
.step-number {
  flex: 0 0 auto;
  padding: 7px 12px;
  border-radius: 999px;
  background: #dbeafe;
  color: #1d4ed8;
  font-weight: 700;
}
h1,
h2,
p {
  margin: 0;
}
h1 {
  margin-bottom: 6px;
  font-size: 26px;
}
h2 {
  margin-bottom: 5px;
  font-size: 20px;
}
p {
  color: #64748b;
  line-height: 1.6;
}
.content-card {
  padding: 22px 24px;
}
.page-header,
.form-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.table-wrap {
  margin-top: 18px;
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th,
td {
  padding: 13px 12px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
  vertical-align: middle;
}
th {
  background: #f8fafc;
  color: #475569;
  font-size: 14px;
}
.management-heading {
  min-width: 300px;
}
.row-actions {
  white-space: nowrap;
}
button {
  padding: 9px 13px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  margin-right: 6px;
  background: #fff;
  color: #334155;
  cursor: pointer;
  font-weight: 600;
}
button:last-child {
  margin-right: 0;
}
.primary {
  border-color: #2563eb;
  background: #2563eb;
  color: #fff;
}
.danger {
  border-color: #fecaca;
  background: #fff1f2;
  color: #be123c;
}
.status {
  display: inline-block;
  padding: 4px 9px;
  border-radius: 999px;
  background: #f1f5f9;
  font-size: 12px;
  font-weight: 700;
}
.status.active {
  background: #dcfce7;
  color: #166534;
}
.status.inactive {
  background: #f1f5f9;
  color: #64748b;
}
.message {
  margin-top: 16px;
  padding: 11px 13px;
  border-radius: 8px;
}
.error {
  background: #fef2f2;
  color: #b91c1c;
}
.empty {
  padding: 28px;
  color: #64748b;
  text-align: center;
}
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 20px;
  background: #0f172a88;
}
.backdrop form {
  display: grid;
  gap: 16px;
  width: min(600px, 100%);
  padding: 24px;
  border-radius: 14px;
  background: #fff;
}
.backdrop label {
  display: grid;
  gap: 7px;
  color: #334155;
  font-weight: 600;
}
select {
  width: 100%;
  padding: 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #fff;
}
.form-actions {
  justify-content: flex-end;
  margin-top: 4px;
}
@media (max-width: 700px) {
  .step-card,
  .page-header {
    align-items: stretch;
    flex-direction: column;
  }
  .content-card {
    padding: 18px;
  }
}
</style>
