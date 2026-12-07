import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'intercompany/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Inter-company Relation Details',
  route: '/sales-management/intercompany/{id}',
  entry: {
    row: 'intercompany.list',
    route: '/sales-management/intercompany',
  },
  summary:
    'Monitor end-to-end mirrored seller-to-buyer document chains, flag buyer GRN exceptions, maintain explicit seller-to-buyer item SKU/UOM maps, and open inter-company reconciliation or elimination reports.',
  audience: 'Group finance teams and inter-company coordinators.',
  actions: [
    {
      anchor: 'intercompany/detail.header',
      label: 'Edit Relation & Inter-company Reports',
      does: 'Edit account/owner mappings, inspect audit history, or open Inter-company Reconciliation and Elimination reports.',
    },
    {
      anchor: 'intercompany/detail.stats',
      label: 'Mirror Health KPI strip',
      does: 'Summarizes linked orders, raised buyer bills, awaiting buyer receipts, and exceptions needing action.',
    },
    {
      anchor: 'intercompany/detail.seller',
      label: 'Seller Configuration card',
      does: 'Displays seller customer, due-from asset account, IC revenue account, and default price list.',
    },
    {
      anchor: 'intercompany/detail.buyer',
      label: 'Buyer Configuration card',
      does: 'Displays buyer vendor, due-to liability account, receiving warehouse, and buyer document owner.',
    },
    {
      anchor: 'intercompany/detail.tabs',
      label: 'Mirrored Documents & Item Map tabs',
      does: 'Trace paired seller SO/DO/INV vs. buyer PO/GRN/Bill steps or map SKU/unit overrides across companies.',
    },
    {
      anchor: 'intercompany/detail.edit.submit',
      label: 'Save Relation Changes',
      does: 'Updates due-from/due-to accounts, receiving warehouse, document owner, or active flag.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Inter-company Relation Workspace',
      caption: 'Cross-company document traceability, SKU mapping, and elimination links.',
    },
  ],
  related: ['intercompany', 'sales-orders/detail', 'sales-reports'],
})
