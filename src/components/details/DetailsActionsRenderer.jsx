'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { Dropdown, Form, Modal, Spinner } from 'react-bootstrap'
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
import SignatoryCard, { hasSignatoryData } from '@/components/signatory/SignatoryCard'
import { useLayoutContext } from '@/context/useLayoutContext'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { subAnchor } from '@/guidance/anchor'

/**
 * A highly reusable action button and dropdown renderer component.
 * Consolidates all details page actions (submit, resubmit, reverse, publish, cancel, reopen, revise, signatory, exportPdf, exportExcel, edit, delete, history)
 * into a sleek "Actions" dropdown menu by default, while managing all modal and API states internally.
 */

// Canonical render order for flat button fallback mode
const ACTION_ORDER = ['signatory', 'history', 'export', 'edit', 'cancel', 'reverse', 'delete', 'reopen', 'resubmit', 'submit', 'publish', 'revise', 'finalize']

export default function DetailsActionsRenderer({
  record,
  can,
  api,
  id,
  modelName = '',
  actions = ['history', 'exportPdf', 'exportExcel', 'edit', 'cancel', 'reverse', 'delete', 'reopen', 'resubmit', 'submit', 'publish', 'revise', 'finalize'],

  // Dropdown mode props
  asDropdown = true,
  actionsDropdownLabel = 'Actions',
  actionsDropdownIcon = 'solar:menu-dots-bold',
  actionsDropdownVariant = 'soft-primary',
  guideId,
  extraDropdownItems = [],

  // Signatory props
  signatory_details,
  signatory_history,
  signatoryTaskId,
  signatoryModelName,
  signatoryObjectId,
  signatoryStatus,
  isHrm = false,
  taskType,
  showSignatory = true,
  onSignatorySuccess,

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
  historyLabel = 'Record Audit History',
  historyVariant = 'soft-secondary',

  // Custom permission and visibility overrides
  canSubmit,
  canFinalize,
  canUpdate,
  canDelete,
  canHistory,
  canPublish,
  canCancel,
  canExport,
  canExcelExport,
  showDelete = true,
  showHistory = true,

  submitLabel = 'Submit',
  submitIcon = 'solar:check-circle-broken',
  resubmitLabel = 'Resubmit',
  resubmitIcon = 'solar:check-circle-broken',
  finalizeLabel = 'Finalize',
  finalizeIcon = 'solar:shield-check-bold-duotone',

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
  const targetId = id || record?.id || record?.pk
  const resolvedModelName = modelName || 'Record'

  // Modals & Action Loaders States
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [showResubmitModal, setShowResubmitModal] = useState(false)
  const [showReverseModal, setShowReverseModal] = useState(false)
  const [showPublishModal, setShowPublishModal] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [showFinalizeModal, setShowFinalizeModal] = useState(false)
  const [showReviseModal, setShowReviseModal] = useState(false)
  const [showReopenModal, setShowReopenModal] = useState(false)
  const [showSignatoryModal, setShowSignatoryModal] = useState(false)
  const [childModalOpen, setChildModalOpen] = useState(false)

  const [localSubmitting, setLocalSubmitting] = useState(false)
  const [activeAction, setActiveAction] = useState(null) // 'submit', 'resubmit', 'reopen', 'reverse', 'publish', 'cancel', 'finalize'
  const [reversalReason, setReversalReason] = useState('')

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [exportingExcel, setExportingExcel] = useState(false)
  const [exportMenuOpen, setExportMenuOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  // API Checkers
  const apiSubmit = api && (api.submitApproval || api.submit || api.submitJournal || api.submitRequisition || api.submitMessFoodingHeader)
  const apiResubmit = api && (api.resubmit || api.resubmitApproval || api.submit || api.submitApproval)
  const apiReopen = api && (api.reopen || api.reopenRequisition)
  const apiReverse = api && api.reverse
  const hasPublishApi = api && typeof api.publish === 'function'
  const hasCancelApi = api && typeof api.cancel === 'function'
  const hasExportPdfApi = onExportPdf || (api && (typeof api.exportPdf === 'function' || typeof api.getExport === 'function' || typeof api.export === 'function'))
  const hasExportExcelApi = onExportExcel || (api && (typeof api.exportExcel === 'function' || typeof api.getExportExcel === 'function' || typeof api.excelExport === 'function'))
  const apiDelete = onDelete || (api && (api.delete || api.deleteRecord || api.deleteCategory || api.deleteTransfer || api.deleteItem || api.deleteIssue || api.deleteAdjustment || api.deleteStock))
  const apiHistory = historyFetchData || (api && (api.getHistory || api.getPoHistory || api.getTransferHistory || api.getAdjustmentHistory || api.getHistoryList))
  const apiRevise = api && (api.revise || api.resubmitAfterApproved || api.reviseBudget || api.reviseHeader)
  const apiFinalize = api && (api.finalize || api.finalizeHeader || api.finalizeMessFoodingHeader)

  // Workflow Resolver
  const resolvedEnableWorkflow = enableWorkflow !== undefined ? enableWorkflow : !!onWorkflowSuccess

  // Permission Checkers (Fail-Closed: affirmative boolean checks)
  const resolvedCanSubmit = (canSubmit !== undefined ? canSubmit : Boolean(can?.submit)) && resolvedEnableWorkflow
  const resolvedCanResubmit = Boolean(can?.resubmit) && resolvedEnableWorkflow
  // Reopen is opt-in: only shown when the backend explicitly returns record.can_reopen
  // (see resolvedCanReopenDetail below) AND the api exposes a reopen method.
  const resolvedCanReopen = Boolean(can?.update || can?.submit) && resolvedEnableWorkflow
  const resolvedCanReverse = Boolean(can?.reverse) && resolvedEnableWorkflow
  const resolvedCanPublish = (canPublish !== undefined ? canPublish : Boolean(can?.publish)) && Boolean(record?.can_publish)
  const resolvedCanCancel = (canCancel !== undefined ? canCancel : (can?.cancel !== undefined ? Boolean(can.cancel) : Boolean(can?.update))) && Boolean(record?.can_cancel)
  const resolvedCanFinalize = (canFinalize !== undefined ? canFinalize : (can?.finalize !== undefined ? Boolean(can.finalize) : Boolean(can?.update))) && Boolean(record?.can_finalize)
  const resolvedCanExport = canExport !== undefined ? canExport : (can?.export !== undefined ? Boolean(can.export) : true)
  const resolvedCanExcelExport = canExcelExport !== undefined ? canExcelExport : Boolean(can?.excelExport || can?.excel_export || can?.exportExcel)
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

  // Signatory Resolvers
  const resolvedIsHrm = isHrm || record?.is_hrm || false
  const resolvedSignatoryDetails = signatory_details !== undefined ? signatory_details : (record?.signatory_details || {})
  const resolvedSignatoryHistory = signatory_history !== undefined ? signatory_history : (record?.signatory_history || {})
  const resolvedSignatoryObjectId = signatoryObjectId || (resolvedIsHrm ? resolvedSignatoryDetails?.task_object_id : null) || record?.boq_budget_latest_version_pk || targetId
  const resolvedSignatoryTaskId = signatoryTaskId || (resolvedIsHrm ? (resolvedSignatoryDetails?.task_content_type_id || record?.signatory_task_id || record?.task_content_type_id) : (record?.signatory_task_id || record?.task_content_type_id || resolvedSignatoryDetails?.task_content_type_id || resolvedSignatoryDetails?.task_type_id)) || null
  const resolvedSignatoryModelName = signatoryModelName || modelName || ''
  const resolvedSignatoryStatus = signatoryStatus || resolvedStatus || record?.status || ''
  const resolvedTaskType = taskType || (resolvedIsHrm ? (resolvedSignatoryDetails?.task_type || record?.task_type) : undefined)
  const resolvedOnSignatorySuccess = onSignatorySuccess || onWorkflowSuccess
  const hasSignatories = showSignatory && hasSignatoryData(resolvedSignatoryDetails)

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

  const handleFinalizeConfirm = async () => {
    setLocalSubmitting(true)
    setActiveAction('finalize')
    try {
      const res = await apiFinalize(targetId)
      showToast(`${resolvedModelName} finalized successfully.`, 'success')
      setShowFinalizeModal(false)
      if (onWorkflowSuccess) await onWorkflowSuccess(res?.data || res)
    } catch (err) {
      showToast(err.message || `Failed to finalize ${resolvedModelName.toLowerCase()}.`, 'danger')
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
      const fileRecordName = record?.comparison_no || record?.po_no || record?.challan_no || record?.no || record?.code || record?.doc_no || targetId || ''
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
      // nothing.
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

  const handleCloseSignatoryModal = () => {
    setShowSignatoryModal(false)
    setChildModalOpen(false)
  }

  // Resolve custom/api fetch functions
  const resolvedHistoryFetchData = historyFetchData || (apiHistory ? () => apiHistory(targetId) : null)

  const actionsList = Array.isArray(actions) ? actions : []

  // Build categorized action items for Dropdown mode
  const workflowItems = []
  const recordItems = []
  const exportItems = []
  const dangerItems = []

  // (Signatory Approvals, Submit, Resubmit, Revise, Publish, Reverse, and Cancel buttons are rendered separately outside the dropdown menu)

  if (actionsList.includes('reopen') && resolvedCanReopen && resolvedCanReopenDetail && apiReopen && !isEditing) {
    workflowItems.push({
      id: 'reopen',
      label: 'Reopen for Revision',
      icon: 'solar:restart-broken',
      iconColor: 'text-warning',
      onClick: () => setShowReopenModal(true),
      category: 'workflow',
    })
  }

  // 2. Record Actions (Edit, History)
  if (actionsList.includes('edit') && resolvedCanUpdate && setIsEditing && !isEditing) {
    recordItems.push({
      id: 'edit',
      label: editLabel,
      icon: editIcon,
      iconColor: 'text-primary',
      onClick: () => setIsEditing(true),
      category: 'record',
    })
  }

  const hasHistory = actionsList.includes('history') || resolvedCanHistory
  if (hasHistory && resolvedCanHistory && resolvedHistoryFetchData && !isEditing) {
    recordItems.push({
      id: 'history',
      label: historyLabel,
      icon: 'solar:history-broken',
      iconColor: 'text-secondary',
      onClick: () => setHistoryOpen(true),
      category: 'record',
    })
  }

  // 3. Export Actions (PDF, Excel)
  const canExportPdf = (actionsList.includes('export') || actionsList.includes('exportPdf') || actionsList.includes('export_pdf')) && hasExportPdfApi && resolvedCanExport && !isEditing
  if (canExportPdf) {
    exportItems.push({
      id: 'exportPdf',
      label: exportLabel !== 'Export' ? exportLabel : 'Export PDF',
      icon: 'solar:file-text-broken',
      iconColor: 'text-danger',
      loading: exportingPdf,
      disabled: exportingPdf || exportingExcel,
      onClick: handleExportPdf,
      category: 'export',
    })
  }

  const canExportExcel = (actionsList.includes('export') || actionsList.includes('exportExcel') || actionsList.includes('export_excel')) && hasExportExcelApi && resolvedCanExcelExport && !isEditing
  if (canExportExcel) {
    exportItems.push({
      id: 'exportExcel',
      label: 'Export Excel',
      icon: 'solar:document-add-broken',
      iconColor: 'text-success',
      loading: exportingExcel,
      disabled: exportingPdf || exportingExcel,
      onClick: handleExportExcel,
      category: 'export',
    })
  }

  // 4. Destructive Actions (Delete)

  if (actionsList.includes('delete') && resolvedCanDelete && !isEditing) {
    dangerItems.push({
      id: 'delete',
      label: deleteLabel,
      icon: 'solar:trash-bin-trash-broken',
      iconColor: 'text-danger',
      disabled: deleting,
      onClick: () => setDeleteOpen(true),
      category: 'danger',
    })
  }

  // Custom Extra Dropdown Items
  const customExtraItems = (Array.isArray(extraDropdownItems) ? extraDropdownItems : []).filter(
    (item) => item && item.visible !== false
  )

  const dropdownSections = [
    workflowItems,
    recordItems,
    customExtraItems,
    exportItems,
    dangerItems,
  ].filter((sec) => sec.length > 0)

  const totalActionsCount = dropdownSections.reduce((sum, sec) => sum + sec.length, 0)

  // Flat Action Button Renderer (used when asDropdown={false})
  const renderActionButton = (actionName) => {
    switch (actionName) {
      case 'signatory':
        if (!hasSignatories || isEditing) return null
        return (
          <AppButton
            key="action-signatory"
            variant="soft-primary"
            size={size}
            onClick={() => setShowSignatoryModal(true)}
            icon="solar:users-group-two-rounded-broken"
          >
            <span>Signatory Approvals</span>
          </AppButton>
        )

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
            label={submitLabel}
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
        if ((!canExportPdf && !canExportExcel) || isEditing) return null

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
              className="export-dropdown-toggle arrow-none"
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

  // Consolidate export actions for flat button fallback mode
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

  const isAnyActionRunning = localSubmitting || deleting || exportingPdf || exportingExcel

  let isDark = false
  try {
    const layout = useLayoutContext()
    isDark = layout?.theme === 'dark'
  } catch {
    isDark = false
  }

  const [hoveredItemId, setHoveredItemId] = useState(null)

  const getItemThemeColors = (item, isDanger) => {
    if (isDanger) {
      return {
        icon: '#ef4444',
        badgeBg: isDark ? 'rgba(239, 68, 68, 0.16)' : 'rgba(239, 68, 68, 0.1)',
        hoverBg: isDark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(239, 68, 68, 0.08)',
        textColor: isDark ? '#f87171' : '#ef4444',
      }
    }
    const iconColor = item.iconColor || ''
    const variant = String(item.variant || '')

    // 1. Info / Cyan
    if (iconColor.includes('info') || variant.includes('info') || item.id === 'signatory' || item.id === 'validate') {
      return {
        icon: isDark ? '#38bdf8' : '#0284c7',
        badgeBg: isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(2, 132, 199, 0.09)',
        hoverBg: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.07)',
        textColor: isDark ? '#f1f5f9' : '#0f172a',
      }
    }

    // 2. Warning / Amber
    if (iconColor.includes('warning') || variant.includes('warning') || item.id === 'reopen' || item.id === 'revise') {
      return {
        icon: isDark ? '#fbbf24' : '#d97706',
        badgeBg: isDark ? 'rgba(251, 191, 36, 0.16)' : 'rgba(217, 119, 6, 0.09)',
        hoverBg: isDark ? 'rgba(217, 119, 6, 0.12)' : 'rgba(217, 119, 6, 0.07)',
        textColor: isDark ? '#f1f5f9' : '#0f172a',
      }
    }

    // 3. Success / Emerald
    if (iconColor.includes('success') || variant.includes('success') || item.id === 'submit' || item.id === 'resubmit' || item.id === 'publish' || item.id === 'exportExcel' || item.id === 'breakdown') {
      return {
        icon: isDark ? '#34d399' : '#059669',
        badgeBg: isDark ? 'rgba(52, 211, 153, 0.16)' : 'rgba(5, 150, 105, 0.09)',
        hoverBg: isDark ? 'rgba(5, 150, 105, 0.12)' : 'rgba(5, 150, 105, 0.07)',
        textColor: isDark ? '#f1f5f9' : '#0f172a',
      }
    }

    // 4. Secondary / Slate
    if (iconColor.includes('secondary') || variant.includes('secondary') || item.id === 'history') {
      return {
        icon: isDark ? '#94a3b8' : '#64748b',
        badgeBg: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(100, 116, 139, 0.09)',
        hoverBg: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(100, 116, 139, 0.07)',
        textColor: isDark ? '#f1f5f9' : '#0f172a',
      }
    }

    // 5. Default / Primary (Violet/Indigo)
    return {
      icon: isDark ? '#a78bfa' : '#6366f1',
      badgeBg: isDark ? 'rgba(167, 139, 250, 0.16)' : 'rgba(99, 102, 241, 0.09)',
      hoverBg: isDark ? 'rgba(167, 139, 250, 0.12)' : 'rgba(99, 102, 241, 0.07)',
      textColor: isDark ? '#f1f5f9' : '#0f172a',
    }
  }

  const canShowStandaloneSubmit = (actionsList.includes('submit') || actionsList.includes('workflow')) && resolvedCanSubmit && resolvedCanSubmitDetail && apiSubmit && !isEditing
  const canShowStandaloneResubmit = (actionsList.includes('resubmit') || actionsList.includes('workflow')) && resolvedCanResubmit && resolvedCanResubmitDetail && apiResubmit && !isEditing
  const canShowStandaloneSignatory = hasSignatories && !isEditing
  const canShowStandaloneRevise = actionsList.includes('revise') && resolvedCanRevise && apiRevise && !isEditing
  const canShowStandalonePublish = actionsList.includes('publish') && hasPublishApi && resolvedCanPublish && !isEditing
  const canShowStandaloneReverse = (actionsList.includes('reverse') || actionsList.includes('workflow')) && resolvedCanReverse && resolvedCanReverseDetail && apiReverse && !isEditing
  const canShowStandaloneCancel = actionsList.includes('cancel') && hasCancelApi && resolvedCanCancel && !isEditing
  const canShowStandaloneFinalize = (actionsList.includes('finalize') || actionsList.includes('workflow')) && apiFinalize && resolvedCanFinalize && !isEditing

  // Dropdown should only show spinning / loading if an action inside the dropdown is running (e.g. export, delete, reopen)
  const isAnyDropdownActionRunning = deleting || exportingPdf || exportingExcel || (localSubmitting && activeAction === 'reopen')

  const renderSingleActionItem = (item) => {
    if (!item) return null
    if (item.customRender) {
      return <React.Fragment key={item.id || 'single-action'}>{item.customRender()}</React.Fragment>
    }

    let variant = item.variant
    if (!variant) {
      if (item.id === 'delete' || item.category === 'danger') {
        variant = deleteVariant || 'soft-danger'
      } else if (item.id === 'history') {
        variant = historyVariant || 'soft-secondary'
      } else if (item.id === 'reopen') {
        variant = 'soft-warning'
      } else if (item.id === 'exportPdf') {
        variant = 'soft-danger'
      } else if (item.id === 'exportExcel') {
        variant = 'soft-success'
      } else if (item.id === 'edit') {
        variant = 'soft-primary'
      } else {
        variant = actionsDropdownVariant || 'soft-primary'
      }
    }

    return (
      <AppButton
        key={item.id || 'single-action'}
        variant={variant}
        size={size}
        onClick={item.onClick}
        disabled={item.disabled || isAnyActionRunning}
        loading={item.loading}
        icon={item.icon}
        className={`d-inline-flex align-items-center text-nowrap gap-1 ${className}`}
      >
        <span>{item.label}</span>
      </AppButton>
    )
  }

  return (
    <>
      {/* Standalone Signatory Approvals Button */}
      {canShowStandaloneSignatory && (
        <AppButton
          key="action-signatory"
          variant="soft-primary"
          size={size}
          onClick={() => setShowSignatoryModal(true)}
          disabled={isAnyActionRunning}
          icon="solar:users-group-two-rounded-broken"
          className="d-inline-flex align-items-center text-nowrap gap-1"
        >
          <span>Signatory Approvals</span>
        </AppButton>
      )}

      {/* Standalone Revise Button */}
      {canShowStandaloneRevise && (
        <AppButton
          key="action-revise"
          variant="soft-warning"
          size={size}
          onClick={() => setShowReviseModal(true)}
          loading={localSubmitting && activeAction === 'revise'}
          disabled={isAnyActionRunning}
          icon="solar:pen-new-square-broken"
          className="d-inline-flex align-items-center text-nowrap gap-1"
        >
          <span>{localSubmitting && activeAction === 'revise' ? 'Revising...' : 'Revise'}</span>
        </AppButton>
      )}

      {/* Standalone Publish Button */}
      {canShowStandalonePublish && (
        <PublishButton
          key="action-publish"
          variant="soft-success"
          size={size}
          onClick={() => setShowPublishModal(true)}
          loading={localSubmitting && activeAction === 'publish'}
          disabled={isAnyActionRunning}
          label="Publish"
          className="d-inline-flex align-items-center text-nowrap gap-1"
        />
      )}

      {/* Standalone Submit Button */}
      {canShowStandaloneSubmit && (
        <SubmitButton
          variant="success"
          size={size}
          onClick={() => setShowSubmitModal(true)}
          loading={localSubmitting && activeAction === 'submit'}
          disabled={isAnyActionRunning}
          icon={submitIcon}
          label={submitLabel}
          className="d-inline-flex align-items-center text-nowrap gap-1"
        />
      )}

      {/* Standalone Resubmit Button */}
      {canShowStandaloneResubmit && (
        <ResubmitButton
          variant="info"
          size={size}
          onClick={() => setShowResubmitModal(true)}
          loading={localSubmitting && activeAction === 'resubmit'}
          disabled={isAnyActionRunning}
          icon={resubmitIcon}
          label="Resubmit"
          className="d-inline-flex align-items-center text-nowrap gap-1"
        />
      )}

      {/* Standalone Reverse Button */}
      {canShowStandaloneReverse && (
        <ReverseButton
          key="action-reverse"
          variant={reverseVariant}
          size={size}
          onClick={() => setShowReverseModal(true)}
          loading={localSubmitting && activeAction === 'reverse'}
          disabled={isAnyActionRunning}
          icon={reverseIcon}
          label={reverseLabel}
          className="d-inline-flex align-items-center text-nowrap gap-1"
        />
      )}

      {/* Standalone Cancel Button */}
      {canShowStandaloneCancel && (
        <CancelButton
          key="action-cancel"
          variant="soft-danger"
          size={size}
          onClick={() => setShowCancelModal(true)}
          loading={localSubmitting && activeAction === 'cancel'}
          disabled={isAnyActionRunning}
          label="Cancel"
          className="d-inline-flex align-items-center text-nowrap gap-1"
        />
      )}

      {/* Standalone Finalize Button */}
      {canShowStandaloneFinalize && (
        <AppButton
          key="action-finalize"
          variant="soft-info"
          size={size}
          onClick={() => setShowFinalizeModal(true)}
          loading={localSubmitting && activeAction === 'finalize'}
          disabled={isAnyActionRunning}
          icon={finalizeIcon}
          className="d-inline-flex align-items-center text-nowrap gap-1"
        >
          <span>{finalizeLabel}</span>
        </AppButton>
      )}

      {asDropdown ? (
        totalActionsCount === 1 ? (
          renderSingleActionItem(dropdownSections[0][0])
        ) : totalActionsCount > 1 ? (
          <Dropdown
            align="end"
            className={`d-inline-block ${className}`}
            show={dropdownOpen}
            onToggle={(isOpen) => {
              setDropdownOpen(isOpen)
            }}
          >
            <Dropdown.Toggle
              as={AppButton}
              variant={actionsDropdownVariant}
              size={size}
              className="arrow-none d-inline-flex align-items-center text-nowrap gap-1 shadow-none"
              disabled={isAnyActionRunning}
              loading={isAnyDropdownActionRunning}
              icon={actionsDropdownIcon}
              {...subAnchor(guideId, 'actions')}
            >
              <span>{actionsDropdownLabel}</span>
              <IconifyIcon
                icon="solar:alt-arrow-down-linear"
                className="fs-12 ms-1"
                style={{
                  transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              />
            </Dropdown.Toggle>

            <Dropdown.Menu
              className="border shadow-lg"
              style={{
                minWidth: '215px',
                zIndex: 1065,
                borderRadius: '12px',
                padding: '6px 6px',
                borderColor: isDark ? 'rgba(51, 65, 85, 0.85)' : 'rgba(226, 232, 240, 0.9)',
                background: isDark ? 'rgba(30, 41, 59, 0.96)' : 'rgba(255, 255, 255, 0.98)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                boxShadow: isDark
                  ? '0 20px 45px -4px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.08)'
                  : '0 20px 45px -4px rgba(15, 23, 42, 0.14), 0 0 0 1px rgba(0, 0, 0, 0.05)',
              }}
            >
              {dropdownSections.map((group, groupIdx) => (
                <React.Fragment key={groupIdx}>
                  {groupIdx > 0 && (
                    <Dropdown.Divider
                      className="my-1"
                      style={{
                        borderColor: isDark ? 'rgba(51, 65, 85, 0.8)' : 'rgba(241, 245, 249, 0.9)',
                        margin: '6px 4px',
                      }}
                    />
                  )}
                  {group.map((item, itemIdx) => {
                    if (item.customRender) {
                      return <React.Fragment key={item.id || itemIdx}>{item.customRender()}</React.Fragment>
                    }
                    const isDanger = item.category === 'danger'
                    const itemId = item.id || itemIdx
                    const isHovered = hoveredItemId === itemId
                    const themeColors = getItemThemeColors(item, isDanger)

                    const itemBg = isHovered && !item.disabled && !item.loading ? themeColors.hoverBg : 'transparent'
                    const itemColor = isHovered && !item.disabled && !item.loading
                      ? (isDanger ? themeColors.textColor : (isDark ? '#ffffff' : '#4338ca'))
                      : themeColors.textColor

                    return (
                      <Dropdown.Item
                        key={itemId}
                        onClick={(e) => {
                          setDropdownOpen(false)
                          item.onClick?.(e)
                        }}
                        onMouseEnter={() => setHoveredItemId(itemId)}
                        onMouseLeave={() => setHoveredItemId(null)}
                        disabled={item.disabled || item.loading}
                        className="d-flex align-items-center rounded-2"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '8px 12px',
                          minHeight: '38px',
                          marginBottom: '2px',
                          backgroundColor: itemBg,
                          color: itemColor,
                          transition: 'background-color 0.15s ease, color 0.15s ease, transform 0.15s ease',
                          transform: isHovered && !item.disabled && !item.loading ? 'translateX(2px)' : 'translateX(0)',
                          cursor: item.disabled ? 'not-allowed' : 'pointer',
                          opacity: item.disabled ? 0.45 : 1,
                          fontWeight: 500,
                          fontSize: '13.5px',
                          letterSpacing: '-0.1px',
                          lineHeight: '1.4',
                        }}
                      >
                        {item.icon && (
                          <div
                            className="d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '7px',
                              backgroundColor: themeColors.badgeBg,
                              color: themeColors.icon,
                              transition: 'transform 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
                              transform: isHovered && !item.disabled ? 'scale(1.08)' : 'scale(1)',
                            }}
                          >
                            <IconifyIcon icon={item.icon} className="fs-16" />
                          </div>
                        )}
                        <span className="flex-grow-1 text-truncate" style={{ paddingRight: '4px' }}>
                          {item.label}
                        </span>
                        {item.loading && (
                          <Spinner
                            animation="border"
                            size="sm"
                            className="ms-auto flex-shrink-0"
                            style={{ width: '13px', height: '13px' }}
                          />
                        )}
                      </Dropdown.Item>
                    )
                  })}
                </React.Fragment>
              ))}
            </Dropdown.Menu>
          </Dropdown>
        ) : null
      ) : (
        <div className={`d-flex flex-wrap align-items-center gap-2 ${className}`}>
          {hasSignatories && renderActionButton('signatory')}
          {hasHistory && renderActionButton('history')}
          {filteredActions.map((act) => renderActionButton(act))}
        </div>
      )}

      {/* Signatory Approvals Modal */}
      {showSignatoryModal && (
        <Modal
          show={showSignatoryModal}
          onHide={handleCloseSignatoryModal}
          size="lg"
          dialogClassName="modal-fixed-height"
          centered
          className={childModalOpen ? 'd-none' : ''}
          backdropClassName={childModalOpen ? 'd-none' : ''}
        >
          <Modal.Body>
            <SignatoryCard
              asModal
              onModalClose={handleCloseSignatoryModal}
              signatory_details={resolvedSignatoryDetails}
              signatory_history={resolvedSignatoryHistory}
              objectId={resolvedSignatoryObjectId}
              taskId={resolvedSignatoryTaskId}
              modelName={resolvedSignatoryModelName}
              status={resolvedSignatoryStatus}
              uiPermissions={can}
              api={api}
              onActionSuccess={async (result) => {
                handleCloseSignatoryModal()
                if (resolvedOnSignatorySuccess) {
                  await resolvedOnSignatorySuccess(result)
                } else if (typeof handlers?.onSuccess === 'function') {
                  await handlers.onSuccess(result)
                } else if (typeof handlers?.reload === 'function') {
                  await handlers.reload()
                } else if (typeof handlers?.refetch === 'function') {
                  await handlers.refetch()
                }
              }}
              isHrm={resolvedIsHrm}
              taskType={resolvedTaskType}
              onChildModalToggle={setChildModalOpen}
            />
          </Modal.Body>
        </Modal>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <ActionConfirmModal
          show={showSubmitModal}
          onHide={() => !localSubmitting && setShowSubmitModal(false)}
          onConfirm={handleConfirmSubmit}
          actionName={submitLabel}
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

      {/* Finalize Confirmation Modal */}
      {showFinalizeModal && (
        <ActionConfirmModal
          show={showFinalizeModal}
          onHide={() => !localSubmitting && setShowFinalizeModal(false)}
          onConfirm={handleFinalizeConfirm}
          actionName={finalizeLabel}
          variant="info"
          message={`Are you sure you want to finalize this ${resolvedModelName.toLowerCase()}?`}
          icon={finalizeIcon}
          submitting={localSubmitting && activeAction === 'finalize'}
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
