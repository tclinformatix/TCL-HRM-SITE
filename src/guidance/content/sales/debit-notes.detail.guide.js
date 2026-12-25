import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'debit-notes/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Debit Note Details',
  route: '/sales-management/debit-notes/{id}',
  entry: {
    row: 'debit-notes.list',
    route: '/sales-management/debit-notes',
  },
  summary:
    'Review debit note lines, submit drafts for ERP signatory approval, reverse unsettled notes, and collect open balances through Collections.',
  audience: 'AR teams and finance signatories.',
  actions: [
    {
      anchor: 'debit-notes/detail.header',
      label: 'Signatory, Reverse & Collect actions',
      does: 'Edit drafts, submit for ERP signatory approval, reverse unsettled posted notes, or open Collections for the customer.',
    },
    {
      anchor: 'debit-notes/detail.stats',
      label: 'Receivable KPI strip',
      does: 'Displays total debit value, settled amount, remaining open amount, and posted voucher.',
    },
    {
      anchor: 'debit-notes/detail.overview',
      label: 'Debit Note Overview card',
      does: 'Shows customer, reason, linked invoice, inter-company summary, and reversal/cancellation reasons.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Debit Note Workspace',
      caption: 'Debit note line items, signatory approval, and settlement status.',
    },
  ],
  related: ['debit-notes', 'sales-invoices/detail', 'collections'],
})
