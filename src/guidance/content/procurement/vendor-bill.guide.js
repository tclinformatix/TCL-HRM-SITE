import { defineGuide } from '../../schema.js'

/**
 * Vendor Bills — src/app/(admin)/procurement-management/vendor-bill/
 */
export default defineGuide({
  key: 'vendor-bill',
  version: 1,
  updated: '2026-12-07',
  module: 'Procurement Management',
  title: 'Vendor Bills (GRNI & 3-Way Match)',
  route: '/procurement-management/vendor-bill',
  summary:
    'Record supplier invoices against received GRN lines, verify three-way matching (PO -> GRN -> Bill) and price variances, manage draft edits, and route bills through ERP signatory approval into Accounts Payable.',
  audience: 'Accounts payable officers, procurement buyers, and finance approvers.',
  actions: [
    {
      anchor: 'vendor-bill.filters',
      label: 'Filter vendor bills',
      does: 'Filter bills by company, approval status, three-way match status, supplier, and invoice date range.',
    },
    {
      anchor: 'vendor-bill.list',
      label: 'Vendor Bills register',
      does: 'Displays Bill No, Supplier Invoice No, Supplier, PO No, total payable, match status, approval status, and quick row actions.',
    },
    {
      anchor: 'vendor-bill.list.create',
      label: 'New Vendor Bill',
      does: 'Opens the draft bill composer to pick a supplier, select a PO, check billable GRN lines, confirm quantities/prices/taxes, and override PO adjustments.',
      permission: 'create',
    },
    {
      anchor: 'vendor-bill.create.submit',
      label: 'Create Draft',
      does: 'Validates billable GRN line selections and saves a Draft Vendor Bill ready for matching and approval submission.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Vendor Bills Queue',
      caption: 'Filterable accounts payable creation register linking GRNs and Purchase Orders.',
    },
  ],
  related: [
    'vendor-bill/detail',
    'vendor-adjustment',
    'purchase-order',
  ],
})
