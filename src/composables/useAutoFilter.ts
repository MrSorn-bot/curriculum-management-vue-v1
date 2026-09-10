import { watch, type Ref } from 'vue'

export const useAutoFilter = (search: Ref<string>, reload: () => void | Promise<void>) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(search, () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => void reload(), 400)
  })
}
