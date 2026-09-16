import api from './api'
import type {
  CourseSimilarityCheckRequest,
  CurriculumSimilarityCheckRequest,
  SimilarityCheckResult,
} from '@/models/similarity-check'

export const similarityCheckService = {
  checkCourses(payload: CourseSimilarityCheckRequest) {
    return api.post<SimilarityCheckResult[]>('/similarity-check/courses', payload)
  },

  checkCurriculums(payload: CurriculumSimilarityCheckRequest) {
    return api.post<SimilarityCheckResult[]>('/similarity-check/curriculums', payload)
  },
}
