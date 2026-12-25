import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'production-overhead/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Overhead True-up Details',
  route: '/production-management/overhead-true-up/{id}',
  entry: {
    row: 'production-overhead.list',
    route: '/production-management/overhead-true-up',
  },
  summary:
    'Review actual vs absorbed breakdown per cost center and conversion kind, detect ledger drift since last compute, recompute, submit for signatory approval, or reverse posted true-up vouchers.',
  audience: 'Plant accountants and finance approvers.',
  actions: [
    {
      anchor: 'production-overhead/detail.header',
      label: 'Recompute, Submit & Cancel',
      does: 'Recompute period actuals/absorption before approval, submit through ERP signatory, or reverse a posted true-up voucher.',
    },
    {
      anchor: 'production-overhead/detail.overview',
      label: 'Period & Voucher Card',
      does: 'Shows fiscal period, computation timestamp, linked GL variance voucher, and posting metadata.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Overhead True-up Breakdown',
      caption: 'KPI tiles and expandable cost-center GL spend drilldown.',
    },
  ],
  related: ['production-overhead', 'production-configuration', 'production-reports'],
})
