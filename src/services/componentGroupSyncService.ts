import api from './api'
import type {
  SyncComponentGroupPreview,
  SyncComponentGroupRequest,
  SyncComponentGroupResult,
} from '@/models/component-group-sync'

export const componentGroupSyncService = {
  getPreview(componentTypeId: number) {
    return api.get<SyncComponentGroupPreview>('/ComponentGroups/sync-preview', {
      params: { componentTypeId },
    })
  },

  sync(payload: SyncComponentGroupRequest) {
    return api.post<SyncComponentGroupResult>('/ComponentGroups/sync', payload)
  },

  syncSelectedGroups(payload: import('@/models/component-group-sync').SyncSelectedGroupsRequest) {
    return api.post<SyncComponentGroupResult>('/ComponentGroups/sync-selected-groups', payload)
  },
}
