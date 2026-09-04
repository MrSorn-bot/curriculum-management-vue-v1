import { defineStore } from 'pinia'
import { authService } from '@/services/authService'
import type { AuthUser, LoginRequest } from '@/models/auth'

interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  loading: boolean
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    accessToken: localStorage.getItem('accessToken'),
    loading: false,
  }),

  getters: {
    isLoggedIn: (state) => !!state.accessToken,

    roles: (state) => state.user?.roles ?? [],

    role: (state) => state.user?.roles?.[0] ?? null,

    isUser: (state) => state.user?.roles?.includes('User') ?? false,

    isStaff: (state) =>
      state.user?.roles?.includes('Staff') ||
      state.user?.roles?.includes('Admin') ||
      false,

    isAdmin: (state) => state.user?.roles?.includes('Admin') ?? false,
  },

  actions: {
    async login(payload: LoginRequest) {
      this.loading = true

      try {
        const response = await authService.login(payload)

        this.accessToken = response.data.token
        this.user = response.data.user

        localStorage.setItem('accessToken', response.data.token)
      } finally {
        this.loading = false
      }
    },

    async fetchMe() {
      if (!this.accessToken) return

      try {
        const response = await authService.getMe()
        this.user = response.data
      } catch {
        this.logout()
      }
    },

    logout() {
      this.user = null
      this.accessToken = null
      localStorage.removeItem('accessToken')
    },
  },
})