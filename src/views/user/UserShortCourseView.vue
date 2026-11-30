<script setup lang="ts">
import UserCourseView from './UserCourseView.vue'
</script>

<template>
  <UserCourseView
    :course-type="1"
    title="หลักสูตรระยะสั้น"
    description="ค้นหา ดูรายละเอียดหลักสูตร และรายวิชาที่สามารถเทียบหน่วยกิตได้"
    detail-base="/browse/short-courses"
  />
</template>
