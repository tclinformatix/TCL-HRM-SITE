import { formatAmount } from '@/utils/numberFormatter'

// ── Status → Bootstrap badge color mapping ────────────────────────────────────
export const STATUS_COLORS = {
  DRAFT:     'secondary',
  SUBMITTED: 'info',
  APPROVED:  'success',
  REJECTED:  'danger',
  RECIEVED:  'primary',
}

// ── Priority → Bootstrap badge color mapping ──────────────────────────────────
export const PRIORITY_COLORS = {
  LOW:    'secondary',
  MEDIUM: 'warning',
  HIGH:   'danger',
  URGENT: 'dark',
}

// ── Statuses and priorities as static option lists ────────────────────────────
export const REQUISITION_STATUSES = [
  {
 value: 'DRAFT',
label: 'Draft' 
},
  {
 value: 'SUBMITTED',
label: 'Submitted' 
},
  {
 value: 'APPROVED',
label: 'Approved' 
},
  {
 value: 'REJECTED',
label: 'Rejected' 
},
  {
 value: 'RECIEVED',
label: 'Received' 
},
]

export const PRIORITY_OPTIONS = [
  {
 value: 'LOW',
label: 'Low' 
},
  {
 value: 'MEDIUM',
label: 'Medium' 
},
  {
 value: 'HIGH',
label: 'High' 
},
  {
 value: 'URGENT',
label: 'Urgent' 
},
]

// ── Utility helpers ───────────────────────────────────────────────────────────
export const fmt = (v) => formatAmount(v)

export const toOpt = (arr, getValue, getLabel) =>
  arr.map((i) => ({
 value: getValue(i),
label: getLabel(i) 
}))

/** Format an ISO date string to a readable local date. */
export const fmtDate = (v) =>
  v ? new Date(v).toLocaleDateString(undefined, {
 year: 'numeric',
month: 'short',
day: '2-digit' 
}) : '—'

/** Default empty pagination state (matches PaginationBar expectations). */
export const EMPTY_PAGINATION = {
  currentPage:  1,
  totalPage:    1,
  previousPage: null,
  nextPage:     null,
  totalData:    0,
}

/** Default filter state. */
export const DEFAULT_FILTERS = {
  search:      '',
  project:     '',
  status:      '',
  priority:    '',
  created_by:  '',
  date_from:   '',
  date_to:     '',
}
