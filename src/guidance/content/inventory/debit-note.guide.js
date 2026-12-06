import { defineGuide } from '../../schema.js'

/**
 * Debit Note (tab inside QC Inspection + standalone detail route)
 * — src/app/(admin)/inventory-management/debit-note/
 */
export default defineGuide({
  key: 'debit-note',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Debit Note',
  route: '/inventory-management/qc-inspection?tab=debit-note',
  summary:
    'Review supplier Debit Notes automatically raised from rejected QC Inspection quantities or short deliveries, filter by GRN, supplier, reason, or status, and open individual notes for signatory approval.',
  audience: 'Procurement officers, QA/QC teams, and accounts payable accountants.',
  actions: [
    {
      anchor: 'debit-note.filters',
      label: 'Filter Debit Notes',
      does: 'Filter debit notes by company, GRN, supplier, reason type, and approval status.',
    },
    {
      anchor: 'debit-note.list',
      label: 'Debit Note table',
      does: 'Displays debit note number, GRN/QC references, supplier, reason type, base amount, status, and history/view actions.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Debit Notes Tab',
      caption: 'Browse, filter, and inspect Debit Notes linked to GRN and QC rejections.',
    },
  ],
  related: ['debit-note/detail', 'qc-inspection', 'qc-inspection/detail', 'manage-meterials-received'],
})
