import { defineGuide } from '../../schema.js'

/**
 * Price Lists — src/app/(admin)/sales-management/price-lists/
 */
export default defineGuide({
  key: 'price-lists',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Price Lists',
  route: '/sales-management/price-lists',
  summary:
    'Maintain versioned sales, internal transfer, and inter-company price books with quantity breaks, optional discounts, validity windows, customer or group targeting, and ERP signatory approval.',
  audience: 'Pricing managers, sales heads, and finance approvers.',
  actions: [
    {
      anchor: 'price-lists.filters',
      label: 'Filter price lists',
      does: 'Filter price books by company, code/name search, pricing kind, and approval status.',
    },
    {
      anchor: 'price-lists.filters.erp_sales_price_list_kind',
      label: 'Kind filter',
      does: 'Filters between standard Sales, Internal Transfer, and Inter-company price lists.',
    },
    {
      anchor: 'price-lists.filters.erp_sales_price_list_status',
      label: 'Status filter',
      does: 'Filters price lists by workflow status: Draft, Pending approval, Approved, Rejected, or Superseded.',
    },
    {
      anchor: 'price-lists.list',
      label: 'Price Lists register',
      does: 'Shows code, scope, kind, version, currency, validity dates, item line count, and approval status.',
    },
    {
      anchor: 'price-lists.list.create',
      label: 'New Price List',
      does: 'Opens the composer to define scope, validity period, priority, and item price lines with min quantities.',
      permission: 'create',
    },
    {
      anchor: 'price-lists.create.submit',
      label: 'Create Price List',
      does: 'Validates date range, single target scope (customer or group), unique item/unit/quantity breaks, and saves a Draft price list.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Price Lists Register',
      caption: 'Versioned pricing books across customer segments and trade channels.',
    },
  ],
  related: [
    'price-lists/detail',
    'customers',
    'customer-groups',
    'sales-configuration',
  ],
})
