import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'opening-stock/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Opening Stock Details',
  route: '/inventory-management/opening-stock/{id}',
  entry: {
    row: 'opening-stock.list',
    route: '/inventory-management/opening-stock',
  },
  summary:
    'Inspect an Opening Stock voucher, manage draft stock lines (item, entered UOM, quantity, unit cost, bin, and batch), submit through ERP signatory approval, or reverse posted balances.',
  audience: 'Inventory managers, warehouse supervisors, and finance reviewers.',
  actions: [
    {
      anchor: 'opening-stock/detail.header',
      label: 'Workflow & Header actions',
      does: 'Submit draft vouchers for signatory approval, edit header fields, delete drafts, reverse approved vouchers, or view audit history.',
    },
    {
      anchor: 'opening-stock/detail.edit.submit',
      label: 'Save header changes',
      does: 'Updates warehouse, cost center, equity account, opening date, and remarks on draft Opening Stock documents.',
      permission: 'update',
    },
    {
      anchor: 'opening-stock/detail.lines',
      label: 'Opening Stock Lines',
      does: 'Add, edit, or remove draft opening stock line items and review calculated base UOM quantities and values.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Opening Stock Specification & Lines',
      caption: 'Header specification, signatory approval trail, and opening stock item lines.',
    },
  ],
  related: ['opening-stock', 'warehouse-management', 'item'],
})
