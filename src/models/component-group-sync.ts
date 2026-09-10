export interface SyncComponentGroupPreview {
  componentTypeId: number
  componentTypeNameTh: string
  groupTypes: SyncGroupType[]
  curriculums: SyncCurriculum[]
}

export interface SyncGroupType {
  groupTypeId: number
  groupTypeNameTh: string
  componentTypeId: number
  sortOrder: number
}

export interface SyncCurriculum {
  curriculumId: number
  curriculumCode: string
  curriculumNameTh: string
  majors: SyncMajor[]
}

export interface SyncMajor {
  majorId: number
  majorNameTh: string
  curriculumId: number
}

export interface SyncComponentGroupRequest {
  majorIds: number[]
  groupTypes: SyncSelectedGroupType[]
  overwriteExisting: boolean
}

export interface SyncSelectedGroupType {
  groupTypeId: number
  minCredits: number
}

export interface SyncSelectedGroupsRequest {
  curriculumId: number
  majorIds: number[]
  items: SyncSelectedGroupType[]
  overwriteExisting: boolean
}

export interface SyncComponentGroupResult {
  createdCount: number
  skippedCount: number
  updatedCount: number
  errors: string[]
  messages: string[]
}
