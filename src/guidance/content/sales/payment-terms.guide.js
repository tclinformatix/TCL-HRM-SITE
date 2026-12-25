import { defineGuide } from '../../schema.js'

/**
 * Payment Terms — src/app/(admin)/sales-management/payment-terms/
 */
export default defineGuide({
  key: 'payment-terms',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Payment Terms',
  route: '/sales-management/payment-terms',
  summary:
    'Define net credit days, early-payment cash discounts, and multi-instalment split schedules used on customer masters, sales orders, and invoices.',
  audience: 'Sales administrators and accounts receivable teams.',
  actions: [
    {
      anchor: 'payment-terms.filters',
      label: 'Company & Search filters',
      does: 'Filter payment terms by company or search by term code and name.',
    },
    {
      anchor: 'payment-terms.list',
      label: 'Payment Terms register',
      does: 'Displays term codes, net due days, early discount rules, instalment counts, and active status.',
    },
    {
      anchor: 'payment-terms.list.create',
      label: 'Create Payment Term',
      does: 'Opens the composer to set net days, optional early discount terms, and optional instalment schedule.',
      permission: 'create',
    },
    {
      anchor: 'payment-terms.create.submit',
      label: 'Save Payment Term',
      does: 'Validates term code, name, and that any instalments sum to 100% before creating.',
      permission: 'create',
    },
    {
      anchor: 'payment-terms.edit.submit',
      label: 'Update Payment Term',
      does: 'Updates credit days, early-payment discount settings, or instalment splits.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Payment Terms Directory',
      caption: 'Single-due and multi-instalment payment term masters per company.',
    },
  ],
  related: [
    'sales-configuration',
    'customer-groups',
    'customers',
  ],
})
