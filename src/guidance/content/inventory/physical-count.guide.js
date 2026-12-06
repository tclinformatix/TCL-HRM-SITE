import { defineGuide } from '../../schema.js'

/**
 * Physical Count (hidden tab under /inventory-management/stock-adjustment)
 */
export default defineGuide({
  key: 'physical-count',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Physical Inventory Counts',
  route: '/inventory-management/stock-adjustment?tab=physical-counts',
  summary:
    'Initiate warehouse physical count sessions, snapshot system book quantities, enter counted quantities, and generate balanced Stock Adjustments directly from count variances.',
  audience: 'Storekeepers, cycle-count auditors, warehouse supervisors, and inventory controllers.',
  actions: [
    {
      anchor: 'physical-count.filters',
      label: 'Filter Physical Counts',
      does: 'Filter physical count documents by company, warehouse, cost center, count status, and count date range.',
    },
    {
      anchor: 'physical-count.list',
      label: 'Physical Count table',
      does: 'Displays count number, warehouse, count date, item count, variance status, linked adjustment reference, and detail navigation.',
    },
    {
      anchor: 'physical-count.list.create',
      label: 'Create Physical Count',
      does: 'Opens the Physical Count creation modal to initialize a count session for a warehouse and optional cost center.',
      permission: 'create',
    },
    {
      anchor: 'physical-count.create.submit',
      label: 'Submit Physical Count modal',
      does: 'Creates a new Draft Physical Count worksheet ready for book-quantity snapshot and physical counting.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Physical Counts Tab',
      caption: 'Manage warehouse count sessions and drill into count sheets to record variances.',
    },
  ],
  related: [
    'physical-count/detail',
    'stock-adjustment',
    'warehouse-stock-balance',
    'warehouse-management',
  ],
})
