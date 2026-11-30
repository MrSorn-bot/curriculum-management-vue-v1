<script setup lang="ts">
import {
  computed,
  onMounted,
  reactive,
  ref,
} from 'vue'
import {
  useRoute,
  useRouter,
} from 'vue-router'

import { majorService } from '@/services/majorService'
import { groupTypeService } from '@/services/groupTypeService'
import { componentGroupService } from '@/services/componentGroupService'

import { useAppAlert } from '@/composables/useAppAlert'

import type { Major } from '@/models/major'
import type { GroupType } from '@/models/group-type'
import type {
  ComponentGroup,
  CreateComponentGroupRequest,
} from '@/models/component-group'

const route = useRoute()
const router = useRouter()
const alert = useAppAlert()

/* =========================================================
   ROUTE
========================================================= */

const componentGroupId =
  Number(route.params.componentGroupId) || null

const routeMajorId =
  Number(route.params.majorId) ||
  Number(route.query.majorId) ||
  0

const isEditMode = computed(
  () => componentGroupId !== null,
)

/* =========================================================
   TYPES
========================================================= */

interface SelectedGroupData {
  minCredits: number
  sortOrder: number
}

/* =========================================================
   STATE
========================================================= */

const loading = ref(false)
const saving = ref(false)

const selectedMajor = ref<Major | null>(null)

const groupTypes = ref<GroupType[]>([])

const existingGroups =
  ref<ComponentGroup[]>([])

/*
  ตัวกรองหมวดวิชา

  null = ทุกหมวด
*/
const componentTypeFilterId =
  ref<number | null>(null)

/*
  ค้นหากลุ่มวิชา
*/
const groupSearch = ref('')

/*
  แสดงเฉพาะกลุ่มที่เลือก
*/
const showSelectedOnly = ref(false)

/*
  CREATE MODE

  key = groupTypeId
*/
const selectedGroups = reactive<
  Record<number, SelectedGroupData>
>({})

/*
  EDIT MODE

  เก็บ GroupType เดิม
  เพื่อไม่ให้มองตัวเองว่าเป็น duplicate
*/
const originalGroupTypeId =
  ref<number | null>(null)

/* =========================================================
   FORM
========================================================= */

const form =
  reactive<CreateComponentGroupRequest>({
    majorId: routeMajorId,
    groupTypeId: 0,
    minCredits: 0,
    sortOrder: 1,
  })

/* =========================================================
   NORMALIZE SEARCH
========================================================= */

const normalizeSearch = (
  value: unknown,
) =>
  String(value ?? '')
    .trim()
    .toLocaleLowerCase('th')
    .replace(/\s+/g, ' ')

/* =========================================================
   COMPONENT TYPE OPTIONS
========================================================= */

const componentTypes = computed(() => {
  const result = new Map<
    number,
    string
  >()

  for (
    const item of groupTypes.value
  ) {
    if (
      !item.componentTypeId ||
      !item.componentTypeNameTh
    ) {
      continue
    }

    result.set(
      item.componentTypeId,
      item.componentTypeNameTh,
    )
  }

  return Array.from(
    result.entries(),
  )
    .map(
      ([
        componentTypeId,
        componentTypeNameTh,
      ]) => ({
        componentTypeId,
        componentTypeNameTh,
      }),
    )
    .sort(
      (a, b) =>
        a.componentTypeId -
        b.componentTypeId,
    )
})

/* =========================================================
   EXISTING GROUP
========================================================= */

const existingGroupTypeIds =
  computed(
    () =>
      new Set(
        existingGroups.value.map(
          (item) =>
            item.groupTypeId,
        ),
      ),
  )

const isGroupExisting = (
  groupTypeId: number,
) => {
  /*
    ตอน Edit
    GroupType เดิมของตัวเอง
    ต้องไม่ถูก block
  */
  if (
    isEditMode.value &&
    groupTypeId ===
      originalGroupTypeId.value
  ) {
    return false
  }

  return existingGroupTypeIds.value.has(
    groupTypeId,
  )
}

/* =========================================================
   SELECTION
========================================================= */

const isGroupSelected = (
  groupTypeId: number,
) =>
  Object.prototype.hasOwnProperty.call(
    selectedGroups,
    groupTypeId,
  )

const getSelectedGroup = (
  groupTypeId: number,
): SelectedGroupData =>
  selectedGroups[
    groupTypeId
  ] as SelectedGroupData

const selectedCount = computed(
  () =>
    Object.keys(selectedGroups)
      .length,
)

const selectedGroupItems =
  computed(() => {
    return groupTypes.value
      .filter((item) =>
        isGroupSelected(
          item.groupTypeId,
        ),
      )
      .map((item) => ({
        ...item,

        selection:
          getSelectedGroup(
            item.groupTypeId,
          ),
      }))
      .sort(
        (a, b) =>
          Number(
            a.selection.sortOrder,
          ) -
          Number(
            b.selection.sortOrder,
          ),
      )
  })

/* =========================================================
   FILTER GROUP TYPES
========================================================= */

const filteredGroupTypes =
  computed(() => {
    const keyword =
      normalizeSearch(
        groupSearch.value,
      )

    return groupTypes.value.filter(
      (item) => {
        /*
          เมื่อเลือก
          "แสดงเฉพาะที่เลือก"

          ให้ดูรายการที่เลือกทั้งหมด
          แม้จะเลือกมาจากคนละหมวด
        */
        if (
          showSelectedOnly.value &&
          !isGroupSelected(
            item.groupTypeId,
          )
        ) {
          return false
        }

        /*
          ถ้าไม่ได้เปิด
          "เฉพาะที่เลือก"

          ใช้ ComponentType filter
        */
        if (
          !showSelectedOnly.value &&
          componentTypeFilterId.value !==
            null &&
          item.componentTypeId !==
            componentTypeFilterId.value
        ) {
          return false
        }

        if (!keyword) {
          return true
        }

        const searchable =
          normalizeSearch(
            [
              item.groupTypeNameTh,
              item.componentTypeNameTh,
            ].join(' '),
          )

        return searchable.includes(
          keyword,
        )
      },
    )
  })

const availableVisibleGroups =
  computed(() =>
    filteredGroupTypes.value.filter(
      (item) =>
        !isGroupExisting(
          item.groupTypeId,
        ),
    ),
  )

/* =========================================================
   TOGGLE GROUP
========================================================= */

const nextSortOrder = () => {
  if (
    selectedGroupItems.value
      .length === 0
  ) {
    return 1
  }

  return (
    Math.max(
      ...selectedGroupItems.value.map(
        (item) =>
          Number(
            item.selection
              .sortOrder,
          ) || 0,
      ),
    ) + 1
  )
}

const toggleGroup = (
  item: GroupType,
  checked: boolean,
) => {
  if (
    isGroupExisting(
      item.groupTypeId,
    )
  ) {
    return
  }

  if (checked) {
    if (
      !isGroupSelected(
        item.groupTypeId,
      )
    ) {
      selectedGroups[
        item.groupTypeId
      ] = {
        minCredits: 0,

        /*
          ถ้า GroupType มี sortOrder
          ใช้ค่านั้นเป็นค่าเริ่มต้น

          ถ้าไม่มี ให้เรียงต่อจาก
          รายการที่เลือก
        */
        sortOrder:
          Number(
            item.sortOrder,
          ) > 0
            ? Number(
                item.sortOrder,
              )
            : nextSortOrder(),
      }
    }

    return
  }

  delete selectedGroups[
    item.groupTypeId
  ]
}

const removeSelectedGroup = (
  groupTypeId: number,
) => {
  delete selectedGroups[
    groupTypeId
  ]
}

/* =========================================================
   SELECT ALL
========================================================= */

const selectAllVisible = () => {
  for (
    const item of
    availableVisibleGroups.value
  ) {
    if (
      isGroupSelected(
        item.groupTypeId,
      )
    ) {
      continue
    }

    selectedGroups[
      item.groupTypeId
    ] = {
      minCredits: 0,

      sortOrder:
        Number(
          item.sortOrder,
        ) > 0
          ? Number(
              item.sortOrder,
            )
          : nextSortOrder(),
    }
  }
}

const clearSelectedGroups = () => {
  for (
    const key of
    Object.keys(
      selectedGroups,
    )
  ) {
    delete selectedGroups[
      Number(key)
    ]
  }

  showSelectedOnly.value = false
}

/* =========================================================
   RESET FILTER
========================================================= */

const clearGroupFilters = () => {
  componentTypeFilterId.value =
    null

  groupSearch.value = ''

  showSelectedOnly.value = false
}

/* =========================================================
   NAVIGATION
========================================================= */

const back = () => {
  if (form.majorId) {
    return router.push(
      `/majors/${form.majorId}/component-groups`,
    )
  }

  return router.push('/majors')
}

/* =========================================================
   LOAD MAJOR
========================================================= */

const loadMajor = async () => {
  if (!form.majorId) {
    selectedMajor.value = null
    return
  }

  const response =
    await majorService.getById(
      form.majorId,
    )

  selectedMajor.value =
    response.data
}

/* =========================================================
   LOAD EXISTING GROUPS
========================================================= */

const loadExistingGroups =
  async () => {
    if (!form.majorId) {
      existingGroups.value = []
      return
    }

    const response =
      await componentGroupService.getAll({
        majorId: form.majorId,
        pageIndex: 1,
        pageSize: 500,
      })

    existingGroups.value =
      response.data.data
  }

/* =========================================================
   LOAD
========================================================= */

onMounted(async () => {
  loading.value = true

  try {
    /*
      โหลด GroupType ทั้งหมด
    */
    const groupTypeResponse =
      await groupTypeService.getAll({
        pageIndex: 1,
        pageSize: 500,
      })

    groupTypes.value =
      groupTypeResponse.data.data

    /* =========================
       EDIT MODE
    ========================== */

    if (componentGroupId) {
      const response =
        await componentGroupService.getById(
          componentGroupId,
        )

      Object.assign(
        form,
        response.data,
      )

      originalGroupTypeId.value =
        form.groupTypeId

      /*
        ตั้งหมวดตาม GroupType
        ที่กำลังแก้ไข
      */
      const currentGroupType =
        groupTypes.value.find(
          (item) =>
            item.groupTypeId ===
            form.groupTypeId,
        )

      if (currentGroupType) {
        componentTypeFilterId.value =
          currentGroupType.componentTypeId
      }
    }

    /* =========================
       CREATE MODE
    ========================== */

    else {
      if (!routeMajorId) {
        alert.error(
          'ไม่พบสาขาวิชา กรุณาเลือกสาขาวิชาก่อนเพิ่มกลุ่มวิชา',
        )

        await router.push(
          '/majors',
        )

        return
      }

      form.majorId =
        routeMajorId
    }

    await Promise.all([
      loadMajor(),
      loadExistingGroups(),
    ])
  } catch {
    alert.error(
      'ไม่สามารถโหลดข้อมูลกลุ่มวิชาได้',
    )
  } finally {
    loading.value = false
  }
})

/* =========================================================
   EDIT FILTER CHANGE
========================================================= */

const onComponentTypeChange =
  () => {
    if (!isEditMode.value) {
      return
    }

    if (
      componentTypeFilterId.value ===
      null
    ) {
      return
    }

    const selected =
      groupTypes.value.find(
        (item) =>
          item.groupTypeId ===
          form.groupTypeId,
      )

    /*
      ถ้าเปลี่ยนหมวด
      และ GroupType เดิมไม่อยู่หมวดนั้น
      reset GroupType
    */
    if (
      selected &&
      selected.componentTypeId !==
        componentTypeFilterId.value
    ) {
      form.groupTypeId = 0
    }
  }

/* =========================================================
   EDIT GROUP OPTIONS
========================================================= */

const editGroupOptions =
  computed(() => {
    return groupTypes.value.filter(
      (item) => {
        if (
          componentTypeFilterId.value !==
            null &&
          item.componentTypeId !==
            componentTypeFilterId.value
        ) {
          return false
        }

        return true
      },
    )
  })

/* =========================================================
   VALIDATE MULTIPLE
========================================================= */

const validateSelectedGroups =
  () => {
    if (
      selectedCount.value === 0
    ) {
      alert.error(
        'กรุณาเลือกกลุ่มวิชาอย่างน้อย 1 กลุ่ม',
      )

      return false
    }

    for (
      const item of
      selectedGroupItems.value
    ) {
      if (
        item.selection
          .minCredits ===
          null ||
        Number(
          item.selection
            .minCredits,
        ) < 0
      ) {
        alert.error(
          `หน่วยกิตขั้นต่ำของ "${item.groupTypeNameTh}" ไม่ถูกต้อง`,
        )

        return false
      }

      if (
        !item.selection
          .sortOrder ||
        Number(
          item.selection
            .sortOrder,
        ) < 1
      ) {
        alert.error(
          `ลำดับของ "${item.groupTypeNameTh}" ไม่ถูกต้อง`,
        )

        return false
      }

      if (
        isGroupExisting(
          item.groupTypeId,
        )
      ) {
        alert.error(
          `"${item.groupTypeNameTh}" มีอยู่ในสาขานี้แล้ว`,
        )

        return false
      }
    }

    return true
  }

/* =========================================================
   CREATE MULTIPLE
========================================================= */

const saveMultiple =
  async () => {
    if (
      !validateSelectedGroups()
    ) {
      return
    }

    saving.value = true

    let createdCount = 0

    try {
      /*
        เรียงตามลำดับก่อนบันทึก
      */
      const items = [
        ...selectedGroupItems.value,
      ].sort(
        (a, b) =>
          Number(
            a.selection
              .sortOrder,
          ) -
          Number(
            b.selection
              .sortOrder,
          ),
      )

      for (
        const item of items
      ) {
        const payload:
          CreateComponentGroupRequest =
          {
            majorId:
              form.majorId,

            groupTypeId:
              item.groupTypeId,

            minCredits:
              Number(
                item.selection
                  .minCredits,
              ),

            sortOrder:
              Number(
                item.selection
                  .sortOrder,
              ),
          }

        await componentGroupService.create(
          payload,
        )

        createdCount += 1
      }

      alert.success(
        `เพิ่มกลุ่มวิชาสำเร็จ ${createdCount} กลุ่ม`,
      )

      await back()
    } catch {
      /*
        ถ้าสร้างบางรายการไปแล้ว
        โหลดของจริงกลับมาใหม่
      */
      await loadExistingGroups()

      /*
        ลบรายการที่สร้างสำเร็จ
        ออกจาก selection
      */
      for (
        const item of
        selectedGroupItems.value
      ) {
        if (
          existingGroupTypeIds.value.has(
            item.groupTypeId,
          )
        ) {
          delete selectedGroups[
            item.groupTypeId
          ]
        }
      }

      if (createdCount > 0) {
        alert.error(
          `เพิ่มสำเร็จ ${createdCount} กลุ่ม แต่มีบางรายการบันทึกไม่สำเร็จ`,
        )
      } else {
        alert.error(
          'บันทึกกลุ่มวิชาไม่สำเร็จ',
        )
      }
    } finally {
      saving.value = false
    }
  }

/* =========================================================
   EDIT SINGLE
========================================================= */

const saveEdit =
  async () => {
    if (!form.groupTypeId) {
      alert.error(
        'กรุณาเลือกกลุ่มวิชา',
      )

      return
    }

    if (
      form.minCredits === null ||
      Number(
        form.minCredits,
      ) < 0
    ) {
      alert.error(
        'กรุณาระบุหน่วยกิตขั้นต่ำให้ถูกต้อง',
      )

      return
    }

    if (
      !form.sortOrder ||
      Number(
        form.sortOrder,
      ) < 1
    ) {
      alert.error(
        'กรุณาระบุลำดับให้ถูกต้อง',
      )

      return
    }

    if (
      isGroupExisting(
        form.groupTypeId,
      )
    ) {
      alert.error(
        'กลุ่มวิชานี้มีอยู่ในสาขาแล้ว',
      )

      return
    }

    saving.value = true

    try {
      await componentGroupService.update(
        componentGroupId!,
        {
          ...form,
          majorId:
            form.majorId,
        },
      )

      alert.success(
        'บันทึกกลุ่มวิชาสำเร็จ',
      )

      await back()
    } catch {
      alert.error(
        'บันทึกกลุ่มวิชาไม่สำเร็จ',
      )
    } finally {
      saving.value = false
    }
  }

/* =========================================================
   SAVE
========================================================= */

const save = async () => {
  if (!form.majorId) {
    alert.error(
      'ไม่พบข้อมูลสาขาวิชา',
    )

    return
  }

  if (isEditMode.value) {
    await saveEdit()
    return
  }

  await saveMultiple()
}
</script>

<template>
  <section class="page min-w-0 text-slate-900">

    <!-- ==================================================
         HEADER
    =================================================== -->

    <header class="page-header mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1>
          {{
            isEditMode
              ? 'แก้ไขกลุ่มวิชา'
              : 'เพิ่มกลุ่มวิชา'
          }}
        </h1>

        <p>
          {{
            isEditMode
              ? 'แก้ไขข้อมูลกลุ่มวิชาภายใต้สาขา'
              : 'เลือกกลุ่มวิชาที่ต้องการเพิ่มให้สาขา'
          }}
        </p>
      </div>

      <button
        type="button"
        @click="back"
      >
        กลับ
      </button>
    </header>

    <!-- ==================================================
         FORM
    =================================================== -->

    <form
      class="card rounded-xl border border-slate-200 bg-white shadow-sm"
      @submit.prevent="save"
    >

      <!-- ==================================================
           MAJOR CONTEXT
      =================================================== -->

      <section class="major-context">
        <span class="field-label">
          สาขาวิชา
        </span>

        <div class="context-value">
          <span v-if="loading">
            กำลังโหลดข้อมูลสาขาวิชา...
          </span>

          <template v-else>
            <strong>
              {{
                selectedMajor?.majorNameTh ||
                '-'
              }}
            </strong>

            <span
              v-if="
                selectedMajor?.majorNameEn
              "
              class="major-name-en"
            >
              {{
                selectedMajor.majorNameEn
              }}
            </span>
          </template>
        </div>

        <small>
          กลุ่มวิชาจะถูกเพิ่มภายใต้สาขาวิชานี้
        </small>
      </section>

      <!-- ==================================================
           FILTERS
      =================================================== -->

      <section class="filters">
        <div class="filter-grid">

          <!-- Component Type -->
          <label>
            {{
              isEditMode
                ? 'หมวดวิชา'
                : 'กรองตามหมวดวิชา'
            }}

            <select
              v-model.number="
                componentTypeFilterId
              "
              @change="
                onComponentTypeChange
              "
            >
              <option :value="null">
                {{
                  isEditMode
                    ? '-- เลือกหมวดวิชา --'
                    : 'ทุกหมวดวิชา'
                }}
              </option>

              <option
                v-for="
                  item in
                  componentTypes
                "
                :key="
                  item.componentTypeId
                "
                :value="
                  item.componentTypeId
                "
              >
                {{
                  item.componentTypeNameTh
                }}
              </option>
            </select>
          </label>

          <!-- Search -->
          <label v-if="!isEditMode">
            ค้นหากลุ่มวิชา

            <input
              v-model="groupSearch"
              type="search"
              placeholder="พิมพ์ชื่อกลุ่มหรือชื่อหมวดวิชา"
            />
          </label>

          <!-- Clear Filters -->
          <div
            v-if="!isEditMode"
            class="filter-actions"
          >
            <button
              type="button"
              @click="
                clearGroupFilters
              "
            >
              ล้างตัวกรอง
            </button>
          </div>
        </div>

        <!-- Only selected -->
        <label
          v-if="!isEditMode"
          class="selected-only"
        >
          <input
            v-model="
              showSelectedOnly
            "
            type="checkbox"
          />

          <span>
            แสดงเฉพาะกลุ่มที่เลือก
          </span>

          <strong
            v-if="
              selectedCount > 0
            "
          >
            ({{ selectedCount }})
          </strong>
        </label>
      </section>

      <!-- ==================================================
           EDIT MODE
      =================================================== -->

      <section
        v-if="isEditMode"
        class="edit-grid"
      >
        <label class="full">
          กลุ่มวิชา

          <select
            v-model.number="
              form.groupTypeId
            "
            required
          >
            <option :value="0">
              -- เลือกกลุ่มวิชา --
            </option>

            <option
              v-for="
                item in
                editGroupOptions
              "
              :key="
                item.groupTypeId
              "
              :value="
                item.groupTypeId
              "
              :disabled="
                isGroupExisting(
                  item.groupTypeId,
                )
              "
            >
              {{
                item.groupTypeNameTh
              }}

              {{
                isGroupExisting(
                  item.groupTypeId,
                )
                  ? ' (มีอยู่แล้ว)'
                  : ''
              }}
            </option>
          </select>
        </label>

        <label>
          หน่วยกิตขั้นต่ำ

          <input
            v-model.number="
              form.minCredits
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
      </section>

      <!-- ==================================================
           CREATE MODE
      =================================================== -->

      <template v-else>

        <!-- Selection toolbar -->
        <section class="selection-toolbar">
          <div>
            <strong>
              รายการกลุ่มวิชา
            </strong>

            <small>
              แสดง
              {{ filteredGroupTypes.length }}
              จาก
              {{ groupTypes.length }}
              กลุ่ม
            </small>
          </div>

          <div class="toolbar-actions">
            <button
              type="button"
              :disabled="
                availableVisibleGroups.length ===
                0
              "
              @click="
                selectAllVisible
              "
            >
              เลือกทั้งหมดที่แสดง
            </button>

            <button
              type="button"
              :disabled="
                selectedCount === 0
              "
              @click="
                clearSelectedGroups
              "
            >
              ล้างที่เลือก
            </button>
          </div>
        </section>

        <!-- ==================================================
             SCROLLABLE GROUP LIST
        =================================================== -->

        <section class="group-list-wrapper">
          <div class="group-list">

            <div
              v-if="
                filteredGroupTypes.length ===
                0
              "
              class="empty text-center text-slate-500"
            >
              <strong>
                ไม่พบกลุ่มวิชา
              </strong>

              <span>
                ลองเปลี่ยนหมวดวิชาหรือคำค้นหา
              </span>
            </div>

            <article
              v-for="
                item in
                filteredGroupTypes
              "
              :key="
                item.groupTypeId
              "
              class="group-card"
              :class="{ selected: isGroupSelected( item.groupTypeId, ), disabled: isGroupExisting( item.groupTypeId, ), }"
            >

              <!-- Group Header -->
              <div class="group-card-header">
                <label
                  class="group-checkbox"
                >
                  <input
                    type="checkbox"
                    :checked="
                      isGroupSelected(
                        item.groupTypeId,
                      )
                    "
                    :disabled="
                      isGroupExisting(
                        item.groupTypeId,
                      )
                    "
                    @change="
                      toggleGroup(
                        item,
                        (
                          $event.target as HTMLInputElement
                        ).checked,
                      )
                    "
                  />

                  <span class="group-info">
                    <strong>
                      {{
                        item.groupTypeNameTh
                      }}
                    </strong>

                    <small>
                      {{
                        item.componentTypeNameTh
                      }}
                    </small>
                  </span>
                </label>

                <span
                  v-if="
                    isGroupExisting(
                      item.groupTypeId,
                    )
                  "
                  class="existing-badge"
                >
                  มีอยู่แล้ว
                </span>
              </div>

              <!-- Selected fields -->
              <div
                v-if="
                  isGroupSelected(
                    item.groupTypeId,
                  )
                "
                class="selected-options"
              >
                <label>
                  หน่วยกิตขั้นต่ำ

                  <input
                    v-model.number="
                      getSelectedGroup(
                        item.groupTypeId,
                      ).minCredits
                    "
                    type="number"
                    min="0"
                    placeholder="0"
                  />
                </label>

                <label>
                  ลำดับ

                  <input
                    v-model.number="
                      getSelectedGroup(
                        item.groupTypeId,
                      ).sortOrder
                    "
                    type="number"
                    min="1"
                  />
                </label>
              </div>
            </article>
          </div>
        </section>

        <!-- ==================================================
             SELECTED SUMMARY
        =================================================== -->

        <section
          v-if="
            selectedCount > 0
          "
          class="selected-summary"
        >
          <div class="summary-header">
            <div>
              <strong>
                กลุ่มวิชาที่เลือก
              </strong>

              <small>
                รวม
                {{ selectedCount }}
                กลุ่ม
              </small>
            </div>

            <button
              type="button"
              @click="
                showSelectedOnly =
                  true
              "
            >
              ดูเฉพาะที่เลือก
            </button>
          </div>

          <div class="selected-tags">
            <div
              v-for="
                item in
                selectedGroupItems
              "
              :key="
                item.groupTypeId
              "
              class="selected-tag"
            >
              <span>
                {{
                  item.groupTypeNameTh
                }}
              </span>

              <button
                type="button"
                title="เอาออก"
                @click="
                  removeSelectedGroup(
                    item.groupTypeId,
                  )
                "
              >
                ×
              </button>
            </div>
          </div>
        </section>
      </template>

      <!-- ==================================================
           FOOTER
      =================================================== -->

      <footer>
        <button
          type="button"
          @click="back"
        >
          ยกเลิก
        </button>

        <button
          class="primary bg-blue-600 text-white hover:bg-blue-700"
          :disabled="
            saving ||
            loading ||
            (
              !isEditMode &&
              selectedCount === 0
            )
          "
        >
          {{
            saving
              ? 'กำลังบันทึก...'
              : isEditMode
                ? 'บันทึก'
                : `เพิ่ม ${selectedCount} กลุ่มวิชา`
          }}
        </button>
      </footer>
    </form>
  </section>
</template>

<style scoped>
/* =========================================================
   PAGE
========================================================= */

.page {
  display: grid;
  gap: 18px;

  width: 100%;
  max-width: 1050px;
}

.page-header,
footer,
.selection-toolbar,
.summary-header {
  display: flex;
  align-items: center;
  justify-content: space-between;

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

/* =========================================================
   CARD
========================================================= */

.card {
  display: grid;
  gap: 20px;

  padding: 24px;

  border:
    1px solid #e2e8f0;
  border-radius: 16px;

  background: #fff;
}

/* =========================================================
   LABEL / FORM
========================================================= */

label {
  font-weight: 600;
}

.field-label {
  font-weight: 600;
}

input,
select {
  box-sizing: border-box;

  width: 100%;

  padding: 10px 12px;

  border:
    1px solid #cbd5e1;
  border-radius: 9px;

  background: #fff;

  font: inherit;
}

input:focus,
select:focus {
  border-color: #2563eb;
  outline: none;

  box-shadow:
    0 0 0 3px
    rgb(37 99 235 / 10%);
}

/* =========================================================
   MAJOR CONTEXT
========================================================= */

.major-context {
  display: grid;
  gap: 6px;
}

.context-value {
  display: grid;
  gap: 3px;

  min-height: 44px;

  padding: 10px 12px;

  border:
    1px solid #bfdbfe;
  border-radius: 10px;

  background: #eff6ff;

  color: #1e3a8a;
}

.context-value strong {
  font-weight: 700;
}

.major-name-en {
  color: #64748b;

  font-size: 16px;
}

.major-context > small {
  color: #64748b;
}

/* =========================================================
   FILTER
========================================================= */

.filters {
  display: grid;
  gap: 12px;

  padding: 16px;

  border:
    1px solid #e2e8f0;
  border-radius: 12px;

  background: #f8fafc;
}

.filter-grid {
  display: grid;

  grid-template-columns:
    minmax(220px, 0.8fr)
    minmax(280px, 1.2fr)
    auto;

  align-items: end;

  gap: 12px;
}

.filter-grid label {
  display: grid;
  gap: 6px;
}

.filter-actions {
  display: flex;
  align-items: flex-end;
}

.selected-only {
  display: flex;
  align-items: center;

  width: fit-content;

  gap: 8px;

  cursor: pointer;
}

.selected-only input {
  width: auto;
}

.selected-only strong {
  color: #2563eb;
}

/* =========================================================
   SELECTION TOOLBAR
========================================================= */

.selection-toolbar {
  padding-bottom: 10px;

  border-bottom:
    1px solid #e2e8f0;
}

.selection-toolbar > div:first-child {
  display: grid;
  gap: 3px;
}

.selection-toolbar small {
  color: #64748b;
}

.toolbar-actions {
  display: flex;

  gap: 8px;
}

/* =========================================================
   GROUP LIST
========================================================= */

.group-list-wrapper {
  /*
    ป้องกันหน้าทั้งหน้ายาวมาก
  */
  max-height: 520px;

  overflow-y: auto;

  padding-right: 6px;

  scrollbar-gutter: stable;
}

.group-list {
  display: grid;

  gap: 10px;
}

.group-list-wrapper::-webkit-scrollbar {
  width: 8px;
}

.group-list-wrapper::-webkit-scrollbar-track {
  background: transparent;
}

.group-list-wrapper::-webkit-scrollbar-thumb {
  border-radius: 999px;

  background: #cbd5e1;
}

/* =========================================================
   GROUP CARD
========================================================= */

.group-card {
  padding: 14px;

  border:
    1px solid #e2e8f0;
  border-radius: 12px;

  background: #fff;

  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}

.group-card:hover {
  border-color: #93c5fd;
}

.group-card.selected {
  border-color: #2563eb;

  background: #eff6ff;
}

.group-card.disabled {
  background: #f8fafc;

  opacity: 0.7;
}

.group-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 12px;
}

/* =========================================================
   GROUP CHECKBOX
========================================================= */

.group-checkbox {
  display: flex;
  align-items: center;

  flex: 1;

  gap: 10px;

  cursor: pointer;
}

.group-checkbox input {
  width: auto;

  flex: 0 0 auto;
}

.group-info {
  display: grid;

  gap: 3px;
}

.group-info strong {
  color: #0f172a;
}

.group-info small {
  color: #64748b;

  font-weight: 400;
}

/* =========================================================
   EXISTING BADGE
========================================================= */

.existing-badge {
  flex: 0 0 auto;

  padding: 5px 9px;

  border-radius: 999px;

  background: #e2e8f0;

  color: #475569;

  font-size: 12px;
  font-weight: 700;
}

/* =========================================================
   SELECTED OPTIONS
========================================================= */

.selected-options {
  display: grid;

  grid-template-columns:
    1fr
    1fr;

  gap: 12px;

  margin-top: 14px;
  padding-top: 14px;

  border-top:
    1px solid #bfdbfe;
}

.selected-options label {
  display: grid;

  gap: 6px;
}

/* =========================================================
   SELECTED SUMMARY
========================================================= */

.selected-summary {
  display: grid;

  gap: 12px;

  padding: 14px;

  border:
    1px solid #bfdbfe;
  border-radius: 12px;

  background: #eff6ff;
}

.summary-header > div {
  display: grid;

  gap: 3px;
}

.summary-header small {
  color: #64748b;
}

.selected-tags {
  display: flex;
  flex-wrap: wrap;

  gap: 7px;
}

.selected-tag {
  display: inline-flex;
  align-items: center;

  gap: 6px;

  padding:
    5px
    6px
    5px
    10px;

  border-radius: 999px;

  background: #dbeafe;

  color: #1e40af;

  font-size: 16px;
  font-weight: 600;
}

.selected-tag button {
  display: grid;
  place-items: center;

  width: 22px;
  height: 22px;

  padding: 0;

  border-radius: 50%;

  background: transparent;

  color: #1e40af;

  font-size: 17px;
  line-height: 1;
}

.selected-tag button:hover {
  background:
    rgb(37 99 235 / 12%);
}

/* =========================================================
   EDIT
========================================================= */

.edit-grid {
  display: grid;

  grid-template-columns:
    1fr
    1fr;

  gap: 16px;
}

.edit-grid label {
  display: grid;

  gap: 6px;
}

.edit-grid .full {
  grid-column: 1 / -1;
}

/* =========================================================
   EMPTY
========================================================= */

.empty {
  display: grid;

  gap: 5px;

  padding: 30px;

  border:
    1px dashed #cbd5e1;
  border-radius: 12px;

  color: #64748b;

  text-align: center;
}

.empty strong {
  color: #334155;
}

/* =========================================================
   BUTTON
========================================================= */

button {
  padding: 9px 14px;

  border: 0;
  border-radius: 9px;

  background: #e2e8f0;

  cursor: pointer;

  font: inherit;
  font-weight: 600;
}

button:hover:not(:disabled) {
  filter: brightness(0.98);
}

button:disabled {
  cursor: not-allowed;

  opacity: 0.55;
}

.primary {
  background: #2563eb;

  color: #fff;
}

/* =========================================================
   FOOTER
========================================================= */

footer {
  padding-top: 18px;

  border-top:
    1px solid #e2e8f0;
}

/* =========================================================
   RESPONSIVE
========================================================= */

@media (max-width: 800px) {
  .filter-grid {
    grid-template-columns:
      1fr
      1fr;
  }

  .filter-actions {
    grid-column: 1 / -1;
  }
}

@media (max-width: 680px) {
  .filter-grid,
  .selected-options,
  .edit-grid {
    grid-template-columns: 1fr;
  }

  .filter-actions {
    grid-column: auto;
  }

  .page-header,
  footer,
  .selection-toolbar,
  .summary-header {
    align-items: stretch;

    flex-direction: column;
  }

  .toolbar-actions {
    flex-wrap: wrap;
  }

  .group-list-wrapper {
    max-height: 460px;
  }
}
</style>
