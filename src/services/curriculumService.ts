import api from './api'
import type {
  Curriculum,
  CreateCurriculumRequest,
  UpdateCurriculumRequest,
  CurriculumQueryParams,
} from '@/models/curriculum'
import type { PagedResult } from '@/models/common'

export const curriculumService = {
  getAll(params?: CurriculumQueryParams) {
    return api.get<PagedResult<Curriculum>>('/Curriculums', {
      params,
    })
  },

  getById(id: number) {
    return api.get<Curriculum>(`/Curriculums/${id}`)
  },

  create(payload: CreateCurriculumRequest) {
    return api.post<Curriculum>('/Curriculums', payload)
  },

  update(id: number, payload: UpdateCurriculumRequest) {
    return api.put<void>(`/Curriculums/${id}`, payload)
  },

  remove(id: number) {
    return api.delete<void>(`/Curriculums/${id}`)
  },
}