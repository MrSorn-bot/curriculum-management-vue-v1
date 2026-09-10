import type { BaseQueryParams } from './common'

export interface ComponentGroup {
  componentGroupId: number
  majorId: number
  majorNameTh: string
  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
  coreGroupType: number
  componentTypeId: number
  componentTypeNameTh: string
  groupTypeId: number
  groupTypeNameTh: string
  minCredits: number
  sortOrder: number
}

export interface CreateComponentGroupRequest {
  majorId: number
  groupTypeId: number
  minCredits: number
  sortOrder: number
}

export type UpdateComponentGroupRequest = CreateComponentGroupRequest

export interface ComponentGroupQueryParams extends BaseQueryParams {
  curriculumId?: number | null
  coreGroupType?: number | null
  majorId?: number | null
  componentTypeId?: number | null
  groupTypeId?: number | null
  sortBy?: 'sortOrder' | 'groupTypeNameTh' | 'componentTypeNameTh' | 'minCredits' | null
  sortDirection?: 'asc' | 'desc' | null
}
