import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'qc-inspection/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'QC Inspection Details',
  route: '/inventory-management/qc-inspection/{id}',
  entry: {
    row: 'qc-inspection.list',
    route: '/inventory-management/qc-inspection',
  },
  summary:
    'Review QC Inspection specifications, enter inspected/accepted/rejected quantities, rejection reasons, and dispositions per line item, save inspection results, export PDFs, and complete signatory approval.',
  audience: 'QA/QC inspectors, storekeepers, and engineering approvers.',
  actions: [
    {
      anchor: 'qc-inspection/detail.header',
      label: 'Workflow & Header actions',
      does: 'Submit completed inspections for approval, print QC PDF reports, or inspect audit history.',
    },
    {
      anchor: 'qc-inspection/detail.lines',
      label: 'QC Inspection Line Items',
      does: 'Enter inspected, accepted, and rejected quantities, choose disposition actions (Accept/Return/Scrap), provide rejection remarks, and save results.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'QC Inspection Overview & Line Results',
      caption: 'Inspection header, ERP signatory approval panel, and editable line inspection grid.',
    },
  ],
  related: ['qc-inspection', 'debit-note', 'debit-note/detail', 'manage-meterials-received'],
})
