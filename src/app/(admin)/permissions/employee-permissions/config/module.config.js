import { defineModuleConfig } from '@/core'
import { directoryApi, userPermissionApi } from '../../utils/permissionApi'

export const EMPLOYEE_PERMISSIONS_CONFIG = defineModuleConfig({
  subName: 'Access Control',
  title: 'Employee Permissions',
  subtitle: 'Who can do what: the roles each person holds, plus any access granted or denied to them directly.',
  featureName: 'employee-permissions',
  queryKey: 'employee-permissions',
  basePath: '/permissions/employee-permissions',
  detailsFallbackUrl: '/permissions/employee-permissions',
  modelName: 'Employee Access',
  requireCompany: false,
  defaultPageSize: 25,
  actions: [
    'view',
    'create',
    'update',
    'delete',
    'location-permission',
    'audit-view',
    'audit-view-model',
    'grant-all',
    'revoke-all',
  ],
})

export const employeePermissionsCrudApi = {
  get: async () => {
    const directory = await directoryApi.getPermissionDirectory()
    const employees = directory?.employees ?? []
    return {
      results: employees,
      count: employees.length,
      filters: directory?.filters,
    }
  },
  getById: async (id) => {
    const data = await directoryApi.getPermissionDirectoryEntry(id)
    if (!data?.employee) {
      const err = new Error('Employee not found.')
      err.status = 404
      throw err
    }
    return data.employee
  },
  getHistory: (id) => userPermissionApi.getHistory(id),
  getModelHistory: () => userPermissionApi.getHistory(null),
}
