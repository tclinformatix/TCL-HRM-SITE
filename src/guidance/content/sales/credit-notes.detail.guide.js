import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'credit-notes/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Credit Note Details',
  route: '/sales-management/credit-notes/{id}',
  entry: {
    row: 'credit-notes.list',
    route: '/sales-management/credit-notes',
  },
  summary:
    'Export Credit Note PDFs, submit drafts through ERP signatory approval, inspect how credits were applied to open invoices, or apply unapplied balances in Collections.',
  audience: 'AR controllers and finance signatories.',
  actions: [
    {
      anchor: 'credit-notes/detail.header',
      label: 'PDF, Signatory & Settlement actions',
      does: 'Download Credit Note PDF, edit free-standing drafts, submit for ERP signatory approval, reverse posted notes, or jump to Collections.',
    },
    {
      anchor: 'credit-notes/detail.stats',
      label: 'Applied & Unapplied KPI strip',
      does: 'Summarizes credit total, amount applied, remaining unapplied balance, and posted voucher.',
    },
    {
      anchor: 'credit-notes/detail.overview',
      label: 'Credit Note Reference card',
      does: 'Shows customer, reason, linked invoice/sales return, inter-company buyer note link, and remarks.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Credit Note Workspace',
      caption: 'Credit line breakdown, signatory chain, and settlement applications.',
    },
  ],
  related: ['credit-notes', 'sales-invoices/detail', 'collections'],
})
