const PLACEHOLDER_SHORT_COURSE_CODES = new Set(['0', '1', '2'])

export const isPlaceholderShortCourseCode = (courseCode: string | null | undefined) => {
  const normalized = courseCode?.trim()
  return !!normalized && PLACEHOLDER_SHORT_COURSE_CODES.has(normalized)
}

export const shortCourseReference = (
  courseId: number,
  courseCode: string | null | undefined,
) => {
  const normalized = courseCode?.trim()
  return normalized && !isPlaceholderShortCourseCode(normalized)
    ? normalized
    : `#${courseId}`
}

export const shortCourseLabel = (
  courseId: number,
  courseCode: string | null | undefined,
  courseNameTh: string,
) => `${shortCourseReference(courseId, courseCode)} - ${courseNameTh}`

export const courseReference = (
  courseId: number,
  courseCode: string | null | undefined,
  courseType: 0 | 1,
) => courseType === 1
  ? shortCourseReference(courseId, courseCode)
  : courseCode?.trim() || `#${courseId}`
