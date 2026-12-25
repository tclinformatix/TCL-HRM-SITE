import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'stock-adjustment/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Stock Adjustment Details',
  route: '/inventory-management/stock-adjustment/{id}',
  entry: {
    row: 'stock-adjustment.list',
    route: '/inventory-management/stock-adjustment',
  },
  summary:
    'Review Stock Adjustment header details, reason code, signatory approval workflow, accounting impact, PDF export, reversals, and line-level inventory increases or decreases.',
  audience: 'Inventory controllers, warehouse managers, finance reviewers, and auditors.',
  actions: [
    {
      anchor: 'stock-adjustment/detail.header',
      label: 'Header & Signatory actions',
      does: 'Submit drafts for signatory approval, edit header fields, print the Stock Adjustment PDF slip, delete drafts, reverse approved adjustments, or view change history.',
    },
    {
      anchor: 'stock-adjustment/detail.lines',
      label: 'Adjustment Line Items',
      does: 'Add, edit, or remove Draft adjustment lines specifying item, warehouse bin, direction (increase/decrease), quantity, unit cost, and remarks.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Stock Adjustment Overview & Lines',
      caption: 'Header summary, ERP signatory approval panel, reversal trace, and adjusted item lines.',
    },
  ],
  related: [
    'stock-adjustment',
    'physical-count/detail',
    'inventory-stock-ledger',
    'inventory-gl-reconciliation',
  ],
})
