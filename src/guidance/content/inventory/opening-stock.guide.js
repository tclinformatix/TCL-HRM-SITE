import { defineGuide } from '../../schema.js'

/**
 * Opening Stock — src/app/(admin)/inventory-management/opening-stock/
 */
export default defineGuide({
  key: 'opening-stock',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Opening Stock',
  route: '/inventory-management/opening-stock',
  summary:
    'Record and approve initial warehouse stock balances — linked to a Project, Warehouse, Cost Center, and Opening Balance Equity Account — before transacting receipts or issues.',
  audience: 'Inventory managers, warehouse supervisors, and accountants.',
  actions: [
    {
      anchor: 'opening-stock.filters',
      label: 'Filter opening stock',
      does: 'Filter records by company, project, warehouse, approval status, and reversal state.',
    },
    {
      anchor: 'opening-stock.list',
      label: 'Opening Stock list table',
      does: 'Displays opening number, opening date, warehouse, equity account, base value, approval status, and row actions.',
    },
    {
      anchor: 'opening-stock.list.create',
      label: 'Create Opening Stock',
      does: 'Opens the Opening Stock header modal to choose Project, Warehouse, Cost Center, Equity Account, and Opening Date.',
      permission: 'create',
    },
    {
      anchor: 'opening-stock.create.submit',
      label: 'Save Opening Stock',
      does: 'Creates a draft Opening Stock header and navigates to its detail page so initial stock lines can be added.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Opening Stock List',
      caption: 'Browse, filter, search, and create Opening Stock batches.',
    },
  ],
  related: ['opening-stock/detail', 'warehouse-management', 'item', 'manage-meterials-received'],
})
