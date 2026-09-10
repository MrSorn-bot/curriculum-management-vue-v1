import type { BaseQueryParams, EntityStatus } from './common'

export interface CurriculumTransfer {
  curriculumTransferId: number
  oldMajorId: number
  oldMajorNameTh: string
  newMajorId: number
  newMajorNameTh: string
  status: EntityStatus | string
}

export interface CreateCurriculumTransferRequest {
  oldMajorId: number
  newMajorId: number
  status: EntityStatus | string
}

export type UpdateCurriculumTransferRequest = CreateCurriculumTransferRequest

export interface CurriculumTransferQueryParams extends BaseQueryParams {
  oldMajorId?: number | null
  newMajorId?: number | null
  status?: EntityStatus | string | null
}
