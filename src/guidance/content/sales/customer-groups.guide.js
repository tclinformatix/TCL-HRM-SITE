import { defineGuide } from '../../schema.js'

/**
 * Customer Groups — src/app/(admin)/sales-management/customer-groups/
 */
export default defineGuide({
  key: 'customer-groups',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Customer Groups',
  route: '/sales-management/customer-groups',
  summary:
    'Segment customers into commercial tiers (e.g., Retail, Distributor, Corporate) with shared default payment terms, credit limits, and Accounts Receivable control accounts.',
  audience: 'Sales operations managers and credit controllers.',
  actions: [
    {
      anchor: 'customer-groups.filters',
      label: 'Company & Search filters',
      does: 'Filter customer groups by company or search by group code and name.',
    },
    {
      anchor: 'customer-groups.list',
      label: 'Customer Groups register',
      does: 'Lists group codes, names, default payment terms, default credit limits, AR accounts, and active status.',
    },
    {
      anchor: 'customer-groups.list.create',
      label: 'Create Customer Group',
      does: 'Opens the form to define a new customer group and assign its commercial defaults.',
      permission: 'create',
    },
    {
      anchor: 'customer-groups.create.submit',
      label: 'Save Customer Group',
      does: 'Validates the uppercase group code and saves the new customer group.',
      permission: 'create',
    },
    {
      anchor: 'customer-groups.edit.submit',
      label: 'Update Customer Group',
      does: 'Saves changes to group defaults, credit limit, AR account, or active flag.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Customer Groups Directory',
      caption: 'Company-scoped register of commercial segments used across customers and price lists.',
    },
  ],
  related: [
    'sales-configuration',
    'payment-terms',
    'customers',
    'price-lists',
  ],
})
