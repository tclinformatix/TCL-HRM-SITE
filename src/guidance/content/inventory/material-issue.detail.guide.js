import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'material-issue/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Material Issue Details',
  route: '/inventory-management/material-issue/{id}',
  entry: {
    row: 'material-issue.list',
    route: '/inventory-management/material-issue',
  },
  summary:
    'Review Material Issue headers, project/warehouse/requisition/GRN references, accounting vouchers, signatory approval status, reversal state, and issued stock line items.',
  audience: 'Storekeepers, site engineers, project managers, and accountants.',
  actions: [
    {
      anchor: 'material-issue/detail.header',
      label: 'Workflow & Header actions',
      does: 'Submit draft issues for approval, edit header fields, print Material Issue PDF slips, delete drafts, reverse approved issues, or inspect audit history.',
    },
    {
      anchor: 'material-issue/detail.edit.submit',
      label: 'Save header changes',
      does: 'Updates warehouse, project, cost center, requisition reference, issue date, purpose, and remarks while in Draft.',
      permission: 'update',
    },
    {
      anchor: 'material-issue/detail.lines',
      label: 'Material Issue Line Items',
      does: 'Add, edit, or delete issued items with UOMs, warehouse bins, batches, and serial numbers on Draft issues.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Material Issue Overview & Lines',
      caption: 'Header card, signatory approval workflow, and issued item lines with batch/bin/serial details.',
    },
  ],
  related: ['material-issue', 'manage-meterials-received', 'warehouse-management'],
})
