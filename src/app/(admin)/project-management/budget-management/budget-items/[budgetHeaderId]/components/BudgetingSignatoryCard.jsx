import { useMemo } from 'react'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'
import SignatoryWorkflow from '@/components/SignatoryWorkflow'
import { useBudgetingSignatoryAdapter } from '@/components/SignatoryWorkflow/useSignatoryAdapter'

/**
 * Budgeting Signatory Card
 * Thin wrapper that adapts budgeting context to the shared SignatoryWorkflow
 */
const BudgetingSignatoryCard = ({ signatoryDetails = {}, latestVersionId, uiPermissions = {}, onActionSuccess }) => {
  // Get adapter configuration for budgeting context
  const config = useBudgetingSignatoryAdapter(latestVersionId, onActionSuccess)

  // UI permissions with history fetcher
  const enrichedUiPermissions = useMemo(
    () => ({
      ...uiPermissions,
      historyFetcher: (pk) => signatoryApprovalApi.getHistory(pk),
    }),
    [uiPermissions],
  )

  return (
    <SignatoryWorkflow
      signatoryData={signatoryDetails}
      uiPermissions={enrichedUiPermissions}
      config={config}
      onActionSuccess={onActionSuccess}
    />
  )
}

export default BudgetingSignatoryCard
