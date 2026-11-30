import type { BaseQueryParams, EntityStatus } from './common'

export interface Major {
  majorId: number
  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
  curriculumYear?: number | null
  majorNameTh: string
  majorNameEn: string | null
  description: string | null
  careerDescription: string | null
  minTotalCredits: number
  status: EntityStatus | string
  sortOrder: number
}

export interface CreateMajorRequest {
  curriculumId: number
  majorNameTh: string
  majorNameEn?: string | null
  description?: string | null
  careerDescription?: string | null
  minTotalCredits: number
  status: EntityStatus | string
  sortOrder: number
}

export type UpdateMajorRequest = CreateMajorRequest

export interface MajorQueryParams extends BaseQueryParams {
  curriculumId?: number | null
  status?: EntityStatus | string | null
}
