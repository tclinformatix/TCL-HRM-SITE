/**
 * Shared vocabulary for the four requisition fulfilment axes.
 *
 * The backend keeps ordered/received (procurement), issued (consumption) and transferred
 * (delivery) as separate axes on each requisition line, all three-valued: nothing / partial /
 * complete. Mapping them through one table keeps the Requisition line table and the Material
 * Issue, Stock Transfer and Purchase Order panels reading the same way.
 */

/** Bootstrap variant for any of the *_status values the API returns. */
export const fulfilmentVariant = (status) => {
  if (!status) return 'secondary'
  if (/^FULLY_/.test(status)) return 'success'
  if (/^PARTIALLY_/.test(status)) return 'warning'
  return 'secondary'
}

/** Header-level derived progress (Requisition.fulfilment_status). */
export const FULFILMENT_STATUS_COLORS = {
  NOT_STARTED: 'secondary',
  PARTIALLY_FULFILLED: 'warning',
  FULLY_FULFILLED: 'success',
}

/** `NOT_ISSUED` → `Not Issued`. Used when the API sends no *_display companion. */
export const humanizeStatus = (status, fallback = '—') =>
  status ? status.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : fallback
