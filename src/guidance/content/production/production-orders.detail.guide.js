import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'production-orders/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Production Order Details',
  route: '/production-management/production-orders/{id}',
  entry: {
    row: 'production-orders.list',
    route: '/production-management/production-orders',
  },
  summary:
    'Release approved orders, print job cards, issue or return materials, log labour/machine hours, receive outputs (with auto-backflush), mark complete, and close/reopen WIP variances.',
  audience: 'Plant supervisors, shop-floor operators, and cost accountants.',
  actions: [
    {
      anchor: 'production-orders/detail.header',
      label: 'Release, Execute, Job Card & Close',
      does: 'Submit for approval, release to plant, issue/return components, log hours, receive output, complete, close/reopen variances, or print job card PDF.',
    },
    {
      anchor: 'production-orders/detail.overview',
      label: 'Order & Standard Cost Summary',
      does: 'Displays BOM, routing, plant store, cost center, MTO link, and frozen standard unit/batch cost.',
    },
    {
      anchor: 'production-orders/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates Draft or Rejected order quantity, store, dates, or remarks.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Production Order Execution Workbench',
      caption: 'Tabbed view of Components, Operations, Outputs, Issues, Logs, Receipts, and Cost & Variance.',
    },
  ],
  related: ['production-orders', 'production-execution', 'production-execution/detail', 'production-costing'],
})
