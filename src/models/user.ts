import type { BaseQueryParams } from './common'
import type { UserRole } from './auth'

export interface SystemUser {
  id: string
  userName: string | null
  email: string | null
  fullName: string | null
  phoneNumber: string | null
  emailConfirmed: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string | null
  roles: string[]
}

export interface UserQueryParams extends BaseQueryParams {
  role?: UserRole | null
  isActive?: boolean | null
}

export interface CreateUserRequest {
  userName: string
  email: string
  password: string
  fullName?: string | null
  phoneNumber?: string | null
  role: UserRole
}
