'use client'

import { useMemo } from 'react'
import { useBulkPagePermissions } from './usePermissions'

const BULK_FORMAT_ACTIONS = ['bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json']
const DEFAULT_ACTIONS = [
  'view',
  'create',
  'update',
  'delete',
  'audit-view',
  'audit-view-model',
  ...BULK_FORMAT_ACTIONS,
]

/**
 * Custom hook to manage permissions for a given module and return standard camelCase boolean flags.
 * Format-level bulk upload permissions (Excel, CSV, JSON) are always automatically queried
 * and normalized so any module or tab can auto-render bulk upload without manual declarations.
 *
 * @param {string} featureName - The feature name checked in permissions (e.g. 'item-category')
 * @param {Array<string>} [actions] - Permission actions to check
 */
export function useModulePermissions(featureName, actions = DEFAULT_ACTIONS) {
  const mergedActions = useMemo(() => {
    const list = Array.isArray(actions) && actions.length > 0 ? actions : DEFAULT_ACTIONS
    const set = new Set(list)
    BULK_FORMAT_ACTIONS.forEach((act) => set.add(act))
    return Array.from(set)
  }, [actions])

  const actionsStr = JSON.stringify(mergedActions)

  const config = useMemo(() => {
    if (!featureName) return {}
    return { [featureName]: JSON.parse(actionsStr) }
  }, [featureName, actionsStr])

  const { loading, hasPermission } = useBulkPagePermissions(config)

  const can = useMemo(() => {
    const list = JSON.parse(actionsStr)
    const permissions = {}
    list.forEach((action) => {
      const allowed = Boolean(hasPermission(featureName, action))
      // Map kebab-case actions to camelCase (e.g., 'bulk-upload-excel' -> 'bulkUploadExcel')
      const camelKey = action.replace(/-([a-z])/g, (g) => g[1].toUpperCase())
      // Map kebab-case actions to snake_case (e.g., 'bulk-upload-excel' -> 'bulk_upload_excel')
      const snakeKey = action.replace(/-/g, '_')

      permissions[action] = allowed
      permissions[camelKey] = allowed
      permissions[snakeKey] = allowed
    })

    // Compute unified umbrella bulk upload permission flag
    const hasBulk = Boolean(
      permissions.bulkUploadExcel ||
      permissions.bulkUploadCsv ||
      permissions.bulkUploadJson ||
      permissions['bulk-upload'] ||
      permissions.bulkUpload
    )
    permissions.bulkUpload = hasBulk
    permissions.bulk_upload = hasBulk
    permissions['bulk-upload'] = hasBulk

    return permissions
  }, [hasPermission, featureName, actionsStr])

  return {
    loading,
    can,
  }
}

export default useModulePermissions
