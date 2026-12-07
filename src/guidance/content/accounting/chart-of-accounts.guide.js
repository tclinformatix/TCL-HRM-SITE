import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'chart-of-accounts',
  version: 1,
  updated: '2026-12-07',
  module: 'Accounting',
  title: 'Chart of Accounts',
  route: '/accounting/chart-of-accounts',
  summary:
    'Manage single or multi-entity Charts of Accounts in a lazy expandable hierarchy, supporting Mother COA templates, entity-specific COAs, search, and flat list view.',
  audience: 'Chief accountants, controllers, and ERP implementers.',
  actions: [
    {
      anchor: 'chart-of-accounts.filters',
      label: 'COA filters bar',
      does: 'Select company, filter by account type, toggle inactive accounts, and switch between tree and list view.',
    },
    {
      anchor: 'chart-of-accounts.filters.company',
      label: 'Company switcher',
      does: 'Loads single or multiple COA configuration, account types, and top-level root accounts.',
    },
    {
      anchor: 'chart-of-accounts.add',
      label: 'Tree toolbar actions',
      does: 'Add root accounts, reset filters, view model audit history, or expand/collapse all levels.',
      permission: 'create',
    },
    {
      anchor: 'chart-of-accounts.tree',
      label: 'Expandable COA tree & list',
      does: 'Lazily loads child accounts on expand, groups Mother & Entity COAs in Multi-COA mode, and supports inline add/edit/view/delete actions.',
    },
  ],
  screens: [
    {
      id: 'tree',
      title: 'Chart of Accounts Hierarchy',
      caption: 'Lazy-loaded hierarchical ledger tree and Mother/Entity COA sections.',
    },
  ],
  related: ['voucher-type-management', 'payroll-accounting', 'cash-management'],
})
