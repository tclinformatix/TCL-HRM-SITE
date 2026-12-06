import { defineGuide } from '../../schema.js'

/**
 * Stock Transfer — src/app/(admin)/inventory-management/stock-transfer/
 */
export default defineGuide({
  key: 'stock-transfer',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Inter-Warehouse Stock Transfers',
  route: '/inventory-management/stock-transfer',
  summary:
    'Move inventory between warehouses or from central/general stores to project stores — with ATP stock validation, requisition-backed creation, signatory approvals, PDF transfer slips, and reversals.',
  audience: 'Storekeepers, logistics coordinators, project store managers, and inventory controllers.',
  actions: [
    {
      anchor: 'stock-transfer.filters',
      label: 'Filter Stock Transfers',
      does: 'Filter transfers by company, source warehouse, destination warehouse, item, approval status, reversal state, and transfer date range.',
    },
    {
      anchor: 'stock-transfer.list',
      label: 'Stock Transfer table',
      does: 'Displays transfer number, transfer date, source and destination warehouses, requisition link, approval status, and quick actions.',
    },
    {
      anchor: 'stock-transfer.list.create',
      label: 'Create Stock Transfer',
      does: 'Opens the transfer modal supporting both direct inter-warehouse transfers and transfer-from-requisition creation with ATP stock checks.',
      permission: 'create',
    },
    {
      anchor: 'stock-transfer.create.submit',
      label: 'Submit Stock Transfer modal',
      does: 'Validates source/destination warehouses and transfer quantities against available stock and saves a Draft Stock Transfer.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Stock Transfer List',
      caption: 'Monitor inter-warehouse movements, filter by source/destination stores, and start direct or requisition-based transfers.',
    },
  ],
  related: [
    'stock-transfer/detail',
    'warehouse-stock-balance',
    'inventory-stock-ledger',
    'warehouse-management',
  ],
})
