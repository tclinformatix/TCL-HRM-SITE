'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { ModuleGuard } from '@/core'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useModulePermissions from '@/hooks/useModulePermissions'

const FEATURE_NAME = 'employee-role-assign'
const MODULE_CONFIG = {
  subName: 'Access Control',
  title: 'Employee Role Assignment',
  featureName: FEATURE_NAME,
}

/**
 * Role assignment now lives on the employee detail page's Roles tab, with bulk
 * assignment on the employee list.
 *
 * The route is kept because `employee-role-assign` is a live Feature key that
 * existing grants and `@require_permission` decorators reference.
 */
const EmployeeRoleAssignRedirect = () => {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, ['view'])

  useEffect(() => {
    if (!permissionsLoading && can?.view) {
      router.replace('/permissions/employee-permissions')
    }
  }, [permissionsLoading, can?.view, router])

  return (
    <ModuleGuard config={MODULE_CONFIG} can={can} loading={permissionsLoading}>
      <LoadingComponent message="Opening employee permissions…" />
    </ModuleGuard>
  )
}

export default EmployeeRoleAssignRedirect
