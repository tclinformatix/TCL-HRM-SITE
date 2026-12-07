import { defineGuide } from '../../schema.js'

/**
 * Customer 360 Detail — src/app/(admin)/sales-management/customers/[id]/
 */
export default defineGuide({
  key: 'customers/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Customer Profile (360°)',
  route: '/sales-management/customers/{id}',
  entry: {
    row: 'customers.list',
    route: '/sales-management/customers',
  },
  summary:
    'Review live customer credit exposure vs. available headroom, toggle credit hold with audit reason, inspect contacts and delivery sites, and browse linked quotations, orders, deliveries, invoices, and collections.',
  audience: 'Sales executives, credit controllers, and finance teams.',
  actions: [
    {
      anchor: 'customers/detail.header',
      label: 'Customer Actions & Credit Hold',
      does: 'Place or release Credit Hold with an audit reason, edit customer master details, or inspect change history.',
    },
    {
      anchor: 'customers/detail.stats',
      label: 'Live Credit Strip',
      does: 'Displays approved Credit Limit, current Receivable Balance, Total Exposure across open documents, and remaining Available Credit.',
    },
    {
      anchor: 'customers/detail.overview',
      label: 'Customer Profile card',
      does: 'Shows customer code, trade name, phone, email, website, linked sister company, and notes.',
    },
    {
      anchor: 'customers/detail.commercial',
      label: 'Commercial, Credit & Tax card',
      does: 'Shows payment term, currency, salesperson, AR account, BIN/TIN, default VAT code, VDS/AIT flags, and any active hold reason.',
    },
    {
      anchor: 'customers/detail.tab.contacts',
      label: 'Contacts tab',
      does: 'Lists customer contact persons, designations, phone/email details, and the primary contact marker.',
    },
    {
      anchor: 'customers/detail.tab.addresses',
      label: 'Addresses tab',
      does: 'Lists billing and shipping locations, cities/districts, linked projects, and site contacts.',
    },
    {
      anchor: 'customers/detail.edit.submit',
      label: 'Save Customer Changes',
      does: 'Validates and updates customer master profile, terms, tax settings, contacts, and addresses.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Customer 360 Workspace',
      caption: 'Credit KPIs, commercial settings, contacts/addresses, and linked sales documents.',
    },
  ],
  related: [
    'customers',
    'customer-groups',
    'payment-terms',
    'price-lists',
  ],
})
