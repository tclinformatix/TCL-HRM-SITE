import { defineGuide } from '../../schema.js'

/**
 * Materials Received (GRN) — src/app/(admin)/inventory-management/manage-meterials-received/
 */
export default defineGuide({
  key: 'manage-meterials-received',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Materials Received Management',
  route: '/inventory-management/manage-meterials-received',
  summary:
    'Receive inventory into warehouses via Purchase Order GRNs or General Requisition GRNs, with supplier/employee settlement tracking, transport cost conversion, bulk upload/bulk submit, and PDF export.',
  audience: 'Storekeepers, warehouse supervisors, and procurement officers.',
  actions: [
    {
      anchor: 'manage-meterials-received.filters',
      label: 'Filter Materials Received',
      does: 'Filter GRNs by company, Purchase Order, Requisition, Supplier/Shop, Warehouse, Status, Reversal flag, and Receive Date range.',
    },
    {
      anchor: 'manage-meterials-received.list',
      label: 'GRN table',
      does: 'Displays GRN number, PO/Requisition reference, supplier or employee shop, warehouse, receive date, approval status, and export/history actions.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Materials Received (GRN) List',
      caption: 'Browse, filter, bulk upload/submit PO & General GRNs, and open PDF receipts.',
    },
  ],
  related: [
    'manage-meterials-received/detail',
    'qc-inspection',
    'material-issue',
    'warehouse-management',
  ],
})
