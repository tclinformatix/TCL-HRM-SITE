'use client'

/**
 * Where a procurement figure goes when you click it.
 *
 * ## Every parameter name here was read off the destination, not guessed
 *
 * The same rule as `finance/financeLinks.js`, and it matters more here because
 * the procurement pages do not agree with each other on what to call the
 * company. The builders below only emit parameters the target page reads:
 *
 *   * purchase order, RFQ, comparative statement, raised requisitions and
 *     vendor bill lists use `useModuleFilters` with `urlCompanyKey: 'company_id'`
 *     -- PO: `status, supplier, date_from, date_to` (+ `create, mode, source_id,
 *     source_label` to open the create modal); RFQ / CS / raises: `status`;
 *     vendor bill: `status, match_status, supplier`
 *   * the goods receipt list reads `company` (or `company_id`), `status`,
 *     `purchase_order`, `date_from`, `date_to` by hand
 *   * payment management reads `company`, `status`
 *   * the report hub reads `company` and `report=<slug>`
 *   * detail pages read `company_id`, except the goods receipt's, which is
 *     pushed with `company` by its own list page
 *
 * An empty value is dropped, so no page receives `?status=`.
 */

export const PURCHASE_ORDERS = '/procurement-management/purchase-order'
export const RAISED_REQUISITIONS = '/procurement-management/raised-requisitions-for-purchase'
export const RFQS = '/procurement-management/request-for-quotation'
export const COMPARATIVE_STATEMENTS = '/procurement-management/comparative-statement'
export const SUPPLIER_QUOTATIONS = '/procurement-management/supplier-quotation'
export const VENDOR_BILLS = '/procurement-management/vendor-bill'
export const PROCUREMENT_REPORTS = '/procurement-management/procurement-reports'
export const TERMS = '/procurement-management/terms-and-conditions'
export const GRNS = '/inventory-management/manage-meterials-received'
export const PAYMENTS = '/accounting/payment-management'
export const VENDORS = '/vendor-management/vendors'
export const APPROVED_REQUISITIONS = '/requisition-management/approved-requisitions'

const query = (params) => {
  const search = new URLSearchParams()
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  })
  const encoded = search.toString()
  return encoded ? `?${encoded}` : ''
}

const withQuery = (path, params) => `${path}${query(params)}`

export const purchaseOrdersLink = (companyId, { status, supplier, from, to } = {}) =>
  withQuery(PURCHASE_ORDERS, {
    company_id: companyId, status, supplier, date_from: from, date_to: to,
  })

export const purchaseOrderLink = (companyId, id) =>
  (id ? withQuery(`${PURCHASE_ORDERS}/${id}`, { company_id: companyId }) : purchaseOrdersLink(companyId))

export const raisesLink = (companyId, { status } = {}) =>
  withQuery(RAISED_REQUISITIONS, { company_id: companyId, status })

export const raiseLink = (companyId, id) =>
  (id ? withQuery(`${RAISED_REQUISITIONS}/${id}`, { company_id: companyId }) : raisesLink(companyId))

export const rfqsLink = (companyId, { status } = {}) =>
  withQuery(RFQS, { company_id: companyId, status })

export const comparisonsLink = (companyId, { status } = {}) =>
  withQuery(COMPARATIVE_STATEMENTS, { company_id: companyId, status })

export const vendorBillsLink = (companyId, { status, matchStatus, supplier } = {}) =>
  withQuery(VENDOR_BILLS, {
    company_id: companyId, status, match_status: matchStatus, supplier,
  })

export const grnsLink = (companyId, { status, purchaseOrder, from, to } = {}) =>
  withQuery(GRNS, {
    company: companyId, status, purchase_order: purchaseOrder, date_from: from, date_to: to,
  })

export const grnLink = (companyId, id) =>
  (id ? withQuery(`${GRNS}/${id}`, { company: companyId }) : grnsLink(companyId))

export const paymentsLink = (companyId, { status } = {}) =>
  withQuery(PAYMENTS, { company: companyId, status })

export const vendorLink = (id) => (id ? `${VENDORS}/${id}` : VENDORS)

export const reportLink = (companyId, slug) =>
  withQuery(PROCUREMENT_REPORTS, { company: companyId, report: slug })

/**
 * A work-queue or attention group's `route` hint, resolved against the table
 * above. The backend names a route and its filter values; only this file knows
 * each destination's parameter names. An unknown route renders as plain text.
 */
export const routeLink = (route, params, companyId) => {
  const p = params || {}
  switch (route) {
    case 'purchase_orders': return purchaseOrdersLink(companyId, { status: p.status })
    case 'raises': return raisesLink(companyId, { status: p.status })
    case 'rfqs': return rfqsLink(companyId, { status: p.status })
    case 'comparisons': return comparisonsLink(companyId, { status: p.status })
    case 'grns': return grnsLink(companyId, { status: p.status })
    case 'bills': return vendorBillsLink(companyId, { status: p.status })
    case 'payments': return paymentsLink(companyId, { status: p.status })
    default: return undefined
  }
}

/** Attention rows carry document ids; this is which detail page each group's ids open. */
export const attentionRowLink = (groupKey, rowId, companyId) => {
  switch (groupKey) {
    case 'deliveries_overdue':
    case 'orders_stalled':
      return purchaseOrderLink(companyId, rowId)
    case 'raises_stalled':
      return raiseLink(companyId, rowId)
    case 'receipts_draft':
    case 'receipts_without_payable':
      return grnLink(companyId, rowId)
    default:
      return undefined
  }
}
