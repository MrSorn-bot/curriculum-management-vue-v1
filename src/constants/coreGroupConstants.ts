export const CORE_GROUP_NAMES = [
  'กลุ่มวิชาแกนวิทยาศาสตร์ธรรมชาติ',
  'กลุ่มวิชาแกนวิทยาศาสตร์ประยุกต์',
  'ไม่มีกลุ่มวิชาแกน'
] as const

export type CoreGroupName = (typeof CORE_GROUP_NAMES)[number]