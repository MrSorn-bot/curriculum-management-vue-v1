import { readonly, ref } from 'vue'

export type AppAlertType = 'success' | 'error' | 'info'

export interface AppAlertMessage {
  id: number
  type: AppAlertType
  message: string
}

const messages = ref<AppAlertMessage[]>([])
let nextId = 1

const dismiss = (id: number) => {
  messages.value = messages.value.filter((message) => message.id !== id)
}

const show = (type: AppAlertType, message: string, timeout = 5000) => {
  const normalized = message.trim()
  if (!normalized) return

  const id = nextId++
  messages.value = [...messages.value, { id, type, message: normalized }]

  if (timeout > 0) window.setTimeout(() => dismiss(id), timeout)
}

export const useAppAlert = () => ({
  messages: readonly(messages),
  show,
  success: (message: string) => show('success', message),
  error: (message: string) => show('error', message, 7000),
  info: (message: string) => show('info', message),
  dismiss,
})
