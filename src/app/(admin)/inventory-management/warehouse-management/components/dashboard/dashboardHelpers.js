'use client'

import { moneyFormatter } from '@/components/dashboard/dashboardHelpers'

/**
 * Inventory's dashboard helpers.
 *
 * The theming, collapse state and generic number formatting were promoted to
 * `@/components/dashboard/dashboardHelpers` when HRM needed the same kit; they
 * are re-exported here so every existing inventory import keeps working. What
 * remains below is genuinely inventory's: the stock-status vocabulary, its
 * palette, 3-decimal money, and the deep-link builders into the stock lists.
 */
export {
  CHART_FONT_FAMILY,
  fmtAmount,
  fmtCompact,
  fmtInt,
  fmtPercent,
  fmtQty,
  moneyFormatter,
  usePersistedCollapse,
  useChartTheme,
  useThemeMode,
} from '@/components/dashboard/dashboardHelpers'

/**
 * Canonical stock-status colors, shared across every inventory chart/tile so the
 * green/amber/red language reads the same everywhere (matches StockAnalyticsTab).
 */
export const STATUS_COLORS = {
  AVAILABLE: '#10b981',
  QUARANTINE: '#f59e0b',
  REJECTED: '#ef4444',
}

export const STATUS_META = {
  AVAILABLE: { label: 'Available', variant: 'success', icon: 'solar:check-circle-broken' },
  QUARANTINE: { label: 'Quarantine (QC Hold)', variant: 'warning', icon: 'solar:hourglass-broken' },
  REJECTED: { label: 'Rejected', variant: 'danger', icon: 'solar:close-circle-broken' },
}

/** Money — 3 decimals to match the ledger's base-unit valuation. */
export const fmtMoney = moneyFormatter(3)

const INVENTORY_BASE = '/inventory-management'

/**
 * Deep-link into the Stock Management → Warehouse Stock Balance list, pre-filtered.
 * The balance tab reads `stock_status` / `warehouse` / `has_stock` straight off the
 * URL (via useModuleFilters), so a status tile can open the exact filtered list.
 */
export const balanceHref = (companyId, { status, warehouse, item, hasStock } = {}) => {
  const p = new URLSearchParams()
  if (companyId) p.set('company', String(companyId))
  p.set('tab', 'balance')
  if (status) p.set('stock_status', status)
  if (warehouse) p.set('warehouse', String(warehouse))
  if (item) p.set('item', String(item))
  if (hasStock) p.set('has_stock', 'true')
  return `${INVENTORY_BASE}/stock-management?${p.toString()}`
}

/** Deep-link into the Stock Management → Inventory Stock Ledger list, pre-filtered. */
export const ledgerHref = (companyId, { item, warehouse } = {}) => {
  const p = new URLSearchParams()
  if (companyId) p.set('company', String(companyId))
  p.set('tab', 'ledger')
  if (item) p.set('item', String(item))
  if (warehouse) p.set('warehouse', String(warehouse))
  return `${INVENTORY_BASE}/stock-management?${p.toString()}`
}

/**
 * Map a ledger movement row to its originating voucher route so movement feeds are
 * clickable. Mirrors the source map used by the Stock Ledger report. Returns null
 * when the row has no linkable source document.
 */
export const movementSourceLink = (m = {}) => {
  if (m.grn) return { label: `GRN ${m.grn_no || ''}`.trim(), href: `${INVENTORY_BASE}/manage-meterials-received/${m.grn}`, variant: 'primary' }
  if (m.material_issue) return { label: `Issue ${m.material_issue_no || ''}`.trim(), href: `${INVENTORY_BASE}/material-issue/${m.material_issue}`, variant: 'danger' }
  if (m.stock_transfer) return { label: `Transfer ${m.stock_transfer_no || ''}`.trim(), href: `${INVENTORY_BASE}/stock-transfer/${m.stock_transfer}`, variant: 'info' }
  if (m.stock_adjustment) return { label: `Adjust ${m.stock_adjustment_no || ''}`.trim(), href: `${INVENTORY_BASE}/stock-adjustment/${m.stock_adjustment}`, variant: 'warning' }
  if (m.opening_stock) return { label: `Opening ${m.opening_stock_no || ''}`.trim(), href: `${INVENTORY_BASE}/opening-stock/${m.opening_stock}`, variant: 'secondary' }
  return null
}
