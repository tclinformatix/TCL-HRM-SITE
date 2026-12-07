import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'production-execution/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Production Receipt Details',
  route: '/production-management/production-execution/receipts/{id}',
  entry: {
    row: 'production-execution.list',
    route: '/production-management/production-execution',
  },
  summary:
    'Review manufactured output, batch/serial tracking, and proportional backflushed components; submit receipts through signatory approval and perform QC Release or QC Reject for quarantined output.',
  audience: 'QC inspectors, storekeepers, and production approvers.',
  actions: [
    {
      anchor: 'production-execution/detail.header',
      label: 'Submit, QC Release / Reject & Cancel',
      does: 'Submit receipt for approval (posting stock & backflush), release/reject QC quarantine lots, or reverse posted receipts.',
    },
    {
      anchor: 'production-execution/detail.overview',
      label: 'Receipt Header Summary',
      does: 'Displays source production order, store, QC requirement flag, standard valuation, and voucher reference.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Production Receipt & QC Workspace',
      caption: 'Main output, co-/by-products, scrap lines, QC status, and backflush audit.',
    },
  ],
  related: ['production-execution', 'production-orders/detail', 'production-costing'],
})
