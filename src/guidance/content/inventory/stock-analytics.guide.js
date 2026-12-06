import { defineGuide } from '../../schema.js'

/**
 * Stock Analytics tab — /inventory-management/stock-management?tab=analytics
 */
export default defineGuide({
  key: 'stock-analytics',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Stock Valuation, Aging & Turnover Analytics',
  route: '/inventory-management/stock-management?tab=analytics',
  summary:
    'Analyze warehouse inventory value composition, age-bucket exposure, item turnover velocity, and dead/slow-moving stock with interactive charts and CSV exports.',
  audience: 'Supply chain managers, finance controllers, CFOs, and procurement planners.',
  screens: [
    {
      id: 'analytics',
      title: 'Stock Analytics Workbench',
      caption: 'Four analytical lenses: Stock Valuation, Stock Aging Buckets, Stock Turnover, and Dead Stock Monitoring.',
    },
  ],
  related: [
    'stock-management',
    'warehouse-stock-balance',
    'inventory-stock-ledger',
    'inventory-gl-reconciliation',
  ],
})
