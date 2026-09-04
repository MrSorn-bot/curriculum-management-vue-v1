import type { BaseQueryParams } from './common'

export interface ComponentType {
  componentTypeId: number
  componentTypeNameTh: string
  sortOrder: number
}

export interface CreateComponentTypeRequest {
  componentTypeNameTh: string
  sortOrder: number
}

export type UpdateComponentTypeRequest = CreateComponentTypeRequest

export interface ComponentTypeQueryParams extends BaseQueryParams {}
