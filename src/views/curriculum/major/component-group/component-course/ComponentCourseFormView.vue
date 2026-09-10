<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { componentGroupService } from '@/services/componentGroupService'
import { componentCourseService } from '@/services/componentCourseService'
import { courseService } from '@/services/courseService'
import { useAppAlert } from '@/composables/useAppAlert'
import type { ComponentGroup } from '@/models/component-group'
import type { Course } from '@/models/course'
const route=useRoute(),router=useRouter(),alert=useAppAlert();const groupId=Number(route.query.componentGroupId)||Number(route.params.componentGroupId)||0;const group=ref<ComponentGroup|null>(null),courses=ref<Course[]>([]),selected=ref<number[]>([]),search=ref(''),saving=ref(false)
const visible=computed(()=>courses.value.filter(c=>c.courseType===0&&`${c.courseCode??''} ${c.courseNameTh} ${c.courseNameEn??''}`.toLowerCase().includes(search.value.toLowerCase())))
const back=()=>router.push(groupId?`/component-groups/${groupId}/courses`:'/component-courses')
onMounted(async()=>{if(!groupId){alert.error('ไม่พบกลุ่มวิชาที่ต้องการ');await back();return}try{const [g,c]=await Promise.all([componentGroupService.getById(groupId),courseService.getAll({courseType:0,pageIndex:1,pageSize:500})]);group.value=g.data;courses.value=c.data.data}catch{alert.error('ไม่สามารถโหลดข้อมูลสำหรับเพิ่มรายวิชาได้')}})
const save=async()=>{if(!selected.value.length){alert.error('กรุณาเลือกรายวิชาอย่างน้อย 1 รายการ');return}saving.value=true;let added=0;try{for(const courseId of selected.value){await componentCourseService.create({componentGroupId:groupId,courseId});added++}alert.success(`เพิ่มรายวิชาสำเร็จ ${added} รายการ`);await back()}catch{alert.error(`เพิ่มได้ ${added} รายการ; รายการที่เหลือไม่ผ่านเงื่อนไขหรือซ้ำในกลุ่ม`)}finally{saving.value=false}}
</script>
<template><section class="page"><header><div><h1>เพิ่มรายวิชาในโครงสร้าง</h1><p v-if="group">{{group.majorNameTh}} / {{group.groupTypeNameTh}} · กำหนด {{group.minCredits}} หน่วยกิต</p></div><button @click="back">กลับ</button></header><div class="card"><input v-model="search" placeholder="ค้นหารหัสหรือชื่อรายวิชา"/><p>เลือกได้เฉพาะรายวิชาปกติ</p><label v-for="course in visible" :key="course.courseId" class="row"><input v-model="selected" type="checkbox" :value="course.courseId"/><span><strong>{{course.courseCode||'#'+course.courseId}} - {{course.courseNameTh}}</strong><small>{{course.credit}} หน่วยกิต</small></span></label><p v-if="!visible.length">ไม่พบรายวิชา</p><footer><button @click="selected=[]">ล้างที่เลือก</button><button class="primary" :disabled="saving" @click="save">{{saving?'กำลังบันทึก...':`บันทึก ${selected.length} รายการ`}}</button></footer></div></section></template>
<style scoped>.page{display:grid;gap:18px;max-width:980px}.page header,footer{display:flex;justify-content:space-between;align-items:center;gap:12px}.page h1,.page p{margin:0}.page p,small{color:#64748b}.card{display:grid;gap:12px;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#fff}input{padding:10px;border:1px solid #cbd5e1;border-radius:9px;font:inherit}.row{display:flex;gap:12px;padding:12px;border:1px solid #e2e8f0;border-radius:10px;cursor:pointer}.row input{width:auto}.row span{display:grid;gap:4px}button{padding:9px 14px;border:0;border-radius:9px;cursor:pointer}.primary{background:#2563eb;color:#fff}</style>
