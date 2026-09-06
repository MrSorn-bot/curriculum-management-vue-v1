import type { BaseQueryParams, EntityStatus } from './common'

export interface CoreGroup {
  coreGroupId: number
  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
  coreGroupNameTh: string
  description: string | null
  sortOrder: number
  status: EntityStatus | string
}

export interface CreateCoreGroupRequest {
  curriculumId: number
  coreGroupNameTh: string
  description?: string | null
  sortOrder: number
  status: EntityStatus | string
}

export type UpdateCoreGroupRequest = CreateCoreGroupRequest

export interface CoreGroupQueryParams extends BaseQueryParams {
  curriculumId?: number | null
  status?: EntityStatus | string | null
}
