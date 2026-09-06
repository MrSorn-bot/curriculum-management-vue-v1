import type { BaseQueryParams, EntityStatus } from './common'

export interface ShortCourseTransfer {
  shortCourseTransferId: number
  sourceCourseId: number
  sourceCourseCode: string
  componentGroupId: number
  targetCourseId: number
  targetCourseCode: string
  transferCredits: number
  status: EntityStatus | string
}

export interface CreateShortCourseTransferRequest {
  sourceCourseId: number
  componentGroupId: number
  targetCourseId: number
  transferCredits: number
  status: EntityStatus | string
}

export type UpdateShortCourseTransferRequest = CreateShortCourseTransferRequest

export interface ShortCourseTransferQueryParams extends BaseQueryParams {
  sourceCourseId?: number | null
  componentGroupId?: number | null
  targetCourseId?: number | null
  status?: EntityStatus | string | null
}
