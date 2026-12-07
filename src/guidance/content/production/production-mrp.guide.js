import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'production-mrp',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Material Requirements Planning (MRP)',
  route: '/production-management/mrp',
  summary:
    'Run multi-level BOM explosions netting sales order demand, open production component needs, and optional reorder minimums against available stock, open production orders, and requisitions.',
  audience: 'Production planners, procurement coordinators, and supply-chain managers.',
  actions: [
    {
      anchor: 'production-mrp.filters',
      label: 'Filter MRP runs',
      does: 'Search run numbers or filter by Completed vs Archived runs.',
    },
    {
      anchor: 'production-mrp.filters.erp_prod_mrp_status',
      label: 'Status filter',
      does: 'Filters active Completed runs from Archived historical snapshots.',
    },
    {
      anchor: 'production-mrp.list',
      label: 'MRP runs register',
      does: 'Shows run date, horizon, warehouse scope, Produce vs Buy shortage counts, planner, and status.',
    },
    {
      anchor: 'production-mrp.list.create',
      label: 'Run MRP',
      does: 'Configures run date, demand horizon, warehouse scope, and reorder inclusion.',
      permission: 'create',
    },
    {
      anchor: 'production-mrp.create.submit',
      label: 'Run MRP',
      does: 'Executes the planning calculation and opens the saved shortage list.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'MRP Planning Runs',
      caption: 'Saved shortage snapshots across factory warehouses.',
    },
  ],
  related: ['production-mrp/detail', 'production-orders', 'bom'],
})
