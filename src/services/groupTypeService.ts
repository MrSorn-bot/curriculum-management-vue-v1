import api from './api'
import type {
  GroupType,
  CreateGroupTypeRequest,
  UpdateGroupTypeRequest,
  GroupTypeQueryParams,
} from '@/models/group-type'
import type { PagedResult } from '@/models/common'

export const groupTypeService = {
  getAll(params?: GroupTypeQueryParams) {
    return api.get<PagedResult<GroupType>>('/GroupTypes', {
      params,
    })
  },

  getById(id: number) {
    return api.get<GroupType>(`/GroupTypes/${id}`)
  },

  create(payload: CreateGroupTypeRequest) {
    return api.post<GroupType>('/GroupTypes', payload)
  },

  update(id: number, payload: UpdateGroupTypeRequest) {
    return api.put<void>(`/GroupTypes/${id}`, payload)
  },

  remove(id: number) {
    return api.delete<void>(`/GroupTypes/${id}`)
  },
}