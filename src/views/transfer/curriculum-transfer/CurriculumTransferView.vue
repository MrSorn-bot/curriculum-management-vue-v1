<script setup lang="ts">
import {
  computed,
  onMounted,
  reactive,
  ref,
} from 'vue'

import { useRouter } from 'vue-router'

import { majorService } from '@/services/majorService'
import { curriculumService } from '@/services/curriculumService'
import { curriculumTransferService } from '@/services/curriculumTransferService'
import { useAuthStore } from '@/stores/auth'

import type { Major } from '@/models/major'
import type { Curriculum } from '@/models/curriculum'

import type {
  CurriculumTransfer,
  CreateCurriculumTransferRequest,
} from '@/models/curriculum-transfer'

const router = useRouter()
const authStore = useAuthStore()
const canManage = computed(() => authStore.isStaff)

/* =========================================================
   STATE
========================================================= */

const majors = ref<Major[]>([])
const curriculums = ref<Curriculum[]>([])
const items = ref<CurriculumTransfer[]>([])

const error = ref('')
const loading = ref(false)
const saving = ref(false)

const editingId = ref<number | null>(null)
const open = ref(false)

/* =========================================================
   FORM
========================================================= */

const form =
  reactive<CreateCurriculumTransferRequest>({
    oldMajorId: 0,
    newMajorId: 0,
    status: 'ACTIVE',
  })

/*
  Curriculum ไม่ได้เก็บใน CurriculumTransfer โดยตรง
  ใช้สำหรับเลือก Major ตามหลักสูตร
*/
const oldCurriculumId =
  ref<number | null>(null)

const newCurriculumId =
  ref<number | null>(null)

/* =========================================================
   MAPS
========================================================= */

const majorById = computed(
  () =>
    new Map(
      majors.value.map(
        (major) => [
          major.majorId,
          major,
        ],
      ),
    ),
)

const curriculumById = computed(
  () =>
    new Map(
      curriculums.value.map(
        (curriculum) => [
          curriculum.curriculumId,
          curriculum,
        ],
      ),
    ),
)

/* =========================================================
   CURRICULUM
========================================================= */

/*
  เรียงหลักสูตรจากปีเก่า → ปีใหม่

  ถ้าปีเท่ากัน
  เรียงตามชื่อ
*/
const sortedCurriculums = computed(() =>
  [...curriculums.value].sort(
    (a, b) => {
      const yearCompare =
        Number(a.curriculumYear) -
        Number(b.curriculumYear)

      if (yearCompare !== 0) {
        return yearCompare
      }

      return (
        a.curriculumNameTh ?? ''
      ).localeCompare(
        b.curriculumNameTh ?? '',
        'th',
      )
    },
  ),
)

/*
  แสดงชื่อหลักสูตรพร้อมปี

  ตัวอย่าง:
  วิทยาศาสตรบัณฑิต (พ.ศ. 2569)
*/
const curriculumDisplayLabel = (
  curriculum:
    | Curriculum
    | null
    | undefined,
) => {
  if (!curriculum) {
    return '-'
  }

  const name =
    curriculum.curriculumNameTh
      ?.trim() ||
    `หลักสูตร ${curriculum.curriculumId}`

  const year =
    Number(
      curriculum.curriculumYear,
    )

  if (year > 0) {
    return `${name} (พ.ศ. ${year})`
  }

  return name
}

/*
  ใช้แสดงหลักสูตรในตาราง
  โดยหา Curriculum จาก Major
*/
const curriculumLabel = (
  majorId: number,
) => {
  const major =
    majorById.value.get(majorId)

  if (!major) {
    return '-'
  }

  const curriculum =
    curriculumById.value.get(
      major.curriculumId,
    )

  if (curriculum) {
    return curriculumDisplayLabel(
      curriculum,
    )
  }

  return (
    major.curriculumNameTh ||
    '-'
  )
}

/* =========================================================
   MAJOR
========================================================= */

const displayMajorName = (
  name: string | null | undefined,
  id: number,
) =>
  name ||
  majorById.value.get(id)
    ?.majorNameTh ||
  `รหัสสาขา ${id}`

/*
  แสดงเฉพาะสาขาที่อยู่ใน
  หลักสูตรเก่าที่เลือก
*/
const oldMajors = computed(() => {
  if (!oldCurriculumId.value) {
    return []
  }

  return majors.value
    .filter(
      (major) =>
        major.curriculumId ===
        oldCurriculumId.value,
    )
    .sort((a, b) =>
      (a.majorNameTh ?? '').localeCompare(
        b.majorNameTh ?? '',
        'th',
      ),
    )
})

/*
  แสดงเฉพาะสาขาที่อยู่ใน
  หลักสูตรใหม่ที่เลือก
*/
const newMajors = computed(() => {
  if (!newCurriculumId.value) {
    return []
  }

  return majors.value
    .filter(
      (major) =>
        major.curriculumId ===
        newCurriculumId.value,
    )
    .sort((a, b) =>
      (a.majorNameTh ?? '').localeCompare(
        b.majorNameTh ?? '',
        'th',
      ),
    )
})

/* =========================================================
   SELECTED CURRICULUM
========================================================= */

const selectedOldCurriculum =
  computed(() =>
    oldCurriculumId.value
      ? curriculumById.value.get(
          oldCurriculumId.value,
        ) ?? null
      : null,
  )

const selectedNewCurriculum =
  computed(() =>
    newCurriculumId.value
      ? curriculumById.value.get(
          newCurriculumId.value,
        ) ?? null
      : null,
  )

/* =========================================================
   CHANGE CURRICULUM
========================================================= */

/*
  เปลี่ยนหลักสูตรเก่า
  ต้อง reset สาขาเก่า
*/
const changeOldCurriculum =
  () => {
    form.oldMajorId = 0
  }

/*
  เปลี่ยนหลักสูตรใหม่
  ต้อง reset สาขาใหม่
*/
const changeNewCurriculum =
  () => {
    form.newMajorId = 0
  }

/* =========================================================
   LOAD
========================================================= */

const load = async () => {
  loading.value = true
  error.value = ''

  try {
    const [
      majorResponse,
      curriculumResponse,
      transferResponse,
    ] = await Promise.all([
      majorService.getAll({
        pageIndex: 1,
        pageSize: 500,
      }),

      curriculumService.getAll({
        pageIndex: 1,
        pageSize: 500,
      }),

      curriculumTransferService.getAll({
        pageIndex: 1,
        pageSize: 500,
      }),
    ])

    majors.value =
      majorResponse.data.data

    curriculums.value =
      curriculumResponse.data.data

    items.value =
      transferResponse.data.data
  } catch {
    error.value =
      'โหลดข้อมูลไม่สำเร็จ'
  } finally {
    loading.value = false
  }
}

/* =========================================================
   CREATE
========================================================= */

const create = () => {
  editingId.value = null

  Object.assign(form, {
    oldMajorId: 0,
    newMajorId: 0,
    status: 'ACTIVE',
  })

  oldCurriculumId.value = null
  newCurriculumId.value = null

  error.value = ''
  open.value = true
}

/* =========================================================
   EDIT
========================================================= */

const edit = (
  item: CurriculumTransfer,
) => {
  editingId.value =
    item.curriculumTransferId

  Object.assign(form, {
    oldMajorId:
      item.oldMajorId,

    newMajorId:
      item.newMajorId,

    status:
      item.status,
  })

  /*
    หา Curriculum จาก Major เดิม
    เพื่อ set dropdown หลักสูตร
  */

  const oldMajor =
    majorById.value.get(
      item.oldMajorId,
    )

  const newMajor =
    majorById.value.get(
      item.newMajorId,
    )

  oldCurriculumId.value =
    oldMajor?.curriculumId ??
    null

  newCurriculumId.value =
    newMajor?.curriculumId ??
    null

  error.value = ''
  open.value = true
}

/* =========================================================
   DUPLICATE
========================================================= */

const hasDuplicatePair = () => {
  return items.value.some(
    (item) =>
      item.oldMajorId ===
        form.oldMajorId &&
      item.newMajorId ===
        form.newMajorId &&
      item.curriculumTransferId !==
        editingId.value,
  )
}

/* =========================================================
   SAVE
========================================================= */

const save = async () => {
  error.value = ''

  /* -------------------------
     Required
  ------------------------- */

  if (
    !oldCurriculumId.value ||
    !form.oldMajorId ||
    !newCurriculumId.value ||
    !form.newMajorId
  ) {
    error.value =
      'กรุณาเลือกหลักสูตรเก่า สาขาเก่า หลักสูตรใหม่ และสาขาใหม่'

    return
  }

  /* -------------------------
     Old / New curriculum
  ------------------------- */

  if (
    oldCurriculumId.value ===
    newCurriculumId.value
  ) {
    error.value =
      'หลักสูตรเก่าและหลักสูตรใหม่ต้องเป็นคนละหลักสูตร'

    return
  }

  /* -------------------------
     Same Major
  ------------------------- */

  if (
    form.oldMajorId ===
    form.newMajorId
  ) {
    error.value =
      'สาขาเก่าและสาขาใหม่ต้องไม่เป็นสาขาเดียวกัน'

    return
  }

  /* -------------------------
     Duplicate Transfer
  ------------------------- */

  if (hasDuplicatePair()) {
    error.value =
      'คู่หลักสูตรและสาขานี้มีข้อมูลสำหรับเทียบรายวิชาอยู่แล้ว'

    return
  }

  saving.value = true

  try {
    const payload = {
      ...form,
    }

    if (editingId.value) {
      await curriculumTransferService.update(
        editingId.value,
        payload,
      )
    } else {
      await curriculumTransferService.create(
        payload,
      )
    }

    open.value = false

    await load()
  } catch {
    error.value =
      'บันทึกข้อมูลไม่สำเร็จ'
  } finally {
    saving.value = false
  }
}

/* =========================================================
   DELETE
========================================================= */

const remove = async (
  id: number,
) => {
  if (
    !confirm(
      'ต้องการลบรายการนี้หรือไม่?',
    )
  ) {
    return
  }

  try {
    await curriculumTransferService.remove(
      id,
    )

    await load()
  } catch {
    error.value =
      'ลบข้อมูลไม่สำเร็จ'
  }
}

/* =========================================================
   COMPARE COURSES
========================================================= */

const compareCourses = (
  item: CurriculumTransfer,
) =>
  router.push({
    path: '/course-transfers',

    query: {
      curriculumTransferId:
        item.curriculumTransferId,
    },
  })

/* =========================================================
   LIFECYCLE
========================================================= */

onMounted(load)
</script>

<template>
  <section class="page-shell">

    <!-- ==================================================
         STEP
    =================================================== -->

    <div class="step-card">
      <span class="step-number">
        ขั้นตอนที่ 1
      </span>

      <div>
        <h1>
          กำหนดคู่หลักสูตรสำหรับเทียบรายวิชา
        </h1>

        <p>
          เลือกหลักสูตรเก่าและหลักสูตรใหม่
          พร้อมระบุสาขาที่ต้องการนำรายวิชามาเทียบ
        </p>
      </div>
    </div>

    <!-- ==================================================
         CONTENT
    =================================================== -->

    <div class="content-card">

      <header class="page-header mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2>
            คู่หลักสูตรและสาขาสำหรับเทียบรายวิชา
          </h2>

          <p>
            เลือกชุดเทียบเพื่อไปกำหนดคู่รายวิชาในขั้นตอนถัดไป
          </p>
        </div>

        <button
          v-if="canManage"
          class="primary bg-blue-600 text-white hover:bg-blue-700"
          type="button"
          @click="create"
        >
          เพิ่มรายการ
        </button>
      </header>

      <!-- Error -->
      <p
        v-if="error && !open"
        class="message error rounded-lg px-3.5 py-3 text-red-700"
      >
        {{ error }}
      </p>

      <!-- ==================================================
           TABLE
      =================================================== -->

      <div class="table-wrap overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table>
          <thead>
            <tr>
              <th>
                หลักสูตรเก่า
              </th>

              <th>
                สาขาเก่า
              </th>

              <th>
                หลักสูตรใหม่
              </th>

              <th>
                สาขาใหม่
              </th>

              <th>
                สถานะ
              </th>

              <th class="management-heading">
                การจัดการ
              </th>
            </tr>
          </thead>

          <tbody>

            <!-- Loading -->
            <tr v-if="loading">
              <td
                class="empty text-center text-slate-500"
                colspan="6"
              >
                กำลังโหลดข้อมูล...
              </td>
            </tr>

            <!-- Empty -->
            <tr
              v-else-if="
                items.length === 0
              "
            >
              <td
                class="empty text-center text-slate-500"
                colspan="6"
              >
                ไม่พบข้อมูล
              </td>
            </tr>

            <!-- Rows -->
            <tr
              v-for="item in items"
              v-else
              :key="
                item.curriculumTransferId
              "
            >
              <td>
                <strong>
                  {{
                    curriculumLabel(
                      item.oldMajorId,
                    )
                  }}
                </strong>
              </td>

              <td>
                {{
                  displayMajorName(
                    item.oldMajorNameTh,
                    item.oldMajorId,
                  )
                }}
              </td>

              <td>
                <strong>
                  {{
                    curriculumLabel(
                      item.newMajorId,
                    )
                  }}
                </strong>
              </td>

              <td>
                {{
                  displayMajorName(
                    item.newMajorNameTh,
                    item.newMajorId,
                  )
                }}
              </td>

              <td>
                <span
                  class="status inline-flex rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700"
                  :class="item.status .toLowerCase()"
                >
                  {{ item.status }}
                </span>
              </td>

              <td class="row-actions flex flex-wrap items-center justify-end gap-2">
                <button
                  class="primary bg-blue-600 text-white hover:bg-blue-700"
                  type="button"
                  @click="
                    compareCourses(item)
                  "
                >
                  เทียบรายวิชา
                </button>

                <button
                  v-if="canManage"
                  type="button"
                  @click="edit(item)"
                >
                  แก้ไข
                </button>

                <button
                  v-if="canManage"
                  class="danger bg-red-600 text-white hover:bg-red-700"
                  type="button"
                  @click="
                    remove(
                      item.curriculumTransferId,
                    )
                  "
                >
                  ลบ
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ==================================================
         MODAL
    =================================================== -->

    <div
      v-if="canManage && open"
      class="backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      @click.self="
        open = false
      "
    >
      <form
        @submit.prevent="save"
      >

        <!-- Header -->
        <div class="modal-heading">
          <div>
            <h2>
              {{
                editingId
                  ? 'แก้ไขคู่หลักสูตรสำหรับเทียบรายวิชา'
                  : 'เพิ่มคู่หลักสูตรสำหรับเทียบรายวิชา'
              }}
            </h2>

            <p>
              เลือกหลักสูตรก่อน
              จากนั้นระบบจะแสดงเฉพาะสาขาของหลักสูตรนั้น
            </p>
          </div>
        </div>

        <!-- Error -->
        <p
          v-if="error"
          class="message error modal-error rounded-lg px-3.5 py-3 text-red-700"
        >
          {{ error }}
        </p>

        <!-- ==================================================
             OLD
        =================================================== -->

        <section class="compare-section old-section">

          <div class="section-heading">
            <strong>
              หลักสูตรเดิม
            </strong>

            <span>
              ข้อมูลหลักสูตรเก่าที่ต้องการนำมาเปรียบเทียบ
            </span>
          </div>

          <!-- Old Curriculum -->
          <label>
            หลักสูตรเก่า

            <select
              v-model.number="
                oldCurriculumId
              "
              required
              @change="
                changeOldCurriculum
              "
            >
              <option :value="null">
                -- เลือกหลักสูตรเก่า --
              </option>

              <option
                v-for="
                  item in
                  sortedCurriculums
                "
                :key="
                  item.curriculumId
                "
                :value="
                  item.curriculumId
                "
              >
                {{
                  curriculumDisplayLabel(
                    item,
                  )
                }}
              </option>
            </select>
          </label>

          <!-- Old selected info -->
          <div
            v-if="
              selectedOldCurriculum
            "
            class="selected-curriculum"
          >
            <strong>
              {{
                selectedOldCurriculum
                  .curriculumNameTh
              }}
            </strong>

            <span>
              ปีหลักสูตร:
              พ.ศ.
              {{
                selectedOldCurriculum
                  .curriculumYear
              }}
            </span>
          </div>

          <!-- Old Major -->
          <label>
            สาขาเก่า

            <select
              v-model.number="
                form.oldMajorId
              "
              required
              :disabled="
                !oldCurriculumId
              "
            >
              <option :value="0">
                -- เลือกสาขาเก่า --
              </option>

              <option
                v-for="
                  item in oldMajors
                "
                :key="
                  item.majorId
                "
                :value="
                  item.majorId
                "
              >
                {{
                  item.majorNameTh
                }}
              </option>
            </select>
          </label>

          <p
            v-if="
              oldCurriculumId &&
              oldMajors.length === 0
            "
            class="field-hint warning bg-amber-500 text-white hover:bg-amber-600"
          >
            ไม่พบสาขาวิชาภายใต้หลักสูตรนี้
          </p>
        </section>

        <!-- ==================================================
             ARROW
        =================================================== -->

        <div class="compare-divider">
          <span>
            ↓
          </span>

          <strong>
            เทียบกับ
          </strong>
        </div>

        <!-- ==================================================
             NEW
        =================================================== -->

        <section class="compare-section new-section">

          <div class="section-heading">
            <strong>
              หลักสูตรใหม่
            </strong>

            <span>
              ข้อมูลหลักสูตรใหม่ที่ต้องการนำมาเปรียบเทียบ
            </span>
          </div>

          <!-- New Curriculum -->
          <label>
            หลักสูตรใหม่

            <select
              v-model.number="
                newCurriculumId
              "
              required
              @change="
                changeNewCurriculum
              "
            >
              <option :value="null">
                -- เลือกหลักสูตรใหม่ --
              </option>

              <option
                v-for="
                  item in
                  sortedCurriculums
                "
                :key="
                  item.curriculumId
                "
                :value="
                  item.curriculumId
                "
              >
                {{
                  curriculumDisplayLabel(
                    item,
                  )
                }}
              </option>
            </select>
          </label>

          <!-- New selected info -->
          <div
            v-if="
              selectedNewCurriculum
            "
            class="selected-curriculum"
          >
            <strong>
              {{
                selectedNewCurriculum
                  .curriculumNameTh
              }}
            </strong>

            <span>
              ปีหลักสูตร:
              พ.ศ.
              {{
                selectedNewCurriculum
                  .curriculumYear
              }}
            </span>
          </div>

          <!-- New Major -->
          <label>
            สาขาใหม่

            <select
              v-model.number="
                form.newMajorId
              "
              required
              :disabled="
                !newCurriculumId
              "
            >
              <option :value="0">
                -- เลือกสาขาใหม่ --
              </option>

              <option
                v-for="
                  item in newMajors
                "
                :key="
                  item.majorId
                "
                :value="
                  item.majorId
                "
              >
                {{
                  item.majorNameTh
                }}
              </option>
            </select>
          </label>

          <p
            v-if="
              newCurriculumId &&
              newMajors.length === 0
            "
            class="field-hint warning bg-amber-500 text-white hover:bg-amber-600"
          >
            ไม่พบสาขาวิชาภายใต้หลักสูตรนี้
          </p>
        </section>

        <!-- ==================================================
             STATUS
        =================================================== -->

        <label>
          สถานะ

          <select
            v-model="
              form.status
            "
          >
            <option value="ACTIVE">
              ACTIVE
            </option>

            <option value="INACTIVE">
              INACTIVE
            </option>
          </select>
        </label>

        <!-- ==================================================
             ACTIONS
        =================================================== -->

        <div class="form-actions flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            :disabled="saving"
            @click="
              open = false
            "
          >
            ยกเลิก
          </button>

          <button
            class="primary bg-blue-600 text-white hover:bg-blue-700"
            type="submit"
            :disabled="saving"
          >
            {{
              saving
                ? 'กำลังบันทึก...'
                : 'บันทึก'
            }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
/* =========================================================
   PAGE
========================================================= */

.page-shell {
  display: grid;
  gap: 20px;

  color: #1e293b;
}

/* =========================================================
   CARD
========================================================= */

.step-card,
.content-card {
  border:
    1px solid #e2e8f0;
  border-radius: 14px;

  background: #fff;

  box-shadow:
    0 1px 3px
    #0f172a0d;
}

.step-card {
  display: flex;
  align-items: flex-start;

  gap: 18px;

  padding: 22px 24px;

  border-left:
    5px solid #2563eb;
}

.step-number {
  flex: 0 0 auto;

  padding: 7px 12px;

  border-radius: 999px;

  background: #dbeafe;

  color: #1d4ed8;

  font-weight: 700;
}

/* =========================================================
   TEXT
========================================================= */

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

/* =========================================================
   CONTENT
========================================================= */

.content-card {
  padding: 22px 24px;
}

.page-header,
.form-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 12px;
}

/* =========================================================
   TABLE
========================================================= */

.table-wrap {
  margin-top: 18px;

  overflow-x: auto;

  border:
    1px solid #e2e8f0;
  border-radius: 12px;
}

table {
  width: 100%;

  border-collapse: collapse;
}

th,
td {
  padding: 13px 12px;

  border-bottom:
    1px solid #e2e8f0;

  text-align: left;
  vertical-align: middle;
}

th {
  background: #f8fafc;

  color: #475569;

  font-size: 15px;
}

tbody tr:last-child td {
  border-bottom: 0;
}

tbody tr:hover {
  background: #f8fafc;
}

.management-heading {
  min-width: 300px;
}

.row-actions {
  white-space: nowrap;
}

/* =========================================================
   BUTTON
========================================================= */

button {
  padding: 9px 13px;

  border:
    1px solid #cbd5e1;
  border-radius: 8px;

  margin-right: 6px;

  background: #fff;

  color: #334155;

  cursor: pointer;

  font: inherit;
  font-weight: 600;
}

button:last-child {
  margin-right: 0;
}

button:disabled {
  cursor: not-allowed;

  opacity: 0.55;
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

/* =========================================================
   STATUS
========================================================= */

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

/* =========================================================
   MESSAGE
========================================================= */

.message {
  margin-top: 16px;

  padding: 11px 13px;

  border-radius: 8px;
}

.error {
  background: #fef2f2;

  color: #b91c1c;
}

.modal-error {
  margin-top: 0;
}

.empty {
  padding: 28px;

  color: #64748b;

  text-align: center;
}

/* =========================================================
   MODAL
========================================================= */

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

  width:
    min(680px, 100%);

  max-height: 92vh;

  overflow-y: auto;

  padding: 24px;

  border-radius: 16px;

  background: #fff;
}

.modal-heading p {
  margin-top: 4px;

  font-size: 16px;
}

.backdrop label {
  display: grid;

  gap: 7px;

  color: #334155;

  font-weight: 600;
}

/* =========================================================
   SELECT
========================================================= */

select {
  box-sizing: border-box;

  width: 100%;

  padding: 10px 12px;

  border:
    1px solid #cbd5e1;
  border-radius: 8px;

  background: #fff;

  font: inherit;
}

select:focus {
  border-color: #2563eb;

  outline: none;

  box-shadow:
    0 0 0 3px
    rgb(37 99 235 / 10%);
}

select:disabled {
  cursor: not-allowed;

  background: #f8fafc;

  color: #94a3b8;
}

/* =========================================================
   COMPARE SECTION
========================================================= */

.compare-section {
  display: grid;

  gap: 13px;

  padding: 16px;

  border:
    1px solid #e2e8f0;
  border-radius: 12px;
}

.old-section {
  background: #f8fafc;
}

.new-section {
  border-color: #bfdbfe;

  background: #eff6ff;
}

.section-heading {
  display: grid;

  gap: 2px;
}

.section-heading strong {
  color: #0f172a;

  font-size: 16px;
}

.section-heading span {
  color: #64748b;

  font-size: 16px;
}

/* =========================================================
   SELECTED CURRICULUM
========================================================= */

.selected-curriculum {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 12px;

  padding: 9px 11px;

  border-radius: 8px;

  background: rgb(
    255 255 255 / 70%
  );

  color: #334155;

  font-size: 16px;
}

.selected-curriculum strong {
  color: #1e3a8a;
}

/* =========================================================
   DIVIDER
========================================================= */

.compare-divider {
  display: flex;
  align-items: center;
  justify-content: center;

  gap: 8px;

  color: #64748b;
}

.compare-divider span {
  display: grid;
  place-items: center;

  width: 30px;
  height: 30px;

  border-radius: 50%;

  background: #e2e8f0;

  font-weight: 700;
}

.compare-divider strong {
  font-size: 16px;
}

/* =========================================================
   HINT
========================================================= */

.field-hint {
  margin-top: -4px;

  font-size: 12px;
}

.field-hint.warning {
  color: #b45309;
}

/* =========================================================
   FORM ACTION
========================================================= */

.form-actions {
  justify-content: flex-end;

  margin-top: 4px;
  padding-top: 16px;

  border-top:
    1px solid #e2e8f0;
}

/* =========================================================
   RESPONSIVE
========================================================= */

@media (max-width: 700px) {
  .step-card,
  .page-header {
    align-items: stretch;

    flex-direction: column;
  }

  .content-card {
    padding: 18px;
  }

  .backdrop {
    padding: 10px;
  }

  .backdrop form {
    padding: 18px;
  }

  .selected-curriculum {
    align-items: flex-start;

    flex-direction: column;
  }
}
</style>
