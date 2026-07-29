'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'

const FEATURE_NAME = 'role-permissions'

/**
 * Role permissions now live on the role detail page's Permissions tab.
 *
 * This route is kept — rather than deleted — because `role-permissions` is a
 * live Feature key that existing grants and `@require_permission` decorators
 * reference. Removing it would silently break access for everyone who has it.
 */
const RolePermissionsRedirect = () => {
  const router = useRouter()

  useEffect(() => {
    router.replace('/permissions/role-management')
  }, [router])

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <LoadingComponent message="Opening role management…" />
    </PageAccessGuard>
  )
}

export default RolePermissionsRedirect
