import type { BaseQueryParams, EntityStatus } from './common'

export interface Lecturer {
  lecturerId: number
  prefixTh: string | null
  lecturerNameTh: string
  lecturerNameEn: string | null
  position: string | null
  academicRank: string | null
  email: string | null
  phone: string | null
  status: EntityStatus | string
}

export interface CreateLecturerRequest {
  prefixTh?: string | null
  lecturerNameTh: string
  lecturerNameEn?: string | null
  position?: string | null
  academicRank?: string | null
  email?: string | null
  phone?: string | null
  status: EntityStatus | string
}

export type UpdateLecturerRequest = CreateLecturerRequest

export interface LecturerQueryParams extends BaseQueryParams {
  status?: EntityStatus | string | null
  position?: string | null
  academicRank?: string | null
}
