'use client'

import React, { useState } from 'react'
import { Form, Modal } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { showToast } from '@/utils/toast'

/**
 * SubmitResubmitReverseButtons - Handles Submit, Resubmit, Reverse, and Cancel buttons,
 * along with their confirmation modals, reversal reason prompting, loading state, and success toasts.
 */
export default function SubmitResubmitReverseButtons({
  record,
  details,
  can,
  permissions,
  api,
  id,
  modelName = '',
  onSuccess,
  
  // Submit Action Configuration
  onSubmit,
  onSubmitSuccess,
  submitLabel = 'Submit',

  // Resubmit Action Configuration
  onResubmit,
  onResubmitSuccess,
  resubmitLabel = 'Resubmit',

  // Cancel Action Configuration
  onCancel,
  onCancelSuccess,
  cancelLabel = 'Cancel',

  // Reverse Action Configuration
  onReverse, // can accept a reason parameter if requireReversalReason is true
  onReverseSuccess,
  reverseLabel = 'Reverse',
  reverseVariant = 'danger',
  reverseMessage,
  reverseSuccessMessage,
  requireReversalReason = true, // If true, prompts for a reason
  reverseIcon = 'solar:restart-broken',

  className = '',
}) {
  const [activeAction, setActiveAction] = useState(null) // 'submit', 'resubmit', 'cancel', 'reverse'
  const [submitting, setSubmitting] = useState(false)
  const [reversalReason, setReversalReason] = useState('')

  const targetRecord = record || details
  const targetCan = can || permissions
  const targetId = id || targetRecord?.id

  // Actions Resolution
  const apiSubmit = onSubmit || (api && (api.submit || api.submitApproval || api.submitJournal || api.submitRequisition || api.submitMessFoodingHeader))
  const apiResubmit = onResubmit || (api && (api.resubmit || api.resubmitApproval || api.submit || api.submitApproval))
  const apiCancel = onCancel || (api && (api.cancel || api.cancelApproval))
  const apiReverse = onReverse || (api && api.reverse)

  // Permissions Resolution
  const resolvedCanSubmit = targetCan?.submit || false
  const resolvedCanSubmitDetail = targetRecord ? (targetRecord.can_submit ?? (targetRecord.status ? targetRecord.status === 'DRAFT' : true)) : true

  const resolvedCanResubmit = targetCan?.resubmit || targetCan?.submit || false
  const resolvedCanResubmitDetail = targetRecord ? (targetRecord.can_resubmit ?? (targetRecord.status ? targetRecord.status === 'REJECTED' : false)) : false

  const resolvedCanCancel = targetCan?.cancel || false
  const resolvedCanCancelDetail = targetRecord ? (targetRecord.can_cancel ?? (targetRecord.status ? ['PENDING_APPROVAL', 'APPROVED'].includes(targetRecord.status) : false)) : false

  const resolvedCanReverse = targetCan?.reverse || false
  const resolvedCanReverseDetail = targetRecord ? (targetRecord.can_reverse ?? (targetRecord.is_reversed === false && targetRecord.status === 'APPROVED')) : false

  // Success Callback Resolution
  const resolvedSubmitSuccess = onSubmitSuccess || onSuccess
  const resolvedResubmitSuccess = onResubmitSuccess || onSuccess
  const resolvedCancelSuccess = onCancelSuccess || onSuccess
  const resolvedReverseSuccess = onReverseSuccess || onSuccess

  // Messages Resolution
  const resolvedModelName = modelName || 'Record'
  const resolvedSubmitMessage = `Are you sure you want to submit this ${resolvedModelName.toLowerCase()} for approval?`
  const resolvedSubmitSuccessMessage = `${resolvedModelName} submitted successfully.`

  const resolvedResubmitMessage = `Are you sure you want to resubmit this ${resolvedModelName.toLowerCase()} for approval?`
  const resolvedResubmitSuccessMessage = `${resolvedModelName} resubmitted successfully.`

  const resolvedCancelMessage = `Are you sure you want to cancel this ${resolvedModelName.toLowerCase()}?`
  const resolvedCancelSuccessMessage = `${resolvedModelName} cancelled successfully.`

  const resolvedReverseMessage = reverseMessage || `Are you sure you want to reverse this ${resolvedModelName.toLowerCase()}?`
  const resolvedReverseSuccessMessage = reverseSuccessMessage || `${resolvedModelName} reversed successfully.`

  // Visibility flags
  const showSubmit = !!(resolvedCanSubmit && resolvedCanSubmitDetail && apiSubmit)
  const showResubmit = !!(resolvedCanResubmit && resolvedCanResubmitDetail && apiResubmit)
  const showCancel = !!(resolvedCanCancel && resolvedCanCancelDetail && apiCancel)
  const showReverse = !!(resolvedCanReverse && resolvedCanReverseDetail && apiReverse)

  if (!showSubmit && !showResubmit && !showCancel && !showReverse) return null

  const handleActionConfirm = async () => {
    setSubmitting(true)
    try {
      if (activeAction === 'submit' && apiSubmit) {
        await apiSubmit(targetId)
        showToast(resolvedSubmitSuccessMessage, 'success')
        if (resolvedSubmitSuccess) resolvedSubmitSuccess()
      } else if (activeAction === 'resubmit' && apiResubmit) {
        await apiResubmit(targetId)
        showToast(resolvedResubmitSuccessMessage, 'success')
        if (resolvedResubmitSuccess) resolvedResubmitSuccess()
      } else if (activeAction === 'cancel' && apiCancel) {
        await apiCancel(targetId)
        showToast(resolvedCancelSuccessMessage, 'success')
        if (resolvedCancelSuccess) resolvedCancelSuccess()
      } else if (activeAction === 'reverse' && apiReverse) {
        if (requireReversalReason) {
          await apiReverse(targetId, reversalReason.trim())
        } else {
          await apiReverse(targetId)
        }
        showToast(resolvedReverseSuccessMessage, 'success')
        if (resolvedReverseSuccess) resolvedReverseSuccess()
      }
      setActiveAction(null)
      setReversalReason('')
    } catch (err) {
      showToast(err.message || `Failed to perform ${activeAction} action.`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={`d-flex align-items-center gap-2 ${className}`}>
      {/* Action Buttons */}
      {showSubmit && (
        <AppButton
          variant="success"
          size="sm"
          onClick={() => setActiveAction('submit')}
          disabled={submitting}
        >
          {submitLabel}
        </AppButton>
      )}

      {showResubmit && (
        <AppButton
          variant="info"
          size="sm"
          onClick={() => setActiveAction('resubmit')}
          disabled={submitting}
        >
          {resubmitLabel}
        </AppButton>
      )}

      {showCancel && (
        <AppButton
          variant="soft-danger"
          size="sm"
          onClick={() => setActiveAction('cancel')}
          disabled={submitting}
        >
          {cancelLabel}
        </AppButton>
      )}

      {showReverse && (
        <AppButton
          variant={reverseVariant}
          size="sm"
          onClick={() => setActiveAction('reverse')}
          disabled={submitting}
          icon={reverseIcon}
        >
          {reverseLabel}
        </AppButton>
      )}

      {/* Confirmation Modals */}
      {activeAction && activeAction !== 'reverse' && (
        <ActionConfirmModal
          show={!!activeAction}
          onHide={() => !submitting && setActiveAction(null)}
          onConfirm={handleActionConfirm}
          actionName={
            activeAction === 'submit' ? submitLabel : 
            activeAction === 'resubmit' ? resubmitLabel : cancelLabel
          }
          variant={
            activeAction === 'submit' ? 'success' : 
            activeAction === 'resubmit' ? 'info' : 'danger'
          }
          message={
            activeAction === 'submit' ? resolvedSubmitMessage : 
            activeAction === 'resubmit' ? resolvedResubmitMessage : resolvedCancelMessage
          }
          submitting={submitting}
        />
      )}

      {/* Reversal Modal with optional Reason */}
      {activeAction === 'reverse' && (
        requireReversalReason ? (
          <Modal show={!!activeAction} onHide={() => !submitting && setActiveAction(null)} centered>
            <Modal.Header closeButton={!submitting}>
              <Modal.Title className={`fs-16 fw-semibold text-${reverseVariant}`}>{reverseLabel} Action</Modal.Title>
            </Modal.Header>
            <Modal.Body className="py-3">
              <p className="mb-2">{resolvedReverseMessage}</p>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">
                  Reason <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  placeholder={`Provide reason for executing ${reverseLabel.toLowerCase()}`}
                  required
                  disabled={submitting}
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer className="py-2">
              <AppButton
                variant="outline-secondary"
                size="sm"
                onClick={() => setActiveAction(null)}
                disabled={submitting}
              >
                Cancel
              </AppButton>
              <AppButton
                variant={reverseVariant}
                size="sm"
                onClick={handleActionConfirm}
                disabled={submitting || !reversalReason.trim()}
              >
                {submitting ? `${reverseLabel}...` : reverseLabel}
              </AppButton>
            </Modal.Footer>
          </Modal>
        ) : (
          <ActionConfirmModal
            show={!!activeAction}
            onHide={() => !submitting && setActiveAction(null)}
            onConfirm={handleActionConfirm}
            actionName={reverseLabel}
            variant={reverseVariant}
            message={resolvedReverseMessage}
            submitting={submitting}
          />
        )
      )}
    </div>
  )
}
