import type { BaseQueryParams, EntityStatus } from './common'

export interface ComponentCourse {
  componentGroupId: number
  courseId: number

  courseCode: string
  courseNameTh: string
  courseNameEn: string | null

  credit: number
  lectureHours: number
  practiceHours: number
  selfStudyHours: number

  ownerMajorId: number | null
  externalOwnerName: string | null

  courseStatus: EntityStatus | string
  courseType: string | null

  groupTypeId: number
  groupTypeNameTh: string
  componentGroupMinCredits: number

  componentId: number
  componentTypeId: number
  componentTypeNameTh: string
  componentMinCredits: number

  majorId: number
  majorNameTh: string

  coreGroupId: number
  coreGroupNameTh: string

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
  coreGroupId?: number | null
  majorId?: number | null
  componentTypeId?: number | null
  componentId?: number | null
  groupTypeId?: number | null
  componentGroupId?: number | null
  courseId?: number | null
  ownerMajorId?: number | null
  status?: EntityStatus | string | null
  courseType?: string | null
}