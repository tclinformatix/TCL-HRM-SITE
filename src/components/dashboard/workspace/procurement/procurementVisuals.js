'use client'

export { AGEING_COLORS } from '../finance/financeVisuals'

/**
 * The procurement page's visual vocabulary, in one place.
 *
 * One colour per stage of the purchase-to-pay chain, used identically by the
 * flow bar, the trend chart and the KPI tiles -- so "billed" is the same teal in
 * all three and the reader learns the legend once.
 */
export const FLOW_COLORS = {
  committed: '#6366f1',
  received: '#22c55e',
  billed: '#06b6d4',
  awaiting: '#cbd5e1',
  unapproved: '#f59e0b',
}

/** Purchase-order status -> bar colour, grouped as the summary groups them. */
export const STATUS_GROUP_COLORS = {
  committed: ['#6366f1', '#818cf8', '#22c55e', '#4ade80', '#06b6d4', '#14b8a6', '#0ea5e9'],
  in_flight: ['#f59e0b', '#fbbf24'],
  closed: ['#94a3b8', '#cbd5e1'],
  other: ['#a855f7'],
}

/** Work-queue and attention group icons, by backend key. Unknown keys get a generic one. */
const ICONS = {
  po_drafts: 'solar:document-add-broken',
  orders_to_receive: 'solar:box-broken',
  raises_pending: 'solar:clipboard-list-broken',
  rfqs_to_compare: 'solar:scale-broken',
  comparisons_draft: 'solar:checklist-minimalistic-broken',
  grn_drafts: 'solar:inbox-in-broken',
  receipts_to_bill: 'solar:bill-list-broken',
  bill_drafts: 'solar:document-text-broken',
  bills_to_pay: 'solar:wallet-money-broken',
  deliveries_overdue: 'solar:truck-broken',
  orders_stalled: 'solar:hourglass-broken',
  raises_stalled: 'solar:clipboard-list-broken',
  receipts_draft: 'solar:box-broken',
  receipts_without_payable: 'solar:danger-triangle-broken',
}

export const groupIcon = (key) => ICONS[key] || 'solar:bell-bing-broken'

/** Days-old -> tone. Two weeks is the backend's `STALE_DAYS`. */
export const ageTone = (days) => {
  if (typeof days !== 'number') return 'secondary'
  if (days > 30) return 'danger'
  if (days > 14) return 'warning'
  return 'secondary'
}
