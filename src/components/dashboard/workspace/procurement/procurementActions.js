'use client'

import {
  COMPARATIVE_STATEMENTS, GRNS, PAYMENTS, PROCUREMENT_REPORTS, PURCHASE_ORDERS,
  RAISED_REQUISITIONS, RFQS, SUPPLIER_QUOTATIONS, TERMS, VENDOR_BILLS, VENDORS,
} from './procurementLinks'

/**
 * What a reader can DO from this dashboard, and which existing grant says so.
 *
 * ## Why this page checks permissions at all
 *
 * The bands read widgets the manifest already filtered on the server. These do
 * not: they open other modules' create modals and pages, gated by those
 * modules' own features, which the manifest knows nothing about. Offering a
 * "New purchase order" button to somebody without `purchase-order:create`
 * would end in a 403 after they had filled in the form -- so every entry here
 * names the exact grant its endpoint checks, and one bulk request answers all
 * of them.
 *
 * Feature slugs are the module's own, the same ones its list page asks for.
 */

export const CREATE_ACTIONS = [
  { key: 'create_po', feature: 'purchase-order', action: 'create', label: 'Purchase order', icon: 'solar:cart-plus-broken' },
  { key: 'create_rfq', feature: 'request-for-quotation', action: 'create', label: 'Request for quotation', icon: 'solar:letter-opened-broken' },
  { key: 'create_cs', feature: 'comparative-statement', action: 'create', label: 'Comparative statement', icon: 'solar:scale-broken' },
  { key: 'create_grn', feature: 'manage-meterials-received', action: 'create', label: 'Goods receipt', icon: 'solar:box-broken' },
  { key: 'create_bill', feature: 'vendor-bill', action: 'create', label: 'Supplier bill', icon: 'solar:bill-list-broken' },
  { key: 'create_payment', feature: 'payment-management', action: 'create', label: 'Supplier payment', icon: 'solar:wallet-money-broken' },
]

export const PAGE_LINKS = [
  { feature: 'raised-requisitions-for-purchase', href: RAISED_REQUISITIONS, label: 'Raised requisitions', icon: 'solar:clipboard-list-broken', group: 'Sourcing' },
  { feature: 'request-for-quotation', href: RFQS, label: 'Requests for quotation', icon: 'solar:letter-opened-broken', group: 'Sourcing' },
  { feature: 'supplier-quotation', href: SUPPLIER_QUOTATIONS, label: 'Supplier quotations', icon: 'solar:document-text-broken', group: 'Sourcing' },
  { feature: 'comparative-statement', href: COMPARATIVE_STATEMENTS, label: 'Comparative statements', icon: 'solar:scale-broken', group: 'Sourcing' },
  { feature: 'purchase-order', href: PURCHASE_ORDERS, label: 'Purchase orders', icon: 'solar:cart-large-broken', group: 'Ordering' },
  { feature: 'terms-and-conditions', href: TERMS, label: 'Terms & conditions', icon: 'solar:document-broken', group: 'Ordering' },
  { feature: 'manage-meterials-received', href: GRNS, label: 'Goods receipts', icon: 'solar:box-broken', group: 'Receiving & paying' },
  { feature: 'vendor-bill', href: VENDOR_BILLS, label: 'Supplier bills', icon: 'solar:bill-list-broken', group: 'Receiving & paying' },
  { feature: 'payment-management', href: PAYMENTS, label: 'Payments', icon: 'solar:wallet-money-broken', group: 'Receiving & paying' },
  { feature: 'vendors', href: VENDORS, label: 'Vendors', icon: 'solar:users-group-rounded-broken', group: 'Suppliers & reports' },
  { feature: 'procurement-reports', href: PROCUREMENT_REPORTS, label: 'Procurement report hub', icon: 'solar:chart-square-broken', group: 'Suppliers & reports' },
]

export const PAGE_GROUP_ORDER = ['Sourcing', 'Ordering', 'Receiving & paying', 'Suppliers & reports']

/** Stable across renders -- `useBulkPagePermissions` keys its one fetch on this. */
export const GRANTS_CONFIG = (() => {
  const config = {}
  const add = (feature, action) => {
    config[feature] = Array.from(new Set([...(config[feature] || []), action]))
  }
  CREATE_ACTIONS.forEach((entry) => add(entry.feature, entry.action))
  PAGE_LINKS.forEach((entry) => add(entry.feature, 'view'))
  return config
})()

export const canDo = (grants, key) => {
  const entry = CREATE_ACTIONS.find((row) => row.key === key)
  return Boolean(entry && grants?.[entry.feature]?.[entry.action])
}
