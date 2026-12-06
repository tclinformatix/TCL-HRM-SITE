import { defineGuide } from '../../schema.js'

/**
 * Inventory GL Reconciliation — src/app/(admin)/inventory-management/gl-reconciliation/
 */
export default defineGuide({
  key: 'inventory-gl-reconciliation',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Inventory-to-GL Reconciliation',
  route: '/inventory-management/gl-reconciliation',
  summary:
    'Reconcile Inventory Subledger valuation against General Ledger Inventory Control Accounts using Live 3-Way Bridges, formal period Reconciliation runs, and Cost-Center routing rules.',
  audience: 'Chief accountants, financial controllers, inventory accountants, and external auditors.',
  actions: [
    {
      anchor: 'inventory-gl-reconciliation.filters',
      label: 'Filter Reconciliation Runs',
      does: 'Filter reconciliation runs by company, fiscal period, cost center, and reconciliation status.',
    },
    {
      anchor: 'inventory-gl-reconciliation.list',
      label: 'Reconciliation Runs table',
      does: 'Displays run number, fiscal period, cost center, subledger total, GL total, net variance, status, and drill-down into run details.',
    },
    {
      anchor: 'inventory-gl-reconciliation.list.create',
      label: 'New Reconciliation Run',
      does: 'Opens the modal to snapshot and generate a new formal Inventory-to-GL reconciliation run for a fiscal period.',
      permission: 'create',
    },
    {
      anchor: 'inventory-gl-reconciliation.create.submit',
      label: 'Submit Reconciliation Run modal',
      does: 'Computes the subledger-to-GL comparison across inventory control accounts and saves a Draft reconciliation run.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'preview',
      title: 'Live 3-Way Bridge & Variance Waterfall',
      caption: 'Inspect live Stock Balance vs. Subledger vs. General Ledger figures and per-account differences before closing.',
    },
    {
      id: 'reconciliations',
      title: 'Reconciliation Runs List',
      caption: 'Manage saved reconciliation runs across periods and track approval and GL write-off state.',
    },
  ],
  related: [
    'inventory-gl-reconciliation/detail',
    'stock-management',
    'stock-adjustment',
    'inventory-reports',
  ],
})
