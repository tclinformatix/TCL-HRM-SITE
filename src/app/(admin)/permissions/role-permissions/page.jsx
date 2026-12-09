'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { ModuleGuard } from '@/core'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useModulePermissions from '@/hooks/useModulePermissions'

const FEATURE_NAME = 'role-permissions'
const MODULE_CONFIG = {
  subName: 'Access Control',
  title: 'Role Permissions',
  featureName: FEATURE_NAME,
}

/**
 * Role permissions now live on the role detail page's Permissions tab.
 *
 * This route is kept — rather than deleted — because `role-permissions` is a
 * live Feature key that existing grants and `@require_permission` decorators
 * reference. Removing it would silently break access for everyone who has it.
 */
const RolePermissionsRedirect = () => {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, ['view'])

  useEffect(() => {
    if (!permissionsLoading && can?.view) {
      router.replace('/permissions/role-management')
    }
  }, [permissionsLoading, can?.view, router])

  return (
    <ModuleGuard config={MODULE_CONFIG} can={can} loading={permissionsLoading}>
      <LoadingComponent message="Opening role management…" />
    </ModuleGuard>
  )
}

export default RolePermissionsRedirect
