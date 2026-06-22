import { useState, useCallback } from 'react'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

/**
 * A global component for Details Pages that displays the Delete and History buttons,
 * and manages their modals and delete confirmation/submitting state internally.
 */
const DetailsPageActions = ({
  canDelete = false,
  canHistory = false,
  showDelete = true,
  showHistory = true,
  onDelete, // async function returning the delete API call promise
  onDeleteSuccess, // function called after successful deletion
  onDeleteConfirm, // optional custom delete confirmation handler
  historyFetchData, // function returning the history records promise
  historyModelName = '',
  deleteTitle = 'Confirm Deletion',
  deleteMessage = 'Are you sure you want to delete this item?',
  deleteItemName = '',
  deleteLabel = 'Delete',
  historyLabel = 'History',
  deleteVariant = 'soft-danger',
  historyVariant = 'soft-secondary',
  size = 'sm',
  className = '',
}) => {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const handleConfirmDelete = useCallback(async () => {
    if (onDeleteConfirm) {
      onDeleteConfirm()
      return
    }

    if (!onDelete) return

    setDeleting(true)
    setDeleteError('')
    try {
      await onDelete()
      setDeleteOpen(false)
      if (onDeleteSuccess) {
        onDeleteSuccess()
      }
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }, [onDelete, onDeleteConfirm, onDeleteSuccess])

  const hasDeleteButton = canDelete && showDelete
  const hasHistoryButton = canHistory && showHistory

  if (!hasDeleteButton && !hasHistoryButton) return null

  return (
    <>
      <div className={`d-flex align-items-center gap-2 ${className}`}>
        {hasDeleteButton && (
          <AppButton
            variant={deleteVariant}
            size={size}
            className="d-inline-flex align-items-center text-nowrap gap-1"
            onClick={() => setDeleteOpen(true)}
            disabled={deleting}
          >
            <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
            {deleteLabel}
          </AppButton>
        )}

        {hasHistoryButton && (
          <AppButton
            variant={historyVariant}
            size={size}
            className="d-inline-flex align-items-center text-nowrap gap-1"
            onClick={() => setHistoryOpen(true)}
          >
            <IconifyIcon icon="solar:history-broken" className="fs-16" />
            {historyLabel}
          </AppButton>
        )}
      </div>

      {/* Record history modal */}
      {hasHistoryButton && (
        <RecordHistoryModal
          show={historyOpen}
          onHide={() => setHistoryOpen(false)}
          fetchData={historyFetchData}
          modelName={historyModelName}
        />
      )}

      {/* Delete confirmation modal */}
      {hasDeleteButton && (
        <DeleteConfirmModal
          show={deleteOpen}
          onHide={() => setDeleteOpen(false)}
          onConfirm={handleConfirmDelete}
          title={deleteTitle}
          message={deleteMessage}
          itemName={deleteItemName}
          submitting={deleting}
          error={deleteError}
        />
      )}
    </>
  )
}

export default DetailsPageActions
