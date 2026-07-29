'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'

const FEATURE_NAME = 'employee-role-assign'

/**
 * Role assignment now lives on the employee detail page's Roles tab, with bulk
 * assignment on the employee list.
 *
 * The route is kept because `employee-role-assign` is a live Feature key that
 * existing grants and `@require_permission` decorators reference.
 */
const EmployeeRoleAssignRedirect = () => {
  const router = useRouter()

  useEffect(() => {
    router.replace('/permissions/employee-permissions')
  }, [router])

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <LoadingComponent message="Opening employee permissions…" />
    </PageAccessGuard>
  )
}

export default EmployeeRoleAssignRedirect
