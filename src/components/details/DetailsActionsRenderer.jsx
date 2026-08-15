'use client'

import React, { useState, useCallback } from 'react'
import { Dropdown, Form, Modal } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EditButton from '@/components/ui/buttons/EditButton'
import DeleteButton from '@/components/ui/buttons/DeleteButton'
import HistoryButton from '@/components/ui/HistoryButton'
import SubmitButton from '@/components/ui/SubmitButton'
import ResubmitButton from '@/components/ui/ResubmitButton'
import ReverseButton from '@/components/ui/ReverseButton'
import PublishButton from '@/components/ui/PublishButton'
import CancelButton from '@/components/ui/CancelButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'

/**
 * A highly reusable action button renderer component.
 * Checks the rendering logic for all details page buttons (submit, resubmit, reverse, publish, cancel, exportPdf, exportExcel, edit, delete, history)
 * based on the passed `actions` array and permission/API states, managing all modal states internally.
 */

// Canonical render order: neutral/utility actions leftmost, negative/undo actions in the
// middle, forward/workflow-progressing actions rightmost (ending on the strongest positive
// action). Enforced regardless of the order the `actions` prop lists them in, so every
// consumer renders consistently.
const ACTION_ORDER = ['history', 'export', 'edit', 'cancel', 'reverse', 'delete', 'reopen', 'resubmit', 'submit', 'publish', 'revise']
export default function DetailsActionsRenderer({
  record,
  can,
  api,
  id,
  modelName = '',
  actions = ['history', 'exportPdf', 'exportExcel', 'edit', 'cancel', 'reverse', 'delete', 'reopen', 'resubmit', 'submit', 'publish', 'revise'],

  onWorkflowSuccess,
  enableWorkflow,
  requireReversalReason = true,
  reverseLabel = 'Reverse',
  reverseIcon = 'solar:restart-broken',
  reverseVariant = 'soft-danger',
  workflowType = 'submit-reverse',

  isEditing = false,
  setIsEditing,
  editLabel = 'Edit',
  editIcon = 'solar:pen-2-broken',
  editVariant = 'soft-warning',

  onDelete,
  onDeleteSuccess,
  onDeleteConfirm,
  deleteTitle,
  deleteMessage,
  deleteItemName,
  deleteLabel = 'Delete',
  deleteVariant = 'soft-danger',

  historyFetchData,
  historyModelName = '',
  historyLabel = 'History',
  historyVariant = 'soft-secondary',

  // Custom permission and visibility overrides
  canSubmit,
  canUpdate,
  canDelete,
  canHistory,
  showDelete = true,
  showHistory = true,

  submitIcon = 'solar:check-circle-broken',
  resubmitIcon = 'solar:check-circle-broken',

  // When true, "Export PDF" opens the PDF in a new browser tab instead of
  // triggering an immediate file download. Opt-in per page; defaults to download.
  exportPdfInNewTab = false,

  // Label on the export control. Pages whose export is one specific named
  // document ("Download Loan Statement") say so; the default keeps every
  // existing call site reading "Export".
  exportLabel = 'Export',

  size = 'sm',
  className = '',
  onExportPdf,
  onExportExcel,
}) {
  const targetId = id || record?.id
  const resolvedModelName = modelName || 'Record'

  // Modals & Action Loaders States
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [showResubmitModal, setShowResubmitModal] = useState(false)
  const [showReverseModal, setShowReverseModal] = useState(false)
  const [showPublishModal, setShowPublishModal] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [showReviseModal, setShowReviseModal] = useState(false)
  const [showReopenModal, setShowReopenModal] = useState(false)

  const [localSubmitting, setLocalSubmitting] = useState(false)
  const [activeAction, setActiveAction] = useState(null) // 'submit', 'resubmit', 'reopen', 'reverse', 'publish', 'cancel'
  const [reversalReason, setReversalReason] = useState('')

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [exportingExcel, setExportingExcel] = useState(false)
  const [exportMenuOpen, setExportMenuOpen] = useState(false)

  // API Checkers
  const apiSubmit = api && (api.submitApproval || api.submit || api.submitJournal || api.submitRequisition || api.submitMessFoodingHeader)
  const apiResubmit = api && (api.resubmit || api.resubmitApproval || api.submit || api.submitApproval)
  const apiReopen = api && (api.reopen || api.reopenRequisition)
  const apiReverse = api && api.reverse
  const hasPublishApi = api && typeof api.publish === 'function'
  const hasCancelApi = api && typeof api.cancel === 'function'
  const hasExportPdfApi = onExportPdf || (api && (typeof api.exportPdf === 'function' || typeof api.getExport === 'function' || typeof api.export === 'function'))
  const hasExportExcelApi = onExportExcel || (api && (typeof api.exportExcel === 'function' || typeof api.getExportExcel === 'function' || typeof api.excelExport === 'function'))
  const apiDelete = onDelete || (api && (api.delete || api.deleteRecord || api.deleteCategory || api.deleteTransfer || api.deleteItem || api.deleteIssue))
  const apiHistory = historyFetchData || (api && (api.getHistory || api.getPoHistory || api.getTransferHistory || api.getAdjustmentHistory || api.getHistoryList))
  const apiRevise = api && (api.revise || api.resubmitAfterApproved || api.reviseBudget || api.reviseHeader)

  // Workflow Resolver
  const resolvedEnableWorkflow = enableWorkflow !== undefined ? enableWorkflow : !!onWorkflowSuccess

  // Permission Checkers
  const resolvedCanSubmit = (canSubmit !== undefined ? canSubmit : (can?.submit || false)) && resolvedEnableWorkflow
  const resolvedCanResubmit = (can?.resubmit || false) && resolvedEnableWorkflow
  // Reopen is opt-in: only shown when the backend explicitly returns record.can_reopen
  // (see resolvedCanReopenDetail below) AND the api exposes a reopen method.
  const resolvedCanReopen = (can?.update || can?.submit || false) && resolvedEnableWorkflow
  const resolvedCanReverse = (can?.reverse || false) && resolvedEnableWorkflow
  const resolvedCanPublish = (can?.publish !== undefined ? can.publish : true) && record?.can_publish
  const resolvedCanCancel = (can?.cancel !== undefined ? can.cancel : true) && record?.can_cancel
  const resolvedCanExport = can?.export !== undefined ? can.export : true
  const resolvedCanExcelExport = can?.excelExport || can?.excel_export || can?.exportExcel || false
  const resolvedStatus = (record?.status || record?.status_display || record?.comparison_status || record?.requisition_status || '').toUpperCase()
  const isDraftOrNoStatus = resolvedStatus ? (resolvedStatus === 'DRAFT') : true

  const resolvedCanUpdate = canUpdate !== undefined
    ? canUpdate
    : (can?.update || false) && (record?.can_edit ?? record?.can_update ?? isDraftOrNoStatus)

  const resolvedCanDelete = showDelete && (
    canDelete !== undefined
      ? canDelete
      : (can?.delete || false) && (record?.can_delete ?? isDraftOrNoStatus)
  )
  const resolvedCanHistory = showHistory && !!apiHistory && (
    canHistory !== undefined
      ? canHistory
      : (can?.auditView || false)
  )
  const resolvedCanRevise = (can?.submit || false) && !!record?.can_resubmit_after_approved

  // Detail/Record State Checks
  const resolvedCanSubmitDetail = record ? (record.can_submit ?? (resolvedStatus ? resolvedStatus === 'DRAFT' : true)) : false
  const resolvedCanResubmitDetail = record ? !!record.can_resubmit : false
  // Require explicit backend opt-in — no status fallback, so other modules are unaffected.
  const resolvedCanReopenDetail = record?.can_reopen ?? false
  const resolvedCanReverseDetail = record ? !!record.can_reverse : false

  // Fallbacks Dynamic Generation
  const recordName = record?.name || record?.title || record?.po_no || record?.transfer_no || record?.adjustment_no || record?.count_no || record?.received_no || record?.grn_no || record?.inspection_no || record?.issue_no || record?.note_no || record?.debit_note_no || record?.opening_stock_no || record?.reference_no || record?.requisition_no || record?.no || record?.code || ''
  const resolvedDeleteItemName = deleteItemName || recordName || ''
  const resolvedHistoryModelName = historyModelName || (modelName ? `${modelName}: ${recordName}` : '')
  const resolvedDeleteTitle = deleteTitle || `Delete ${resolvedModelName}`
  const resolvedDeleteMessage = deleteMessage || `Are you sure you want to permanently delete this ${resolvedModelName.toLowerCase()}?`

  // Callback handlers
  const handleConfirmSubmit = async () => {
    setLocalSubmitting(true)
    setActiveAction('submit')
    try {
      await apiSubmit(targetId)
      showToast(`${resolvedModelName} submitted for approval successfully.`, 'success')
      setShowSubmitModal(false)
      if (onWorkflowSuccess) await onWorkflowSuccess()
    } catch (err) {
      showToast(err.message || `Failed to submit ${resolvedModelName.toLowerCase()}.`, 'danger')
    } finally {
      setLocalSubmitting(false)
      setActiveAction(null)
    }
  }

  const handleConfirmResubmit = async () => {
    setLocalSubmitting(true)
    setActiveAction('resubmit')
    try {
      await apiResubmit(targetId)
      showToast(`${resolvedModelName} resubmitted for approval successfully.`, 'success')
      setShowResubmitModal(false)
      if (onWorkflowSuccess) await onWorkflowSuccess()
    } catch (err) {
      showToast(err.message || `Failed to resubmit ${resolvedModelName.toLowerCase()}.`, 'danger')
    } finally {
      setLocalSubmitting(false)
      setActiveAction(null)
    }
  }

  const handleConfirmReopen = async () => {
    setLocalSubmitting(true)
    setActiveAction('reopen')
    try {
      await apiReopen(targetId)
      showToast(`${resolvedModelName} reopened for revision successfully.`, 'success')
      setShowReopenModal(false)
      if (onWorkflowSuccess) await onWorkflowSuccess()
    } catch (err) {
      showToast(err.message || `Failed to reopen ${resolvedModelName.toLowerCase()}.`, 'danger')
    } finally {
      setLocalSubmitting(false)
      setActiveAction(null)
    }
  }

  const handleConfirmReverse = async () => {
    if (requireReversalReason && !reversalReason.trim()) {
      showToast('Please provide a reversal reason.', 'warning')
      return
    }
    setLocalSubmitting(true)
    setActiveAction('reverse')
    try {
      if (requireReversalReason) {
        await apiReverse(targetId, reversalReason.trim())
      } else {
        await apiReverse(targetId)
      }
      showToast(`${resolvedModelName} reversed successfully.`, 'success')
      setShowReverseModal(false)
      setReversalReason('')
      if (onWorkflowSuccess) await onWorkflowSuccess()
    } catch (err) {
      showToast(err.message || `Failed to reverse ${resolvedModelName.toLowerCase()}.`, 'danger')
    } finally {
      setLocalSubmitting(false)
      setActiveAction(null)
    }
  }

  const handlePublishConfirm = async () => {
    setLocalSubmitting(true)
    setActiveAction('publish')
    try {
      const res = await api.publish(targetId)
      showToast(`${resolvedModelName} published successfully.`, 'success')
      setShowPublishModal(false)
      if (onWorkflowSuccess) await onWorkflowSuccess(res?.data || res)
    } catch (err) {
      showToast(err.message || `Failed to publish ${resolvedModelName.toLowerCase()}.`, 'danger')
    } finally {
      setLocalSubmitting(false)
      setActiveAction(null)
    }
  }

  const handleCancelConfirm = async () => {
    setLocalSubmitting(true)
    setActiveAction('cancel')
    try {
      const res = await api.cancel(targetId)
      showToast(`${resolvedModelName} cancelled successfully.`, 'success')
      setShowCancelModal(false)
      if (onWorkflowSuccess) await onWorkflowSuccess(res?.data || res)
    } catch (err) {
      showToast(err.message || `Failed to cancel ${resolvedModelName.toLowerCase()}.`, 'danger')
    } finally {
      setLocalSubmitting(false)
      setActiveAction(null)
    }
  }

  const handleConfirmRevise = async () => {
    setLocalSubmitting(true)
    setActiveAction('revise')
    try {
      await apiRevise(targetId)
      showToast(`${resolvedModelName} revised successfully.`, 'success')
      setShowReviseModal(false)
      if (onWorkflowSuccess) await onWorkflowSuccess()
    } catch (err) {
      showToast(err.message || `Failed to revise ${resolvedModelName.toLowerCase()}.`, 'danger')
    } finally {
      setLocalSubmitting(false)
      setActiveAction(null)
    }
  }

  const handleExportPdf = async () => {
    if (onExportPdf) {
      onExportPdf()
      return
    }
    setExportingPdf(true)
    if (exportPdfInNewTab && api?.pdfPreviewSource) {
      try {
        openPdfPreview({
          source: api.pdfPreviewSource,
          id: targetId,
        })
        showToast(`${resolvedModelName} exported to PDF successfully.`, 'success')
      } catch (err) {
        showToast(err.message || `Failed to export ${resolvedModelName.toLowerCase()} to PDF.`, 'danger')
      } finally {
        setExportingPdf(false)
      }
      return
    }

    // Open the tab synchronously (inside the click gesture) so it isn't blocked
    // by the popup blocker while the blob is being fetched.
    const newTab = exportPdfInNewTab ? window.open('', '_blank') : null
    try {
      const exportFn = api.exportPdf || api.getExport || api.export
      const result = await exportFn(targetId)
      const blob = result?.blob instanceof Blob ? result.blob : result
      const responseFilename = result?.filename || ''
      // Ensure the blob is typed as PDF so the browser renders it inline.
      const pdfBlob = blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' })
      const fileRecordName = record?.comparison_no || record?.po_no || record?.challan_no || record?.requisition_no || record?.no || record?.code || targetId || ''
      const filename = responseFilename || `${modelName ? modelName.replace(/\s+/g, '_') : 'Export'}_${fileRecordName}.pdf`
      // A blob URL backed by a File preserves its name for the browser's native
      // PDF viewer, unlike a URL created from an anonymous Blob.
      const pdfFile = new File([pdfBlob], filename, { type: 'application/pdf' })
      const url = window.URL.createObjectURL(pdfFile)

      if (exportPdfInNewTab) {
        if (newTab) {
          newTab.location = url
        } else {
          // Popup was blocked — best-effort fallback.
          window.open(url, '_blank')
        }
        // Revoke after the viewer has loaded the named File.
        setTimeout(() => window.URL.revokeObjectURL(url), 60000)
      } else {
        const a = document.createElement('a')
        a.href = url
        a.download = filename
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
      showToast(`${resolvedModelName} exported to PDF successfully.`, 'success')
    } catch (err) {
      if (newTab) newTab.close()
      showToast(err.message || `Failed to export ${resolvedModelName.toLowerCase()} to PDF.`, 'danger')
    } finally {
      setExportingPdf(false)
    }
  }

  const handleExportExcel = async () => {
    if (onExportExcel) {
      onExportExcel()
      return
    }
    setExportingExcel(true)
    try {
      const exportFn = api.exportExcel || api.getExportExcel || api.excelExport
      const result = await exportFn(targetId)
      const blob = result?.blob instanceof Blob ? result.blob : result
      const responseFilename = result?.filename || ''
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const fileRecordName = record?.comparison_no || record?.po_no || record?.challan_no || record?.no || record?.code || targetId || ''
      a.download = responseFilename || `${modelName ? modelName.replace(/\s+/g, '_') : 'Export'}_${fileRecordName}.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      showToast(`${resolvedModelName} exported to Excel successfully.`, 'success')
    } catch (err) {
      showToast(err.message || `Failed to export ${resolvedModelName.toLowerCase()} to Excel.`, 'danger')
    } finally {
      setExportingExcel(false)
    }
  }

  const handleConfirmDelete = useCallback(async () => {
    if (onDeleteConfirm) {
      onDeleteConfirm()
      return
    }

    const resolvedOnDelete = onDelete || (apiDelete ? () => apiDelete(targetId) : null)
    if (!resolvedOnDelete) {
      // No delete function was discovered on `api` (its method name isn't in the list
      // above) and no `onDelete` was passed. Fail loudly instead of silently doing
      // nothing — a silent return here is exactly what made the material-issue detail
      // delete look broken.
      console.warn(
        `[DetailsActionsRenderer] Delete is enabled for "${resolvedModelName}" but no delete ` +
        `function was found — pass onDelete, or expose one of delete/deleteRecord/deleteIssue/... on api.`
      )
      setDeleteError('Delete is not wired up for this record. Please contact support.')
      return
    }

    setDeleting(true)
    setDeleteError('')
    try {
      await resolvedOnDelete()
      setDeleteOpen(false)
      showToast(`${resolvedModelName} deleted successfully.`, 'success')
      if (onDeleteSuccess) {
        onDeleteSuccess()
      }
    } catch (err) {
      setDeleteError(err.message || `Failed to delete ${resolvedModelName.toLowerCase()}.`)
    } finally {
      setDeleting(false)
    }
  }, [onDelete, onDeleteConfirm, onDeleteSuccess, apiDelete, targetId, resolvedModelName])

  // Resolve custom/api fetch functions
  const resolvedHistoryFetchData = historyFetchData || (apiHistory ? () => apiHistory(targetId) : null)

  const renderActionButton = (actionName) => {
    switch (actionName) {
      case 'workflow':
        return (
          <React.Fragment key="action-workflow">
            {renderActionButton('submit')}
            {renderActionButton('resubmit')}
            {renderActionButton('reverse')}
          </React.Fragment>
        )

      case 'submit':
        if (!resolvedCanSubmit || !resolvedCanSubmitDetail || !apiSubmit || isEditing) return null
        return (
          <SubmitButton
            key="action-submit"
            variant="success"
            size={size}
            onClick={() => setShowSubmitModal(true)}
            loading={localSubmitting && activeAction === 'submit'}
            icon={submitIcon}
            label="Submit"
          />
        )

      case 'resubmit':
        if (!resolvedCanResubmit || !resolvedCanResubmitDetail || !apiResubmit || isEditing) return null
        return (
          <ResubmitButton
            key="action-resubmit"
            variant="info"
            size={size}
            onClick={() => setShowResubmitModal(true)}
            loading={localSubmitting && activeAction === 'resubmit'}
            icon={resubmitIcon}
            label="Resubmit"
          />
        )

      case 'reopen':
        if (!resolvedCanReopen || !resolvedCanReopenDetail || !apiReopen || isEditing) return null
        return (
          <AppButton
            key="action-reopen"
            variant="soft-warning"
            size={size}
            onClick={() => setShowReopenModal(true)}
            loading={localSubmitting && activeAction === 'reopen'}
            icon="solar:restart-broken"
          >
            <span>Reopen for Revision</span>
          </AppButton>
        )

      case 'reverse':
        if (!resolvedCanReverse || !resolvedCanReverseDetail || !apiReverse || isEditing) return null
        return (
          <ReverseButton
            key="action-reverse"
            variant={reverseVariant}
            size={size}
            onClick={() => setShowReverseModal(true)}
            loading={localSubmitting && activeAction === 'reverse'}
            icon={reverseIcon}
            label={reverseLabel}
          />
        )

      case 'publish':
        if (!hasPublishApi || !resolvedCanPublish || isEditing) return null
        return (
          <PublishButton
            key="action-publish"
            variant="soft-success"
            size={size}
            onClick={() => setShowPublishModal(true)}
            loading={localSubmitting && activeAction === 'publish'}
            label="Publish"
          />
        )

      case 'cancel':
        if (!hasCancelApi || !resolvedCanCancel || isEditing) return null
        return (
          <CancelButton
            key="action-cancel"
            variant="soft-danger"
            size={size}
            onClick={() => setShowCancelModal(true)}
            loading={localSubmitting && activeAction === 'cancel'}
            label="Cancel"
          />
        )

      case 'exportPdf':
      case 'export_pdf':
      case 'exportExcel':
      case 'export_excel':
        return null

      case 'export': {
        const canExportPdf = (actionsList.includes('export') || actionsList.includes('exportPdf') || actionsList.includes('export_pdf')) && hasExportPdfApi && resolvedCanExport
        const canExportExcel = (actionsList.includes('export') || actionsList.includes('exportExcel') || actionsList.includes('export_excel')) && hasExportExcelApi && resolvedCanExcelExport
        if ((!canExportPdf && !canExportExcel) || isEditing) return null

        // With only one export available there is nothing to choose, so a
        // dropdown is a menu of one. Render the action directly instead — which
        // is also what lets a page label it with the document's real name.
        if (canExportPdf !== canExportExcel) {
          const onlyPdf = canExportPdf
          return (
            <AppButton
              key="action-export"
              variant="soft-primary"
              size={size}
              className="d-inline-flex align-items-center text-nowrap gap-1"
              loading={exportingPdf || exportingExcel}
              disabled={exportingPdf || exportingExcel}
              icon="solar:download-minimalistic-broken"
              onClick={onlyPdf ? handleExportPdf : handleExportExcel}
            >
              <span>{exportLabel}</span>
            </AppButton>
          )
        }

        return (
          <Dropdown
            key="action-export"
            show={exportMenuOpen}
            onToggle={setExportMenuOpen}
            align="end"
          >
            <Dropdown.Toggle
              as={AppButton}
              variant="soft-primary"
              size={size}
              loading={exportingPdf || exportingExcel}
              icon="solar:download-minimalistic-broken"
              className="export-dropdown-toggle"
            >
              <span>{exportLabel}</span>
              <IconifyIcon icon="solar:alt-arrow-down-linear" className="fs-14 ms-1" />
            </Dropdown.Toggle>
            <Dropdown.Menu className="py-1 shadow-sm">
              {canExportPdf && (
                <Dropdown.Item
                  onClick={handleExportPdf}
                  disabled={exportingPdf || exportingExcel}
                  className="d-flex align-items-center gap-2"
                >
                  <IconifyIcon icon="solar:file-text-broken" className="fs-17 text-danger" />
                  <span>Export PDF</span>
                </Dropdown.Item>
              )}
              {canExportExcel && (
                <Dropdown.Item
                  onClick={handleExportExcel}
                  disabled={exportingPdf || exportingExcel}
                  className="d-flex align-items-center gap-2"
                >
                  <IconifyIcon icon="solar:document-add-broken" className="fs-17 text-success" />
                  <span>Export Excel</span>
                </Dropdown.Item>
              )}
            </Dropdown.Menu>
            <style jsx global>{`
              .export-dropdown-toggle::after {
                display: none !important;
              }
            `}</style>
          </Dropdown>
        )
      }

      case 'edit':
        if (!resolvedCanUpdate || !setIsEditing || isEditing) return null
        return (
          <EditButton
            key="action-edit"
            variant={editVariant}
            size={size}
            className="d-inline-flex align-items-center text-nowrap gap-1"
            onClick={() => setIsEditing(true)}
            label={editLabel}
          />
        )

      case 'delete':
        if (!resolvedCanDelete || isEditing) return null
        return (
          <DeleteButton
            key="action-delete"
            variant={deleteVariant}
            size={size}
            className="d-inline-flex align-items-center text-nowrap gap-1"
            onClick={() => setDeleteOpen(true)}
            disabled={deleting}
            label={deleteLabel}
          />
        )

      case 'revise':
        if (!resolvedCanRevise || !apiRevise || isEditing) return null
        return (
          <AppButton
            key="action-revise"
            variant="soft-warning"
            size={size}
            onClick={() => setShowReviseModal(true)}
            loading={localSubmitting && activeAction === 'revise'}
            icon="solar:pen-new-square-broken"
          >
            {localSubmitting && activeAction === 'revise' ? 'Revising...' : 'Revise'}
          </AppButton>
        )

      case 'history':
        if (!resolvedCanHistory || !resolvedHistoryFetchData || isEditing) return null
        return (
          <HistoryButton
            key="action-history"
            variant={historyVariant}
            size={size}
            className="d-inline-flex align-items-center text-nowrap gap-1"
            onClick={() => setHistoryOpen(true)}
            label={historyLabel}
          />
        )

      default:
        return null
    }
  }

  const actionsList = Array.isArray(actions) ? actions : []

  // Consolidate export actions (exportPdf, exportExcel, export) into a single 'export' dropdown action
  const consolidatedActions = []
  let addedExport = false

  for (const act of actionsList) {
    if (['export', 'exportPdf', 'export_pdf', 'exportExcel', 'export_excel'].includes(act)) {
      if (!addedExport) {
        consolidatedActions.push('export')
        addedExport = true
      }
    } else {
      consolidatedActions.push(act)
    }
  }

  const filteredActions = consolidatedActions
    .filter((act) => act !== 'history')
    .sort((a, b) => ACTION_ORDER.indexOf(a) - ACTION_ORDER.indexOf(b))
  const hasHistory = actionsList.includes('history') || resolvedCanHistory

  return (
    <>
      <div className={`d-flex flex-nowrap align-items-center gap-2 ${className}`}>
        {hasHistory && renderActionButton('history')}
        {filteredActions.map((act) => renderActionButton(act))}
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <ActionConfirmModal
          show={showSubmitModal}
          onHide={() => !localSubmitting && setShowSubmitModal(false)}
          onConfirm={handleConfirmSubmit}
          actionName="Submit"
          variant="success"
          message={`Are you sure you want to submit this ${resolvedModelName.toLowerCase()} for approval?`}
          icon={submitIcon}
          submitting={localSubmitting && activeAction === 'submit'}
        />
      )}

      {/* Resubmit Confirmation Modal */}
      {showResubmitModal && (
        <ActionConfirmModal
          show={showResubmitModal}
          onHide={() => !localSubmitting && setShowResubmitModal(false)}
          onConfirm={handleConfirmResubmit}
          actionName="Resubmit"
          variant="info"
          message={`Are you sure you want to resubmit this ${resolvedModelName.toLowerCase()} for approval?`}
          icon={resubmitIcon}
          submitting={localSubmitting && activeAction === 'resubmit'}
        />
      )}

      {/* Reopen Confirmation Modal */}
      {showReopenModal && (
        <ActionConfirmModal
          show={showReopenModal}
          onHide={() => !localSubmitting && setShowReopenModal(false)}
          onConfirm={handleConfirmReopen}
          actionName="Reopen for Revision"
          variant="warning"
          message={`Are you sure you want to reopen this ${resolvedModelName.toLowerCase()} for revision? This moves it back to Draft so it can be edited and resubmitted.`}
          icon="solar:restart-broken"
          submitting={localSubmitting && activeAction === 'reopen'}
        />
      )}

      {/* Reverse Reversal Modal with Optional Reason */}
      {showReverseModal && (
        requireReversalReason ? (
          <Modal show={showReverseModal} onHide={() => !localSubmitting && setShowReverseModal(false)} centered>
            <Modal.Header closeButton={!localSubmitting}>
              <Modal.Title className={`fs-16 fw-semibold text-${reverseVariant === 'soft-danger' ? 'danger' : reverseVariant}`}>{reverseLabel} {resolvedModelName}</Modal.Title>
            </Modal.Header>
            <Modal.Body className="py-3">
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">
                  Reversal Reason <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  placeholder={`Provide reason for reversing this ${resolvedModelName.toLowerCase()}`}
                  required
                  disabled={localSubmitting}
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer className="py-2">
              <AppButton
                variant="outline-secondary"
                size="sm"
                onClick={() => setShowReverseModal(false)}
                disabled={localSubmitting}
              >
                Cancel
              </AppButton>
              <AppButton
                variant={reverseVariant === 'soft-danger' ? 'danger' : reverseVariant}
                size="sm"
                onClick={handleConfirmReverse}
                disabled={localSubmitting || !reversalReason.trim()}
              >
                {localSubmitting && activeAction === 'reverse' ? `${reverseLabel}...` : reverseLabel}
              </AppButton>
            </Modal.Footer>
          </Modal>
        ) : (
          <ActionConfirmModal
            show={showReverseModal}
            onHide={() => !localSubmitting && setShowReverseModal(false)}
            onConfirm={handleConfirmReverse}
            actionName={reverseLabel}
            variant={reverseVariant === 'soft-danger' ? 'danger' : reverseVariant}
            message={`Are you sure you want to reverse this ${resolvedModelName.toLowerCase()}?`}
            icon={reverseIcon}
            submitting={localSubmitting && activeAction === 'reverse'}
          />
        )
      )}

      {/* Publish Confirmation Modal */}
      {showPublishModal && (
        <ActionConfirmModal
          show={showPublishModal}
          onHide={() => !localSubmitting && setShowPublishModal(false)}
          onConfirm={handlePublishConfirm}
          actionName="Publish"
          variant="success"
          message={`Are you sure you want to publish this ${resolvedModelName.toLowerCase()}?`}
          icon="solar:check-circle-broken"
          submitting={localSubmitting && activeAction === 'publish'}
        />
      )}

      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <ActionConfirmModal
          show={showCancelModal}
          onHide={() => !localSubmitting && setShowCancelModal(false)}
          onConfirm={handleCancelConfirm}
          actionName="Cancel"
          variant="danger"
          message={`Are you sure you want to cancel this ${resolvedModelName.toLowerCase()}?`}
          icon="solar:close-circle-broken"
          submitting={localSubmitting && activeAction === 'cancel'}
        />
      )}

      {/* Revise Confirmation Modal */}
      {showReviseModal && (
        <ActionConfirmModal
          show={showReviseModal}
          onHide={() => !localSubmitting && setShowReviseModal(false)}
          onConfirm={handleConfirmRevise}
          actionName="Revise"
          variant="warning"
          message={`Are you sure you want to revise this ${resolvedModelName.toLowerCase()}? This will create a new draft version from the approved ${resolvedModelName.toLowerCase()}.`}
          icon="solar:pen-new-square-broken"
          itemName={recordName}
          submitting={localSubmitting && activeAction === 'revise'}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteOpen && (
        <DeleteConfirmModal
          show={deleteOpen}
          onHide={() => setDeleteOpen(false)}
          onConfirm={handleConfirmDelete}
          title={resolvedDeleteTitle}
          message={resolvedDeleteMessage}
          itemName={resolvedDeleteItemName}
          submitting={deleting}
          error={deleteError}
        />
      )}

      {/* Record History Modal */}
      {historyOpen && resolvedHistoryFetchData && (
        <RecordHistoryModal
          show={historyOpen}
          onHide={() => setHistoryOpen(false)}
          fetchData={resolvedHistoryFetchData}
          modelName={resolvedHistoryModelName}
        />
      )}
    </>
  )
}
