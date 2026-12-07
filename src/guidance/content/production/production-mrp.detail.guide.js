import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'production-mrp/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'MRP Run Details',
  route: '/production-management/mrp/{id}',
  entry: {
    row: 'production-mrp.list',
    route: '/production-management/mrp',
  },
  summary:
    'Act directly on MRP shortages: inspect demand/supply breakdowns per item, spawn draft Production Orders (including Make-to-Order links), batch purchase shortages into a Requisition, or archive stale runs.',
  audience: 'Production planners and procurement buyers.',
  actions: [
    {
      anchor: 'production-mrp/detail.header',
      label: 'Archive & Batch Requisition',
      does: 'Create one grouped purchase requisition from checked Purchase lines or archive the MRP run.',
    },
    {
      anchor: 'production-mrp/detail.requirements',
      label: 'Shortage Requirements Table',
      does: 'Filter by Open/Produce/Purchase/Covered chips, expand item demand & incoming supply, create draft Production Orders, or pick lines for requisition.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Interactive MRP Action Workbench',
      caption: 'Multi-level demand/supply pegging and one-click order/requisition generation.',
    },
  ],
  related: ['production-mrp', 'production-orders', 'production-orders/detail'],
})
