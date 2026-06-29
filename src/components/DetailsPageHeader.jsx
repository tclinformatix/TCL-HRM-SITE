import React, { useState } from 'react'
import { Col, Row, Spinner } from 'react-bootstrap'
import BackButton from '@/components/BackButton'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EditDeleteHistoryButtons from '@/components/EditDeleteHistoryButtons'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SubmitReverseButtons from '@/components/SubmitReverseButtons'
import SubmitResubmitReverseButtons from '@/components/SubmitResubmitReverseButtons'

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
    </>
  )
}

export default DetailsPageHeader
