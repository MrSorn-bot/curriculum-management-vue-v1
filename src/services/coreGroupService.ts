import api from './api'
import type {
  CoreGroup,
  CreateCoreGroupRequest,
  UpdateCoreGroupRequest,
  CoreGroupQueryParams,
} from '@/models/core-group'
import type { PagedResult } from '@/models/common'

export const coreGroupService = {
  getAll(params?: CoreGroupQueryParams) {
    return api.get<PagedResult<CoreGroup>>('/CoreGroups', {
      params,
    })
  },

  getById(id: number) {
    return api.get<CoreGroup>(`/CoreGroups/${id}`)
  },

  create(payload: CreateCoreGroupRequest) {
    return api.post<CoreGroup>('/CoreGroups', payload)
  },

  update(id: number, payload: UpdateCoreGroupRequest) {
    return api.put<void>(`/CoreGroups/${id}`, payload)
  },

  remove(id: number) {
    return api.delete<void>(`/CoreGroups/${id}`)
  },
}