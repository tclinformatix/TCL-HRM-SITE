import { useMemo } from 'react'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'
import SignatoryWorkflow from '@/components/SignatoryWorkflow'
import { useVoucherSignatoryAdapter } from '@/components/SignatoryWorkflow/useSignatoryAdapter'

/**
 * Voucher Details Signatory Card
 * Thin wrapper that adapts voucher context to the shared SignatoryWorkflow
 */
const SignatoryCard = ({ signatory_details = {}, entryId, uiPermissions = {}, onActionSuccess }) => {
  // Calculate isVoucherRejected for override button display logic
  const isVoucherRejected = useMemo(
    () =>
      Object.values(signatory_details)
        .flat()
        .some((emp) => emp.status === 'Rejected'),
    [signatory_details],
  )

  // Get adapter configuration for voucher context
  const config = useVoucherSignatoryAdapter(entryId, onActionSuccess)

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
      signatoryData={signatory_details}
      uiPermissions={enrichedUiPermissions}
      config={config}
      isVoucherRejected={isVoucherRejected}
      onActionSuccess={onActionSuccess}
    />
  )
}

export default SignatoryCard
