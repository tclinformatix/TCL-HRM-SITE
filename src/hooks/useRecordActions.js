'use client'

import React, { useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

/**
 * Custom hook to handle common row actions (delete, row history, model history, view detail navigation)
 * and manage their respective modal/navigation states dynamically.
 *
 * @param {Object} options
 * @param {string} [options.modelName='Record'] - Human-readable name of the model
 * @param {string} [options.basePath] - Optional base route path for detail view navigation (e.g. '/inventory-management/stock-adjustment')
 * @param {string} [options.selectedCompany] - Optional company ID to append as a query param when navigating
 * @param {string} [options.urlCompanyKey='company'] - Optional query parameter key for company
 * @param {Function} [options.deleteApiFn] - Optional API function to delete a record
 * @param {Function} [options.historyApiFn] - Optional API function to fetch record history
 * @param {Function} [options.modelHistoryApiFn] - Optional API function to fetch model history
 * @param {string} [options.successMessage] - Optional custom delete success message
 * @param {string} [options.errorMessage] - Optional custom delete error message
 * @param {Function} [options.onDeleteSuccess] - Optional callback after successful deletion
 * @param {Function} [options.recordLabel] - Optional custom selector to get record identifier label
 */
export function useRecordActions(options = {}) {
  const {
    modelName = 'Record',
    basePath,
    selectedCompany,
    urlCompanyKey = 'company',
    deleteApiFn,
    historyApiFn,
    modelHistoryApiFn,
    successMessage = `${modelName} deleted successfully.`,
    errorMessage = `Failed to delete ${modelName.toLowerCase()}.`,
    onDeleteSuccess,
    recordLabel,
    record: optionsRecord,
  } = options

  const router = useRouter()
  const [selectedRecord, setSelectedRecord] = useState(null)

  // Manage modals using standard workspace useModal hook
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const deleteConfirmModal = useModal()
  const [deleteSubmitting, setDeleteSubmitting] = useState(false)

  const deleteApiFnRef = useRef(deleteApiFn)
  deleteApiFnRef.current = deleteApiFn

  const onDeleteSuccessRef = useRef(onDeleteSuccess)
  onDeleteSuccessRef.current = onDeleteSuccess

  const handleConfirmDelete = useCallback(async () => {
    if (!selectedRecord || !deleteApiFnRef.current) return
    setDeleteSubmitting(true)
    try {
      await deleteApiFnRef.current(selectedRecord.id)
      showToast(successMessage, 'success')
      const deletedRecord = selectedRecord
      deleteConfirmModal.hide()
      setSelectedRecord(null)
      onDeleteSuccessRef.current?.(deletedRecord)
    } catch (err) {
      showToast(err.message || errorMessage, 'danger')
    } finally {
      setDeleteSubmitting(false)
    }
  }, [selectedRecord, successMessage, errorMessage])

  const openHistory = useCallback((record) => {
    const candidate = record !== undefined && record !== null ? record : optionsRecord
    if (candidate !== undefined && candidate !== null) {
      let normalizedRecord = candidate
      if (typeof candidate === 'object') {
        if (!candidate.id && candidate.pk) {
          normalizedRecord = { ...candidate, id: candidate.pk }
        }
      } else {
        normalizedRecord = { id: candidate, pk: candidate }
      }
      setSelectedRecord(normalizedRecord)
    }
    recordHistoryModal.show()
  }, [recordHistoryModal, optionsRecord])

  const openDelete = useCallback((record) => {
    const candidate = record !== undefined && record !== null ? record : optionsRecord
    if (candidate !== undefined && candidate !== null) {
      let normalizedRecord = candidate
      if (typeof candidate === 'object') {
        if (!candidate.id && candidate.pk) {
          normalizedRecord = { ...candidate, id: candidate.pk }
        }
      } else {
        normalizedRecord = { id: candidate, pk: candidate }
      }
      setSelectedRecord(normalizedRecord)
    }
    deleteConfirmModal.show()
  }, [deleteConfirmModal, optionsRecord])

  const closeHistory = useCallback(() => {
    recordHistoryModal.hide()
    setSelectedRecord(null)
  }, [recordHistoryModal])

  const closeDelete = useCallback(() => {
    deleteConfirmModal.hide()
    setSelectedRecord(null)
  }, [deleteConfirmModal])

  // Generic navigation handler to detail pages
  const handleView = useCallback((row) => {
    if (!row || (!row.id && !row.pk) || !basePath) return
    const rowId = row.id || row.pk
    const companyQuery = selectedCompany
      ? `?${urlCompanyKey}=${selectedCompany}`
      : ''
    router.push(`${basePath}/${rowId}${companyQuery}`)
  }, [router, basePath, selectedCompany, urlCompanyKey])

  return {
    selectedRecord,
    setSelectedRecord,
    modelName,
    deleteApiFn,
    historyApiFn,
    modelHistoryApiFn,
    recordLabel,
    handleView,
    openDelete,
    openHistory,
    modelHistoryModal: {
      open: modelHistoryModal.open,
      show: modelHistoryModal.show,
      hide: modelHistoryModal.hide,
    },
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

/**
 * Companion component to render appropriate modals based on configuration
 * supplied by the useRecordActions hook.
 *
 * @param {Object} props
 * @param {Object} props.recordActions - The return value of useRecordActions hook
 */
export function ModuleActionModals({ recordActions }) {
  if (!recordActions) return null

  const {
    selectedRecord,
    modelHistoryModal,
    recordHistoryModal,
    deleteConfirmModal,
    modelName,
    deleteApiFn,
    historyApiFn,
    modelHistoryApiFn,
    recordLabel,
  } = recordActions

  const getRecordLabel = () => {
    if (!selectedRecord) return ''
    if (typeof recordLabel === 'function') {
      const res = recordLabel(selectedRecord)
      if (res) return res
    }
    return (
      selectedRecord.title ||
      selectedRecord.name ||
      selectedRecord.notice_period_name ||
      selectedRecord.grade_name ||
      selectedRecord.structure_name ||
      selectedRecord.allowance_name ||
      selectedRecord.deduction_name ||
      selectedRecord.bonus_name ||
      selectedRecord.issue_no ||
      selectedRecord.transfer_no ||
      selectedRecord.adjustment_no ||
      selectedRecord.debit_note_no ||
      selectedRecord.employee_details?.employee_full_name ||
      selectedRecord.employee_name ||
      modelName ||
      'this record'
    )
  }

  const label = getRecordLabel()

  return (
    <>
      {/* Model History Modal */}
      {modelHistoryApiFn && (
        <HistoryViewModal
          show={modelHistoryModal.open}
          onHide={modelHistoryModal.hide}
          fetchData={modelHistoryApiFn}
          modelName={modelName}
        />
      )}

      {/* Row/Record History Modal */}
      {historyApiFn && (
        <RecordHistoryModal
          show={recordHistoryModal.open}
          onHide={recordHistoryModal.hide}
          fetchData={() => {
            const id =
              selectedRecord?.id ??
              selectedRecord?.pk ??
              (typeof selectedRecord === 'string' || typeof selectedRecord === 'number'
                ? selectedRecord
                : undefined)
            return historyApiFn(id)
          }}
          modelName={label && label !== modelName ? `${modelName}: ${label}` : modelName}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteApiFn && (
        <ActionConfirmModal
          show={deleteConfirmModal.open}
          onHide={deleteConfirmModal.hide}
          onConfirm={deleteConfirmModal.confirm}
          actionName="Delete"
          variant="danger"
          message={
            label && label !== modelName && label !== 'this record'
              ? `Are you sure you want to permanently delete ${modelName.toLowerCase()} "${label}"?`
              : `Are you sure you want to permanently delete this ${modelName.toLowerCase()}?`
          }
          submitting={deleteConfirmModal.submitting}
        />
      )}
    </>
  )
}

export default useRecordActions
