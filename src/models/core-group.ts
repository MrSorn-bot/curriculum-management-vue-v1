import type { BaseQueryParams, EntityStatus } from './common'

export interface CoreGroup {
  coreGroupId: number
  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
  coreGroupNameTh: string
  coreGroupNameEn: string | null
  description: string | null
  sortOrder: number
  status: EntityStatus | string
}

export interface CreateCoreGroupRequest {
  curriculumId: number
  coreGroupNameTh: string
  coreGroupNameEn?: string | null
  description?: string | null
  sortOrder: number
  status: EntityStatus | string
}

export type UpdateCoreGroupRequest = CreateCoreGroupRequest

export interface CoreGroupQueryParams extends BaseQueryParams {
  curriculumId?: number | null
  status?: EntityStatus | string | null
}
