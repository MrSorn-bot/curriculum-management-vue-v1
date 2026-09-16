import type { BaseQueryParams, EntityStatus } from './common'

export interface Course {
  courseId: number

  ownerMajorId: number | null
  ownerMajorNameTh: string | null

  courseCode: string | null
  courseNameTh: string
  courseNameEn: string | null
  courseYear: number | null

  credit: number
  lectureHours: number
  practiceHours: number
  selfStudyHours: number

  descriptionTh: string | null
  descriptionEn: string | null

  status: EntityStatus | string
  courseType: 0 | 1 
}

export interface CreateCourseRequest {
  ownerMajorId: number | null

  courseCode: string | null
  courseNameTh: string
  courseNameEn: string | null
  courseYear: number | null

  credit: number
  lectureHours: number
  practiceHours: number
  selfStudyHours: number

  descriptionTh: string | null
  descriptionEn: string | null

  status: EntityStatus | string
  courseType: 0 | 1
}

export interface UpdateCourseRequest {
  ownerMajorId: number | null

  courseCode: string | null
  courseNameTh: string
  courseNameEn: string | null
  courseYear: number | null

  credit: number
  lectureHours: number
  practiceHours: number
  selfStudyHours: number

  descriptionTh: string | null
  descriptionEn: string | null

  status: EntityStatus | string
  courseType: 0 | 1
}

export interface CourseQueryParams extends BaseQueryParams {
  ownerMajorId?: number | null
  status?: EntityStatus | string | null
  courseType?: 0 | 1 | null
  courseYear?: number | null
}
