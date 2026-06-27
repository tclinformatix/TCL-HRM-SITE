'use client'

import { useMemo } from 'react'
import { useBulkPagePermissions } from './usePermissions'

const DEFAULT_ACTIONS = ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']

/**
 * Custom hook to manage permissions for a given module and return standard camelCase boolean flags.
 *
 * @param {string} featureName - The feature name checked in permissions (e.g. 'item-category')
 * @param {Array<string>} [actions] - Permission actions to check
 */
export function useModulePermissions(featureName, actions = DEFAULT_ACTIONS) {
  const actionsStr = JSON.stringify(actions)
  
  const config = useMemo(() => {
    if (!featureName) return {}
    return { [featureName]: JSON.parse(actionsStr) }
  }, [featureName, actionsStr])

  const { loading, hasPermission } = useBulkPagePermissions(config)

  const can = useMemo(() => {
    const list = JSON.parse(actionsStr)
    const permissions = {}
    list.forEach((action) => {
      // Map kebab-case actions to camelCase (e.g., 'audit-view' -> 'auditView')
      const camelKey = action.replace(/-([a-z])/g, (g) => g[1].toUpperCase())
      permissions[camelKey] = hasPermission(featureName, action)
    })
    return permissions
  }, [hasPermission, featureName, actionsStr])

  return {
    loading,
    can,
  }
}

export default useModulePermissions
