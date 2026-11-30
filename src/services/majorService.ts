import api from './api'
import type {
  Major,
  CreateMajorRequest,
  UpdateMajorRequest,
  MajorQueryParams,
} from '@/models/major'
import type { PagedResult } from '@/models/common'

export const majorService = {
  getAll(params?: MajorQueryParams) {
    return api.get<PagedResult<Major>>('/Majors', {
      params,
    })
  },

  getById(id: number) {
    return api.get<Major>(`/Majors/${id}`)
  },

  create(payload: CreateMajorRequest) {
    return api.post<Major>('/Majors', payload)
  },

  update(id: number, payload: UpdateMajorRequest) {
    return api.put<void>(`/Majors/${id}`, payload)
  },

  remove(id: number) {
    return api.delete<void>(`/Majors/${id}`)
  },
}