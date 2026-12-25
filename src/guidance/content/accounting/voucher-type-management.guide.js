import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'voucher-type-management',
  version: 1,
  updated: '2026-12-07',
  module: 'Accounting',
  title: 'Voucher Type Management',
  route: '/accounting/voucher-type-management',
  summary:
    'Configure accounting journals / voucher types, categories, default currencies, and custom required metadata fields for journal entries.',
  audience: 'Accountants, finance controllers, and ERP implementers.',
  actions: [
    {
      anchor: 'voucher-type-management.filters',
      label: 'Filter bar',
      does: 'Select company and filter configured voucher types.',
    },
    {
      anchor: 'voucher-type-management.filters.company',
      label: 'Company switcher',
      does: 'Switches between authorized companies to manage their voucher types.',
    },
    {
      anchor: 'voucher-type-management.list',
      label: 'Voucher Types table',
      does: 'Lists voucher type code, name, journal category, default currency, and quick navigation to filtered vouchers.',
    },
    {
      anchor: 'voucher-type-management.list.create',
      label: 'Create Voucher Type',
      does: 'Opens the dialog to create a new journal category, default currency, and required field rules.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Voucher Types Register',
      caption: 'Configured accounting journals and default currency rules per company.',
    },
  ],
  related: ['chart-of-accounts', 'payroll-accounting'],
})
