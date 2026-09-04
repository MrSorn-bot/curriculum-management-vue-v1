import api from './api'
import type {
  ComponentGroup,
  CreateComponentGroupRequest,
  UpdateComponentGroupRequest,
  ComponentGroupQueryParams,
} from '@/models/component-group'
import type { PagedResult } from '@/models/common'

export const componentGroupService = {
  getAll(params?: ComponentGroupQueryParams) {
    return api.get<PagedResult<ComponentGroup>>('/ComponentGroups', {
      params,
    })
  },

  getById(id: number) {
    return api.get<ComponentGroup>(`/ComponentGroups/${id}`)
  },

  create(payload: CreateComponentGroupRequest) {
    return api.post<ComponentGroup>('/ComponentGroups', payload)
  },

  update(id: number, payload: UpdateComponentGroupRequest) {
    return api.put<void>(`/ComponentGroups/${id}`, payload)
  },

  remove(id: number) {
    return api.delete<void>(`/ComponentGroups/${id}`)
  },
}