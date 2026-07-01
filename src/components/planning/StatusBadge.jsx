'use client'

import { Badge } from 'react-bootstrap'

/**
 * StatusBadge — single source of truth for the Planning & Forecasting status palette.
 * Maps any backend status string to a react-bootstrap `Badge` `bg` variant
 * (see frontend doc `00 §6`). Pass `status_display` for the human label.
 *
 * @param {string} value           - raw status key (e.g. 'frozen', 'submitted')
 * @param {string} [status_display]- human label; falls back to a prettified value
 * @param {string} [variant]       - force a specific bg variant (overrides the map)
 * @param {string} [className]
 */

// Default key → bg variant map. Where a status is ambiguous across groups in the
// doc (e.g. 'active', 'closed', 'submitted') we pick the most common P&F meaning.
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

  // In progress
  in_progress: 'primary',
  running: 'primary',
  assessed: 'primary',
  baseline: 'primary',
  revised: 'primary',
  under_review: 'primary',

  // Awaiting action
  submitted: 'warning',
  pending: 'warning',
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

  // Bad / blocked
  rejected: 'danger',
  cancelled: 'danger',
  failed: 'danger',
  occurred: 'danger',
  overdue: 'danger',
  fail: 'danger',

  // Terminal / archived
  closed: 'dark',
  superseded: 'dark',
  released: 'dark',
  resolved: 'dark',
  archived: 'dark',
}

const prettify = (v) =>
  String(v ?? '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())

export const getStatusVariant = (value) => STATUS_VARIANTS[String(value ?? '').toLowerCase()] || 'secondary'

const StatusBadge = ({ value, status_display, variant, className = 'fw-semibold' }) => {
  if (value === undefined || value === null || value === '') {
    return <span className="text-muted">—</span>
  }
  const bg = variant || getStatusVariant(value)
  const label = status_display || prettify(value)
  return (
    <Badge bg={bg} className={className}>
      {label}
    </Badge>
  )
}

export default StatusBadge
