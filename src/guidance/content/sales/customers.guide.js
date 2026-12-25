import { defineGuide } from '../../schema.js'

/**
 * Customers — src/app/(admin)/sales-management/customers/
 */
export default defineGuide({
  key: 'customers',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Customers',
  route: '/sales-management/customers',
  summary:
    'Manage customer master records with commercial defaults, statutory BIN/TIN and VDS/AIT tax settings, credit limits, live receivable exposure, contacts, delivery addresses, and bulk Excel/CSV/JSON imports.',
  audience: 'Sales operations, credit control, and accounts receivable staff.',
  actions: [
    {
      anchor: 'customers.filters',
      label: 'Filter customers',
      does: 'Filter the customer directory by company, search query, type, group, credit-hold flag, and active state.',
    },
    {
      anchor: 'customers.filters.erp_sales_customer_type',
      label: 'Customer Type filter',
      does: 'Narrows the list to Company, Individual, Government, or Inter-company sister-unit customers.',
    },
    {
      anchor: 'customers.filters.erp_sales_customer_group',
      label: 'Customer Group filter',
      does: 'Shows only customers assigned to the selected commercial group.',
    },
    {
      anchor: 'customers.filters.erp_sales_credit_hold',
      label: 'Credit Hold filter',
      does: 'Isolates customers currently blocked on credit hold or those cleared for sales.',
    },
    {
      anchor: 'customers.filters.erp_sales_is_active',
      label: 'Active Status filter',
      does: 'Filters between Active and Inactive customer accounts.',
    },
    {
      anchor: 'customers.list',
      label: 'Customers directory',
      does: 'Shows customer code, trade/group details, credit limit vs. current receivable balance, credit-hold badge, and quick row actions.',
    },
    {
      anchor: 'customers.list.create',
      label: 'Add Customer',
      does: 'Opens the full customer composer covering profile, statutory IDs, credit/tax terms, contacts, and addresses.',
      permission: 'create',
    },
    {
      anchor: 'customers.create.submit',
      label: 'Create Customer',
      does: 'Validates required fields, inter-company sister entity, contacts, and addresses before creating the customer.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Customers Directory',
      caption: 'Filterable customer master register with live credit exposure and bulk upload.',
    },
  ],
  related: [
    'customers/detail',
    'customer-groups',
    'payment-terms',
    'price-lists',
  ],
})
