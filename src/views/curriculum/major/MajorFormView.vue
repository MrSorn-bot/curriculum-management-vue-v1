<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { curriculumService } from '@/services/curriculumService'
import { majorService } from '@/services/majorService'
import { useAppAlert } from '@/composables/useAppAlert'
import { CORE_GROUP_TYPES } from '@/constants/appConstants'
import type { Curriculum } from '@/models/curriculum'
import type { CreateMajorRequest } from '@/models/major'
const route = useRoute(), router = useRouter(), alert = useAppAlert(); const majorId = Number(route.params.majorId) || null; const saving = ref(false), curriculums = ref<Curriculum[]>([])
const form = reactive<CreateMajorRequest>({ curriculumId: Number(route.params.curriculumId) || Number(route.query.curriculumId) || 0, coreGroupType: 0, majorNameTh: '', majorNameEn: null, description: null, careerDescription: null, minTotalCredits: 0, status: 'ACTIVE', sortOrder: 1, addGeneralEducationGroups: true })
const back = () => router.push(form.curriculumId ? `/curriculums/${form.curriculumId}/majors` : '/majors')
onMounted(async () => { try { curriculums.value = (await curriculumService.getAll({ pageIndex: 1, pageSize: 500 })).data.data; if (majorId) Object.assign(form, (await majorService.getById(majorId)).data) } catch { alert.error('ไม่สามารถโหลดข้อมูลสาขาวิชาได้') } })
const save = async () => { if (!form.curriculumId || !form.majorNameTh.trim()) { alert.error('กรุณาเลือกหลักสูตรและกรอกชื่อสาขา'); return } saving.value = true; try { const payload = { ...form, majorNameTh: form.majorNameTh.trim() }; if (majorId) await majorService.update(majorId, payload); else await majorService.create(payload); alert.success('บันทึกข้อมูลสาขาวิชาสำเร็จ'); await back() } catch { alert.error('บันทึกข้อมูลสาขาวิชาไม่สำเร็จ') } finally { saving.value = false } }
</script>
<template>
    <section class="page">
        <header>
            <div>
                <h1>{{ majorId ? 'แก้ไขสาขาวิชา' : 'เพิ่มสาขาวิชา' }}</h1>
                <p>กำหนดข้อมูลสาขาภายใต้หลักสูตร</p>
            </div><button @click="back">กลับ</button>
        </header>
        <form class="card grid" @submit.prevent="save"><label>หลักสูตร<select v-model.number="form.curriculumId"
                    required>
                    <option :value="0">-- เลือกหลักสูตร --</option>
                    <option v-for="item in curriculums" :key="item.curriculumId" :value="item.curriculumId">
                        {{ item.curriculumNameTh }}</option>
                </select></label><label>กลุ่มแกน<select v-model.number="form.coreGroupType">
                    <option v-for="item in CORE_GROUP_TYPES" :key="item.value" :value="item.value">{{ item.label }}
                    </option>
                </select></label><label class="full">ชื่อสาขาภาษาไทย<input v-model="form.majorNameTh"
                    required /></label><label class="full">ชื่อสาขาภาษาอังกฤษ<input
                    v-model="form.majorNameEn" /></label><label>หน่วยกิตรวมขั้นต่ำ<input
                    v-model.number="form.minTotalCredits" type="number" min="0" /></label><label>ลำดับ<input
                    v-model.number="form.sortOrder" type="number" min="1" /></label><label>สถานะ<select
                    v-model="form.status">
                    <option>ACTIVE</option>
                    <option>INACTIVE</option>
                </select></label><label v-if="!majorId"><input v-model="form.addGeneralEducationGroups"
                    type="checkbox" /> เพิ่มหมวดศึกษาทั่วไป</label><label class="full">คำอธิบาย<textarea
                    v-model="form.description" rows="4" /></label><label class="full">แนวทางอาชีพ<textarea
                    v-model="form.careerDescription" rows="4" /></label>
            <footer class="full"><button type="button" @click="back">ยกเลิก</button><button class="primary"
                    :disabled="saving">{{ saving ? 'กำลังบันทึก...' : 'บันทึก' }}</button></footer>
        </form>
    </section>
</template>
<style
    scoped>
    .page {
        display: grid;
        gap: 18px;
        max-width: 980px
    }

    .page header,
    footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px
    }

    .page h1,
    .page p {
        margin: 0
    }

    .page p {
        color: #64748b
    }

    .card {
        padding: 24px;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        background: #fff
    }

    .grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px
    }

    .grid label {
        display: grid;
        gap: 6px;
        font-weight: 600
    }

    .full {
        grid-column: span 2
    }

    input,
    select,
    textarea {
        box-sizing: border-box;
        width: 100%;
        padding: 10px;
        border: 1px solid #cbd5e1;
        border-radius: 9px;
        font: inherit
    }

    button {
        padding: 9px 14px;
        border: 0;
        border-radius: 9px;
        cursor: pointer
    }

    .primary {
        background: #2563eb;
        color: #fff
    }

    @media(max-width:680px) {
        .grid {
            grid-template-columns: 1fr
        }

        .full {
            grid-column: auto
        }
    }
</style>
