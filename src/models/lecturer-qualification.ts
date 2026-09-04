import type { BaseQueryParams } from './common'

export interface LecturerQualification {
  qualificationId: number
  lecturerId: number
  lecturerNameTh: string
  lecturerNameEn: string | null
  degreeLevel: string
  degreeNameTh: string
  degreeNameEn: string | null
  majorFieldTh: string | null
  majorFieldEn: string | null
  universityNameTh: string | null
  universityNameEn: string | null
  graduationYear: number
  remark: string | null
}

export interface CreateLecturerQualificationRequest {
  lecturerId: number
  degreeLevel: string
  degreeNameTh: string
  degreeNameEn?: string | null
  majorFieldTh?: string | null
  majorFieldEn?: string | null
  universityNameTh?: string | null
  universityNameEn?: string | null
  graduationYear: number
  remark?: string | null
}

export type UpdateLecturerQualificationRequest = CreateLecturerQualificationRequest

export interface LecturerQualificationQueryParams extends BaseQueryParams {
  lecturerId?: number | null
  degreeLevel?: string | null
  graduationYear?: number | null
}
