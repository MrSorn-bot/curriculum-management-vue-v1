import type { BaseQueryParams, DateOnlyString } from './common'

export interface LecturerMajorRole {
  lecturerMajorRoleId: number
  lecturerId: number
  lecturerNameTh: string
  lecturerNameEn: string | null
  majorId: number
  majorNameTh: string
  majorNameEn: string | null
  coreGroupId: number
  coreGroupNameTh: string
  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
  roleType: string
  startDate: DateOnlyString
  endDate: DateOnlyString | null
  remark: string | null
  sortOrder: number
}

export interface CreateLecturerMajorRoleRequest {
  lecturerId: number
  majorId: number
  roleType: string
  startDate: DateOnlyString
  endDate?: DateOnlyString | null
  remark?: string | null
  sortOrder: number
}

export type UpdateLecturerMajorRoleRequest = CreateLecturerMajorRoleRequest

export interface LecturerMajorRoleQueryParams extends BaseQueryParams {
  lecturerId?: number | null
  majorId?: number | null
  coreGroupId?: number | null
  curriculumId?: number | null
  roleType?: string | null
  activeOn?: DateOnlyString | null
}
