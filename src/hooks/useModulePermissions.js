'use client'

import { useMemo } from 'react'
import { useBulkPagePermissions } from './usePermissions'

const DEFAULT_ACTIONS = [
  'view',
  'create',
  'update',
  'delete',
  'audit-view',
  'audit-view-model',
]

/**
 * Custom hook to manage permissions for a given module and return standard camelCase boolean flags.
 * Strictly queries ONLY the actions requested (from module.config.js or explicit caller array).
 * If an umbrella `'bulk-upload'` action is granted, unlocks format-level bulk upload flags
 * (Excel, CSV, JSON) for the shared BulkUploadModal / BulkActionsDropdown components.
 *
 * @param {string} featureName - The feature name checked in permissions (e.g. 'item-category')
 * @param {Array<string>} [actions] - Permission actions to check
 */
export function useModulePermissions(featureName, actions = DEFAULT_ACTIONS) {
  const mergedActions = useMemo(() => {
    const list = Array.isArray(actions) && actions.length > 0 ? actions : DEFAULT_ACTIONS
    return Array.from(new Set(list))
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

    // If the backend grants umbrella `bulk-upload`, unlock all format flags for BulkUploadModal
    const hasUmbrellaBulk = Boolean(
      permissions['bulk-upload'] || permissions.bulkUpload || permissions.bulk_upload
    )
    if (hasUmbrellaBulk) {
      permissions.bulkUploadExcel = true
      permissions.bulkUploadCsv = true
      permissions.bulkUploadJson = true
      permissions.bulk_upload_excel = true
      permissions.bulk_upload_csv = true
      permissions.bulk_upload_json = true
      permissions['bulk-upload-excel'] = true
      permissions['bulk-upload-csv'] = true
      permissions['bulk-upload-json'] = true
    }

    // Compute unified umbrella bulk upload permission flag
    const hasBulk = Boolean(
      hasUmbrellaBulk ||
      permissions.bulkUploadExcel ||
      permissions.bulkUploadCsv ||
      permissions.bulkUploadJson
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
