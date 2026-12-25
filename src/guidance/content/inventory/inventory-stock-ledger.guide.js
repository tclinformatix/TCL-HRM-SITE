import { defineGuide } from '../../schema.js'

/**
 * Stock Ledger tab — /inventory-management/stock-management?tab=ledger
 */
export default defineGuide({
  key: 'inventory-stock-ledger',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Inventory Stock Ledger',
  route: '/inventory-management/stock-management?tab=ledger',
  summary:
    'Audit the chronological, immutable trail of every stock receipt, issue, transfer, adjustment, opening balance, and reversal with running quantities and unit costs.',
  audience: 'Inventory auditors, cost accountants, warehouse managers, and operations leads.',
  actions: [
    {
      anchor: 'inventory-stock-ledger.filters',
      label: 'Filter Stock Ledger',
      does: 'Filter movements by company, warehouse, item, movement type, GRN reference, reversal flag, and posting date range.',
    },
    {
      anchor: 'inventory-stock-ledger.list',
      label: 'Stock Ledger table',
      does: 'Displays posting date, movement type, source document reference, warehouse, item, quantity delta, running balance, and unit/total cost.',
    },
  ],
  screens: [
    {
      id: 'ledger',
      title: 'Stock Ledger Tab',
      caption: 'Immutable chronological movement ledger across all inventory documents and warehouses.',
    },
  ],
  related: [
    'stock-management',
    'warehouse-stock-balance',
    'stock-analytics',
    'material-issue',
    'manage-meterials-received',
  ],
})
