export type SimilarityMatchType = 'EXACT' | 'SIMILAR' | 'NORMAL'

export interface CourseSimilarityCheckRequest {
  entityId?: number | null
  code?: string | null
  nameTh?: string | null
  nameEn?: string | null
  descriptionTh?: string | null
  descriptionEn?: string | null
  courseYear?: number | null
}

export interface CurriculumSimilarityCheckRequest {
  entityId?: number | null
  code?: string | null
  nameTh?: string | null
  nameEn?: string | null
  curriculumYear?: number | null
}

export interface MajorSimilarityCheckRequest {
  entityId?: number | null
  curriculumId?: number | null
  nameTh?: string | null
  nameEn?: string | null
  description?: string | null
  careerDescription?: string | null
  curriculumYear?: number | null
}

export interface SimilarityCheckResult {
  entityId: number
  code: string | null
  nameTh: string
  nameEn: string | null
  year: number | null
  matchType: SimilarityMatchType
  codeMatch: boolean
  codeSimilarity: number
  nameSimilarity: number
  descriptionSimilarity: number | null
  contextCode?: string | null
  contextName?: string | null
}
