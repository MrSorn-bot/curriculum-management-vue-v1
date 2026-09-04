import api from './api'
import type {
  CurriculumComponent,
  CreateCurriculumComponentRequest,
  UpdateCurriculumComponentRequest,
  CurriculumComponentQueryParams,
} from '@/models/curriculum-component'
import type { PagedResult } from '@/models/common'

export const curriculumComponentService = {
  getAll(params?: CurriculumComponentQueryParams) {
    return api.get<PagedResult<CurriculumComponent>>('/CurriculumComponents', {
      params,
    })
  },

  getById(id: number) {
    return api.get<CurriculumComponent>(`/CurriculumComponents/${id}`)
  },

  create(payload: CreateCurriculumComponentRequest) {
    return api.post<CurriculumComponent>('/CurriculumComponents', payload)
  },

  update(id: number, payload: UpdateCurriculumComponentRequest) {
    return api.put<void>(`/CurriculumComponents/${id}`, payload)
  },

  remove(id: number) {
    return api.delete<void>(`/CurriculumComponents/${id}`)
  },
}