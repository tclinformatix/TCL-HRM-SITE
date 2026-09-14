'use client'

export { STATUS_COLORS, STATUS_META } from '@/app/(admin)/inventory-management/warehouse-management/components/dashboard/dashboardHelpers'

/**
 * The inventory page's visual vocabulary, in one place.
 *
 * One colour per flow, used identically by the trend chart, the KPI tiles and
 * the lists -- so "received" is the same green everywhere and the reader learns
 * the legend once. Stock-status colours are the warehouse module's own
 * (`STATUS_COLORS`), re-exported rather than restated.
 */
export const FLOW_COLORS = {
  received: '#22c55e',
  consumed: '#6366f1',
  transferIn: '#06b6d4',
  transferOut: '#94a3b8',
  inbound: '#0ea5e9',
  overdue: '#ef4444',
  value: '#6366f1',
}

/** Age bands for the ageing donut, cool to hot. */
export const AGE_COLORS = ['#22c55e', '#84cc16', '#f59e0b', '#ef4444']

/** Work-queue and attention group icons, by backend key. Unknown keys get a generic one. */
const ICONS = {
  orders_to_receive: 'solar:box-broken',
  grn_drafts: 'solar:inbox-in-broken',
  requisitions_to_issue: 'solar:clipboard-list-broken',
  requisitions_to_transfer: 'solar:transfer-horizontal-broken',
  issue_drafts: 'solar:document-add-broken',
  transfer_drafts: 'solar:routing-2-broken',
  adjustment_drafts: 'solar:tuning-square-broken',
  opening_drafts: 'solar:archive-broken',
  qc_drafts: 'solar:shield-check-broken',
  counts_to_adjust: 'solar:checklist-minimalistic-broken',
  stock_idle_dead: 'solar:box-broken',
  stock_idle_non_moving: 'solar:hourglass-broken',
  stock_below_minimum: 'solar:cart-cross-broken',
  stock_expiring: 'solar:calendar-broken',
  stock_batch_undated: 'solar:question-circle-broken',
  stock_held: 'solar:lock-broken',
}

export const groupIcon = (key) => ICONS[key] || 'solar:bell-bing-broken'

/** Days-old -> tone, as on the procurement queue. */
export const ageTone = (days) => {
  if (typeof days !== 'number') return 'secondary'
  if (days > 30) return 'danger'
  if (days > 14) return 'warning'
  return 'secondary'
}

/**
 * Days on hand -> tone, from the Turnover report's own rating bounds
 * (`reports.turnover.utils.RATINGS`: 30 / 90 / 180 days of cover).
 */
export const coverTone = (days) => {
  if (typeof days !== 'number') return 'secondary'
  if (days <= 30) return 'success'
  if (days <= 90) return 'info'
  if (days <= 180) return 'warning'
  return 'danger'
}
