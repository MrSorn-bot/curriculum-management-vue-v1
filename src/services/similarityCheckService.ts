import api from './api'
import type {
  CourseSimilarityCheckRequest,
  CurriculumSimilarityCheckRequest,
  MajorSimilarityCheckRequest,
  SimilarityCheckResult,
} from '@/models/similarity-check'

export const similarityCheckService = {
  checkCourses(payload: CourseSimilarityCheckRequest) {
    return api.post<SimilarityCheckResult[]>('/similarity-check/courses', payload)
  },

  checkCurriculums(payload: CurriculumSimilarityCheckRequest) {
    return api.post<SimilarityCheckResult[]>('/similarity-check/curriculums', payload)
  },

  checkMajors(payload: MajorSimilarityCheckRequest) {
    return api.post<SimilarityCheckResult[]>('/similarity-check/majors', payload)
  },
}
