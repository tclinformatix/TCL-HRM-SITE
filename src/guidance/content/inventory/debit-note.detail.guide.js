import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'debit-note/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Debit Note Details',
  route: '/inventory-management/debit-note/{id}',
  entry: {
    row: 'debit-note.list',
    route: '/inventory-management/qc-inspection?tab=debit-note',
  },
  summary:
    'Inspect supplier Debit Note amounts, intercompany links, accounting voucher postings, signatory approval progress, and rejected item line valuations.',
  audience: 'Procurement officers, finance controllers, and accounts payable accountants.',
  actions: [
    {
      anchor: 'debit-note/detail.header',
      label: 'Workflow & Header actions',
      does: 'Submit draft debit notes through ERP signatory approval and view header/line audit trails.',
    },
    {
      anchor: 'debit-note/detail.lines',
      label: 'Debit Note Line Items',
      does: 'Displays rejected item SKUs, returned quantities, UOMs, unit prices, and net debit line amounts.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Debit Note Summary & Lines',
      caption: 'Monetary summary, accounting voucher badge, signatory workflow, and debited item lines.',
    },
  ],
  related: ['debit-note', 'qc-inspection', 'qc-inspection/detail', 'manage-meterials-received'],
})
