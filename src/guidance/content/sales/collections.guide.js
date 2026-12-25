import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'collections',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Collections & Allocation Workbench',
  route: '/sales-management/collections',
  summary:
    'Match posted customer receipts and credit notes against open invoices, debit notes, and IPCs manually or via oldest-first Auto-match; record customer VDS/AIT withholding certificates; and initiate bad-debt write-offs.',
  audience: 'Collections officers, AR accountants, and treasury coordinators.',
  actions: [
    {
      anchor: 'collections.filters',
      label: 'Customer selector & Quick Actions',
      does: 'Pick company and customer to load open items, unmatched receipts/credits, and run Auto-match or record a VDS/AIT certificate.',
    },
    {
      anchor: 'collections.filters.company',
      label: 'Company switcher',
      does: 'Selects the operating company for collections and certificate posting.',
    },
    {
      anchor: 'collections.filters.customer',
      label: 'Customer picker',
      does: 'Loads that customer’s open receivable items, free receipt money, credit notes, settlements, and write-offs.',
    },
    {
      anchor: 'collections.stats',
      label: 'Customer AR KPI strip',
      does: 'Displays total open items, overdue value, unmatched receipts/credits, and posted withholding certificates.',
    },
    {
      anchor: 'collections.workspace',
      label: 'Collections Allocation workspace',
      does: 'Allocate receipts to open items, inspect unallocated credits, unallocate settlements, post/reverse VDS/AIT certificates, and raise write-offs.',
    },
  ],
  screens: [
    {
      id: 'workbench',
      title: 'Collections Workbench',
      caption: 'Interactive customer AR allocator, VDS/AIT withholding certificates, and write-off initiation.',
    },
  ],
  related: ['receivables', 'write-offs', 'sales-invoices', 'credit-notes', 'debit-notes'],
})
