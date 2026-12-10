import { defineModuleConfig } from '@/core'
import { roleApi } from '../../utils/permissionApi'

const ROLE_LOOKUP = { include_inactive: true }

export const ROLE_MODULE_CONFIG = defineModuleConfig({
  subName: 'Access Control',
  title: 'Role Management',
  subtitle: 'A role bundles permissions. Give it to people instead of granting access one by one.',
  featureName: 'role-management',
  queryKey: 'role-management',
  basePath: '/permissions/role-management',
  modelName: 'Role',
  requireCompany: false,
  defaultPageSize: 20,
  filterKeys: ['status', 'type'],
  actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
})

export const ROLE_DETAIL_CONFIG = defineModuleConfig({
  subName: 'Access Control',
  title: 'Role Detail',
  featureName: 'role-permissions',
  queryKey: 'role-detail',
  basePath: '/permissions/role-management',
  detailsFallbackUrl: '/permissions/role-management',
  modelName: 'Role',
  requireCompany: false,
  actions: ['view', 'create', 'update', 'delete', 'location-permission', 'audit-view', 'grant-all', 'revoke-all'],
})

export const BULK_ROLE_PERMS_CONFIG = {
  featureName: 'role-permissions',
  actions: ['grant-all', 'revoke-all'],
}

/**
 * Standard @/core CRUD adapter over permissionApi's `roleApi`.
 */
export const roleCrudApi = {
  get: (params) => roleApi.list(params),
  getById: async (id) => {
    const roles = await roleApi.getAll(ROLE_LOOKUP)
    const list = Array.isArray(roles) ? roles : (roles?.results ?? [])
    const found = list.find((r) => String(r.id) === String(id))
    if (!found) {
      const err = new Error('Role not found.')
      err.status = 404
      throw err
    }
    return found
  },
  getHistory: (id) => roleApi.getHistory(id),
  getModelHistory: () => roleApi.getHistory(null),
  create: (payload) => roleApi.create(payload),
  update: (id, payload) => roleApi.update(id, payload),
  delete: (id) => roleApi.delete(id),
}
