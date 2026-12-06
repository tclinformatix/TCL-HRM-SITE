import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'physical-count/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Physical Count Sheet Details',
  route: '/inventory-management/physical-count/{id}',
  entry: {
    row: 'physical-count.list',
    route: '/inventory-management/stock-adjustment?tab=physical-counts',
  },
  summary:
    'Snapshot warehouse book stock onto the count sheet, enter actual physical counts per item/bin, review computed variances, and generate a linked Stock Adjustment.',
  audience: 'Cycle-count auditors, warehouse managers, and inventory controllers.',
  actions: [
    {
      anchor: 'physical-count/detail.header',
      label: 'Snapshot, Generate Adjustment & Workflow',
      does: 'Snapshot current system stock into the count sheet, edit or submit counted sheets for approval, delete drafts, or generate a Stock Adjustment from approved variances.',
    },
    {
      anchor: 'physical-count/detail.lines',
      label: 'Physical Count Lines',
      does: 'Inspect system book quantities vs. counted quantities and review surplus/shortage variances per item line.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Physical Count Worksheet',
      caption: 'Snapshot controls, signatory approval status, variance summary, and counted item lines.',
    },
  ],
  related: [
    'physical-count',
    'stock-adjustment/detail',
    'warehouse-stock-balance',
  ],
})
