import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'manage-meterials-received/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Materials Received Details',
  route: '/inventory-management/manage-meterials-received/{id}',
  entry: {
    row: 'manage-meterials-received.list',
    route: '/inventory-management/manage-meterials-received',
  },
  summary:
    'Review GRN overview, supplier or employee cash-purchase shop bills, transport & load/unload cost capitalization, accounting vouchers, signatory approvals, linked Material Issues, and received line items.',
  audience: 'Storekeepers, warehouse supervisors, QC inspectors, and accountants.',
  actions: [
    {
      anchor: 'manage-meterials-received/detail.header',
      label: 'Workflow & Header actions',
      does: 'Submit draft GRNs for approval, edit header info, print GRN PDF, delete drafts, reverse approved receipts, or inspect audit history.',
    },
    {
      anchor: 'manage-meterials-received/detail.edit.submit',
      label: 'Save GRN changes',
      does: 'Updates warehouse, challan number, receive date, transport currency, and remarks while the GRN is in Draft.',
      permission: 'update',
    },
    {
      anchor: 'manage-meterials-received/detail.lines',
      label: 'GRN Line Items',
      does: 'Review received/challan/QC/returned/issued quantities, expand landed cost breakdowns, and edit draft line quantities or transport costs.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'GRN Overview & Received Lines',
      caption: 'Header summary, signatory workflow, linked material issues, and line item cost breakdown.',
    },
  ],
  related: ['manage-meterials-received', 'qc-inspection', 'material-issue', 'debit-note'],
})
