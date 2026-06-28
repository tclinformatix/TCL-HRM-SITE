'use client'

import React from 'react'
import { Spinner } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * SubmitReverseButtons - A global component for Submit and Reverse action buttons
 * 
 * @param {boolean} canSubmit - Permission flag for submitting (e.g. can.submit)
 * @param {boolean} canReverse - Permission flag for reversing (e.g. can.reverse)
 * @param {boolean} canSubmitDetail - Backend state flag for submitting (e.g. details.can_submit)
 * @param {boolean} canReverseDetail - Backend state flag for reversing (e.g. details.can_reverse)
 * @param {function} onSubmit - Submit button click handler
 * @param {function} onReverse - Reverse button click handler
 * @param {boolean} submitting - Loading state flag
 * @param {string} [reverseLabel='Reverse'] - Label for the reverse button
 * @param {string} [reverseIcon] - Optional iconify icon name for the reverse button
 */
export default function SubmitReverseButtons({
  canSubmit = false,
  canReverse = false,
  canSubmitDetail = false,
  canReverseDetail = false,
  onSubmit,
  onReverse,
  submitting = false,
  reverseLabel = 'Reverse',
  reverseIcon
}) {
  const showSubmit = !!(canSubmit && canSubmitDetail)
  const showReverse = !!(canReverse && canReverseDetail)

  if (!showSubmit && !showReverse) return null

  return (
    <>
      {showSubmit && (
        <AppButton
          variant="success"
          size="sm"
          className="d-inline-flex align-items-center text-nowrap gap-1"
          onClick={onSubmit}
          disabled={submitting}
        >
          {submitting && <Spinner animation="border" size="sm" />}
          <span>Submit</span>
        </AppButton>
      )}
      {showReverse && (
        <AppButton
          variant="soft-danger"
          size="sm"
          className="d-inline-flex align-items-center text-nowrap gap-1"
          onClick={onReverse}
          disabled={submitting}
        >
          {reverseIcon ? (
            <IconifyIcon icon={reverseIcon} className="fs-16" />
          ) : (
            submitting && <Spinner animation="border" size="sm" />
          )}
          <span>{reverseLabel}</span>
        </AppButton>
      )}
    </>
  )
}
