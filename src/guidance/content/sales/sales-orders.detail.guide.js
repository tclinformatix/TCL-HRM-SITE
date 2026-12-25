import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'sales-orders/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Sales Order Details',
  route: '/sales-management/sales-orders/{id}',
  entry: {
    row: 'sales-orders.list',
    route: '/sales-management/sales-orders',
  },
  summary:
    'Inspect stock availability, release credit holds, link advance receipts, create deliveries or invoices, spawn make-to-order production orders, call off blanket contracts, and amend open orders.',
  audience: 'Order managers, warehouse coordinators, credit controllers, and finance teams.',
  actions: [
    {
      anchor: 'sales-orders/detail.header',
      label: 'Fulfilment, Credit & Approval actions',
      does: 'Print Confirmation/Proforma PDFs, submit or approve via ERP Signatory, override credit hold, link advances, hold/close/cancel, or raise deliveries and invoices.',
    },
    {
      anchor: 'sales-orders/detail.stats',
      label: 'Order & Credit KPI strip',
      does: 'Shows order total, credit check status, linked advance receipts vs. requested advance, and invoiced value.',
    },
    {
      anchor: 'sales-orders/detail.overview',
      label: 'Order & Inter-company summary',
      does: 'Displays customer, warehouse, requested date, payment term, quotation link, and mirrored sister-company PO link.',
    },
    {
      anchor: 'sales-orders/detail.tabs',
      label: 'Lines, Stock, Advances & Linked Docs',
      does: 'Switch between order lines (including MTO production launch), ATP stock shortages, linked advance receipts, deliveries, invoices, and blanket call-offs.',
    },
    {
      anchor: 'sales-orders/detail.edit.submit',
      label: 'Save or Amend Order',
      does: 'Saves draft edits or raises a controlled amendment on an approved/partially delivered order.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Sales Order Fulfilment Workspace',
      caption: 'Live credit checks, ATP stock reservations, advance links, and downstream deliveries/invoices.',
    },
  ],
  related: ['sales-orders', 'deliveries/detail', 'sales-invoices/detail', 'intercompany/detail'],
})
