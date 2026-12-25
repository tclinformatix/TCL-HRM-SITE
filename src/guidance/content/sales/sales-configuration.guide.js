import { defineGuide } from '../../schema.js'

/**
 * Sales Configuration — src/app/(admin)/sales-management/sales-configuration/
 */
export default defineGuide({
  key: 'sales-configuration',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Sales Configuration',
  route: '/sales-management/sales-configuration',
  summary:
    'Set company-wide sales defaults before issuing quotations, orders, deliveries, or invoices: VAT, withholding rates, discount ceilings, credit rules, and ledger accounts.',
  audience: 'Sales administrators, finance controllers, and ERP implementers.',
  actions: [
    {
      anchor: 'sales-configuration.filters',
      label: 'Select company',
      does: 'Loads the active sales setup parameters, dropdown options, and accounting defaults for the selected company.',
    },
    {
      anchor: 'sales-configuration.filters.company',
      label: 'Company switcher',
      does: 'Switches between authorized companies to review or maintain company-specific sales rules and posting accounts.',
    },
  ],
  screens: [
    {
      id: 'setup',
      title: 'Company Sales Defaults & Controls',
      caption: 'Configure default accounts, discount caps, credit policy, and document prefixes per company.',
    },
  ],
  related: [
    'customer-groups',
    'payment-terms',
    'customers',
    'price-lists',
  ],
})
