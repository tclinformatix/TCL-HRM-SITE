import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'write-offs',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'AR Write-offs',
  route: '/sales-management/write-offs',
  summary:
    'Maker-checker approval queue for bad-debt and small-balance write-offs raised in Collections; posting charges Bad Debt Expense and reduces the customer open item.',
  audience: 'Finance controllers, AR managers, and audit reviewers.',
  actions: [
    {
      anchor: 'write-offs.filters',
      label: 'Filter write-offs',
      does: 'Filter write-offs by company, approval status, reason, or search term.',
    },
    {
      anchor: 'write-offs.filters.erp_sales_write_off_status',
      label: 'Status filter',
      does: 'Filters between Draft, Posted, Cancelled, and Reversed write-offs.',
    },
    {
      anchor: 'write-offs.filters.erp_sales_write_off_reason',
      label: 'Reason filter',
      does: 'Filters between Bad debt (not collectable) and Small balance.',
    },
    {
      anchor: 'write-offs.list',
      label: 'Write-offs queue',
      does: 'Lists write-off number, customer, target invoice/debit/IPC, raiser, voucher, and maker-checker Post / Reverse actions.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'AR Write-off Approval Queue',
      caption: 'Segregated second-person posting and reversal queue for uncollectible balances.',
    },
  ],
  related: ['collections', 'receivables', 'sales-invoices'],
})
