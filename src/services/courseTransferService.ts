import api from './api'
import type { PagedResult } from '@/models/common'
import type { CourseTransfer, CreateCourseTransferRequest, UpdateCourseTransferRequest, CourseTransferQueryParams } from '@/models/course-transfer'

export const courseTransferService = {
  getAll: (params?: CourseTransferQueryParams) => api.get<PagedResult<CourseTransfer>>('/CourseTransfers', { params }),
  getById: (id: number) => api.get<CourseTransfer>(`/CourseTransfers/${id}`),
  create: (payload: CreateCourseTransferRequest) => api.post<CourseTransfer>('/CourseTransfers', payload),
  update: (id: number, payload: UpdateCourseTransferRequest) => api.put<CourseTransfer>(`/CourseTransfers/${id}`, payload),
  remove: (id: number) => api.delete<void>(`/CourseTransfers/${id}`),
}
