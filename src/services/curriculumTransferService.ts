import api from './api'
import type { PagedResult } from '@/models/common'
import type { CurriculumTransfer, CreateCurriculumTransferRequest, UpdateCurriculumTransferRequest, CurriculumTransferQueryParams } from '@/models/curriculum-transfer'

export const curriculumTransferService = {
  getAll: (params?: CurriculumTransferQueryParams) => api.get<PagedResult<CurriculumTransfer>>('/CurriculumTransfers', { params }),
  getById: (id: number) => api.get<CurriculumTransfer>(`/CurriculumTransfers/${id}`),
  create: (payload: CreateCurriculumTransferRequest) => api.post<CurriculumTransfer>('/CurriculumTransfers', payload),
  update: (id: number, payload: UpdateCurriculumTransferRequest) => api.put<CurriculumTransfer>(`/CurriculumTransfers/${id}`, payload),
  remove: (id: number) => api.delete<void>(`/CurriculumTransfers/${id}`),
}
