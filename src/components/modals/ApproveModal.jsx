'use client'

import React from 'react'
import DecisionModal from './DecisionModal'

/**
 * Universal Approval Confirmation Modal for positive actions across the ERP/HRM system.
 * Built on DecisionModal (and AppModal).
 *
 * Preconfigured with:
 * - Positive tone ('success')
 * - Success shield check icon ('solar:shield-check-bold')
 * - 'Confirm Approval' primary button
 * - Optional remarks input by default (can be turned off via showRemarks={false})
 */
export default function ApproveModal({
  title = 'Approve Record',
  confirmLabel = 'Confirm Approval',
  variant = 'success',
  icon = 'solar:shield-check-bold',
  requireRemarks = false,
  remarksLabel = 'Approval Remarks',
  remarksPlaceholder = 'Optional approval notes...',
  remarksRows = 2,
  ...props
}) {
  return (
    <DecisionModal
      type="positive"
      title={title}
      confirmLabel={confirmLabel}
      variant={variant}
      icon={icon}
      requireRemarks={requireRemarks}
      remarksLabel={remarksLabel}
      remarksPlaceholder={remarksPlaceholder}
      remarksRows={remarksRows}
      {...props}
    />
  )
}
