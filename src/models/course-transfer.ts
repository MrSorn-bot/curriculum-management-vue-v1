import type { BaseQueryParams, EntityStatus } from './common'

export interface CourseTransfer {
  courseTransferId: number
  curriculumTransferId: number
  oldCourseId: number
  oldCourseCode: string
  newCourseId: number
  newCourseCode: string
  status: EntityStatus | string
}

export interface CreateCourseTransferRequest {
  curriculumTransferId: number
  oldCourseId: number
  newCourseId: number
  status: EntityStatus | string
}

export type UpdateCourseTransferRequest = CreateCourseTransferRequest

export interface CourseTransferQueryParams extends BaseQueryParams {
  curriculumTransferId?: number | null
  oldCourseId?: number | null
  newCourseId?: number | null
  status?: EntityStatus | string | null
}
