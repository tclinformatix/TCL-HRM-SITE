'use client'

import SharedAlertsPanel from '@/components/dashboard/AlertsPanel'
import { fmtInt, fmtQty, balanceHref } from './dashboardHelpers'

/**
 * AlertsPanel — inventory's stock warnings.
 *
 * The panel itself is the shared one; what stays here is inventory's own
 * vocabulary: which counts matter, and the deep-links that open the stock list
 * pre-filtered to the status each chip counts, so the button and the page agree.
 */
const AlertsPanel = ({ kpis = {}, lowStockItems = [], companyId, warehouseId, reorderHref }) => {
  const stockList = (status) => balanceHref(companyId, { status, warehouse: warehouseId })

  const chips = [
    { key: 'low', icon: 'solar:danger-triangle-broken', label: 'Low Stock', value: fmtInt(kpis.low_stock_count || 0), variant: 'warning', href: stockList('AVAILABLE') },
    { key: 'out', icon: 'solar:box-broken', label: 'Out of Stock', value: fmtInt(kpis.out_of_stock_count || 0), variant: 'danger', href: stockList('AVAILABLE') },
    { key: 'reorder', icon: 'solar:cart-plus-broken', label: 'Reorder', value: fmtInt(kpis.reorder_count || 0), variant: 'primary', href: reorderHref },
    { key: 'quar', icon: 'solar:hourglass-broken', label: 'Quarantine', value: fmtInt(kpis.quarantine_lines || 0), variant: 'warning', href: stockList('QUARANTINE') },
    { key: 'rej', icon: 'solar:close-circle-broken', label: 'Rejected', value: fmtInt(kpis.rejected_lines || 0), variant: 'danger', href: stockList('REJECTED') },
  ]

  const rows = (lowStockItems || []).map((item) => ({
    key: item.item_id,
    title: item.name,
    subtitle: item.sku,
    badge: `${fmtQty(item.available_qty)} / ${fmtQty(item.min_stock_level)} ${item.base_uom_symbol || ''}`,
    badgeVariant: 'warning',
    note: `Short ${fmtQty(item.shortfall)}`,
  }))

  return (
    <SharedAlertsPanel
      title="Stock Warnings"
      chips={chips}
      rows={rows}
      rowsLabel="Most Urgent Shortfalls"
      emptyText="No shortfalls — every stocked item is above its minimum."
    />
  )
}

export default AlertsPanel
