'use client'

import React, { useState } from 'react'
import { Spinner, Form, Modal } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { showToast } from '@/utils/toast'

/**
 * SubmitReverseButtons - A global component for Submit and Reverse action buttons
 * 
 * Supports both:
 * 1. External modal handling (via onSubmit / onReverse callbacks)
 * 2. Self-contained internal modal & API flow (via api, modelName, onSuccess props)
 * 
 * @param {boolean} canSubmit - Permission flag for submitting (e.g. can.submit)
 * @param {boolean} canReverse - Permission flag for reversing (e.g. can.reverse)
 * @param {boolean} canSubmitDetail - Backend state flag for submitting (e.g. details.can_submit)
 * @param {boolean} canReverseDetail - Backend state flag for reversing (e.g. details.can_reverse)
 * @param {function} onSubmit - Submit button click handler (for external flow)
 * @param {function} onReverse - Reverse button click handler (for external flow)
 * @param {boolean} submitting - Loading state flag
 * @param {string} [reverseLabel='Reverse'] - Label for the reverse button
 * @param {string} [reverseIcon] - Optional iconify icon name for the reverse button
 * 
 * @param {object} api - API module containing submit/submitApproval and reverse methods (for internal flow)
 * @param {string} modelName - Singular module display name (e.g. "Opening Stock")
 * @param {function} onSuccess - Callback trigger upon successful API action completion
 * @param {boolean} [requireReversalReason=false] - Whether reversal demands reason prompt
 */
export default function SubmitReverseButtons({
  record,
  can,
  canSubmit = false,
  canReverse = false,
  canSubmitDetail = false,
  canReverseDetail = false,
  onSubmit,
  onReverse,
  submitting = false,
  reverseLabel = 'Reverse',
  reverseIcon,

  // Self-contained flow parameters
  api,
  modelName = '',
  onSuccess,
  requireReversalReason = false
}) {
  const [activeAction, setActiveAction] = useState(null) // 'submit', 'reverse'
  const [localSubmitting, setLocalSubmitting] = useState(false)
  const [reversalReason, setReversalReason] = useState('')

  const resolvedCanSubmit = can ? !!can.submit : canSubmit
  const resolvedCanSubmitDetail = record ? !!record.can_submit : canSubmitDetail
  const resolvedCanReverse = can ? !!can.reverse : canReverse
  const resolvedCanReverseDetail = record ? !!record.can_reverse : canReverseDetail

  const showSubmit = !!(resolvedCanSubmit && resolvedCanSubmitDetail)
  const showReverse = !!(resolvedCanReverse && resolvedCanReverseDetail)

  if (!showSubmit && !showReverse) return null

  const isSubmitting = submitting || localSubmitting

  const handleSubmitClick = () => {
    if (api) {
      setActiveAction('submit')
    } else if (onSubmit) {
      onSubmit()
    }
  }

  const handleReverseClick = () => {
    if (api) {
      setActiveAction('reverse')
    } else if (onReverse) {
      onReverse()
    }
  }

  const handleConfirmSubmit = async () => {
    setActiveAction(null)
    setLocalSubmitting(true)
    try {
      const apiSubmit = api.submitApproval || api.submit || api.submitJournal
      if (!apiSubmit) {
        throw new Error('Submit API endpoint not defined on the provided api object.')
      }
      await apiSubmit(record.id)
      showToast(`${modelName || 'Record'} submitted for approval successfully.`, 'success')
      if (onSuccess) await onSuccess()
    } catch (err) {
      showToast(err.message || `Failed to submit ${modelName || 'Record'}.`, 'danger')
    } finally {
      setLocalSubmitting(false)
    }
  }

  const handleConfirmReverse = async () => {
    if (requireReversalReason && !reversalReason.trim()) {
      showToast('Please provide a reversal reason.', 'warning')
      return
    }
    setActiveAction(null)
    setLocalSubmitting(true)
    try {
      if (!api.reverse) {
        throw new Error('Reverse API endpoint not defined on the provided api object.')
      }
      if (requireReversalReason) {
        await api.reverse(record.id, reversalReason.trim())
      } else {
        await api.reverse(record.id)
      }
      showToast(`${modelName || 'Record'} reversed successfully.`, 'success')
      if (onSuccess) await onSuccess()
    } catch (err) {
      showToast(err.message || `Failed to reverse ${modelName || 'Record'}.`, 'danger')
    } finally {
      setLocalSubmitting(false)
      setReversalReason('')
    }
  }

  return (
    <>
      {showSubmit && (
        <AppButton
          variant="success"
          size="sm"
          className="d-inline-flex align-items-center text-nowrap gap-1"
          onClick={handleSubmitClick}
          disabled={isSubmitting}
        >
          {isSubmitting && activeAction === 'submit' ? (
            <Spinner animation="border" size="sm" />
          ) : (
            <IconifyIcon icon="solar:check-read-broken" className="fs-16" />
          )}
          <span>Submit</span>
        </AppButton>
      )}
      {showReverse && (
        <AppButton
          variant="soft-danger"
          size="sm"
          className="d-inline-flex align-items-center text-nowrap gap-1"
          onClick={handleReverseClick}
          disabled={isSubmitting}
        >
          {reverseIcon ? (
            <IconifyIcon icon={reverseIcon} className="fs-16" />
          ) : isSubmitting && activeAction === 'reverse' ? (
            <Spinner animation="border" size="sm" />
          ) : (
            <IconifyIcon icon="solar:restart-broken" className="fs-16" />
          )}
          <span>{reverseLabel}</span>
        </AppButton>
      )}

      {/* Internal Modals (rendered only when using self-contained flow) */}
      {api && activeAction === 'submit' && (
        <ActionConfirmModal
          show={activeAction === 'submit'}
          onHide={() => !isSubmitting && setActiveAction(null)}
          onConfirm={handleConfirmSubmit}
          actionName="Submit"
          variant="success"
          message={`Are you sure you want to submit this ${modelName.toLowerCase() || 'record'} for approval?`}
          submitting={isSubmitting}
        />
      )}

      {api && activeAction === 'reverse' && (
        requireReversalReason ? (
          <Modal show={activeAction === 'reverse'} onHide={() => !isSubmitting && setActiveAction(null)} centered>
            <Modal.Header closeButton={!isSubmitting}>
              <Modal.Title className="fs-16 fw-semibold text-danger">Reverse {modelName}</Modal.Title>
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
                  placeholder={`Provide reason for reversing this ${modelName.toLowerCase() || 'record'}`}
                  required
                  disabled={isSubmitting}
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer className="py-2">
              <AppButton
                variant="outline-secondary"
                size="sm"
                onClick={() => setActiveAction(null)}
                disabled={isSubmitting}
              >
                Cancel
              </AppButton>
              <AppButton
                variant="danger"
                size="sm"
                onClick={handleConfirmReverse}
                disabled={isSubmitting || !reversalReason.trim()}
              >
                {isSubmitting ? 'Reversing...' : 'Reverse'}
              </AppButton>
            </Modal.Footer>
          </Modal>
        ) : (
          <ActionConfirmModal
            show={activeAction === 'reverse'}
            onHide={() => !isSubmitting && setActiveAction(null)}
            onConfirm={handleConfirmReverse}
            actionName="Reverse"
            variant="danger"
            message={`Are you sure you want to reverse this ${modelName.toLowerCase() || 'record'}?`}
            submitting={isSubmitting}
          />
        )
      )}
    </>
  )
}

