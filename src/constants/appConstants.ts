export const ENTITY_STATUSES = [
  { value: 'ACTIVE', label: 'ใช้งาน' },
  { value: 'INACTIVE', label: 'ไม่ใช้งาน' },
] as const

export const USER_ROLES = [
  { value: 'User', label: 'ผู้ใช้' },
  { value: 'Staff', label: 'เจ้าหน้าที่' },
  { value: 'Admin', label: 'ผู้ดูแลระบบ' },
] as const

export const COURSE_TYPES = [
  { value: 0, label: 'รายวิชาปกติ' },
  { value: 1, label: 'หลักสูตรระยะสั้น / รายวิชาระยะสั้น' },
] as const

export const LECTURER_ROLE_TYPES = [
  'อาจารย์ผู้รับผิดชอบหลักสูตร',
  'อาจารย์ประจำหลักสูตร',
  'อาจารย์ผู้สอน',
] as const

export const DEGREE_LEVELS = [
  { value: 'BACHELOR', label: 'ปริญญาตรี' },
  { value: 'MASTER', label: 'ปริญญาโท' },
  { value: 'DOCTORATE', label: 'ปริญญาเอก' },
] as const

export const degreeLevelLabel = (value: string | null | undefined) =>
  DEGREE_LEVELS.find((item) => item.value === value)?.label ?? value ?? '-'
