'use client'

import React from 'react'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DetailsPageActions from '@/components/legacy/DetailsPageActions'

/**
 * EditDeleteHistoryButtons handles the rendering of the Edit, Delete, and History actions,
 * encapsulating their permissions, labels, and modal triggers (Delete/History).
 */
export default function EditDeleteHistoryButtons({
  record,
  details,
  can,
  permissions,
  api,
  id,
  modelName = '',
  onSuccess,
  isEditing = false,
  setIsEditing,
  editLabel = 'Edit',
  
  onDelete,
  onDeleteSuccess,
  onDeleteConfirm,
  historyFetchData,
  
  showDelete = true,
  showHistory = true,
  className = '',
  
  canUpdate,
  canDelete,
  canHistory,
}) {
  if (isEditing) return null

  const targetRecord = record || details
  const targetCan = can || permissions
  const targetId = id || targetRecord?.id
  const resolvedModelName = modelName || 'Record'

  // Actions Resolution
  const apiDelete = onDelete || (api && (api.delete || api.deleteRecord || api.deleteCategory || api.deleteTransfer || api.deleteItem))
  const apiHistory = historyFetchData || (api && (api.getHistory || api.getPoHistory || api.getTransferHistory || api.getAdjustmentHistory || api.getHistoryList))

  const resolvedOnDelete = onDelete || (apiDelete ? () => apiDelete(targetId) : null)
  const resolvedHistoryFetchData = historyFetchData || (apiHistory ? () => apiHistory(targetId) : null)
  const resolvedOnDeleteSuccess = onDeleteSuccess || onSuccess

  const recordName = targetRecord?.name || targetRecord?.title || targetRecord?.po_no || targetRecord?.transfer_no || targetRecord?.adjustment_no || targetRecord?.no || targetRecord?.code || ''

  const resolvedCanUpdate = canUpdate ?? targetCan?.update ?? false
  const resolvedCanDelete = canDelete ?? targetCan?.delete ?? false
  const resolvedCanHistory = canHistory ?? targetCan?.auditView ?? false
  
  const resolvedDeleteItemName = recordName || ''
  const resolvedDeleteTitle = `Delete ${resolvedModelName}`
  const resolvedDeleteMessage = `Are you sure you want to permanently delete this ${resolvedModelName.toLowerCase()}?`
  const resolvedHistoryModelName = resolvedModelName

  const hasActions = resolvedCanDelete || resolvedCanHistory || resolvedOnDelete || resolvedHistoryFetchData

  return (
    <div className={`d-flex align-items-center gap-2 ${className}`}>
      {/* Edit Button */}
      {resolvedCanUpdate && setIsEditing && (
        <AppButton
          variant="soft-warning"
          size="sm"
          className="d-inline-flex align-items-center text-nowrap gap-1"
          icon="solar:pen-2-broken"
          onClick={() => setIsEditing(true)}
        >
          <span>{editLabel}</span>
        </AppButton>
      )}

      {/* Delete & History Modals/Buttons */}
      {hasActions && (
        <DetailsPageActions
          canDelete={resolvedCanDelete}
          canHistory={resolvedCanHistory}
          showDelete={showDelete}
          showHistory={showHistory}
          onDelete={resolvedOnDelete}
          onDeleteSuccess={resolvedOnDeleteSuccess}
          onDeleteConfirm={onDeleteConfirm}
          historyFetchData={resolvedHistoryFetchData}
          historyModelName={resolvedHistoryModelName}
          deleteTitle={resolvedDeleteTitle}
          deleteMessage={resolvedDeleteMessage}
          deleteItemName={resolvedDeleteItemName}
          deleteLabel="Delete"
          historyLabel="History"
          deleteVariant="soft-danger"
          historyVariant="soft-secondary"
          size="sm"
        />
      )}
    </div>
  )
}
