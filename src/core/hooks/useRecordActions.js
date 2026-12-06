'use client'

import React, { useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import NProgress from 'nprogress'
import { useModal } from './useModalView'
import { showToast } from '../utils/toast'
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
    rowKey,
    selectedCompany,
    urlCompanyKey = 'company',
    deleteApiFn,
    historyApiFn,
    modelHistoryApiFn,
    successMessage = `${modelName} deleted successfully.`,
    errorMessage = `Failed to delete ${modelName.toLowerCase()}.`,
    onDeleteSuccess,
    recordLabel,
    deleteMessage,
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

  const getRowId = useCallback(
    (rec) => {
      if (rec === undefined || rec === null) return undefined
      if (typeof rec !== 'object') return rec
      return (rowKey ? rec[rowKey] : undefined) ?? rec.id ?? rec.pk
    },
    [rowKey]
  )

  const handleConfirmDelete = useCallback(async () => {
    if (!selectedRecord || !deleteApiFnRef.current) return
    setDeleteSubmitting(true)
    try {
      await deleteApiFnRef.current(getRowId(selectedRecord))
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
  }, [selectedRecord, getRowId, successMessage, errorMessage])

  const openHistory = useCallback((record) => {
    const candidate = record !== undefined && record !== null ? record : optionsRecord
    if (candidate !== undefined && candidate !== null) {
      let normalizedRecord = candidate
      if (typeof candidate === 'object') {
        const resolvedId = getRowId(candidate)
        if (!candidate.id && resolvedId !== undefined) {
          normalizedRecord = { ...candidate, id: resolvedId }
        }
      } else {
        normalizedRecord = { id: candidate, pk: candidate }
      }
      setSelectedRecord(normalizedRecord)
    }
    recordHistoryModal.show()
  }, [recordHistoryModal, optionsRecord, getRowId])

  const openDelete = useCallback((record) => {
    const candidate = record !== undefined && record !== null ? record : optionsRecord
    if (candidate !== undefined && candidate !== null) {
      let normalizedRecord = candidate
      if (typeof candidate === 'object') {
        const resolvedId = getRowId(candidate)
        if (!candidate.id && resolvedId !== undefined) {
          normalizedRecord = { ...candidate, id: resolvedId }
        }
      } else {
        normalizedRecord = { id: candidate, pk: candidate }
      }
      setSelectedRecord(normalizedRecord)
    }
    deleteConfirmModal.show()
  }, [deleteConfirmModal, optionsRecord, getRowId])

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
    const rowId = getRowId(row)
    if (!row || !rowId || !basePath) return
    const companyQuery = selectedCompany
      ? `?${urlCompanyKey}=${selectedCompany}`
      : ''
    try {
      NProgress?.start?.();
    } catch (_) {}
    router.push(`${basePath}/${rowId}${companyQuery}`)
  }, [router, basePath, selectedCompany, urlCompanyKey, getRowId])

  return {
    selectedRecord,
    setSelectedRecord,
    modelName,
    deleteApiFn,
    historyApiFn,
    modelHistoryApiFn,
    recordLabel,
    deleteMessage,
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
    deleteMessage,
  } = recordActions

  const getRecordLabel = () => {
    if (!selectedRecord) return ''
    try {
      if (typeof recordLabel === 'function') {
        const res = recordLabel(selectedRecord)
        return res !== undefined && res !== null ? String(res).trim() : ''
      }
      if (
        typeof recordLabel === 'string' &&
        selectedRecord[recordLabel] !== undefined &&
        selectedRecord[recordLabel] !== null
      ) {
        return String(selectedRecord[recordLabel]).trim()
      }
    } catch (err) {
      console.error('Error resolving recordLabel in ModuleActionModals:', err)
    }
    return ''
  }

  const label = getRecordLabel()
  // Anti-bug safeguard: Ensure label does not duplicate modelName (e.g. "Salary Appraisal Setting 'Salary Appraisal Setting'")
  const hasDistinctLabel = Boolean(label && label.toLowerCase() !== modelName.toLowerCase())

  // Resolve delete confirmation message with full override support:
  // 1. Explicit deleteMessage function
  // 2. Explicit deleteMessage string
  // 3. Dynamic default with distinct label quoted
  // 4. Clean generic default with modelName alone
  const resolveDeleteMessage = () => {
    if (typeof deleteMessage === 'function') {
      try {
        return deleteMessage(selectedRecord, modelName, label)
      } catch (err) {
        console.error('Error executing deleteMessage override:', err)
      }
    }
    if (typeof deleteMessage === 'string' && deleteMessage.trim()) {
      return deleteMessage.trim()
    }
    return hasDistinctLabel
      ? `Are you sure you want to permanently delete ${modelName.toLowerCase()} "${label}"?`
      : `Are you sure you want to permanently delete this ${modelName.toLowerCase()}?`
  }

  const finalDeleteMessage = resolveDeleteMessage()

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
          modelName={hasDistinctLabel ? `${modelName}: ${label}` : modelName}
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
          message={finalDeleteMessage}
          submitting={deleteConfirmModal.submitting}
        />
      )}
    </>
  )
}

export default useRecordActions
