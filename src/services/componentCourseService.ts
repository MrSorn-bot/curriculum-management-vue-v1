import api from './api'
import type {
  ComponentCourse,
  CreateComponentCourseRequest,
  ComponentCourseQueryParams,
} from '@/models/component-course'
import type { PagedResult } from '@/models/common'

export const componentCourseService = {
  getAll(params?: ComponentCourseQueryParams) {
    const queryParams = params
      ? Object.fromEntries(
          Object.entries(params).filter(([, value]) =>
            value !== '' && value !== null && value !== undefined,
          ),
        )
      : undefined

    return api.get<PagedResult<ComponentCourse>>('/ComponentCourses', {
      params: queryParams,
    })
  },

  create(payload: CreateComponentCourseRequest) {
    return api.post<ComponentCourse>('/ComponentCourses', payload)
  },

  remove(componentGroupId: number, courseId: number) {
    return api.delete<void>(
      `/ComponentCourses/${componentGroupId}/${courseId}`,
    )
  },
}
