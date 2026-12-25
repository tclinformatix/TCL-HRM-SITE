import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'quotations',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Quotations',
  route: '/sales-management/quotations',
  summary:
    'Prepare customer price quotes with automatic price-list resolution, route drafts through ERP signatory approval, revise sent quotes, track lost bids, and convert accepted lines into sales orders.',
  audience: 'Sales executives, estimators, and commercial managers.',
  actions: [
    {
      anchor: 'quotations.filters',
      label: 'Filter quotations',
      does: 'Filter quotes by company, search text, or workflow status.',
    },
    {
      anchor: 'quotations.filters.erp_sales_quotation_status',
      label: 'Status filter',
      does: 'Narrows the list by Draft, Pending approval, Approved, Partially ordered, Ordered, Lost, Revised, or Cancelled.',
    },
    {
      anchor: 'quotations.list',
      label: 'Quotations register',
      does: 'Displays quotation revision number, customer, validity date, salesperson, total amount, and status.',
    },
    {
      anchor: 'quotations.list.create',
      label: 'New Quotation',
      does: 'Opens the quotation composer with customer defaults and live price-list item pricing.',
      permission: 'create',
    },
    {
      anchor: 'quotations.create.submit',
      label: 'Save Quotation',
      does: 'Validates customer selection and line items, then creates a Draft quotation.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Quotations Register',
      caption: 'Company-scoped pipeline of commercial proposals and quote revisions.',
    },
  ],
  related: ['quotations/detail', 'sales-orders', 'price-lists', 'customers'],
})
