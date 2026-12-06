import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'stock-transfer/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Stock Transfer Details',
  route: '/inventory-management/stock-transfer/{id}',
  entry: {
    row: 'stock-transfer.list',
    route: '/inventory-management/stock-transfer',
  },
  summary:
    'Review Stock Transfer source/destination warehouses, signatory approval workflow, print official Stock Transfer PDF slips, manage line items on Drafts, or reverse posted transfers.',
  audience: 'Storekeepers, warehouse supervisors, logistics teams, and accountants.',
  actions: [
    {
      anchor: 'stock-transfer/detail.header',
      label: 'Transfer Header & Actions',
      does: 'Submit Draft transfers for signatory approval, edit header fields, export the PDF Stock Transfer voucher, delete Drafts, reverse approved transfers, or inspect change history.',
    },
    {
      anchor: 'stock-transfer/detail.lines',
      label: 'Transfer Line Items',
      does: 'Add, update, or remove Draft transfer lines specifying item, source bin, destination bin, batch, quantity, and unit cost.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Stock Transfer Overview & Lines',
      caption: 'Source/destination store header, signatory panel, and line-level bin/batch transfer details.',
    },
  ],
  related: [
    'stock-transfer',
    'warehouse-stock-balance',
    'inventory-stock-ledger',
  ],
})
