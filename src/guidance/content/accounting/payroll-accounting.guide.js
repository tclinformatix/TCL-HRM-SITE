import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'payroll-accounting',
  version: 1,
  updated: '2026-12-07',
  module: 'Accounting',
  title: 'Payroll Accounting',
  route: '/accounting/payroll-accounting-config',
  summary:
    'Map default payroll journals, salary expense accounts, liability/clearing accounts, default payment bank/cash accounts, and component-level allowance/deduction GL overrides.',
  audience: 'Payroll accountants, finance managers, and ERP implementers.',
  actions: [
    {
      anchor: 'payroll-accounting.filters',
      label: 'Configuration header',
      does: 'Displays the company switcher and overview of payroll GL integration.',
    },
    {
      anchor: 'payroll-accounting.filters.company',
      label: 'Select company',
      does: 'Loads accounts, journals, bank accounts, readiness status, and component mappings for the chosen company.',
    },
    {
      anchor: 'payroll-accounting.readiness',
      label: 'Readiness check banner',
      does: 'Reports missing defaults, unmapped allowance/deduction components, and disbursement blockers before payroll posting.',
    },
    {
      anchor: 'payroll-accounting.defaults',
      label: 'Account and journal defaults',
      does: 'Configures payroll journal, payment journals, default salary/tax/clearing accounts, and automation toggles.',
      permission: 'create',
    },
    {
      anchor: 'payroll-accounting.component-map',
      label: 'Component account mapping',
      does: 'Overrides default expense or payable accounts for individual HRM allowances and deductions.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'setup',
      title: 'Payroll Accounting & Component Bridge',
      caption: 'Default payroll accounts and per-component GL mapping table.',
    },
  ],
  related: ['chart-of-accounts', 'voucher-type-management'],
})
