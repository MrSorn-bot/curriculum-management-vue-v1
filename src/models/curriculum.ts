import type { BaseQueryParams, EntityStatus } from './common'

export type DegreeLevel = 'BACHELOR' | 'MASTER' | 'DOCTORATE'

export interface Curriculum {
  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
  curriculumNameEn: string | null
  curriculumYear: number
  startAcademicYear: number
  degreeLevel: DegreeLevel
  degreeNameTh: string | null
  degreeNameEn: string | null
  degreeAbbrTh: string | null
  degreeAbbrEn: string | null
  status: EntityStatus | string
  description: string | null
}

export interface CreateCurriculumRequest {
  curriculumCode: string
  curriculumNameTh: string
  curriculumNameEn?: string | null
  curriculumYear: number
  startAcademicYear: number
  degreeLevel: DegreeLevel
  degreeNameTh?: string | null
  degreeNameEn?: string | null
  degreeAbbrTh?: string | null
  degreeAbbrEn?: string | null
  status: EntityStatus | string
  description?: string | null
}

export type UpdateCurriculumRequest = CreateCurriculumRequest

export interface CurriculumQueryParams extends BaseQueryParams {
  year?: number | null
  degreeLevel?: DegreeLevel | null
  status?: EntityStatus | string | null
}
