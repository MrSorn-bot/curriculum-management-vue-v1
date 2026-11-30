export type UserRole = 'User' | 'Staff' | 'Admin'

export interface LoginRequest {
  userNameOrEmail: string
  password: string
  rememberMe: boolean
}

export interface RegisterRequest {
  userName: string
  email: string
  password: string
  fullName?: string | null
  phoneNumber?: string | null
}

export interface UpdateProfileRequest {
  email: string
  fullName: string | null
  phoneNumber: string | null
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface AuthUser {
  id: string
  userName: string
  email: string
  fullName: string | null
  phoneNumber: string | null
  emailConfirmed: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string | null
  roles: UserRole[] | string[]
}

export interface AuthResponse {
  token: string
  expiresAt: string
  user: AuthUser
}
