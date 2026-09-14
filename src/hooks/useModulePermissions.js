'use client'

import { useMemo, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import { useBulkPagePermissions } from './usePermissions'
import { useAppAccess } from '@/context/MenuPermissionContext'
import { MENU_ITEMS } from '@/config/navigationRegistry'
import { getMenuItemFromURL } from '@/helpers/Menu'

/**
 * Standard ERP actions checked by default across all module pages.
 */
const DEFAULT_ACTIONS = [
  'view',
  'create',
  'update',
  'delete',
  'export',
  'excel_export',
  'bulk-upload-excel',
  'bulk-upload-csv',
  'bulk-upload-json',
  'audit-view',
  'audit-view-model',
]

const toCamelCase = (str) => {
  if (!str || typeof str !== 'string') return ''
  return str
    .replace(/_([a-z])/g, (g) => g[1].toUpperCase())
    .replace(/-([a-z])/g, (g) => g[1].toUpperCase())
}

/**
 * Universal Permission Hook for the entire application.
 *
 * DRY Features:
 * 1. ZERO-CONFIG AUTO INFERENCE:
 *    If called without arguments on any page, it automatically resolves the
 *    feature key from the current URL route and checks all standard actions:
 *    const { can, canView, loading } = useModulePermissions();
 *
 * 2. EXPLICIT FEATURE STRING (Optional Override):
 *    const { can } = useModulePermissions('employee');
 *
 * 3. CUSTOM ACTIONS:
 *    const { can } = useModulePermissions('project-budget', ['view', 'approve']);
 *
 * 4. MULTIPLE FEATURES:
 *    const { can } = useModulePermissions(['employee', 'attendance']);
 *    const { can } = useModulePermissions({ employee: ['view'], attendance: ['create'] });
 *
 * @param {string|Array<string>|Object} [featureOrConfig] - Optional feature name, array, or config object. Auto-inferred from URL if omitted.
 * @param {Array<string>} [actions=DEFAULT_ACTIONS] - Actions to check
 */
export function useModulePermissions(featureOrConfig = null, actions = DEFAULT_ACTIONS) {
  const pathname = usePathname()
  const access = useAppAccess()
  const isSuper = access.isSuperUser

  // Auto-infer feature key from current route if not explicitly passed
  const resolvedTarget = useMemo(() => {
    if (featureOrConfig) return featureOrConfig
    if (typeof window === 'undefined' || !pathname) return null
    const matched = getMenuItemFromURL(MENU_ITEMS, pathname)
    return matched?.key || null
  }, [featureOrConfig, pathname])

  const actionsStr = JSON.stringify(actions)

  const normalizedConfig = useMemo(() => {
    if (!resolvedTarget) return {}

    if (typeof resolvedTarget === 'string') {
      return { [resolvedTarget]: JSON.parse(actionsStr) }
    }

    if (Array.isArray(resolvedTarget)) {
      const config = {}
      resolvedTarget.forEach((feat) => {
        config[feat] = JSON.parse(actionsStr)
      })
      return config
    }

    if (typeof resolvedTarget === 'object') {
      return resolvedTarget
    }

    return {}
  }, [resolvedTarget, actionsStr])

  const { loading, hasPermission } = useBulkPagePermissions(normalizedConfig)

  // Pre-calculate permissions object
  const can = useMemo(() => {
    // 1. Single Feature Mode -> return flat { view, create, update, export, ... }
    if (typeof resolvedTarget === 'string') {
      const perms = {}
      const actionList = JSON.parse(actionsStr)
      actionList.forEach((act) => {
        const camelKey = toCamelCase(act)
        if (isSuper || access.isPublicMenuItem(resolvedTarget)) {
          perms[camelKey] = true
        } else {
          perms[camelKey] = hasPermission(resolvedTarget, act)
        }
      })
      return perms
    }

    // 2. Multi Feature Mode -> return nested { [featureName]: { view, create, ... } }
    const multiPerms = {}
    Object.entries(normalizedConfig).forEach(([feat, acts]) => {
      multiPerms[feat] = {}
      multiPerms[toCamelCase(feat)] = multiPerms[feat]

      acts.forEach((act) => {
        const camelKey = toCamelCase(act)
        if (isSuper || access.isPublicMenuItem(feat)) {
          multiPerms[feat][camelKey] = true
        } else {
          multiPerms[feat][camelKey] = hasPermission(feat, act)
        }
      })
    })

    return multiPerms
  }, [resolvedTarget, actionsStr, normalizedConfig, isSuper, access, hasPermission])

  const canView = typeof resolvedTarget === 'string' ? Boolean(can.view) : true
  const isDenied = typeof resolvedTarget === 'string' ? (!loading && !can.view) : false

  const checkAction = useCallback((actionOrFeature, actionName = null) => {
    if (typeof resolvedTarget === 'string') {
      return can[toCamelCase(actionOrFeature)] || false
    }
    if (actionName) {
      return can[actionOrFeature]?.[toCamelCase(actionName)] || false
    }
    return false
  }, [can, resolvedTarget])

  const hasAnyPermission = useCallback((actionList = []) => {
    if (!Array.isArray(actionList)) return false
    return actionList.some((act) => checkAction(act))
  }, [checkAction])

  const hasAllPermissions = useCallback((actionList = []) => {
    if (!Array.isArray(actionList)) return false
    return actionList.every((act) => checkAction(act))
  }, [checkAction])

  return {
    featureName: typeof resolvedTarget === 'string' ? resolvedTarget : null,
    loading,
    can,
    permissions: can,
    canView,
    isDenied,
    isSuperUser: isSuper,
    hasPermission: checkAction,
    hasAnyPermission,
    hasAllPermissions,
  }
}



export { FEATURE_NAMES, FEATURES } from '@/config/features';
export default useModulePermissions;
