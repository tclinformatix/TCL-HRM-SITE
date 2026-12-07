import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'bank-management',
  version: 1,
  updated: '2026-12-07',
  module: 'Accounting',
  title: 'Bank Management',
  route: '/accounting/bank-management',
  summary:
    'Manage master bank institutions, SWIFT/routing metadata, branches, and company bank accounts linked to GL asset ledgers and cheque facilities.',
  audience: 'Treasury officers, accountants, and ERP administrators.',
  actions: [
    {
      anchor: 'bank-management.tabs',
      label: 'Bank & Account workspace tabs',
      does: 'Switch between Bank Master directory and Company Bank Accounts.',
    },
    {
      anchor: 'bank-management.filters',
      label: 'Bank filters bar',
      does: 'Filter banks or company bank accounts by company, status, and search terms.',
    },
    {
      anchor: 'bank-management.filters.company',
      label: 'Company switcher',
      does: 'Scopes bank master and bank account records plus GL asset account options to the selected company.',
    },
    {
      anchor: 'bank-management.list',
      label: 'Banks & Accounts table',
      does: 'Inspect bank codes, branches, GL ledger links, balances, audit history, and status transitions.',
    },
    {
      anchor: 'bank-management.create',
      label: 'Create bank / bank account',
      does: 'Register a new bank institution or open a company bank account linked to a GL asset account.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'banks',
      title: 'Bank Master & Branches',
      caption: 'Central directory of financial institutions and managed branch sub-records.',
    },
    {
      id: 'accounts',
      title: 'Company Bank Accounts',
      caption: 'Operational bank accounts mapped to GL asset ledgers with cheque and status controls.',
    },
  ],
  related: ['electronic-banking', 'bank-reconciliation', 'cheque-management'],
})
