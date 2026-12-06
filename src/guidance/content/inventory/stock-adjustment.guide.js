import { defineGuide } from '../../schema.js'

/**
 * Stock Adjustment Hub — src/app/(admin)/inventory-management/stock-adjustment/
 */
export default defineGuide({
  key: 'stock-adjustment',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Stock Adjustments & Physical Counts',
  route: '/inventory-management/stock-adjustment',
  summary:
    'Create and approve Stock Adjustments for cycle counts, damage, shrinkage, write-offs, and reversals, or manage Physical Count worksheets in the integrated hub.',
  audience: 'Inventory controllers, warehouse managers, storekeepers, and cost accountants.',
  actions: [
    {
      anchor: 'stock-adjustment.filters',
      label: 'Filter Stock Adjustments',
      does: 'Filter adjustments by company, warehouse, item, adjustment reason, direction, approval status, reversal state, and adjustment date range.',
    },
    {
      anchor: 'stock-adjustment.list',
      label: 'Stock Adjustment table',
      does: 'Displays adjustment number, adjustment date, warehouse, reason, line count, approval status, and navigation to details.',
    },
    {
      anchor: 'stock-adjustment.list.create',
      label: 'Create Stock Adjustment',
      does: 'Opens the Stock Adjustment modal to capture warehouse, reason, date, remarks, and item adjustment lines with bin and direction.',
      permission: 'create',
    },
    {
      anchor: 'stock-adjustment.create.submit',
      label: 'Submit Stock Adjustment modal',
      does: 'Validates header and line items and saves a new Draft Stock Adjustment for approval.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'hub',
      title: 'Stock Adjustments & Physical Counts Hub',
      caption: 'Switch between Stock Adjustments and Physical Counts, filter records, and create new adjustments.',
    },
  ],
  related: [
    'stock-adjustment/detail',
    'physical-count',
    'warehouse-stock-balance',
    'inventory-stock-ledger',
    'inventory-gl-reconciliation',
  ],
})
