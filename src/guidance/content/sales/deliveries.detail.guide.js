import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'deliveries/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Delivery Details',
  route: '/sales-management/deliveries/{id}',
  entry: {
    row: 'deliveries.list',
    route: '/sales-management/deliveries',
  },
  summary:
    'Dispatch goods out of warehouse inventory, capture proof-of-delivery files, record customer sign-off, raise sales invoices or sales returns, or reverse unbilled dispatches.',
  audience: 'Warehouse supervisors, logistics coordinators, and accounts teams.',
  actions: [
    {
      anchor: 'deliveries/detail.header',
      label: 'Challan, Dispatch & Billing actions',
      does: 'Print Delivery Challan PDF, edit vehicle/line quantities while Draft, upload signed POD attachments, dispatch goods, mark delivered, invoice, or return goods.',
    },
    {
      anchor: 'deliveries/detail.stats',
      label: 'COGS, Billing & POD strip',
      does: 'Summarizes cost of goods sold (or own-project memo value), invoicing status, accounting voucher, and uploaded POD count.',
    },
    {
      anchor: 'deliveries/detail.overview',
      label: 'Logistics & Inter-company card',
      does: 'Displays vehicle, driver contact, ticket number, dispatch/arrival timestamps, receiver name, and inter-company buyer receipt link.',
    },
    {
      anchor: 'deliveries/detail.tabs',
      label: 'Delivered Lines & POD Files',
      does: 'Inspect dispatched batches/serials and invoiced counts, or download and manage uploaded proof-of-delivery documents.',
    },
    {
      anchor: 'deliveries/detail.edit.submit',
      label: 'Save Delivery Draft',
      does: 'Updates delivery date, vehicle/driver details, notes, and line quantities before dispatch.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Delivery Challan Workspace',
      caption: 'Dispatch lifecycle, COGS voucher status, POD uploads, and billing handoff.',
    },
  ],
  related: ['deliveries', 'sales-orders/detail', 'sales-invoices/detail', 'sales-returns/detail'],
})
