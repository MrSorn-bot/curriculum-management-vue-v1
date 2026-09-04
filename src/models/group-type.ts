export interface GroupType {
  groupTypeId: number
  componentTypeId: number
  componentTypeNameTh: string
  groupTypeNameTh: string
  sortOrder: number
}

export interface CreateGroupTypeRequest {
  componentTypeId: number
  groupTypeNameTh: string
  sortOrder: number
}

export interface UpdateGroupTypeRequest {
  componentTypeId: number
  groupTypeNameTh: string
  sortOrder: number
}

export interface GroupTypeQueryParams {
  search?: string | null
  sort?: string | null
  pageIndex?: number
  pageSize?: number
  componentTypeId?: number | null
}