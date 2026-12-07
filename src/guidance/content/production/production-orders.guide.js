import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'production-orders',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Production Orders',
  route: '/production-management/production-orders',
  summary:
    'Plan and control manufacturing batches from draft creation through signatory approval, plant release (freezing standard costs & holding components), shop-floor execution, completion, and variance close.',
  audience: 'Production planners, plant supervisors, and cost accountants.',
  actions: [
    {
      anchor: 'production-orders.filters',
      label: 'Filter production orders',
      does: 'Search order numbers or items, or filter by workflow status and demand source.',
    },
    {
      anchor: 'production-orders.filters.erp_prod_order_status',
      label: 'Status filter',
      does: 'Filters Draft, Pending approval, Approved, Released, In progress, Completed, Closed, or Cancelled orders.',
    },
    {
      anchor: 'production-orders.filters.erp_prod_order_source',
      label: 'Source filter',
      does: 'Filters Manual, Sales order (make to order), Project demand, or Replenishment orders.',
    },
    {
      anchor: 'production-orders.list',
      label: 'Production orders register',
      does: 'Shows order number, item, planned vs received quantity, BOM version, demand source, frozen std cost, and status.',
    },
    {
      anchor: 'production-orders.list.create',
      label: 'New Production Order',
      does: 'Snapshots the approved default BOM and routing for an item.',
      permission: 'create',
    },
    {
      anchor: 'production-orders.create.submit',
      label: 'Create Order',
      does: 'Creates a Draft production order.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Production Orders List',
      caption: 'Shop-floor manufacturing orders across lifecycle stages.',
    },
  ],
  related: ['production-orders/detail', 'production-execution', 'production-costing', 'production-mrp'],
})
