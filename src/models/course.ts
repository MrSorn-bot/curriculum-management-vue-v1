import type { BaseQueryParams, EntityStatus } from './common'

export interface Course {
  courseId: number

  ownerMajorId: number | null
  ownerMajorNameTh: string | null
  externalOwnerName: string | null

  courseCode: string
  courseNameTh: string
  courseNameEn: string | null

  credit: number
  lectureHours: number
  practiceHours: number
  selfStudyHours: number

  descriptionTh: string | null
  descriptionEn: string | null

  status: EntityStatus | string
  courseType: string | null
}

export interface CreateCourseRequest {
  ownerMajorId: number | null
  externalOwnerName: string | null

  courseCode: string
  courseNameTh: string
  courseNameEn: string | null

  credit: number
  lectureHours: number
  practiceHours: number
  selfStudyHours: number

  descriptionTh: string | null
  descriptionEn: string | null

  status: EntityStatus | string
  courseType: string | null
}

export interface UpdateCourseRequest {
  ownerMajorId: number | null
  externalOwnerName: string | null

  courseCode: string
  courseNameTh: string
  courseNameEn: string | null

  credit: number
  lectureHours: number
  practiceHours: number
  selfStudyHours: number

  descriptionTh: string | null
  descriptionEn: string | null

  status: EntityStatus | string
  courseType: string | null
}

export interface CourseQueryParams extends BaseQueryParams {
  ownerMajorId?: number | null
  status?: EntityStatus | string | null
  courseType?: string | null
}