import { formatAmount } from '@/utils/numberFormatter'

/**
 * Voucher status → badge colour, for this page only.
 *
 * The shared `StatusBadge` maps both SUBMITTED and POSTED to green and both REVERSED and
 * ARCHIVED to dark, so the two distinctions that matter most on a voucher list — awaiting
 * approval vs. actually in the ledger, reversed vs. never posted — were invisible. That map
 * is used by every module in the app and `submitted: 'success'` is load-bearing elsewhere,
 * so the voucher table renders its status through this instead of changing it for everyone.
 *
 * RESUBMITTED had no entry at all and fell through to the same grey as DRAFT.
 */
export const STATUS_COLORS = {
  DRAFT: 'secondary',
  RESUBMITTED: 'warning',
  SUBMITTED: 'info',
  POSTED: 'success',
  REVERSED: 'danger',
  ARCHIVED: 'dark',
  Approved: 'success',
  Rejected: 'danger',
  Pending: 'warning',
}

export const statusVariant = (status) => STATUS_COLORS[String(status || '').toUpperCase()]
  || STATUS_COLORS[status]
  || 'secondary'

export const fmt = (v) => formatAmount(v)
export const toOpt = (arr, getValue, getLabel) => arr.map((i) => ({ value: getValue(i), label: getLabel(i) }))

/** Flatten nested fiscal period API structure → flat array */
export const flattenPeriods = (raw = []) => raw.flatMap((group) => Object.values(group).flat().filter(Boolean))

/** Parse accounting_condigurations into a { coaOptions, isMultiCOA } object */
export const parseCOAConfig = (cfg) => {
  if (!cfg || cfg.coa_type === 'Single COA' || !Array.isArray(cfg.entity_types)) return null
  return toOpt(
    cfg.entity_types,
    (i) => (typeof i === 'string' ? i : (i?.value ?? i?.id ?? i?.name ?? i)),
    (i) => (typeof i === 'string' ? i : (i?.label ?? i?.name ?? String(i?.value ?? i?.id ?? ''))),
  )
}
