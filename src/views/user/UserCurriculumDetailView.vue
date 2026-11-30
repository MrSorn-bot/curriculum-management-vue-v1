<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import CurriculumPieChart from '@/components/CurriculumPieChart.vue'
import UserBreadcrumb from '@/components/UserBreadcrumb.vue'
import { getComponentColor } from '@/constants/componentColors'
import type { ComponentCourse } from '@/models/component-course'
import type { ComponentGroup } from '@/models/component-group'
import type { Curriculum } from '@/models/curriculum'
import type { Major } from '@/models/major'
import { componentCourseService } from '@/services/componentCourseService'
import { componentGroupService } from '@/services/componentGroupService'
import { curriculumService } from '@/services/curriculumService'
import { degreeLevelLabel } from '@/constants/appConstants'
import { majorService } from '@/services/majorService'
import { fetchAllPages } from '@/utils/fetchAllPages'
import './browse.css'

interface MajorStructure {
  loading: boolean
  error: string
  groups: ComponentGroup[]
  courses: Record<number, ComponentCourse[]>
}

interface CurriculumChartItem {
  name: string
  credits: number
  percentage: number
  color: string
}

const route = useRoute()
const router = useRouter()
const curriculum = ref<Curriculum | null>(null)
const majors = ref<Major[]>([])
const selectedMajorId = ref<number | null>(null)
const structures = reactive<Record<number, MajorStructure>>({})
const openComponents = reactive<Record<string, boolean>>({})
const openGroups = reactive<Record<string, boolean>>({})
const loading = ref(true)
const errorMessage = ref('')

const selectedMajor = computed(
  () => majors.value.find((major) => major.majorId === selectedMajorId.value) ?? null,
)

const currentStructure = computed(() =>
  selectedMajorId.value ? structures[selectedMajorId.value] : undefined,
)

const groupsByComponentType = (groups: ComponentGroup[]) => {
  const grouped = new Map<string, ComponentGroup[]>()
  groups.forEach((group) => {
    const list = grouped.get(group.componentTypeNameTh) ?? []
    list.push(group)
    grouped.set(group.componentTypeNameTh, list)
  })
  return [...grouped.entries()]
}

const chartItems = computed<CurriculumChartItem[]>(() => {
  const creditsByComponent = groupsByComponentType(currentStructure.value?.groups ?? [])
    .map(([name, componentGroups], index) => ({
      name,
      credits: componentGroups.reduce((sum, group) => sum + group.minCredits, 0),
      color: getComponentColor(index).accent,
    }))
    .filter((item) => item.credits > 0)
  const chartTotal = creditsByComponent.reduce((sum, item) => sum + item.credits, 0)
  if (chartTotal <= 0) return []
  return creditsByComponent.map((item) => ({
    ...item,
    percentage: (item.credits / chartTotal) * 100,
  }))
})

const componentKey = (componentName: string) => `${selectedMajorId.value}:${componentName}`
const toggleComponent = (componentName: string) => {
  const key = componentKey(componentName)
  openComponents[key] = !openComponents[key]
}

const groupKey = (groupId: number) => `${selectedMajorId.value}:${groupId}`
const toggleGroup = (groupId: number) => {
  const key = groupKey(groupId)
  openGroups[key] = !openGroups[key]
}

const componentStyle = (index: number) => {
  const color = getComponentColor(index)
  return {
    '--component-accent': color.accent,
    '--component-soft': color.soft,
    '--component-border': color.border,
  }
}

const componentPanelId = (index: number) => `component-${selectedMajorId.value}-${index}`
const groupPanelId = (groupId: number) => `group-${selectedMajorId.value}-${groupId}`

const totalCourseCredits = (items: ComponentCourse[]) =>
  items.reduce((sum, item) => sum + item.credit, 0)

const parsePositiveInteger = (value: unknown) => {
  const raw = Array.isArray(value) ? value[0] : value
  const number = Number(raw)
  return Number.isInteger(number) && number > 0 ? number : null
}

const includesName = (source: string | null | undefined, name: string | null | undefined) =>
  !!source && !!name && source.replaceAll(' ', '').includes(name.replaceAll(' ', ''))

const showMajorNameTh = computed(
  () =>
    selectedMajor.value &&
    !includesName(curriculum.value?.curriculumNameTh, selectedMajor.value.majorNameTh),
)

const showMajorNameEn = computed(
  () =>
    selectedMajor.value?.majorNameEn &&
    !includesName(curriculum.value?.curriculumNameEn, selectedMajor.value.majorNameEn),
)

const loadStructure = async (majorId: number) => {
  if (structures[majorId]) return

  const state: MajorStructure = { loading: true, error: '', groups: [], courses: {} }
  structures[majorId] = state
  try {
    state.groups = await fetchAllPages((pageIndex) =>
      componentGroupService.getAll({
        majorId,
        pageIndex,
        pageSize: 100,
        sortBy: 'sortOrder',
        sortDirection: 'asc',
      }),
    )

    await Promise.all(
      state.groups.map(async (group) => {
        state.courses[group.componentGroupId] = await fetchAllPages((pageIndex) =>
          componentCourseService.getAll({
            componentGroupId: group.componentGroupId,
            courseType: 0,
            pageIndex,
            pageSize: 100,
            sortBy: 'courseCode',
            sortDirection: 'asc',
          }),
        )
      }),
    )

    const firstComponent = groupsByComponentType(state.groups)[0]?.[0]
    if (firstComponent) openComponents[`${majorId}:${firstComponent}`] = true
  } catch {
    state.error = 'ไม่สามารถโหลดโครงสร้างหลักสูตรของสาขานี้ได้'
  } finally {
    state.loading = false
  }
}

const replaceMajorQuery = async (majorId: number) => {
  await router.replace({
    path: route.path,
    query: { ...route.query, majorId: String(majorId) },
  })
}

const handleMajorChange = async () => {
  if (!selectedMajorId.value) return
  const structurePromise = loadStructure(selectedMajorId.value)
  await replaceMajorQuery(selectedMajorId.value)
  await structurePromise
}

watch(
  () => route.query.majorId,
  (value) => {
    if (majors.value.length === 0) return
    const requestedId = parsePositiveInteger(value)
    const target = majors.value.find((major) => major.majorId === requestedId) ?? majors.value[0]
    if (!target || target.majorId === selectedMajorId.value) return
    selectedMajorId.value = target.majorId
    void loadStructure(target.majorId)
    if (requestedId !== target.majorId) void replaceMajorQuery(target.majorId)
  },
)

onMounted(async () => {
  const curriculumId = Number(route.params.id)
  if (!Number.isInteger(curriculumId) || curriculumId <= 0) {
    errorMessage.value = 'รหัสหลักสูตรไม่ถูกต้อง'
    loading.value = false
    return
  }

  try {
    const [curriculumResponse, majorItems] = await Promise.all([
      curriculumService.getById(curriculumId),
      fetchAllPages((pageIndex) => majorService.getAll({ curriculumId, pageIndex, pageSize: 100 })),
    ])
    curriculum.value = curriculumResponse.data
    majors.value = majorItems

    const requestedId = parsePositiveInteger(route.query.majorId)
    const initialMajor = majorItems.find((major) => major.majorId === requestedId) ?? majorItems[0]
    if (initialMajor) {
      selectedMajorId.value = initialMajor.majorId
      if (requestedId !== initialMajor.majorId) await replaceMajorQuery(initialMajor.majorId)
      await loadStructure(initialMajor.majorId)
    }
  } catch {
    errorMessage.value = 'ไม่สามารถโหลดรายละเอียดหลักสูตรได้'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="browse-page curriculum-detail-page w-full min-w-0 text-slate-900">
    <UserBreadcrumb
      :items="[
        { label: 'หน้าหลัก', to: '/browse' },
        { label: 'หลักสูตร', to: '/browse/curriculums' },
        { label: curriculum?.curriculumNameTh || 'รายละเอียดหลักสูตร' },
      ]"
    />

    <div v-if="loading" class="browse-card browse-state state-loading">กำลังโหลดข้อมูล...</div>
    <div v-else-if="errorMessage" class="browse-error">{{ errorMessage }}</div>
    <template v-else-if="curriculum">
      <header
        class="curriculum-hero grid items-start gap-8 border-b-2 border-blue-900 pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]"
      >
        <div class="hero-title min-w-0">
          <span class="curriculum-code text-base font-bold tracking-wide text-blue-700"
            >หลักสูตร {{ curriculum.curriculumCode }}</span
          >
          <h1>{{ curriculum.curriculumNameTh }}</h1>
          <h2 v-if="showMajorNameTh">สาขาวิชา{{ selectedMajor?.majorNameTh }}</h2>
          <p>{{ curriculum.curriculumNameEn || '-' }}</p>
          <p v-if="showMajorNameEn">{{ selectedMajor?.majorNameEn }}</p>
          <div class="hero-meta mt-4 flex flex-wrap items-center gap-3 text-slate-600">
            <span>พ.ศ. {{ curriculum.curriculumYear }}</span>
            <span class="browse-status" :class="{ inactive: curriculum.status !== 'ACTIVE' }">
              {{ curriculum.status === 'ACTIVE' ? 'ใช้งาน' : 'ไม่ใช้งาน' }}
            </span>
          </div>
        </div>

        <label v-if="majors.length" class="major-selector w-full lg:max-w-[340px]">
          <span>เลือกสาขาวิชา</span>
          <select v-model.number="selectedMajorId" @change="handleMajorChange">
            <option v-for="major in majors" :key="major.majorId" :value="major.majorId">
              {{ major.majorNameTh }}
            </option>
          </select>
        </label>
      </header>

      <div
        v-if="majors.length === 0"
        class="no-major rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-9 text-center text-slate-500"
      >
        ยังไม่มีข้อมูลสาขาวิชาในหลักสูตรนี้
      </div>

      <div
        v-else-if="selectedMajor"
        class="curriculum-columns grid gap-10 xl:grid-cols-[minmax(360px,.8fr)_minmax(620px,1.2fr)] xl:gap-14"
      >
        <div class="information-column min-w-0">
          <section class="detail-section first">
            <h2>ชื่อปริญญาและสาขาวิชา</h2>
            <dl class="information-list">
              <div>
                <dt>ชื่อหลักสูตรภาษาไทย</dt>
                <dd>{{ curriculum.curriculumNameTh }}</dd>
              </div>
              <div>
                <dt>ชื่อหลักสูตรภาษาอังกฤษ</dt>
                <dd>{{ curriculum.curriculumNameEn || '-' }}</dd>
              </div>
              <div>
                <dt>ระดับหลักสูตร</dt>
                <dd>{{ degreeLevelLabel(curriculum.degreeLevel) }}</dd>
              </div>
              <div>
                <dt>ชื่อปริญญาภาษาไทย</dt>
                <dd>
                  {{ curriculum.degreeNameTh || '-' }}
                  <span v-if="curriculum.degreeAbbrTh">({{ curriculum.degreeAbbrTh }})</span>
                </dd>
              </div>
              <div>
                <dt>ชื่อปริญญาภาษาอังกฤษ</dt>
                <dd>
                  {{ curriculum.degreeNameEn || '-' }}
                  <span v-if="curriculum.degreeAbbrEn">({{ curriculum.degreeAbbrEn }})</span>
                </dd>
              </div>
              <div>
                <dt>ชื่อสาขาภาษาไทย</dt>
                <dd>{{ selectedMajor.majorNameTh }}</dd>
              </div>
              <div>
                <dt>ชื่อสาขาภาษาอังกฤษ</dt>
                <dd>{{ selectedMajor.majorNameEn || '-' }}</dd>
              </div>
              <div>
                <dt>ปีหลักสูตร</dt>
                <dd>พ.ศ. {{ curriculum.curriculumYear }}</dd>
              </div>
              <div>
                <dt>ปีที่เริ่มใช้</dt>
                <dd>พ.ศ. {{ curriculum.startAcademicYear }}</dd>
              </div>
            </dl>
          </section>

          <section
            v-if="curriculum.description || selectedMajor.description"
            class="detail-section"
          >
            <h2>รายละเอียดหลักสูตรและสาขาวิชา</h2>
            <div v-if="curriculum.description" class="prose">
              <h3>รายละเอียดหลักสูตร</h3>
              <p>{{ curriculum.description }}</p>
            </div>
            <div v-if="selectedMajor.description" class="prose">
              <h3>รายละเอียดสาขาวิชา</h3>
              <p>{{ selectedMajor.description }}</p>
            </div>
          </section>

          <section v-if="selectedMajor.careerDescription" class="detail-section">
            <h2>อาชีพที่สามารถทำได้หลังสำเร็จการศึกษา</h2>
            <p class="career-text">{{ selectedMajor.careerDescription }}</p>
          </section>
        </div>

        <section class="structure-column min-w-0 py-9">
          <div class="structure-heading mb-5">
            <h2>โครงสร้างหลักสูตร</h2>
            <p>โครงสร้างหลักสูตรแบ่งเป็นหมวดวิชาและกลุ่มวิชาตามข้อมูลที่กำหนดในระบบ</p>
          </div>

          <div
            v-if="currentStructure?.loading"
            class="structure-state structure-loading rounded-xl border border-blue-200 bg-blue-50 px-5 py-9 text-center text-blue-700"
          >
            กำลังโหลดโครงสร้างหลักสูตร...
          </div>
          <div v-else-if="currentStructure?.error" class="browse-error">
            {{ currentStructure.error }}
          </div>
          <template v-else>
            <div
              v-if="!currentStructure || currentStructure.groups.length === 0"
              class="structure-state rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-9 text-center text-slate-500"
            >
              ยังไม่มีข้อมูลโครงสร้างหลักสูตร
            </div>
            <CurriculumPieChart v-else-if="chartItems.length" :items="chartItems" />
            <div
              v-else
              class="chart-empty rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-9 text-center text-slate-500"
            >
              ยังไม่มีข้อมูลหน่วยกิตขั้นต่ำสำหรับแสดงกราฟ
            </div>

            <div
              class="official-credits my-6 flex flex-wrap items-end justify-between gap-4 border-y border-slate-200 py-4 text-slate-600"
            >
              <span>จำนวนหน่วยกิตขั้นต่ำตลอดหลักสูตร</span>
              <strong
                >{{ selectedMajor.minTotalCredits ?? '-'
                }}<small v-if="typeof selectedMajor.minTotalCredits === 'number'">
                  หน่วยกิต</small
                ></strong
              >
            </div>

            <div
              v-if="currentStructure && currentStructure.groups.length"
              class="structure-accordion mt-7 grid gap-3"
            >
              <section
                v-for="([componentName, groups], componentIndex) in groupsByComponentType(
                  currentStructure.groups,
                )"
                :key="componentName"
                class="component-block overflow-hidden rounded-xl border bg-white shadow-sm"
                :style="componentStyle(componentIndex)"
              >
                <button
                  class="component-toggle flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left font-semibold transition-colors"
                  type="button"
                  :aria-expanded="!!openComponents[componentKey(componentName)]"
                  :aria-controls="componentPanelId(componentIndex)"
                  @click="toggleComponent(componentName)"
                >
                  <span
                    ><b>{{ openComponents[componentKey(componentName)] ? '▾' : '▸' }}</b
                    ><strong>{{ componentName }}</strong></span
                  >
                  <small>{{ groups.length }} กลุ่มวิชา</small>
                </button>

                <div
                  v-if="openComponents[componentKey(componentName)]"
                  :id="componentPanelId(componentIndex)"
                  class="component-content grid gap-3 p-3.5"
                >
                  <article
                    v-for="group in groups"
                    :key="group.componentGroupId"
                    class="group-block min-w-0"
                  >
                    <button
                      class="group-toggle flex w-full items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 text-left transition hover:bg-slate-50"
                      type="button"
                      :aria-expanded="!!openGroups[groupKey(group.componentGroupId)]"
                      :aria-controls="groupPanelId(group.componentGroupId)"
                      @click="toggleGroup(group.componentGroupId)"
                    >
                      <span class="group-title flex items-start gap-2">
                        <b>{{ openGroups[groupKey(group.componentGroupId)] ? '▾' : '▸' }}</b>
                        <span
                          ><strong>{{ group.groupTypeNameTh }}</strong>
                          <small>ขั้นต่ำ {{ group.minCredits }} หน่วยกิต</small></span
                        >
                      </span>
                      <span
                        class="group-metrics flex flex-wrap justify-end gap-2 text-sm text-slate-500"
                      >
                        <span
                          >{{
                            (currentStructure.courses[group.componentGroupId] || []).length
                          }}
                          รายวิชา</span
                        >
                        <span
                          >รวม
                          {{
                            totalCourseCredits(
                              currentStructure.courses[group.componentGroupId] || [],
                            )
                          }}
                          หน่วยกิต</span
                        >
                      </span>
                    </button>

                    <div
                      v-if="openGroups[groupKey(group.componentGroupId)]"
                      :id="groupPanelId(group.componentGroupId)"
                      class="group-panel mt-2"
                    >
                      <div class="browse-table-card">
                        <table class="browse-table course-table">
                          <thead>
                            <tr>
                              <th>รหัสรายวิชา</th>
                              <th>ชื่อรายวิชา</th>
                              <th>ปีรายวิชา</th>
                              <th>หน่วยกิต</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr
                              v-if="
                                (currentStructure.courses[group.componentGroupId] || []).length ===
                                0
                              "
                            >
                              <td class="browse-state" colspan="5">ยังไม่มีรายวิชาในกลุ่ม</td>
                            </tr>
                            <tr
                              v-for="item in currentStructure.courses[group.componentGroupId] || []"
                              :key="item.courseId"
                            >
                              <td>{{ item.courseCode || '-' }}</td>
                              <td>
                                <RouterLink
                                  class="course-link font-semibold text-blue-700 hover:text-blue-800"
                                  :to="{
                                    path: `/browse/courses/${item.courseId}`,
                                    query: {
                                      fromCurriculumId: curriculum.curriculumId,
                                      fromMajorId: selectedMajorId,
                                    },
                                  }"
                                >
                                  {{ item.courseNameTh }}</RouterLink
                                >
                                <div class="browse-muted">{{ item.courseNameEn || '-' }}</div>
                              </td>
                              <td>{{ item.courseYear || '-' }}</td>
                              <td>{{ item.credit }}</td>
                              <td>
                                <RouterLink
                                  class="detail-link inline-flex rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700"
                                  :to="{
                                    path: `/browse/courses/${item.courseId}`,
                                    query: {
                                      fromCurriculumId: curriculum.curriculumId,
                                      fromMajorId: selectedMajorId,
                                    },
                                  }"
                                >
                                  ดูรายละเอียด</RouterLink
                                >
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </article>
                </div>
              </section>
            </div>
          </template>
        </section>
      </div>
    </template>
  </section>
</template>

<style scoped>
.curriculum-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 340px);
  align-items: start;
  gap: 32px;
  padding: 8px 0 32px;
  border-bottom: 2px solid #173b6c;
}

.curriculum-detail-page {
  max-width: 1680px;
}

.hero-title {
  min-width: 0;
}

.curriculum-code {
  color: #1d4ed8;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.hero-title h1 {
  margin: 8px 0 0;
  color: #102f57;
  font-size: clamp(27px, 3.5vw, 40px);
  line-height: 1.3;
}

.hero-title h2 {
  margin: 4px 0 0;
  color: #173b6c;
  font-size: clamp(20px, 2.5vw, 28px);
  font-weight: 600;
}

.hero-title p {
  margin: 7px 0 0;
  color: #64748b;
  font-size: 17px;
}

.hero-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 18px;
  color: #475569;
}

.major-selector {
  width: min(100%, 340px);
  flex: 0 0 340px;
}

.major-selector span {
  display: block;
  margin-bottom: 7px;
  color: #475569;
  font-size: 16px;
  font-weight: 700;
}

.major-selector select {
  width: 100%;
  padding: 11px 38px 11px 12px;
  border: 1px solid #94a3b8;
  border-radius: 8px;
  background: white;
  color: #0f172a;
  font: inherit;
}

.no-major,
.structure-state,
.chart-empty {
  padding: 34px 20px;
  border: 1px dashed var(--color-border);
  border-radius: 12px;
  background: var(--color-slate-soft);
  color: var(--color-slate);
  text-align: center;
}

.structure-loading {
  border-color: var(--color-primary-border);
  background: var(--color-primary-soft);
  color: var(--color-primary);
}

.curriculum-columns {
  display: grid;
  grid-template-columns: minmax(360px, 0.8fr) minmax(620px, 1.2fr);
  gap: clamp(36px, 3vw, 56px);
}

.information-column {
  min-width: 0;
}

.structure-column {
  min-width: 0;
  padding: 36px 0 48px;
}

.detail-section {
  padding: 30px 0;
  border-top: 1px solid #dbe3ee;
}

.detail-section.first {
  border-top: 0;
}

.detail-section h2,
.structure-heading h2 {
  margin: 0 0 18px;
  color: #173b6c;
  font-size: 22px;
}

.information-list {
  margin: 0;
}

.information-list > div {
  padding: 11px 0;
  border-bottom: 1px solid #eef2f7;
}

.information-list dt {
  margin-bottom: 4px;
  color: #64748b;
  font-size: 16px;
}

.information-list dd {
  margin: 0;
  color: #1e293b;
  line-height: 1.6;
}

.prose + .prose {
  margin-top: 22px;
}

.prose h3 {
  margin: 0 0 7px;
  font-size: 15px;
}

.prose p,
.career-text {
  max-width: 75ch;
  margin: 0;
  color: #475569;
  line-height: 1.8;
  white-space: pre-line;
}

.structure-heading p {
  margin: -8px 0 20px;
  color: #64748b;
  line-height: 1.65;
}

.official-credits {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  margin: 24px 0;
  padding: 15px 0;
  border-top: 1px solid #dbe3ee;
  border-bottom: 1px solid #dbe3ee;
  color: #475569;
}

.official-credits strong {
  color: #173b6c;
  font-size: 28px;
  white-space: nowrap;
}

.official-credits small {
  font-size: 15px;
}

.structure-accordion {
  margin-top: 28px;
}

.component-block {
  margin-top: 12px;
  overflow: hidden;
  border: 1px solid var(--component-border);
  border-left: 4px solid var(--component-accent);
  border-radius: 10px;
  background: var(--color-surface);
}

.component-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 15px 16px;
  border: 0;
  background: linear-gradient(90deg, var(--component-soft), var(--color-surface));
  color: var(--color-primary-dark);
  cursor: pointer;
  text-align: left;
  transition: var(--transition-color);
}

.component-toggle:hover {
  background: var(--component-soft);
}

.component-toggle span {
  display: flex;
  align-items: center;
  gap: 9px;
}

.component-toggle b {
  color: var(--component-accent);
}

.component-toggle small {
  color: #64748b;
}

.component-content {
  display: grid;
  gap: 10px;
  padding: 14px;
  background: color-mix(in srgb, var(--component-soft) 35%, white);
}

.group-block {
  min-width: 0;
}

.group-toggle {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 14px;
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--component-accent);
  border-radius: 9px;
  background: var(--color-surface);
  color: #1e293b;
  cursor: pointer;
  text-align: left;
  transition: var(--transition-color);
}

.group-toggle:hover {
  border-color: var(--component-border);
  background: var(--component-soft);
}

.group-title {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
}

.group-title b {
  color: var(--component-accent);
}

.group-title > span,
.group-metrics {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.group-title small,
.group-metrics {
  color: var(--color-slate);
  font-size: 13px;
}

.group-metrics {
  flex: 0 0 auto;
  align-items: flex-end;
}

.group-panel {
  padding-top: 10px;
}

.course-table {
  min-width: 720px;
}

.course-link,
.detail-link {
  color: #1d4ed8;
  font-weight: 700;
  text-decoration: none;
}

.detail-link {
  font-size: 16px;
  white-space: nowrap;
}

@media (max-width: 1279px) {
  .curriculum-columns {
    grid-template-columns: 1fr;
  }

  .information-column {
    padding-right: 0;
  }

  .structure-column {
    padding-left: 0;
    border-top: 2px solid #173b6c;
  }
}

@media (max-width: 767px) {
  .curriculum-hero {
    grid-template-columns: 1fr;
    gap: 24px;
  }

  .major-selector {
    width: 100%;
    flex-basis: auto;
  }

  .official-credits,
  .group-toggle {
    align-items: flex-start;
    flex-direction: column;
  }

  .group-metrics {
    align-items: flex-start;
    padding-left: 22px;
  }
}
</style>
