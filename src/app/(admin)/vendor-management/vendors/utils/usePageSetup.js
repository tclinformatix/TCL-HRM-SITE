import { useMemo } from 'react'
import useModulePermissions from '@/hooks/useModulePermissions'

export const usePageSetup = (featureName = 'supplier') => {
  const { loading: permissionsLoading, can, isSuperUser } = useModulePermissions(featureName)

  const uiPermissions = useMemo(
    () => ({
      canView: can.view,
      canCreate: can.create,
      canUpdate: can.update,
      canDelete: can.delete,
      canAuditView: can.audit_view || can.auditView,
      canAuditViewModel: can.audit_view_model || can.auditViewModel,
      isSuperUser,
    }),
    [can, isSuperUser],
  )

  return { uiPermissions, permissionsLoading, can }
}

