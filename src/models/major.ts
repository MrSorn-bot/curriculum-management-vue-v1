import type { BaseQueryParams, EntityStatus } from './common'

export interface Major {
  majorId: number
  coreGroupId: number
  coreGroupNameTh: string
  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
  majorNameTh: string
  majorNameEn: string | null
  description: string | null
  careerDescription: string | null
  minTotalCredits: number
  status: EntityStatus | string
  sortOrder: number
  
}

export interface CreateMajorRequest {
  coreGroupId: number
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
  coreGroupId?: number | null
  status?: EntityStatus | string | null
}
