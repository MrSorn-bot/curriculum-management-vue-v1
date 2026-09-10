const ACCESS_TOKEN_KEY = 'accessToken'
const REMEMBER_ME_KEY = 'rememberMe'

export const getStoredToken = (): string | null =>
  localStorage.getItem(ACCESS_TOKEN_KEY) ?? sessionStorage.getItem(ACCESS_TOKEN_KEY)

export const saveToken = (token: string, rememberMe: boolean): void => {
  clearStoredAuth()

  const storage = rememberMe ? localStorage : sessionStorage
  storage.setItem(ACCESS_TOKEN_KEY, token)
  storage.setItem(REMEMBER_ME_KEY, String(rememberMe))
}

export const clearStoredAuth = (): void => {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REMEMBER_ME_KEY)
  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  sessionStorage.removeItem(REMEMBER_ME_KEY)
}
