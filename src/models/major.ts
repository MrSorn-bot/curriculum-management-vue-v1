import type { BaseQueryParams, EntityStatus } from './common'

export interface Major {
  majorId: number
  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
  coreGroupType: number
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
  coreGroupType: number
  majorNameTh: string
  majorNameEn?: string | null
  description?: string | null
  careerDescription?: string | null
  minTotalCredits: number
  status: EntityStatus | string
  sortOrder: number
  addGeneralEducationGroups?: boolean
}

export type UpdateMajorRequest = CreateMajorRequest

export interface MajorQueryParams extends BaseQueryParams {
  curriculumId?: number | null
  coreGroupType?: number | null
  status?: EntityStatus | string | null
}
