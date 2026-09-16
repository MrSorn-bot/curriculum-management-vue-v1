import type { BaseQueryParams } from './common'

export interface CourseCodeRequest {
  courseCodeRequestId: number
  courseId: number
  courseCode?: string
  courseNameTh?: string
  requesterUnit: string | null
  requestDate: string | null
  sourceDetail: string | null
  status: string
  remark: string | null
}

export interface CreateCourseCodeRequestRequest {
  courseId: number
  requesterUnit: string
  requestDate: string | null
  sourceDetail: string | null
  remark: string | null
}

export type UpdateCourseCodeRequestRequest = CreateCourseCodeRequestRequest

export interface CourseCodeRequestQueryParams extends BaseQueryParams {
  courseId?: number | null
  status?: string | null
}
