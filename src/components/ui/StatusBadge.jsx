'use client'

import { Badge } from 'react-bootstrap'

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
  open: 'secondary',
  dismissed: 'secondary',
  reopened: 'secondary',
  inactive: 'secondary',

  // In progress
  in_progress: 'primary',
  running: 'primary',
  assessed: 'primary',
  baseline: 'primary',
  revised: 'primary',
  under_review: 'primary',
  assigned: 'primary',
  sent_to_vendor: 'primary',
  po_created: 'primary',
  inspected: 'primary',

  // Awaiting action
  submitted: 'warning',
  pending: 'warning',
  pending_approval: 'warning',
  capa_pending: 'warning',
  projected: 'warning',
  conditional: 'warning',
  rework: 'warning',
  waived: 'warning',
  on_hold: 'warning',

  // Good / done / approved
  approved: 'success',
  active: 'success',
  frozen: 'success',
  accepted: 'success',
  verified: 'success',
  signed: 'success',
  done: 'success',
  completed: 'success',
  pass: 'success',
  implemented: 'success',
  achieved: 'success',
  awarded: 'success',
  billed: 'success',
  posted: 'success',
  issued: 'success',
  fully_received: 'success',
  fully_billed: 'success',
  po_approved: 'success',
  published: 'success',

  // Info / Light Progress
  fixed: 'info',
  posted_to_ap: 'info',
  acknowledged: 'info',
  partially_received: 'info',
  partially_billed: 'info',
  rfq: 'info',
  viewed: 'info',
  pending_inspection: 'info',

  // Bad / blocked
  rejected: 'danger',
  cancelled: 'danger',
  failed: 'danger',
  occurred: 'danger',
  overdue: 'danger',
  fail: 'danger',
  deleted: 'danger',

  // Terminal / archived
  closed: 'dark',
  superseded: 'dark',
  released: 'dark',
  resolved: 'dark',
  archived: 'dark',
  reversed: 'dark',
}

const CUSTOM_LABELS = {
  posted_to_ap: 'Posted to AP',
  capa_pending: 'CAPA Pending',
  not_planned: 'Not Planned',
  not_submitted: 'Not Submitted',
  in_progress: 'In Progress',
  on_hold: 'On Hold',
  under_review: 'Under Review',
  pending_approval: 'Pending Approval',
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
  deleted: 'Deleted',
  inactive: 'Inactive',
  pending_inspection: 'Pending Inspection',
  inspected: 'Inspected',
  reversed: 'Reversed',
}

const prettify = (v) => {
  const lowercaseVal = String(v ?? '').toLowerCase()
  if (CUSTOM_LABELS[lowercaseVal]) {
    return CUSTOM_LABELS[lowercaseVal]
  }
  return String(v ?? '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export const getStatusVariant = (value) => STATUS_VARIANTS[String(value ?? '').toLowerCase()] || 'secondary'

const StatusBadge = ({ value, status_display, variant, className = 'fw-semibold' }) => {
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
    <Badge
      className={`badge-soft-${bg} border border-${bg} border-opacity-25 d-inline-flex align-items-center gap-1.5 rounded px-2.5 py-1 ${className}`}
      style={{
        fontSize: '11px',
        letterSpacing: '0.2px',
        textTransform: 'none',
      }}
    >
      <span
        className={`bg-${bg} rounded-circle`}
        style={{
          width: '5px',
          height: '5px',
          display: 'inline-block',
          opacity: 0.85,
        }}
      />
      <span>{label}</span>
    </Badge>
  )
}

export default StatusBadge
