import { defineGuide } from '../../schema.js'

/**
 * Quality Control Inspection — src/app/(admin)/inventory-management/qc-inspection/
 */
export default defineGuide({
  key: 'qc-inspection',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Quality Control Inspection',
  route: '/inventory-management/qc-inspection',
  summary:
    'Inspect Goods Receipt Notes for quality compliance, record accepted/rejected quantities and dispositions, bulk-upload/submit inspection results, print QC reports, and monitor generated Debit Notes.',
  audience: 'QA/QC inspectors, storekeepers, and procurement reviewers.',
  actions: [
    {
      anchor: 'qc-inspection.filters',
      label: 'Filter QC inspections',
      does: 'Filter inspections by company, status, GRN, and inspection date range.',
    },
    {
      anchor: 'qc-inspection.list',
      label: 'QC Inspection table',
      does: 'Displays QC number, GRN reference, inspection type, supplier, inspector details, status, PDF export, and history.',
    },
    {
      anchor: 'qc-inspection.list.create',
      label: 'Create QC Inspection',
      does: 'Opens a modal to select a submitted/pending GRN and initialize a new QC Inspection.',
      permission: 'create',
    },
    {
      anchor: 'qc-inspection.create.submit',
      label: 'Initialize QC Inspection',
      does: 'Creates a QC Inspection from the selected GRN and navigates to its detail page for line inspection entry.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'QC Inspection & Debit Notes Workspace',
      caption: 'Manage QC Inspections in the primary tab or switch to Debit Notes to review rejection claims.',
    },
  ],
  related: [
    'qc-inspection/detail',
    'debit-note',
    'debit-note/detail',
    'manage-meterials-received',
  ],
})
