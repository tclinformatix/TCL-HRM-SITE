import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'receivables',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Receivables (Ageing, Statement & Dunning)',
  route: '/sales-management/receivables',
  summary:
    'Analyze customer AR ageing buckets, inspect voucher-level Statements of Account with letterhead PDF export, and log graduated Dunning reminder letters for overdue balances.',
  audience: 'Credit controllers, accounts receivable analysts, and collections teams.',
  actions: [
    {
      anchor: 'receivables.filters',
      label: 'Company, Customer & As-of filters',
      does: 'Choose company, As-of valuation date (for Ageing/Dunning), or Customer (for Statement of Account).',
    },
    {
      anchor: 'receivables.filters.company',
      label: 'Company switcher',
      does: 'Switches receivable ageing, statements, and dunning history to the selected company.',
    },
    {
      anchor: 'receivables.tabs',
      label: 'Ageing, Statement & Dunning tabs',
      does: 'Switch between customer ageing matrix (click a customer to drill into statement), printable customer statements, and dunning letter tracking.',
    },
  ],
  screens: [
    {
      id: 'workbench',
      title: 'Receivables Hub',
      caption: 'Unified ageing analysis, customer account statements, and dunning workflows.',
    },
  ],
  related: ['collections', 'write-offs', 'customers', 'sales-invoices'],
})
