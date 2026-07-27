'use client'

import { balanceHref, fmtMoney, ledgerHref } from '../../warehouse-management/components/dashboard/dashboardHelpers'

export { fmtMoney }

/**
 * Anything below this is rounding noise, not a variance. Mirrors MATERIALITY in
 * inventory_management/gl_reconciliation/models.py — the two must agree, or the UI
 * will flag a difference the backend considers reconciled (or the reverse).
 */
export const MATERIALITY = 0.005

export const isMaterial = (value) => Math.abs(Number(value || 0)) >= MATERIALITY

/**
 * Presentation for each variance bucket. `leg` says WHICH comparison the bucket
 * explains — 'B' buckets net against the ledger-vs-GL variance, 'A' buckets describe
 * ledger-vs-balance drift, and 'context' buckets only split a figure for the reader.
 * Mixing them in one running total is the mistake this mapping exists to prevent.
 */
export const BUCKET_META = {
  UNPOSTED_VOUCHER: {
    leg: 'B',
    variant: 'warning',
    icon: 'solar:clock-circle-broken',
    hint: 'Timing. Post the voucher and the gap closes itself.',
  },
  STOCK_WITHOUT_VOUCHER: {
    leg: 'B',
    variant: 'danger',
    icon: 'solar:box-broken',
    hint: 'Stock moved with no GL effect. The asset is misstated until a voucher exists.',
  },
  VOUCHER_WITHOUT_STOCK: {
    leg: 'B',
    variant: 'danger',
    icon: 'solar:document-text-broken',
    hint: 'Manual or foreign postings on an inventory control account.',
  },
  OUT_OF_REGISTRY_ACCOUNT: {
    leg: 'B',
    variant: 'info',
    icon: 'solar:wallet-broken',
    hint: 'Inventory value on an account the registry does not cover yet.',
  },
  PERIOD_CUTOFF: {
    leg: 'B',
    variant: 'secondary',
    icon: 'solar:calendar-broken',
    hint: 'Movement and voucher fall in different periods.',
  },
  LEDGER_VS_BALANCE: {
    leg: 'A',
    variant: 'danger',
    icon: 'solar:scale-broken',
    hint: 'The balance cache disagrees with its own ledger history.',
  },
  ZERO_QTY_RESIDUAL: {
    leg: 'A',
    variant: 'warning',
    icon: 'solar:trash-bin-trash-broken',
    hint: 'Value left behind on an emptied bucket.',
  },
  NON_AVAILABLE_STATUS: {
    leg: 'context',
    variant: 'info',
    icon: 'solar:hourglass-broken',
    hint: 'Already inside both totals — shown so the asset is not read as all sellable.',
  },
  RESIDUAL: {
    leg: 'B',
    variant: 'danger',
    icon: 'solar:question-circle-broken',
    hint: 'Nothing accounts for this. Investigate before closing.',
  },
}

export const bucketMeta = (bucket) => BUCKET_META[bucket] || { leg: 'B', variant: 'secondary', icon: 'solar:info-circle-broken', hint: '' }

export const STATUS_VARIANT = {
  DRAFT: 'secondary',
  IN_PROGRESS: 'info',
  PENDING_APPROVAL: 'warning',
  CLOSED: 'success',
  REOPENED: 'primary',
  REJECTED: 'danger',
}

/**
 * Severity of the headline banner. Deliberately three-valued: a gap that is fully
 * attributed is NOT the same problem as an unexplained one, and painting both red is
 * why an always-on "OUT OF BALANCE" badge stops being read.
 */
export const reconSeverity = ({ residual, drift, gross } = {}) => {
  if (isMaterial(residual) || isMaterial(drift)) return 'danger'
  if (isMaterial(gross)) return 'warning'
  return 'success'
}

export const SEVERITY_COPY = {
  danger: { label: 'NEEDS INVESTIGATION', icon: 'solar:danger-broken' },
  warning: { label: 'EXPLAINED', icon: 'solar:info-circle-broken' },
  success: { label: 'RECONCILED', icon: 'solar:check-circle-broken' },
}

/** Deep-link into the reconciliation workspace, optionally straight to one document. */
export const reconHref = (companyId, reconciliationId) => {
  const p = new URLSearchParams()
  if (companyId) p.set('company', String(companyId))
  const base = '/inventory-management/gl-reconciliation'
  return reconciliationId ? `${base}/${reconciliationId}?${p.toString()}` : `${base}?${p.toString()}`
}

/**
 * Where a drill-down row's source document lives, so every line is clickable.
 *
 * `companyId` is required by all three destinations — the voucher page reads it as
 * `comp`, the stock-management tabs as `company`. Omitting it lands the user on an
 * empty page with no company selected, which reads as a broken link.
 */
export const bucketRowLink = (bucket, row = {}, companyId) => {
  if (row.warehouse_id && (bucket === 'LEDGER_VS_BALANCE' || bucket === 'ZERO_QTY_RESIDUAL')) {
    return { label: 'View balance', href: balanceHref(companyId, { warehouse: row.warehouse_id }) }
  }
  const entryId = row.journal_entry_id || row.entry_id
  if (entryId) {
    // Canonical voucher route, matching how GRN / Material Issue / Stock Transfer
    // detail pages link to it. A DRAFT voucher has no doc_no yet, hence the fallback
    // label.
    return {
      label: row.voucher_no || 'Voucher',
      href: `/accounting/voucher-details/${entryId}/?comp=${companyId || ''}`,
    }
  }
  if (row.item_id) {
    return { label: 'View ledger', href: ledgerHref(companyId, { item: row.item_id, warehouse: row.warehouse_id }) }
  }
  return null
}
