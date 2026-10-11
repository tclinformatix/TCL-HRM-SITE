'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * Universal Decision Confirmation Modal for workflow actions across the ERP/HRM system.
 * Built directly on AppModal for complete consistency in borders, animations, accessibility,
 * backdrop behavior, keyboard shortcuts, and button styling.
 *
 * Designed to handle both:
 * 1. Positive actions (Approve, Mark as Paid, Accept, Verify, Confirm)
 * 2. Negative actions (Reject, Decline, Return, Disapprove, Cancel)
 */
export default function DecisionModal({
  show,
  onHide,
  onConfirm,
  type = 'positive',
  variant,
  title,
  titleIcon,
  icon,
  message,
  itemName = '',
  amount = null,
  confirmLabel,
  cancelLabel = 'Cancel',
  confirmVariant,
  cancelVariant = 'outline-secondary',
  confirmIcon,
  submitting = false,
  showRemarks = true,
  requireRemarks,
  remarks,
  onRemarksChange,
  remarksLabel,
  remarksPlaceholder,
  remarksRows,
  size = 'md',
  centered = true,
  children = null,
  autoFocusRemarks = false,
  ...modalProps
}) {
  // Determine tone
  const isNegative = type === 'negative' || type === 'reject' || variant === 'danger'
  const resolvedVariant = variant || (isNegative ? 'danger' : 'success')
  const resolvedIcon = icon || titleIcon || (isNegative ? 'solar:close-circle-broken' : 'solar:shield-check-bold')
  const defaultTitle = isNegative ? 'Reject Record' : 'Approve Record'
  const resolvedTitle = title || defaultTitle
  const defaultConfirmLabel = isNegative ? 'Confirm Rejection' : 'Confirm Approval'
  const resolvedConfirmLabel = confirmLabel || defaultConfirmLabel
  const isRemarksMandatory = typeof requireRemarks === 'boolean' ? requireRemarks : isNegative

  // Internal remarks state with controlled support
  const [localRemarks, setLocalRemarks] = useState('')

  useEffect(() => {
    if (show) {
      setLocalRemarks(typeof remarks === 'string' ? remarks : '')
    }
  }, [show, remarks])

  const currentRemarks = typeof remarks === 'string' ? remarks : localRemarks

  const handleRemarksChange = useCallback(
    (e) => {
      const value = e.target.value
      setLocalRemarks(value)
      if (typeof onRemarksChange === 'function') {
        onRemarksChange(value)
      }
    },
    [onRemarksChange]
  )

  const isRemarksValid = !showRemarks || !isRemarksMandatory || Boolean(currentRemarks.trim())
  const submitDisabled = submitting || !isRemarksValid

  const handleSubmit = useCallback(
    async (e) => {
      if (e && typeof e.preventDefault === 'function') {
        e.preventDefault()
      }
      if (submitDisabled) return

      if (typeof onConfirm === 'function') {
        await onConfirm(currentRemarks.trim())
      }
    },
    [submitDisabled, onConfirm, currentRemarks]
  )

  // Header Title
  const titleNode =
    typeof resolvedTitle === 'string' ? (
      <div className={`fs-16 fw-bold text-${resolvedVariant} d-flex align-items-center gap-2`}>
        {resolvedIcon && <IconifyIcon icon={resolvedIcon} className="fs-20" />}
        <span>{resolvedTitle}</span>
      </div>
    ) : (
      resolvedTitle
    )

  // Remarks Field Config
  const defaultRemarksLabel = isNegative ? 'Rejection Reason' : 'Approval Remarks'
  const resolvedRemarksLabel = remarksLabel || defaultRemarksLabel
  const defaultPlaceholder = isNegative
    ? 'Specify the reason for rejection...'
    : 'Optional approval notes...'
  const resolvedPlaceholder = remarksPlaceholder || defaultPlaceholder
  const resolvedRows = remarksRows || (isNegative ? 3 : 2)

  // Render message
  const renderMessage = () => {
    if (message) {
      return <div className="fs-13 text-dark mb-3">{message}</div>
    }

    if (itemName || amount) {
      return (
        <p className="fs-13 text-dark mb-3">
          {isNegative ? 'You are about to reject' : 'Are you sure you want to approve'}{' '}
          {amount ? (
            <>
              the record of <strong>{amount}</strong>
            </>
          ) : (
            'this record'
          )}
          {itemName ? (
            <>
              {' '}for <strong>{itemName}</strong>
            </>
          ) : (
            ''
          )}
          {isNegative ? '.' : '?'}
        </p>
      )
    }

    return null
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={titleNode}
      titleClassName={`text-${resolvedVariant}`}
      onSubmit={handleSubmit}
      submitLabel={resolvedConfirmLabel}
      cancelLabel={cancelLabel}
      submitting={submitting}
      submitDisabled={submitDisabled}
      submitVariant={confirmVariant || resolvedVariant}
      cancelVariant={cancelVariant}
      submitIcon={confirmIcon}
      size={size}
      centered={centered}
      footerClassName="py-2"
      {...modalProps}
    >
      {renderMessage()}

      {children}

      {showRemarks && (
        <Form.Group className="mt-2">
          <Form.Label className="fs-12 fw-semibold text-dark mb-1">
            {resolvedRemarksLabel}
            {isRemarksMandatory ? (
              <span className="text-danger ms-1">*</span>
            ) : !remarksLabel ? (
              <span className="text-muted fw-normal ms-1">(Optional)</span>
            ) : null}
          </Form.Label>
          <Form.Control
            as="textarea"
            rows={resolvedRows}
            value={currentRemarks}
            onChange={handleRemarksChange}
            placeholder={resolvedPlaceholder}
            disabled={submitting}
            required={isRemarksMandatory}
            autoFocus={autoFocusRemarks || isNegative}
          />
        </Form.Group>
      )}
    </AppModal>
  )
}
