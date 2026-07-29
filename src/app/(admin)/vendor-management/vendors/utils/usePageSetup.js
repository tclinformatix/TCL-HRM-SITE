import { useMemo } from 'react'
import useModulePermissions from '@/hooks/useModulePermissions'

const ACTIONS = ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']

export const usePageSetup = (featureName = 'supplier') => {
  const { loading: permissionsLoading, can } = useModulePermissions(featureName, ACTIONS)

  const uiPermissions = useMemo(
    () => ({
      canView: can.view,
      canCreate: can.create,
      canUpdate: can.update,
      canDelete: can.delete,
      canAuditView: can.auditView,
      canAuditViewModel: can.auditViewModel,
    }),
    [can],
  )

  return { uiPermissions, permissionsLoading }
}
