'use client'

import React from 'react'
import AppBadge from './AppBadge'


/**
 * StatusBadge — single source of truth for the entire ERP status palette.
 * Maps any backend status string to a react-bootstrap `Badge` with a soft variant,
 * custom-tailored border, and colored status indicator dot.
 *
 * @param {string} value           - raw status key (e.g. 'frozen', 'submitted')
 * @param {string} [status_display]- human label; falls back to a prettified value
 * @param {string} [variant]       - force a specific bg variant (overrides the map)
 * @param {string} [className]
 */

const STATUS_VARIANTS = {
  // Not started / neutral
  draft: 'secondary',
  identified: 'secondary',
  proposed: 'secondary',
  suggested: 'secondary',
  not_submitted: 'secondary',
  queued: 'secondary',
  not_planned: 'secondary',
  new: 'secondary',
  open: 'success',
  dismissed: 'secondary',
  reopened: 'success',
  inactive: 'secondary',
  unposted: 'secondary',
  imported: 'secondary',
  unmatched: 'secondary',
  ignored: 'secondary',

  // In progress
  in_progress: 'primary',
  running: 'primary',
  // Bulk upload job stages (bulk_operations.BulkJobStatus)
  parsing: 'primary',
  validating: 'primary',
  committing: 'primary',
  assessed: 'primary',
  baseline: 'primary',
  revised: 'primary',
  under_review: 'primary',
  assigned: 'primary',
  sent_to_vendor: 'primary',
  po_created: 'primary',
  inspected: 'primary',
  counted: 'primary',
  received: 'primary',
  paid: 'success',

  // Awaiting action
  unpaid: 'warning',
  to_be_paid: 'warning',
  current: 'info',
  past: 'success',
  pending: 'warning',
  pending_approval: 'warning',
  awaiting_grn: 'warning',
  processing: 'warning',
  capa_pending: 'warning',
  projected: 'warning',
  conditional: 'warning',
  rework: 'warning',
  waived: 'warning',
  exempt: 'warning',
  exempted: 'warning',
  on_hold: 'warning',
  credit_hold: 'warning',
  maintenance: 'warning',
  repair: 'warning',
  modification_requested: 'warning',
  partial: 'warning',
  partially_matched: 'warning',
  partially_disbursed: 'warning',
  // Checked but not yet imported — the bulk upload review pause
  validated: 'warning',
  unprocessed: 'warning',
  quarantine: 'warning',

  // Good / done / approved
  submitted: 'success',
  approved: 'success',
  recovered: 'success',
  applied: 'success',
  // Emergency Advance & Early Payouts
  not_migrated: 'warning',
  migrated: 'info',
  disbursed: 'success',
  // Emergency Advance & Early Payouts (resolved is 'dark' elsewhere; those pages pass a variant)
  unresolved: 'warning',
  not_calculated: 'secondary',
  no_run: 'secondary',
  active: 'success',
  frozen: 'success',
  processed: 'success',
  accepted: 'success',
  verified: 'success',
  signed: 'success',
  done: 'success',
  completed: 'success',
  converted: 'success',
  delivered: 'success',
  finalized: 'info',
  pass: 'success',
  implemented: 'success',
  achieved: 'success',
  awarded: 'success',
  billed: 'success',
  credited: 'success',
  mirrored: 'info',
  posted: 'success',
  issued: 'success',
  fully_received: 'success',
  fully_billed: 'success',
  available: 'success',
  po_approved: 'success',
  published: 'success',
  adjusted: 'success',
  cleared: 'success',
  verified_match: 'success',
  reconciled: 'success',
  matched: 'success',
  invoiced: 'success',

  // Info / Light Progress
  scheduled: 'info',
  pending_application: 'warning',
  fixed: 'info',
  calculated: 'primary',
  resolved: 'info',
  presented: 'info',
  deposited: 'info',
  acknowledged: 'info',
  partially_received: 'info',

  partially_billed: 'info',
  partially_converted: 'info',
  partially_delivered: 'info',
  partially_invoiced: 'info',
  partially_paid: 'info',
  dispatched: 'info',
  rfq: 'info',
  viewed: 'info',
  pending_inspection: 'info',

  // Bad / blocked
  rejected: 'danger',
  cancelled: 'danger',
  failed: 'danger',
  occurred: 'danger',
  overdue: 'danger',
  not_invoiced: 'warning',
  fail: 'danger',
  deleted: 'danger',
  disposed: 'danger',
  bounced: 'danger',
  exception: 'danger',

  // Terminal / archived
  closed: 'danger',
  lost: 'danger',
  stopped: 'dark',
  superseded: 'dark',
  released: 'dark',
  archived: 'dark',
  reversed: 'dark',

  // Employee statuses
  resigned: 'info',
  terminated: 'danger',
  retired: 'secondary',

  // Attendance statuses
  present: 'success',
  absent: 'danger',
  late: 'warning',
  'half day': 'info',
  half_day: 'info',
  'on leave': 'secondary',
  on_leave: 'secondary',
  holiday: 'primary',
  'exchanged leave': 'dark',
  exchanged_leave: 'dark',
}

const CUSTOM_LABELS = {
  unpaid: 'Unpaid',
  to_be_paid: 'To Be Paid',
  current: 'Current',
  past: 'Paid',
  posted_to_ap: 'Posted to AP',
  capa_pending: 'CAPA Pending',
  not_planned: 'Not Planned',
  not_submitted: 'Not Submitted',
  in_progress: 'In Progress',
  on_hold: 'On Hold',
  exempt: 'Exempt',
  exempted: 'Exempted',
  under_review: 'Under Review',
  pending_approval: 'Pending Approval',
  awaiting_grn: 'Awaiting Buyer Receipt',
  sent_to_vendor: 'Sent to Vendor',
  partially_received: 'Partially Received',
  partially_billed: 'Partially Billed',
  fully_received: 'Fully Received',
  fully_billed: 'Fully Billed',
  rfq: 'RFQ',
  po_created: 'PO Created',
  po_approved: 'PO Approved',
  viewed: 'Viewed',
  published: 'Published',
  active: 'Active',
  deleted: 'Deleted',
  inactive: 'Inactive',
  pending_inspection: 'Pending Inspection',
  inspected: 'Inspected',
  reversed: 'Reversed',
  counted: 'Counted',
  adjusted: 'Adjusted',
  available: 'Available',
  disposed: 'Disposed',
  maintenance: 'Maintenance',
  repair: 'Repair',
  modification_requested: 'Modification Requested',
  presented: 'Presented',
  cleared: 'Cleared',
  bounced: 'Bounced',
  stopped: 'Stopped',
  received: 'Received',
  deposited: 'Deposited',
  unposted: 'Unposted',
  imported: 'Imported',
  reconciled: 'Reconciled',
  unmatched: 'Unmatched',
  matched: 'Matched',
  partial: 'Partial',
  partially_matched: 'Partially Matched',
  exception: 'Exception',
  ignored: 'Ignored',
  applied: 'Applied',
  scheduled: 'Scheduled',
  pending_application: 'Pending Application',
  // Bulk upload job stages
  parsing: 'Reading File',

  validating: 'Checking Rows',
  validated: 'Checked — Awaiting Import',
  committing: 'Importing',
  processed: 'Processed',
  unprocessed: 'Unprocessed',
  quarantine: 'Quarantine',
}

const prettify = (v) => {
  const lowercaseVal = String(v ?? '').trim().toLowerCase()
  if (CUSTOM_LABELS[lowercaseVal]) {
    return CUSTOM_LABELS[lowercaseVal]
  }
  const snake = lowercaseVal.replace(/[\s-]+/g, '_')
  if (CUSTOM_LABELS[snake]) {
    return CUSTOM_LABELS[snake]
  }
  return lowercaseVal
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export const getStatusVariant = (value) => {
  let normalizedValue = value
  if (typeof value === 'boolean') {
    normalizedValue = value ? 'active' : 'inactive'
  } else if (typeof value === 'string') {
    const lower = value.toLowerCase()
    if (lower === 'true') normalizedValue = 'active'
    else if (lower === 'false') normalizedValue = 'inactive'
  }
  const raw = String(normalizedValue ?? '').trim().toLowerCase()
  const snake = raw.replace(/[\s-]+/g, '_')
  return STATUS_VARIANTS[raw] || STATUS_VARIANTS[snake] || 'secondary'
}

const StatusBadge = ({ value, status_display, variant, className = 'fw-semibold', style }) => {
  if (value === undefined || value === null || value === '') {
    return <span className="text-muted">—</span>
  }
  let normalizedValue = value
  if (typeof value === 'boolean') {
    normalizedValue = value ? 'active' : 'inactive'
  } else if (typeof value === 'string') {
    const lower = value.toLowerCase()
    if (lower === 'true') normalizedValue = 'active'
    else if (lower === 'false') normalizedValue = 'inactive'
  }
  const bg = variant || getStatusVariant(normalizedValue)
  const label = status_display || prettify(normalizedValue)
  return (
    <AppBadge
      variant={bg}
      size="sm"
      dot
      className={className}
      style={{
        textTransform: 'none',
        ...style,
      }}
    >
      {label}
    </AppBadge>
  )
}

export default StatusBadge
