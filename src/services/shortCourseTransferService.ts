import api from './api'
import type { PagedResult } from '@/models/common'
import type { ShortCourseTransfer, CreateShortCourseTransferRequest, UpdateShortCourseTransferRequest, ShortCourseTransferQueryParams } from '@/models/short-course-transfer'

export const shortCourseTransferService = {
  getAll: (params?: ShortCourseTransferQueryParams) => api.get<PagedResult<ShortCourseTransfer>>('/ShortCourseTransfers', { params }),
  getById: (id: number) => api.get<ShortCourseTransfer>(`/ShortCourseTransfers/${id}`),
  create: (payload: CreateShortCourseTransferRequest) => api.post<ShortCourseTransfer>('/ShortCourseTransfers', payload),
  update: (id: number, payload: UpdateShortCourseTransferRequest) => api.put<ShortCourseTransfer>(`/ShortCourseTransfers/${id}`, payload),
  remove: (id: number) => api.delete<void>(`/ShortCourseTransfers/${id}`),
}
