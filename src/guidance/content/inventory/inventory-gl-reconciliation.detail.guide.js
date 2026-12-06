import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'inventory-gl-reconciliation/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'GL Reconciliation Run Details',
  route: '/inventory-management/gl-reconciliation/{id}',
  entry: {
    row: 'inventory-gl-reconciliation.list',
    route: '/inventory-management/gl-reconciliation?tab=reconciliations',
  },
  summary:
    'Inspect a formal Inventory-to-GL Reconciliation Run with 3-Way Bridge metrics, Variance Waterfall diagnostics, unrouted/variance account lines, cost-center routing, and GL write-off posting.',
  audience: 'Financial controllers, inventory accountants, and auditors.',
  screens: [
    {
      id: 'detail',
      title: 'Reconciliation Run Diagnostic View',
      caption: '3-Way Bridge, Variance Waterfall, control-account breakdown lines, cost-center routing, and reconcile/write-off/reopen actions.',
    },
  ],
  related: [
    'inventory-gl-reconciliation',
    'stock-adjustment/detail',
    'warehouse-stock-balance',
    'inventory-stock-ledger',
  ],
})
