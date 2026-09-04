import type { BaseQueryParams } from './common'

export interface ComponentGroup {
  componentGroupId: number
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
  groupTypeId: number
  groupTypeNameTh: string
  minCredits: number
  sortOrder: number
}

export interface CreateComponentGroupRequest {
  componentId: number
  groupTypeId: number
  minCredits: number
  sortOrder: number
}

export type UpdateComponentGroupRequest = CreateComponentGroupRequest

export interface ComponentGroupQueryParams extends BaseQueryParams {
  curriculumId?: number | null
  coreGroupId?: number | null
  majorId?: number | null
  componentTypeId?: number | null
  componentId?: number | null
  groupTypeId?: number | null
}
