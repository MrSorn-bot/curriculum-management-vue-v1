import type { BaseQueryParams } from './common'

export interface CurriculumComponent {
  componentId: number
  majorId: number
  majorNameTh: string
  coreGroupId: number
  coreGroupNameTh: string
  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
  componentTypeId: number
  componentTypeNameTh: string
  minCredits: number
  sortOrder: number
}

export interface CreateCurriculumComponentRequest {
  majorId: number
  componentTypeId: number
  minCredits: number
  sortOrder: number
}

export type UpdateCurriculumComponentRequest = CreateCurriculumComponentRequest

export interface CurriculumComponentQueryParams extends BaseQueryParams {
  curriculumId?: number | null
  coreGroupId?: number | null
  majorId?: number | null
  componentTypeId?: number | null
}
