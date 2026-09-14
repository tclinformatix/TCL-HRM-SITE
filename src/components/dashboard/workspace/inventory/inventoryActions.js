'use client'

import {
  ADJUSTMENTS, GL_RECONCILIATION, GRNS, ITEMS, MATERIAL_ISSUES, OPENING_STOCK, QC, REPORTS,
  STOCK, TRANSFERS, WAREHOUSES,
} from './inventoryLinks'

/**
 * What a reader can DO from the inventory dashboard, and which existing grant
 * says so.
 *
 * The twin of `procurementActions.js`. The bands read widgets the manifest
 * already filtered on the server; these open other modules' create modals and
 * pages, gated by those modules' own features, which the manifest knows nothing
 * about -- so every entry names the exact grant its endpoint checks, and one
 * bulk request answers all of them. Feature slugs are the ones each module's
 * own page passes to `useModulePermissions`.
 */

export const CREATE_ACTIONS = [
  { key: 'create_grn', feature: 'manage-meterials-received', action: 'create', label: 'Goods receipt', icon: 'solar:inbox-in-broken' },
  { key: 'create_issue', feature: 'material-issue', action: 'create', label: 'Material issue', icon: 'solar:box-minimalistic-broken' },
  { key: 'create_issue_requisition', feature: 'material-issue', action: 'create', label: 'Issue against requisition', icon: 'solar:clipboard-list-broken' },
  { key: 'create_issue_grn', feature: 'material-issue', action: 'create', label: 'Issue from a receipt', icon: 'solar:box-broken' },
  { key: 'create_transfer', feature: 'stock-transfer', action: 'create', label: 'Stock transfer', icon: 'solar:transfer-horizontal-broken' },
  { key: 'create_adjustment', feature: 'stock-adjustment', action: 'create', label: 'Stock adjustment', icon: 'solar:tuning-square-broken' },
  { key: 'create_count', feature: 'physical-count', action: 'create', label: 'Physical count', icon: 'solar:checklist-minimalistic-broken' },
  { key: 'create_qc', feature: 'qc-inspection', action: 'create', label: 'Quality inspection', icon: 'solar:shield-check-broken' },
]

export const PAGE_LINKS = [
  { feature: 'warehouse-stock-balance', href: `${STOCK}?tab=balance`, label: 'Stock balances', icon: 'solar:box-broken', group: 'Stock' },
  { feature: 'inventory-stock-ledger', href: `${STOCK}?tab=ledger`, label: 'Stock ledger', icon: 'solar:notebook-broken', group: 'Stock' },
  { feature: 'item', href: ITEMS, label: 'Items', icon: 'solar:widget-broken', group: 'Stock' },
  { feature: 'warehouse-management', href: WAREHOUSES, label: 'Warehouses', icon: 'solar:garage-broken', group: 'Stock' },
  { feature: 'manage-meterials-received', href: GRNS, label: 'Goods receipts', icon: 'solar:inbox-in-broken', group: 'Receiving' },
  { feature: 'qc-inspection', href: QC, label: 'Quality inspections', icon: 'solar:shield-check-broken', group: 'Receiving' },
  { feature: 'opening-stock', href: OPENING_STOCK, label: 'Opening stock', icon: 'solar:archive-broken', group: 'Receiving' },
  { feature: 'material-issue', href: MATERIAL_ISSUES, label: 'Material issues', icon: 'solar:box-minimalistic-broken', group: 'Issuing & moving' },
  { feature: 'stock-transfer', href: TRANSFERS, label: 'Stock transfers', icon: 'solar:transfer-horizontal-broken', group: 'Issuing & moving' },
  { feature: 'stock-adjustment', href: ADJUSTMENTS, label: 'Stock adjustments', icon: 'solar:tuning-square-broken', group: 'Issuing & moving' },
  { feature: 'physical-count', href: `${ADJUSTMENTS}?tab=physical-count`, label: 'Physical counts', icon: 'solar:checklist-minimalistic-broken', group: 'Issuing & moving' },
  { feature: 'inventory-gl-reconciliation', href: GL_RECONCILIATION, label: 'GL reconciliation', icon: 'solar:scale-broken', group: 'Control & reports' },
  { feature: 'inventory-reports', href: REPORTS, label: 'Inventory report hub', icon: 'solar:chart-square-broken', group: 'Control & reports' },
]

export const PAGE_GROUP_ORDER = ['Stock', 'Receiving', 'Issuing & moving', 'Control & reports']

/** Stable across renders -- `useBulkPagePermissions` keys its one fetch on this. */
export const GRANTS_CONFIG = (() => {
  const config = {}
  const add = (feature, action) => {
    config[feature] = Array.from(new Set([...(config[feature] || []), action]))
  }
  CREATE_ACTIONS.forEach((entry) => add(entry.feature, entry.action))
  PAGE_LINKS.forEach((entry) => add(entry.feature, 'view'))
  add('purchase-order', 'view')
  return config
})()

export const canDo = (grants, key) => {
  const entry = CREATE_ACTIONS.find((row) => row.key === key)
  return Boolean(entry && grants?.[entry.feature]?.[entry.action])
}
