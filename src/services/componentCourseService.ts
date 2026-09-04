import api from './api'
import type {
  ComponentCourse,
  CreateComponentCourseRequest,
  ComponentCourseQueryParams,
} from '@/models/component-course'
import type { PagedResult } from '@/models/common'

export const componentCourseService = {
  getAll(params?: ComponentCourseQueryParams) {
    return api.get<PagedResult<ComponentCourse>>('/ComponentCourses', {
      params,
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