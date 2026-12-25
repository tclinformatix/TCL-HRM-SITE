import { defineGuide } from '../../schema.js'

/**
 * Material Issue — src/app/(admin)/inventory-management/material-issue/
 */
export default defineGuide({
  key: 'material-issue',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Material Issue Management',
  route: '/inventory-management/material-issue',
  summary:
    'Issue warehouse stock to projects and cost centers via Free-Form Issues, Material Requisitions, or directly from Purchase Order / General GRNs — with System B searchable lookups, bulk upload/submit, and PDF vouchers.',
  audience: 'Storekeepers, site engineers, project managers, and inventory controllers.',
  actions: [
    {
      anchor: 'material-issue.filters',
      label: 'Filter Material Issues',
      does: 'Filter issues by company, project, warehouse, requisition, PO, GRN, item, approval status, reversal state, and issue date range.',
    },
    {
      anchor: 'material-issue.list',
      label: 'Material Issue table',
      does: 'Displays issue number, issue date, project, warehouse, requisition/GRN links, approval status, PDF export, and history.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Material Issue List',
      caption: 'Browse, filter, bulk upload/submit Free-Form, Requisition, and GRN issues, and open PDF issue slips.',
    },
  ],
  related: [
    'material-issue/detail',
    'manage-meterials-received',
    'warehouse-management',
    'opening-stock',
  ],
})
