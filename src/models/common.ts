export type EntityStatus = 'ACTIVE' | 'INACTIVE'

export type DateOnlyString = string

export interface PagedResult<T> {
  pageIndex: number
  pageSize: number
  totalCount: number
  totalPages: number
  data: T[]
}

export interface BaseQueryParams {
  search?: string | null
  sort?: string | null
  pageIndex?: number
  pageSize?: number
}

export interface ApiValidationErrorResponse {
  type?: string
  title?: string
  status?: number
  errors?: Record<string, string[]>
  traceId?: string
}
