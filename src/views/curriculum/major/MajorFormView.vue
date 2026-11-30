<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { curriculumService } from '@/services/curriculumService'
import { majorService } from '@/services/majorService'
import { useAppAlert } from '@/composables/useAppAlert'

import type { CreateMajorRequest } from '@/models/major'

const route = useRoute()
const router = useRouter()
const alert = useAppAlert()

const majorId = Number(route.params.majorId) || null

const routeCurriculumId =
  Number(route.params.curriculumId) ||
  Number(route.query.curriculumId) ||
  0

const saving = ref(false)
const loading = ref(false)

const curriculumName = ref('')

const form = reactive<CreateMajorRequest>({
  curriculumId: routeCurriculumId,

  majorNameTh: '',
  majorNameEn: null,
  description: null,
  careerDescription: null,
  minTotalCredits: 0,
  status: 'ACTIVE',
  sortOrder: 1,
})

const back = () => {
  if (form.curriculumId) {
    return router.push(
      `/curriculums/${form.curriculumId}/majors`,
    )
  }

  return router.push('/curriculums')
}

const loadCurriculumName = async () => {
  if (!form.curriculumId) {
    curriculumName.value = ''
    return
  }

  const response =
    await curriculumService.getById(
      form.curriculumId,
    )

  curriculumName.value =
    response.data.curriculumNameTh ?? '-'
}

onMounted(async () => {
  loading.value = true

  try {
    /*
      Edit:
      โหลด Major ก่อน เพราะ curriculumId
      ต้องยึดจาก Major ที่มีอยู่จริง
    */
    if (majorId) {
      const response =
        await majorService.getById(majorId)

      Object.assign(form, response.data)
    } else {
      /*
        Create:
        ต้องเข้ามาจาก Curriculum เท่านั้น
      */
      if (!routeCurriculumId) {
        alert.error(
          'ไม่พบหลักสูตร กรุณาเลือกหลักสูตรก่อนเพิ่มสาขาวิชา',
        )

        await router.push('/curriculums')
        return
      }

      form.curriculumId =
        routeCurriculumId
    }

    await loadCurriculumName()
  } catch {
    alert.error(
      'ไม่สามารถโหลดข้อมูลสาขาวิชาได้',
    )
  } finally {
    loading.value = false
  }
})

const save = async () => {
  if (!form.curriculumId) {
    alert.error('ไม่พบข้อมูลหลักสูตร')
    return
  }

  if (!form.majorNameTh.trim()) {
    alert.error(
      'กรุณากรอกชื่อสาขาวิชา',
    )
    return
  }

  saving.value = true

  try {
    const payload = {
      ...form,

      /*
        ยืนยันว่าใช้ curriculumId
        ที่มาจาก context เดิม
      */
      curriculumId:
        form.curriculumId,

      majorNameTh:
        form.majorNameTh.trim(),

      majorNameEn:
        form.majorNameEn?.trim() || null,

      description:
        form.description?.trim() || null,

      careerDescription:
        form.careerDescription?.trim() ||
        null,
    }

    if (majorId) {
      await majorService.update(
        majorId,
        payload,
      )
    } else {
      await majorService.create(
        payload,
      )
    }

    alert.success(
      'บันทึกข้อมูลสาขาวิชาสำเร็จ',
    )

    await back()
  } catch {
    alert.error(
      'บันทึกข้อมูลสาขาวิชาไม่สำเร็จ',
    )
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="page min-w-0 text-slate-900">
    <header>
      <div>
        <h1>
          {{
            majorId
              ? 'แก้ไขสาขาวิชา'
              : 'เพิ่มสาขาวิชา'
          }}
        </h1>

        <p>
          กำหนดข้อมูลสาขาภายใต้หลักสูตร {{ curriculumName || '-' }}
        </p>
      </div>

      <button
        type="button"
        @click="back"
      >
        กลับ
      </button>
    </header>

    <form
      class="card grid rounded-xl border border-slate-200 bg-white shadow-sm"
      @submit.prevent="save"
    >
      <!-- =========================
           Curriculum Context
      ========================== -->



      <!-- =========================
           Major
      ========================== -->

      <label class="full">
        ชื่อสาขาภาษาไทย

        <input
          v-model="form.majorNameTh"
          placeholder="ระบุชื่อสาขาภาษาไทย"
          required
        />
      </label>

      <label class="full">
        ชื่อสาขาภาษาอังกฤษ

        <input
          v-model="form.majorNameEn"
          placeholder="ระบุชื่อสาขาภาษาอังกฤษ"
        />
      </label>

      <label>
        หน่วยกิตรวมขั้นต่ำ

        <input
          v-model.number="
            form.minTotalCredits
          "
          type="number"
          min="0"
        />
      </label>

      <label>
        ลำดับ

        <input
          v-model.number="
            form.sortOrder
          "
          type="number"
          min="1"
        />
      </label>

      <label>
        สถานะ

        <select v-model="form.status">
          <option value="ACTIVE">
            ACTIVE
          </option>

          <option value="INACTIVE">
            INACTIVE
          </option>
        </select>
      </label>

      <label class="full">
        คำอธิบาย

        <textarea
          v-model="form.description"
          rows="4"
          placeholder="ระบุคำอธิบายสาขาวิชา"
        />
      </label>

      <label class="full">
        แนวทางอาชีพ

        <textarea
          v-model="
            form.careerDescription
          "
          rows="4"
          placeholder="ระบุแนวทางอาชีพหลังสำเร็จการศึกษา"
        />
      </label>

      <footer class="full">
        <button
          type="button"
          @click="back"
        >
          ยกเลิก
        </button>

        <button
          class="primary bg-blue-600 text-white hover:bg-blue-700"
          :disabled="
            saving || loading
          "
        >
          {{
            saving
              ? 'กำลังบันทึก...'
              : 'บันทึก'
          }}
        </button>
      </footer>
    </form>
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: 18px;
  max-width: 980px;
}

.page header,
footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.page h1,
.page p {
  margin: 0;
}

.page p {
  margin-top: 5px;
  color: #64748b;
}

.card {
  padding: 24px;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  background: #fff;
}

.grid {
  display: grid;
  grid-template-columns:
    1fr
    1fr;
  gap: 16px;
}

.grid label {
  display: grid;
  gap: 6px;
  font-weight: 600;
}

.full {
  grid-column: span 2;
}

/* =========================
   Curriculum Context
========================= */

.curriculum-context {
  display: grid;
  gap: 6px;
}

.context-label {
  font-weight: 600;
}

.context-value {
  display: flex;
  align-items: center;

  min-height: 44px;
  padding: 10px 12px;

  border: 1px solid #bfdbfe;
  border-radius: 9px;

  background: #eff6ff;
  color: #1e3a8a;
}

.context-value strong {
  font-weight: 700;
}

.curriculum-context small {
  color: #64748b;
}

/* =========================
   Controls
========================= */

input,
select,
textarea {
  box-sizing: border-box;
  width: 100%;

  padding: 10px;

  border: 1px solid #cbd5e1;
  border-radius: 9px;

  background: #fff;
  font: inherit;
}

input:focus,
select:focus,
textarea:focus {
  border-color: #2563eb;
  outline: none;

  box-shadow:
    0 0 0 3px
    rgb(37 99 235 / 10%);
}

textarea {
  resize: vertical;
}

button {
  padding: 9px 14px;

  border: 0;
  border-radius: 9px;

  cursor: pointer;
  font: inherit;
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

/* =========================
   Responsive
========================= */

@media (max-width: 680px) {
  .grid {
    grid-template-columns: 1fr;
  }

  .full {
    grid-column: auto;
  }
}
</style>