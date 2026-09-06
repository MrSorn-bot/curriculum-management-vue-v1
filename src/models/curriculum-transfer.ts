import type { BaseQueryParams, EntityStatus } from './common'

export interface CurriculumTransfer {
  curriculumTransferId: number
  oldCurriculumId: number
  oldCurriculumCode: string
  newCurriculumId: number
  newCurriculumCode: string
  status: EntityStatus | string
}

export interface CreateCurriculumTransferRequest {
  oldCurriculumId: number
  newCurriculumId: number
  status: EntityStatus | string
}

export type UpdateCurriculumTransferRequest = CreateCurriculumTransferRequest

export interface CurriculumTransferQueryParams extends BaseQueryParams {
  oldCurriculumId?: number | null
  newCurriculumId?: number | null
  status?: EntityStatus | string | null
}
