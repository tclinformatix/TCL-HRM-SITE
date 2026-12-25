'use client'

import React from 'react'
import DecisionModal from './DecisionModal'

/**
 * Universal Rejection Confirmation Modal for negative actions across the ERP/HRM system.
 * Built on DecisionModal (and AppModal).
 *
 * Preconfigured with:
 * - Negative tone ('danger')
 * - Danger close-circle icon ('solar:close-circle-broken')
 * - 'Confirm Rejection' destructive button
 * - Mandatory rejection reason with red asterisk (*) and submit-guard validation
 */
export default function RejectModal({
  title = 'Reject Record',
  confirmLabel = 'Confirm Rejection',
  variant = 'danger',
  icon = 'solar:close-circle-broken',
  requireRemarks = true,
  remarksLabel = 'Rejection Reason',
  remarksPlaceholder = 'Specify the reason for rejection...',
  remarksRows = 3,
  ...props
}) {
  return (
    <DecisionModal
      type="negative"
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
