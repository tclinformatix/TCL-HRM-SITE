import { defineGuide } from '../../schema.js'

/**
 * Stock Management Hub — src/app/(admin)/inventory-management/stock-management/
 */
export default defineGuide({
  key: 'stock-management',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Stock Management & Analytics Hub',
  route: '/inventory-management/stock-management',
  summary:
    'Unified inventory visibility workspace combining real-time Warehouse Stock Balances, immutable Stock Ledger movement history, and Valuation/Aging/Turnover/Dead-Stock Analytics.',
  audience: 'Inventory controllers, warehouse managers, procurement teams, and finance analysts.',
  screens: [
    {
      id: 'hub',
      title: 'Stock Management 3-Tab Hub',
      caption: 'Switch between Warehouse Stock Balance, Stock Ledger, and Stock Analytics sub-views.',
    },
  ],
  related: [
    'warehouse-stock-balance',
    'inventory-stock-ledger',
    'stock-analytics',
    'stock-adjustment',
    'stock-transfer',
  ],
})
