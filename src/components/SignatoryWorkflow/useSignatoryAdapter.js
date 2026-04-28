/**
 * Signatory Workflow Adapter Hooks
 * Thin layer to adapt page-specific context into the canonical signatory workflow
 */

import { useCallback, useMemo } from 'react'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'

/**
 * Hook for Voucher Details workflow
 * Handles journalentry task type and entryId record
 */
export const useVoucherSignatoryAdapter = (entryId, onActionSuccess) => {
  const TASK_ID = signatoryApprovalApi.taskTypes.journalentry ?? 36

  const config = useMemo(
    () => ({
      taskId: TASK_ID,
      recordId: entryId,
      onApprove: (pk, comment) => signatoryApprovalApi.approve(pk, comment),
      onReject: (pk, comment) => signatoryApprovalApi.reject(pk, comment),
      onOverrideApprove: (comment) => signatoryApprovalApi.overrideApprove(TASK_ID, entryId, comment),
      onOverrideReject: (comment) => signatoryApprovalApi.overrideReject(TASK_ID, entryId, comment),
    }),
    [entryId, TASK_ID],
  )

  return config
}

/**
 * Hook for Budgeting workflow
 * Handles boqbudgetingversion task type and latestVersionId record
 */
export const useBudgetingSignatoryAdapter = (latestVersionId, onActionSuccess) => {
  const TASK_ID = signatoryApprovalApi.taskTypes.boqbudgetingversion

  const config = useMemo(
    () => ({
      taskId: TASK_ID,
      recordId: latestVersionId,
      onApprove: (pk, comment) => signatoryApprovalApi.approve(pk, comment),
      onReject: (pk, comment) => signatoryApprovalApi.reject(pk, comment),
      onOverrideApprove: (comment) => signatoryApprovalApi.overrideApprove(TASK_ID, latestVersionId, comment),
      onOverrideReject: (comment) => signatoryApprovalApi.overrideReject(TASK_ID, latestVersionId, comment),
    }),
    [latestVersionId, TASK_ID],
  )

  return config
}

/**
 * Hook for Asset Request workflow
 * Handles assetrequest task type and requestId record
 */
export const useAssetRequestSignatoryAdapter = (requestId, onActionSuccess) => {
  const TASK_ID = signatoryApprovalApi.taskTypes.assetrequest

  const config = useMemo(
    () => ({
      taskId: TASK_ID,
      recordId: requestId,
      onApprove: (pk, comment) => signatoryApprovalApi.approve(pk, comment),
      onReject: (pk, comment) => signatoryApprovalApi.reject(pk, comment),
      onOverrideApprove: (comment) => signatoryApprovalApi.overrideApprove(TASK_ID, requestId, comment),
      onOverrideReject: (comment) => signatoryApprovalApi.overrideReject(TASK_ID, requestId, comment),
    }),
    [requestId, TASK_ID],
  )

  return config
}

/**
 * Generic hook for custom signatory workflows
 * Use this if you need a different task type or custom API logic
 */
export const useSignatoryAdapter = (taskId, recordId, onApprove, onReject, onOverrideApprove, onOverrideReject) => {
  const config = useMemo(
    () => ({
      taskId,
      recordId,
      onApprove,
      onReject,
      onOverrideApprove,
      onOverrideReject,
    }),
    [taskId, recordId, onApprove, onReject, onOverrideApprove, onOverrideReject],
  )

  return config
}
