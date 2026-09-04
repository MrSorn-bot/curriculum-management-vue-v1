<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'

import { curriculumService } from '@/services/curriculumService'
import { coreGroupService } from '@/services/coreGroupService'
import { majorService } from '@/services/majorService'
import { curriculumComponentService } from '@/services/curriculumComponentService'
import { groupTypeService } from '@/services/groupTypeService'
import { componentGroupService } from '@/services/componentGroupService'

import type { Curriculum } from '@/models/curriculum'
import type { CoreGroup } from '@/models/core-group'
import type { Major } from '@/models/major'
import type { CurriculumComponent } from '@/models/curriculum-component'
import type { GroupType } from '@/models/group-type'
import type {
    ComponentGroup,
    CreateComponentGroupRequest,
    UpdateComponentGroupRequest,
} from '@/models/component-group'

const curriculums = ref<Curriculum[]>([])
const groupTypes = ref<GroupType[]>([])
const formGroupTypes = ref<GroupType[]>([])
const componentGroups = ref<ComponentGroup[]>([])

const filterCoreGroups = ref<CoreGroup[]>([])
const filterMajors = ref<Major[]>([])
const filterComponents = ref<CurriculumComponent[]>([])

const formCoreGroups = ref<CoreGroup[]>([])
const formMajors = ref<Major[]>([])
const formComponents = ref<CurriculumComponent[]>([])

const loading = ref(false)
const errorMessage = ref('')

const isFormOpen = ref(false)
const editingId = ref<number | null>(null)

const filterCurriculumId = ref<number | null>(null)
const filterCoreGroupId = ref<number | null>(null)
const filterMajorId = ref<number | null>(null)
const filterComponentId = ref<number | null>(null)
const filterGroupTypeId = ref<number | null>(null)

const selectedCurriculumId = ref<number | null>(null)
const selectedCoreGroupId = ref<number | null>(null)
const selectedMajorId = ref<number | null>(null)

const form = reactive<CreateComponentGroupRequest>({
    componentId: 0,
    groupTypeId: 0,
    minCredits: 0,
    sortOrder: 1,
})

const loadCurriculums = async () => {
    const response = await curriculumService.getAll({
        pageIndex: 1,
        pageSize: 100,
    })

    curriculums.value = response.data.data
}

const loadGroupTypes = async () => {
    const response = await groupTypeService.getAll({
        pageIndex: 1,
        pageSize: 100,
    })

    groupTypes.value = response.data.data
}

const loadFilterCoreGroups = async () => {
    filterCoreGroupId.value = null
    filterMajorId.value = null
    filterComponentId.value = null
    filterMajors.value = []
    filterComponents.value = []

    if (!filterCurriculumId.value) {
        filterCoreGroups.value = []
        return
    }

    const response = await coreGroupService.getAll({
        curriculumId: filterCurriculumId.value,
        pageIndex: 1,
        pageSize: 100,
    })

    filterCoreGroups.value = response.data.data
}

const loadFilterMajors = async () => {
    filterMajorId.value = null
    filterComponentId.value = null
    filterComponents.value = []

    if (!filterCoreGroupId.value) {
        filterMajors.value = []
        return
    }

    const response = await majorService.getAll({
        coreGroupId: filterCoreGroupId.value,
        pageIndex: 1,
        pageSize: 100,
    })

    filterMajors.value = response.data.data
}

const loadFilterComponents = async () => {
    filterComponentId.value = null

    if (!filterMajorId.value) {
        filterComponents.value = []
        return
    }

    const response = await curriculumComponentService.getAll({
        majorId: filterMajorId.value,
        pageIndex: 1,
        pageSize: 100,
    })

    filterComponents.value = response.data.data
}

const loadFormCoreGroups = async () => {
    selectedCoreGroupId.value = null
    selectedMajorId.value = null
    form.componentId = 0
    formMajors.value = []
    formComponents.value = []

    if (!selectedCurriculumId.value) {
        formCoreGroups.value = []
        return
    }

    const response = await coreGroupService.getAll({
        curriculumId: selectedCurriculumId.value,
        pageIndex: 1,
        pageSize: 100,
    })

    formCoreGroups.value = response.data.data
}

const loadFormMajors = async () => {
    selectedMajorId.value = null
    form.componentId = 0
    formComponents.value = []

    if (!selectedCoreGroupId.value) {
        formMajors.value = []
        return
    }

    const response = await majorService.getAll({
        coreGroupId: selectedCoreGroupId.value,
        pageIndex: 1,
        pageSize: 100,
    })

    formMajors.value = response.data.data
}
const loadFormGroupTypes = async (resetSelected = true) => {
    if (resetSelected) {
        form.groupTypeId = 0
    }

    formGroupTypes.value = []

    if (!form.componentId) {
        return
    }

    const selectedComponent = formComponents.value.find(
        (item) => item.componentId === form.componentId,
    )

    if (!selectedComponent) {
        return
    }

    const response = await groupTypeService.getAll({
        componentTypeId: selectedComponent.componentTypeId,
        pageIndex: 1,
        pageSize: 100,
    })

    formGroupTypes.value = response.data.data
}
const loadFormComponents = async () => {
    form.componentId = 0
    form.groupTypeId = 0
    formGroupTypes.value = []

    if (!selectedMajorId.value) {
        formComponents.value = []
        return
    }

    const response = await curriculumComponentService.getAll({
        majorId: selectedMajorId.value,
        pageIndex: 1,
        pageSize: 100,
    })

    formComponents.value = response.data.data
}
const handleFormComponentChange = async () => {
    form.sortOrder = getNextSortOrder()
    await loadFormGroupTypes()
}
const loadComponentGroups = async () => {
    loading.value = true
    errorMessage.value = ''

    try {
        const response = await componentGroupService.getAll({
            curriculumId: filterCurriculumId.value,
            coreGroupId: filterCoreGroupId.value,
            majorId: filterMajorId.value,
            componentId: filterComponentId.value,
            groupTypeId: filterGroupTypeId.value,
            pageIndex: 1,
            pageSize: 100,
        })

        componentGroups.value = response.data.data
    } catch {
        errorMessage.value = 'โหลดข้อมูลโครงสร้างหลักสูตรระดับที่ 2 ไม่สำเร็จ'
    } finally {
        loading.value = false
    }
}

const handleFilterCurriculumChange = async () => {
    await loadFilterCoreGroups()
    await loadComponentGroups()
}

const handleFilterCoreGroupChange = async () => {
    await loadFilterMajors()
    await loadComponentGroups()
}

const handleFilterMajorChange = async () => {
    await loadFilterComponents()
    await loadComponentGroups()
}

const handleFormCurriculumChange = async () => {
    await loadFormCoreGroups()
}

const handleFormCoreGroupChange = async () => {
    await loadFormMajors()
}

const handleFormMajorChange = async () => {
    await loadFormComponents()
}

const getNextSortOrder = () => {
    const sameComponentItems = componentGroups.value.filter(
        (item) => item.componentId === form.componentId,
    )

    if (sameComponentItems.length === 0) return 1

    return Math.max(...sameComponentItems.map((item) => item.sortOrder)) + 1
}

const resetForm = () => {
    editingId.value = null

    selectedCurriculumId.value = filterCurriculumId.value
    selectedCoreGroupId.value = filterCoreGroupId.value
    selectedMajorId.value = filterMajorId.value

    form.componentId = filterComponentId.value ?? 0
    form.groupTypeId = 0
    form.minCredits = 0
    form.sortOrder = 1
}

const openCreateForm = async () => {
    resetForm()

    if (selectedCurriculumId.value) {
        const oldCoreGroupId = selectedCoreGroupId.value
        const oldMajorId = selectedMajorId.value
        const oldComponentId = form.componentId

        await loadFormCoreGroups()

        selectedCoreGroupId.value = oldCoreGroupId

        if (selectedCoreGroupId.value) {
            await loadFormMajors()
            selectedMajorId.value = oldMajorId
        }

        if (selectedMajorId.value) {
            await loadFormComponents()
            form.componentId = oldComponentId
        }
        if (form.componentId) {
            await loadFormGroupTypes()
        }
    }
    else {
        formCoreGroups.value = []
        formMajors.value = []
        formComponents.value = []
    }

    form.sortOrder = getNextSortOrder()

    isFormOpen.value = true
}

const openEditForm = async (item: ComponentGroup) => {
    editingId.value = item.componentGroupId

    selectedCurriculumId.value = item.curriculumId
    selectedCoreGroupId.value = item.coreGroupId
    selectedMajorId.value = item.majorId

    form.componentId = item.componentId
    form.groupTypeId = item.groupTypeId
    form.minCredits = item.minCredits
    form.sortOrder = item.sortOrder

    await loadFormCoreGroups()
    selectedCoreGroupId.value = item.coreGroupId

    await loadFormMajors()
    selectedMajorId.value = item.majorId

    await loadFormComponents()
    form.componentId = item.componentId

    await loadFormGroupTypes(false)
    form.groupTypeId = item.groupTypeId

    isFormOpen.value = true
}

const validateForm = () => {
    if (!selectedCurriculumId.value) {
        errorMessage.value = 'กรุณาเลือกหลักสูตร'
        return false
    }

    if (!selectedCoreGroupId.value) {
        errorMessage.value = 'กรุณาเลือกกลุ่มแกน'
        return false
    }

    if (!selectedMajorId.value) {
        errorMessage.value = 'กรุณาเลือกสาขาวิชา'
        return false
    }

    if (!form.componentId || form.componentId <= 0) {
        errorMessage.value = 'กรุณาเลือกหมวดวิชา'
        return false
    }

    if (!form.groupTypeId || form.groupTypeId <= 0) {
        errorMessage.value = 'กรุณาเลือกกลุ่มวิชา'
        return false
    }
    const selectedComponent = formComponents.value.find(
        (item) => item.componentId === form.componentId,
    )

    const selectedGroupType = formGroupTypes.value.find(
        (item) => item.groupTypeId === form.groupTypeId,
    )

    if (!selectedComponent) {
        errorMessage.value = 'ไม่พบหมวดวิชาที่เลือก'
        return false
    }

    if (!selectedGroupType) {
        errorMessage.value = 'ไม่พบกลุ่มวิชาที่เลือก'
        return false
    }

    if (selectedGroupType.componentTypeId !== selectedComponent.componentTypeId) {
        errorMessage.value = 'กลุ่มวิชาที่เลือกไม่สอดคล้องกับหมวดวิชา'
        return false
    }
    const isDuplicateSortOrder = componentGroups.value.some((item) => {
        return (
            item.componentId === form.componentId &&
            item.sortOrder === form.sortOrder &&
            item.componentGroupId !== editingId.value
        )
    })

    if (isDuplicateSortOrder) {
        errorMessage.value = 'ลำดับนี้ถูกใช้งานแล้ว กรุณาเลือกลำดับอื่น'
        return false
    }

    return true
}

const submitForm = async () => {
    errorMessage.value = ''

    if (!validateForm()) return

    try {
        if (editingId.value) {
            const payload: UpdateComponentGroupRequest = {
                componentId: form.componentId,
                groupTypeId: form.groupTypeId,
                minCredits: form.minCredits,
                sortOrder: form.sortOrder,
            }

            await componentGroupService.update(editingId.value, payload)
        } else {
            await componentGroupService.create(form)
        }

        isFormOpen.value = false
        await loadComponentGroups()
    } catch {
        errorMessage.value = 'บันทึกข้อมูลไม่สำเร็จ'
    }
}

const deleteComponentGroup = async (id: number) => {
    const confirmed = confirm('ต้องการลบกลุ่มโครงสร้างนี้หรือไม่?')

    if (!confirmed) return

    try {
        await componentGroupService.remove(id)
        await loadComponentGroups()
    } catch {
        errorMessage.value =
            'ลบข้อมูลไม่สำเร็จ อาจมีรายวิชาใช้งานอยู่ในกลุ่มนี้'
    }
}

onMounted(async () => {
    await loadCurriculums()
    await loadGroupTypes()
    await loadComponentGroups()
})
</script>

<template>
    <section class="page">
        <div class="page-header">
            <div>
                <h1>โครงสร้างหลักสูตรระดับที่ 2</h1>
                <p>จัดการกลุ่มวิชาภายในหมวดวิชาของหลักสูตร</p>
            </div>

            <button class="primary" @click="openCreateForm">
                เพิ่มกลุ่มโครงสร้าง
            </button>
        </div>

        <div class="toolbar">
            <select v-model="filterCurriculumId" @change="handleFilterCurriculumChange">
                <option :value="null">ทุกหลักสูตร</option>

                <option v-for="item in curriculums" :key="item.curriculumId" :value="item.curriculumId">
                    {{ item.curriculumNameTh }}
                </option>
            </select>

            <select v-model="filterCoreGroupId" :disabled="!filterCurriculumId" @change="handleFilterCoreGroupChange">
                <option :value="null">ทุกกลุ่มแกน</option>

                <option v-for="item in filterCoreGroups" :key="item.coreGroupId" :value="item.coreGroupId">
                    {{ item.coreGroupNameTh }}
                </option>
            </select>

            <select v-model="filterMajorId" :disabled="!filterCoreGroupId" @change="handleFilterMajorChange">
                <option :value="null">ทุกสาขาวิชา</option>

                <option v-for="item in filterMajors" :key="item.majorId" :value="item.majorId">
                    {{ item.majorNameTh }}
                </option>
            </select>

            <select v-model="filterComponentId" :disabled="!filterMajorId" @change="loadComponentGroups">
                <option :value="null">ทุกหมวดวิชา</option>

                <option v-for="item in filterComponents" :key="item.componentId" :value="item.componentId">
                    {{ item.componentTypeNameTh }}
                </option>
            </select>

            <select v-model="filterGroupTypeId" @change="loadComponentGroups">
                <option :value="null">ทุกกลุ่มวิชา</option>

                <option v-for="item in groupTypes" :key="item.groupTypeId" :value="item.groupTypeId">
                    {{ item.groupTypeNameTh }}
                </option>
            </select>

            <button @click="loadComponentGroups">
                ค้นหา
            </button>
        </div>

        <p v-if="errorMessage" class="error">
            {{ errorMessage }}
        </p>

        <div class="table-card">
            <table>
                <thead>
                    <tr>
                        <th>หลักสูตร</th>
                        <th>กลุ่มแกน</th>
                        <th>สาขาวิชา</th>
                        <th>หมวดวิชา</th>
                        <th>กลุ่มวิชา</th>
                        <th>หน่วยกิตขั้นต่ำ</th>
                        <th>ลำดับ</th>
                        <th class="actions">จัดการ</th>
                    </tr>
                </thead>

                <tbody>
                    <tr v-if="loading">
                        <td colspan="8">กำลังโหลดข้อมูล...</td>
                    </tr>

                    <tr v-else-if="componentGroups.length === 0">
                        <td colspan="8">ไม่พบข้อมูล</td>
                    </tr>

                    <tr v-for="item in componentGroups" :key="item.componentGroupId">
                        <td>{{ item.curriculumNameTh }}</td>
                        <td>{{ item.coreGroupNameTh }}</td>
                        <td>{{ item.majorNameTh }}</td>
                        <td>{{ item.componentTypeNameTh }}</td>
                        <td>{{ item.groupTypeNameTh }}</td>
                        <td>{{ item.minCredits }}</td>
                        <td>{{ item.sortOrder }}</td>
                        <td class="actions">
                            <button @click="openEditForm(item)">
                                แก้ไข
                            </button>

                            <button class="danger" @click="deleteComponentGroup(item.componentGroupId)">
                                ลบ
                            </button>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div v-if="isFormOpen" class="modal-backdrop">
            <div class="modal">
                <div class="modal-header">
                    <h2>{{ editingId ? 'แก้ไขกลุ่มโครงสร้าง' : 'เพิ่มกลุ่มโครงสร้าง' }}</h2>

                    <button class="ghost" @click="isFormOpen = false">
                        ปิด
                    </button>
                </div>

                <form @submit.prevent="submitForm" class="form-grid">
                    <div class="form-group full">
                        <label>หลักสูตร</label>

                        <select v-model="selectedCurriculumId" required @change="handleFormCurriculumChange">
                            <option :value="null">-- เลือกหลักสูตร --</option>

                            <option v-for="item in curriculums" :key="item.curriculumId" :value="item.curriculumId">
                                {{ item.curriculumNameTh }}
                            </option>
                        </select>
                    </div>

                    <div class="form-group full">
                        <label>กลุ่มแกน</label>

                        <select v-model="selectedCoreGroupId" required :disabled="!selectedCurriculumId"
                            @change="handleFormCoreGroupChange">
                            <option :value="null">-- เลือกกลุ่มแกน --</option>

                            <option v-for="item in formCoreGroups" :key="item.coreGroupId" :value="item.coreGroupId">
                                {{ item.coreGroupNameTh }}
                            </option>
                        </select>
                    </div>

                    <div class="form-group full">
                        <label>สาขาวิชา</label>

                        <select v-model="selectedMajorId" required :disabled="!selectedCoreGroupId"
                            @change="handleFormMajorChange">
                            <option :value="null">-- เลือกสาขาวิชา --</option>

                            <option v-for="item in formMajors" :key="item.majorId" :value="item.majorId">
                                {{ item.majorNameTh }}
                            </option>
                        </select>
                    </div>

                    <div class="form-group full">
                        <label>หมวดวิชา</label>

                        <select v-model="form.componentId" required :disabled="!selectedMajorId"
                            @change="handleFormComponentChange">
                            <option :value="0">-- เลือกหมวดวิชา --</option>

                            <option v-for="item in formComponents" :key="item.componentId" :value="item.componentId">
                                {{ item.componentTypeNameTh }}
                            </option>
                        </select>
                    </div>

                    <div class="form-group full">
                        <label>กลุ่มวิชา</label>

                        <select v-model="form.groupTypeId" required
                            :disabled="!form.componentId || formGroupTypes.length === 0">
                            <option :value="0">-- เลือกกลุ่มวิชา --</option>

                            <option v-for="item in formGroupTypes" :key="item.groupTypeId" :value="item.groupTypeId">
                                {{ item.groupTypeNameTh }}
                            </option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label>หน่วยกิตขั้นต่ำ</label>

                        <input v-model.number="form.minCredits" type="number" min="0" required />
                    </div>

                    <div class="form-group">
                        <label>ลำดับ</label>

                        <input v-model.number="form.sortOrder" type="number" min="0" required />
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
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 16px;
}

.toolbar select {
    width: 260px;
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
    vertical-align: top;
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
    max-width: 820px;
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