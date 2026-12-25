import { defineGuide } from '../../schema.js'

/**
 * Warehouse Stock Balance tab — /inventory-management/stock-management?tab=balance
 */
export default defineGuide({
  key: 'warehouse-stock-balance',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Warehouse Stock Balance',
  route: '/inventory-management/stock-management?tab=balance',
  summary:
    'Inspect live on-hand, reserved, and available-to-promise (ATP) stock quantities alongside FIFO/weighted-average valuation per warehouse, bin, and item.',
  audience: 'Storekeepers, warehouse managers, planners, and inventory controllers.',
  actions: [
    {
      anchor: 'warehouse-stock-balance.filters',
      label: 'Filter Stock Balances',
      does: 'Filter live balances by company, warehouse, item, stock availability status, or keyword search.',
    },
    {
      anchor: 'warehouse-stock-balance.list',
      label: 'Stock Balance table',
      does: 'Displays item code/name, warehouse, bin, on-hand quantity, reserved quantity, available ATP stock, unit cost, and total stock value.',
    },
  ],
  screens: [
    {
      id: 'balance',
      title: 'Warehouse Stock Balance Tab',
      caption: 'Real-time on-hand, reserved, ATP quantities, and stock valuation by warehouse and item.',
    },
  ],
  related: [
    'stock-management',
    'inventory-stock-ledger',
    'stock-analytics',
    'stock-transfer',
    'stock-adjustment',
  ],
})
