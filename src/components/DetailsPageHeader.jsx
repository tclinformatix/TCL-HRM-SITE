import React, { useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import BackButton from '@/components/BackButton'
import AppButton from '@/components/AppButton'
import EditDeleteHistoryButtons from '@/components/EditDeleteHistoryButtons'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SubmitReverseButtons from '@/components/SubmitReverseButtons'
import SubmitResubmitReverseButtons from '@/components/SubmitResubmitReverseButtons'
import { showToast } from '@/utils/toast'

/**
 * A highly reusable Page Header component for Details/Overview pages.
 * Handles Back Button, dynamic title (view vs edit mode), subTitles, edit buttons,
 * save/cancel edit actions, custom extra actions, and integrates DetailsPageActions.
 */
const DetailsPageHeader = ({
  record,
  can,
  api,
  modelName = '',
  title = '',
  subTitle = '',
  onBack,
  isEditing = false,
  setIsEditing,
  canUpdate = false,
  editLabel = 'Edit',
  editIcon = 'solar:pen-2-broken',
  editVariant = 'soft-warning',
  submitting = false,
  onSubmitEdit,
  onCancelEdit,
  extraActions,
  saveDisabled = false,

  // Workflow props
  enableWorkflow,
  workflowType = 'submit-reverse', // 'submit-reverse' (SubmitReverseButtons) or 'submit-resubmit' (SubmitResubmitReverseButtons)
  onWorkflowSuccess,
  requireReversalReason = true,
  reverseLabel,
  reverseIcon,

  // Save changes confirmation props
  confirmSave = true,
  saveConfirmMessage = 'Are you sure you want to save the changes made to the details?',
  saveConfirmVariant = 'primary',
  saveConfirmActionName = 'Save Changes',

  // DetailsPageActions props
  canDelete = false,
  canHistory = false,
  showDelete = true,
  showHistory = true,
  onDelete,
  onDeleteSuccess,
  onDeleteConfirm,
  historyFetchData,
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
  const resolvedEnableWorkflow = enableWorkflow !== undefined ? enableWorkflow : !!onWorkflowSuccess
  // Resolve fallbacks dynamically using record, can, and modelName if provided
  const recordName = record?.name || record?.title || record?.po_no || record?.transfer_no || record?.adjustment_no || record?.count_no || record?.received_no || record?.grn_no || record?.inspection_no || record?.issue_no || record?.note_no || record?.debit_note_no || record?.opening_stock_no || record?.reference_no || record?.requisition_no || record?.no || record?.code || ''
  
  const resolvedTitle = title || recordName || ''
  const resolvedSubTitle = subTitle || record?.code || record?.subTitle || record?.symbol || ''
  const resolvedCanUpdate = canUpdate || can?.update || false
  const resolvedCanDelete = canDelete || can?.delete || false
  const resolvedCanHistory = canHistory || can?.auditView || false
  const resolvedDeleteItemName = deleteItemName || recordName || ''
  
  const resolvedHistoryModelName = historyModelName || 
    (modelName ? `${modelName}: ${recordName}` : '')
    
  const resolvedDeleteTitle = deleteTitle !== 'Confirm Deletion' ? deleteTitle : 
    (modelName ? `Delete ${modelName}` : 'Confirm Deletion')
    
  const resolvedDeleteMessage = deleteMessage !== 'Are you sure you want to delete this item?' ? deleteMessage :
    (modelName ? `Are you sure you want to permanently delete this ${modelName.toLowerCase()}?` : 'Are you sure you want to delete this item?')

  const [showConfirmSave, setShowConfirmSave] = useState(false)

  // Centralized Workflow Modals & Loaders
  const [showPublishModal, setShowPublishModal] = useState(false)
  const [publishingAction, setPublishingAction] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancellingAction, setCancellingAction] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [exportingExcel, setExportingExcel] = useState(false)

  // API Checkers
  const hasPublishApi = api && typeof api.publish === 'function'
  const hasCancelApi = api && typeof api.cancel === 'function'
  const hasExportPdfApi = api && (typeof api.exportPdf === 'function' || typeof api.getExport === 'function' || typeof api.export === 'function')
  const hasExportExcelApi = api && (typeof api.exportExcel === 'function' || typeof api.getExportExcel === 'function' || typeof api.excelExport === 'function')

  // Permission Checkers
  const resolvedCanPublish = (can?.publish !== undefined ? can.publish : true) && record?.can_publish
  const resolvedCanCancel = (can?.cancel !== undefined ? can.cancel : true) && record?.can_cancel
  const resolvedCanExport = can?.export !== undefined ? can.export : true
  const resolvedCanExcelExport = can?.excelExport || can?.excel_export || can?.exportExcel || false

  const handlePublishConfirm = async () => {
    setPublishingAction(true)
    try {
      const res = await api.publish(record.id)
      showToast(`${modelName || 'Record'} published successfully.`, 'success')
      setShowPublishModal(false)
      if (onWorkflowSuccess) await onWorkflowSuccess(res?.data || res)
    } catch (err) {
      showToast(err.message || `Failed to publish ${modelName || 'record'}.`, 'danger')
    } finally {
      setPublishingAction(false)
    }
  }

  const handleCancelConfirm = async () => {
    setCancellingAction(true)
    try {
      const res = await api.cancel(record.id)
      showToast(`${modelName || 'Record'} cancelled successfully.`, 'success')
      setShowCancelModal(false)
      if (onWorkflowSuccess) await onWorkflowSuccess(res?.data || res)
    } catch (err) {
      showToast(err.message || `Failed to cancel ${modelName || 'record'}.`, 'danger')
    } finally {
      setCancellingAction(false)
    }
  }

  const handleExportPdf = async () => {
    setExportingPdf(true)
    try {
      const exportFn = api.exportPdf || api.getExport || api.export
      const blob = await exportFn(record.id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const recordName = record?.comparison_no || record?.po_no || record?.challan_no || record?.no || record?.code || record?.id || ''
      a.download = `${modelName ? modelName.replace(/\s+/g, '_') : 'Export'}_${recordName}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      showToast(`${modelName || 'Record'} exported to PDF successfully.`, 'success')
    } catch (err) {
      showToast(err.message || `Failed to export ${modelName || 'record'} to PDF.`, 'danger')
    } finally {
      setExportingPdf(false)
    }
  }

  const handleExportExcel = async () => {
    setExportingExcel(true)
    try {
      const exportFn = api.exportExcel || api.getExportExcel || api.excelExport
      const blob = await exportFn(record.id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const recordName = record?.comparison_no || record?.po_no || record?.challan_no || record?.no || record?.code || record?.id || ''
      a.download = `${modelName ? modelName.replace(/\s+/g, '_') : 'Export'}_${recordName}.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      showToast(`${modelName || 'Record'} exported to Excel successfully.`, 'success')
    } catch (err) {
      showToast(err.message || `Failed to export ${modelName || 'record'} to Excel.`, 'danger')
    } finally {
      setExportingExcel(false)
    }
  }

  // Determine dynamic title for edit mode
  let displayTitle = resolvedTitle
  if (isEditing && typeof resolvedTitle === 'string') {
    if (!resolvedTitle.toLowerCase().startsWith('edit:')) {
      displayTitle = `Edit: ${resolvedTitle}`
    }
  }

  const handleSaveClick = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (confirmSave) {
      setShowConfirmSave(true)
    } else if (onSubmitEdit) {
      onSubmitEdit(e)
    }
  }

  const handleConfirmSave = () => {
    setShowConfirmSave(false)
    if (onSubmitEdit) {
      onSubmitEdit({ preventDefault: () => {} })
    }
  }

  return (
    <>
      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            {/* Left section: Back navigation & Title area */}
            <div className="d-flex align-items-center gap-3 flex-nowrap">
              {onBack && <BackButton onClick={onBack} />}
              <div>
                <h5 className="mb-0">{displayTitle}</h5>
                {resolvedSubTitle && (
                  <small className="text-muted font-monospace">{resolvedSubTitle}</small>
                )}
              </div>
            </div>

            {/* Right section: Action Buttons */}
            <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
              {!isEditing ? (
                <>
                  {/* Standard Workflow Buttons */}
                  {resolvedEnableWorkflow && (
                    workflowType === 'submit-reverse' ? (
                      <SubmitReverseButtons
                        record={record}
                        can={can}
                        api={api}
                        modelName={modelName}
                        onSuccess={onWorkflowSuccess}
                        requireReversalReason={requireReversalReason}
                        reverseLabel={reverseLabel}
                        reverseIcon={reverseIcon}
                      />
                    ) : (
                      <SubmitResubmitReverseButtons
                        record={record}
                        can={can}
                        api={api}
                        modelName={modelName}
                        onSuccess={onWorkflowSuccess}
                        requireReversalReason={requireReversalReason}
                        reverseLabel={reverseLabel}
                      />
                    )
                  )}

                  {/* Dynamic Publish & Cancel Buttons */}
                  {hasPublishApi && resolvedCanPublish && (
                    <AppButton
                      variant="success"
                      size="sm"
                      onClick={() => setShowPublishModal(true)}
                      loading={publishingAction}
                      icon="solar:check-circle-broken"
                    >
                      Publish
                    </AppButton>
                  )}
                  {hasCancelApi && resolvedCanCancel && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      onClick={() => setShowCancelModal(true)}
                      loading={cancellingAction}
                      icon="solar:close-circle-broken"
                    >
                      Cancel
                    </AppButton>
                  )}

                  {/* Dynamic Export PDF & Excel Buttons */}
                  {hasExportPdfApi && resolvedCanExport && (
                    <AppButton
                      variant="success"
                      size="sm"
                      onClick={handleExportPdf}
                      loading={exportingPdf}
                      icon="solar:file-download-broken"
                    >
                      Export PDF
                    </AppButton>
                  )}
                  {hasExportExcelApi && resolvedCanExcelExport && (
                    <AppButton
                      variant="success"
                      size="sm"
                      onClick={handleExportExcel}
                      loading={exportingExcel}
                      icon="solar:file-download-broken"
                    >
                      Export Excel
                    </AppButton>
                  )}

                  {/* Render custom page-specific action buttons (e.g. Submit, Reverse GRN) */}
                  {extraActions}

                  <EditDeleteHistoryButtons
                    record={record}
                    can={can}
                    api={api}
                    isEditing={isEditing}
                    setIsEditing={setIsEditing}
                    canUpdate={resolvedCanUpdate}
                    editLabel={editLabel}
                    editIcon={editIcon}
                    editVariant={editVariant}
                    size={size}
                    canDelete={resolvedCanDelete}
                    canHistory={resolvedCanHistory}
                    showDelete={showDelete}
                    showHistory={showHistory}
                    onDelete={onDelete}
                    onDeleteSuccess={onDeleteSuccess}
                    onDeleteConfirm={onDeleteConfirm}
                    historyFetchData={historyFetchData}
                    historyModelName={resolvedHistoryModelName}
                    deleteTitle={resolvedDeleteTitle}
                    deleteMessage={resolvedDeleteMessage}
                    deleteItemName={resolvedDeleteItemName}
                    deleteLabel={deleteLabel}
                    historyLabel={historyLabel}
                    deleteVariant={deleteVariant}
                    historyVariant={historyVariant}
                    className={className}
                  />
                </>
              ) : (
                <>
                  {/* Save Changes Button */}
                  {onSubmitEdit && (
                    <AppButton
                      variant="primary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
                      onClick={handleSaveClick}
                      disabled={submitting || saveDisabled}
                      icon="solar:diskette-broken"
                      loading={submitting}
                      
                    >
                      <span>Save Changes</span>
                    </AppButton>
                  )}

                  {/* Cancel Edit Button */}
                  {onCancelEdit && (
                    <AppButton
                      variant="light"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={onCancelEdit}
                      disabled={submitting}
                    >
                      Cancel
                    </AppButton>
                  )}
                </>
              )}
            </div>
          </div>
        </Col>
      </Row>

      {/* Save Confirmation Modal */}
      {isEditing && onSubmitEdit && confirmSave && (
        <ActionConfirmModal
          show={showConfirmSave}
          onHide={() => setShowConfirmSave(false)}
          onConfirm={handleConfirmSave}
          actionName={saveConfirmActionName}
          variant={saveConfirmVariant}
          message={saveConfirmMessage}
          icon="solar:diskette-broken"
        />
      )}

      {/* Publish Confirmation Modal */}
      {hasPublishApi && resolvedCanPublish && (
        <ActionConfirmModal
          show={showPublishModal}
          onHide={() => !publishingAction && setShowPublishModal(false)}
          onConfirm={handlePublishConfirm}
          actionName="Publish"
          variant="success"
          message={`Are you sure you want to publish this ${modelName || 'record'}?`}
          icon="solar:check-circle-broken"
          submitting={publishingAction}
        />
      )}

      {/* Cancel Confirmation Modal */}
      {hasCancelApi && resolvedCanCancel && (
        <ActionConfirmModal
          show={showCancelModal}
          onHide={() => !cancellingAction && setShowCancelModal(false)}
          onConfirm={handleCancelConfirm}
          actionName="Cancel"
          variant="danger"
          message={`Are you sure you want to cancel this ${modelName || 'record'}?`}
          icon="solar:close-circle-broken"
          submitting={cancellingAction}
        />
      )}
    </>
  )
}

export default DetailsPageHeader
