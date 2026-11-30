import type { PagedResult } from '@/models/common'

export async function fetchAllPages<T>(
  loadPage: (pageIndex: number) => Promise<{ data: PagedResult<T> }>,
): Promise<T[]> {
  const result: T[] = []
  let pageIndex = 1
  let totalPages = 1

  do {
    const response = await loadPage(pageIndex)
    result.push(...response.data.data)
    totalPages = response.data.totalPages
    pageIndex += 1
  } while (pageIndex <= totalPages)

  return result
}
