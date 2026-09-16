import type { BaseQueryParams, EntityStatus } from './common'

export interface ComponentCourse {
  componentGroupId: number
  courseId: number
  courseYear: number | null

  courseCode: string
  courseNameTh: string
  courseNameEn: string | null

  credit: number
  lectureHours: number
  practiceHours: number
  selfStudyHours: number

  ownerMajorId: number | null
  ownerMajorNameTh: string | null

  courseStatus: EntityStatus | string
  courseType: 0 | 1

  groupTypeId: number
  groupTypeNameTh: string
  componentGroupMinCredits: number

  componentTypeId: number
  componentTypeNameTh: string

  majorId: number
  majorNameTh: string

  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
}

export interface CreateComponentCourseRequest {
  componentGroupId: number
  courseId: number
}

export interface ComponentCourseKey {
  componentGroupId: number
  courseId: number
}

export interface ComponentCourseQueryParams extends BaseQueryParams {
  curriculumId?: number | null
  majorId?: number | null
  componentTypeId?: number | null
  groupTypeId?: number | null
  componentGroupId?: number | null
  courseId?: number | null
  courseYear?: number | null
  ownerMajorId?: number | null
  credit?: number | null
  status?: EntityStatus | string | null
  courseType?: 0 | 1 | null
  sortBy?: 'courseCode' | 'courseNameTh' | 'credit' | 'courseType' | null
  sortDirection?: 'asc' | 'desc' | null
}
