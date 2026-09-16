import type { BaseQueryParams, EntityStatus } from './common'

export interface ShortCourseTransfer {
  shortCourseTransferId: number
  sourceCourseId: number
  sourceCourseCode: string | null
  sourceCourseNameTh: string
  sourceCourseNameEn: string | null
  targetCourseId: number
  targetCourseCode: string | null
  targetCourseNameTh: string
  targetCourseNameEn: string | null
  targetCourseCredit: number
  transferCredits: number
  status: EntityStatus | string
}

export interface ShortCourseTransferSourceSummary {
  sourceCourseId: number
  sourceCourseCode: string | null
  sourceCourseNameTh: string
  sourceCourseNameEn: string | null
  sourceCourseYear: number | null
  sourceCourseStatus: EntityStatus | string
  transferCourseCount: number
  totalTransferCredits: number
  activeCount: number
  inactiveCount: number
}

export interface ShortCourseTransferSourceQueryParams extends BaseQueryParams {
  status?: EntityStatus | string | null
  sortBy?: 'sourceCourseNameTh' | 'transferCourseCount' | 'totalTransferCredits' | 'sourceCourseId' | 'status' | null
  sortDirection?: 'asc' | 'desc' | null
}

export interface CreateShortCourseTransferRequest {
  sourceCourseId: number
  targetCourseId: number
  transferCredits: number
  status: EntityStatus | string
}

export type UpdateShortCourseTransferRequest = CreateShortCourseTransferRequest

export interface ShortCourseTransferQueryParams extends BaseQueryParams {
  sourceCourseId?: number | null
  targetCourseId?: number | null
  status?: EntityStatus | string | null
  sortBy?: string | null
  sortDirection?: 'asc' | 'desc' | null
}

export interface TargetCourseOption {
  courseId: number
  courseCode: string | null
  courseNameTh: string
  courseNameEn: string | null
  credit: number
  alreadyAdded: boolean
}

export interface TargetCourseOptionQueryParams {
  sourceCourseId?: number
  search?: string
  onlyNotAdded?: boolean
}

export interface BulkCreateShortCourseTransferItem {
  targetCourseId: number
  transferCredits: number
  status?: EntityStatus | string
}

export interface BulkCreateShortCourseTransferRequest {
  sourceCourseId: number
  items: BulkCreateShortCourseTransferItem[]
}

export interface BulkCreateShortCourseTransferResult {
  createdCount: number
  skippedCount: number
  errors: string[]
  messages: string[]
}
