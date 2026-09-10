import api from './api'
import type { PagedResult } from '@/models/common'
import type {
  CourseCodeRequest,
  CourseCodeRequestQueryParams,
  CreateCourseCodeRequestRequest,
  UpdateCourseCodeRequestRequest,
} from '@/models/course-code-request'

export const courseCodeRequestService = {
  getAll(params?: CourseCodeRequestQueryParams) {
    return api.get<PagedResult<CourseCodeRequest>>('/CourseCodeRequests', { params })
  },
  getById(id: number) {
    return api.get<CourseCodeRequest>(`/CourseCodeRequests/${id}`)
  },
  create(payload: CreateCourseCodeRequestRequest) {
    return api.post<CourseCodeRequest>('/CourseCodeRequests', payload)
  },
  update(id: number, payload: UpdateCourseCodeRequestRequest) {
    return api.put<CourseCodeRequest>(`/CourseCodeRequests/${id}`, payload)
  },
  remove(id: number) {
    return api.delete<void>(`/CourseCodeRequests/${id}`)
  },
}
