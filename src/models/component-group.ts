import type { BaseQueryParams } from './common'

export interface ComponentGroup {
  componentGroupId: number
  majorId: number
  majorNameTh: string
  coreGroupId: number
  coreGroupNameTh: string
  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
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
  coreGroupId?: number | null
  majorId?: number | null
  groupTypeId?: number | null
}
