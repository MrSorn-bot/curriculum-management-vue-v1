import api from './api'
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  AuthUser,
  ChangePasswordRequest,
  UpdateProfileRequest,
} from '@/models'

export const authService = {
  login(payload: LoginRequest) {
    return api.post<AuthResponse>('/Auth/login', payload)
  },

  register(payload: RegisterRequest) {
    return api.post<AuthResponse>('/Auth/register', payload)
  },

  getMe() {
    return api.get<AuthUser>('/Auth/me')
  },

  updateProfile(payload: UpdateProfileRequest) {
    return api.put<AuthUser>('/Auth/me', payload)
  },

  changePassword(payload: ChangePasswordRequest) {
    return api.put<void>('/Auth/me/password', payload)
  },
}
