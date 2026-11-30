import api from './api'
import type {
  Course,
  CreateCourseRequest,
  UpdateCourseRequest,
  CourseQueryParams,
} from '@/models/course'
import type { PagedResult } from '@/models/common'

export const courseService = {
  getAll(params?: CourseQueryParams) {
    return api.get<PagedResult<Course>>('/Courses', {
      params,
    })
  },

  getById(id: number) {
    return api.get<Course>(`/Courses/${id}`)
  },

  create(payload: CreateCourseRequest) {
    return api.post<Course>('/Courses', payload)
  },

  update(id: number, payload: UpdateCourseRequest) {
    return api.put<void>(`/Courses/${id}`, payload)
  },

  remove(id: number) {
    return api.delete<void>(`/Courses/${id}`)
  },
}