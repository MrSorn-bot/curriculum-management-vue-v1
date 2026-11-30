import api from './api'
import type {
  ComponentType,
  CreateComponentTypeRequest,
  UpdateComponentTypeRequest,
  ComponentTypeQueryParams,
} from '@/models/component-type'
import type { PagedResult } from '@/models/common'

export const componentTypeService = {
  getAll(params?: ComponentTypeQueryParams) {
    return api.get<PagedResult<ComponentType>>('/ComponentTypes', {
      params,
    })
  },

  getById(id: number) {
    return api.get<ComponentType>(`/ComponentTypes/${id}`)
  },

  create(payload: CreateComponentTypeRequest) {
    return api.post<ComponentType>('/ComponentTypes', payload)
  },

  update(id: number, payload: UpdateComponentTypeRequest) {
    return api.put<void>(`/ComponentTypes/${id}`, payload)
  },

  remove(id: number) {
    return api.delete<void>(`/ComponentTypes/${id}`)
  },
}