'use client'

import { balanceHref } from '@/app/(admin)/inventory-management/warehouse-management/components/dashboard/dashboardHelpers'
import { purchaseOrderLink, purchaseOrdersLink } from '../procurement/procurementLinks'

export { balanceHref, purchaseOrderLink, purchaseOrdersLink }

/**
 * Where an inventory figure goes when you click it.
 *
 * ## Every parameter name here was read off the destination, not guessed
 *
 * The same rule as `procurementLinks.js`. The inventory pages read their
 * filters through `useModuleFilters` with `company` as the company key -- not
 * the procurement pages' `company_id` -- and each builder emits only the names
 * its page lists in `filterKeys`:
 *
 *   * stock management  `tab=balance|ledger`; balance: `item, warehouse,
 *     stock_status, has_stock`; ledger: `item, warehouse, movement_type,
 *     date_from, date_to`
 *   * goods receipts    `status, purchase_order, warehouse, date_from, date_to`
 *   * material issues   `status, warehouse, project, requisition, item,
 *     date_from, date_to`
 *   * stock transfers   `status, source_warehouse, destination_warehouse,
 *     date_from, date_to`
 *   * adjustments       `status, warehouse, reason_code, date_from, date_to`;
 *     physical counts are a tab of the same page, `tab=physical-count`
 *   * QC inspections    `status, date_from, date_to`
 *   * opening stock     `status, warehouse`
 *   * items             `category_id`
 *   * the report hub    `report=<slug>`
 *   * approved requisitions carry no company key at all
 *
 * An empty value is dropped, so no page receives `?status=`.
 */

const BASE = '/inventory-management'
export const STOCK = `${BASE}/stock-management`
export const GRNS = `${BASE}/manage-meterials-received`
export const MATERIAL_ISSUES = `${BASE}/material-issue`
export const TRANSFERS = `${BASE}/stock-transfer`
export const ADJUSTMENTS = `${BASE}/stock-adjustment`
export const QC = `${BASE}/qc-inspection`
export const OPENING_STOCK = `${BASE}/opening-stock`
export const ITEMS = `${BASE}/item`
export const WAREHOUSES = `${BASE}/warehouse-management`
export const REPORTS = `${BASE}/inventory-reports`
export const GL_RECONCILIATION = `${BASE}/gl-reconciliation`
export const APPROVED_REQUISITIONS = '/requisition-management/approved-requisitions'

const withQuery = (path, params) => {
  const search = new URLSearchParams()
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  })
  const encoded = search.toString()
  return encoded ? `${path}?${encoded}` : path
}

export const ledgerLink = (companyId, { item, warehouse, movementType, from, to } = {}) =>
  withQuery(STOCK, {
    company: companyId,
    tab: 'ledger',
    item,
    warehouse,
    movement_type: movementType,
    date_from: from,
    date_to: to,
  })

export const grnsLink = (companyId, { status, purchaseOrder, warehouse, from, to } = {}) =>
  withQuery(GRNS, {
    company: companyId,
    status,
    purchase_order: purchaseOrder,
    warehouse,
    date_from: from,
    date_to: to,
  })

export const materialIssuesLink = (companyId, { status, warehouse, project, item, from, to } = {}) =>
  withQuery(MATERIAL_ISSUES, {
    company: companyId, status, warehouse, project, item, date_from: from, date_to: to,
  })

export const transfersLink = (companyId, { status, source, destination, from, to } = {}) =>
  withQuery(TRANSFERS, {
    company: companyId,
    status,
    source_warehouse: source,
    destination_warehouse: destination,
    date_from: from,
    date_to: to,
  })

export const adjustmentsLink = (companyId, { status, warehouse, reasonCode, from, to } = {}) =>
  withQuery(ADJUSTMENTS, {
    company: companyId, status, warehouse, reason_code: reasonCode, date_from: from, date_to: to,
  })

export const physicalCountsLink = (companyId, { status, warehouse } = {}) =>
  withQuery(ADJUSTMENTS, { company: companyId, tab: 'physical-count', status, warehouse })

export const qcLink = (companyId, { status, from, to } = {}) =>
  withQuery(QC, { company: companyId, status, date_from: from, date_to: to })

export const openingStockLink = (companyId, { status, warehouse } = {}) =>
  withQuery(OPENING_STOCK, { company: companyId, status, warehouse })

export const itemsLink = (companyId, { categoryId } = {}) =>
  withQuery(ITEMS, { company: companyId, category_id: categoryId })

export const reportLink = (companyId, slug) =>
  withQuery(REPORTS, { company: companyId, report: slug })

export const warehouseLink = (companyId, id) =>
  (id ? withQuery(`${WAREHOUSES}/${id}`, { company: companyId }) : withQuery(WAREHOUSES, { company: companyId }))

/**
 * A work-queue group's `route` hint, resolved against the table above. The
 * backend names a route and its filter values; only this file knows each
 * destination's parameter names. An unknown route renders as plain text.
 */
export const routeLink = (route, params, companyId, warehouse) => {
  const p = params || {}
  switch (route) {
    case 'purchase_orders': return purchaseOrdersLink(companyId, { status: p.status })
    case 'grns': return grnsLink(companyId, { status: p.status, warehouse })
    case 'requisitions': return APPROVED_REQUISITIONS
    case 'material_issues': return materialIssuesLink(companyId, { status: p.status, warehouse })
    case 'transfers': return transfersLink(companyId, { status: p.status })
    case 'adjustments': return adjustmentsLink(companyId, { status: p.status, warehouse })
    case 'opening_stock': return openingStockLink(companyId, { status: p.status, warehouse })
    case 'qc': return qcLink(companyId, { status: p.status })
    case 'physical_counts': return physicalCountsLink(companyId, { status: p.status, warehouse })
    default: return undefined
  }
}

/**
 * Attention rows carry the balance they describe; each opens the stock balance
 * filtered to that item and warehouse. Below-minimum rows name an item only.
 */
export const attentionRowLink = (row, companyId) => {
  if (!row) return undefined
  if (row.item_id || row.warehouse_id) {
    return balanceHref(companyId, { item: row.item_id, warehouse: row.warehouse_id, hasStock: true })
  }
  return undefined
}
