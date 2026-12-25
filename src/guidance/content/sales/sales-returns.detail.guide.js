import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'sales-returns/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Sales Return Details',
  route: '/sales-management/sales-returns/{id}',
  entry: {
    row: 'sales-returns.list',
    route: '/sales-management/sales-returns',
  },
  summary:
    'Inspect returned items by condition (Good vs. Damaged quarantine), receive goods back into inventory at original cost, jump to generated draft credit notes, or reverse erroneous receipts.',
  audience: 'Warehouse receivers, quality controllers, and AR accountants.',
  actions: [
    {
      anchor: 'sales-returns/detail.header',
      label: 'Receive, Credit Note & Reverse actions',
      does: 'Receive Draft return goods back into warehouse stock at original FIFO/weighted cost, open the generated Credit Note, or reverse Received returns.',
    },
    {
      anchor: 'sales-returns/detail.stats',
      label: 'Stock Cost & Credit Note KPI strip',
      does: 'Displays returned line count, total inventory cost restored, linked credit note status, and COGS reversal voucher.',
    },
    {
      anchor: 'sales-returns/detail.overview',
      label: 'Return & Source Reference card',
      does: 'Shows customer, deep links to source delivery and invoice, receiving warehouse, receiver details, and reasons.',
    },
    {
      anchor: 'sales-returns/detail.lines',
      label: 'Returned items & condition breakdown',
      does: 'Lists delivered vs. returned quantities, Good/Damaged badge, batch number, unit cost, and total cost restored.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Sales Return Workspace',
      caption: 'Physical restocking at historical COGS cost and credit note generation.',
    },
  ],
  related: ['sales-returns', 'credit-notes/detail', 'deliveries/detail'],
})
