'use client'

import { useState, useCallback, useRef } from 'react'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'

/**
 * Custom hook to handle common row actions like delete confirmation and viewing record history.
 *
 * @param {Function} deleteApiFn - API function to call to delete a record, e.g. materialIssueApi.deleteMaterialIssue
 * @param {Object} [options]
 * @param {string} [options.successMessage='Record deleted successfully.'] - Success toast message
 * @param {string} [options.errorMessage='Failed to delete record.'] - Error toast message
 * @param {Function} [options.onDeleteSuccess] - Callback after successful deletion (e.g. to refetch the list)
 */
export function useRecordActions(deleteApiFn, options = {}) {
  const {
    successMessage = 'Record deleted successfully.',
    errorMessage = 'Failed to delete record.',
    onDeleteSuccess,
  } = options

  const [selectedRecord, setSelectedRecord] = useState(null)

  // Manage modals using the workspace useModal hook
  const recordHistoryModal = useModal()
  const deleteConfirmModal = useModal()
  const [deleteSubmitting, setDeleteSubmitting] = useState(false)

  const deleteApiFnRef = useRef(deleteApiFn)
  deleteApiFnRef.current = deleteApiFn

  const onDeleteSuccessRef = useRef(onDeleteSuccess)
  onDeleteSuccessRef.current = onDeleteSuccess

  const handleConfirmDelete = useCallback(async () => {
    if (!selectedRecord) return
    setDeleteSubmitting(true)
    try {
      await deleteApiFnRef.current(selectedRecord.id)
      showToast(successMessage, 'success')
      deleteConfirmModal.hide()
      setSelectedRecord(null)
      onDeleteSuccessRef.current?.()
    } catch (err) {
      showToast(err.message || errorMessage, 'danger')
    } finally {
      setDeleteSubmitting(false)
    }
  }, [successMessage, errorMessage])

  const openHistory = useCallback((record) => {
    setSelectedRecord(record)
    recordHistoryModal.show()
  }, [recordHistoryModal])

  const openDelete = useCallback((record) => {
    setSelectedRecord(record)
    deleteConfirmModal.show()
  }, [deleteConfirmModal])

  const closeHistory = useCallback(() => {
    recordHistoryModal.hide()
    setSelectedRecord(null)
  }, [recordHistoryModal])

  const closeDelete = useCallback(() => {
    deleteConfirmModal.hide()
    setSelectedRecord(null)
  }, [deleteConfirmModal])

  return {
    selectedRecord,
    setSelectedRecord,
    recordHistoryModal: {
      open: recordHistoryModal.open,
      show: openHistory,
      hide: closeHistory,
    },
    deleteConfirmModal: {
      open: deleteConfirmModal.open,
      show: openDelete,
      hide: closeDelete,
      submitting: deleteSubmitting,
      confirm: handleConfirmDelete,
    },
  }
}

export default useRecordActions
