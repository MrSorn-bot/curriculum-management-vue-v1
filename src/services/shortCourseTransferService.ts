import api from './api'
import type { PagedResult } from '@/models/common'
import type { ShortCourseTransfer, ShortCourseTransferSourceSummary, ShortCourseTransferSourceQueryParams, CreateShortCourseTransferRequest, UpdateShortCourseTransferRequest, ShortCourseTransferQueryParams, TargetCourseOption, TargetCourseOptionQueryParams, BulkCreateShortCourseTransferRequest, BulkCreateShortCourseTransferResult } from '@/models/short-course-transfer'

export const shortCourseTransferService = {
  getAll: (params?: ShortCourseTransferQueryParams) => api.get<PagedResult<ShortCourseTransfer>>('/ShortCourseTransfers', { params }),
  getSources: (params?: ShortCourseTransferSourceQueryParams) => api.get<PagedResult<ShortCourseTransferSourceSummary>>('/ShortCourseTransfers/sources', { params }),
  getById: (id: number) => api.get<ShortCourseTransfer>(`/ShortCourseTransfers/${id}`),
  create: (payload: CreateShortCourseTransferRequest) => api.post<ShortCourseTransfer>('/ShortCourseTransfers', payload),
  update: (id: number, payload: UpdateShortCourseTransferRequest) => api.put<ShortCourseTransfer>(`/ShortCourseTransfers/${id}`, payload),
  remove: (id: number) => api.delete<void>(`/ShortCourseTransfers/${id}`),
  getTargetCourseOptions: (params: TargetCourseOptionQueryParams) => api.get<TargetCourseOption[]>('/ShortCourseTransfers/target-course-options', { params }),
  createBulk: (payload: BulkCreateShortCourseTransferRequest) => api.post<BulkCreateShortCourseTransferResult>('/ShortCourseTransfers/bulk', payload),
}
