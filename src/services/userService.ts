import api from './api'
import type { PagedResult } from '@/models/common'
import type { UserRole } from '@/models/auth'
import type { CreateUserRequest, SystemUser, UserQueryParams } from '@/models/user'

export const userService = {
  getAll(params?: UserQueryParams) {
    return api.get<PagedResult<SystemUser>>('/Users', { params })
  },
  create(payload: CreateUserRequest) {
    return api.post<SystemUser>('/Users', payload)
  },
  updateRole(id: string, role: UserRole) {
    return api.put<SystemUser>(`/Users/${id}/role`, { role })
  },
  updateStatus(id: string, isActive: boolean) {
    return api.put<SystemUser>(`/Users/${id}/status`, { isActive })
  },
  remove(id: string) {
    return api.delete<void>(`/Users/${id}`)
  },
}
