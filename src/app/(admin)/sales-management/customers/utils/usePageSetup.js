import { useMemo } from 'react'
import useModulePermissions from '@/hooks/useModulePermissions'

const ACTIONS = [
  'view', 'create', 'update', 'delete', 'credit-hold', 'audit-view', 'audit-view-model',
  'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json',
]

export const usePageSetup = (featureName = 'customers') => {
  const { loading: permissionsLoading, can } = useModulePermissions(featureName, ACTIONS)

  const uiPermissions = useMemo(
    () => ({
      canView: can.view,
      canCreate: can.create,
      canUpdate: can.update,
      canDelete: can.delete,
      canCreditHold: can.creditHold,
      canAuditView: can.auditView,
      canAuditViewModel: can.auditViewModel,
    }),
    [can],
  )

  return { uiPermissions, permissionsLoading, can }
}
