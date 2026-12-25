import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'sales-returns',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Sales Returns',
  route: '/sales-management/sales-returns',
  summary:
    'Track returned goods raised from deliveries or posted sales invoices, distinguish Good restockable units from Damaged quarantine items, and coordinate automatic credit notes.',
  audience: 'Warehouse receiving clerks, customer service leads, and inventory accountants.',
  actions: [
    {
      anchor: 'sales-returns.filters',
      label: 'Filter sales returns',
      does: 'Filter return documents by company, return status, or search by return/customer/delivery/invoice number.',
    },
    {
      anchor: 'sales-returns.filters.erp_sales_return_status',
      label: 'Status filter',
      does: 'Filters between Draft, Received, Reversed, and Cancelled returns.',
    },
    {
      anchor: 'sales-returns.list',
      label: 'Sales Returns register',
      does: 'Lists return number, customer, date, source delivery, invoice (or Unbilled), cost restored to stock, and status.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Sales Returns Register',
      caption: 'Inbound RMA returns triggered from delivery challans or sales invoices.',
    },
  ],
  related: ['sales-returns/detail', 'deliveries', 'sales-invoices', 'credit-notes'],
})
