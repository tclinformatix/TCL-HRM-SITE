import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'deliveries',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Deliveries',
  route: '/sales-management/deliveries',
  summary:
    'Track outbound delivery challans raised from open sales orders, vehicle/driver dispatch logs, COGS postings, proof-of-delivery attachments, and invoicing progress.',
  audience: 'Warehouse dispatchers, logistics coordinators, and billing clerks.',
  actions: [
    {
      anchor: 'deliveries.filters',
      label: 'Filter deliveries',
      does: 'Filter deliveries by company, search by delivery/order/vehicle/ticket, or narrow by status.',
    },
    {
      anchor: 'deliveries.filters.erp_sales_delivery_status',
      label: 'Delivery Status filter',
      does: 'Filters between Draft, Dispatched, Delivered, Cancelled, and Reversed challans.',
    },
    {
      anchor: 'deliveries.list',
      label: 'Deliveries register',
      does: 'Lists challan number, customer, sales order, warehouse, vehicle, COGS cost, billing status, and delivery status.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Deliveries Register',
      caption: 'Outbound shipments generated from approved sales orders.',
    },
  ],
  related: ['deliveries/detail', 'sales-orders', 'sales-invoices', 'sales-returns'],
})
